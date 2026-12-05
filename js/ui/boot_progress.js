// boot_progress.js — the loading bar's second part (SPEC §319).
//
// The inline script in index.html shows the game's files arriving; the game's
// code runs only once every file is in, and this module takes the bar over
// from there. The start screen replaces the bar when the game is ready.
//
// The bar moves by estimated time, not by step count: drawing the province
// borders can take forty seconds and shading the relief one. Each step has an
// estimate — the time the last boot measured for it, or a default — and when a
// step begins it is given the part of the bar still left, in proportion to its
// estimate against those of the steps after it. So the bar never runs
// backwards, and an estimate that changes on the way (the province map turns
// out to be stored, not built) moves only the steps not begun yet.

const STORAGE_KEY = 'ju-boot';

// [id, label, default estimate in ms]. Defaults are a computer with no GPU;
// the last boot's own times replace them.
export const BOOT_STEPS = [
  ['setup', 'Preparing the map', 1500],
  ['map-read', 'Reading the stored province map', 300],
  ['map-pass', 'Drawing the province borders', 30000],
  ['map-repair', 'Checking the province borders', 7000],
  ['relief', 'Shading the relief', 2500],
  ['borders', 'Tracing the borders', 2000],
  ['ui', 'Opening the start screen', 1500],
];

// The planner, with no page: percentages only (tested in Node).
export function createPlan(steps, start = 0) {
  const order = steps.map((s) => s[0]);
  const est = new Map(steps.map((s) => [s[0], Math.max(0, s[2])]));
  let cur = -1;
  let base = Math.min(100, Math.max(0, start));
  let range = 0;
  let pct = base;
  const shareOf = (k) => {
    let rest = 0;
    for (let j = k; j < order.length; j++) rest += est.get(order[j]);
    return rest > 0 ? (100 - base) * est.get(order[k]) / rest : 0;
  };
  return {
    get pct() { return pct; },
    get step() { return cur >= 0 ? order[cur] : null; },
    estimate(id, ms) {
      if (!est.has(id)) return;
      est.set(id, Math.max(0, +ms || 0));
      if (cur >= 0 && order[cur] === id) range = shareOf(cur);
    },
    // Starts step `id`, after counting the current one as done. A step passed
    // over gets no share of the bar; a step already behind is ignored.
    begin(id) {
      const k = order.indexOf(id);
      if (k < 0 || k <= cur) return pct;
      if (cur >= 0) pct = Math.max(pct, Math.min(100, base + range));
      for (let j = cur + 1; j < k; j++) est.set(order[j], 0);
      cur = k;
      base = pct;
      range = shareOf(k);
      return pct;
    },
    // How far through the current step, 0..1.
    part(fraction) {
      if (cur < 0) return pct;
      const f = Math.min(1, Math.max(0, +fraction || 0));
      pct = Math.max(pct, Math.min(100, base + range * f));
      return pct;
    },
    finish() { pct = 100; return pct; },
  };
}

// Waits until the page has painted, so the bar shows the step about to block
// the main thread. A hidden tab paints nothing and throttles its timers, so it
// only yields a task (a message is not throttled).
export function paintNow(doc = globalThis.document) {
  return new Promise((resolve) => {
    let done = false;
    const go = () => { if (!done) { done = true; resolve(); } };
    if (!doc || doc.hidden || typeof requestAnimationFrame !== 'function') {
      if (typeof MessageChannel === 'function') {
        const ch = new MessageChannel();
        ch.port1.onmessage = () => { ch.port1.close(); go(); };
        ch.port2.postMessage(0);
      } else {
        setTimeout(go, 0);
      }
      return;
    }
    requestAnimationFrame(() => setTimeout(go, 0));
    // The tab can be hidden while it waits for a frame that will not come.
    setTimeout(go, 250);
  });
}

function readLast(storage) {
  try {
    const v = JSON.parse((storage && storage.getItem(STORAGE_KEY)) || '{}');
    return v && typeof v === 'object' ? v : {};
  } catch (e) { return {}; }
}

// The bar for this boot. `bar` is the inline script's window.__juBoot; without
// it (no page, a test) every call still works and shows nothing.
export function createBootProgress({
  bar = globalThis.__juBoot || null,
  storage = (() => { try { return globalThis.localStorage || null; } catch (e) { return null; } })(),
  now = () => ((typeof performance !== 'undefined' && performance.now) ? performance.now() : Date.now()),
  doc = globalThis.document,
} = {}) {
  const last = (bar && bar.last) || readLast(storage);
  const times = (last && last.times) || {};
  const steps = BOOT_STEPS.map(([id, label, ms]) => [id, label, times[id] > 0 ? times[id] : ms]);
  // The last boot read its province map, or built and stored it: this one will
  // most likely read it. Otherwise it will most likely build it.
  if (last.map === 'read' || last.map === 'stored') {
    for (const s of steps) if (s[0] === 'map-pass' || s[0] === 'map-repair') s[2] = 0;
  } else {
    for (const s of steps) if (s[0] === 'map-read') s[2] = 0;
  }
  const labels = new Map(BOOT_STEPS.map(([id, label]) => [id, label]));
  // The files are in: the bar starts at the end of their share.
  const filesDone = bar ? Math.max(bar.shown(), bar.share || 0) : 0;
  const plan = createPlan(steps, filesDone);
  const tStart = now();
  const bytes = bar ? bar.bytes() : 0;
  const measured = {};
  let stepStart = tStart;
  let map = '';
  const show = (label) => { if (bar) bar.show(plan.pct, label); };
  show(null);
  const close = () => {
    const id = plan.step;
    if (id) measured[id] = Math.round(now() - stepStart);
  };
  return {
    plan,
    // Starts a step and shows its label.
    step(id) {
      if (id === plan.step) return;
      close();
      plan.begin(id);
      stepStart = now();
      show(labels.get(id));
    },
    part(fraction) { plan.part(fraction); show(null); },
    estimate(id, ms) { plan.estimate(id, ms); },
    // Where this boot's province map came from: 'read', 'stored' (built and
    // stored) or 'built' (built, not stored). Kept for the next boot's plan.
    map(how) {
      map = how;
      if (how === 'read') { plan.estimate('map-pass', 0); plan.estimate('map-repair', 0); }
    },
    paint: () => paintNow(doc),
    // The game is ready: 100%, and this boot's times for the next one.
    finish() {
      close();
      plan.finish();
      show(null);
      const allTimes = { ...times, ...measured };
      const how = map || last.map || '';
      // The files' share of the NEXT boot's bar: its files against the steps
      // it will most likely run, which depend on how this one got its map.
      const nextReads = how === 'read' || how === 'stored';
      let rest = 0;
      for (const [id, , ms] of BOOT_STEPS) {
        if (nextReads ? (id === 'map-pass' || id === 'map-repair') : id === 'map-read') continue;
        rest += allTimes[id] > 0 ? allTimes[id] : ms;
      }
      const record = {
        bytes: bytes > 0 ? bytes : (last.bytes || 0),
        filesShare: tStart + rest > 0 ? Math.round((tStart / (tStart + rest)) * 1000) / 10 : 0,
        // A map step this boot did not run keeps the last measured time.
        times: allTimes,
        map: how,
      };
      try { if (storage) storage.setItem(STORAGE_KEY, JSON.stringify(record)); } catch (e) { /* private mode */ }
      return record;
    },
  };
}
