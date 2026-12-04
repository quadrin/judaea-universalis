// js/map/raster_cache.js — the province raster, remembered between visits (SPEC §318).
//
// The province-ID raster is one fullscreen pass over 46M texels against every
// seed, a full readback, and two repair passes over the frame in JavaScript.
// It is pure: the same land mask, seeds, rings, shader and repair code give
// the same raster. So the finished raster is stored here after the first
// build, under a key made from all of those inputs, and later boots decode it
// instead of building it. A changed input is a different key, so an old entry
// is never used: it is simply never asked for again, and the oldest entries
// are pruned.
//
// The raster is mostly long runs of one province (143,030 runs in 46M texels
// at the v5 frame), so a plain run-length pair of arrays holds it in under a
// megabyte and decodes in tens of milliseconds. No deflate: it would save a
// few hundred kilobytes and cost more time than the decode.
//
// Everything degrades. With no IndexedDB, a blocked or slow open, a failed
// read or a corrupt record, the renderer builds the raster exactly as before.

const DB_NAME = 'judaea-universalis-map';
const DB_VERSION = 1;
const STORE = 'rasters';
// Records kept. Two rasters exist today (the atlas, and the Iron Age rings the
// three Iron Age chapters share); the spare room holds a release's worth of
// stale keys until they are pruned.
export const RASTER_CACHE_MAX = 4;
// A boot never waits longer than this for the store; past it the raster is
// built as if nothing were stored.
const OPEN_TIMEOUT_MS = 2500;
// Bumped when the record layout below changes.
export const RASTER_FORMAT = 1;

// ---- hashing -------------------------------------------------------------
// Two independent 32-bit lanes (murmur3 rounds with different seeds and a
// per-lane word twist), finalized and printed as 16 hex digits. This keys a
// handful of local records against honest changes, not an adversary.
function round(h, k) {
  k = Math.imul(k, 0xcc9e2d51);
  k = (k << 15) | (k >>> 17);
  k = Math.imul(k, 0x1b873593);
  h ^= k;
  h = (h << 13) | (h >>> 19);
  return (Math.imul(h, 5) + 0xe6546b64) | 0;
}
function fmix(h) {
  h ^= h >>> 16;
  h = Math.imul(h, 0x85ebca6b);
  h ^= h >>> 13;
  h = Math.imul(h, 0xc2b2ae35);
  h ^= h >>> 16;
  return h >>> 0;
}
const hex = (a, b) => a.toString(16).padStart(8, '0') + b.toString(16).padStart(8, '0');

// Hash of the bytes behind any typed array (or ArrayBuffer).
export function hashBytes(data) {
  const bytes = data instanceof ArrayBuffer ? new Uint8Array(data)
    : new Uint8Array(data.buffer, data.byteOffset, data.byteLength);
  const n = bytes.length;
  let a = 0x2545f491 ^ n;
  let b = 0x6c8e9cf5 ^ n;
  const words = n >> 2;
  if ((bytes.byteOffset & 3) === 0) {
    const w = new Uint32Array(bytes.buffer, bytes.byteOffset, words);
    for (let i = 0; i < words; i++) {
      const k = w[i];
      a = round(a, k);
      b = round(b, k ^ (k >>> 7) ^ i);
    }
  } else {
    for (let i = 0; i < words; i++) {
      const j = i << 2;
      const k = (bytes[j] | (bytes[j + 1] << 8) | (bytes[j + 2] << 16) | (bytes[j + 3] << 24)) | 0;
      a = round(a, k);
      b = round(b, k ^ (k >>> 7) ^ i);
    }
  }
  for (let j = words << 2; j < n; j++) {
    a = round(a, bytes[j]);
    b = round(b, bytes[j] ^ 0x5bd1e995);
  }
  return hex(fmix(a), fmix(b));
}

// Hash of a list of parts. Strings are hashed by UTF-16 code unit; numbers,
// arrays and plain objects through JSON; each part is length-prefixed so
// ['ab', 'c'] and ['a', 'bc'] differ.
export function hashParts(parts) {
  let a = 0x1f83d9ab;
  let b = 0x5be0cd19;
  for (const part of parts) {
    const s = typeof part === 'string' ? part : JSON.stringify(part === undefined ? null : part);
    a = round(a, s.length);
    b = round(b, s.length ^ 0x27d4eb2f);
    for (let i = 0; i < s.length; i++) {
      const c = s.charCodeAt(i);
      a = round(a, c);
      b = round(b, c ^ (i << 16));
    }
  }
  return hex(fmix(a), fmix(b));
}

// ---- the raster codec ----------------------------------------------------
// The raster as runs over the row-major array: run j is `lengths[j]` texels of
// province `values[j]`.
export function encodeRaster(idArray) {
  const n = idArray.length;
  let cap = 1 << 16;
  let values = new Uint16Array(cap);
  let lengths = new Uint32Array(cap);
  let runs = 0;
  let i = 0;
  while (i < n) {
    const v = idArray[i];
    let j = i + 1;
    while (j < n && idArray[j] === v) j++;
    if (runs === cap) {
      cap *= 2;
      const nv = new Uint16Array(cap); nv.set(values); values = nv;
      const nl = new Uint32Array(cap); nl.set(lengths); lengths = nl;
    }
    values[runs] = v;
    lengths[runs] = j - i;
    runs++;
    i = j;
  }
  return { values: values.slice(0, runs), lengths: lengths.slice(0, runs) };
}

// Writes the record's raster into `idArray` IN PLACE (every reader holds that
// array, not a copy). Checks before writing that the runs cover the array
// exactly and that no id exceeds `maxId`; returns false, writing nothing,
// when they do not.
export function decodeRaster(record, idArray, maxId) {
  if (!record || !idArray) return false;
  let values, lengths;
  try {
    values = record.values instanceof Uint16Array ? record.values : new Uint16Array(record.values);
    lengths = record.lengths instanceof Uint32Array ? record.lengths : new Uint32Array(record.lengths);
  } catch (e) { return false; }
  if (!values.length || values.length !== lengths.length) return false;
  let total = 0;
  for (let j = 0; j < values.length; j++) {
    if (values[j] > maxId || !lengths[j]) return false;
    total += lengths[j];
  }
  if (total !== idArray.length) return false;
  let at = 0;
  for (let j = 0; j < values.length; j++) {
    const end = at + lengths[j];
    idArray.fill(values[j], at, end);
    at = end;
  }
  return true;
}

// ---- the store -----------------------------------------------------------
function request(req) {
  return new Promise((resolve, reject) => {
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error || new Error('indexedDB request failed'));
  });
}

function withTimeout(promise, ms) {
  let timer = null;
  const timeout = new Promise((resolve) => { timer = setTimeout(() => resolve(null), ms); });
  return Promise.race([promise, timeout]).finally(() => clearTimeout(timer));
}

function openDb(idb) {
  return new Promise((resolve, reject) => {
    let req;
    try { req = idb.open(DB_NAME, DB_VERSION); } catch (e) { reject(e); return; }
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE)) db.createObjectStore(STORE, { keyPath: 'key' });
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error || new Error('indexedDB open failed'));
    req.onblocked = () => reject(new Error('indexedDB blocked'));
  });
}

// Opens the store and reads every record into memory, so the renderer can
// look a raster up synchronously (a chapter's drawn borders are applied
// inside a click handler). Resolves to a cache object, or to null when there
// is no usable store; never rejects.
//
//   get(key)          the record for `key`, or null; a hit is marked used
//   put(key, encoded) remember a raster: in memory now, on disk in the background
//   drop(key)         forget a record (used for one that failed to decode)
//   size              records held
export async function openRasterCache(options = {}) {
  const idb = options.indexedDB !== undefined ? options.indexedDB
    : (typeof indexedDB !== 'undefined' ? indexedDB : null);
  if (!idb) return null;
  const max = options.max || RASTER_CACHE_MAX;
  const now = options.now || (() => Date.now());
  let db = null;
  const loaded = (async () => {
    db = await openDb(idb);
    const tx = db.transaction(STORE, 'readonly');
    return request(tx.objectStore(STORE).getAll());
  })().catch(() => null);
  // The timeout counts only time spent waiting for the store. The renderer
  // opens it, then compiles shaders and draws the land canvas synchronously
  // before it waits, and no IndexedDB event can arrive while that runs: a
  // timer started here would expire on that work, not on the store, and every
  // boot on a machine slower than the timeout would build its raster and
  // store nothing. A task queued now runs once that work ends; the clock
  // starts there. A store that answers first is used at once.
  const idle = new Promise((resolve) => setTimeout(resolve, 0));
  const records = await Promise.race([
    loaded,
    idle.then(() => withTimeout(loaded, options.timeoutMs || OPEN_TIMEOUT_MS)),
  ]);
  if (!Array.isArray(records) || !db) {
    // A late open still has to be closed, or it holds the database open.
    loaded.then(() => { if (db) try { db.close(); } catch (e) { /* closed */ } });
    return null;
  }
  const mem = new Map();
  for (const rec of records) {
    if (rec && typeof rec.key === 'string' && rec.format === RASTER_FORMAT) mem.set(rec.key, rec);
  }

  // Writes are queued so a put and its prune never interleave, and no
  // failure is thrown: the store is an accelerator, never a dependency. Each
  // write resolves to whether it reached the disk.
  let chain = Promise.resolve(true);
  const write = (fn) => {
    chain = chain.then(() => new Promise((resolve) => {
      let tx;
      try { tx = db.transaction(STORE, 'readwrite'); } catch (e) { resolve(false); return; }
      tx.oncomplete = () => resolve(true);
      tx.onerror = () => resolve(false);
      tx.onabort = () => resolve(false);
      try { fn(tx.objectStore(STORE)); } catch (e) { try { tx.abort(); } catch (e2) { /* done */ } }
    }));
    return chain;
  };
  // Records that were never decoded or are older than every kept one go first.
  const prune = () => {
    const stale = [...mem.values()].sort((x, y) => (y.usedAt || 0) - (x.usedAt || 0)).slice(max);
    if (!stale.length) return;
    for (const rec of stale) mem.delete(rec.key);
    write((store) => { for (const rec of stale) store.delete(rec.key); });
  };
  // Prune what an earlier release left behind, without waiting for a put.
  prune();

  return {
    get size() { return mem.size; },
    get(key) {
      const rec = mem.get(key);
      if (!rec) return null;
      rec.usedAt = now();
      write((store) => store.put(rec));
      return rec;
    },
    put(key, encoded, meta = {}) {
      const t = now();
      const rec = {
        key, format: RASTER_FORMAT, ...meta, savedAt: t, usedAt: t,
        runs: encoded.values.length,
        values: encoded.values.buffer.slice(encoded.values.byteOffset, encoded.values.byteOffset + encoded.values.byteLength),
        lengths: encoded.lengths.buffer.slice(encoded.lengths.byteOffset, encoded.lengths.byteOffset + encoded.lengths.byteLength),
      };
      mem.set(key, rec);
      const written = write((store) => store.put(rec));
      prune();
      // Resolves to whether this record reached the disk.
      return written;
    },
    drop(key) {
      if (!mem.delete(key)) return chain;
      return write((store) => store.delete(key));
    },
    // Resolves once every write so far has settled (tests; a page about to
    // reload on purpose).
    flush() { return chain; },
  };
}
