// Headless regression — SPEC §318: the province raster is stored and reused.
//
// js/map/raster_cache.js runs here against an in-memory IndexedDB, so the test
// needs no browser. It checks the run-length codec on a raster shaped like the
// real one, that the hashes see a one-byte change, that a stored raster
// survives a reopen, that a corrupt record is refused before anything is
// written, that the store keeps only the most recently used records, and that
// a store that is missing, failing or hanging gives "no cache" in bounded time
// rather than an error or a stall.
import {
  openRasterCache, hashBytes, hashParts, encodeRaster, decodeRaster, RASTER_CACHE_MAX,
} from '../../js/map/raster_cache.js';

let failures = 0;
const ok = (cond, msg) => {
  if (cond) console.log('  PASS', msg);
  else { failures++; console.error('  FAIL', msg); }
};

// ------------------------------------------------------------ an IndexedDB --
// Just what raster_cache.js uses: open with an upgrade, one object store with
// a keyPath, getAll/put/delete, and transactions that complete. Values are
// structured-cloned, as the real store does.
function memoryIndexedDB({ failOpen = false, hangOpen = false } = {}) {
  const dbs = new Map();
  const later = (fn) => setTimeout(fn, 0);
  const self = {
    dbs,
    failWrites: false, // set: every put aborts its transaction (a full disk)
    open(name, version) {
      const req = {};
      later(() => {
        if (hangOpen) return;
        if (failOpen) { req.error = new Error('denied'); if (req.onerror) req.onerror(); return; }
        let db = dbs.get(name);
        const fresh = !db || db.version < version;
        if (!db) {
          db = { version, stores: new Map() };
          dbs.set(name, db);
        }
        const handle = {
          objectStoreNames: { contains: (s) => db.stores.has(s) },
          createObjectStore: (s, opts) => { db.stores.set(s, { keyPath: opts.keyPath, rows: new Map() }); },
          close() { this.closed = true; },
          transaction(storeName) {
            const store = db.stores.get(storeName);
            const tx = {};
            let pending = 0;
            const done = () => { if (--pending === 0) later(() => tx.oncomplete && tx.oncomplete()); };
            const op = (fn) => {
              pending++;
              const r = {};
              later(() => { r.result = fn(); if (r.onsuccess) r.onsuccess(); done(); });
              return r;
            };
            tx.objectStore = () => ({
              getAll: () => op(() => [...store.rows.values()].map((v) => structuredClone(v))),
              put: (value) => {
                if (!self.failWrites) return op(() => { store.rows.set(value[store.keyPath], structuredClone(value)); });
                pending++;
                later(() => tx.onabort && tx.onabort());
                return {};
              },
              delete: (key) => op(() => { store.rows.delete(key); }),
            });
            later(() => { if (pending === 0 && tx.oncomplete) tx.oncomplete(); });
            return tx;
          },
        };
        req.result = handle;
        if (fresh) { db.version = version; if (req.onupgradeneeded) req.onupgradeneeded(); }
        if (req.onsuccess) req.onsuccess();
      });
      return req;
    },
  };
  return self;
}

// --------------------------------------------------------------- the codec --
// A raster shaped like the real one: wide bands of one id with sea between.
const W = 1200, H = 700, N = 415;
const raster = new Uint16Array(W * H);
for (let y = 0; y < H; y++) {
  for (let x = 0; x < W; x++) {
    const sea = ((x - 600) ** 2 / 500 ** 2 + (y - 350) ** 2 / 300 ** 2) > 1;
    raster[y * W + x] = sea ? 0 : 1 + ((Math.floor(x / 37) * 7 + Math.floor(y / 29) * 13) % N);
  }
}
const encoded = encodeRaster(raster);
ok(encoded.values.length === encoded.lengths.length && encoded.values.length < raster.length / 20,
  `the raster encodes as runs (${encoded.values.length} runs for ${raster.length} texels)`);
const back = new Uint16Array(raster.length);
ok(decodeRaster(encoded, back, N) && back.every((v, i) => v === raster[i]), 'decoding gives the raster back exactly');
const asStored = { values: encoded.values.buffer.slice(0), lengths: encoded.lengths.buffer.slice(0) };
const back2 = new Uint16Array(raster.length);
ok(decodeRaster(asStored, back2, N) && back2.every((v, i) => v === raster[i]), 'decoding from stored ArrayBuffers works too');

const target = new Uint16Array(raster.length).fill(7);
ok(!decodeRaster(encoded, target, 300) && target.every((v) => v === 7), 'an id above the province count is refused, and nothing is written');
ok(!decodeRaster(encoded, new Uint16Array(raster.length + 1), N), 'runs that do not cover the frame exactly are refused');
ok(!decodeRaster({ values: new Uint16Array([1, 2]), lengths: new Uint32Array([3]) }, new Uint16Array(3), N), 'mismatched run arrays are refused');
ok(!decodeRaster(null, back, N) && !decodeRaster({}, back, N), 'a missing record is refused');

// -------------------------------------------------------------- the hashes --
const land = new Uint8Array(W * H).map((_, i) => (raster[i] ? 255 : 0));
const h0 = hashBytes(land);
land[12345] ^= 1;
ok(hashBytes(land) !== h0 && /^[0-9a-f]{16}$/.test(h0), 'a one-byte change to the land mask changes its hash');
land[12345] ^= 1;
ok(hashBytes(land) === h0, 'the same bytes hash the same');
ok(hashBytes(new Uint8Array(land.buffer, 1, 1000)) === hashBytes(land.slice(1, 1001)), 'an unaligned view hashes like a copy');
ok(hashParts(['ab', 'c']) !== hashParts(['a', 'bc']), 'parts are kept apart');
ok(hashParts([1, { a: [1, 2] }, 'x']) === hashParts([1, { a: [1, 2] }, 'x'])
  && hashParts([1, { a: [1, 2] }, 'x']) !== hashParts([1, { a: [1, 3] }, 'x']), 'structured parts hash by value');

// --------------------------------------------------------------- the store --
let clock = 1000;
const now = () => clock++;
const idb = memoryIndexedDB();
const c1 = await openRasterCache({ indexedDB: idb, now });
ok(c1 && c1.size === 0 && c1.get('k-atlas') === null, 'a new store opens empty');
c1.put('k-atlas', encoded, { W, H, N });
ok(c1.get('k-atlas') !== null, 'a stored raster is found at once, before the disk write lands');
await c1.flush();

const c2 = await openRasterCache({ indexedDB: idb, now });
const rec = c2 && c2.get('k-atlas');
const restored = new Uint16Array(raster.length);
ok(rec && rec.W === W && rec.runs === encoded.values.length && decodeRaster(rec, restored, N)
  && restored.every((v, i) => v === raster[i]), 'reopened, the store gives the same raster back');

// The store is full (atlas + three), the atlas is used again (as every boot
// does), and three more arrive: the three least recently used go, the atlas
// does not, though it was stored first.
for (let i = 0; i < RASTER_CACHE_MAX - 1; i++) c2.put('k-old-' + i, encoded, { W, H, N });
c2.get('k-atlas');
for (let i = RASTER_CACHE_MAX - 1; i < 2 * RASTER_CACHE_MAX - 2; i++) c2.put('k-old-' + i, encoded, { W, H, N });
await c2.flush();
const c3 = await openRasterCache({ indexedDB: idb, now });
ok(c3.size === RASTER_CACHE_MAX, `the store keeps ${RASTER_CACHE_MAX} records (${c3.size})`);
ok(c3.get('k-atlas') !== null, 'the most recently used raster is kept, though it was stored first');
ok(c3.get('k-old-0') === null && c3.get('k-old-1') === null && c3.get('k-old-2') === null,
  'the least recently used are pruned');
c3.drop('k-atlas');
await c3.flush();
ok((await openRasterCache({ indexedDB: idb, now })).get('k-atlas') === null, 'a dropped record is gone on disk too');

// ------------------------------------------------------------ degradations --
ok(await openRasterCache({ indexedDB: null }) === null, 'no IndexedDB: no cache, no error');
ok(await openRasterCache({ indexedDB: memoryIndexedDB({ failOpen: true }) }) === null, 'a refused open: no cache, no error');
const t0 = Date.now();
ok(await openRasterCache({ indexedDB: memoryIndexedDB({ hangOpen: true }), timeoutMs: 200 }) === null
  && Date.now() - t0 < 2000, 'an open that never answers: no cache, after the timeout');
// The renderer opens the store, then works synchronously (shaders, the land
// canvas) before it waits for it. Its events cannot arrive while that runs, so
// that time must not count against the timeout: here the work takes longer
// than the timeout, and the store must still be there.
{
  const busy = memoryIndexedDB();
  const seeded = await openRasterCache({ indexedDB: busy, now });
  seeded.put('k-atlas', encoded, { W, H, N });
  await seeded.flush();
  const pending = openRasterCache({ indexedDB: busy, now, timeoutMs: 200 });
  const until = Date.now() + 400;
  while (Date.now() < until) { /* the renderer's synchronous work */ }
  const late = await pending;
  ok(late !== null && late.get('k-atlas') !== null,
    'synchronous work longer than the timeout, between open and wait: the store is still used');
}
// A put says whether it reached the disk, so the renderer can say so.
{
  const disk = memoryIndexedDB();
  const cache = await openRasterCache({ indexedDB: disk, now });
  ok(await cache.put('k-ok', encoded, { W, H, N }) === true, 'a put that is written resolves to true');
  disk.failWrites = true;
  ok(await cache.put('k-full', encoded, { W, H, N }) === false, 'a put the disk refuses resolves to false, and does not throw');
}
const throwing = { open() { throw new Error('SecurityError'); } };
ok(await openRasterCache({ indexedDB: throwing }) === null, 'an open that throws: no cache, no error');

console.log(failures ? `${failures} FAILED` : 'ALL PASS');
process.exit(failures ? 1 : 0);
