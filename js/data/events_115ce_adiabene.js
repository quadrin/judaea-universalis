// Judaea Universalis — Adiabene in the Kitos War: 115–124 CE (SPEC §320).
// Content package. Zero imports; every effect runs through ctx.helpers.
//
// The second chair of the chapter, and the other end of the same war: a small
// kingdom on the Tigris whose royal house became Jewish in the time of Queen
// Helena, sitting in front of the largest army in the world. Its problem is the
// opposite of the Host's. The Host has no country and must find one; this house
// has one, and has to be still sitting in it when Trajan stops.
//
// Every card is addressed to ADI. When nobody is playing it they resolve on
// their recorded course and say nothing; the conquest itself is then a card of
// the world package, because the player at the other end should hear of it.
//
// Sources: Dio LXVIII.18–30 (Mebarsapes, the bridge of boats, the revolt);
// Josephus, Antiquities XX.17–96 for the conversion of the house; m. Nazir 3:6
// and m. Yoma 3:10 for Helena's vows and gifts; Genesis Rabbah 46:11.

const _warned = new Set();
function warnOnce(key, e) {
  if (_warned.has(key)) return;
  _warned.add(key);
  console.warn('[events_115ce_adiabene] ' + key, e || '');
}

function who(ctx, tag) {
  return (ctx && ctx.helpers && ctx.helpers.livingTag) ? ctx.helpers.livingTag(ctx, tag) : tag;
}

function guard(key, fn) {
  return function (ctx) {
    try { fn(ctx, ctx.helpers); } catch (e) { warnOnce('effects:' + key, e); }
  };
}

function alive(ctx, tag) {
  const t = ctx.game.tags && ctx.game.tags[who(ctx, tag)];
  return !!(t && t.alive !== false);
}

function flag(ctx, k) { return !!(ctx.game.flags && ctx.game.flags[k]); }
function isPlayer(ctx, tag) { return ctx.game.playerTag === who(ctx, tag); }

function controls(ctx, tag, name) {
  try { return !!ctx.helpers.controls(ctx, tag, name); } catch (e) { warnOnce('controls', e); return false; }
}

function mod(ctx, tag, id, name, effects, months) {
  ctx.helpers.addTagModifier(ctx, tag, {
    id, name, months: Number.isFinite(months) ? months : -1, effects,
  });
}

function opinion(ctx, a, b, delta) {
  const t = ctx.game.tags[who(ctx, a)];
  const k = who(ctx, b);
  if (!t || !ctx.game.tags[k]) return;
  if (!t.opinion || typeof t.opinion !== 'object') t.opinion = {};
  t.opinion[k] = Math.max(-200, Math.min(200, (Number(t.opinion[k]) || 0) + delta));
}

export const EVENTS_115_ADIABENE = [

  {
    id: 'ev115a_the_wagons_at_nisibis',
    title: 'The Wagons at Nisibis',
    desc: 'Two brothers of this house once sat reading Genesis, and each was weeping, and neither would '
      + 'tell the other why. They had come to the verse about circumcision. That was seventy years '
      + 'ago; it is the family story, and the reason there is a Sabbath in this palace.\n\n'
      + 'This year\'s reading is a list. Trajan is at Nisibis, which was ours in June. He is felling '
      + 'trees. The boats are being built in sections, numbered, and loaded onto wagons, and there '
      + 'are a great many wagons. We have one winter.',
    forTag: 'ADI',
    date: { y: 115, m: 11 },
    when: (ctx) => alive(ctx, 'ADI'),
    aiOption: 0,
    historical: 'The brothers are in Genesis Rabbah 46:11 (Monobazus and Izates); the boats on wagons are in Dio LXVIII.26.',
    options: [
      {
        label: 'Spend the winter on the river bank',
        tooltip: '−60 talents: "The Winter Camp" (+1 hill-country defence, +8% morale, 24 months). The Riders of Arbela +15.',
        effects: guard('wagons:0', (ctx, h) => {
          h.adjust(ctx, 'ADI', { treasury: -60 });
          mod(ctx, 'ADI', 'the_winter_camp', 'The Winter Camp', { hillDefBonus: 1, moraleMult: 1.08 }, 24);
          h.factionShift(ctx, 'ADI', 'riders', 15);
          h.chronicle(ctx, 'war', 'The horse of Adiabene winter on the Tigris bank and practice hitting boats.');
        }),
      },
      {
        label: 'Move the silver into the mountains',
        tooltip: '+120 talents and "Nothing Left to Take" (+10% income, 36 months). The Caravan Lords +15, the Riders −15.',
        effects: guard('wagons:1', (ctx, h) => {
          h.adjust(ctx, 'ADI', { treasury: 120 });
          mod(ctx, 'ADI', 'nothing_left_to_take', 'Nothing Left to Take', { incomeMult: 1.1 }, 36);
          h.factionShift(ctx, 'ADI', 'caravans', 15);
          h.factionShift(ctx, 'ADI', 'riders', -15);
          h.chronicle(ctx, 'era', 'The treasury of Adiabene goes up into the mountains on mules, with the royal genealogy packed in straw.');
        }),
      },
      {
        label: 'Ask the King of Kings for the army he owes us',
        tooltip: '−40 influence points: Parthia sends 2,000 foot and 3,000 horse to Arbela. Parthia\'s opinion +10.',
        effects: guard('wagons:2', (ctx, h) => {
          h.adjust(ctx, 'ADI', { infl: -40 });
          if (controls(ctx, 'ADI', 'Arbela')) h.spawnArmy(ctx, 'ADI', 'Arbela', { inf: 2, cav: 3, name: 'The Horse of the King of Kings' });
          opinion(ctx, 'PAR', 'ADI', 10);
          h.chronicle(ctx, 'diplomacy', 'The King of Kings sends Adiabene a third of what it asked for, and a letter explaining about his cousins.');
        }),
      },
    ],
  },

  // ── FORK: the bridge on the Tigris ─────────────────────────────────────────
  {
    id: 'ev115a_the_bridge_on_the_tigris',
    title: 'The Bridge on the Tigris',
    desc: 'They are putting the boats together on the other side, under our arrows, with great patience. '
      + 'It is very well done. Our captains have stopped shouting and are just watching, the way '
      + 'one watches any skilled trade.\n\n'
      + 'There is a tent, further back, with a purple awning. If a man were to cross now, tonight, '
      + 'with a small escort, he would be received in it, and would come out again a friend and '
      + 'ally of the Roman people, with his city standing. Abgar of Edessa did it two years ago. He '
      + 'sent a horse and his very good-looking son.',
    forTag: 'ADI',
    date: { y: 116, m: 4 },
    major: true,
    when: (ctx) => alive(ctx, 'ADI'),
    aiOption: 0,
    historical: 'Mebarsapes resisted and lost all of Adiabene (Dio LXVIII.22 and 26). Abgar\'s son Arbandes is also Dio\'s.',
    options: [
      {
        label: 'Hold the bank',
        tooltip: 'Rome attacks: Trajan\'s column of 9,000 foot and 3,000 horse gathers at Nisibis and Rome is no longer passive. "The Bank Held": +12% morale, +6% discipline and +1 hill-country defence for 24 months. Riders +20.',
        effects: guard('bridge:0', (ctx, h) => {
          h.setFlag(ctx, 'tigrisBankHeld', true);
          if (isPlayer(ctx, 'ADI')) {
            h.removeModifier(ctx, 'ROM', 'the_legions_are_on_the_tigris');
            const at = ['Nisibis', 'Singara', 'Amida', 'Antioch'].find((n) => controls(ctx, 'ROM', n));
            if (at) {
              h.spawnArmy(ctx, 'ROM', at, {
                inf: 9, cav: 3, name: 'The Bridge of Boats',
                general: { name: 'Appius Maximus', fire: 2, shock: 2, maneuver: 3 },
              });
            }
          }
          mod(ctx, 'ADI', 'the_bank_held', 'The Bank Held', { moraleMult: 1.12, disciplineMult: 1.06, hillDefBonus: 1 }, 24);
          h.factionShift(ctx, 'ADI', 'riders', 20);
          h.chronicle(ctx, 'war', 'The king of Adiabene holds the Tigris bank against Trajan, with seven thousand men and a clear view of what is coming.');
        }),
      },
      {
        label: 'Cross tonight, with a small escort',
        tooltip: 'You leave the war and become Rome\'s client. −150 talents, −15 legitimacy. Parthia\'s opinion −120. "The City Standing": +10% income for 36 months. Proselytes −20, Caravans +25, Riders −25.',
        effects: guard('bridge:1', (ctx, h) => {
          h.setFlag(ctx, 'adiabeneBowed', true);
          h.endWar(ctx, 'ADI', 'ROM', null);
          const t = ctx.game.tags[who(ctx, 'ADI')];
          if (t) t.overlord = who(ctx, 'ROM');
          h.adjust(ctx, 'ADI', { treasury: -150, legitimacy: -15 });
          opinion(ctx, 'PAR', 'ADI', -120);
          opinion(ctx, 'ROM', 'ADI', 100);
          mod(ctx, 'ADI', 'the_city_standing', 'The City Standing', { incomeMult: 1.1 }, 36);
          h.factionShift(ctx, 'ADI', 'proselytes', -20);
          h.factionShift(ctx, 'ADI', 'caravans', 25);
          h.factionShift(ctx, 'ADI', 'riders', -25);
          h.chronicle(ctx, 'diplomacy', 'The king of Adiabene crosses the Tigris by night, in the wrong direction, and comes back a friend of the Roman people.');
        }),
      },
    ],
  },

  {
    id: 'ev115a_the_garrisons_at_night',
    title: 'The Garrisons at Night',
    desc: 'It started at Seleucia, or possibly at Nisibis; the messengers passed each other. Every town '
      + 'that Trajan took this summer has shut its gates with his soldiers inside. The Jewish '
      + 'quarters are in it with everyone else, which is new, and which Rome will remember '
      + 'separately.\n\n'
      + 'They are writing to us. We are the only crown for four hundred miles that they would '
      + 'actually like to be rescued by.',
    forTag: 'ADI',
    date: { y: 116, m: 10 },
    major: true,
    when: (ctx) => alive(ctx, 'ADI'),
    aiOption: 0,
    historical: 'Dio LXVIII.29–30 for the revolt; Eusebius (HE IV.2.5) singles out the Jews of Mesopotamia as the '
      + 'target of Quietus\' orders.',
    options: [
      {
        label: 'Open the armory to Nisibis',
        tooltip: '−80 talents. If you are free of Rome, 4,000 townsmen rise at Nisibis\' side and join your army at Arbela. +4,000 manpower, +10 legitimacy, Rome\'s opinion −60. Proselytes +20.',
        effects: guard('garrisons:0', (ctx, h) => {
          h.adjust(ctx, 'ADI', { treasury: -80, manpower: 4000, legitimacy: 10 });
          const t = ctx.game.tags[who(ctx, 'ADI')];
          if (isPlayer(ctx, 'ADI') && t && t.overlord !== who(ctx, 'ROM')) {
            const at = ['Arbela', 'Assur'].find((n) => controls(ctx, 'ADI', n));
            if (at) h.spawnArmy(ctx, 'ADI', at, { inf: 4, name: 'The Townsmen of Nisibis' });
          }
          opinion(ctx, 'ROM', 'ADI', -60);
          h.factionShift(ctx, 'ADI', 'proselytes', 20);
          h.chronicle(ctx, 'war', 'Adiabene opens its armory to the cities that are rising against Trajan, and does not ask for receipts.');
        }),
      },
      {
        label: 'Take in whoever reaches us, and arm nobody',
        tooltip: '+3,000 manpower and "Open Gates" (+8% growth, 120 months). Caravans +10, Riders −10.',
        effects: guard('garrisons:1', (ctx, h) => {
          h.adjust(ctx, 'ADI', { manpower: 3000 });
          mod(ctx, 'ADI', 'open_gates', 'Open Gates', { growthMult: 1.08 }, 120);
          h.factionShift(ctx, 'ADI', 'caravans', 10);
          h.factionShift(ctx, 'ADI', 'riders', -10);
          h.chronicle(ctx, 'era', 'The gates of Arbela are left open for a month, with bread inside them.');
        }),
      },
    ],
  },

  {
    id: 'ev115a_the_smoke_from_edessa',
    title: 'The Smoke From Edessa',
    desc: 'Edessa had bowed. It had sent the horse and the good-looking son; then, this autumn, it '
      + 'thought better of it, along with everybody else. Quietus was there in eleven days. The '
      + 'smoke went on for three.\n\n'
      + 'So that is what it was worth. The lords of the road have come to tell us how many of their '
      + 'agents are left, and to say something further, which is that there was a whole street of '
      + 'our own people in Edessa, silk merchants, who traded with everyone. They would like '
      + 'us to say what the house is going to do about the widows.',
    forTag: 'ADI',
    date: { y: 117, m: 1 },
    when: (ctx) => alive(ctx, 'ADI'),
    aiOption: 1,
    historical: 'Quietus sacked and burned Edessa in 116; Jewish silk merchants there are attested by Syriac tradition '
      + '(the Teaching of Addai), which is later and not neutral.',
    options: [
      {
        label: 'A house in Arbela for each of them',
        tooltip: '−90 talents: +12 legitimacy, "The Silk Street" (+10% trade, permanent). Proselytes +10.',
        effects: guard('smoke:0', (ctx, h) => {
          h.adjust(ctx, 'ADI', { treasury: -90, legitimacy: 12 });
          mod(ctx, 'ADI', 'the_silk_street', 'The Silk Street', { tradeMult: 1.1 });
          h.factionShift(ctx, 'ADI', 'proselytes', 10);
          h.chronicle(ctx, 'era', 'The widows of the Jewish silk merchants of Edessa are given a street in Arbela, and within a year are running it.');
        }),
      },
      {
        label: 'Walls first',
        tooltip: '−60 talents: "Walls First" (+1 fort defence, permanent). The Riders +10, the Proselytes −10.',
        effects: guard('smoke:1', (ctx, h) => {
          h.adjust(ctx, 'ADI', { treasury: -60 });
          mod(ctx, 'ADI', 'walls_first', 'Walls First', { fortDefBonus: 1 });
          h.factionShift(ctx, 'ADI', 'riders', 10);
          h.factionShift(ctx, 'ADI', 'proselytes', -10);
          h.chronicle(ctx, 'war', 'Arbela raises its walls by the height of a man. Some of the masons are from Edessa and need no urging.');
        }),
      },
    ],
  },

  {
    id: 'ev115a_whose_house',
    title: 'Whose House',
    desc: 'The Romans have gone. There was no battle about it. They took down their tents, and a very '
      + 'young tribune came with a list to hand back the keys of Nisibis, and wanted a signature.\n\n'
      + 'The King of Kings, whichever one it is this month, has sent his congratulations and a '
      + 'reminder about the tribute. The riders at the dinner laughed when it was read. It '
      + 'was the kind of laugh that a king is supposed to notice.',
    forTag: 'ADI',
    date: { y: 117, m: 11 },
    major: true,
    when: (ctx) => alive(ctx, 'ADI') && flag(ctx, 'theEastGivenBack'),
    aiOption: 0,
    historical: 'Adiabene is a Parthian vassal again in the next generation; a king named Narseh was drowned in 194 for '
      + 'refusing to join a Parthian campaign.',
    options: [
      {
        label: 'Send the tribute. He is far away and we like that',
        tooltip: 'You are Parthia\'s client. −60 talents, Parthia\'s opinion +60. "The Old Arrangement": −0.5 unrest, +8% trade, permanent.',
        effects: guard('house:0', (ctx, h) => {
          const t = ctx.game.tags[who(ctx, 'ADI')];
          if (t && alive(ctx, 'PAR')) t.overlord = who(ctx, 'PAR');
          h.adjust(ctx, 'ADI', { treasury: -60 });
          opinion(ctx, 'PAR', 'ADI', 60);
          mod(ctx, 'ADI', 'the_old_arrangement', 'The Old Arrangement', { unrestAll: -0.5, tradeMult: 1.08 });
          h.chronicle(ctx, 'diplomacy', 'Adiabene goes back under the King of Kings, who had not noticed that it had left.');
        }),
      },
      {
        label: 'Send the congratulations back',
        tooltip: 'You have no overlord. +20 legitimacy, "No Lord on the River" (+8% manpower and +0.15 legitimacy a month, permanent). Parthia\'s opinion −90. Riders +20, Caravans −15.',
        effects: guard('house:1', (ctx, h) => {
          const t = ctx.game.tags[who(ctx, 'ADI')];
          if (t) t.overlord = null;
          h.adjust(ctx, 'ADI', { legitimacy: 20 });
          opinion(ctx, 'PAR', 'ADI', -90);
          mod(ctx, 'ADI', 'no_lord_on_the_river', 'No Lord on the River', { manpowerMult: 1.08, legitimacyAdd: 0.15 });
          h.factionShift(ctx, 'ADI', 'riders', 20);
          h.factionShift(ctx, 'ADI', 'caravans', -15);
          h.chronicle(ctx, 'diplomacy', 'Adiabene congratulates the King of Kings in return, as one crown to another. There is a silence from Ctesiphon.');
        }),
      },
    ],
  },

  {
    id: 'ev115a_the_people_from_the_west',
    title: 'The People From the West',
    desc: 'They speak Greek, with an accent nobody can place. There are about four hundred of them. They '
      + 'have come from the far end of the world, on foot, by a road that goes round the back of '
      + 'every Roman fort in Arabia, and what is left of their shoes is a matter for the poets.\n\n'
      + 'They are from Cyrene, or from villages near it that they name, one after another, as if we '
      + 'might know somebody there. The oldest has a scroll. The youngest was born on the way.',
    forTag: 'ADI',
    date: { y: 119, m: 3 },
    when: (ctx) => alive(ctx, 'ADI'),
    aiOption: 0,
    historical: 'Invented. No refugee from the western risings is recorded in the East, though the Babylonian community '
      + 'was large, safe and close to the Arabian road.',
    options: [
      {
        label: 'Land, and seven years without tax',
        tooltip: '−70 talents: +2,500 manpower and "The Cyrene Villages" (+8% growth and +4% income, permanent). Proselytes +15.',
        effects: guard('west:0', (ctx, h) => {
          h.adjust(ctx, 'ADI', { treasury: -70, manpower: 2500 });
          mod(ctx, 'ADI', 'the_cyrene_villages', 'The Cyrene Villages', { growthMult: 1.08, incomeMult: 1.04 });
          h.factionShift(ctx, 'ADI', 'proselytes', 15);
          h.chronicle(ctx, 'era', 'Four hundred people from Cyrene are given land above Arbela. They plant olives. They are told it is too cold, and it is.');
        }),
      },
      {
        label: 'Have them teach us how they fought',
        tooltip: '+50 martial points, "The Desert March Taught" (+5% discipline and −8% maintenance, permanent). Riders +10.',
        effects: guard('west:1', (ctx, h) => {
          h.adjust(ctx, 'ADI', { mar: 50 });
          mod(ctx, 'ADI', 'the_desert_march_taught', 'The Desert March Taught', { disciplineMult: 1.05, maintMult: 0.92 });
          h.factionShift(ctx, 'ADI', 'riders', 10);
          h.chronicle(ctx, 'war', 'Men who crossed Libya on foot explain to the horse of Arbela about water.');
        }),
      },
    ],
  },

  // ── Terminals ──────────────────────────────────────────────────────────────
  {
    id: 'ev115a_the_bank_remembered',
    title: 'The Bank Remembered',
    desc: 'There is a post in the river still, where one of Trajan\'s boats was moored. In a dry summer it '
      + 'stands out of the water by the length of an arm. Boys swim out and sit on it.\n\n'
      + 'The house has decided that there should be a day. The riders want a parade. The proselyte '
      + 'lords want a fast. The caravan lords have pointed out that it falls in the middle of the '
      + 'spring market, and have asked, with respect, whether it could be moved.',
    forTag: 'ADI',
    date: { y: 123, m: 4 },
    when: (ctx) => flag(ctx, 'tigrisBankHeld') && alive(ctx, 'ADI'),
    aiOption: 1,
    historical: 'Invented, apart from the crossing.',
    options: [
      {
        label: 'A parade, and the boy who swims furthest leads it',
        tooltip: '+40 martial points, "The Day of the Bank" (+6% morale and +5% manpower, permanent). Riders +15.',
        effects: guard('bank:0', (ctx, h) => {
          h.adjust(ctx, 'ADI', { mar: 40 });
          mod(ctx, 'ADI', 'the_day_of_the_bank', 'The Day of the Bank', { moraleMult: 1.06, manpowerMult: 1.05 });
          h.factionShift(ctx, 'ADI', 'riders', 15);
          h.chronicle(ctx, 'era', 'The Day of the Bank is kept at Arbela for the first time. The horse go by for an hour. A wet child is at the front.');
        }),
      },
      {
        label: 'A fast, with the names',
        tooltip: '+15 legitimacy, "The Names on the River" (+0.2 legitimacy a month and −0.3 unrest, permanent). Proselytes +15.',
        effects: guard('bank:1', (ctx, h) => {
          h.adjust(ctx, 'ADI', { legitimacy: 15 });
          mod(ctx, 'ADI', 'the_names_on_the_river', 'The Names on the River', { legitimacyAdd: 0.2, unrestAll: -0.3 });
          h.factionShift(ctx, 'ADI', 'proselytes', 15);
          h.chronicle(ctx, 'era', 'The names of the men who held the Tigris bank are read at the water. The market is moved by a week.');
        }),
      },
    ],
  },
  {
    id: 'ev115a_the_bowing_remembered',
    title: 'The Bowing Remembered',
    desc: 'Nobody mentions it. That is how one can tell. A visitor will be told about Queen Helena, and '
      + 'the lamp, and King Izates and the siege; and then there is a small gap, about the width of a '
      + 'river, and the story picks up again in the present reign.\n\n'
      + 'The city is standing. Nisibis has more widows in it than Arbela has houses. The king has '
      + 'been heard to say, late and to nobody, that he would like someone to do the sum with him '
      + 'once, out loud.',
    forTag: 'ADI',
    date: { y: 123, m: 4 },
    when: (ctx) => flag(ctx, 'adiabeneBowed') && alive(ctx, 'ADI'),
    aiOption: 0,
    historical: 'A hypothetical: Mebarsapes fought.',
    options: [
      {
        label: 'Do the sum, in council, out loud',
        tooltip: '+60 governance points, "The Sum Done Aloud" (−0.6 unrest and +6% income, permanent). Proselytes +10.',
        effects: guard('bowing:0', (ctx, h) => {
          h.adjust(ctx, 'ADI', { gov: 60 });
          mod(ctx, 'ADI', 'the_sum_done_aloud', 'The Sum Done Aloud', { unrestAll: -0.6, incomeMult: 1.06 });
          h.factionShift(ctx, 'ADI', 'proselytes', 10);
          h.chronicle(ctx, 'era', 'The council of Adiabene spends a day on the night of the crossing, and what it saved, and whom. No vote is taken.');
        }),
      },
      {
        label: 'Build something, and let them talk about that',
        tooltip: '−150 talents: "The New Colonnade" (+10% trade and +6% growth, permanent). Caravans +15.',
        effects: guard('bowing:1', (ctx, h) => {
          h.adjust(ctx, 'ADI', { treasury: -150 });
          mod(ctx, 'ADI', 'the_new_colonnade', 'The New Colonnade', { tradeMult: 1.1, growthMult: 1.06 });
          h.factionShift(ctx, 'ADI', 'caravans', 15);
          h.chronicle(ctx, 'era', 'Arbela has a very handsome new colonnade. It is mentioned in every conversation in which something else might have been.');
        }),
      },
    ],
  },
];
