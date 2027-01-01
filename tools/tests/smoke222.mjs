// Headless regression — SPEC §320: The Kitos War, 115 CE.
//
// What would rot silently if somebody tidied the chapter later:
//
//   1. The state is KIRENE. Not a man's name, not a kind of government: the
//      name changes only when the ground does, and crowning the man in the
//      column changes the government and leaves the name alone. GOSHEN and
//      JUDAEA are formables with requirements: no card names the country. A Judaea
//      that rises when it is asked is an ally from the first day.
//   2. Rome is fighting the wrong war. Two wars at boot, a counter on Rome's
//      own books, and both close when Trajan does.
//   3. Every fork writes one of its two markers and never both, whichever
//      option is taken.
//   4. A seat can move. The tag keeps `movedCapital`, and tagDef honours it.
//   5. Losing is losing OBEDIENCE for Kirene (occupied registers do not count)
//      and losing the TITLE for Adiabene (occupied is not annexed).
//   6. A rising that holds nothing is struck off the map by a card; it does not
//      stand at war for twenty years with no army and no ground.
//   8. The chapter runs to 166 (SPEC §322): every road is called on again a
//      generation later, the war of 161 opens whatever truce is in the way, and
//      a court that stays out of it or rides in it really does.
//   7. The House raised in 119 is a Temple that stands, for every reader.
const R = new URL('../..', import.meta.url).pathname.replace(/\/$/, '');
const { DEFINES } = await import(R + '/js/data/defines.js');
const { MAP_DATA } = await import(R + '/js/data/map_data.js');
const { ERAS } = await import(R + '/js/data/compendium.js');
const { BOOKMARK_115 } = await import(R + '/js/data/bookmark_115ce.js');
const { CHAPTER_PATHS } = await import(R + '/js/data/chapter_paths.js');
const { QUARRELS } = await import(R + '/js/data/schools.js');
const { eraIdeaGroupsFor } = await import(R + '/js/data/era_ideas.js');
const { campaignGuidance } = await import(R + '/js/data/campaign_guidance.js');
const { buildProvinceMapping } = await import(R + '/js/data/map_profile.js');
const { initGame, makeCtx, gameActions } = await import(R + '/js/sim/init.js');
const { fireEvent } = await import(R + '/js/sim/events.js');
const { tagDef, updateTagLife } = await import(R + '/js/sim/military.js');
const { missionsFor } = await import(R + '/js/sim/realm.js');
const { templeStands } = await import(R + '/js/sim/sacred.js');

let failures = 0;
const ok = (cond, msg) => {
  if (cond) console.log('  PASS', msg);
  else { failures++; console.error('  FAIL', msg); }
};

const N = MAP_DATA.provinces.length;
const flatGeom = {
  neighbors: Array.from({ length: N + 1 }, () => new Set()),
  centroids: [null, ...MAP_DATA.provinces.map((p) => {
    const [x, y] = MAP_DATA.project(p.lon, p.lat);
    return { x, y };
  })],
  areas: new Int32Array(N + 1), bbox: [], coastal: [], offshore: [],
};

const era = ERAS.find((e) => e.bookmark.id === '115ce');
const card = (id) => era.events.find((e) => e && e.id === id) || null;

const warnings = [];
const realWarn = console.warn;
console.warn = (...a) => { warnings.push(a.map((x) => (x && x.message) || String(x)).join(' ')); realWarn(...a); };

function boot(tag) {
  const provinceMap = buildProvinceMapping(MAP_DATA, BOOKMARK_115);
  const game = initGame({
    DEFINES, MAP_DATA, geom: flatGeom, bookmark: BOOKMARK_115, events: era.events,
    playerTag: tag, rngSeed: 17, provinceMap,
  });
  const ctx = makeCtx({
    game, DEFINES, MAP_DATA, geom: flatGeom,
    bus: { emit() {}, on() { return () => {}; } },
    bookmark: BOOKMARK_115, events: era.events, provinceMap,
  });
  return { game, ctx, actions: gameActions(ctx) };
}
// Fire a card and take option i, through the same door the interface uses.
function play(w, id, i) {
  const ev = card(id);
  if (!ev) return false;
  if (ev.date) w.game.date = { y: ev.date.y, m: ev.date.m, d: 1 };
  fireEvent(w.ctx, ev);
  const pe = w.game.pendingEvents.find((x) => x.eventId === id);
  if (!pe) return false;
  w.actions.chooseEventOption(pe.instanceId, i);
  return !w.game.pendingEvents.some((x) => x.eventId === id);
}
const modOf = (t, id) => ((t && t.modifiers) || []).find((x) => x && x.id === id);
const verdict = (g) => {
  const row = (g.chronicle || []).filter((c) => c && c.kind === 'verdict').pop();
  return (row && row.text) || String(g.result || 'nothing');
};
const war = (g, a, b) => (g.wars || []).find((w) => {
  const s = (x) => (w.attackers || []).includes(x) ? 1 : (w.defenders || []).includes(x) ? 2 : 0;
  return s(a) && s(b) && s(a) !== s(b);
});
const disband = (w, tag) => {
  for (const id of Object.keys(w.game.armies)) if (w.game.armies[id].tag === tag) delete w.game.armies[id];
};

// ---------------------------------------------------------------------------
console.log('== registered, in order, with two chairs ==');
{
  ok(!!era, 'the era registry carries 115ce');
  const ids = ERAS.map((e) => e.bookmark.id);
  ok(ids.indexOf('115ce') === ids.indexOf('66ce') + 1 && ids.indexOf('132ce') === ids.indexOf('115ce') + 1,
    '  between the Great Revolt and Bar Kosiba (' + ids.join(' → ') + ')');
  ok(BOOKMARK_115.playableTags.map((p) => p.tag).join() === 'LUK,ADI', 'Kirene and Adiabene are the chairs');
  for (const t of ['LUK', 'ADI', 'ROM']) {
    ok(!!campaignGuidance('115ce', t, { y: 115, m: 11 }), '  the outliner has guidance for ' + t);
  }
  ok(!!(QUARRELS && Object.values(QUARRELS).some((q) => q && q.id === 'zion_and_the_river'))
    || !!(QUARRELS && QUARRELS.zion_and_the_river), 'the quarrel is Zion and the river');
  const groups = eraIdeaGroupsFor(BOOKMARK_115, 'LUK', null) || [];
  ok(groups.length > 0, 'and the chapter has idea groups of its own (' + groups.length + ')');
  const own = era.events.filter((e) => /^ev115/.test(e.id));
  ok(new Set(own.map((e) => e.id)).size === own.length && own.length >= 70,
    'the chain is dense and its ids are its own (' + own.length + ' cards)');
}

console.log('== the state is called Kirene ==');
{
  const w = boot('LUK');
  ok(w.game.tags.LUK.name === 'Kirene', 'at boot (' + w.game.tags.LUK.name + ')');
  const mine = w.game.provinces.filter((p) => p && !p.impassable && p.owner === 'LUK').map((p) => p.canon || p.name).sort();
  ok(mine.join() === 'Cyrene,Marmarica', 'holding the Five Cities and the road east (' + mine.join(', ') + ')');
  const orphans = w.game.provinces.filter((p) => p && !p.impassable && p.owner && p.owner !== 'WASTE' && !w.game.tags[p.owner]);
  ok(!orphans.length, 'and no province in the chapter belongs to a court that is not there'
    + (orphans.length ? ': ' + orphans.map((p) => p.name + '/' + p.owner).slice(0, 6).join(', ') : ''));
  ok(!card('ev_a_what_these_people_now_are').trigger(w.ctx), 'and nobody asks it what to do with its own conquered city');
  const g0 = w.game.tags.LUK.govType;
  ok(play(w, 'ev115_what_he_is_called', 0), 'the man in the column can be crowned');
  ok(w.game.flags.lukuasCrowned === true && !w.game.flags.hostCouncilKept, '  one marker, not both');
  ok(w.game.tags.LUK.name === 'Kirene' && w.game.tags.LUK.govType !== g0,
    '  which changes the government (' + g0 + ' → ' + w.game.tags.LUK.govType + ') and not the name');
}

console.log('== Rome is fighting the wrong war ==');
{
  const w = boot('LUK');
  const g = w.game;
  ok(!!war(g, 'LUK', 'ROM') && !!war(g, 'ROM', 'PAR') && war(g, 'LUK', 'ROM') !== war(g, 'ROM', 'PAR'),
    'two wars at boot, and they are two');
  ok(war(g, 'LUK', 'ROM').noNegotiation === true, '  with no table until there is a different emperor');
  ok(!!war(g, 'ROM', 'ADI'), 'Adiabene is in the eastern one beside its lord');
  const m = modOf(g.tags.ROM, 'the_legions_are_on_the_tigris');
  ok(!!m && m.months === 14, 'and Rome carries the counter: fourteen months, to Turbo\'s landing');
  ok(play(w, 'ev115_turbo_lands', 0) && g.flags.turboLanded === true, 'the reckoning card lands');
}

console.log('== every fork writes one marker, whichever way it is answered ==');
{
  const era115 = CHAPTER_PATHS['115ce'] || Object.values(CHAPTER_PATHS).find((c) => c && c.id === '115ce');
  ok(era115 && era115.forks.length === 8, 'eight forks');
  for (const f of era115.forks) {
    const markers = f.roads.map((r) => r.marker);
    for (const entry of new Set(f.roads.map((r) => r.entry))) {
      const ev = card(entry);
      const seen = new Set();
      let clean = true;
      ev.options.forEach((o, i) => {
        const w = boot(ev.forTag === 'ADI' ? 'ADI' : 'LUK');
        play(w, entry, i);
        const set = markers.filter((k) => w.game.flags[k]);
        if (set.length > 1) clean = false;
        set.forEach((k) => seen.add(k));
      });
      ok(clean, f.id + ': no answer writes two roads');
      ok(seen.size >= 1, '  and it is reachable from ' + entry + ' (' + [...seen].join(', ') + ')');
    }
  }
}

console.log('== no card names the country, though one can move the seat ==');
{
  const w = boot('LUK');
  w.ctx.helpers.changeOwner(w.ctx, 'Leontopolis', 'LUK');
  ok(play(w, 'ev115_where_the_host_stops', 1), 'the host can stop at the river');
  ok(w.game.flags.riverKept === true && w.game.tags.LUK.name === 'Kirene', '  and is still Kirene');
  const seat = w.game.tags.LUK.movedCapital;
  ok(!!seat && tagDef(w.ctx, 'LUK').capital === seat && w.ctx.prov(seat).owner === 'LUK',
    '  with a seat in Egypt that the engine reads as the capital (' + seat + ')');

  const z = boot('LUK');
  z.ctx.helpers.changeOwner(z.ctx, 'Jerusalem', 'LUK');
  ok(play(z, 'ev115_the_house_on_the_hill', 0), 'the host can enter Jerusalem');
  ok(z.game.flags.hostReachedJerusalem === true && z.game.tags.LUK.name === 'Kirene'
    && !z.game.tags.LUK.movedCapital && !z.game.tags.JUD, '  and the card leaves it Kirene');
  let named = [];
  for (const ev of era.events.filter((e) => /^ev115/.test(e.id) && e.forTag !== 'ADI')) {
    for (let i = 0; i < ev.options.length; i++) {
      const c = boot('LUK');
      c.ctx.helpers.changeOwner(c.ctx, 'Jerusalem', 'LUK');
      fireEvent(c.ctx, ev);
      const pe = c.game.pendingEvents.find((x) => x.eventId === ev.id);
      if (pe) c.actions.chooseEventOption(pe.instanceId, i);
      const me = c.game.tags[c.game.playerTag];
      if (c.game.playerTag !== 'LUK' || !me || me.name !== 'Kirene') named.push(ev.id + ':' + i);
    }
  }
  ok(!named.length, '  no answer to any card changes the name' + (named.length ? ': ' + named.join(', ') : ''));
}

// A Kirene that has won: the hills, ten provinces, and a peace with everybody.
const HILLS = ['Hebron', 'Lydda', 'Emmaus', 'Jericho'];
const own = (w, tag, names) => names.forEach((n) => w.ctx.helpers.changeOwner(w.ctx, n, tag));
const peace = (w) => {
  for (const t of Object.values(w.game.tags)) t.atWarWith = [];
  w.game.wars = [];
};
function won() {
  const w = boot('LUK');
  own(w, 'LUK', ['Jerusalem', ...HILLS, 'Paraetonium', 'Pelusium', 'Leontopolis', 'Memphis']);
  peace(w);
  Object.assign(w.game.tags.LUK, { stability: 1, legitimacy: 50 });
  return w;
}
const decision = (w, key) => w.actions.getDecisions().find((d) => d.key === (key || 'form_jud_luk'));

console.log('== Goshen is a formable, with requirements ==');
{
  const KEY = 'form_gsh_luk';
  const delta = () => {
    const w = boot('LUK');
    own(w, 'LUK', ['Leontopolis', 'Athribis', 'Pelusium', 'Memphis', 'Paraetonium', 'Arsinoe']);
    peace(w);
    Object.assign(w.game.tags.LUK, { stability: 1, legitimacy: 50 });
    return w;
  };
  ok(!!decision(boot('LUK'), KEY) && !decision(boot('LUK'), KEY).canEnact, 'it is in the panel from the first day, and not yet');
  ok(!decision(boot('ADI'), KEY), '  and it is not Adiabene\'s to take');
  ok(decision(delta(), KEY).canEnact, 'a Kirene that holds the eastern Delta at peace can take it');
  for (const [what, spoil] of [
    ['Memphis', (w) => { own(w, 'ROM', ['Memphis']); own(w, 'LUK', ['Oxyrhynchus']); }],
    ['eight provinces', (w) => own(w, 'ROM', ['Arsinoe'])],
    ['stability', (w) => { w.game.tags.LUK.stability = 0; }],
    ['legitimacy', (w) => { w.game.tags.LUK.legitimacy = 49; }],
    ['independence', (w) => { w.game.tags.LUK.overlord = 'PAR'; }],
    ['peace', (w) => w.ctx.helpers.declareWar(w.ctx, 'ROM', 'LUK', 'Test')],
  ]) {
    const w = delta(); spoil(w);
    ok(!decision(w, KEY).canEnact, '  but not without ' + what);
  }
  const w = delta();
  const gov = w.game.tags.LUK.govType;
  const missions = missionsFor(w.ctx, 'LUK').map((m) => m.id).join();
  w.actions.enactDecision(KEY);
  const g = w.game.tags.GSH;
  ok(!!g && !w.game.tags.LUK && w.game.playerTag === 'GSH' && g.name === 'Goshen', 'the proclamation makes the state Goshen');
  ok(tagDef(w.ctx, 'GSH').capital === 'Leontopolis' && g.govType === gov, '  seated at Leontopolis, under the same government');
  ok(!!modOf(g, 'the_best_of_the_land') && !!modOf(g, 'an_altar_in_the_midst_of_egypt'), '  and it pays');
  ok(missionsFor(w.ctx, 'GSH').map((m) => m.id).join() === missions, '  with its missions still its own');
  ok(play(w, 'ev115_the_river_rises_for_us', 0) && !!modOf(g, 'the_gap_filled'), '  and the chapter\'s cards still find it');
  ok(!!decision(w, 'form_mli_gsh') && !!decision(w, 'form_jud_gsh') && !decision(w, 'form_jud_gsh').canEnact, '  with Judaea and Israel still ahead of it');
  own(w, 'GSH', ['Jerusalem', ...HILLS]);
  peace(w);
  Object.assign(g, { stability: 1, legitimacy: 50 });
  w.actions.enactDecision('form_jud_gsh');
  ok(w.game.playerTag === 'JUD' && w.ctx.helpers.livingTag(w.ctx, 'LUK') === 'JUD', '  and it can go on to become Judaea');
  w.game.date = { y: 120, m: 2, d: 1 };
  own(w, 'JUD', ['Alexandria']);
  BOOKMARK_115.checkVictory(w.ctx);
  ok(w.game.result === 'win', '  and the chapter still knows who won');
}

console.log('== Judaea is a formable, with requirements ==');
{
  const fresh = boot('LUK');
  ok(!!decision(fresh) && !decision(fresh).canEnact, 'it is in the panel from the first day, and not yet');
  fresh.actions.enactDecision('form_jud_luk');
  ok(!!fresh.game.tags.LUK && !fresh.game.tags.JUD, '  and asking early does nothing');
  ok(!decision(boot('ADI')), '  and it is not Adiabene\'s to take');

  ok(decision(won()).canEnact, 'a Kirene that holds the country at peace can take it');
  const without = [
    ['Jerusalem', (w) => own(w, 'ROM', ['Jerusalem'])],
    ['Jericho', (w) => own(w, 'ROM', ['Jericho'])],
    ['ten provinces', (w) => own(w, 'ROM', ['Paraetonium', 'Memphis'])],
    ['stability', (w) => { w.game.tags.LUK.stability = 0; }],
    ['legitimacy', (w) => { w.game.tags.LUK.legitimacy = 49; }],
    ['independence', (w) => { w.game.tags.LUK.overlord = 'PAR'; }],
    ['peace', (w) => w.ctx.helpers.declareWar(w.ctx, 'ROM', 'LUK', 'Test')],
  ];
  for (const [what, spoil] of without) {
    const w = won(); spoil(w);
    ok(!decision(w).canEnact, '  but not without ' + what);
  }

  const w = won();
  play(w, 'ev115_where_the_host_stops', 1); // it was seated in Egypt
  const gov = w.game.tags.LUK.govType;
  const missions = missionsFor(w.ctx, 'LUK').map((m) => m.id).join();
  Object.assign(w.game.tags.LUK, { stability: 1, legitimacy: 50 });
  w.actions.enactDecision('form_jud_luk');
  const j = w.game.tags.JUD;
  ok(!!j && !w.game.tags.LUK && w.game.playerTag === 'JUD' && j.name === 'Judaea', 'the proclamation makes the state Judaea');
  ok(tagDef(w.ctx, 'JUD').capital === 'Jerusalem', '  seated at Jerusalem, wherever it sat before');
  ok(j.govType === gov, '  under the government it already had (' + gov + ')');
  ok(!!modOf(j, 'the_capital_moved_home') && !!modOf(j, 'those_who_came_back') && j.legitimacy >= 75, '  and it pays');
  ok(missionsFor(w.ctx, 'JUD').map((m) => m.id).join() === missions, '  with its missions still its own');
  ok(w.actions.getDecisions().some((d) => d.key === 'form_mli_jud'), '  and the Kingdom of Israel still ahead of it');
  w.game.date = { y: 119, m: 2, d: 1 };
  BOOKMARK_115.checkVictory(w.ctx);
  ok(w.game.result === 'win' && /Road Finished/.test(verdict(w.game)), '  and the chapter still knows who won');
}

console.log('== a land that rises is an ally, and can become one state with us ==');
{
  const sworn = (g, a, b) => (g.tags[a].allies || []).includes(b) && (g.tags[b].allies || []).includes(a);
  for (const tag of ['LUK', 'ADI']) {
    const w = boot(tag);
    play(w, 'ev115_letters_to_yavneh', 0);
    ok(!!w.game.tags.JUD && sworn(w.game, 'LUK', 'JUD') && sworn(w.game, tag, 'JUD'),
      tag + ' asks: Judaea is its ally the same day');
  }
  const s = boot('LUK');
  play(s, 'ev115w_the_son_of_the_star', 0);
  ok(!!s.game.tags.JUD && sworn(s.game, 'LUK', 'JUD'), 'men sent to Bar Kosiba make an ally of him too');

  const risen = () => {
    const w = won();
    own(w, 'ROM', HILLS);
    play(w, 'ev115_letters_to_yavneh', 0);
    own(w, 'LUK', ['Alexandria', 'Athribis', 'Arsinoe', 'Oxyrhynchus']);
    Object.assign(w.game.tags.LUK, { stability: 1, legitimacy: 50 });
    return w;
  };
  let w = risen();
  ok(!decision(w).canEnact, 'a risen Judaea still at war with Rome cannot come in');
  peace(w);
  ok(decision(w).canEnact, '  at peace, and our ally, it can');
  w.game.tags.JUD.allies = [];
  ok(!decision(w).canEnact, '  but not if it is no longer our ally');
  w = risen(); peace(w);
  w.actions.enactDecision('form_jud_luk');
  const g = w.game;
  ok(g.playerTag === 'JUD' && !g.tags.LUK && !!modOf(g.tags.JUD, 'the_capital_moved_home'), 'the proclamation makes the two one state');
  ok(HILLS.every((n) => w.ctx.prov(n).owner === 'JUD') && w.ctx.prov('Cyrene').owner === 'JUD', '  from Cyrene to Jericho');
  ok(!(g.tags.JUD.allies || []).some((t) => t === 'JUD' || t === 'LUK'), '  allied to neither of its former selves');
  updateTagLife(w.ctx);
  ok(g.tags.JUD.alive !== false && w.ctx.helpers.livingTag(w.ctx, 'LUK') === 'JUD', '  and the chapter finds Kirene under its new name');
}

console.log('== Hadrian\'s letter ends the war, less Alexandria ==');
{
  const w = boot('LUK');
  w.ctx.prov('Alexandria').controller = 'LUK';
  w.ctx.prov('Paraetonium').controller = 'LUK';
  ok(play(w, 'ev115_hadrians_terms', 0), 'the letter can be signed');
  ok(!war(w.game, 'LUK', 'ROM') && w.game.flags.hadrianTermsSigned === true, '  and it is peace');
  ok(w.ctx.prov('Paraetonium').owner === 'LUK', '  on the ground we stand on');
  ok(w.ctx.prov('Alexandria').owner === 'ROM' && w.ctx.prov('Alexandria').controller === 'ROM', '  less one city');
}

console.log('== the land answers, and a spent rising is struck off ==');
{
  const w = boot('ADI');
  ok(play(w, 'ev115_letters_to_yavneh', 0) || !!w.game.tags.JUD, 'the sages can be asked');
  const g = w.game;
  if (g.flags.landRoseIn117) ok(!!g.tags.JUD && g.tags.JUD.alive !== false && !!war(g, 'JUD', 'ROM'), '  and Judaea is a state at war with Rome');
  else ok(false, '  the land did not rise');
  g.date = { y: 117, m: 6, d: 1 };
  const down = card('ev115w_the_tumult_put_down');
  ok(!down.trigger(w.ctx), 'a Kirene with ground and an army is not spent');
  disband(w, 'LUK');
  for (const p of g.provinces) if (p && p.owner === 'LUK') p.controller = 'ROM';
  ok(down.trigger(w.ctx) === true, '  with neither, it is');
  fireEvent(w.ctx, down);
  for (const pe of [...g.pendingEvents]) w.actions.chooseEventOption(pe.instanceId, 0);
  ok(w.ctx.prov('Cyrene').owner === 'ROM' && !war(g, 'LUK', 'ROM'), '  and the ground and the war both go');
}

console.log('== the House of 119 is a Temple that stands ==');
{
  const w = boot('LUK');
  w.ctx.helpers.changeOwner(w.ctx, 'Jerusalem', 'LUK');
  ok(!templeStands(w.ctx), 'nothing stands on the Mount in 115');
  play(w, 'ev115_the_permit', 0);
  ok(w.game.flags.houseRaised === true && !w.game.flags.houseStonesKept, 'whoever holds the hill needs no permit');
  ok(!!templeStands(w.ctx), '  and every reader of the question agrees');
}

console.log('== the victory contract ==');
{
  const end = (tag, date, f) => {
    const w = boot(tag);
    if (f) f(w);
    w.game.date = { d: 1, ...date };
    BOOKMARK_115.checkVictory(w.ctx);
    return w.game;
  };
  const jer = (w) => w.ctx.helpers.changeOwner(w.ctx, 'Jerusalem', 'LUK');
  ok(end('LUK', { y: 116, m: 1 }).result == null, 'nothing is decided at the start');
  ok(end('LUK', { y: 118, m: 12 }, jer).result == null, 'Jerusalem held in 118 is not yet held');
  let g = end('LUK', { y: 119, m: 2 }, jer);
  ok(g.result === 'win' && /Road Finished/.test(verdict(g)), 'Jerusalem in 119 is the road finished');
  g = end('LUK', { y: 120, m: 2 }, (w) => ['Alexandria', 'Memphis', 'Leontopolis'].forEach((n) => w.ctx.helpers.changeOwner(w.ctx, n, 'LUK')));
  ok(g.result === 'win' && /Egypt/.test(verdict(g)), 'the river in 120 is an altar in the land of Egypt');
  g = end('LUK', { y: 117, m: 9 }, (w) => { disband(w, 'LUK'); for (const p of w.game.provinces) if (p && p.owner === 'LUK') p.controller = 'ROM'; });
  ok(g.result === 'loss' && /Tumult/.test(verdict(g)), 'every district obeying Rome is the history that happened');
  g = end('ADI', { y: 117, m: 4 }, (w) => { disband(w, 'ADI'); for (const p of w.game.provinces) if (p && p.owner === 'ADI') p.controller = 'ROM'; });
  ok(g.result == null, 'an occupied Adiabene waits for the letter of 117');
  g = end('ADI', { y: 117, m: 4 }, (w) => { for (const p of w.game.provinces) if (p && p.owner === 'ADI') w.ctx.helpers.changeOwner(w.ctx, p.canon || p.name, 'ROM'); });
  ok(g.result === 'loss' && /Assyria/.test(verdict(g)), '  and an annexed one is the Province of Assyria');
  g = end('ADI', { y: 124, m: 2 });
  ok(g.result === 'win', 'a house still standing in 124 has won (' + g.resultScore + ')');
}

console.log('== the second half: 139 to 166 (SPEC §322) ==');
{
  const late = era.events.filter((e) => /^ev115z_/.test(e.id));
  const dated = era.events.filter((e) => e && e.date && /^ev115/.test(e.id)).map((e) => e.date.y);
  ok(BOOKMARK_115.generationHorizon === 166 && Math.max(...dated) === 166, 'the chapter and its last card end together, in 166');
  ok(late.length >= 35 && late.every((e) => e.date && e.date.y >= 139 && e.historical), late.length + ' cards after Hadrian, dated and sourced');
  const years = new Set(late.map((e) => e.date.y));
  let gap = 0;
  for (let y = 138, run = 0; y <= 166; y++) { run = years.has(y) ? 0 : run + 1; gap = Math.max(gap, run); }
  ok(gap <= 2, 'never more than two silent years together (' + gap + ')');

  // Each road of the older forks has somebody come back to it.
  const again = { roadToZion: 'the_synagogue_of_the_cyrenians', riverKept: 'onias_talks_to_the_donkey',
    greenMountainKept: 'a_stalk_of_silphium', hadrianTermsSigned: 'the_knee_retires', hadrianTermsRefused: 'one_citizen',
    houseRaised: 'half_a_shekel', houseStonesKept: 'the_man_who_counts_the_stones' };
  for (const [f, id] of Object.entries(again)) {
    const w = boot('LUK');
    own(w, 'LUK', ['Jerusalem']);
    const c = card('ev115z_' + id);
    const before = !!c.when(w.ctx);
    w.game.flags[f] = true;
    ok(!before && !!c.when(w.ctx), '  ' + f + ' is called on again in ' + c.date.y);
  }

  // The crown of Israel costs a marriage and a son, and both now fit.
  const house = card('ev_hd_the_house_that_is_not_davids');
  ok(!!house && BOOKMARK_115.generationHorizon - BOOKMARK_115.startDate.y >= 20 + 22 + 5,
    'the son of David can be born, grow up and be crowned inside the chapter');

  const at161 = (tag, spoil) => {
    const w = boot(tag);
    peace(w);
    w.game.truces = {};
    if (spoil) spoil(w);
    play(w, 'ev115z_elegeia', 0);
    return w;
  };
  let w = at161('LUK', (x) => { x.game.truces = { 'PAR|ROM': { y: 163, m: 1 } }; });
  ok(!!war(w.game, 'ROM', 'PAR') && war(w.game, 'ROM', 'PAR').noNegotiation === true, 'the war of 161 opens, truce or no truce, with no table');
  ok(play(w, 'ev115z_two_letters_in_one_week', 0) && !war(w.game, 'LUK', 'ROM') && !war(w.game, 'LUK', 'PAR')
    && w.game.flags.gatesShutIn161 === true, '  and the gates can be shut on it');

  w = at161('ADI', (x) => { x.game.tags.ADI.overlord = 'PAR'; x.game.tags.ADI.opinion = { PAR: 150 }; });
  if (!war(w.game, 'ADI', 'ROM')) w.ctx.helpers.joinWar(w.ctx, war(w.game, 'PAR', 'ROM'), 'ADI', 'att');
  ok(!!war(w.game, 'ADI', 'ROM'), 'a client is marched into it');
  play(w, 'ev115z_two_letters_in_one_week', 0);
  ok(!war(w.game, 'ADI', 'ROM') && !!war(w.game, 'PAR', 'ROM'), '  and goes home, and the empires go on without it');

  w = at161('LUK', (x) => own(x, 'LUK', ['Paraetonium']));
  ok(play(w, 'ev115z_two_letters_in_one_week', 1) && war(w.game, 'LUK', 'ROM') === war(w.game, 'PAR', 'ROM'),
    'or we ride, in the same war, at Parthia\'s side');
  play(w, 'ev115z_the_chest_in_the_temple', 0);
  ok(w.ctx.prov('Seleucia-Ctesiphon').controller === 'ROM' && w.ctx.prov('Seleucia-Ctesiphon').owner === 'PAR', '  Ctesiphon is taken');
  w.ctx.helpers.changeController(w.ctx, 'Pelusium', 'LUK');
  play(w, 'ev115z_the_two_rivers_again', 0);
  ok(!war(w.game, 'PAR', 'ROM') && w.ctx.prov('Seleucia-Ctesiphon').controller === 'PAR' && w.ctx.prov('Dura-Europos').owner === 'ROM',
    '  and given back, less Dura');
  ok(!!war(w.game, 'LUK', 'ROM'), '  and our war is still ours to end');
  play(w, 'ev115z_going_home_from_it', 0);
  ok(!war(w.game, 'LUK', 'ROM') && w.ctx.prov('Pelusium').owner === 'LUK', '  which we do, on the ground we stand on');

  w = at161('LUK', (x) => { x.game.tags.LUK.overlord = 'ROM'; });
  ok(!card('ev115z_two_letters_in_one_week').options[1].when(w.ctx), 'a client of Rome is not offered the ride');

  w = boot('LUK');
  const men = w.game.tags.ROM.manpower;
  play(w, 'ev115z_what_was_in_the_chest', 0);
  ok(w.game.flags.theChestOpened === true && w.game.tags.ROM.manpower < men, 'the plague is the last card, and spares nobody');
}

console.log('== every card, every option, in both chairs ==');
{
  let ran = 0; const stuck = [];
  for (const tag of ['LUK', 'ADI']) {
    for (const ev of era.events.filter((e) => /^ev115/.test(e.id))) {
      if (ev.forTag !== 'both' && ev.forTag !== 'player' && ev.forTag !== tag) continue;
      for (let i = 0; i < ev.options.length; i++) {
        const w = boot(tag);
        if (tag === 'LUK') w.ctx.helpers.changeOwner(w.ctx, 'Jerusalem', 'LUK');
        fireEvent(w.ctx, ev);
        const pe = w.game.pendingEvents.find((x) => x.eventId === ev.id);
        if (!pe) continue; // a world card settled by its decider
        w.actions.chooseEventOption(pe.instanceId, i);
        ran++;
        if (w.game.pendingEvents.some((x) => x.eventId === ev.id) && !(ev.options[i].when && !ev.options[i].when(w.ctx))) stuck.push(ev.id + ':' + i);
      }
    }
  }
  ok(ran > 150, ran + ' answers given');
  ok(!stuck.length, 'and every one of them resolves' + (stuck.length ? ': ' + stuck.join(', ') : ''));
  const ours = warnings.filter((x) => /115/.test(x));
  ok(!ours.length, 'without a guarded body swallowing an error' + (ours.length ? ': ' + ours.slice(0, 4).join(' | ') : ''));
}

console.warn = realWarn;
console.log(failures ? '\nsmoke222: ' + failures + ' FAIL' : '\nsmoke222: all green');
process.exit(failures ? 1 : 0);
