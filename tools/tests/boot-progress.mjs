// SPEC §319 — the loading bar's planner and tracker (js/ui/boot_progress.js).
//
// The bar moves by estimated time. This checks that it never runs backwards,
// that it reaches 100 exactly at the end, that a step passed over takes no
// share, that a changed estimate moves only what is still ahead, and that a
// boot's measured times (and how it got its province map) plan the next one.
import { createPlan, createBootProgress, BOOT_STEPS } from '../../js/ui/boot_progress.js';

let failures = 0;
const ok = (cond, msg) => { if (cond) console.log('  PASS', msg); else { failures++; console.error('  FAIL', msg); } };
const near = (a, b, eps = 1e-6) => Math.abs(a - b) <= eps;

// ------------------------------------------------------------------ the plan --
{
  const plan = createPlan([['a', 'A', 1000], ['b', 'B', 3000]], 20);
  plan.begin('a');
  plan.part(0.5);
  ok(near(plan.pct, 30), `half of a quarter of the 80 left after 20: 30 (${plan.pct})`);
  plan.part(1);
  ok(near(plan.pct, 40), `a done: 40 (${plan.pct})`);
  plan.begin('b');
  plan.part(1);
  ok(near(plan.pct, 100), `b done: exactly 100 (${plan.pct})`);
}
{
  const plan = createPlan([['a', 'A', 1000], ['skip', 'S', 5000], ['c', 'C', 1000]], 0);
  plan.begin('a');
  ok(near(plan.part(1), 1000 / 7000 * 100), 'a step gets its share of what is left');
  plan.begin('c');
  plan.part(0.5);
  const half = plan.pct;
  plan.part(1);
  ok(near(plan.pct, 100) && half < 100 && half > 50, `a step passed over takes no share: c runs from ${(1000 / 7000 * 100).toFixed(1)} to 100`);
}
{
  const plan = createPlan([['a', 'A', 1000], ['b', 'B', 1000]], 0);
  plan.begin('a');
  plan.part(0.8);
  const before = plan.pct;
  plan.estimate('a', 100); // the current step turns out shorter: its share shrinks
  plan.part(0.85);
  ok(plan.pct >= before, `a smaller estimate never moves the bar back (${before.toFixed(1)} -> ${plan.pct.toFixed(1)})`);
  plan.estimate('b', 0);
  plan.begin('b');
  ok(plan.pct >= before, 'nor does starting the next step');
  plan.part(1);
  ok(near(plan.pct, 100) || plan.pct >= before, 'and the bar ends where the steps end');
  plan.finish();
  ok(plan.pct === 100, 'finish is 100');
}
{
  // A step that reports no progress of its own still counts in full once the
  // next one begins: the bar does not wait at its start.
  const plan = createPlan([['a', 'A', 1000], ['b', 'B', 1000], ['c', 'C', 2000]], 0);
  plan.begin('a');
  plan.begin('b');
  ok(near(plan.pct, 25), `a step with no progress of its own counts once the next begins (${plan.pct})`);
  plan.begin('c');
  ok(near(plan.pct, 50), `and so on (${plan.pct})`);
}
{
  const plan = createPlan([['a', 'A', 1], ['b', 'B', 1]], 0);
  plan.begin('b');
  plan.part(0.5);
  const at = plan.pct;
  plan.begin('a');
  ok(plan.pct === at && plan.step === 'b', 'a step already behind is ignored: the current step stays');
}
{
  // Many random plans: monotonic, within 0..100, 100 at the end.
  let monotonic = true, bounded = true, ends = true;
  for (let trial = 0; trial < 300; trial++) {
    const steps = BOOT_STEPS.map(([id, label]) => [id, label, Math.random() < 0.2 ? 0 : Math.random() * 40000]);
    const plan = createPlan(steps, Math.random() * 60);
    let last = plan.pct;
    for (const [id] of steps) {
      if (Math.random() < 0.15) continue;
      plan.begin(id);
      for (let f = 0; f <= 1.0001; f += 0.1) {
        if (Math.random() < 0.1) plan.estimate(steps[Math.floor(Math.random() * steps.length)][0], Math.random() * 40000);
        plan.part(f);
        if (plan.pct < last - 1e-9) monotonic = false;
        if (plan.pct < 0 || plan.pct > 100) bounded = false;
        last = plan.pct;
      }
    }
    plan.finish();
    if (plan.pct !== 100) ends = false;
  }
  ok(monotonic && bounded && ends, '300 random plans: never backwards, within 0..100, 100 at the end');
}

// --------------------------------------------------------------- the tracker --
function fakeStorage() {
  const m = new Map();
  return { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), m };
}
function fakeBar(share, last) {
  const shown = [];
  let pct = 0;
  return {
    share, last,
    show(p, label) { pct = Math.max(pct, p); shown.push([pct, label || null]); },
    shown: () => pct,
    bytes: () => 41e6,
    log: shown,
  };
}
{
  const storage = fakeStorage();
  let t = 2000;
  const now = () => t;
  // First boot: nothing known; the map is built and stored.
  const bar = fakeBar(25, {});
  const p = createBootProgress({ bar, storage, now, doc: null });
  ok(bar.log[0][0] === 25, `the code starts where the files' share ends (${bar.log[0][0]})`);
  p.step('setup'); t += 1500;
  p.map('built');
  p.step('map-pass');
  for (let i = 1; i <= 16; i++) { t += 2000; p.part(i / 16); }
  p.step('map-repair'); t += 7000;
  p.map('stored');
  p.step('relief'); t += 2500;
  p.step('borders'); t += 2000;
  p.step('ui'); t += 1500;
  const rec = p.finish();
  const pcts = bar.log.map((x) => x[0]);
  ok(pcts.every((v, i) => i === 0 || v >= pcts[i - 1]) && pcts[pcts.length - 1] === 100, 'the bar never runs backwards and ends at 100');
  ok(bar.log.some((x) => x[1] === 'Drawing the province borders') && bar.log.some((x) => x[1] === 'Opening the start screen'),
    'each step shows its label');
  const during = bar.log.filter((x) => x[0] > 25 && x[0] < 100).length;
  ok(during >= 16, `the bar moves during the long pass (${during} positions)`);
  const saved = JSON.parse(storage.getItem('ju-boot'));
  ok(saved.map === 'stored' && saved.times['map-pass'] === 32000 && saved.times.setup === 1500,
    `the boot's times are kept for the next (map-pass ${saved.times['map-pass']} ms, setup ${saved.times.setup} ms)`);
  // The next boot reads the map: its share is the files against setup,
  // reading, relief, borders and the start screen, not the build.
  const restRead = 1500 + 300 + 2500 + 2000 + 1500;
  ok(saved.bytes === 41e6 && near(saved.filesShare, (2000 / (2000 + restRead)) * 100, 0.1),
    `and the files' size and their share of the next boot, which reads the map (${saved.filesShare}%)`);
  ok(rec.map === 'stored', 'finish returns the record');

  // Second boot: the map was stored, so it will be read: the map's long
  // steps get no share, and the steps around them most of the bar.
  const bar2 = fakeBar(saved.filesShare, saved);
  t = 1000;
  const p2 = createBootProgress({ bar: bar2, storage, now, doc: null });
  p2.step('setup'); t += 1500; p2.part(1);
  const afterSetup = bar2.shown();
  ok(afterSetup > 20, `planned as a read, setup is a real share of the bar (${afterSetup.toFixed(1)}%)`);
  p2.map('read'); p2.step('map-read'); p2.part(1);
  p2.step('relief'); p2.part(1);
  p2.step('borders'); p2.part(1);
  p2.step('ui'); p2.part(1);
  ok(near(bar2.shown(), 100), 'and the steps still end at 100');
  const saved2 = JSON.parse(storage.getItem('ju-boot') || '{}');
  ok(saved2.map === 'stored', 'no finish yet: the record is the first boot\'s');
  p2.finish();
  const saved3 = JSON.parse(storage.getItem('ju-boot'));
  ok(saved3.map === 'read' && saved3.times['map-pass'] === 32000, 'a read keeps the last measured build time for when it is needed again');
}
{
  // No bar, no storage (a test, a private window): every call works.
  const p = createBootProgress({ bar: null, storage: null, doc: null });
  p.step('setup'); p.part(0.5); p.map('read'); p.step('map-read'); p.step('ui');
  const rec = p.finish();
  ok(rec && rec.map === 'read', 'without a bar or storage, nothing throws');
  const broken = { getItem() { throw new Error('denied'); }, setItem() { throw new Error('denied'); } };
  const q = createBootProgress({ bar: null, storage: broken, doc: null });
  q.step('setup');
  ok(q.finish().map === '', 'a storage that throws is ignored');
}

console.log(failures ? `${failures} FAILED` : 'ALL PASS');
process.exit(failures ? 1 : 0);
