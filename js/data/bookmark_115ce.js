// Judaea Universalis — bookmark: The Kitos War, October 115 CE (SPEC §320).
// Content package. Zero imports; all effects run through ctx.helpers at runtime.
//
// Historical spine: Cassius Dio LXVIII.17–33, Eusebius (HE IV.2 and the
// Chronicle), Appian (BC II.90, a fragment of his own escape through the Delta),
// Artemidorus Daldianus IV.24, the papyri collected as CPJ II 435–450, the
// milestones and baths of Cyrene that Hadrian rebuilt "destroyed in the Jewish
// tumult", and the rabbinic notices of the "polemos of Qitos" (m. Sotah 9:14,
// Seder Olam Rabbah 30) and of Trajan's Day (Megillat Ta'anit, 12 Adar).
//
// WHAT IS KNOWN. In the eighteenth or nineteenth year of Trajan, with most of
// the eastern army beyond the Euphrates, the Jews of Cyrenaica, Egypt and
// Cyprus rose. Cyrene's temples were thrown down, its roads broken, and a host
// went east into Egypt. Marcius Turbo took years over putting it out. In
// Mesopotamia Jews were among the peoples who rose behind Trajan's back, and
// Lusius Quietus — "Qitos" — was sent against them. Afterwards the communities
// of Cyrenaica and Cyprus are gone, and Egypt's nearly so.
//
// WHAT IS NOT. The year it began is argued (115 or 116). The leader is Lukuas
// in Eusebius and Andreas in Dio, and only Eusebius says "king"; the game seats
// both men, which is a choice and not a finding. That the host meant to reach
// Judaea is an inference from its direction. Dio's figures — 220,000 dead in
// Cyrenaica, 240,000 in Cyprus — come from a hostile source and are repeated
// nowhere in this chapter as fact. And no source records what the rebels called
// themselves: Kirene is the Jewish name of their city, used here as the name of
// their state because it names a place and not a man.
//
// THE DESIGN. The Host is an army before it is a country. A court with soldiers
// in the field is alive whether or not it owns a province, so this chair may
// abandon Cyrene and walk east, and the chapter's first real question is where
// it stops. No card names the country: Goshen and Judaea are proclaimed from the
// Decisions panel, like every other crown (SPEC §22), by a state that holds them.

const _warned = new Set();
function warnOnce(key, e) {
  if (_warned.has(key)) return;
  _warned.add(key);
  console.warn('[bookmark_115ce] ' + key, e || '');
}

// The letters this court answers to NOW (SPEC §135).
function who(ctx, tag) {
  return (ctx && ctx.helpers && ctx.helpers.livingTag) ? ctx.helpers.livingTag(ctx, tag) : tag;
}

function warTag(game, t) {
  if (!game || !t) return t;
  if (game.tags && game.tags[t]) return t;
  const to = game.tagAliases && game.tagAliases[t];
  return (to && game.tags && game.tags[to]) ? to : t;
}

function findWar(game, a, b) {
  const x = warTag(game, a);
  const y = warTag(game, b);
  for (const w of (game && game.wars) || []) {
    if (!w) continue;
    const all = (w.attackers || []).concat(w.defenders || []);
    if (all.indexOf(x) !== -1 && all.indexOf(y) !== -1) return w;
  }
  return null;
}

function totalMen(ctx, tag) {
  try {
    return ctx.helpers.armiesOf(ctx, tag).reduce((s, a) => s + ((a && a.men) || 0), 0);
  } catch (e) { warnOnce('totalMen', e); return 0; }
}

function totalShips(ctx, tag) {
  const held = who(ctx, tag);
  return Object.values((ctx.game && ctx.game.fleets) || {})
    .reduce((s, f) => s + (f && f.tag === held ? (f.ships || 0) : 0), 0);
}

// Era-idea tiers a court has taken up (SPEC §179), read off the tag.
function eraTiers(t) {
  const o = (t && t.eraIdeas) || {};
  let n = 0;
  for (const k of Object.keys(o)) n += Math.max(0, o[k] | 0);
  return n;
}

function setOpinion(game, a, b, val) {
  try {
    const ta = game.tags && game.tags[a];
    if (!ta) return;
    if (!ta.opinion || typeof ta.opinion !== 'object') ta.opinion = {};
    ta.opinion[b] = Math.max(-200, Math.min(200, val));
  } catch (e) { warnOnce('setOpinion', e); }
}

function dateGE(date, y, m) {
  return date.y > y || (date.y === y && date.m >= m);
}

// The roads not taken (SPEC §183): hypothetical missions read the same flags
// the fork cards themselves set (SPEC §119) — one source of truth.
function anyFlag(ctx, ...keys) {
  const f = (ctx.game && ctx.game.flags) || {};
  for (const k of keys) if (f[k]) return true;
  return false;
}

function tagOf(ctx, tag) { return (ctx.game.tags || {})[who(ctx, tag)] || {}; }

function development(ctx, tag) {
  const g = ctx.game;
  const held = who(ctx, tag);
  let dev = 0;
  for (let i = 1; i < g.provinces.length; i++) {
    const p = g.provinces[i];
    if (!p || p.impassable || p.owner !== held || !p.dev) continue;
    dev += (p.dev.tax | 0) + (p.dev.prod | 0) + (p.dev.mp | 0);
  }
  return dev;
}

const DELTA = ['Alexandria', 'Athribis', 'Leontopolis', 'Pelusium', 'Memphis'];

export const BOOKMARK_115 = {
  id: '115ce',
  name: 'The Kitos War',
  startDate: { y: 115, m: 10, d: 1 },
  // SPEC §121, §322: from the rising to the plague of 166 — fifty years, and the
  // same war on the Tigris at both ends of them.
  generationHorizon: 166,
  // Trajan's army, one reign before Hadrian's: the same rungs as 132 (SPEC §99).
  techBase: 5,
  techCeiling: 9,
  techTweaks: { ROM: { mar: 2, gov: 1 }, PAR: { mar: 1 } },
  // The rungs' own names (SPEC §179): what a community of craftsmen, farmers
  // and river-guards has to learn in order to be a state.
  techNames: {
    gov: {
      4: 'The Archons\' Rolls', 5: 'The Common Chest', 6: 'The Host\'s Quartermasters',
      7: 'The Granary Registers', 8: 'The Mint of the Host', 9: 'The Settled Districts',
    },
    infl: {
      4: 'The Prayer-House Letters', 5: 'The Harbor Couriers', 6: 'The Four Shores',
      7: 'The Envoys to Ctesiphon', 8: 'The Scattered Gathered', 9: 'The Voice of the Dispersion',
    },
    mar: {
      4: 'The Farm Tools Sharpened', 5: 'The Colony\'s Companies', 6: 'The March Column',
      7: 'The River Guards', 8: 'The Captured Engines', 9: 'The Host in Legions',
    },
  },

  blurb: 'Trajan is on the Tigris with most of the army of the East, and every garrison from '
    + 'Cyrene to Cyprus has been stripped to feed the column. In the green hills above the '
    + 'Libyan shore the Jews of Cyrene, whose fathers came with the first Ptolemy, have taken '
    + 'the city. One historian will call their leader Lukuas and another Andreas; one will '
    + 'call him a king. Nine hundred miles of desert road and river lie between them and '
    + 'Jerusalem, and the Emperor will not be on the Tigris for ever.',

  // The map wears its era's shape (SPEC §47): the fortress towns the Great
  // Revolt consumed were never rebuilt.
  mergeProvinces: {
    'Jotapata': 'Sepphoris', 'Gamala': 'Batanea',
    'Machaerus': 'Medaba', 'Masada': 'Engaddi',
  },
  provinceNames: {
    'Shobak': 'Gebalene',
    'Wadi Rum': 'Iram',
    'Azraq': 'Basie',
    'Suwayda': 'Dionysias',
    'Douma': 'Ghouta',
    'Salamiyah': 'Salaminias',
    'Akkar': 'Arca',
    'Batroun': 'Botrys',
    'Kirkuk': 'Arrapha',
  },
  // The victors' pens (SPEC §66). Cyrene's Hebrew name is already in the shared
  // table; this one adds the Egypt of the Prophets and of the Targum, where
  // No-Amon is Alexandria (Targum Jonathan to Nahum 3:8), and the name the
  // Mishnah gives the temple town of Onias (m. Menahot 13:10).
  integratedNames: {
    LUK: {
      'Alexandria': 'No-Amon', 'Memphis': 'Nof', 'Leontopolis': 'Beit Honyo',
      'Pelusium': 'Sin', 'Rhinocolura': 'Nahal Mitzrayim',
      'Ptolemais': 'Akko', 'Scythopolis': 'Beit She\'an', 'Sepphoris': 'Tzippori',
      'Azotus': 'Ashdod', 'Ascalon': 'Ashkelon', 'Joppa': 'Yafo',
      'Lydda': 'Lod', 'Dora': 'Dor',
    },
    GSH: 'LUK',
    JUD: 'LUK', // a Kirene that proclaims Judaea keeps the Egypt it renamed
    MLI: 'LUK',
  },

  // Judaea is absent on purpose (the RSH pattern of 614): the province did not
  // rise in 115, and whether it does is a card. Armenia is absent because
  // Trajan annexed it in 114; Hadrian gives it back.
  activeTags: ['ROM', 'LUK', 'PAR', 'OSR', 'ADI', 'CHX',
    'GRM', 'CAL', 'HIB',
    'SUE', 'CHE', 'CHA', 'FRS', 'CIM', 'SCN', 'GOT', 'AES',
    'BOS', 'SCY', 'SRM', 'VEN',
    'KSH', 'AXM', 'HMY', 'HDR', 'OMA', 'SAK', 'CHO'],
  rivalries: [['ROM', 'PAR']],
  affinities: [
    ['LUK', 'ADI'],
    ['LUK', 'PAR', { axis: 'alignment', sign: -1 }],
  ],
  // The community at Cyrene governed itself through archons and an assembly
  // (the Berenice inscriptions, CJZC 70–72). A crown is a card.
  govTypes: { LUK: 'gerousia' },

  wonderTweaks: { Jerusalem: null },

  owners: {
    // -- The rising: the Pentapolis and the desert road to the east ------------
    'Cyrene': 'LUK',
    'Marmarica': 'LUK',
    // -- Judaea, a Roman province with a legion on the Mount -------------------
    'Jerusalem': 'ROM', 'Jericho': 'ROM', 'Emmaus': 'ROM', 'Lydda': 'ROM',
    'Joppa': 'ROM', 'Masada': 'ROM', 'Engaddi': 'ROM', 'Gadora': 'ROM',
    'Machaerus': 'ROM', 'Hebron': 'ROM', 'Adora': 'ROM',
    'Sepphoris': 'ROM', 'Jotapata': 'ROM', 'Tiberias': 'ROM',
    'Tarichaea': 'ROM', 'Gischala': 'ROM',
    // -- The former kingdom of Agrippa II (absorbed by about 93) ---------------
    'Caesarea Philippi': 'ROM', 'Batanea': 'ROM', 'Gamala': 'ROM',
    // -- Provincia Arabia (Nabataea annexed 106) -------------------------------
    'Petra': 'ROM', 'Bostra': 'ROM', 'Oboda': 'ROM', 'Aila': 'ROM',
    'Hegra': 'ROM', 'Dumatha': 'ROM', 'Medaba': 'ROM', 'Tayma': 'ROM',
    // The oases past Hegra answered to Petra while there was a Petra; nobody
    // has told them what happened, and no legate has gone to look.
    'Yathrib': 'WASTE', 'Khaybar': 'WASTE',
    // -- Trajan's new provinces: Armenia (114) and the Khabur (115) ------------
    'Tigranocerta': 'ROM', 'Sophene': 'ROM', 'Amida': 'ROM',
    'Nisibis': 'ROM', 'Singara': 'ROM',
    // Edessa is Abgar VII's, and Abgar is Trajan's for the moment.
  },

  // Who lives in the cities this war went through (SPEC §56). Strabo (in
  // Josephus, Ant. XIV.115) makes the Jews one of the four orders of Cyrene;
  // Philo gives them two of Alexandria's five quarters and a majority in
  // neither. The shares are a judgement and not a census.
  pops: {
    'Cyrene': [
      { r: 'hellenism', c: 'greek', share: 0.62 },
      { r: 'judaism', c: 'judean', share: 0.34 },
      { r: 'roman_cult', c: 'roman', share: 0.04 },
    ],
    'Marmarica': [
      { r: 'hellenism', c: 'egyptian', share: 0.78 },
      { r: 'judaism', c: 'judean', share: 0.22 },
    ],
    'Alexandria': [
      { r: 'hellenism', c: 'greek', share: 0.50 },
      { r: 'egyptian', c: 'egyptian', share: 0.30 },
      { r: 'judaism', c: 'judean', share: 0.15 }, // fewer than before 66, more than after 117
      { r: 'roman_cult', c: 'roman', share: 0.05 },
    ],
    'Leontopolis': [
      { r: 'judaism', c: 'judean', share: 0.60 },
      { r: 'egyptian', c: 'egyptian', share: 0.40 },
    ],
    'Athribis': [
      { r: 'egyptian', c: 'egyptian', share: 0.82 },
      { r: 'judaism', c: 'judean', share: 0.18 },
    ],
    'Arsinoe': [
      { r: 'egyptian', c: 'egyptian', share: 0.84 },
      { r: 'judaism', c: 'judean', share: 0.10 },
      { r: 'hellenism', c: 'greek', share: 0.06 },
    ],
    'Oxyrhynchus': [
      { r: 'egyptian', c: 'egyptian', share: 0.84 },
      { r: 'judaism', c: 'judean', share: 0.08 },
      { r: 'hellenism', c: 'greek', share: 0.08 },
    ],
    'Salamis': [
      { r: 'hellenism', c: 'greek', share: 0.72 },
      { r: 'judaism', c: 'judean', share: 0.28 },
    ],
    'Paphos': [
      { r: 'hellenism', c: 'greek', share: 0.88 },
      { r: 'judaism', c: 'judean', share: 0.12 },
    ],
    'Antioch': [
      { r: 'hellenism', c: 'greek', share: 0.64 },
      { r: 'judaism', c: 'judean', share: 0.24 },
      { r: 'roman_cult', c: 'roman', share: 0.12 },
    ],
    'Caesarea Maritima': [
      { r: 'hellenism', c: 'greek', share: 0.60 },
      { r: 'judaism', c: 'judean', share: 0.28 },
      { r: 'roman_cult', c: 'roman', share: 0.12 },
    ],
  },

  objectives: {
    LUK: [
      'Win: reach Jerusalem, and still hold it in 119 — the road the Host set out on, finished.',
      'Win: keep a kingdom on the Nile — Alexandria, Memphis and Leontopolis yours in 120.',
      'Win: outlast the reign that wanted you dead — at peace with Rome in 124, owing nobody, with three provinces.',
      'Win, narrowly: if the war is lost, bring the people out alive to Babylonia.',
      'Lose: no district that obeys you and no army — the name of Kirene becomes a rubble inscription.',
    ],
    ADI: [
      'Win: the house of the converts is seated at Arbela in 124, when Hadrian and the King of Kings make their peace.',
      'Win: the greater verdict — Nisibis recovered, and no overlord over it.',
      'Lose: the fall of the house — every province gone.',
    ],
    ROM: [
      'Win: put the rising out before Trajan\'s successor has to count it.',
      'Lose: Egypt\'s grain in other hands when the new reign begins.',
    ],
  },

  schools: { LUK: 'zion_and_the_river' },

  factions: {
    LUK: [
      {
        id: 'marchers', name: 'The Marchers',
        desc: 'The men who sold their farms to come. They were told this road ends at Jerusalem, and they count the days it is not being walked.',
        drift(ctx, t) {
          if (ctx.helpers.controls(ctx, 'LUK', 'Jerusalem')) return 0.6;
          return (t.atWarWith || []).some((e) => ctx.game.tags[e] && ctx.game.tags[e].alive) ? 0.4 : -0.5;
        },
        boon: { name: 'The Column Sings', text: '+6% morale', effects: { moraleMult: 1.06 } },
        bane: { name: 'Men Leave by Night', text: '−12% manpower', effects: { manpowerMult: 0.88 } },
        appease: { label: 'Read out the next stage of the road (40 martial points)', cost: { mar: 40 } },
        demand: {
          title: 'The Marchers Ask How Far It Is',
          text: 'Their captains come in together, which they have not done before. The men have '
            + 'been in one camp for a month and have started building ovens. An army that builds '
            + 'ovens, they say, is a village. They want a day named for breaking camp.',
          grant: { label: 'Name the day', cost: { mar: 50 } },
          refuse: { label: 'The road will be there next month', tooltip: 'Some of them will not be.' },
        },
      },
      {
        id: 'settled', name: 'The Settled Houses',
        desc: 'The archons and landowners of the Cyrene community: four centuries in the green hills, and every one of their graves is there.',
        drift(ctx, t) {
          if ((t.treasury || 0) < 0) return -0.6;
          return ctx.helpers.controls(ctx, 'LUK', 'Cyrene') ? 0.4 : -0.5;
        },
        boon: { name: 'The Common Chest Opened', text: '+10% income', effects: { incomeMult: 1.1 } },
        bane: { name: 'The Archons Withhold the Rolls', text: '−10% income, +0.5 unrest', effects: { incomeMult: 0.9, unrestAll: 0.5 } },
        appease: { label: 'Leave a garrison for the farms (70 talents)', cost: { treasury: 70 } },
        demand: {
          title: 'The Archons Ask Who Will Bring In the Barley',
          text: 'Every man between eighteen and forty is in the column. The archons of the '
            + 'community have brought the rolls to prove it, with the fields marked beside the '
            + 'names. They would like some of the names back before the harvest.',
          grant: { label: 'Send a company home', cost: { gov: 50 } },
          refuse: { label: 'The old men can reap', tooltip: 'The old men say they will. They say it slowly.' },
        },
      },
      {
        id: 'oniads', name: 'The House of Onias',
        desc: 'The priests of the temple at Leontopolis, which Vespasian closed. They have kept the vessels, the genealogies and the argument.',
        drift(ctx, t) {
          return ctx.helpers.controls(ctx, 'LUK', 'Leontopolis') ? 0.6 : ((t.stability || 0) >= 1 ? 0.1 : -0.3);
        },
        boon: { name: 'The Priests Bless the Host', text: '+0.3 legitimacy a month', effects: { legitimacyAdd: 0.3 } },
        bane: { name: 'The Vessels Stay Hidden', text: '−0.3 legitimacy a month', effects: { legitimacyAdd: -0.3 } },
        appease: { label: 'Read their genealogies aloud (40 influence points)', cost: { infl: 40 } },
        demand: {
          title: 'The Priests Bring Out Isaiah',
          text: '"In that day there shall be an altar to the Lord in the midst of the land of '
            + 'Egypt." It is the verse their founder showed to a Ptolemy, and he was given a '
            + 'ruined temple for it. They ask whether the Host has a better verse, or only a '
            + 'longer road.',
          grant: { label: 'Fund the priestly courses', cost: { treasury: 110 } },
          refuse: { label: 'There was one House', tooltip: 'They have heard this for two hundred and seventy years.' },
        },
      },
    ],
    ADI: [
      {
        id: 'proselytes', name: 'The Proselyte House',
        desc: 'The court that keeps Queen Helena\'s covenant, and has cousins buried in Jerusalem.',
        drift(ctx) {
          const luk = ctx.game.tags[who(ctx, 'LUK')];
          return luk && luk.alive ? 0.4 : -0.4;
        },
        boon: { name: 'The Covenant Kept', text: '+0.2 legitimacy a month', effects: { legitimacyAdd: 0.2 } },
        bane: { name: 'The Court Doubts the Crown', text: '−0.25 legitimacy a month, +0.5 unrest', effects: { legitimacyAdd: -0.25, unrestAll: 0.5 } },
        appease: { label: 'Alms for the western communities (60 talents)', cost: { treasury: 60 } },
        demand: {
          title: 'The House Reads the News From Libya',
          text: 'It came by way of Nehardea, four months old and probably wrong in every number. '
            + 'Our people have risen beyond Egypt. The court that took the covenant would like it '
            + 'recorded that they did not hear this and do nothing.',
          grant: { label: 'Send silver by the Nehardea road', cost: { treasury: 90 } },
          refuse: { label: 'Trajan is nearer than Libya', tooltip: 'This is true, and they will remember who said it.' },
        },
      },
      {
        id: 'caravans', name: 'The Caravan Lords',
        desc: 'The masters of the Tigris tolls, who have already moved their second-best stock into the mountains.',
        drift(ctx, t) { return (t.atWarWith || []).length ? -0.5 : 0.5; },
        boon: { name: 'The Tolls Flow', text: '+10% income', effects: { incomeMult: 1.1 } },
        bane: { name: 'The Roads Go Around', text: '−10% income', effects: { incomeMult: 0.9 } },
        appease: { label: 'Remit a season\'s tolls (50 talents)', cost: { treasury: 50 } },
        demand: {
          title: 'The Caravans Have Seen the Boats',
          text: 'Trajan is having boats built in the forests by Nisibis and carried to the river '
            + 'in pieces on wagons. The lords of the road counted the wagons. They ask what the '
            + 'house intends, because they need to know which way to move the silk.',
          grant: { label: 'Buy the stock and hide it', cost: { treasury: 80 } },
          refuse: { label: 'Count again when they reach the water', tooltip: 'They will not be here to count.' },
        },
      },
      {
        id: 'riders', name: 'The Riders of Arbela',
        desc: 'The armored horse of the Tigris bank. They lost Nisibis this summer and have not stopped discussing it.',
        drift(ctx, t) {
          if ((t.treasury || 0) < 0) return -0.7;
          return (t.atWarWith || []).some((e) => ctx.game.tags[e] && ctx.game.tags[e].alive) ? 0.5 : -0.1;
        },
        boon: { name: 'The Lances Sharp', text: '+5% discipline', effects: { disciplineMult: 1.05 } },
        bane: { name: 'The Families Keep Their Sons', text: '−12% manpower', effects: { manpowerMult: 0.88 } },
        appease: { label: 'Barding and remounts (50 talents)', cost: { treasury: 50 } },
        demand: {
          title: 'The Riders Ask to Hold the Bank',
          text: 'There is one place on the river where a column can cross under cover of its own '
            + 'archers, and every man in the hill squadrons knows where it is. So, they expect, '
            + 'does Trajan. They want fodder for a winter camp above it.',
          grant: { label: 'Fodder for the winter', cost: { treasury: 80 } },
          refuse: { label: 'Keep the horse at Arbela', tooltip: 'They will camp there anyway, with less fodder.' },
        },
      },
    ],
    ROM: [
      {
        id: 'senate', name: 'The Senate',
        desc: 'The fathers have voted Trajan more nations than they can pronounce, and are running out of arches.',
        drift(ctx, t) { return (t.stability || 0) >= 1 ? 0.4 : -0.4; },
        boon: { name: 'The Fathers Approve', text: '+0.25 legitimacy a month', effects: { legitimacyAdd: 0.25 } },
        bane: { name: 'Obstruction in the Curia', text: '−7% income', effects: { incomeMult: 0.93 } },
        appease: { label: 'Provinces and praetorships (40 governance points)', cost: { gov: 40 } },
        demand: {
          title: 'The Senate Asks About Egypt',
          text: 'The dispatches from the Tigris are read aloud. The dispatches from Alexandria '
            + 'have to be asked for. The fathers have noticed the difference, and the price of '
            + 'bread has noticed it too.',
          grant: { label: 'Read them the Egyptian letters', cost: { gov: 50 } },
          refuse: { label: 'A disturbance among provincials', tooltip: 'They will quote the phrase back.' },
        },
      },
      {
        id: 'legions', name: 'The Legions',
        desc: 'The best army Rome has ever put across the Euphrates, further from home every month.',
        drift(ctx, t) {
          if ((t.treasury || 0) < 0) return -0.7;
          return (t.atWarWith || []).some((e) => ctx.game.tags[e] && ctx.game.tags[e].alive) ? 0.4 : -0.2;
        },
        boon: { name: 'The Eagles Content', text: '+4% discipline', effects: { disciplineMult: 1.04 } },
        bane: { name: 'Mutinous Winter Quarters', text: '−6% morale', effects: { moraleMult: 0.94 } },
        appease: { label: 'The donative (100 talents)', cost: { treasury: 100 } },
        demand: {
          title: 'The Legions Ask Which War This Is',
          text: 'Half the vexillations on the Tigris were marched out of Egypt, Arabia and Judaea. '
            + 'Their wives and their savings are still there. The centurions have asked, politely, '
            + 'who is guarding them.',
          grant: { label: 'Pay the detachments double', cost: { treasury: 150 } },
          refuse: { label: 'The Emperor is guarding them', tooltip: 'The Emperor is at the wrong end of the map.' },
        },
      },
      {
        id: 'people', name: 'The People of Rome',
        desc: 'The city, which knows two things about Egypt: that it is ours, and that it is dinner.',
        drift(ctx, t) { return (t.warExhaustion || 0) <= 4 ? 0.3 : -0.5; },
        boon: { name: 'The Levies Come Willing', text: '+10% manpower', effects: { manpowerMult: 1.1 } },
        bane: { name: 'Bread Riots', text: '+1 unrest everywhere', effects: { unrestAll: 1 } },
        appease: { label: 'Games and grain (80 talents)', cost: { treasury: 80 } },
        demand: {
          title: 'The Grain Fleet Is Late',
          text: 'It is not very late. It is the kind of late that has a rumor attached. The '
            + 'aediles would like to open the reserve before the rumor finds a leader.',
          grant: { label: 'Open the reserve', cost: { treasury: 120 } },
          refuse: { label: 'The fleet will come', tooltip: 'The crowd goes down to Ostia to watch for it.' },
        },
      },
    ],
  },

  openOnSeat: true, // the camera opens on the player's capital, not Jerusalem
  playableTags: [
    {
      tag: 'LUK',
      difficulty: 'Very Hard',
      blurb: 'You hold one city, one desert road, and twelve thousand men who have never fought in '
        + 'line. Egypt lies at the end of the road with half its garrison gone. You have about a '
        + 'year before Trajan sends somebody serious. You need not keep Cyrene: this state lives as '
        + 'long as its army does. March for the Nile, for Jerusalem, or dig in. '
        + 'At peace, a Kirene that holds the eastern Delta can become Goshen, and one that holds '
        + 'Jerusalem and the hills round it can become Judaea.',
    },
    {
      tag: 'ADI',
      difficulty: 'Hard',
      blurb: 'The king of Adiabene keeps the Sabbath, answers to the King of Kings, and lost '
        + 'Nisibis to Trajan this summer. In the spring the largest army in the world will try to '
        + 'cross the river in front of your house. Hold the bank or bow; then survive the year '
        + 'after, when everything Trajan took rises behind him at once.',
    },
  ],

  rulers: {
    ROM: {
      name: 'Trajan', title: 'Emperor', gov: 4, infl: 3, mar: 5, age: 62,
      heir: { name: 'Hadrian', gov: 4, infl: 3, mar: 3, age: 39 },
    },
    // Both names, and neither of them certain: Eusebius' Lukuas in the chair,
    // Dio's Andreas beside it. Some scholars think they are one man.
    LUK: {
      name: 'Lukuas', title: 'Captain of the Host', gov: 1, infl: 3, mar: 4, age: 38,
      heir: { name: 'Andreas', gov: 3, infl: 2, mar: 3, age: 33 },
    },
    PAR: { name: 'Osroes I', title: 'King of Kings', gov: 2, infl: 3, mar: 2, age: 55 },
    OSR: { name: 'Abgar VII', title: 'King', gov: 2, infl: 4, mar: 1, age: 45 },
    ADI: {
      name: 'Mebarsapes', title: 'King', gov: 2, infl: 2, mar: 4, age: 41,
      heir: { name: 'Monobazus', gov: 3, infl: 2, mar: 2, age: 16 },
    },
    CHX: { name: 'Attambelos VII', title: 'King', gov: 3, infl: 3, mar: 1, age: 40 },
  },

  buildings: {
    'Alexandria': ['shipyard', 'granary', 'market'],
    'Caesarea Maritima': ['shipyard'],
    'Seleucia Pieria': ['shipyard'],
    'Antioch': ['market'],
    'Cyrene': ['market'],
    'Salamis': ['shipyard'],
  },

  missions: {
    // A column is a chain: the engine makes every node wait on the one above it
    // (mission_graph.js). So the domestic band sits under tasks every road can
    // finish, the march keeps map order in a column of its own, and a node only
    // one road can earn goes last. A Host that stops at the Nile must still be
    // able to satisfy its archons.
    LUK: [
      // ── The March ───────────────────────────────────────────────────────
      {
        id: 'kt_the_five_cities', name: 'The Men of the Five Cities',
        icon: 'spears', col: 3, row: 0,
        desc: 'Fill the ranks before you leave the hills. Put 15,000 men under arms.',
        rewardText: '+3,000 manpower, +25 martial points.',
        check: (ctx) => totalMen(ctx, 'LUK') >= 15000,
        reward: (ctx) => ctx.helpers.adjust(ctx, 'LUK', { manpower: 3000, mar: 25 }),
      },
      {
        id: 'kt_the_desert_road', name: 'The Desert Road',
        icon: 'horseshoe', col: 3, row: 1, requires: ['kt_the_five_cities'],
        desc: 'Take Paraetonium, the only harbor and the only deep wells between Cyrene and the Nile.',
        rewardText: '"Water Carried Forward": −8% army maintenance, permanent.',
        check: (ctx) => ctx.helpers.controls(ctx, 'LUK', 'Paraetonium'),
        reward: (ctx) => ctx.helpers.addTagModifier(ctx, 'LUK', {
          id: 'water_carried_forward', name: 'Water Carried Forward', months: -1,
          effects: { maintMult: 0.92 },
        }),
      },
      {
        id: 'kt_reach_the_nile', name: 'Reach the Nile',
        icon: 'ship', col: 3, row: 2, requires: ['kt_the_desert_road'],
        desc: 'Stand on the river. Hold any two of Alexandria, Athribis, Leontopolis, Pelusium and Memphis.',
        rewardText: '+150 talents, +1 stability.',
        check: (ctx) => DELTA.filter((n) => ctx.helpers.controls(ctx, 'LUK', n)).length >= 2,
        reward: (ctx) => ctx.helpers.adjust(ctx, 'LUK', { treasury: 150, stability: 1 }),
      },
      {
        id: 'kt_pelusium', name: 'The Gate of Egypt',
        icon: 'tower', col: 3, row: 4, requires: ['kt_reach_the_nile'],
        desc: 'Take Pelusium, where every army that ever entered or left Egypt has had to stop.',
        rewardText: '+3,000 manpower, +40 martial points.',
        check: (ctx) => ctx.helpers.controls(ctx, 'LUK', 'Pelusium'),
        reward: (ctx) => ctx.helpers.adjust(ctx, 'LUK', { manpower: 3000, mar: 40 }),
      },
      {
        id: 'kt_the_sea_road', name: 'By the Way of the Sea',
        icon: 'flag', col: 3, row: 5, requires: ['kt_pelusium'],
        desc: 'Take the road the first Exodus was told not to use. Hold Rhinocolura and Gaza.',
        rewardText: '"The Land in Sight": +4% morale, permanent.',
        check: (ctx) => ['Rhinocolura', 'Gaza'].every((n) => ctx.helpers.controls(ctx, 'LUK', n)),
        reward: (ctx) => ctx.helpers.addTagModifier(ctx, 'LUK', {
          id: 'the_land_in_sight', name: 'The Land in Sight', months: -1,
          effects: { moraleMult: 1.04 },
        }),
      },
      {
        id: 'kt_jerusalem', name: 'The End of the Road',
        icon: 'temple', col: 3, row: 6, requires: ['kt_the_sea_road'],
        desc: 'Take Jerusalem. The Tenth Legion is camped on what is left of it.',
        rewardText: '+30 legitimacy, +2 stability, and "The Road Finished": +0.3 legitimacy a month, permanent.',
        check: (ctx) => ctx.helpers.controls(ctx, 'LUK', 'Jerusalem'),
        reward: (ctx) => {
          ctx.helpers.adjust(ctx, 'LUK', { legitimacy: 30, stability: 2 });
          ctx.helpers.addTagModifier(ctx, 'LUK', {
            id: 'the_road_finished', name: 'The Road Finished', months: -1,
            effects: { legitimacyAdd: 0.3 },
          });
        },
      },
      // ── The Nile ────────────────────────────────────────────────────────
      {
        id: 'kt_feed_the_host', name: 'Feed the Host',
        icon: 'grain', col: 1, row: 0,
        desc: 'An army of farmers eats like an army. Bank 200 talents.',
        rewardText: '+40 governance points.',
        check: (ctx) => (tagOf(ctx, 'LUK').treasury || 0) >= 200,
        reward: (ctx) => ctx.helpers.adjust(ctx, 'LUK', { gov: 40 }),
      },
      {
        id: 'kt_the_countryside', name: 'The Chora',
        icon: 'granary', col: 1, row: 1, requires: ['kt_feed_the_host'],
        desc: 'The papyri record this war village by village. Hold Athribis, Memphis and Arsinoe.',
        rewardText: '"The Villages Assessed": +10% income, permanent.',
        check: (ctx) => ['Athribis', 'Memphis', 'Arsinoe'].every((n) => ctx.helpers.controls(ctx, 'LUK', n)),
        reward: (ctx) => ctx.helpers.addTagModifier(ctx, 'LUK', {
          id: 'the_villages_assessed', name: 'The Villages Assessed', months: -1,
          effects: { incomeMult: 1.1 },
        }),
      },
      {
        id: 'kt_cut_the_grain', name: 'Cut the Grain Fleet',
        icon: 'scales', col: 1, row: 2, requires: ['kt_the_countryside'],
        desc: 'Rome eats from the middle Nile four months of the year. Hold Oxyrhynchus and Memphis.',
        rewardText: 'Rome loses 250 talents, 10 legitimacy and 1 stability. You gain 100 talents.',
        check: (ctx) => ['Oxyrhynchus', 'Memphis'].every((n) => ctx.helpers.controls(ctx, 'LUK', n)),
        reward: (ctx) => {
          ctx.helpers.adjust(ctx, 'ROM', { treasury: -250, legitimacy: -10, stability: -1 });
          ctx.helpers.adjust(ctx, 'LUK', { treasury: 100 });
        },
      },
      {
        id: 'kt_alexandria', name: 'The City by Egypt',
        icon: 'lamp', col: 3, row: 3, requires: ['kt_reach_the_nile'],
        desc: 'Take Alexandria: the walls, the harbor, and whoever is still alive in the Delta quarter.',
        rewardText: '+250 talents, +5,000 manpower.',
        check: (ctx) => ctx.helpers.controls(ctx, 'LUK', 'Alexandria'),
        reward: (ctx) => ctx.helpers.adjust(ctx, 'LUK', { treasury: 250, manpower: 5000 }),
      },
      {
        id: 'kt_the_house_of_onias', name: 'The House of Onias',
        icon: 'altar', col: 2, row: 5, requires: ['kt_alexandria'],
        desc: 'Vespasian shut the temple at Leontopolis in 73. Hold the town with +1 stability and 200 talents, and open it.',
        rewardText: '"The Doors Opened at Leontopolis": +0.2 legitimacy a month and −0.5 unrest, permanent.',
        check: (ctx) => {
          const t = tagOf(ctx, 'LUK');
          return ctx.helpers.controls(ctx, 'LUK', 'Leontopolis') && (t.stability || 0) >= 1 && (t.treasury || 0) >= 200;
        },
        reward: (ctx) => ctx.helpers.addTagModifier(ctx, 'LUK', {
          id: 'the_doors_opened_at_leontopolis', name: 'The Doors Opened at Leontopolis', months: -1,
          effects: { legitimacyAdd: 0.2, unrestAll: -0.5 },
        }),
      },
      // ── The Scattered Risings ───────────────────────────────────────────
      {
        id: 'kt_the_first_letters', name: 'The First Letters',
        icon: 'quill', col: 2, row: 0,
        desc: 'Nobody has yet told the communities that this is one war. Reach Influence 6 — The Four Shores.',
        rewardText: '+40 influence points.',
        check: (ctx) => ((tagOf(ctx, 'LUK').tech || {}).infl | 0) >= 6,
        reward: (ctx) => ctx.helpers.adjust(ctx, 'LUK', { infl: 40 }),
      },
      {
        id: 'kt_ships', name: 'Ships',
        icon: 'anchor', col: 2, row: 2, requires: ['kt_the_first_letters'],
        desc: 'Every rising in this war is on a different shore. Have 4 ships at sea, or hold the dockyard at Alexandria.',
        rewardText: '+80 talents, +20 martial points.',
        check: (ctx) => totalShips(ctx, 'LUK') >= 4 || ctx.helpers.controls(ctx, 'LUK', 'Alexandria'),
        reward: (ctx) => ctx.helpers.adjust(ctx, 'LUK', { treasury: 80, mar: 20 }),
      },
      {
        id: 'kt_cyprus', name: 'Artemion\'s Island',
        icon: 'ship', col: 0, row: 5, requires: ['kt_ships'],
        desc: 'Hold Salamis and Paphos. The leader of the rising there has a Greek name and no ships either.',
        rewardText: '"The Island Held": +10% trade and +5% income, permanent.',
        check: (ctx) => ['Salamis', 'Paphos'].every((n) => ctx.helpers.controls(ctx, 'LUK', n)),
        reward: (ctx) => ctx.helpers.addTagModifier(ctx, 'LUK', {
          id: 'the_island_held', name: 'The Island Held', months: -1,
          effects: { tradeMult: 1.1, incomeMult: 1.05 },
        }),
      },
      {
        id: 'kt_the_east', name: 'The King of Kings Writes Back',
        icon: 'star8', col: 2, row: 1, requires: ['kt_the_first_letters'],
        desc: 'You and Parthia have one enemy. Bring Parthia\'s opinion of you to +80, or ally with Parthia or Adiabene.',
        rewardText: '+150 talents, +40 influence points.',
        check: (ctx) => {
          const g = ctx.game;
          const me = who(ctx, 'LUK');
          const allies = tagOf(ctx, 'LUK').allies || [];
          if (allies.indexOf(who(ctx, 'PAR')) >= 0 || allies.indexOf(who(ctx, 'ADI')) >= 0) return true;
          const par = g.tags[who(ctx, 'PAR')];
          return !!(par && par.alive) && (((par.opinion || {})[me]) || 0) >= 80;
        },
        reward: (ctx) => ctx.helpers.adjust(ctx, 'LUK', { treasury: 150, infl: 40 }),
      },
      {
        id: 'kt_one_war', name: 'One War',
        icon: 'diaspora', col: 0, row: 6, requires: ['kt_cyprus'],
        desc: 'Hold ground on three shores at once: in Cyrenaica, in Egypt, and in Cyprus or Judaea.',
        rewardText: '"One War, Not Four": +10% manpower and +5% discipline, permanent.',
        check: (ctx) => {
          const c = (n) => ctx.helpers.controls(ctx, 'LUK', n);
          return c('Cyrene') && DELTA.some(c) && ['Salamis', 'Paphos', 'Jerusalem', 'Joppa', 'Gaza'].some(c);
        },
        reward: (ctx) => ctx.helpers.addTagModifier(ctx, 'LUK', {
          id: 'one_war_not_four', name: 'One War, Not Four', months: -1,
          effects: { manpowerMult: 1.1, disciplineMult: 1.05 },
        }),
      },
      // ── From Host to State (SPEC §179's curriculum branches) ────────────
      {
        id: 'kt_the_march_column', name: 'The March Column',
        icon: 'helmet', col: 0, row: 0,
        desc: 'Twelve thousand men on one road are not yet an army. Reach Military 6 — The March Column.',
        rewardText: '+60 martial points.',
        check: (ctx) => ((tagOf(ctx, 'LUK').tech || {}).mar | 0) >= 6,
        reward: (ctx) => ctx.helpers.adjust(ctx, 'LUK', { mar: 60 }),
      },
      {
        id: 'kt_the_arts_of_the_host', name: 'The Arts of the Host',
        icon: 'scroll', col: 0, row: 1, requires: ['kt_the_march_column'],
        desc: 'Take up three ideas of the age.',
        rewardText: '+60 governance points.',
        check: (ctx) => eraTiers(tagOf(ctx, 'LUK')) >= 3,
        reward: (ctx) => ctx.helpers.adjust(ctx, 'LUK', { gov: 60 }),
      },
      {
        id: 'kt_the_mint', name: 'The Mint of the Host',
        icon: 'coins', col: 0, row: 2, requires: ['kt_the_arts_of_the_host'],
        desc: 'No coin of this rising has ever been found. Bank 400 talents at Government 7 and strike one.',
        rewardText: '"A Coin of Kirene": +8% income and +0.1 legitimacy a month, permanent.',
        check: (ctx) => {
          const t = tagOf(ctx, 'LUK');
          return (t.treasury || 0) >= 400 && ((t.tech || {}).gov | 0) >= 7;
        },
        reward: (ctx) => ctx.helpers.addTagModifier(ctx, 'LUK', {
          id: 'a_coin_of_kirene', name: 'A Coin of Kirene', months: -1,
          effects: { incomeMult: 1.08, legitimacyAdd: 0.1 },
        }),
      },
      // ── The civil band (SPEC §211) ──────────────────────────────────────
      {
        id: 'kt_the_quartermasters', name: 'The Quartermasters\' Country',
        icon: 'market', civil: 'govt', col: 0, row: 3,
        desc: 'A state is what is left when the army goes somewhere else. Own six provinces with two civic reforms.',
        rewardText: '"The Rolls Kept": −10% cost of governing and +5% income, permanent.',
        check: (ctx) => (((tagOf(ctx, 'LUK').reforms || {}).civ) | 0) >= 2
          && ctx.helpers.countOwned(ctx, 'LUK', {}) >= 6,
        reward: (ctx) => ctx.helpers.addTagModifier(ctx, 'LUK', {
          id: 'the_rolls_kept', name: 'The Rolls Kept', months: -1,
          effects: { adminMult: 0.9, incomeMult: 1.05 },
        }),
      },
      {
        id: 'kt_settled_ground', name: 'Settled Ground',
        icon: 'bricks', civil: 'govt', col: 0, row: 4, requires: ['kt_the_quartermasters'],
        desc: 'Bring the country to 90 development at +2 stability, and stop calling it a camp.',
        rewardText: '+80 governance points, +15 legitimacy.',
        check: (ctx) => development(ctx, 'LUK') >= 90 && (tagOf(ctx, 'LUK').stability || 0) >= 2,
        reward: (ctx) => ctx.helpers.adjust(ctx, 'LUK', { gov: 80, legitimacy: 15 }),
      },
      {
        id: 'kt_somebody_to_write_to', name: 'Somebody to Write To',
        icon: 'dove', civil: 'region', col: 1, row: 3,
        desc: 'Have two courts tied to you, as allies or as clients.',
        rewardText: '"Addressed as a Court": +1 diplomatic seat, permanent.',
        check: (ctx) => {
          const g = ctx.game;
          const me = who(ctx, 'LUK');
          let bonds = ((tagOf(ctx, 'LUK').allies || []).length) | 0;
          for (const k of Object.keys(g.tags || {})) {
            const o = g.tags[k];
            if (o && o.alive !== false && o.overlord === me) bonds++;
          }
          return bonds >= 2;
        },
        reward: (ctx) => ctx.helpers.addTagModifier(ctx, 'LUK', {
          id: 'addressed_as_a_court', name: 'Addressed as a Court', months: -1,
          effects: { diploSeats: 1 },
        }),
      },
      {
        id: 'kt_among_the_powers', name: 'Among the Powers',
        icon: 'laurel', civil: 'region', col: 1, row: 4, requires: ['kt_somebody_to_write_to'],
        desc: 'Stand among the first four powers of the age.',
        rewardText: '+80 influence points, +200 talents.',
        check: (ctx) => {
          const ord = (ctx.game.standing && ctx.game.standing.order) || [];
          const i = ord.indexOf(who(ctx, 'LUK'));
          return i >= 0 && i < 4;
        },
        reward: (ctx) => ctx.helpers.adjust(ctx, 'LUK', { infl: 80, treasury: 200 }),
      },
      {
        id: 'kt_the_archons_satisfied', name: 'The Archons Satisfied',
        icon: 'speaker', civil: 'court', col: 2, row: 3,
        desc: 'Bring the Settled Houses to 75 approval, which means going home occasionally.',
        rewardText: '"The Common Chest": +6% income and −0.4 unrest, permanent.',
        check: (ctx) => ((tagOf(ctx, 'LUK').factions || {}).settled || 0) >= 75,
        reward: (ctx) => ctx.helpers.addTagModifier(ctx, 'LUK', {
          id: 'the_common_chest', name: 'The Common Chest', months: -1,
          effects: { incomeMult: 1.06, unrestAll: -0.4 },
        }),
      },
      {
        id: 'kt_the_rule_of_succession', name: 'The Rule of Succession',
        icon: 'shrine', civil: 'court', col: 2, row: 4, requires: ['kt_the_archons_satisfied'],
        desc: 'Write down who comes next: an heir named, legitimacy at 70, and the House of Onias at 70 to witness it.',
        rewardText: '"Who Comes Next": +0.3 legitimacy a month, permanent.',
        check: (ctx) => {
          const t = tagOf(ctx, 'LUK');
          return !!t.heir && (t.legitimacy || 0) >= 70 && ((t.factions || {}).oniads || 0) >= 70;
        },
        reward: (ctx) => ctx.helpers.addTagModifier(ctx, 'LUK', {
          id: 'who_comes_next', name: 'Who Comes Next', months: -1,
          effects: { legitimacyAdd: 0.3 },
        }),
      },
      // ── The roads not taken (SPEC §183) ─────────────────────────────────
      {
        id: 'hy_kt_the_name', name: 'What Eusebius Called Him', hypothetical: true,
        fork: '115ce/what_he_is_called', roads: ['crowned', 'council'],
        icon: 'laurel', col: 4, row: 0,
        desc: 'Settle whether the Host has a king or a council: Eusebius says one thing, and Dio says nothing.',
        rewardText: '+15 legitimacy, +30 governance points.',
        check: (ctx) => anyFlag(ctx, 'lukuasCrowned', 'hostCouncilKept'),
        reward: (ctx) => ctx.helpers.adjust(ctx, 'LUK', { legitimacy: 15, gov: 30 }),
      },
      {
        id: 'hy_kt_the_cities', name: 'What Is Done to the Temples', hypothetical: true,
        fork: '115ce/the_greek_cities', roads: ['thrown_down', 'spared'],
        icon: 'flame', col: 4, row: 1,
        desc: 'Decide what happens to the temples of Cyrene, with the ropes already on the columns.',
        rewardText: '+40 influence points.',
        check: (ctx) => anyFlag(ctx, 'templesThrownDown', 'templesSpared'),
        reward: (ctx) => ctx.helpers.adjust(ctx, 'LUK', { infl: 40 }),
      },
      {
        id: 'hy_kt_where_it_stops', name: 'Where the Host Stops', hypothetical: true,
        fork: '115ce/where_the_host_stops', roads: ['zion', 'goshen', 'kirene'],
        icon: 'split', col: 4, row: 2,
        desc: 'Choose the end of the road: Jerusalem, the Nile, or the hills it started from.',
        rewardText: '+50 martial points, +2,000 manpower.',
        check: (ctx) => anyFlag(ctx, 'roadToZion', 'riverKept', 'greenMountainKept'),
        reward: (ctx) => ctx.helpers.adjust(ctx, 'LUK', { mar: 50, manpower: 2000 }),
      },
      {
        id: 'hy_kt_the_land_answers', name: 'The Land Answers', hypothetical: true,
        fork: '115ce/does_the_land_answer', road: 'land_rises',
        icon: 'star8', col: 4, row: 5,
        desc: 'Bring Judaea into the war. In the history that happened, it did not rise — or nobody recorded that it did.',
        rewardText: '+5,000 manpower, +15 legitimacy.',
        check: (ctx) => anyFlag(ctx, 'landRoseIn117'),
        reward: (ctx) => ctx.helpers.adjust(ctx, 'LUK', { manpower: 5000, legitimacy: 15 }),
      },
      {
        id: 'hy_kt_the_terms', name: 'The Emperor Who Gave Things Back', hypothetical: true,
        fork: '115ce/hadrians_terms', roads: ['terms_signed', 'terms_refused'],
        icon: 'scroll', col: 4, row: 3,
        desc: 'Live to be offered terms by Hadrian, who surrendered three provinces in his first month.',
        rewardText: '+150 talents.',
        check: (ctx) => anyFlag(ctx, 'hadrianTermsSigned', 'hadrianTermsRefused'),
        reward: (ctx) => ctx.helpers.adjust(ctx, 'LUK', { treasury: 150 }),
      },
      {
        id: 'hy_kt_the_house', name: 'The Permit for the House', hypothetical: true,
        fork: '115ce/the_permit', roads: ['house_raised', 'stones_kept'],
        icon: 'temple', col: 4, row: 4,
        desc: 'The Midrash remembers a permit to rebuild the Temple, given and then taken back. Live to answer it.',
        rewardText: '+25 legitimacy, +1 stability.',
        check: (ctx) => anyFlag(ctx, 'houseRaised', 'houseStonesKept'),
        reward: (ctx) => ctx.helpers.adjust(ctx, 'LUK', { legitimacy: 25, stability: 1 }),
      },
    ],

    ADI: [
      {
        id: 'ka_the_winter_muster', name: 'The Winter Muster',
        icon: 'horseshoe', col: 3, row: 0,
        desc: 'He will cross in the spring. Put 8,000 men under arms before he does.',
        rewardText: '+2,000 manpower, +20 martial points.',
        check: (ctx) => totalMen(ctx, 'ADI') >= 8000,
        reward: (ctx) => ctx.helpers.adjust(ctx, 'ADI', { manpower: 2000, mar: 20 }),
      },
      {
        id: 'ka_arbela_stands', name: 'Arbela Stands',
        icon: 'walls', col: 3, row: 1, requires: ['ka_the_winter_muster'],
        desc: 'Hold Arbela and Assur in January 117, when Trajan has been across the river for nine months.',
        rewardText: '"The House Not Burned": +10% income, permanent.',
        check: (ctx) => dateGE(ctx.game.date, 117, 1)
          && ['Arbela', 'Assur'].every((n) => ctx.helpers.controls(ctx, 'ADI', n)),
        reward: (ctx) => ctx.helpers.addTagModifier(ctx, 'ADI', {
          id: 'the_house_not_burned', name: 'The House Not Burned', months: -1,
          effects: { incomeMult: 1.1 },
        }),
      },
      {
        id: 'ka_nisibis', name: 'Nisibis Again',
        icon: 'tower', col: 3, row: 2, requires: ['ka_arbela_stands'],
        desc: 'Take back the city Trajan took this summer. It has one of the great Jewish schools of the East in it.',
        rewardText: '+200 talents, +40 martial points.',
        check: (ctx) => ctx.helpers.controls(ctx, 'ADI', 'Nisibis'),
        reward: (ctx) => ctx.helpers.adjust(ctx, 'ADI', { treasury: 200, mar: 40 }),
      },
      {
        id: 'ka_the_desert_line', name: 'The Desert Line',
        icon: 'mountain', col: 3, row: 3, requires: ['ka_nisibis'],
        desc: 'Hold Singara as well as Nisibis, and the next emperor must fight for every well.',
        rewardText: '"The Khabur Watched": +1 hill-country defence, permanent.',
        check: (ctx) => ['Nisibis', 'Singara'].every((n) => ctx.helpers.controls(ctx, 'ADI', n)),
        reward: (ctx) => ctx.helpers.addTagModifier(ctx, 'ADI', {
          id: 'the_khabur_watched', name: 'The Khabur Watched', months: -1,
          effects: { hillDefBonus: 1 },
        }),
      },
      {
        id: 'ka_the_hidden_silver', name: 'The Silver in the Mountains',
        icon: 'coins', col: 0, row: 0,
        desc: 'Bank 250 talents, somewhere Trajan will not think to look.',
        rewardText: '+40 governance points.',
        check: (ctx) => (tagOf(ctx, 'ADI').treasury || 0) >= 250,
        reward: (ctx) => ctx.helpers.adjust(ctx, 'ADI', { gov: 40 }),
      },
      {
        id: 'ka_the_arts_of_the_river', name: 'The Arts of the River',
        icon: 'lamp', col: 1, row: 0,
        desc: 'Take up three ideas of the age.',
        rewardText: '+60 governance points.',
        check: (ctx) => eraTiers(tagOf(ctx, 'ADI')) >= 3,
        reward: (ctx) => ctx.helpers.adjust(ctx, 'ADI', { gov: 60 }),
      },
      {
        id: 'ka_the_river_guards', name: 'The River Guards',
        icon: 'helmet', col: 2, row: 0,
        desc: 'Reach Military 7 — The River Guards.',
        rewardText: '+60 martial points.',
        check: (ctx) => ((tagOf(ctx, 'ADI').tech || {}).mar | 0) >= 7,
        reward: (ctx) => ctx.helpers.adjust(ctx, 'ADI', { mar: 60 }),
      },
      {
        id: 'ka_the_road_of_the_refugees', name: 'The Road of the Refugees',
        icon: 'diaspora', col: 4, row: 1,
        desc: 'Whoever lives through this war will come east. Keep the realm at +1 stability to receive them.',
        rewardText: '+4,000 manpower.',
        check: (ctx) => dateGE(ctx.game.date, 116, 6) && (tagOf(ctx, 'ADI').stability || 0) >= 1,
        reward: (ctx) => ctx.helpers.adjust(ctx, 'ADI', { manpower: 4000 }),
      },
      {
        id: 'ka_letters_to_kirene', name: 'Letters to Kirene',
        icon: 'quill', col: 4, row: 2, requires: ['ka_the_road_of_the_refugees'],
        desc: 'Write to the other end of the war. Reach +100 opinion with the rising while it lives, or outlast it to 120.',
        rewardText: '+60 influence points.',
        check: (ctx) => {
          const luk = ctx.game.tags[who(ctx, 'LUK')];
          if (luk && luk.alive && (((luk.opinion || {})[who(ctx, 'ADI')]) || 0) >= 100) return true;
          return dateGE(ctx.game.date, 120, 1);
        },
        reward: (ctx) => ctx.helpers.adjust(ctx, 'ADI', { infl: 60 }),
      },
      {
        id: 'ka_the_schools_of_nisibis', name: 'The Schools of the East',
        icon: 'scroll', col: 4, row: 3, requires: ['ka_letters_to_kirene'],
        desc: 'Hold Nehardea, or reach Influence 7 — The Envoys to Ctesiphon.',
        rewardText: '+15 legitimacy, +40 influence points.',
        check: (ctx) => ctx.helpers.controls(ctx, 'ADI', 'Nehardea')
          || ((tagOf(ctx, 'ADI').tech || {}).infl | 0) >= 7,
        reward: (ctx) => ctx.helpers.adjust(ctx, 'ADI', { legitimacy: 15, infl: 40 }),
      },
      // ── The civil band (SPEC §211) ──────────────────────────────────────
      {
        id: 'ka_the_survey', name: 'The Survey After the War',
        icon: 'market', civil: 'govt', col: 0, row: 1,
        desc: 'Bring the realm to 60 development.',
        rewardText: '"The Survey": +10% growth, permanent.',
        check: (ctx) => development(ctx, 'ADI') >= 60,
        reward: (ctx) => ctx.helpers.addTagModifier(ctx, 'ADI', {
          id: 'the_survey', name: 'The Survey', months: -1, effects: { growthMult: 1.1 },
        }),
      },
      {
        id: 'ka_the_kings_regard', name: 'The Regard of Ctesiphon',
        icon: 'dove', civil: 'region', col: 1, row: 1,
        desc: 'Bring the King of Kings\' opinion of the house to +90.',
        rewardText: '"A House He Can Rely On": +1 diplomatic seat, permanent.',
        check: (ctx) => {
          const par = ctx.game.tags[who(ctx, 'PAR')];
          return !!(par && par.alive) && (((par.opinion || {})[who(ctx, 'ADI')]) || 0) >= 90;
        },
        reward: (ctx) => ctx.helpers.addTagModifier(ctx, 'ADI', {
          id: 'a_house_he_can_rely_on', name: 'A House He Can Rely On', months: -1,
          effects: { diploSeats: 1 },
        }),
      },
      {
        id: 'ka_helenas_covenant', name: 'Helena\'s Covenant',
        icon: 'shrine', civil: 'court', col: 2, row: 1,
        desc: 'Bring the Proselyte House to 80 approval.',
        rewardText: '"Helena\'s Covenant": +0.3 legitimacy a month, permanent.',
        check: (ctx) => ((tagOf(ctx, 'ADI').factions || {}).proselytes || 0) >= 80,
        reward: (ctx) => ctx.helpers.addTagModifier(ctx, 'ADI', {
          id: 'helenas_covenant', name: 'Helena\'s Covenant', months: -1,
          effects: { legitimacyAdd: 0.3 },
        }),
      },
      // ── The roads not taken (SPEC §183) ─────────────────────────────────
      {
        id: 'hy_ka_the_bridge', name: 'The Bridge on the Tigris', hypothetical: true,
        fork: '115ce/the_bridge_on_the_tigris', roads: ['bank_held', 'bowed'],
        icon: 'split', col: 4, row: 0,
        desc: 'Answer Trajan when his boats reach the water: hold the bank, or bow.',
        rewardText: '+40 martial points, +40 influence points.',
        check: (ctx) => anyFlag(ctx, 'tigrisBankHeld', 'adiabeneBowed'),
        reward: (ctx) => ctx.helpers.adjust(ctx, 'ADI', { mar: 40, infl: 40 }),
      },
      {
        id: 'hy_ka_the_land', name: 'The Land and the Dispersion', hypothetical: true,
        fork: '115ce/does_the_land_answer', road: 'land_rises',
        icon: 'star8', col: 4, row: 5,
        desc: 'See Judaea join the war of the dispersion, when the sages are asked in the autumn of 116.',
        rewardText: '+3,000 manpower.',
        check: (ctx) => anyFlag(ctx, 'landRoseIn117'),
        reward: (ctx) => ctx.helpers.adjust(ctx, 'ADI', { manpower: 3000 }),
      },
      {
        id: 'hy_ka_the_house', name: 'The Queen\'s Lamp', hypothetical: true,
        fork: '115ce/the_permit', road: 'house_raised',
        icon: 'temple', col: 4, row: 4,
        desc: 'Queen Helena gave the last Temple a golden lamp (m. Yoma 3:10). See a House raised that could hold another.',
        rewardText: '+30 legitimacy.',
        check: (ctx) => anyFlag(ctx, 'houseRaised'),
        reward: (ctx) => ctx.helpers.adjust(ctx, 'ADI', { legitimacy: 30 }),
      },
    ],
  },

  setup(ctx) {
    const g = ctx.game;
    const h = ctx.helpers;
    if (g.flags && g.flags._bookmarkSetupRan) return;
    if (g.flags) g.flags._bookmarkSetupRan = true;

    h.spawnFleet(ctx, 'ROM', 'Alexandria', 5, { name: 'Classis Alexandrina' });
    h.spawnFleet(ctx, 'ROM', 'Seleucia Pieria', 5, { name: 'Classis Syriaca' });

    // The clients, before the war, so that each marches with its lord (§74).
    if (g.tags.ADI && g.tags.PAR) g.tags.ADI.overlord = 'PAR';
    if (g.tags.OSR && g.tags.ROM) g.tags.OSR.overlord = 'ROM';

    // Four centuries of living there is not a conquest: without this the generic
    // annexation card asks Kirene, in month one, what to do with Cyrene.
    const cyrene = ctx.prov('Cyrene');
    if (cyrene) cyrene.integration = 1;

    // --- Two wars, and Rome is fighting the wrong one. ---
    h.declareWar(ctx, 'ROM', 'PAR', 'Trajan\'s Parthian War');
    try {
      const w = findWar(g, 'ROM', 'PAR');
      if (w) w.noNegotiation = true; // it ends when Trajan does
    } catch (e) { warnOnce('setup:parthia', e); }
    h.declareWar(ctx, 'LUK', 'ROM', 'The Kitos War');
    try {
      const w = findWar(g, 'LUK', 'ROM');
      if (w) {
        w.noNegotiation = true;      // Trajan does not treat with provincials
        w.independenceSide = 'att';  // winning free is not conquest (§174)
      }
    } catch (e) { warnOnce('setup:war', e); }

    h.adjust(ctx, 'LUK', { treasury: 90, manpower: 7000, stability: 0, legitimacy: 5 });
    h.adjust(ctx, 'ROM', { treasury: 450, manpower: 22000, stability: 1, legitimacy: 45 });
    h.adjust(ctx, 'PAR', { treasury: 140, manpower: 6000, stability: -1, legitimacy: 5 });
    h.adjust(ctx, 'ADI', { treasury: 180, manpower: 5000, stability: 0, legitimacy: 15 });
    h.adjust(ctx, 'OSR', { treasury: 60 });
    h.adjust(ctx, 'CHX', { treasury: 80 });

    setOpinion(g, 'LUK', 'ROM', -200); setOpinion(g, 'ROM', 'LUK', -180);
    setOpinion(g, 'PAR', 'ROM', -180); setOpinion(g, 'ROM', 'PAR', -150);
    setOpinion(g, 'ADI', 'ROM', -170); setOpinion(g, 'ROM', 'ADI', -120);
    setOpinion(g, 'LUK', 'PAR', 40);   setOpinion(g, 'PAR', 'LUK', 25);
    setOpinion(g, 'LUK', 'ADI', 60);   setOpinion(g, 'ADI', 'LUK', 60);
    setOpinion(g, 'ADI', 'PAR', 60);   setOpinion(g, 'PAR', 'ADI', 50);
    setOpinion(g, 'OSR', 'ROM', 30);   setOpinion(g, 'ROM', 'OSR', 30);

    // The window. The counter is on the screen on purpose: fourteen months from
    // October 115 is the winter Marcius Turbo reaches Egypt.
    h.addTagModifier(ctx, 'ROM', {
      id: 'the_legions_are_on_the_tigris', name: 'The Legions Are on the Tigris', months: 14,
      effects: { reinforceMult: 0.55, manpowerMult: 0.75, aiPassive: true },
    });
    // Three Arsacids claim one crown: Osroes, Vologases, and soon Parthamaspates.
    h.addTagModifier(ctx, 'PAR', {
      id: 'the_quarrel_of_the_arsacids', name: 'The Quarrel of the Arsacids', months: 13,
      effects: { reinforceMult: 0.7, manpowerMult: 0.7, aiPassive: true },
    });
    h.addTagModifier(ctx, 'LUK', {
      id: 'the_first_season', name: 'The First Season', months: 30,
      effects: { moraleMult: 1.15, maintMult: 0.55, reinforceMult: 1.15 },
    });

    h.addTagModifier(ctx, 'ADI', {
      id: 'the_riders_feed_themselves', name: 'The Riders Feed Themselves', months: 30,
      effects: { maintMult: 0.6 },
    });

    h.spawnArmy(ctx, 'LUK', 'Cyrene', {
      inf: 8, cav: 1, name: 'The Host of the Five Cities',
      general: { name: 'Lukuas', fire: 2, shock: 4, maneuver: 4 },
    });
    h.spawnArmy(ctx, 'LUK', 'Marmarica', {
      inf: 3, name: 'The Vanguard',
      general: { name: 'Andreas', fire: 2, shock: 3, maneuver: 3 },
    });

    // Egypt on half a garrison: the Deiotariana, and what the Third Cyrenaica
    // left behind when it went to the Euphrates.
    h.spawnArmy(ctx, 'ROM', 'Alexandria', {
      inf: 4, name: 'Legio XXII Deiotariana',
      general: { name: 'Rutilius Lupus', fire: 1, shock: 2, maneuver: 1 },
    });
    h.spawnArmy(ctx, 'ROM', 'Memphis', { inf: 1, name: 'Babylon Fortress Garrison' });
    h.spawnArmy(ctx, 'ROM', 'Jerusalem', { inf: 4, name: 'Legio X Fretensis' });
    h.spawnArmy(ctx, 'ROM', 'Bostra', { inf: 3, name: 'Arabian Garrison' });
    h.spawnArmy(ctx, 'ROM', 'Antioch', {
      inf: 4, cav: 1, name: 'Syrian Reserve',
      general: { name: 'Hadrian', fire: 2, shock: 2, maneuver: 3 },
    });
    h.spawnArmy(ctx, 'ROM', 'Nisibis', {
      inf: 11, cav: 3, name: 'The Army of the Tigris',
      general: { name: 'Trajan', fire: 3, shock: 4, maneuver: 4 },
    });
    h.spawnArmy(ctx, 'ROM', 'Singara', {
      inf: 1, cav: 4, name: 'The Moorish Horse',
      general: { name: 'Lusius Quietus', fire: 2, shock: 5, maneuver: 5 },
    });

    h.spawnArmy(ctx, 'PAR', 'Seleucia-Ctesiphon', {
      inf: 5, cav: 7, name: 'Royal Army of Parthia',
      general: { name: 'Sanatruces', fire: 2, shock: 3, maneuver: 4 },
    });
    h.spawnArmy(ctx, 'ADI', 'Arbela', {
      inf: 3, cav: 4, name: 'The Riders of Arbela',
      general: { name: 'Mebarsapes', fire: 2, shock: 3, maneuver: 4 },
    });
    h.spawnArmy(ctx, 'OSR', 'Edessa', { inf: 2, cav: 1, name: 'Guard of Edessa' });

    h.notify(ctx, {
      title: 'The Kitos War',
      text: 'The Jews of Cyrene have taken the city. The Emperor is on the Tigris with the army, '
        + 'Egypt has half a garrison, and there is one road between the two.',
      type: 'war', provName: 'Cyrene',
    });
  },

  aiObjectives: {
    LUK: ['Alexandria', 'Pelusium', 'Jerusalem'],
    ROM: ['Alexandria', 'Cyrene'],
    ADI: ['Nisibis'],
  },

  aiHints: {
    ROM: { rally: ['Alexandria', 'Antioch'], targetRegiments: 50 },
    LUK: { rally: ['Paraetonium', 'Alexandria'], targetRegiments: 20 },
    PAR: { rally: ['Seleucia-Ctesiphon'], targetRegiments: 20 },
    ADI: { rally: ['Arbela'], targetRegiments: 9 },
    OSR: { rally: ['Edessa'], targetRegiments: 5 },
    CHX: { rally: ['Charax'], targetRegiments: 4 },
    REB: { rally: [], targetRegiments: 0 },
  },

  checkVictory(ctx) {
    try {
      const g = ctx.game;
      const h = ctx.helpers;
      if (!g || g.over || g.result) return;

      const luk = g.tags && g.tags[who(ctx, 'LUK')];
      const lukAlive = !!(luk && luk.alive !== false);
      const lukProvs = lukAlive ? h.countControlled(ctx, 'LUK', {}) : 0;
      const atWarWithRome = !!findWar(g, 'LUK', 'ROM');

      if (g.playerTag === who(ctx, 'LUK')) {
        if (dateGE(g.date, 119, 1) && h.controls(ctx, 'LUK', 'Jerusalem')) {
          h.endGame(ctx, {
            result: 'win',
            title: 'The Road Finished',
            text: 'They came nine hundred miles, and the ones who started it were mostly not the '
              + 'ones who arrived. The Tenth Legion\'s bakery on the western hill still has its '
              + 'ovens warm. In the history that happened nobody could say where the Host had been '
              + 'going, because it never got there. Now anybody can say.',
            score: 220,
          });
          return;
        }
        if (dateGE(g.date, 120, 1) && ['Alexandria', 'Memphis', 'Leontopolis'].every((n) => h.controls(ctx, 'LUK', n))) {
          h.endGame(ctx, {
            result: 'win',
            title: 'An Altar in the Land of Egypt',
            text: 'The river rose, and the assessors who came to measure it were ours. Rome buys '
              + 'its bread from us now and is polite about the price. The sages in Yavneh have '
              + 'written to point out that the Law forbids going back to Egypt, three times. We '
              + 'have written to ask how they would like the grain shipped.',
            score: 180,
          });
          return;
        }
        if (dateGE(g.date, 124, 1) && lukProvs >= 3 && !luk.overlord && !atWarWithRome) {
          h.endGame(ctx, {
            result: 'win',
            title: 'The State Rome Stopped Counting',
            text: 'Hadrian has been emperor for six years and is in the habit of visiting things. '
              + 'He has not visited us. On his lists there is a province where we are, and beside '
              + 'it a note, in a clerk\'s hand, that the returns are late.',
            score: 130,
          });
          return;
        }
        // Ground on the books and under a Roman standard is not ground: with no
        // district obeying it and no army, there is nothing left to call a state.
        if (!lukAlive || (lukProvs === 0 && totalMen(ctx, 'LUK') < 1000)) {
          h.endGame(ctx, {
            result: 'loss',
            title: 'Destroyed in the Jewish Tumult',
            text: 'Hadrian rebuilds the baths of Cyrene, and the road to the harbor, and the temple '
              + 'of Hecate, and on each of them he has the same four words cut: destroyed in the '
              + 'Jewish tumult. It is the longest account of us that anyone in the city will write.',
            score: 0,
          });
          return;
        }
      } else if (g.playerTag === who(ctx, 'ADI')) {
        const adi = g.tags[who(ctx, 'ADI')];
        const alive = !!(adi && adi.alive !== false);
        // Occupied is not annexed. The house that fought lost every town it had
        // and was given them back in the autumn of 117, and a player who loses
        // them the same way is allowed to wait for the same letter.
        const provs = alive ? h.countOwned(ctx, 'ADI', {}) : 0;
        if (!alive || provs === 0) {
          h.endGame(ctx, {
            result: 'loss',
            title: 'The Province of Assyria',
            text: 'Trajan strikes a coin with the rivers bound at his feet and calls the country '
              + 'Assyria, a name out of an old book. The house that sent Helena\'s lamp to '
              + 'Jerusalem is a line in the inventory.',
            score: 0,
          });
          return;
        }
        if (dateGE(g.date, 124, 1) && h.controls(ctx, 'ADI', 'Arbela')) {
          const free = !adi.overlord;
          const nisibis = h.controls(ctx, 'ADI', 'Nisibis');
          h.endGame(ctx, {
            result: 'win',
            title: free && nisibis ? 'Both Banks of the River' : 'The House Still Standing',
            text: 'Hadrian and the King of Kings have met on the Euphrates and agreed not to do '
              + 'this again. '
              + (nisibis
                ? 'Nisibis is ours, the school in it is full, and '
                : 'Nisibis is on the wrong side of somebody\'s line, but Arbela is not, and ')
              + (free
                ? 'the house sent its own envoy to the meeting, seated, with a name-card.'
                : 'the house sent its tribute on time, which is how it learned what was agreed.'),
            score: 60 + (free ? 40 : 0) + (nisibis ? 30 : 0)
              + (h.controls(ctx, 'ADI', 'Singara') ? 20 : 0) + (lukAlive ? 20 : 0),
          });
          return;
        }
      } else if (g.playerTag === who(ctx, 'ROM')) {
        if (!lukAlive && dateGE(g.date, 116, 6)) {
          h.endGame(ctx, {
            result: 'win', title: 'The Tumult Put Down',
            text: 'Cyrene is quiet, because there is hardly anybody in it. The Senate is asked for '
              + 'colonists.',
            score: 120,
          });
          return;
        }
        if (dateGE(g.date, 119, 1) && lukAlive && h.controls(ctx, 'LUK', 'Alexandria')) {
          h.endGame(ctx, {
            result: 'loss', title: 'The Price of Bread',
            text: 'The new emperor remits nine hundred million in back taxes and burns the records '
              + 'in the Forum. The crowd had been hoping for the grain fleet.',
            score: 0,
          });
          return;
        }
      }
    } catch (e) { warnOnce('checkVictory', e); }
  },
};
