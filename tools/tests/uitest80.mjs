// UI verification — SPEC §319: the loading bar.
//
// The game is served as GitHub Pages serves it (a host that is not a
// development host, an ETag on every file). The bar is read from the page
// every 300 ms while the game boots:
//
//   1. First visit: the province map is built. The bar is there from the
//      start, never runs backwards, shows its steps, and moves while the map
//      is drawn (the ID pass runs in bands, with a paint between them). The
//      boot's times are kept for the next one.
//   2. Second visit: the map is read from storage. The bar never shows the
//      build, never runs backwards, and the start screen replaces it.
import { createRequire } from 'module';
import http from 'http';
import { readFile } from 'fs/promises';
import { createHash } from 'crypto';
const require = createRequire((process.env.JU_PW_DIR || '/tmp') + '/');
const { chromium } = require('playwright');
const BOOT_MS = Number(process.env.JU_BOOT_TIMEOUT || 480000);
const ROOT = process.env.JU_ROOT || new URL('../..', import.meta.url).pathname;
const TYPES = { js: 'text/javascript', css: 'text/css', html: 'text/html', png: 'image/png', webp: 'image/webp', ico: 'image/x-icon', json: 'application/json', webmanifest: 'application/manifest+json' };

const server = http.createServer(async (req, res) => {
  let p = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  if (p.endsWith('/')) p += 'index.html';
  if (p.includes('..')) { res.writeHead(400); res.end(); return; }
  try {
    const body = await readFile(ROOT + p);
    const etag = '"' + createHash('sha1').update(body).digest('hex').slice(0, 16) + '"';
    const headers = { ETag: etag, 'Cache-Control': 'max-age=600', 'Content-Type': TYPES[p.split('.').pop()] || 'application/octet-stream' };
    if (req.headers['if-none-match'] === etag) { res.writeHead(304, headers); res.end(); return; }
    res.writeHead(200, headers);
    res.end(body);
  } catch (e) { res.writeHead(404); res.end('not found'); }
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const PORT = server.address().port;
const URL_ = `http://ju.test:${PORT}/`;

let failures = 0;
const ok = (cond, msg) => { if (cond) console.log('  PASS', msg); else { failures++; console.error('  FAIL', msg); } };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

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

// Reads the bar until the start screen replaces it.
async function watch() {
  const samples = [];
  const end = Date.now() + BOOT_MS;
  while (Date.now() < end) {
    const s = await page.evaluate(() => {
      const el = document.getElementById('boot-progress');
      return {
        bar: !!el,
        pct: el ? Number(el.getAttribute('aria-valuenow')) : null,
        width: el ? parseFloat(el.querySelector('.loading-fill').style.width || '0') : null,
        text: el ? el.querySelector('.loading-pct').textContent : '',
        label: el ? el.querySelector('.loading-label').textContent : '',
        done: !!document.querySelector('.bm-card.current'),
      };
    }).catch(() => null);
    if (s) {
      samples.push(s);
      if (s.done) break;
    }
    await sleep(300);
  }
  return samples;
}
const monotonic = (xs) => xs.every((v, i) => i === 0 || v >= xs[i - 1] - 1e-9);
const savedRecord = () => page.evaluate(() => JSON.parse(localStorage.getItem('ju-boot') || 'null'));

try {
  // --- 1. first visit: the map is built ----------------------------------------
  await page.goto(URL_, { waitUntil: 'commit', timeout: BOOT_MS });
  const s1 = await watch();
  const bar1 = s1.filter((s) => s.bar);
  ok(s1.length && s1[s1.length - 1].done, 'first visit: the start screen appears');
  ok(bar1.length >= 10, `the bar is on screen while the game boots (${bar1.length} readings)`);
  ok(monotonic(bar1.map((s) => s.width)) && monotonic(bar1.map((s) => s.pct)),
    `it never runs backwards (${bar1.map((s) => s.pct).join(' ')})`);
  ok(bar1.every((s) => s.text === s.pct + '%'), 'the number shown is the bar\'s value');
  const drawing = bar1.filter((s) => s.label === 'Drawing the province borders').map((s) => s.pct);
  ok(new Set(drawing).size >= 5, `it moves while the province map is drawn (${[...new Set(drawing)].join(', ')})`);
  const labels1 = [...new Set(bar1.map((s) => s.label))];
  ok(labels1.includes('Checking the province borders') && labels1.indexOf('Drawing the province borders') < labels1.indexOf('Checking the province borders'),
    `it names its steps in order (${labels1.join(' → ')})`);
  ok(Math.max(...bar1.map((s) => s.pct)) >= 85, `it is near the end when the start screen comes (${Math.max(...bar1.map((s) => s.pct))}%)`);
  const r1 = await page.evaluate(() => window._renderer.provinceRasterInfo());
  ok(r1.source === 'built' && r1.stored, 'the map was built in bands and stored');
  const rec1 = await savedRecord();
  ok(rec1 && rec1.map === 'stored' && rec1.times['map-pass'] > 0 && rec1.bytes > 1e7 && rec1.filesShare > 0,
    `the boot's times are kept for the next (${rec1 && JSON.stringify({ map: rec1.map, pass: rec1.times['map-pass'], filesShare: rec1.filesShare })})`);

  // --- 2. second visit: the map is read -----------------------------------------
  await sleep(3000); // the store's write
  await page.reload({ waitUntil: 'commit', timeout: BOOT_MS });
  const s2 = await watch();
  const bar2 = s2.filter((s) => s.bar);
  ok(s2.length && s2[s2.length - 1].done, 'second visit: the start screen appears');
  ok(bar2.length >= 2, `the bar is on screen (${bar2.length} readings)`);
  ok(monotonic(bar2.map((s) => s.width)), `it never runs backwards (${bar2.map((s) => s.pct).join(' ')})`);
  ok(!bar2.some((s) => s.label === 'Drawing the province borders'), 'it does not show a build');
  const r2 = await page.evaluate(() => window._renderer.provinceRasterInfo());
  ok(r2.source === 'cache', `the map was read from storage (${r2.ms} ms)`);
  const rec2 = await savedRecord();
  ok(rec2 && rec2.map === 'read' && rec2.times['map-pass'] === rec1.times['map-pass'],
    'the record says the map was read, and keeps the build time');
  ok(!(await page.evaluate(() => !!document.getElementById('boot-progress'))), 'the start screen has replaced the bar');
} catch (e) {
  ok(false, String(e.message || e).split('\n')[0]);
}

ok(errors.length === 0, 'no page errors' + (errors.length ? ': ' + errors.slice(0, 3).join(' | ') : ''));
await browser.close();
server.close();
console.log(failures ? `${failures} FAILED` : 'ALL PASS');
process.exit(failures ? 1 : 0);
