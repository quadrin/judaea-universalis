// sw.js — Judaea Universalis service worker (registration is wired in js/ui/install.js).
//
// CACHE FIRST, UPDATED IN THE BACKGROUND (SPEC §318). Every visit is answered
// from a SNAPSHOT: one complete copy of the game in Cache Storage. Network-first
// downloaded all ~23 MB of the game on every visit, even when nothing had
// changed. Now a visit downloads nothing, and after the page is answered the
// worker asks the server, file by file, whether anything changed — conditional
// requests carrying each stored file's own ETag, answered 304 when it did not.
// When something did change, a NEW snapshot is built beside the old one and
// becomes the game only once every one of its files has arrived. The next visit
// runs it. A page is never served a mix of two releases: a module from one and
// its importer from the other would fail to link. A page keeps the snapshot it
// was opened with until it is reloaded, and an update that cannot finish is
// thrown away, leaving the old snapshot in place.
//
// DEVELOPMENT. On localhost, 127.0.0.1 and [::1] the worker stays NETWORK
// FIRST, as it always was: while online the game always runs the freshest files
// (fetches use cache:'reload', which skips the HTTP cache entirely — no
// conditional requests, so a dev server's mtime-based 304s can never pin a
// stale module), and every good response is copied into the cache so the whole
// shell keeps working offline. An edit is on screen at the next reload.
//
// OFFLINE (SPEC §288): the worker registers only after the page has loaded, so
// on the first visit every module was fetched before it existed and none of
// them reached the cache — a second visit with no connection could not boot.
// Install therefore fetches the whole game itself: the static shell below,
// plus every module reachable from main.js, found by reading the import
// statements. There is no build step and no file list to keep in step with
// the code; a new module is found the day it is imported. Off the development
// hosts install revalidates through the HTTP cache (cache:'no-cache'), so the
// files the first visit has just downloaded come back as 304s instead of
// being downloaded a second time.
const RELEASE = 'ju-v22-cache-first';
// Snapshots are named RELEASE~<time>, install's included: a new worker's
// install never writes into the snapshot the old worker is still serving.
const SNAPSHOT = RELEASE + '~';
// Each snapshot's own record: ready to serve, when it was built and last
// checked, and the files it holds (the game graph, as absolute URLs).
const MARK = new URL('./__ju-snapshot', self.location.href).href;
// A visit checks for an update at most this often, and not before the page
// has had time to load its modules from its snapshot and draw its map — the
// check is a few hundred requests, and a slow device is still booting at 6 s.
const CHECK_EVERY_MS = 5 * 60 * 1000;
const CHECK_DELAY_MS = 10000;
// Requests an update check keeps in flight at once.
const PARALLEL = 6;
const DEV = /^(localhost|127\.0\.0\.1|\[::1\])$/.test(new URL(self.location.href).hostname);
const FETCH_MODE = DEV ? 'reload' : 'no-cache';

// Files no import statement names.
const SHELL = [
  './', './index.html', './styles.css', './main.js', './manifest.webmanifest',
  './audio/ornaverunt.mp3', './audio/mi-ymalel.mp3', './audio/maoz-tzur.mp3',
  './audio/shirat-hayam.mp3', './audio/tribulationes.mp3',
  './icons/lion-apple-touch.png', './icons/lion-192.png', './icons/lion-512.png',
  './icons/lion-maskable-192.png', './icons/lion-maskable-512.png',
  './icons/judaea-universalis-logo.webp', './icons/lion-16.png', './icons/lion-32.png', './icons/lion.ico',
];
const ENTRY = './main.js';
const INDEX = new URL('./index.html', self.location.href).href;
const ROOT = new URL('./', self.location.href).href;

// Relative specifiers of static `import … from`, `export … from` and bare
// `import '…'`. Only ./ and ../ paths: the game has no other kind. A false
// match (the same words inside a string or a comment) costs one 404, which is
// skipped.
const IMPORT_RE = /(?:\bfrom|\bimport)\s*(['"])(\.{1,2}\/[^'"\n]+)\1/g;

function moduleSpecifiers(source) {
  const out = [];
  for (const m of source.matchAll(IMPORT_RE)) out.push(m[2]);
  return out;
}

// A request that asks the server whether `held` is still current, carrying the
// stored copy's own validators. The HTTP cache is left out of it (no-store):
// the answer is the server's — 304 when nothing changed, 200 with the new file
// when something did.
function conditional(href, held) {
  const headers = {};
  const etag = held && held.headers.get('ETag');
  const modified = held && held.headers.get('Last-Modified');
  if (etag) headers['If-None-Match'] = etag;
  else if (modified) headers['If-Modified-Since'] = modified;
  return fetch(new Request(href, { cache: 'no-store', headers }));
}

async function sameBytes(a, b) {
  const [x, y] = await Promise.all([a.arrayBuffer(), b.arrayBuffer()]);
  if (x.byteLength !== y.byteLength) return false;
  const p = new Uint8Array(x), q = new Uint8Array(y);
  for (let i = 0; i < p.length; i++) if (p[i] !== q[i]) return false;
  return true;
}

// Puts `urls` and every module they import into `cache`, and returns the set
// of URLs it holds afterwards. `missingOnly` reads a file already in the cache
// from there instead of the network, so a top-up costs only what is missing.
// `base` is the snapshot an update is built from: a file it holds is asked
// for conditionally and copied across when the server answers 304. `fetched`
// holds the new files the update check has already downloaded, used as they
// are. Never throws: a file that will not come now is fetched again the next
// time it is asked for.
async function precacheGame(cache, urls, { missingOnly = false, mode = FETCH_MODE, base = null, fetched = null } = {}) {
  const seen = new Set();
  const held = new Set();
  let queue = urls.map((u) => new URL(u, self.location.href).href);
  while (queue.length) {
    const batch = [...new Set(queue)].filter((u) => !seen.has(u));
    queue = [];
    batch.forEach((u) => seen.add(u));
    await Promise.all(batch.map(async (href) => {
      try {
        let res = missingOnly ? await cache.match(href) : null;
        const hit = !!res;
        if (!res && fetched && fetched.has(href)) {
          res = fetched.get(href);
          fetched.delete(href);
        }
        if (!res && base) {
          const old = await base.match(href);
          if (old) {
            const fresh = await conditional(href, old);
            res = fresh.status === 304 ? old : fresh;
          }
        }
        if (!res) res = await fetch(new Request(href, { cache: mode }));
        if (!res || !res.ok) return;
        const pathname = new URL(href).pathname;
        if (pathname.endsWith('.js')) {
          const text = await res.clone().text();
          for (const spec of moduleSpecifiers(text)) queue.push(new URL(spec, href).href);
        } else if (pathname.endsWith('/') || pathname.endsWith('.html')) {
          // Import maps pin changed modules to one release, so an older HTTP
          // cache cannot mix incompatible exports into an updated page. Cache
          // those exact URLs too; installed apps need the mapped URLs offline.
          const html = await res.clone().text();
          const map = html.match(/<script\b[^>]*id=["']ju-web-art-map["'][^>]*>([\s\S]*?)<\/script>/i);
          if (map) for (const spec of Object.values(JSON.parse(map[1]).imports || {})) {
            if (typeof spec === 'string' && /^\.{1,2}\//.test(spec)) queue.push(new URL(spec, href).href);
          }
        }
        if (!hit) await cache.put(href, res);
        held.add(href);
      } catch (e) { /* offline or refused: leave it to the fetch handler */ }
    }));
  }
  return { seen, held, complete: seen.size === held.size, missing: [...seen].filter((url) => !held.has(url)) };
}

// ---- snapshots ----------------------------------------------------------------
const ownSnapshot = (name) => name.startsWith(SNAPSHOT);

async function readMark(cache) {
  try {
    const res = await cache.match(MARK);
    return res ? await res.json() : null;
  } catch (e) { return null; }
}
function writeMark(cache, info) {
  return cache.put(MARK, new Response(JSON.stringify(info), { headers: { 'Content-Type': 'application/json' } }));
}

// Every snapshot that may be served, newest first. A snapshot without its
// record never finished and is not served.
async function readySnapshots() {
  const out = [];
  for (const name of (await caches.keys()).filter(ownSnapshot)) {
    const info = await readMark(await caches.open(name));
    if (info && info.ready) out.push({ name, info });
  }
  return out.sort((a, b) => (b.info.created || 0) - (a.info.created || 0));
}

// The snapshot a newly opened page runs: the newest ready one. Remembered until
// a new snapshot is ready (or the worker restarts).
let newestName = null;
function newest() {
  if (!newestName) newestName = readySnapshots().then((list) => (list.length ? list[0].name : null), () => null);
  return newestName;
}

// The files a snapshot holds, from its record, for the fetch handler's "is
// this part of the game?" question.
const fileSets = new Map();
async function filesOf(name, cache) {
  if (!fileSets.has(name)) {
    const info = await readMark(cache);
    fileSets.set(name, info && Array.isArray(info.files) ? new Set(info.files) : null);
  }
  return fileSets.get(name);
}

// Which snapshot each open page was served from: its later requests come from
// the same one, even after a newer snapshot is ready. Lost when the worker
// restarts, and then a page's requests come from the newest snapshot.
const clientSnapshot = new Map();
function remember(clientId, name) {
  if (!clientId || !name) return;
  clientSnapshot.delete(clientId);
  clientSnapshot.set(clientId, name);
  while (clientSnapshot.size > 64) clientSnapshot.delete(clientSnapshot.keys().next().value);
}

// Deletes every snapshot that is neither the newest ready one, nor in use by an
// open page, nor `building`.
async function pruneSnapshots(building) {
  const keep = new Set();
  const list = await readySnapshots();
  if (list.length) keep.add(list[0].name);
  try {
    for (const client of await self.clients.matchAll({ type: 'window' })) {
      const name = clientSnapshot.get(client.id);
      if (name) keep.add(name);
    }
  } catch (e) { /* no client list: keep only the newest */ }
  for (const name of (await caches.keys()).filter(ownSnapshot)) {
    if (keep.has(name) || name === building) continue;
    await caches.delete(name);
    fileSets.delete(name);
  }
}

// Runs `task` over `items`, at most `limit` at a time.
async function pool(items, limit, task) {
  let next = 0;
  const lanes = Array.from({ length: Math.min(limit, items.length) }, async () => {
    while (next < items.length) await task(items[next++]);
  });
  await Promise.all(lanes);
}

// Has any file of `live` changed on the server? true, false, or null when that
// could not be found out (offline, a refused request). A file whose validators
// changed but whose bytes did not (a redeploy touches every file's date) is
// stored again with the new validators, so the next check gets a 304 for it.
// A changed file's new copy goes into `fetched`, so the update does not
// download it a second time.
async function changedOnServer(live, files, fetched) {
  let changed = false, unknown = false;
  await pool(files, PARALLEL, async (href) => {
    if (changed) return;
    try {
      const held = await live.match(href);
      if (!held) { unknown = true; return; }
      const fresh = await conditional(href, held);
      if (fresh.status === 304) return;
      if (!fresh.ok) { unknown = true; return; }
      if (await sameBytes(fresh.clone(), held)) await live.put(href, fresh);
      else { changed = true; fetched.set(href, fresh); }
    } catch (e) { unknown = true; }
  });
  return changed ? true : (unknown ? null : false);
}

// The background update: at most one at a time and one per CHECK_EVERY_MS.
// Resolves when the check (and any new snapshot) is done; never rejects.
let refreshing = null;
let lastCheck = 0;
function refresh(now = Date.now()) {
  if (DEV || refreshing) return refreshing || Promise.resolve();
  if (self.navigator && self.navigator.onLine === false) return Promise.resolve();
  refreshing = (async () => {
    const liveName = await newest();
    if (!liveName) return;
    const live = await caches.open(liveName);
    const info = (await readMark(live)) || { ready: true, created: 0 };
    if (now - Math.max(lastCheck, info.checked || 0) < CHECK_EVERY_MS) return;
    lastCheck = now;
    await pruneSnapshots(null);
    const fetched = new Map();
    const changed = Array.isArray(info.files) ? await changedOnServer(live, info.files, fetched) : true;
    if (changed === null) return;
    if (!changed) { await writeMark(live, { ...info, ready: true, checked: now }); return; }
    const name = SNAPSHOT + now;
    const next = await caches.open(name);
    const result = await precacheGame(next, [...SHELL, ENTRY], { base: live, fetched });
    if (!result.complete) {
      await caches.delete(name);
      return;
    }
    await writeMark(next, { ready: true, created: now, checked: now, files: [...result.seen] });
    newestName = null; // the next page opened runs the new snapshot
  })().catch(() => { /* try again on a later visit */ }).finally(() => { refreshing = null; });
  return refreshing;
}

// ---- lifecycle ----------------------------------------------------------------
// Fills a new snapshot from the network and marks it ready, complete or not:
// it is the only copy there is, and the page's top-up fills what is missing.
async function firstSnapshot() {
  const now = Date.now();
  const name = SNAPSHOT + now;
  const cache = await caches.open(name);
  const result = await precacheGame(cache, [...SHELL, ENTRY], { mode: FETCH_MODE });
  await writeMark(cache, { ready: true, created: now, checked: now, files: [...result.seen] });
  newestName = null;
  return name;
}

self.addEventListener('install', (event) => {
  event.waitUntil((async () => {
    await firstSnapshot();
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    const names = await caches.keys();
    await Promise.all(names.filter((n) => n.startsWith('ju-') && !ownSnapshot(n)).map((n) => caches.delete(n)));
    newestName = null;
    await self.clients.claim();
  })());
});

// The page asks after every online boot (js/ui/install.js): fetch whatever the
// install could not (a dropped connection mid-install). Files already held are
// read from the cache, so when nothing is missing this costs no network at all.
self.addEventListener('message', (event) => {
  if (!event.data || event.data.type !== 'ju-precache') return;
  event.waitUntil((async () => {
    const name = (await newest()) || (await firstSnapshot());
    const cache = await caches.open(name);
    const result = await precacheGame(cache, [...SHELL, ENTRY], { missingOnly: true });
    const info = await readMark(cache);
    const files = [...result.seen];
    if (info && (!Array.isArray(info.files) || info.files.join('\n') !== files.join('\n'))) {
      try { await writeMark(cache, { ...info, files }); } catch (e) { /* kept as it was */ }
      fileSets.delete(name);
    }
    if (event.source) event.source.postMessage({ type: 'ju-precached', count: result.held.size, complete: result.complete, missingCount: result.missing.length });
  })());
});

// ---- requests -----------------------------------------------------------------
// Development: network first, the cache only when the network fails.
async function networkFirst(req, url) {
  try {
    // Plain GET by URL (mode-safe for navigations); 'reload' bypasses the
    // HTTP cache so the server must answer with real, current bytes.
    const fresh = await fetch(new Request(url.href, { cache: 'reload' }));
    const name = fresh && fresh.ok ? await newest() : null;
    if (name) (await caches.open(name)).put(req, fresh.clone());
    return fresh;
  } catch (err) {
    return offlineAnswer(req, err);
  }
}

async function offlineAnswer(req, err) {
  const cached = await caches.match(req, { ignoreSearch: req.mode === 'navigate' });
  if (cached) return cached;
  if (req.mode === 'navigate') {
    const shell = (await caches.match(INDEX)) || (await caches.match(ROOT));
    if (shell) return shell;
  }
  throw err;
}

// Everywhere else: the page's snapshot first. A navigation picks the newest
// ready snapshot and starts the background check; a file the snapshot lacks
// comes from the network, and is kept when it belongs to the game.
async function cacheFirst(event, req, url) {
  const navigate = req.mode === 'navigate';
  const name = (!navigate && event.clientId && clientSnapshot.get(event.clientId)) || (await newest());
  if (navigate) remember(event.resultingClientId, name);
  const cache = name ? await caches.open(name) : null;
  const hit = cache ? await cache.match(req, { ignoreSearch: navigate }) : undefined;
  if (hit) {
    const after = navigate
      ? new Promise((resolve) => setTimeout(resolve, CHECK_DELAY_MS)).then(() => refresh()).catch(() => {})
      : undefined;
    return { response: hit, after };
  }
  try {
    const fresh = await fetch(new Request(url.href, { cache: FETCH_MODE }));
    if (fresh && fresh.ok && cache) {
      const files = await filesOf(name, cache);
      if (files ? files.has(url.href) : !navigate) cache.put(req, fresh.clone());
    }
    return { response: fresh };
  } catch (err) {
    return { response: await offlineAnswer(req, err) };
  }
}

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  if (DEV) {
    event.respondWith(networkFirst(req, url));
    return;
  }
  // The update check outlives the response: keep the worker alive for it.
  let settle = () => {};
  if (req.mode === 'navigate' && typeof event.waitUntil === 'function') {
    event.waitUntil(new Promise((resolve) => { settle = resolve; }));
  }
  event.respondWith(cacheFirst(event, req, url).then(
    (out) => { settle(out.after); return out.response; },
    (err) => { settle(); throw err; },
  ));
});
