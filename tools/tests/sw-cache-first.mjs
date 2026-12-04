// Headless regression — SPEC §318: off the development hosts the service worker
// answers from its snapshot first and updates in the background.
//
// sw.js runs in a vm as the GitHub Pages worker, against an in-memory Cache
// Storage, a fake clock, and a fake server that reads the repository from disk,
// sends an ETag for every file and answers a matching If-None-Match with 304.
// The server can "deploy": change a file, add a module, fail a file, or change
// every ETag without changing a byte (a redeploy). Checked:
//
//   - install fills one snapshot through the HTTP cache (cache:'no-cache'),
//     and records the game's files;
//   - a visit is answered with no network request at all;
//   - the background check, at most once per five minutes, asks with each
//     file's ETag and downloads nothing when nothing changed;
//   - a deploy becomes a new, complete snapshot; the page already open keeps
//     the old files, the next page runs the new ones; unchanged files are
//     copied across on a 304, not downloaded;
//   - an update that cannot finish is thrown away and the old snapshot stays;
//   - a redeploy that changes only ETags stores the new ETags, so the check
//     after it is all 304s again;
//   - a snapshot no open page uses is deleted; offline, the game still loads;
//   - a page outside the game is never stored in the snapshot.
import { readFileSync, existsSync } from 'fs';
import { createHash } from 'crypto';
import vm from 'vm';

const R = new URL('../..', import.meta.url).pathname.replace(/\/$/, '');
const BASE = 'https://quadrin.github.io/judaea-universalis/';

let failures = 0;
const ok = (cond, msg) => {
  if (cond) console.log('  PASS', msg);
  else { failures++; console.error('  FAIL', msg); }
};

// ------------------------------------------------------------- the server --
const overrides = new Map(); // path -> string (a deployed change)
const failing = new Set(); // paths answered 500
let etagSalt = 0; // a redeploy: every ETag changes, no byte does
let online = true;
let log = []; // { path, status, conditional, cache, bytes }
const pathOf = (href) => {
  const p = decodeURIComponent(new URL(href).pathname.slice(new URL(BASE).pathname.length));
  return p === '' || p.endsWith('/') ? p + 'index.html' : p;
};
function serverFile(p) {
  if (overrides.has(p)) return Buffer.from(overrides.get(p));
  const file = R + '/' + p;
  return existsSync(file) ? readFileSync(file) : null;
}
const etagOf = (body) => '"' + createHash('sha1').update(body).update(String(etagSalt)).digest('hex').slice(0, 16) + '"';
const typeOf = (p) => p.endsWith('.js') ? 'text/javascript' : p.endsWith('.css') ? 'text/css'
  : p.endsWith('.png') ? 'image/png' : p.endsWith('.json') ? 'application/json' : 'text/html';
async function serverFetch(input) {
  const req = typeof input === 'string' ? new Request(input) : input;
  const p = pathOf(req.url);
  const conditional = req.headers.get('If-None-Match');
  if (!online) throw new TypeError('Failed to fetch');
  const entry = { path: p, conditional: !!conditional, cache: req.cache, status: 0, bytes: 0 };
  log.push(entry);
  if (new URL(req.url).origin !== new URL(BASE).origin) { entry.status = 404; return new Response('', { status: 404 }); }
  if (failing.has(p)) { entry.status = 500; return new Response('error', { status: 500 }); }
  const body = serverFile(p);
  if (!body) { entry.status = 404; return new Response('not found', { status: 404 }); }
  const etag = etagOf(body);
  if (conditional === etag) { entry.status = 304; return new Response(null, { status: 304, headers: { ETag: etag } }); }
  entry.status = 200;
  entry.bytes = body.length;
  return new Response(body, { status: 200, headers: { ETag: etag, 'Content-Type': typeOf(p) } });
}

// ------------------------------------------------------------ the browser --
const stores = new Map();
const keyOf = (req, ignoreSearch) => {
  const u = new URL(typeof req === 'string' ? req : req.url, BASE);
  if (ignoreSearch) u.search = '';
  return u.href;
};
function makeCache() {
  const m = new Map();
  return {
    _m: m,
    async put(req, res) { m.set(keyOf(req), res.clone()); },
    async match(req, opts = {}) {
      const k = keyOf(req, opts.ignoreSearch);
      for (const [key, res] of m) if ((opts.ignoreSearch ? keyOf(key, true) : key) === k) return res.clone();
      return undefined;
    },
    async delete(req) { return m.delete(keyOf(req)); },
  };
}
const caches = {
  async open(n) { if (!stores.has(n)) stores.set(n, makeCache()); return stores.get(n); },
  async keys() { return [...stores.keys()]; },
  async delete(n) { return stores.delete(n); },
  async match(req, opts) {
    for (const c of stores.values()) { const r = await c.match(req, opts); if (r) return r; }
    return undefined;
  },
};
let clock = Date.UTC(2026, 11, 4, 12);
class FakeDate extends Date { static now() { return clock; } }
const MINUTES = 60 * 1000;
let openClients = [];
const handlers = {};
const sandbox = {
  self: {
    location: new URL(BASE + 'sw.js'),
    addEventListener: (t, fn) => { handlers[t] = fn; },
    skipWaiting: async () => {},
    clients: { claim: async () => {}, matchAll: async () => openClients.map((id) => ({ id })) },
  },
  caches, fetch: serverFetch, Request, Response, Headers, URL, Set, Map, Promise, console,
  Date: FakeDate, setTimeout: (fn) => setTimeout(fn, 0),
};
vm.createContext(sandbox);
vm.runInContext(readFileSync(R + '/sw.js', 'utf8'), sandbox, { filename: 'sw.js' });

async function fire(type, extra = {}) {
  const waits = [];
  let responded = null;
  const ev = { ...extra, waitUntil: (p) => waits.push(p), respondWith: (p) => { responded = p; } };
  handlers[type](ev);
  const response = responded ? await responded : null;
  return { response, settled: Promise.all(waits) };
}
// A page load: the navigation, then (optionally) its own requests.
async function navigate(clientId, path = '') {
  log = [];
  const { response, settled } = await fire('fetch', {
    request: { method: 'GET', url: BASE + path, mode: 'navigate' }, resultingClientId: clientId,
  });
  const before = log.length;
  await settled; // the background check, if one ran
  return { response, networkBeforeAnswer: before, check: log.slice(before) };
}
async function get(clientId, path) {
  log = [];
  const { response } = await fire('fetch', { request: { method: 'GET', url: BASE + path, mode: 'no-cors' }, clientId });
  return { response, text: response ? await response.text() : '', network: log.length };
}
const own = () => [...stores.keys()].filter((n) => n.startsWith('ju-v') && !n.includes('obsolete') && !n.startsWith('ju-v21'));
async function markOf(name) {
  const res = await stores.get(name).match(new URL('./__ju-snapshot', BASE).href);
  return res ? res.json() : null;
}
const disk = (p) => readFileSync(R + '/' + p, 'utf8');

// ---------------------------------------------------------------- install --
(await caches.open('ju-v21-eu4-ideas-board')).put(BASE + 'main.js', new Response('old release'));
(await caches.open('another-app-cache')).put(BASE + 'x', new Response('theirs'));
log = [];
await (await fire('install')).settled;
const installLog = log;
const [first] = own();
ok(own().length === 1, `install fills one snapshot (${own().join(', ')})`);
const mark1 = await markOf(first);
ok(mark1 && mark1.ready && Array.isArray(mark1.files) && mark1.files.length > 240,
  `the snapshot records the game's files (${mark1 && mark1.files.length})`);
ok(installLog.length > 240 && installLog.every((e) => e.cache === 'no-cache'),
  'install goes through the HTTP cache (no-cache), so a first visit\'s files come back as 304s');
await (await fire('activate')).settled;
ok(!stores.has('ju-v21-eu4-ideas-board') && stores.has('another-app-cache') && stores.has(first),
  'activate drops the old release\'s cache, keeps its own and other apps\'');

// ------------------------------------------------------- a visit, no change --
let visit = await navigate('page-1');
ok(visit.response && visit.response.status === 200 && (await visit.response.text()).includes('src="main.js"'),
  'a visit gets the game page');
ok(visit.networkBeforeAnswer === 0, 'and it is answered with no network request');
ok(visit.check.length === 0, 'no check runs within five minutes of install');
let main = await get('page-1', 'main.js');
ok(main.text === disk('main.js') && main.network === 0, 'the page\'s modules come from the snapshot, with no network request');

clock += 6 * MINUTES;
visit = await navigate('page-1b');
ok(visit.networkBeforeAnswer === 0, 'six minutes on, the visit is still answered with no network request');
ok(visit.check.length === mark1.files.length && visit.check.every((e) => e.conditional && e.status === 304),
  `after the answer, every file is checked with its ETag and answered 304 (${visit.check.length})`);
ok(visit.check.reduce((n, e) => n + e.bytes, 0) === 0 && own().length === 1, 'nothing is downloaded and no snapshot is built');
visit = await navigate('page-1c');
ok(visit.check.length === 0, 'a visit a moment later does not check again');

// ------------------------------------------------------------------ deploy --
const NEW_MAIN = disk('main.js') + "\nimport './js/zz_deployed.js';\n";
overrides.set('main.js', NEW_MAIN);
overrides.set('js/zz_deployed.js', 'export const deployed = 1;\n');
clock += 6 * MINUTES;
visit = await navigate('page-2');
const old = (await get('page-2', 'main.js')).text;
ok(old === disk('main.js'), 'the page open during the deploy keeps the old main.js');
const snaps = own();
const second = snaps.find((n) => n !== first);
ok(snaps.length === 2 && !!second, `the deploy becomes a second snapshot (${snaps.join(', ')})`);
const mark2 = second && await markOf(second);
ok(mark2 && mark2.ready && mark2.files.includes(BASE + 'js/zz_deployed.js'), 'it is complete and holds the new module');
const downloads = visit.check.filter((e) => e.status === 200);
ok(downloads.length <= 4 && downloads.every((e) => e.path === 'main.js' || e.path === 'js/zz_deployed.js'),
  `only the changed and new files are downloaded (${downloads.map((e) => e.path).join(', ')})`);
ok(visit.check.filter((e) => e.status === 304).length > 240, 'every unchanged file is copied across on a 304');

visit = await navigate('page-3');
ok(visit.networkBeforeAnswer === 0, 'the next visit is answered with no network request');
main = await get('page-3', 'main.js');
const added = await get('page-3', 'js/zz_deployed.js');
ok(main.text === NEW_MAIN && main.network === 0, 'and it runs the new main.js');
ok(added.text.includes('deployed') && added.network === 0, 'and its new module, from the snapshot');
ok((await get('page-2', 'main.js')).text === disk('main.js'), 'the older page still gets the old main.js');

// ----------------------------------------------------- pruning the old one --
openClients = ['page-3'];
clock += 6 * MINUTES;
visit = await navigate('page-4');
ok(own().length === 1 && own()[0] === second, 'once no open page uses it, the old snapshot is deleted');

// ------------------------------------------------- an update that fails --
const BROKEN_MAIN = NEW_MAIN + "\nimport './js/zz_second.js';\n";
overrides.set('main.js', BROKEN_MAIN);
overrides.set('js/zz_second.js', 'export const second = 2;\n');
failing.add('js/zz_second.js');
clock += 6 * MINUTES;
visit = await navigate('page-5');
ok(own().length === 1 && own()[0] === second, 'an update with a file that will not come is thrown away');
visit = await navigate('page-6');
ok((await get('page-6', 'main.js')).text === NEW_MAIN, 'and the game keeps running the last complete snapshot');
failing.clear();
clock += 6 * MINUTES;
await navigate('page-7');
visit = await navigate('page-8');
ok((await get('page-8', 'main.js')).text === BROKEN_MAIN && own().length === 2, 'the next check, with the file back, delivers the update');
openClients = ['page-8'];

// --------------------------------------------------------------- redeploy --
etagSalt++;
clock += 6 * MINUTES;
const namesBefore = new Set(own());
visit = await navigate('page-9');
ok(own().length >= 1 && own().every((n) => namesBefore.has(n)), 'a redeploy with no changed byte builds no snapshot');
ok(visit.check.length > 240 && visit.check.every((e) => e.status === 200), 'its new ETags are seen');
clock += 6 * MINUTES;
visit = await navigate('page-10');
ok(visit.check.length > 240 && visit.check.every((e) => e.status === 304), 'and stored, so the check after it is all 304s');

// ----------------------------------------------------- outside the game --
log = [];
const page = await get('page-10', 'tools/flags.html');
const newest = own().sort().at(-1);
ok(page.response && page.response.ok && page.network === 1, 'a page outside the game comes from the network');
ok(!(await stores.get(newest).match(BASE + 'tools/flags.html')), 'and is not kept in the snapshot');
await stores.get(newest).delete(BASE + 'js/sim/tick.js');
const topped = await get('page-10', 'js/sim/tick.js');
ok(topped.text === disk('js/sim/tick.js') && !!(await stores.get(newest).match(BASE + 'js/sim/tick.js')),
  'a game file missing from the snapshot is fetched and kept');

// ----------------------------------------- a new worker, same release name --
// A changed sw.js installs while the old worker still serves. Its install must
// fill a snapshot of its own, never rewrite the one being served.
const served = own().sort().at(-1);
const BUS = 'js/core/bus.js';
overrides.set(BUS, disk(BUS) + '\n// a new worker\n');
await (await fire('install')).settled;
const installed = own().sort().at(-1);
ok(installed !== served, `a second install fills a new snapshot (${installed})`);
ok(!(await (await stores.get(served).match(BASE + BUS)).text()).includes('a new worker'),
  'and leaves the snapshot being served untouched');
await (await fire('activate')).settled;
visit = await navigate('page-12');
ok((await get('page-12', BUS)).text.includes('a new worker'), 'the next page runs the new install');

// ---------------------------------------------------------------- offline --
online = false;
visit = await navigate('page-11', '?install=1');
ok(visit.response && visit.response.status === 200, 'offline, a visit (query string and all) still gets the game page');
ok((await get('page-11', 'js/data/defines.js')).text === disk('js/data/defines.js'), 'offline, its modules come from the snapshot');

console.log(failures ? `${failures} FAILED` : 'ALL PASS');
process.exit(failures ? 1 : 0);
