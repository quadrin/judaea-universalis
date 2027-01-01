// Judaea Universalis — event chain: The Kitos War, 115–130 CE (SPEC §320).
// Content package. Zero imports; every effect runs through ctx.helpers, every
// effects() body is guarded so nothing can throw in the tick loop.
//
// The chair is an army that has not decided where it is going. Every fork here
// is a version of that: who leads it, what it does to the cities it is leaving,
// where it stops, whether the land it is marching on wants it, and what it says
// when the Empire it frightened finally writes.
//
// THE TWO CARDS THAT BELONG TO BOTH CHAIRS. `ev115_letters_to_yavneh` and
// `ev115_the_permit` (with their terminals) are addressed to 'player', because
// Arbela wrote to the same sages about the same questions. Everything else is
// addressed to LUK and resolves silently on its recorded course when nobody is
// sitting there.
//
// ON THE RECORD. The sources for this war are three hostile paragraphs, a few
// dozen papyri, some rebuilt baths, and a scatter of rabbinic memory. Where a
// card rests on one of them its `historical` line says which. Where it rests on
// nothing but the shape of the situation, the line says that.

const _warned = new Set();
function warnOnce(key, e) {
  if (_warned.has(key)) return;
  _warned.add(key);
  console.warn('[events_115ce] ' + key, e || '');
}

function who(ctx, tag) {
  return (ctx && ctx.helpers && ctx.helpers.livingTag) ? ctx.helpers.livingTag(ctx, tag) : tag;
}

function guard(key, fn) {
  return function (ctx) {
    try { fn(ctx, ctx.helpers); } catch (e) { warnOnce('effects:' + key, e); }
  };
}

function safeTrigger(key, fn) {
  return function (ctx) {
    try { return !!fn(ctx); } catch (e) { warnOnce('trigger:' + key, e); return false; }
  };
}

function alive(ctx, tag) {
  const t = ctx.game.tags && ctx.game.tags[who(ctx, tag)];
  return !!(t && t.alive !== false);
}

function flag(ctx, k) { return !!(ctx.game.flags && ctx.game.flags[k]); }

function controls(ctx, tag, name) {
  try { return !!ctx.helpers.controls(ctx, tag, name); } catch (e) { warnOnce('controls', e); return false; }
}

function P(ctx) { return ctx.game.playerTag; }
function isPlayer(ctx, tag) { return P(ctx) === who(ctx, tag); }

function dateGE(ctx, y, m) {
  const d = ctx.game.date;
  return d.y > y || (d.y === y && d.m >= m);
}

function mod(ctx, tag, id, name, effects, months) {
  ctx.helpers.addTagModifier(ctx, tag, {
    id, name, months: Number.isFinite(months) ? months : -1, effects,
  });
}

function warBetween(ctx, a, b) {
  const x = who(ctx, a);
  const y = who(ctx, b);
  for (const w of ctx.game.wars || []) {
    if (!w) continue;
    const att = w.attackers || [];
    const def = w.defenders || [];
    if ((att.indexOf(x) >= 0 && def.indexOf(y) >= 0) || (att.indexOf(y) >= 0 && def.indexOf(x) >= 0)) return w;
  }
  return null;
}

// Peace on the ground as it stands for one side: what `winner` has taken it
// keeps, less whatever the terms take back, and Rome goes home from the rest.
function settleWithRome(ctx, winner, keep) {
  const w = warBetween(ctx, winner, 'ROM');
  if (!w) return false;
  const key = (w.attackers || []).indexOf(who(ctx, winner)) >= 0 ? 'att' : 'def';
  return ctx.helpers.endWar(ctx, winner, 'ROM', key, { keep });
}

function befriend(ctx, a, b) {
  const g = ctx.game;
  for (const [x, y] of [[who(ctx, a), who(ctx, b)], [who(ctx, b), who(ctx, a)]]) {
    const t = g.tags[x];
    if (!t || !g.tags[y]) continue;
    if (!t.opinion || typeof t.opinion !== 'object') t.opinion = {};
    t.opinion[y] = Math.max(Number(t.opinion[y]) || 0, 150);
    t.allies = Array.isArray(t.allies) ? t.allies : [];
    if (t.allies.indexOf(y) < 0) t.allies.push(y);
  }
}

function menUnderArms(ctx, tag) {
  try {
    return ctx.helpers.armiesOf(ctx, tag).reduce((s, a) => s + ((a && a.men) || 0), 0);
  } catch (e) { warnOnce('men', e); return 0; }
}

const DELTA = ['Alexandria', 'Athribis', 'Leontopolis', 'Pelusium', 'Memphis'];
const CHORA = ['Athribis', 'Memphis', 'Arsinoe', 'Oxyrhynchus'];
const HILL_COUNTRY = ['Hebron', 'Lydda', 'Emmaus', 'Jericho', 'Adora', 'Engaddi'];

function deltaHeld(ctx) { return DELTA.filter((n) => controls(ctx, 'LUK', n)).length; }
function mountHeldByIsrael(ctx) {
  return controls(ctx, 'LUK', 'Jerusalem') || controls(ctx, 'JUD', 'Jerusalem');
}

// Ground Rome is standing on, somewhere an army can be put: a rising's men are
// placed only in a district that has actually come over.
function firstHeld(ctx, tag, names) {
  for (const n of names) if (controls(ctx, tag, n)) return n;
  return null;
}

// Judaea comes in as itself, sixteen years early and without Bar Kosiba. The
// province secedes from Rome with the hill country only: the Tenth is on the
// Mount, and the coast and the Galilee are watching to see who wins.
function raiseTheLand(ctx) {
  const h = ctx.helpers;
  const g = ctx.game;
  if (g.tags && g.tags.JUD) return false;
  const ground = HILL_COUNTRY.filter((n) => {
    const p = ctx.prov(n);
    return p && !p.impassable && p.owner === who(ctx, 'ROM');
  });
  if (!ground.length) return false;
  const born = h.secedeTag(ctx, 'ROM', 'JUD', {
    provinces: ground,
    share: 0.03,
    stability: 0,
    legitimacy: 40,
    opinion: -180,
    ruler: { name: 'Lulianus and Pappus', title: 'Elders of the Land', gov: 2, infl: 4, mar: 2, age: 48 },
    chronicle: 'The hill country of Judaea rises to meet the war of the dispersion, forty-five '
      + 'years after the Temple and against the written advice of Yavneh.',
  });
  if (!born) return false;
  h.declareWar(ctx, 'JUD', 'ROM', 'The Rising in the Land');
  const w = warBetween(ctx, 'JUD', 'ROM');
  if (w) { w.noNegotiation = true; w.independenceSide = 'att'; }
  mod(ctx, 'JUD', 'the_land_joins_the_war', 'The Land Joins the War', { moraleMult: 1.12, maintMult: 0.6 }, 36);
  h.spawnArmy(ctx, 'JUD', ground[0], { inf: 6, name: 'Men of the Hill Country' });
  if (ground[1]) h.spawnArmy(ctx, 'JUD', ground[1], { inf: 4, name: 'Men of the Shephelah' });
  // Whoever it rose with, it is sworn to from the first day: the rising at
  // Cyrene, and the court that asked, when those are not the same court.
  if (alive(ctx, 'LUK')) befriend(ctx, 'LUK', 'JUD');
  if (P(ctx) !== who(ctx, 'LUK') && P(ctx) !== who(ctx, 'ROM')) befriend(ctx, P(ctx), 'JUD');
  return true;
}

export const EVENTS_115 = [

  // ── 1 · October 115 ────────────────────────────────────────────────────────
  {
    id: 'ev115_the_hills_above_the_sea',
    title: 'The Hills Above the Sea',
    worldLabel: 'The Jews of Cyrene take the city',
    desc: 'It began as a street fight, which in Cyrene is a civic institution, and this time the '
      + 'garrison did not come out to stop it, because the garrison is on the Tigris. By the '
      + 'second evening the prayer-house was a barracks. By the end of the month the council '
      + 'house was ours, and so was the question of what to do in it.\n\n'
      + 'On the sabbath somebody reads from Amos: "Did I not bring Israel up from the land of '
      + 'Egypt, and the Philistines from Caphtor, and Aram from Kir?" The interpreter, turning '
      + 'the verse into Aramaic as he goes, does what interpreters have done for a hundred years '
      + 'with that last word and says "from Cyrene". Ten thousand people hear the name of their '
      + 'own city in a list of exoduses. Nobody goes home.',
    forTag: 'both',
    decider: 'LUK',
    date: { y: 115, m: 10 },
    world: true,
    major: true,
    aiOption: 0,
    historical: 'Eusebius (HE IV.2) begins the war in Trajan\'s eighteenth year, as fighting between '
      + 'Jews and their Greek neighbors in Alexandria, Egypt and Cyrene. The Targum to Amos 9:7 does '
      + 'render Kir as Cyrene; that anybody preached on it in 115 is the game\'s invention.',
    options: [
      {
        label: 'Preach it as a road',
        tooltip: 'The Host is a march: +10% morale for 36 months ("From Kir"), the Marchers +20, the Settled Houses −15.',
        effects: guard('hills:0', (ctx, h) => {
          mod(ctx, 'LUK', 'from_kir', 'From Kir', { moraleMult: 1.1 }, 36);
          h.factionShift(ctx, 'LUK', 'marchers', 20);
          h.factionShift(ctx, 'LUK', 'settled', -15);
          h.setFlag(ctx, 'kirPreached', true);
          h.chronicle(ctx, 'era', 'The Jews of Cyrene hold the city, and the prophet Amos is read as an order to leave it.');
        }),
      },
      {
        label: 'Enroll the companies by street',
        tooltip: 'Rolls first and prophecy second: +4,000 manpower, +30 martial points, +5% discipline for 36 months ("Enrolled by Street").',
        effects: guard('hills:1', (ctx, h) => {
          h.adjust(ctx, 'LUK', { manpower: 4000, mar: 30 });
          mod(ctx, 'LUK', 'enrolled_by_street', 'Enrolled by Street', { disciplineMult: 1.05 }, 36);
          h.chronicle(ctx, 'era', 'The Jews of Cyrene hold the city, and the archons of the community write down who can carry a spear.');
        }),
      },
      {
        label: 'Bring the harvest in and shut the gates',
        tooltip: '+120 talents and +1 stability. The Settled Houses +20, the Marchers −20.',
        effects: guard('hills:2', (ctx, h) => {
          h.adjust(ctx, 'LUK', { treasury: 120, stability: 1 });
          h.factionShift(ctx, 'LUK', 'settled', 20);
          h.factionShift(ctx, 'LUK', 'marchers', -20);
          h.chronicle(ctx, 'era', 'The Jews of Cyrene hold the city, and their first act of government is to get the barley under a roof.');
        }),
      },
    ],
  },

  // ── 2 · November 115 · FORK: what he is called ─────────────────────────────
  {
    id: 'ev115_what_he_is_called',
    title: 'What He Is Called',
    desc: 'Lukuas can move twelve thousand people out of a valley before breakfast. Nobody had asked '
      + 'him to; he had been a builder\'s foreman. Andreas keeps the rolls, and thinks this is '
      + 'where a war is actually won.\n\n'
      + 'The men have started calling Lukuas "the king". It is half a joke. The archons of the '
      + 'community, who have governed Jewish Cyrene by committee since the Ptolemies, do not find '
      + 'it funny, and have asked for the word to be either said properly or stopped. A king can '
      + 'be obeyed at a distance, and can be killed. A council can be argued with, and cannot. '
      + 'Either way the country keeps its own name. It is only a question of who signs.',
    forTag: 'LUK',
    date: { y: 115, m: 11 },
    major: true,
    aiOption: 0,
    historical: 'Eusebius says the rebels were led by Lukuas, "their king". Dio calls the leader Andreas '
      + 'and gives him no title. Whether they were two men, or one man with two names, is not known.',
    options: [
      {
        label: 'Say it properly. Crown him',
        tooltip: 'Government becomes The Diadem, with Lukuas as King. +20 legitimacy, "A King in the Column" (+8% morale, permanent), Marchers +15, Settled Houses −15.',
        effects: guard('called:0', (ctx, h) => {
          h.setGovernment(ctx, 'LUK', 'diadem');
          h.setRuler(ctx, 'LUK', { name: 'Lukuas', title: 'King', gov: 1, infl: 3, mar: 4, age: 38 });
          h.adjust(ctx, 'LUK', { legitimacy: 20 });
          mod(ctx, 'LUK', 'a_king_in_the_column', 'A King in the Column', { moraleMult: 1.08 });
          h.factionShift(ctx, 'LUK', 'marchers', 15);
          h.factionShift(ctx, 'LUK', 'settled', -15);
          h.setFlag(ctx, 'lukuasCrowned', true);
          h.chronicle(ctx, 'era', 'Lukuas is made king by the Host. The archons attend, and are seen to attend.');
        }),
      },
      {
        label: 'The archons govern; the captain commands',
        tooltip: 'Government stays Priesthood and Assembly. +50 governance points, "The Archons Sign" (−8% cost of governing and +5% income, permanent), Settled Houses +20, Marchers −10.',
        effects: guard('called:1', (ctx, h) => {
          h.setGovernment(ctx, 'LUK', 'gerousia');
          h.adjust(ctx, 'LUK', { gov: 50 });
          mod(ctx, 'LUK', 'the_archons_sign', 'The Archons Sign', { adminMult: 0.92, incomeMult: 1.05 });
          h.factionShift(ctx, 'LUK', 'settled', 20);
          h.factionShift(ctx, 'LUK', 'marchers', -10);
          h.setFlag(ctx, 'hostCouncilKept', true);
          h.chronicle(ctx, 'era', 'The Host declines to have a king. Lukuas is said to have been relieved, by people who were not standing near him.');
        }),
      },
    ],
  },

  // ── 3 · December 115 · FORK: the temples of Cyrene ─────────────────────────
  {
    id: 'ev115_the_temples_of_cyrene',
    title: 'The Temples of Cyrene',
    desc: 'There are eleven temples on the terrace above the city, and some of our men have already '
      + 'begun on the smallest. They have ropes on the columns of Hecate. Nobody gave the order; '
      + 'the order would be for whoever gives it now, one way or the other.\n\n'
      + 'For it: Deuteronomy, which is specific, and the memory of a burning house in Jerusalem '
      + 'that nobody here has avenged. Against it: every Greek and every Egyptian between here and '
      + 'Sinai, who are at present trying to decide whether this is a war against Rome or a war '
      + 'against them. The roofs are cedar. They will go up very fast.',
    forTag: 'LUK',
    date: { y: 115, m: 12 },
    major: true,
    when: (ctx) => alive(ctx, 'LUK') && controls(ctx, 'LUK', 'Cyrene'),
    aiOption: 0,
    historical: 'Excavation and inscriptions show wide destruction at Cyrene: the temples of Zeus, Apollo, '
      + 'Artemis and Hecate, the Caesareum, the baths and the harbor road, many re-dedicated by Hadrian as '
      + '"destroyed in the Jewish tumult". Dio\'s stories of atrocity are hostile, and are not used here.',
    options: [
      {
        label: 'Pull them down',
        tooltip: '+120 talents of temple silver, "The Terrace Burned" (+8% morale, 48 months), Marchers +20. Cyrene +3 unrest for ten years, −20% tax; Alexandria and the river towns arm against you (Rome +5,000 manpower).',
        effects: guard('temples:0', (ctx, h) => {
          h.adjust(ctx, 'LUK', { treasury: 120 });
          mod(ctx, 'LUK', 'the_terrace_burned', 'The Terrace Burned', { moraleMult: 1.08 }, 48);
          h.factionShift(ctx, 'LUK', 'marchers', 20);
          h.addProvinceModifier(ctx, 'Cyrene', {
            id: 'the_terrace_in_ruins', name: 'The Terrace in Ruins', months: 120,
            effects: { unrest: 3, taxMult: 0.8 },
          });
          h.adjust(ctx, 'ROM', { manpower: 5000 });
          h.setFlag(ctx, 'templesThrownDown', true);
          h.chronicle(ctx, 'war', 'The temples of Cyrene are pulled down. The smoke is seen at sea, and is '
            + 'described in Alexandria before any other fact about us is.');
        }),
      },
      {
        label: 'Take the silver and leave the walls',
        tooltip: '+100 talents, Marchers −10, Settled Houses +5. Cyrene +1 unrest for five years. No army is raised against you for it.',
        effects: guard('temples:1', (ctx, h) => {
          h.adjust(ctx, 'LUK', { treasury: 100 });
          h.factionShift(ctx, 'LUK', 'marchers', -10);
          h.factionShift(ctx, 'LUK', 'settled', 5);
          h.addProvinceModifier(ctx, 'Cyrene', {
            id: 'the_terrace_stripped', name: 'The Terrace Stripped', months: 60, effects: { unrest: 1 },
          });
          h.setFlag(ctx, 'templesSpared', true);
          h.chronicle(ctx, 'era', 'The temples of Cyrene are emptied and left standing. An inventory is made, in Greek, and a copy given to the priests.');
        }),
      },
      {
        label: 'Post our own men on the terrace',
        tooltip: 'Cyrene −2 unrest for ten years, "Not a War on the Greeks" (−0.5 unrest and +5% income, 60 months), Settled Houses +15, Marchers −25, −1 stability.',
        effects: guard('temples:2', (ctx, h) => {
          h.addProvinceModifier(ctx, 'Cyrene', {
            id: 'the_terrace_guarded', name: 'The Terrace Guarded', months: 120, effects: { unrest: -2 },
          });
          mod(ctx, 'LUK', 'not_a_war_on_the_greeks', 'Not a War on the Greeks', { unrestAll: -0.5, incomeMult: 1.05 }, 60);
          h.adjust(ctx, 'LUK', { stability: -1 });
          h.factionShift(ctx, 'LUK', 'settled', 15);
          h.factionShift(ctx, 'LUK', 'marchers', -25);
          h.setFlag(ctx, 'templesSpared', true);
          h.chronicle(ctx, 'era', 'Jewish spearmen are posted on the temple terrace of Cyrene to keep other Jews off it. They are not thanked by either party.');
        }),
      },
    ],
  },

  // ── 4 · January 116 ────────────────────────────────────────────────────────
  {
    id: 'ev115_the_trapped_quarter',
    title: 'The Delta Quarter',
    desc: 'Alexandria names its quarters after the letters of the alphabet, and ours is the fourth. '
      + 'The Greeks who ran from Cyrene have reached the city, and told it what they saw, and '
      + 'rather more than they saw. The gates of the Delta quarter have been shut from the '
      + 'outside.\n\n'
      + 'A boatman has come along the coast with a list of names and a request. There are eight '
      + 'hundred miles between the Host and that gate. The prefect Lupus has one legion, and has '
      + 'not decided whether it is there to protect the quarter or to guard the doors.',
    forTag: 'LUK',
    date: { y: 116, m: 1 },
    when: (ctx) => alive(ctx, 'LUK') && !controls(ctx, 'LUK', 'Alexandria'),
    aiOption: 1,
    historical: 'Eusebius: the Greeks who fled to Alexandria "captured and slew the Jews of the city". '
      + 'A papyrus (CPJ II 435) carries the edict of the prefect Lupus trying to restrain the Greeks, October 115.',
    options: [
      {
        label: 'Send every boat we have',
        tooltip: '−80 talents: 2,000 people come out by night. +2,500 manpower, +10 legitimacy, "The Boats of the Fourth Quarter" (+5% morale, 36 months).',
        effects: guard('quarter:0', (ctx, h) => {
          h.adjust(ctx, 'LUK', { treasury: -80, manpower: 2500, legitimacy: 10 });
          mod(ctx, 'LUK', 'boats_of_the_fourth_quarter', 'The Boats of the Fourth Quarter', { moraleMult: 1.05 }, 36);
          h.chronicle(ctx, 'era', 'Fishing boats from the Cyrenaican shore take two thousand people off the Alexandrian mole over six nights.');
        }),
      },
      {
        label: 'Tell them to hold the quarter. We are coming',
        tooltip: 'Alexandria +4 unrest for 24 months, and its garrison is watching the wrong wall ("The Fourth Quarter Holds": +1 siege, 24 months). Marchers +10.',
        effects: guard('quarter:1', (ctx, h) => {
          h.addProvinceModifier(ctx, 'Alexandria', {
            id: 'the_fourth_quarter_barricaded', name: 'The Fourth Quarter Barricaded', months: 24, effects: { unrest: 4 },
          });
          mod(ctx, 'LUK', 'the_fourth_quarter_holds', 'The Fourth Quarter Holds', { siegeBonus: 1 }, 24);
          h.factionShift(ctx, 'LUK', 'marchers', 10);
          h.chronicle(ctx, 'war', 'The Jews of Alexandria are told to hold out until the Host arrives, and begin taking up the paving stones.');
        }),
      },
      {
        label: 'Write to Lupus as one government to another',
        tooltip: '−40 influence points, −60 talents. The prefect opens one gate: +1,200 manpower, Rome\'s opinion +15, Settled Houses +10, Marchers −10.',
        effects: guard('quarter:2', (ctx, h) => {
          h.adjust(ctx, 'LUK', { infl: -40, treasury: -60, manpower: 1200 });
          const rom = ctx.game.tags[who(ctx, 'ROM')];
          const me = who(ctx, 'LUK');
          if (rom && rom.opinion) rom.opinion[me] = Math.min(200, (Number(rom.opinion[me]) || 0) + 15);
          h.factionShift(ctx, 'LUK', 'settled', 10);
          h.factionShift(ctx, 'LUK', 'marchers', -10);
          h.chronicle(ctx, 'diplomacy', 'The prefect of Egypt receives a letter from the archons of Cyrene. He does not answer it, and one gate is left unlocked.');
        }),
      },
    ],
  },

  // ── 5 · March 116 ──────────────────────────────────────────────────────────
  {
    id: 'ev115_the_land_of_onias',
    title: 'The Land of Onias',
    worldLabel: 'The Jews of the eastern Delta rise',
    desc: 'East of the river, in the district the Greeks call the Land of Onias, there are Jewish '
      + 'villages that have been garrisoning Egypt for other people for two hundred and eighty '
      + 'years. They had a temple once, with an altar and a priesthood out of the true line, until '
      + 'Vespasian sent a man to lock it.\n\n'
      + 'They did not wait to be written to. The lock is off the door, the river guard has changed '
      + 'sides with its boats, and the whole of it is five hundred miles in front of us and '
      + 'surrounded. They would like to know whether to come to the Host or hold on until the Host '
      + 'comes to them.',
    forTag: 'LUK',
    date: { y: 116, m: 3 },
    major: true,
    when: (ctx) => alive(ctx, 'LUK') && controls(ctx, 'ROM', 'Leontopolis'),
    aiOption: 0,
    historical: 'The papyri show fighting across the Delta, the Fayum and the Thebaid through 116. The '
      + 'military colony at Leontopolis and its temple are described by Josephus (BJ VII.420–436), who '
      + 'also records the closing in 73. Its part in this war is likely, and not attested.',
    options: [
      {
        label: 'Hold the town. We are on the road',
        tooltip: 'Leontopolis joins you, with 4,000 men and "The River Guard" beside it. House of Onias +25.',
        effects: guard('onias:0', (ctx, h) => {
          h.changeOwner(ctx, 'Leontopolis', 'LUK');
          h.spawnArmy(ctx, 'LUK', 'Leontopolis', { inf: 4, name: 'The River Guard' });
          h.addProvinceModifier(ctx, 'Leontopolis', {
            id: 'the_lock_off_the_door', name: 'The Lock Off the Door', months: 60, effects: { unrest: -3 },
          });
          h.factionShift(ctx, 'LUK', 'oniads', 25);
          h.setFlag(ctx, 'oniasRose', true);
          h.chronicle(ctx, 'war', 'The Land of Onias rises in the eastern Delta, and holds the temple town against all comers.');
        }),
      },
      {
        label: 'Break out and come west to meet us',
        tooltip: '3,000 trained men join the Host where it stands, with +1,500 manpower. The town is lost. Marchers +15, House of Onias −20.',
        effects: guard('onias:1', (ctx, h) => {
          const armies = h.armiesOf(ctx, 'LUK').slice().sort((a, b) => (b.men || 0) - (a.men || 0));
          const at = armies[0] ? ctx.game.provinces[armies[0].prov] : null;
          const seat = (at && (at.canon || at.name)) || firstHeld(ctx, 'LUK', ['Paraetonium', 'Marmarica', 'Cyrene']);
          if (seat) h.spawnArmy(ctx, 'LUK', seat, { inf: 3, name: 'The Men of Onias' });
          h.adjust(ctx, 'LUK', { manpower: 1500 });
          h.factionShift(ctx, 'LUK', 'marchers', 15);
          h.factionShift(ctx, 'LUK', 'oniads', -20);
          h.chronicle(ctx, 'war', 'The garrison villages of the Land of Onias burn their own granaries and come west to find the Host.');
        }),
      },
    ],
  },

  // ── 6 · 116–118 ────────────────────────────────────────────────────────────
  {
    id: 'ev115_the_villages_arm',
    title: 'The Villages Arm',
    desc: 'We came into Egypt expecting Romans. What we have mostly met is farmers. They come out of '
      + 'the reeds at night with sickles and fishing spears, in no order, under a village scribe or '
      + 'a priest of the crocodile, and they do not take prisoners and do not stop.\n\n'
      + 'We captured one of their letters. It was from a man called Apollonios\'s mother, and it was '
      + 'about our army, and the thing she was afraid of was that we would roast her son. Somebody '
      + 'has told these people what we are. They have believed it.',
    forTag: 'LUK',
    trigger: safeTrigger('villages', (ctx) => alive(ctx, 'LUK') && dateGE(ctx, 116, 4)
      && CHORA.some((n) => controls(ctx, 'LUK', n))),
    minYear: 116,
    maxYear: 120,
    aiOption: 0,
    historical: 'CPJ II 437 preserves the letter of Eudaimonis, mother of the strategos Apollonios, praying '
      + 'that "they may not roast you". CPJ II 438 reports the villagers beaten and the last hope in the legion. '
      + 'Eighty years later Oxyrhynchus still kept a festival for the victory (CPJ II 450).',
    options: [
      {
        label: 'Burn the villages that come out',
        tooltip: '"The Burned Reeds": +8% morale but +1.2 unrest everywhere for 48 months; +100 talents in seized grain. Marchers +10, −10 legitimacy.',
        effects: guard('villages:0', (ctx, h) => {
          h.adjust(ctx, 'LUK', { treasury: 100, legitimacy: -10 });
          mod(ctx, 'LUK', 'the_burned_reeds', 'The Burned Reeds', { moraleMult: 1.08, unrestAll: 1.2 }, 48);
          h.factionShift(ctx, 'LUK', 'marchers', 10);
          h.chronicle(ctx, 'war', 'The Host burns its way up the river. The villages that had been told what we are now have it confirmed.');
        }),
      },
      {
        label: 'Pay for what we take, in front of witnesses',
        tooltip: '−120 talents. "Receipts": −1 unrest everywhere for 60 months, +10 legitimacy, Settled Houses +10.',
        effects: guard('villages:1', (ctx, h) => {
          h.adjust(ctx, 'LUK', { treasury: -120, legitimacy: 10 });
          mod(ctx, 'LUK', 'receipts', 'Receipts', { unrestAll: -1 }, 60);
          h.factionShift(ctx, 'LUK', 'settled', 10);
          h.chronicle(ctx, 'era', 'The Host pays for its bread in Egypt and writes receipts. Several are still in circulation as small change a year later.');
        }),
      },
      {
        label: 'Arm the priests who hate Rome more',
        tooltip: '−50 influence points. "The Potter\'s Oracle": +5,000 manpower and +0.5 unrest everywhere for 60 months. House of Onias −15.',
        effects: guard('villages:2', (ctx, h) => {
          h.adjust(ctx, 'LUK', { infl: -50, manpower: 5000 });
          mod(ctx, 'LUK', 'the_potters_oracle', 'The Potter\'s Oracle', { unrestAll: 0.5 }, 60);
          h.factionShift(ctx, 'LUK', 'oniads', -15);
          h.chronicle(ctx, 'diplomacy', 'An old Egyptian prophecy about the end of the foreigners is copied out for us by a temple that has decided, this month, that we are not the foreigners it means.');
        }),
      },
    ],
  },

  // ── 7 · May 116 ────────────────────────────────────────────────────────────
  {
    id: 'ev115_the_man_in_the_marsh',
    title: 'The Man in the Marsh',
    desc: 'The channels behind Pelusium are ours at night. A patrol reports a boat that got away: one '
      + 'Arab guide, and one well-dressed young lawyer from Alexandria, badly frightened, who had '
      + 'taken the wrong branch in the dark. They heard him ask what a crow\'s cry meant. The guide '
      + 'told him it meant they were lost, and at the third cry that it meant they were saved.\n\n'
      + 'He will be in Rome by autumn and will live to a great age. He says he is a historian.',
    forTag: 'LUK',
    date: { y: 116, m: 5 },
    when: (ctx) => alive(ctx, 'LUK'),
    aiOption: 1,
    historical: 'Appian of Alexandria tells this story about himself (fragment 19): the guide, the three '
      + 'cries of the crow, and the ship the Jews captured which he had meant to be on. His Civil Wars '
      + '(II.90) also mentions that the Jews destroyed the shrine where Pompey\'s head was buried.',
    options: [
      {
        label: 'Double the boats on the channels',
        tooltip: '−40 talents: "The Channels Watched" (+8% reinforcement and +5% trade, 36 months).',
        effects: guard('marsh:0', (ctx, h) => {
          h.adjust(ctx, 'LUK', { treasury: -40 });
          mod(ctx, 'LUK', 'the_channels_watched', 'The Channels Watched', { reinforceMult: 1.08, tradeMult: 1.05 }, 36);
          h.chronicle(ctx, 'war', 'The marsh channels behind Pelusium are closed at night by Jewish boats.');
        }),
      },
      {
        label: 'Let him go. Somebody should write it down',
        tooltip: '+15 influence points, +3 legitimacy. He gives us four sentences.',
        effects: guard('marsh:1', (ctx, h) => {
          h.adjust(ctx, 'LUK', { infl: 15, legitimacy: 3 });
          h.chronicle(ctx, 'era', 'A young Alexandrian named Appian escapes through the marshes. He will write twenty-four books of Roman history, and we will be in one paragraph.');
        }),
      },
    ],
  },

  // ── 8 · June 116 ───────────────────────────────────────────────────────────
  {
    id: 'ev115_artemions_letter',
    title: 'Artemion\'s Letter',
    worldLabel: 'The Jews of Cyprus rise under one Artemion',
    desc: 'It came on a copper ship, folded into a jar of olives. The Jews of Salamis have taken '
      + 'Salamis. The writer is called Artemion, and apologizes for the name; his father was in '
      + 'trade. He has the harbor, the dockyard and the copper road. He does not have a single '
      + 'soldier who has been a soldier, and he can see the coast of Syria from his roof on a clear '
      + 'day, which means that it can see him.\n\n'
      + 'He asks whether there is one war or several.',
    forTag: 'LUK',
    date: { y: 116, m: 6 },
    major: true,
    when: (ctx) => alive(ctx, 'LUK') && controls(ctx, 'ROM', 'Salamis'),
    aiOption: 1,
    historical: 'Dio (LXVIII.32) names Artemion and says Salamis was destroyed. He adds that no Jew might '
      + 'afterwards set foot on Cyprus, and that those driven ashore by storms were put to death.',
    options: [
      {
        label: 'One war. Put the same banner on the harbor',
        tooltip: 'Salamis joins you, with 3,000 men and 4 captured ships. Rome will come for it.',
        effects: guard('artemion:0', (ctx, h) => {
          h.changeOwner(ctx, 'Salamis', 'LUK');
          h.spawnArmy(ctx, 'LUK', 'Salamis', {
            inf: 3, name: 'The Men of Salamis',
            general: { name: 'Artemion', fire: 1, shock: 3, maneuver: 2 },
          });
          h.spawnFleet(ctx, 'LUK', 'Salamis', 4, { name: 'The Copper Ships' });
          h.setFlag(ctx, 'cyprusJoined', true);
          h.chronicle(ctx, 'war', 'Cyprus rises under Artemion, and raises the banner of Kirene over the harbor of Salamis.');
        }),
      },
      {
        label: 'Several. Burn the dockyard and buy us a summer',
        tooltip: 'Salamis is wrecked: −50% tax and +5 unrest for ten years. Rome −150 talents. +2,000 manpower comes to you by sea.',
        effects: guard('artemion:1', (ctx, h) => {
          h.addProvinceModifier(ctx, 'Salamis', {
            id: 'salamis_burned', name: 'Salamis Burned', months: 120, effects: { taxMult: 0.5, unrest: 5 },
          });
          h.adjust(ctx, 'ROM', { treasury: -150 });
          h.adjust(ctx, 'LUK', { manpower: 2000 });
          h.setFlag(ctx, 'cyprusBurned', true);
          h.chronicle(ctx, 'war', 'Salamis in Cyprus burns, dockyard first. The fleet that would have carried a legion to Egypt is not built that year.');
        }),
      },
    ],
  },

  // ── 9 · September 116 · FORK: does the land answer? ────────────────────────
  {
    id: 'ev115_letters_to_yavneh',
    title: 'Letters to Yavneh',
    worldLabel: 'The war of the dispersion writes to the sages of Judaea',
    desc: 'There is a vineyard at Yavneh, near the coast, where the sages sit in rows. It is the only '
      + 'authority left in the land that the whole dispersion would obey, and it has survived for '
      + 'forty-five years by never being quite noticed.\n\n'
      + 'This month it has had letters from Cyrene and from Arbela, which had not written to one '
      + 'another. They ask the same thing in different Greek. The sages can answer it with a '
      + 'proclamation, or with a prayer, or with silence. Two brothers from Lydda, Lulianus and '
      + 'Pappus, are said to be buying iron already and to be waiting only for somebody to ask them '
      + 'out loud.',
    forTag: 'player',
    date: { y: 116, m: 9 },
    major: true,
    aiOption: 1,
    historical: 'Whether Judaea took part is one of the open questions of this war. Quietus was made governor '
      + 'there in 117 with a second legion, the Mishnah remembers a "war of Qitos", and tradition kept a day '
      + 'for two brothers condemned under Trajan; but no source describes a rising in the province.',
    options: [
      {
        label: 'Ask the land to rise',
        tooltip: 'Judaea leaves Rome: the hill country rises under its own banner, at war with Rome, with 10,000 men. It is your ally at once, and Kirene\'s if Kirene still lives. −60 influence points, −100 talents. Rome\'s next army has two roads to choose from.',
        effects: guard('yavneh:0', (ctx, h) => {
          h.adjust(ctx, P(ctx), { infl: -60, treasury: -100 });
          raiseTheLand(ctx);
          h.setFlag(ctx, 'landRoseIn117', true);
          h.chronicle(ctx, 'war', 'The land is asked, out loud, and answers. Judaea rises in the autumn of 116, and there is now one war from Libya to the Tigris.');
        }),
      },
      {
        label: 'Ask only for the prayer',
        tooltip: 'The land is kept out of it. +40 influence points, +10 legitimacy, "Named in the Rows" (+0.15 legitimacy a month, permanent).',
        effects: guard('yavneh:1', (ctx, h) => {
          h.adjust(ctx, P(ctx), { infl: 40, legitimacy: 10 });
          mod(ctx, P(ctx), 'named_in_the_rows', 'Named in the Rows', { legitimacyAdd: 0.15 });
          h.setFlag(ctx, 'landKeptQuiet', true);
          h.chronicle(ctx, 'era', 'Yavneh orders a fast for the communities at war, gives no reason in writing, and does not rise.');
        }),
      },
      {
        label: 'Ask for the brothers\' iron, and nothing else',
        tooltip: 'The land is kept out of it. −60 talents: +3,000 manpower and "Iron From Lydda" (+6% morale, 36 months).',
        effects: guard('yavneh:2', (ctx, h) => {
          h.adjust(ctx, P(ctx), { treasury: -60, manpower: 3000 });
          mod(ctx, P(ctx), 'iron_from_lydda', 'Iron From Lydda', { moraleMult: 1.06 }, 36);
          h.setFlag(ctx, 'landKeptQuiet', true);
          h.chronicle(ctx, 'era', 'Iron and young men leave Lydda in small quantities. The sages have not been told, and say so before anyone asks.');
        }),
      },
    ],
  },

  // ── 10 · 116 on · FORK: where the host stops ───────────────────────────────
  // Triggered, because the question is only real once the army is standing at
  // the crossroads — or once it has plainly decided not to go there.
  {
    id: 'ev115_where_the_host_stops',
    title: 'Where the Host Stops',
    desc: 'Somebody has drawn it in the sand outside the command tent: a line for the river, a line '
      + 'for the sea road, and a small careful hill for home. The captains stand round it. They '
      + 'have all known this was coming, and have all been avoiding the tent.\n\n'
      + 'An army can go on for ever, or until it is caught. A country has to be somewhere. There '
      + 'are forty thousand people in this camp now, counting the ones who are not soldiers, and '
      + 'they would like to know where to put down the things they are carrying.',
    forTag: 'LUK',
    major: true,
    trigger: safeTrigger('stops', (ctx) => alive(ctx, 'LUK')
      && ((dateGE(ctx, 116, 6) && (controls(ctx, 'LUK', 'Pelusium') || deltaHeld(ctx) >= 2))
        || (dateGE(ctx, 118, 3) && ctx.helpers.countControlled(ctx, 'LUK', {}) >= 1))),
    minYear: 116,
    maxYear: 130,
    aiOption: 0,
    historical: 'The Host crossed Egypt eastward, which is why historians since Tcherikover have argued that '
      + 'it was making for Judaea. No ancient writer says so. It was destroyed before it arrived anywhere.',
    options: [
      {
        label: 'Jerusalem. That was always the end of it',
        tooltip: '"The Road to Zion": +8% morale and −10% army maintenance until the war is long over (84 months). Marchers +30, House of Onias −15, Settled Houses −15. With Jerusalem and the hill country yours, the state can be proclaimed Judaea from the Decisions panel.',
        effects: guard('stops:0', (ctx, h) => {
          mod(ctx, 'LUK', 'the_road_to_zion', 'The Road to Zion', { moraleMult: 1.08, maintMult: 0.9 }, 84);
          h.factionShift(ctx, 'LUK', 'marchers', 30);
          h.factionShift(ctx, 'LUK', 'oniads', -15);
          h.factionShift(ctx, 'LUK', 'settled', -15);
          h.setFlag(ctx, 'roadToZion', true);
          h.chronicle(ctx, 'era', 'The Host will go on to Jerusalem. The captains rub out the rest of the map with their feet.');
        }),
      },
      {
        label: 'The river. We are already standing in it',
        when: (ctx) => deltaHeld(ctx) >= 1,
        tooltip: 'The capital moves to the Nile. "The Black Land": +12% income and +10% growth, permanent. House of Onias +30, Marchers −30. With the eastern Delta and Memphis yours, at peace, the state can be proclaimed Goshen from the Decisions panel.',
        effects: guard('stops:1', (ctx, h) => {
          const seat = firstHeld(ctx, 'LUK', ['Leontopolis', 'Alexandria', 'Memphis', 'Athribis', 'Pelusium']);
          if (seat) h.moveCapital(ctx, 'LUK', seat);
          mod(ctx, 'LUK', 'the_black_land', 'The Black Land', { incomeMult: 1.12, growthMult: 1.1 });
          h.factionShift(ctx, 'LUK', 'oniads', 30);
          h.factionShift(ctx, 'LUK', 'marchers', -30);
          h.setFlag(ctx, 'riverKept', true);
          h.chronicle(ctx, 'era', 'The Host stops on the Nile. The elders have begun to call the camp Goshen, after the last time. '
            + 'It is pointed out that the last time ended with a departure.');
        }),
      },
      {
        label: 'Home. The green hills, and a wall across the road',
        when: (ctx) => controls(ctx, 'LUK', 'Cyrene'),
        tooltip: 'The state stays Kirene. "The Wells Filled In": +1 hill-country defence and −0.8 unrest, permanent; +100 governance points. Settled Houses +30, Marchers −30.',
        effects: guard('stops:2', (ctx, h) => {
          h.adjust(ctx, 'LUK', { gov: 100 });
          mod(ctx, 'LUK', 'the_wells_filled_in', 'The Wells Filled In', { hillDefBonus: 1, unrestAll: -0.8 });
          h.factionShift(ctx, 'LUK', 'settled', 30);
          h.factionShift(ctx, 'LUK', 'marchers', -30);
          h.setFlag(ctx, 'greenMountainKept', true);
          h.chronicle(ctx, 'era', 'The Host goes home to the green hills and stops up the wells on the desert road behind it, one stage at a time.');
        }),
      },
    ],
  },

  // ── 11 · January 117 ───────────────────────────────────────────────────────
  {
    id: 'ev115_turbo_lands',
    title: 'Marcius Turbo',
    worldLabel: 'Marcius Turbo lands in Egypt with a fleet, foot and horse',
    desc: 'He was a centurion once. Trajan has picked the one man in the army who came up through '
      + 'the fleet, given him ships, foot and horse, and told him to take as long as he needs. The '
      + 'first thing he did ashore was count the wells.\n\n'
      + 'This is not Lupus with one frightened legion. He does not chase. He takes a district, '
      + 'garrisons the granary, and moves one district along; and behind him, our scouts say, it '
      + 'is quiet in a way they do not like.',
    forTag: 'both',
    decider: 'LUK',
    date: { y: 117, m: 1 },
    world: true,
    major: true,
    when: (ctx) => alive(ctx, 'LUK') && !!warBetween(ctx, 'LUK', 'ROM'),
    aiOption: 0,
    historical: 'Eusebius: "The emperor sent against them Marcius Turbo with a land and sea force, including '
      + 'cavalry. He waged war vigorously against them in many battles for a considerable time, and slew many '
      + 'thousands of Jews, not only of Cyrene but also of those living in Egypt."',
    options: [
      {
        label: 'Meet him on open ground, once',
        tooltip: 'Turbo lands with 12,000 foot and 4,000 horse. "The Day Named": +12% morale and +6% discipline for 12 months. Marchers +15.',
        effects: guard('turbo:0', (ctx, h) => {
          landTurbo(ctx);
          mod(ctx, 'LUK', 'the_day_named', 'The Day Named', { moraleMult: 1.12, disciplineMult: 1.06 }, 12);
          h.factionShift(ctx, 'LUK', 'marchers', 15);
        }),
      },
      {
        label: 'Scatter into the villages and the reeds',
        tooltip: 'Turbo lands with 12,000 foot and 4,000 horse, and "Finds Nobody": his army takes −25% reinforcement for 24 months. You: +5,000 manpower, −20% maintenance for 24 months, −10 legitimacy.',
        effects: guard('turbo:1', (ctx, h) => {
          landTurbo(ctx);
          mod(ctx, 'ROM', 'finds_nobody', 'Finds Nobody', { reinforceMult: 0.75 }, 24);
          mod(ctx, 'LUK', 'scattered_in_the_reeds', 'Scattered in the Reeds', { maintMult: 0.8 }, 24);
          h.adjust(ctx, 'LUK', { manpower: 5000, legitimacy: -10 });
        }),
      },
      {
        label: 'Strike the tents. Everyone goes east tonight',
        tooltip: 'Turbo lands with 12,000 foot and 4,000 horse. "The Column Moves": −35% maintenance, +10% reinforcement and +5% morale for 18 months. Settled Houses −20, Marchers +20.',
        effects: guard('turbo:2', (ctx, h) => {
          landTurbo(ctx);
          mod(ctx, 'LUK', 'the_column_moves', 'The Column Moves', { maintMult: 0.65, reinforceMult: 1.1, moraleMult: 1.05 }, 18);
          h.factionShift(ctx, 'LUK', 'settled', -20);
          h.factionShift(ctx, 'LUK', 'marchers', 20);
        }),
      },
    ],
  },

  // ── 12 · terminal of the road to Zion ──────────────────────────────────────
  {
    id: 'ev115_the_house_on_the_hill',
    title: 'The House on the Hill',
    worldLabel: 'The Host out of Libya enters Jerusalem',
    desc: 'It is smaller than they were told. The Tenth Legion has been quarrying it for forty-seven '
      + 'years: there is a tile works, and a bath, and a row of bakers\' ovens, and past the ovens a '
      + 'great flat platform of cut stone with nothing on it but weeds and one goat.\n\n'
      + 'An old woman who was carried here from the Cyrene hills in a cart asks which end the '
      + 'altar was. Nobody in the Host knows. A boy from the village below, who has been watching '
      + 'all this with interest, points.',
    forTag: 'LUK',
    major: true,
    trigger: safeTrigger('hill', (ctx) => alive(ctx, 'LUK') && controls(ctx, 'LUK', 'Jerusalem')),
    minYear: 116,
    maxYear: 166,
    aiOption: 0,
    historical: 'This did not happen. The Tenth Legion did keep its kilns and its camp on the western hill, '
      + 'and Rabbi Akiva\'s story of a fox coming out of the Holy of Holies belongs to this generation (b. Makkot 24b).',
    options: [
      {
        label: 'Pull down the ovens, and sweep it',
        tooltip: '−60 talents. +15 legitimacy, +1 stability, "The Hill Swept" (+0.2 legitimacy a month and +5% manpower, permanent). Marchers +10. To become Judaea, the state must also hold the hill country, at peace: see the Decisions panel.',
        effects: guard('hill:0', (ctx, h) => {
          h.adjust(ctx, 'LUK', { treasury: -60, legitimacy: 15, stability: 1 });
          mod(ctx, 'LUK', 'the_hill_swept', 'The Hill Swept', { legitimacyAdd: 0.2, manpowerMult: 1.05 });
          h.factionShift(ctx, 'LUK', 'marchers', 10);
          h.setFlag(ctx, 'hostReachedJerusalem', true);
          h.chronicle(ctx, 'era', 'The Host out of Libya enters Jerusalem. The ovens are pulled down, the platform is swept from end to end, and the goat is moved.');
        }),
      },
      {
        label: 'Touch nothing. We hold it for all of them',
        tooltip: '+40 influence points, +15 legitimacy, "Keepers of the Mount" (+0.3 legitimacy a month, permanent). House of Onias +10, Marchers −10.',
        effects: guard('hill:1', (ctx, h) => {
          h.adjust(ctx, 'LUK', { infl: 40, legitimacy: 15 });
          mod(ctx, 'LUK', 'keepers_of_the_mount', 'Keepers of the Mount', { legitimacyAdd: 0.3 });
          h.factionShift(ctx, 'LUK', 'oniads', 10);
          h.factionShift(ctx, 'LUK', 'marchers', -10);
          h.setFlag(ctx, 'hostReachedJerusalem', true);
          h.chronicle(ctx, 'era', 'The Host out of Libya enters Jerusalem and holds it in trust. It is not yet clear for whom, and the question is raised most weeks.');
        }),
      },
    ],
  },

  // ── 13 · March 118 · FORK: Hadrian's terms ─────────────────────────────────
  {
    id: 'ev115_hadrians_terms',
    title: 'The Emperor Who Gives Things Back',
    worldLabel: 'Hadrian offers terms to the rising in the west',
    desc: 'The new emperor has a beard, like a philosopher, and has been in office for seven months. '
      + 'In that time he has handed back Armenia, Mesopotamia and Assyria, which cost Trajan three '
      + 'years and most of his health, on the grounds that they could not be held. The Senate is '
      + 'still working out whether it is allowed to be angry.\n\n'
      + 'Now there is a man in our camp with a sealed letter and an accountant. The Empire proposes '
      + 'to stop. We may keep what we are standing on, less one city. He will not write the word '
      + '"king", and he will not discuss Alexandria: Rome\'s bread is not a provincial matter.',
    forTag: 'LUK',
    date: { y: 118, m: 3 },
    major: true,
    when: (ctx) => alive(ctx, 'LUK') && !!warBetween(ctx, 'LUK', 'ROM')
      && ctx.helpers.countControlled(ctx, 'LUK', {}) >= 1,
    aiOption: 0,
    historical: 'Hadrian did abandon Trajan\'s eastern conquests at once, and did hold hearings between the '
      + 'Greeks and the surviving Jews of Alexandria (CPJ II 158). By then there was no rebel state left to '
      + 'write to. This letter is a hypothetical.',
    options: [
      {
        label: 'Sign it. Less Alexandria',
        tooltip: 'Peace. You keep every province you hold except Alexandria; a rising in Judaea is covered by the same letter. "The Annual Gift": −12% income for twenty years. +1 stability.',
        effects: guard('terms:0', (ctx, h) => {
          signHadriansTerms(ctx, false);
          mod(ctx, 'LUK', 'the_annual_gift', 'The Annual Gift', { incomeMult: 0.88 }, 240);
          h.adjust(ctx, 'LUK', { stability: 1 });
          h.chronicle(ctx, 'peace', 'Hadrian makes peace with a state he declines to name. The letter calls us "those presently at Cyrene and elsewhere".');
        }),
      },
      {
        label: 'Keep Alexandria, and sell him the bread',
        when: (ctx) => controls(ctx, 'LUK', 'Alexandria') && ctx.helpers.countControlled(ctx, 'LUK', {}) >= 6,
        tooltip: 'Peace on the ground as it stands, Alexandria included, at a contracted price: −250 talents now, "The Grain Contract" (+10% trade, −15% income) for twenty years. Rome\'s opinion −40.',
        effects: guard('terms:1', (ctx, h) => {
          signHadriansTerms(ctx, true);
          h.adjust(ctx, 'LUK', { treasury: -250 });
          mod(ctx, 'LUK', 'the_grain_contract', 'The Grain Contract', { tradeMult: 1.1, incomeMult: 0.85 }, 240);
          const rom = ctx.game.tags[who(ctx, 'ROM')];
          const me = who(ctx, 'LUK');
          if (rom && rom.opinion) rom.opinion[me] = Math.max(-200, (Number(rom.opinion[me]) || 0) - 40);
          h.chronicle(ctx, 'peace', 'Rome signs for its own dinner. Hadrian is told that the clause is unprecedented, and says that so is he.');
        }),
      },
      {
        label: 'Tell the accountant we are not an expense',
        tooltip: 'The war goes on. "Not an Expense": +10% morale and +10% manpower for 48 months. Marchers +20, Settled Houses −25. Rome: +15,000 manpower.',
        effects: guard('terms:2', (ctx, h) => {
          mod(ctx, 'LUK', 'not_an_expense', 'Not an Expense', { moraleMult: 1.1, manpowerMult: 1.1 }, 48);
          h.factionShift(ctx, 'LUK', 'marchers', 20);
          h.factionShift(ctx, 'LUK', 'settled', -25);
          h.adjust(ctx, 'ROM', { manpower: 15000 });
          h.setFlag(ctx, 'hadrianTermsRefused', true);
          h.chronicle(ctx, 'war', 'The Emperor\'s letter is returned unsigned. He was hoping to stop, and now he has to win.');
        }),
      },
    ],
  },

  // ── 14 · the road east, for a war that has been lost ───────────────────────
  {
    id: 'ev115_the_road_to_nehardea',
    title: 'The Road to Nehardea',
    desc: 'There is no version of the map in the sand now in which we win. The captains have stopped '
      + 'drawing it. What there is, still, is a road: up through the desert by the Arabian wells, '
      + 'round behind the legions, and down to the Euphrates, where there have been Jews since '
      + 'Nebuchadnezzar and where Rome does not reach.\n\n'
      + 'It would mean the end of Kirene. It would mean that the people in this camp are alive in '
      + 'ten years, and their children are, and that somebody in Nehardea says "my grandfather was '
      + 'from Libya" and is asked to pass the salt.',
    forTag: 'LUK',
    major: true,
    trigger: safeTrigger('nehardea', (ctx) => alive(ctx, 'LUK') && dateGE(ctx, 117, 4)
      && !!warBetween(ctx, 'LUK', 'ROM') && alive(ctx, 'PAR')
      && ctx.helpers.countControlled(ctx, 'LUK', {}) <= 1 && menUnderArms(ctx, 'LUK') >= 2000),
    minYear: 117,
    maxYear: 124,
    aiOption: 1,
    historical: 'Nobody records survivors of the Host reaching Babylonia. The Babylonian community grew a good '
      + 'deal in this century, and the Talmud does not say where everybody came from.',
    options: [
      {
        label: 'Bring them out',
        tooltip: 'The campaign ends in a narrow victory (score 40): the state is lost, and the people are not.',
        effects: guard('nehardea:0', (ctx, h) => {
          h.setFlag(ctx, 'hostWentEast', true);
          h.endGame(ctx, {
            result: 'win',
            title: 'Pass the Salt',
            text: 'It took five months, and they buried about one in six. At Nehardea the exilarch\'s '
              + 'people counted them in at the gate and wrote the total down, which is how we know '
              + 'that nobody else ever did. There is no more Kirene. There is a street in '
              + 'Nehardea where they pronounce the letter het wrong.',
            score: 40,
          });
        }),
      },
      {
        label: 'We finish it here',
        tooltip: '"No Other Road": +15% morale and +5% discipline for 24 months. The offer does not come twice.',
        effects: guard('nehardea:1', (ctx, h) => {
          mod(ctx, 'LUK', 'no_other_road', 'No Other Road', { moraleMult: 1.15, disciplineMult: 1.05 }, 24);
          h.chronicle(ctx, 'war', 'The Host is offered the road east, and stays where it is.');
        }),
      },
    ],
  },

  // ── 15 · June 119 · FORK: the permit ───────────────────────────────────────
  {
    id: 'ev115_the_permit',
    title: 'The Permit',
    desc: 'It is being said in every community from Acre to Antioch that the Temple may be rebuilt. '
      + 'Nobody can produce the document. Lulianus and Pappus have set up money tables along the '
      + 'road for the people who are already coming home to see it, and are changing every '
      + 'currency in the world into bread and lodging.\n\n'
      + 'The Samaritans have written to somebody. The sages are being careful. The rule about '
      + 'permits is that the hand that gives one is generally still holding the other end.',
    forTag: 'player',
    date: { y: 119, m: 6 },
    major: true,
    aiOption: 1,
    historical: 'Genesis Rabbah 64:10 tells it "in the days of Rabbi Joshua ben Hananiah": the kingdom decreed '
      + 'that the Temple be rebuilt, Lulianus and Pappus set up tables from Acre to Antioch, and the decree '
      + 'was then altered so that it could not be carried out. Scholars place it under Trajan, under Hadrian, or nowhere.',
    options: [
      {
        label: 'We hold the hill. We do not need a permit',
        when: (ctx) => mountHeldByIsrael(ctx),
        tooltip: 'The House is begun: −300 talents, −40 governance points. +30 legitimacy, "The Courses Return" (+0.4 legitimacy a month and +10% pilgrim income, permanent). Rome\'s opinion −60.',
        effects: guard('permit:0', (ctx, h) => {
          h.adjust(ctx, P(ctx), { treasury: -300, gov: -40, legitimacy: 30 });
          mod(ctx, P(ctx), 'the_courses_return', 'The Courses Return', { legitimacyAdd: 0.4, pilgrimMult: 1.1 });
          const rom = ctx.game.tags[who(ctx, 'ROM')];
          if (rom && rom.opinion) rom.opinion[P(ctx)] = Math.max(-200, (Number(rom.opinion[P(ctx)]) || 0) - 60);
          h.setFlag(ctx, 'houseRaised', true);
          h.chronicle(ctx, 'era', 'The altar is raised on the Mount in the summer of 119, and the House is begun around it, forty-nine years after Titus.');
        }),
      },
      {
        label: 'Send silver to the money tables, and wait',
        tooltip: '−100 talents, +40 influence points, +8 legitimacy. The decree is altered by autumn: the House must be moved, or made five cubits larger or smaller, which it may not be. The stones are kept.',
        effects: guard('permit:1', (ctx, h) => {
          h.adjust(ctx, P(ctx), { treasury: -100, infl: 40, legitimacy: 8 });
          h.setFlag(ctx, 'houseStonesKept', true);
          h.chronicle(ctx, 'era', 'The permit for the House is altered by five cubits. The crowd weeps in the valley of Rimmon, and goes home, and the stones are kept.');
        }),
      },
      {
        label: 'Say nothing, and count who comes home',
        tooltip: 'The stones are kept. +2,500 manpower and "The Ones Who Stayed" (+6% growth, 240 months).',
        effects: guard('permit:2', (ctx, h) => {
          h.adjust(ctx, P(ctx), { manpower: 2500 });
          mod(ctx, P(ctx), 'the_ones_who_stayed', 'The Ones Who Stayed', { growthMult: 1.06 }, 240);
          h.setFlag(ctx, 'houseStonesKept', true);
          h.chronicle(ctx, 'era', 'Thousands come home for a Temple that is not going to be built, and some of them, having come, stay.');
        }),
      },
    ],
  },

  // ── 16 · terminals: the land ───────────────────────────────────────────────
  {
    id: 'ev115_the_two_brothers',
    title: 'The Two Brothers',
    desc: 'Lulianus and Pappus have aged ten years in four. They come in person, which they need not '
      + 'have done, and sit down without being asked, which nobody minds.\n\n'
      + 'The land rose because it was asked to. It would like that put on record. Everything it has '
      + 'or has lost since then it counts from that letter, and it wants to know from the people '
      + 'who wrote it what they think they owe.',
    forTag: 'player',
    date: { y: 120, m: 9 },
    major: true,
    when: (ctx) => flag(ctx, 'landRoseIn117'),
    aiOption: 1,
    historical: 'The tradition remembers the two as brothers condemned at Laodicea and saved, in one version, by '
      + 'the death of the judge (Sifra, Emor; b. Ta\'anit 18b). Trajan\'s Day, 12 Adar, was kept for it.',
    options: [
      {
        label: 'One country. Take the seat beside ours',
        when: (ctx) => isPlayer(ctx, 'LUK') && alive(ctx, 'JUD') && who(ctx, 'JUD') !== who(ctx, 'LUK'),
        tooltip: 'The rising in the land joins your state, with its provinces, armies and wars. −60 governance points, +10 legitimacy.',
        effects: guard('brothers:0', (ctx, h) => {
          h.adjust(ctx, 'LUK', { gov: -60, legitimacy: 10 });
          h.dissolveTag(ctx, 'JUD', 'LUK');
          h.setFlag(ctx, 'landAndHostOne', true);
          h.chronicle(ctx, 'era', 'The land and the dispersion are made one state. It takes the brothers an afternoon and the lawyers two years.');
        }),
      },
      {
        label: 'Two countries, and one table',
        tooltip: '−80 talents, +30 influence points, "The Table Kept" (+1 diplomatic seat, permanent).',
        effects: guard('brothers:1', (ctx, h) => {
          h.adjust(ctx, P(ctx), { treasury: -80, infl: 30 });
          mod(ctx, P(ctx), 'the_table_kept', 'The Table Kept', { diploSeats: 1 });
          h.chronicle(ctx, 'diplomacy', 'The debt to the land is acknowledged in writing, and a price is put on it, and part of the price is paid.');
        }),
      },
      {
        label: 'Say the names of the towns aloud, and pay for the orphans',
        tooltip: '−120 talents: +20 legitimacy and "The Orphans of the Land" (+8% manpower, 240 months).',
        effects: guard('brothers:2', (ctx, h) => {
          h.adjust(ctx, P(ctx), { treasury: -120, legitimacy: 20 });
          mod(ctx, P(ctx), 'the_orphans_of_the_land', 'The Orphans of the Land', { manpowerMult: 1.08 }, 240);
          h.chronicle(ctx, 'era', 'The towns that rose in 116 are read out one by one. It takes most of a morning.');
        }),
      },
    ],
  },
  {
    id: 'ev115_the_letter_from_yavneh',
    title: 'The Letter From Yavneh',
    desc: 'The sages have written, without being written to. The land did not rise, and so the land is '
      + 'still there: the vineyard, the rows, the boys arguing. They would like to say that they '
      + 'were right. They would also like to say, further down, in a different hand, that they '
      + 'have not slept well.\n\n'
      + 'There follow nine questions about the calendar, two about flax, and a list of the '
      + 'communities they are no longer receiving letters from. They ask us to correct it.',
    forTag: 'player',
    date: { y: 120, m: 9 },
    major: true,
    when: (ctx) => flag(ctx, 'landKeptQuiet'),
    aiOption: 0,
    historical: 'After 117 the Jewish communities of Cyrenaica and Cyprus vanish from the record, and Egypt\'s '
      + 'almost do. The academy at Yavneh went on. In "the war of Qitos", says the Mishnah (Sotah 9:14), they '
      + 'forbade the crowns of brides, and that a man should teach his son Greek.',
    options: [
      {
        label: 'Correct the list',
        tooltip: '+30 influence points, +12 legitimacy, "The List Corrected" (+0.15 legitimacy a month and −0.3 unrest, permanent).',
        effects: guard('letter:0', (ctx, h) => {
          h.adjust(ctx, P(ctx), { infl: 30, legitimacy: 12 });
          mod(ctx, P(ctx), 'the_list_corrected', 'The List Corrected', { legitimacyAdd: 0.15, unrestAll: -0.3 });
          h.chronicle(ctx, 'era', 'The list of the communities is corrected and sent back to Yavneh. It is shorter than theirs.');
        }),
      },
      {
        label: 'Answer the question about flax',
        tooltip: '+60 governance points and "A Ruling on Flax" (+6% income, 240 months).',
        effects: guard('letter:1', (ctx, h) => {
          h.adjust(ctx, P(ctx), { gov: 60 });
          mod(ctx, P(ctx), 'a_ruling_on_flax', 'A Ruling on Flax', { incomeMult: 1.06 }, 240);
          h.chronicle(ctx, 'era', 'Yavneh receives a full and careful answer about flax, and understands from it that we do not wish to discuss the rest.');
        }),
      },
    ],
  },

  // ── 17 · terminals: the cities ─────────────────────────────────────────────
  {
    id: 'ev115_what_the_fire_left',
    title: 'What the Fire Left',
    desc: 'Seven years on, the terrace above Cyrene is a quarry. Everybody uses it; there is hardly a '
      + 'new house in the city without a piece of Apollo in the footings. The boys who pulled the '
      + 'ropes have boys of their own.\n\n'
      + 'The Greeks who came back have asked for the column drums. Not the temple: just the drums, '
      + 'to stand up in a row, where they were. They have sent a very old priestess of Hecate to '
      + 'ask, on the theory that nobody would shout at her.',
    forTag: 'LUK',
    date: { y: 122, m: 5 },
    when: (ctx) => flag(ctx, 'templesThrownDown') && alive(ctx, 'LUK'),
    aiOption: 0,
    historical: 'Hadrian re-founded the city and rebuilt it over twenty years; an inscription of 134 thanks him. '
      + 'The rebuilt temple of Hecate says that it was "overturned and burned in the Jewish tumult".',
    options: [
      {
        label: 'Give her the drums',
        tooltip: 'Cyrene loses its ruin and −3 unrest for twenty years. +10 legitimacy, Settled Houses +15, Marchers −10.',
        effects: guard('fire:0', (ctx, h) => {
          h.removeModifier(ctx, 'Cyrene', 'the_terrace_in_ruins');
          h.addProvinceModifier(ctx, 'Cyrene', {
            id: 'the_drums_in_a_row', name: 'The Drums in a Row', months: 240, effects: { unrest: -3 },
          });
          h.adjust(ctx, 'LUK', { legitimacy: 10 });
          h.factionShift(ctx, 'LUK', 'settled', 15);
          h.factionShift(ctx, 'LUK', 'marchers', -10);
          h.chronicle(ctx, 'era', 'Eleven column drums are stood up in a row above Cyrene, holding up nothing.');
        }),
      },
      {
        label: 'The stone is already in the houses',
        tooltip: '+100 talents, "Apollo in the Footings" (+8% growth, 240 months). Cyrene keeps its ruin and its unrest.',
        effects: guard('fire:1', (ctx, h) => {
          h.adjust(ctx, 'LUK', { treasury: 100 });
          mod(ctx, 'LUK', 'apollo_in_the_footings', 'Apollo in the Footings', { growthMult: 1.08 }, 240);
          h.chronicle(ctx, 'era', 'The priestess is told that the temple is in use. She asks which part, and is shown a stable.');
        }),
      },
    ],
  },
  {
    id: 'ev115_the_city_that_kept_its_gods',
    title: 'The City That Kept Its Gods',
    desc: 'The Greeks of Cyrene have a problem, and have brought it to us. The Emperor\'s birthday is '
      + 'coming, and there is a sacrifice, and it is customary for the government of the city to '
      + 'attend. The government of the city is us.\n\n'
      + 'They are not trying to be clever. They have talked it through for a week and would really '
      + 'like to know. Seven years ago somebody decided not to burn their temples, and they have '
      + 'been trying ever since to work out what kind of people they are dealing with.',
    forTag: 'LUK',
    date: { y: 122, m: 5 },
    when: (ctx) => flag(ctx, 'templesSpared') && alive(ctx, 'LUK'),
    aiOption: 0,
    historical: 'There is no such city in the record. Greek cities with Jewish magistrates did exist: an Eleazar '
      + 'appears among the officials of Cyrene in 60/61, on a list headed by the priest of Apollo.',
    options: [
      {
        label: 'Send a man who will stand outside, politely',
        tooltip: '"The Man Outside": −0.6 unrest and +6% trade, permanent. +20 influence points, House of Onias −10.',
        effects: guard('gods:0', (ctx, h) => {
          h.adjust(ctx, 'LUK', { infl: 20 });
          mod(ctx, 'LUK', 'the_man_outside', 'The Man Outside', { unrestAll: -0.6, tradeMult: 1.06 });
          h.factionShift(ctx, 'LUK', 'oniads', -10);
          h.chronicle(ctx, 'era', 'A Jewish magistrate stands outside the temple of Zeus in Cyrene for the length of a sacrifice, in the rain, holding his hat.');
        }),
      },
      {
        label: 'Give the Greeks a council of their own',
        tooltip: '−60 governance points: "Two Councils" (−10% cost of governing and +8% income, permanent). Settled Houses +15.',
        effects: guard('gods:1', (ctx, h) => {
          h.adjust(ctx, 'LUK', { gov: -60 });
          mod(ctx, 'LUK', 'two_councils', 'Two Councils', { adminMult: 0.9, incomeMult: 1.08 });
          h.factionShift(ctx, 'LUK', 'settled', 15);
          h.chronicle(ctx, 'era', 'The Greeks of Cyrene are given their own archons, exactly as the Ptolemies once gave ours.');
        }),
      },
    ],
  },

  // ── 18 · terminals: where it stopped ───────────────────────────────────────
  {
    id: 'ev115_the_river_rises_for_us',
    title: 'The River Rises for Us',
    desc: 'The flood is measured on a stair cut into the rock at Memphis. Fourteen cubits is hunger, '
      + 'sixteen is joy, and eighteen is a disaster. A priest reads the number out, as somebody has '
      + 'every summer for three thousand years, and looks round to see who to say it to, and it is '
      + 'us.\n\n'
      + 'There is a sentence in Deuteronomy that nobody in the government quotes: "You '
      + 'shall not return that way again." The schoolmasters have stopped setting it. The children '
      + 'have noticed the gap, and ask what goes there.',
    forTag: 'LUK',
    date: { y: 123, m: 8 },
    when: (ctx) => flag(ctx, 'riverKept') && alive(ctx, 'LUK'),
    aiOption: 0,
    historical: 'The Mekhilta (Beshallach) counts three times Israel went back to Egypt against that verse, and '
      + 'three times fell there; "the third was in the days of Trajan". The nilometer scale is Pliny\'s (NH V.58).',
    options: [
      {
        label: 'Put the verse back, and teach the argument',
        tooltip: '+40 influence points, "The Gap Filled" (+0.2 legitimacy a month and −0.4 unrest, permanent). Marchers +15.',
        effects: guard('river:0', (ctx, h) => {
          h.adjust(ctx, 'LUK', { infl: 40 });
          mod(ctx, 'LUK', 'the_gap_filled', 'The Gap Filled', { legitimacyAdd: 0.2, unrestAll: -0.4 });
          h.factionShift(ctx, 'LUK', 'marchers', 15);
          h.chronicle(ctx, 'era', 'The schools on the river teach the verse that forbids living on it, and allow an hour for questions.');
        }),
      },
      {
        label: 'Sixteen cubits. Write that down instead',
        tooltip: '+180 talents, "Sixteen Cubits" (+10% income, 240 months). House of Onias +20, Marchers −15.',
        effects: guard('river:1', (ctx, h) => {
          h.adjust(ctx, 'LUK', { treasury: 180 });
          mod(ctx, 'LUK', 'sixteen_cubits', 'Sixteen Cubits', { incomeMult: 1.1 }, 240);
          h.factionShift(ctx, 'LUK', 'oniads', 20);
          h.factionShift(ctx, 'LUK', 'marchers', -15);
          h.chronicle(ctx, 'era', 'The river stands at sixteen cubits, and the government declares a holiday that is nowhere in the Law.');
        }),
      },
    ],
  },
  {
    id: 'ev115_the_green_mountain',
    title: 'The Green Mountain',
    desc: 'It rains here. Nobody in Egypt or Judaea believes it. There are cypresses, and mist in the '
      + 'mornings, and honey, and below the mist the sea; and across the only road there is a '
      + 'desert with its wells stopped up.\n\n'
      + 'No legion has come since the peace, if it was a peace. The young men are bored. A few of '
      + 'the old Marchers go up on the last ridge on the evening before the ninth of Av and look '
      + 'east, and come down again, and have supper.',
    forTag: 'LUK',
    date: { y: 123, m: 8 },
    when: (ctx) => flag(ctx, 'greenMountainKept') && alive(ctx, 'LUK'),
    aiOption: 0,
    historical: 'In fact the uplands were so empty after 117 that Hadrian sent colonists, among them three thousand '
      + 'veterans according to one inscription, and founded a new town named Hadrianopolis on the coast.',
    options: [
      {
        label: 'Open the wells again',
        tooltip: '−60 talents: "The Road Reopened" (+12% trade and +6% income, permanent). The Marchers +20.',
        effects: guard('mountain:0', (ctx, h) => {
          h.adjust(ctx, 'LUK', { treasury: -60 });
          mod(ctx, 'LUK', 'the_road_reopened', 'The Road Reopened', { tradeMult: 1.12, incomeMult: 1.06 });
          h.factionShift(ctx, 'LUK', 'marchers', 20);
          h.chronicle(ctx, 'era', 'The wells on the desert road are dug out again. The first people through from Egypt are two peddlers and a tax lawyer.');
        }),
      },
      {
        label: 'Leave them, and plant vines',
        tooltip: '"Vines on the Terrace": +10% growth and −0.5 unrest, permanent. Settled Houses +20, Marchers −15.',
        effects: guard('mountain:1', (ctx, h) => {
          mod(ctx, 'LUK', 'vines_on_the_terrace', 'Vines on the Terrace', { growthMult: 1.1, unrestAll: -0.5 });
          h.factionShift(ctx, 'LUK', 'settled', 20);
          h.factionShift(ctx, 'LUK', 'marchers', -15);
          h.chronicle(ctx, 'era', 'Vines are planted in the green hills. A vine takes four years before the Law lets you drink from it, and nobody remarks on that.');
        }),
      },
    ],
  },

  // ── 19 · terminals: the king and the council ───────────────────────────────
  {
    id: 'ev115_what_the_crown_was_for',
    title: 'What the Crown Was For',
    desc: 'King Lukuas has been ill, and has got better, and in between the whole country discovered '
      + 'that it did not know what would have happened next. For nine days four men each believed '
      + 'they were the regent.\n\n'
      + 'He has called them in. He is thinner. He says that when they crowned him it was to get '
      + 'twelve thousand people to turn left at the same time. It worked, and they are all facing the '
      + 'right way, and he would like to know what they want it for now.',
    forTag: 'LUK',
    date: { y: 125, m: 4 },
    when: (ctx) => flag(ctx, 'lukuasCrowned') && alive(ctx, 'LUK'),
    aiOption: 0,
    historical: 'Nothing is known of the end of Lukuas. Later chronicles say he was killed in Judaea by Quietus, '
      + 'which is probably an inference by somebody who wanted to know too.',
    options: [
      {
        label: 'For whoever comes after you. Write it down',
        tooltip: 'Andreas is named heir under a written law. +20 legitimacy, "The Written Succession" (+0.25 legitimacy a month, permanent).',
        effects: guard('crown:0', (ctx, h) => {
          const t = ctx.game.tags[who(ctx, 'LUK')];
          if (t && !t.heir) h.setHeir(ctx, 'LUK', { name: 'Andreas', gov: 3, infl: 2, mar: 3, age: 43 });
          h.adjust(ctx, 'LUK', { legitimacy: 20 });
          mod(ctx, 'LUK', 'the_written_succession', 'The Written Succession', { legitimacyAdd: 0.25 });
          h.chronicle(ctx, 'era', 'The succession is written down and witnessed. The king reads it through, and asks for one spelling to be changed.');
        }),
      },
      {
        label: 'For nothing. Let the council have it back',
        tooltip: 'Government becomes Priesthood and Assembly. +80 governance points, "A King Who Stopped" (−0.8 unrest, permanent). Settled Houses +25, Marchers −15.',
        effects: guard('crown:1', (ctx, h) => {
          h.setGovernment(ctx, 'LUK', 'gerousia');
          h.adjust(ctx, 'LUK', { gov: 80 });
          mod(ctx, 'LUK', 'a_king_who_stopped', 'A King Who Stopped', { unrestAll: -0.8 });
          h.factionShift(ctx, 'LUK', 'settled', 25);
          h.factionShift(ctx, 'LUK', 'marchers', -15);
          h.chronicle(ctx, 'era', 'King Lukuas stops being king on a Tuesday. It is the most admired thing he ever did, and nobody can think of a word for it.');
        }),
      },
    ],
  },
  {
    id: 'ev115_the_council_sits',
    title: 'The Council Sits',
    desc: 'Andreas has kept the rolls for ten years. There are eleven boxes of them. They show who '
      + 'marched, who was paid, who died and what was owed to the family; and when the council '
      + 'argues, which is every session, the argument ends with somebody going to get a box.\n\n'
      + 'He has asked to be excused. He is tired, and would like to see whether the boxes work '
      + 'without him. Three archons have each privately offered to become indispensable.',
    forTag: 'LUK',
    date: { y: 125, m: 4 },
    when: (ctx) => flag(ctx, 'hostCouncilKept') && alive(ctx, 'LUK'),
    aiOption: 1,
    historical: 'The Jews of Berenice voted their honors by white stones and black (CJZC 70), and one decree notes '
      + 'that all the stones were white. A state governed that way is a guess, built on a real ballot box.',
    options: [
      {
        label: 'White stones and black, every year',
        tooltip: 'Government becomes Republic. +60 governance points, "White Stones and Black" (−10% cost of governing and −0.4 unrest, permanent).',
        effects: guard('council:0', (ctx, h) => {
          h.setGovernment(ctx, 'LUK', 'republic');
          h.adjust(ctx, 'LUK', { gov: 60 });
          mod(ctx, 'LUK', 'white_stones_and_black', 'White Stones and Black', { adminMult: 0.9, unrestAll: -0.4 });
          h.chronicle(ctx, 'era', 'The offices of the state are to be voted for every year in stones. The first count is four short, and everybody blames the bag.');
        }),
      },
      {
        label: 'The rolls go to the priests, who live longer',
        tooltip: '"The Priests Keep the Rolls": +0.25 legitimacy a month and −5% cost of governing, permanent. House of Onias +25, Settled Houses −15.',
        effects: guard('council:1', (ctx, h) => {
          mod(ctx, 'LUK', 'the_priests_keep_the_rolls', 'The Priests Keep the Rolls', { legitimacyAdd: 0.25, adminMult: 0.95 });
          h.factionShift(ctx, 'LUK', 'oniads', 25);
          h.factionShift(ctx, 'LUK', 'settled', -15);
          h.chronicle(ctx, 'era', 'Eleven boxes are carried across the courtyard to the priests, and Andreas goes home and sleeps for two days.');
        }),
      },
    ],
  },

  // ── 20 · terminals: the terms ──────────────────────────────────────────────
  {
    id: 'ev115_the_annual_gift_falls_due',
    title: 'The Annual Gift Falls Due',
    desc: 'Every March a man comes for the money. For eight years it has been the same man; he has a '
      + 'bad knee, and is given a chair. This year he has brought a second letter. The Emperor is '
      + 'building a very large temple at Athens, and a wall in Britain, and a villa, and wonders '
      + 'whether the gift might be a little more annual.\n\n'
      + 'The treaty says nothing about it. It also says nothing about what happens if we say no, '
      + 'and the man with the knee has been told to notice our faces.',
    forTag: 'LUK',
    date: { y: 126, m: 3 },
    when: (ctx) => flag(ctx, 'hadrianTermsSigned') && alive(ctx, 'LUK') && alive(ctx, 'ROM'),
    aiOption: 0,
    historical: 'A hypothetical. Hadrian did spend on the scale described: the Olympieion, the Wall and Tibur are all his.',
    options: [
      {
        label: 'Pay it, and get the frontier in writing',
        tooltip: '−150 talents. "The Frontier in Writing": −0.5 unrest and +8% trade, permanent. Rome\'s opinion +40.',
        effects: guard('gift:0', (ctx, h) => {
          h.adjust(ctx, 'LUK', { treasury: -150 });
          mod(ctx, 'LUK', 'the_frontier_in_writing', 'The Frontier in Writing', { unrestAll: -0.5, tradeMult: 1.08 });
          const rom = ctx.game.tags[who(ctx, 'ROM')];
          const me = who(ctx, 'LUK');
          if (rom && rom.opinion) rom.opinion[me] = Math.min(200, (Number(rom.opinion[me]) || 0) + 40);
          h.chronicle(ctx, 'diplomacy', 'We pay for a pediment in Athens, and receive in exchange a line on a map with the Emperor\'s name at the bottom of it.');
        }),
      },
      {
        label: 'Give him a cushion, and the usual amount',
        tooltip: '+10 legitimacy, +20 influence points, and "The Usual Amount" (+5% income, 120 months). Rome\'s opinion −25.',
        effects: guard('gift:1', (ctx, h) => {
          h.adjust(ctx, 'LUK', { legitimacy: 10, infl: 20 });
          mod(ctx, 'LUK', 'the_usual_amount', 'The Usual Amount', { incomeMult: 1.05 }, 120);
          const rom = ctx.game.tags[who(ctx, 'ROM')];
          const me = who(ctx, 'LUK');
          if (rom && rom.opinion) rom.opinion[me] = Math.max(-200, (Number(rom.opinion[me]) || 0) - 25);
          h.chronicle(ctx, 'diplomacy', 'The Emperor\'s collector goes home with the usual amount, an excellent cushion, and nothing to report about our faces.');
        }),
      },
    ],
  },
  {
    id: 'ev115_the_war_that_did_not_end',
    title: 'The War That Did Not End',
    desc: 'There are men in the line who were born after it began. They have never seen a caravan that '
      + 'was not guarded, or a door without a bar. They are extremely good soldiers. The old '
      + 'captains find them hard to talk to.\n\n'
      + 'Nobody on either side remembers the accountant. The Romans on the other bank have been '
      + 'there four years themselves, and have planted onions. Last week one of ours and one of '
      + 'theirs were found to have been trading onions for salt since the spring.',
    forTag: 'LUK',
    date: { y: 126, m: 3 },
    when: (ctx) => flag(ctx, 'hadrianTermsRefused') && alive(ctx, 'LUK') && alive(ctx, 'ROM'),
    aiOption: 1,
    historical: 'A hypothetical. The Kitos War was over, in fact, by the autumn of 117.',
    options: [
      {
        label: 'Hang nobody. Trade the onions openly',
        tooltip: 'If the war still burns, it ends on the ground as it stands. +1 stability, "Onions for Salt" (+10% trade, permanent). Marchers −25.',
        effects: guard('onions:0', (ctx, h) => {
          settleWithRome(ctx, 'LUK', () => true);
          h.adjust(ctx, 'LUK', { stability: 1 });
          mod(ctx, 'LUK', 'onions_for_salt', 'Onions for Salt', { tradeMult: 1.1 });
          h.factionShift(ctx, 'LUK', 'marchers', -25);
          h.chronicle(ctx, 'peace', 'The war of 115 is ended, eleven years late, by a market.');
        }),
      },
      {
        label: 'An army this good is a country\'s fortune',
        tooltip: '"Born in the Line": +8% discipline and +5% morale, permanent; +0.6 unrest everywhere for 120 months ("Barred Doors"). Marchers +20.',
        effects: guard('onions:1', (ctx, h) => {
          mod(ctx, 'LUK', 'born_in_the_line', 'Born in the Line', { disciplineMult: 1.08, moraleMult: 1.05 });
          mod(ctx, 'LUK', 'barred_doors', 'Barred Doors', { unrestAll: 0.6 }, 120);
          h.factionShift(ctx, 'LUK', 'marchers', 20);
          h.chronicle(ctx, 'war', 'The second generation of the Host takes over the line. They have asked what it was their fathers used to do.');
        }),
      },
    ],
  },

  // ── 21 · terminals: the permit ─────────────────────────────────────────────
  {
    id: 'ev115_smoke_on_the_mount',
    title: 'Smoke on the Mount',
    desc: 'The House has reached the height of the second course. It is not Herod\'s. It is about the '
      + 'size of a large barn, and is roofed with the wrong wood; and every morning at first light a '
      + 'column of smoke goes straight up from it, and shepherds on the far side of the Dead Sea '
      + 'stop and look.\n\n'
      + 'The priests who do it learned it out of an old man, who learned it as a boy, by watching. '
      + 'There are things he was not sure of. They wrote those down too.',
    forTag: 'player',
    date: { y: 130, m: 4 },
    major: true,
    when: (ctx) => flag(ctx, 'houseRaised'),
    aiOption: 0,
    historical: 'In the history that happened Hadrian came to Jerusalem in this year and ordered a Roman colony built there.',
    options: [
      {
        label: 'Read out the things he was not sure of',
        tooltip: '+20 legitimacy, "Eleven Doubts" (+0.2 legitimacy a month and −0.4 unrest, permanent).',
        effects: guard('smoke:0', (ctx, h) => {
          h.adjust(ctx, P(ctx), { legitimacy: 20 });
          mod(ctx, P(ctx), 'eleven_doubts', 'Eleven Doubts', { legitimacyAdd: 0.2, unrestAll: -0.4 });
          h.chronicle(ctx, 'era', 'The eleven doubts of the last living witness are read out at the feast, and are found to be the part that everyone believes.');
        }),
      },
      {
        label: 'Build it higher',
        tooltip: '−250 talents. "The Third Course": +15% pilgrim income and +5% income, permanent.',
        effects: guard('smoke:1', (ctx, h) => {
          h.adjust(ctx, P(ctx), { treasury: -250 });
          mod(ctx, P(ctx), 'the_third_course', 'The Third Course', { pilgrimMult: 1.15, incomeMult: 1.05 });
          h.chronicle(ctx, 'era', 'A third course is laid on the House. The masons are from Cyrene, and have worked on temples before, though generally in the other direction.');
        }),
      },
    ],
  },
  {
    id: 'ev115_the_lion_and_the_bird',
    title: 'The Lion and the Bird',
    desc: 'Rabbi Joshua ben Hananiah is very old, and makes needles. When the crowd in the valley of '
      + 'Rimmon heard about the five cubits, and began to pick up stones, it was Joshua they sent '
      + 'out to talk to them. He told them a story about a lion with a bone in its throat.\n\n'
      + 'The lion offered a reward. A bird with a long neck put its head in and took out the bone, '
      + 'and asked for the reward. "Go," said the lion, "and tell people that you put your head in '
      + 'a lion\'s mouth and took it out again." We dealt with this kingdom, said Joshua, and came '
      + 'out in peace. It is eleven years later, and people are still arguing about whether it was '
      + 'a good story.',
    forTag: 'player',
    date: { y: 130, m: 4 },
    major: true,
    when: (ctx) => flag(ctx, 'houseStonesKept'),
    aiOption: 0,
    historical: 'Genesis Rabbah 64:10, which ends there. The Bar Kokhba revolt followed in 132, after Joshua\'s death.',
    options: [
      {
        label: 'It was a good story',
        tooltip: '+40 influence points, "The Long-Necked Bird" (−0.6 unrest, permanent).',
        effects: guard('lion:0', (ctx, h) => {
          h.adjust(ctx, P(ctx), { infl: 40 });
          mod(ctx, P(ctx), 'the_long_necked_bird', 'The Long-Necked Bird', { unrestAll: -0.6 });
          h.chronicle(ctx, 'era', 'Joshua ben Hananiah dies in the year of the Emperor\'s visit. There is nobody left whom a crowd will put down stones for.');
        }),
      },
      {
        label: 'It is a story about a bird',
        tooltip: '+60 martial points, "The Stones Picked Up" (+6% morale and +6% manpower, permanent), +0.3 unrest.',
        effects: guard('lion:1', (ctx, h) => {
          h.adjust(ctx, P(ctx), { mar: 60 });
          mod(ctx, P(ctx), 'the_stones_picked_up', 'The Stones Picked Up', { moraleMult: 1.06, manpowerMult: 1.06, unrestAll: 0.3 });
          h.chronicle(ctx, 'era', 'The young men say that a lion ought not to be left with a throat. The old men say that this is how it starts.');
        }),
      },
    ],
  },
];

// Turbo's army, by whichever door Rome still holds. If every port in Egypt is
// ours he comes ashore at Paraetonium or marches from Syria, which is what a
// man who had once commanded a fleet would do about it.
function landTurbo(ctx) {
  const h = ctx.helpers;
  const at = firstHeld(ctx, 'ROM', ['Alexandria', 'Pelusium', 'Paraetonium', 'Rhinocolura', 'Gaza',
    'Caesarea Maritima', 'Antioch']);
  if (!at) return;
  h.spawnArmy(ctx, 'ROM', at, {
    inf: 12, cav: 4, name: 'The Army of Marcius Turbo',
    general: { name: 'Marcius Turbo', fire: 3, shock: 3, maneuver: 4 },
  });
  h.removeModifier(ctx, 'ROM', 'the_legions_are_on_the_tigris');
  h.setFlag(ctx, 'turboLanded', true);
  h.chronicle(ctx, 'war', 'Marcius Turbo lands at ' + at + ' with foot, horse and a fleet, and begins at the nearest well.');
}

// One letter covers both risings. Rome keeps Alexandria unless it was sold.
function signHadriansTerms(ctx, withAlexandria) {
  const h = ctx.helpers;
  const keep = (p) => withAlexandria || (p.canon || p.name) !== 'Alexandria';
  settleWithRome(ctx, 'LUK', keep);
  // A city already ours by deed and not by occupation goes back by the letter.
  const alex = ctx.prov('Alexandria');
  if (!withAlexandria && alex && alex.owner === who(ctx, 'LUK')) h.changeOwner(ctx, 'Alexandria', 'ROM');
  if (alive(ctx, 'JUD')) settleWithRome(ctx, 'JUD', () => true);
  h.setFlag(ctx, 'hadrianTermsSigned', true);
}
