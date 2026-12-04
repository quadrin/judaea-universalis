// UI verification — SPEC §318: a second visit is fast.
//
// The game is served as GitHub Pages serves it: a host that is not a
// development host (ju.test, mapped to this machine), an ETag on every file,
// 304 for a matching If-None-Match, max-age=600. Then:
//
//   1. First visit: the province raster is built (and stored); the service
//      worker installs through the HTTP cache, so the game's files are not
//      downloaded a second time. The Iron Age chapter builds its own raster.
//   2. A deploy changes one module. Second visit: answered entirely from the
//      worker's snapshot (no request reaches the server while it boots), with
//      the stored rasters for the atlas and the Iron Age chapter. After the
//      page is up the worker checks every file with its ETag: 304s, and the one
//      changed file.
//   3. Third visit: again no request while booting, and the deployed module
//      is the one running.
//
// The worker checks at most every five minutes; the test clears the time of
// the last check in the snapshot's record (which the page can reach through
// Cache Storage) instead of waiting.
import { createRequire } from 'module';
import http from 'http';
import { readFile } from 'fs/promises';
import { createHash } from 'crypto';
const require = createRequire((process.env.JU_PW_DIR || '/tmp') + '/');
const { chromium } = require('playwright');
// The first boot and the Iron Age chapter each build a raster: minutes on
// SwiftShader (see uitest18).
const BOOT_MS = Number(process.env.JU_BOOT_TIMEOUT || 480000);
const ROOT = process.env.JU_ROOT || new URL('../..', import.meta.url).pathname;
const TYPES = { js: 'text/javascript', css: 'text/css', html: 'text/html', png: 'image/png', webp: 'image/webp', ico: 'image/x-icon', json: 'application/json', webmanifest: 'application/manifest+json' };

const overrides = new Map();
let log = [];
const server = http.createServer(async (req, res) => {
  let p = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  if (p.endsWith('/')) p += 'index.html';
  if (p.includes('..')) { res.writeHead(400); res.end(); return; }
  const entry = { path: p, conditional: !!req.headers['if-none-match'], status: 0, bytes: 0 };
  log.push(entry);
  try {
    const body = overrides.has(p) ? Buffer.from(overrides.get(p)) : await readFile(ROOT + p);
    const etag = '"' + createHash('sha1').update(body).digest('hex').slice(0, 16) + '"';
    const headers = { ETag: etag, 'Cache-Control': 'max-age=600', 'Content-Type': TYPES[p.split('.').pop()] || 'application/octet-stream' };
    if (req.headers['if-none-match'] === etag) { entry.status = 304; res.writeHead(304, headers); res.end(); return; }
    entry.status = 200;
    entry.bytes = body.length;
    res.writeHead(200, headers);
    res.end(body);
  } catch (e) { entry.status = 404; res.writeHead(404); res.end('not found'); }
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const PORT = server.address().port;
const URL_ = `http://ju.test:${PORT}/`;

let failures = 0;
const ok = (cond, msg) => { if (cond) console.log('  PASS', msg); else { failures++; console.error('  FAIL', msg); } };
const MB = (n) => (n / 1e6).toFixed(1) + ' MB';
const sum = (entries) => entries.reduce((n, e) => n + e.bytes, 0);

const browser = await chromium.launch({
  executablePath: process.env.JU_CHROMIUM || '/opt/pw-browsers/chromium',
  args: ['--enable-unsafe-swiftshader', '--host-resolver-rules=MAP ju.test 127.0.0.1',
    `--unsafely-treat-insecure-origin-as-secure=http://ju.test:${PORT}`],
});
const context = await browser.newContext({ viewport: { width: 1280, height: 800 } });
const page = await context.newPage();
const errors = [];
page.on('pageerror', (e) => errors.push(String(e)));
page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });

const raster = () => page.evaluate(() => window._renderer.provinceRasterInfo());
const idHash = () => page.evaluate(() => {
  const a = window._renderer.idArray;
  let h = 2166136261;
  for (let i = 0; i < a.length; i++) { h ^= a[i]; h = Math.imul(h, 16777619); }
  return (h >>> 0).toString(16);
});
async function startScreen() {
  await page.waitForSelector('.bm-card.current', { timeout: BOOT_MS });
}
async function startIronAge() {
  const first = (await page.locator('.bm-card.current').textContent()) || '';
  if (!first.includes('Kingdom Divided')) throw new Error('first chapter is not 931 BCE: ' + first.slice(0, 40));
  await page.locator('.bm-card.current').click({ timeout: BOOT_MS });
  await page.waitForSelector('.nation-card', { timeout: BOOT_MS });
  await page.locator('.nation-card').first().click({ timeout: BOOT_MS });
  await page.waitForFunction(() => window._ctx && window._ctx.game, null, { timeout: BOOT_MS });
}
// The worker's snapshot record: ready, its file list, when it was last checked.
const snapshots = () => page.evaluate(async () => {
  const out = [];
  for (const name of await caches.keys()) {
    const res = await (await caches.open(name)).match(new URL('./__ju-snapshot', location.href).href);
    if (res) out.push({ name, ...(await res.json()) });
  }
  return out;
});
async function until(test, ms) {
  const end = Date.now() + ms;
  while (Date.now() < end) {
    if (await test()) return true;
    await new Promise((r) => setTimeout(r, 500));
  }
  return false;
}
const forgetLastCheck = () => page.evaluate(async () => {
  const key = new URL('./__ju-snapshot', location.href).href;
  for (const name of await caches.keys()) {
    const cache = await caches.open(name);
    const res = await cache.match(key);
    if (!res) continue;
    const info = await res.json();
    await cache.put(key, new Response(JSON.stringify({ ...info, checked: 0 }), { headers: { 'Content-Type': 'application/json' } }));
  }
});

try {
  // --- 1. first visit ---------------------------------------------------------
  await page.goto(URL_, { waitUntil: 'commit', timeout: BOOT_MS });
  await startScreen();
  const pageBytes = sum(log.filter((e) => e.status === 200));
  ok((await raster()).source === 'built', 'first visit: the province raster is built');
  const atlasHash = await idHash();
  // Wait (by polling from here: a promise is not a reliable waitForFunction
  // predicate) for the worker to control the page and hold a ready snapshot.
  await until(async () => (await page.evaluate(() => !!navigator.serviceWorker.controller))
    && (await snapshots()).some((s) => s.ready), 120000);
  const firstVisit = sum(log.filter((e) => e.status === 200));
  const snaps1 = await snapshots();
  ok(snaps1.length === 1 && snaps1[0].files.length > 240, `the worker holds one snapshot of the game (${snaps1[0] && snaps1[0].files.length} files)`);
  ok(firstVisit < pageBytes * 1.2,
    `the install does not download the game again: ${MB(firstVisit)} in all, the page itself ${MB(pageBytes)}`);
  await startIronAge();
  ok((await raster()).source === 'built', 'the Iron Age chapter builds its own raster');
  const ironHash = await idHash();

  // --- 2. a deploy, then a second visit ---------------------------------------
  const BUS = 'js/core/bus.js';
  overrides.set('/' + BUS, (await readFile(ROOT + BUS, 'utf8')) + '\n// deployed by uitest79\n');
  await forgetLastCheck();
  log = [];
  const t2 = Date.now();
  await page.reload({ waitUntil: 'commit', timeout: BOOT_MS });
  await startScreen();
  const boot2 = Date.now() - t2;
  // The page's own requests are plain; the worker's update check (ten seconds
  // after the visit) asks with an ETag, every one.
  const plain = () => log.filter((e) => !e.conditional);
  ok(plain().length === 0, `second visit: no request of the page reaches the server while the game boots (${plain().length})`);
  const r2 = await raster();
  ok(r2.source === 'cache' && (await idHash()) === atlasHash, `the stored atlas raster is used (${r2.ms} ms), identical to the built one`);
  ok(!(await page.evaluate(async (bus) => (await (await fetch(bus)).text()).includes('deployed'), BUS)),
    'the page runs the snapshot it was opened with');
  // The worker checks ten seconds after the visit; wait for the new snapshot.
  await until(async () => (await snapshots()).filter((s) => s.ready).length >= 2, 120000);
  const check = log.slice();
  const full = check.filter((e) => e.status === 200);
  ok(plain().length === 0 && check.filter((e) => e.status === 304).length > 240,
    `the check asks with ETags and gets 304s (${check.length} requests, ${plain().length} without an ETag)`);
  ok(full.length >= 1 && full.every((e) => e.path === '/' + BUS), `only the changed file is downloaded (${full.map((e) => e.path).join(', ')}, ${MB(sum(full))})`);
  ok((await snapshots()).filter((s) => s.ready).length === 2, 'the deploy is ready as a second snapshot');
  await startIronAge();
  const r2i = await raster();
  ok(r2i.source === 'cache' && (await idHash()) === ironHash, `the stored Iron Age raster is used (${r2i.ms} ms), identical to the built one`);

  // --- 3. third visit -------------------------------------------------------
  log = [];
  const t3 = Date.now();
  await page.reload({ waitUntil: 'commit', timeout: BOOT_MS });
  await startScreen();
  const boot3 = Date.now() - t3;
  ok(log.length === 0, `third visit: no request reaches the server while the game boots (${log.length}; the next check is five minutes away)`);
  ok(await page.evaluate(async (bus) => (await (await fetch(bus)).text()).includes('deployed by uitest79'), BUS),
    'and the deployed module is the one running');
  console.log(`  (start screen: second visit ${(boot2 / 1000).toFixed(1)} s, third ${(boot3 / 1000).toFixed(1)} s)`);
} catch (e) {
  ok(false, String(e.message || e).split('\n')[0]);
}

ok(errors.length === 0, 'no page errors' + (errors.length ? ': ' + errors.slice(0, 3).join(' | ') : ''));
await browser.close();
server.close();
console.log(failures ? `${failures} FAILED` : 'ALL PASS');
process.exit(failures ? 1 : 0);
