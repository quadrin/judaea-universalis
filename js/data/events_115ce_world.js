// Judaea Universalis — the world outside the rising: 115–138 CE (SPEC §320).
// Content package. Zero imports; every effect runs through ctx.helpers.
//
// Two wars share this map and only one of them is on Rome's mind. This package
// is the other one: Trajan's Parthian war, which strips the garrisons, runs out
// to the Persian Gulf, collapses behind him, and then stops because he does.
// It is what gives the rising its fourteen months, and what takes them away.
//
// The dates are the received ones and several are argued. The conquests are
// placed here as: Nisibis and the Khabur in 115, Adiabene and Ctesiphon in 116,
// the revolt behind the army in the autumn of 116, Hatra in 117.
//
// Sources: Cassius Dio LXVIII.18–33 and LXIX; Eusebius HE IV.2; Malalas XI for
// the date of the earthquake; the Historia Augusta, Hadrian 5–14; Seder Olam
// Rabbah 30 for "the war of Qitos"; Genesis Rabbah 64.

const _warned = new Set();
function warnOnce(key, e) {
  if (_warned.has(key)) return;
  _warned.add(key);
  console.warn('[events_115ce_world] ' + key, e || '');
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
function P(ctx) { return ctx.game.playerTag; }
function isPlayer(ctx, tag) { return P(ctx) === who(ctx, tag); }

function controls(ctx, tag, name) {
  try { return !!ctx.helpers.controls(ctx, tag, name); } catch (e) { warnOnce('controls', e); return false; }
}

function ownedBy(ctx, name, tag) {
  const p = ctx.prov && ctx.prov(name);
  return !!p && !p.impassable && p.owner === who(ctx, tag);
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

function warBetween(ctx, a, b) {
  const x = who(ctx, a);
  const y = who(ctx, b);
  return (ctx.game.wars || []).find((w) => {
    if (!w) return false;
    const att = w.attackers || [];
    const def = w.defenders || [];
    return (att.indexOf(x) >= 0 && def.indexOf(y) >= 0) || (att.indexOf(y) >= 0 && def.indexOf(x) >= 0);
  }) || null;
}

// The standard goes up over ground that is still somebody else's: control, not
// ownership, because all of it is given back in eighteen months.
function occupy(ctx, names, tag, from) {
  for (const n of names) {
    if (from && !from.some((t) => controls(ctx, t, n))) continue;
    ctx.helpers.changeController(ctx, n, tag);
  }
}

// A rising that holds nothing and has nobody in the field is over, whatever the
// provincial register still says. Without this an occupied tag sits on the map
// for twenty years, at war, with no army and no opinions.
function spent(ctx, tag) {
  if (!alive(ctx, tag) || isPlayer(ctx, tag) || !warBetween(ctx, tag, 'ROM')) return false;
  if (ctx.helpers.countControlled(ctx, tag, {}) > 0) return false;
  return ctx.helpers.armiesOf(ctx, tag).reduce((s, a) => s + ((a && a.men) || 0), 0) < 1000;
}

function putDown(ctx, tag) {
  const w = warBetween(ctx, tag, 'ROM');
  if (!w) return;
  const rome = (w.attackers || []).indexOf(who(ctx, 'ROM')) >= 0 ? 'att' : 'def';
  ctx.helpers.endWar(ctx, tag, 'ROM', rome, { keep: () => true });
  const held = who(ctx, tag);
  for (const p of ctx.game.provinces) {
    if (p && !p.impassable && p.owner === held) ctx.helpers.changeOwner(ctx, p.canon || p.name, 'ROM');
  }
}

export const EVENTS_115_WORLD = [

  {
    id: 'ev115w_the_tumult_put_down',
    title: 'The Tumult Put Down',
    worldLabel: 'The rising of Cyrene is destroyed',
    desc: 'A letter has come from the west, by three hands. There is no more Host. The legate went from '
      + 'district to district until there were none left, and what he left in each of them was a '
      + 'granary with a guard on it.\n\n'
      + 'The letter does not give a number. It says that in the villages of the Arsinoite the owners of '
      + 'a good many houses are now entered in the register as "none". It says that at Oxyrhynchus they are '
      + 'going to keep a festival for it, every year.',
    forTag: 'both',
    decider: 'ROM',
    world: true,
    major: true,
    trigger: safeTrigger('tumult', (ctx) => spent(ctx, 'LUK')),
    minYear: 116,
    maxYear: 166,
    aiOption: 0,
    historical: 'Complete by about August 117. Papyri list confiscated Jewish property for years afterwards (CPJ II '
      + '445, 448), and the festival at Oxyrhynchus was still being held in 199/200 (CPJ II 450).',
    options: [{
      label: 'Entered in the register as none',
      tooltip: 'The state of the rising is destroyed, and its provinces return to Rome.',
      effects: guard('tumult', (ctx, h) => {
        putDown(ctx, 'LUK');
        h.setFlag(ctx, 'theHostDestroyed', true);
        h.chronicle(ctx, 'war', 'The rising that began at Cyrene is destroyed. The Jewish communities of Libya and Egypt, four centuries old, are not heard from again for a very long time.');
      }),
    }],
  },
  {
    id: 'ev115w_the_land_put_down',
    title: 'The Land Put Down',
    worldLabel: 'The rising in Judaea is destroyed',
    desc: 'The last place had a wall and a long name. It held for longer than it could have done. The '
      + 'letter that tells us about it is from a man who was not there, and says so, and gives the names '
      + 'of four people who were.\n\n'
      + 'The hills are Rome\'s again. The fields have been leased to a contractor from Syria, who is said '
      + 'to be surprised at how good they are.',
    forTag: 'both',
    decider: 'ROM',
    world: true,
    major: true,
    trigger: safeTrigger('land', (ctx) => spent(ctx, 'JUD')),
    minYear: 116,
    maxYear: 166,
    aiOption: 0,
    historical: 'Betar fell in the summer of 135, on the ninth of Av by tradition (m. Ta\'anit 4:6). In a world where '
      + 'the land rose in 116 there is no such date.',
    options: [{
      label: 'Write down the four names',
      tooltip: 'The state of the rising in Judaea is destroyed, and its provinces return to Rome.',
      effects: guard('land', (ctx, h) => {
        putDown(ctx, 'JUD');
        h.chronicle(ctx, 'war', 'The rising in Judaea is destroyed. The schools move north, to the Galilee, and begin again from memory.');
      }),
    }],
  },
  {
    id: 'ev115w_the_baths_of_cyrene',
    title: 'The Baths of Cyrene',
    worldLabel: 'Hadrian rebuilds Cyrene',
    desc: 'He is paying for all of it: the road down to the harbor, the baths, the basilica, the temple of '
      + 'Hecate. There are not enough people, so he is sending those too; three thousand veterans, with '
      + 'their wives, who have been told that it is green and that it rains.\n\n'
      + 'Each building has a stone on it, to say who restored it, and why it needed restoring. The '
      + 'phrase is the same every time. The mason has cut it so often now that he does it without '
      + 'looking. In the lower town there is a long room with benches round three sides that nobody '
      + 'has asked to have rebuilt.',
    forTag: 'both',
    decider: 'ROM',
    date: { y: 119, m: 5 },
    world: true,
    when: (ctx) => alive(ctx, 'ROM') && ownedBy(ctx, 'Cyrene', 'ROM'),
    aiOption: 0,
    historical: 'The milestone of 118/119 has Hadrian restoring the road "which had been overturned and broken up in '
      + 'the Jewish tumult". The baths, the Caesareum and the temple of Hecate carry the same formula.',
    options: [{
      label: 'The same phrase every time',
      tooltip: 'Rome −150 talents. Cyrene grows a new population of veterans, and loses its ruins.',
      effects: guard('baths', (ctx, h) => {
        h.adjust(ctx, 'ROM', { treasury: -150 });
        h.removeModifier(ctx, 'Cyrene', 'the_terrace_in_ruins');
        h.addProvinceModifier(ctx, 'Cyrene', {
          id: 'the_veterans_of_cyrene', name: 'The Veterans of Cyrene', months: 120, effects: { unrest: -2, taxMult: 1.15 },
        });
        h.chronicle(ctx, 'era', 'Hadrian rebuilds Cyrene and peoples it with veterans. The stones say that it was destroyed in the Jewish tumult, and that is the whole of what the city will remember.');
      }),
    }],
  },

  {
    id: 'ev115w_the_earthquake_at_antioch',
    title: 'The Earthquake at Antioch',
    worldLabel: 'An earthquake destroys Antioch, with the Emperor inside it',
    desc: 'It came with a sound like bellowing, before dawn, while the city was full: soldiers on '
      + 'leave, lawyers, embassies, everybody who wanted something from Trajan and had come to '
      + 'winter near him. The Emperor got out through a window. Some say a very tall man showed '
      + 'him the way. He lived in the hippodrome, in a tent, for days, while the hills went on '
      + 'moving.\n\n'
      + 'They dug out one woman who had fed herself and her baby on her own milk. There were a '
      + 'consul, and a great many people who were not consuls, whom they did not.',
    forTag: 'both',
    decider: 'ROM',
    date: { y: 115, m: 12 },
    world: true,
    aiOption: 0,
    historical: 'Dio LXVIII.24–25, including the tall man and the window. Malalas dates it to 13 December 115; '
      + 'some scholars put it a year earlier. The consul Pedo died in it.',
    options: [{
      label: 'The Emperor sleeps in the hippodrome',
      tooltip: 'Rome −150 talents. Antioch loses 40% of its tax for eight years.',
      effects: guard('quake', (ctx, h) => {
        h.adjust(ctx, 'ROM', { treasury: -150 });
        h.addProvinceModifier(ctx, 'Antioch', {
          id: 'antioch_shaken', name: 'Antioch Shaken', months: 96, effects: { taxMult: 0.6 },
        });
        h.chronicle(ctx, 'era', 'Antioch is destroyed by an earthquake. The Emperor escapes through a window, and the plans for the spring do not change.');
      }),
    }],
  },

  {
    id: 'ev115w_the_boats_on_the_tigris',
    title: 'The Boats on the Tigris',
    worldLabel: 'Trajan bridges the Tigris under fire',
    desc: 'There is no timber on that stretch of the river, so he brought it. The boats were built in '
      + 'the woods by Nisibis, taken apart, carried over the hills on wagons and put together at '
      + 'the water\'s edge under a rain of arrows from the far bank. Some were anchored in '
      + 'midstream with archers on them; others ran up and down pretending to cross in six places '
      + 'at once.\n\n'
      + 'Then they crossed in one. The far bank is Adiabene, whose king keeps the Sabbath. '
      + 'Alexander won a battle a day\'s walk from here, and the Emperor has asked to see the place.',
    forTag: 'both',
    decider: 'ROM',
    date: { y: 116, m: 4 },
    world: true,
    when: (ctx) => alive(ctx, 'ROM') && !isPlayer(ctx, 'ADI'),
    aiOption: 0,
    historical: 'Dio LXVIII.26. He notes that the Romans took all of Adiabene, and that Gaugamela is in it.',
    options: [{
      label: 'The far bank is taken',
      tooltip: 'Rome occupies Assur and Arbela. The house of Adiabene goes into the hills.',
      effects: guard('boats', (ctx, h) => {
        occupy(ctx, ['Assur', 'Arbela'], 'ROM', ['ADI']);
        h.adjust(ctx, 'ADI', { treasury: -60, legitimacy: -10 });
        h.setFlag(ctx, 'tigrisCrossed', true);
        h.chronicle(ctx, 'war', 'Trajan bridges the Tigris and takes Adiabene, the one kingdom in the world whose royal house had chosen to be Jewish.');
      }),
    }],
  },

  {
    id: 'ev115w_the_golden_throne',
    title: 'The Golden Throne',
    worldLabel: 'Ctesiphon falls to Trajan',
    desc: 'He had the fleet dragged overland from one river to the other on rollers, and Ctesiphon '
      + 'opened its gates. The King of Kings had left in a hurry; his daughter had not left, and '
      + 'neither had his throne, which is gold, and which is now on a wagon.\n\n'
      + 'The Senate has voted the Emperor a triumph over as many nations as he likes, because '
      + 'nobody in the Senate can spell the ones he has written down. In Egypt a legion\'s worth of '
      + 'ground is on fire. He has been told. It was the fourth item.',
    forTag: 'both',
    decider: 'ROM',
    date: { y: 116, m: 6 },
    world: true,
    when: (ctx) => alive(ctx, 'ROM') && alive(ctx, 'PAR') && !!warBetween(ctx, 'ROM', 'PAR'),
    aiOption: 0,
    historical: 'Dio LXVIII.28. Osroes\' daughter was taken and sent back by Hadrian; the throne was promised back '
      + 'and never returned. The Senate\'s vote on "as many nations as he pleased" is also Dio\'s.',
    options: [{
      label: 'Parthicus',
      tooltip: 'Rome occupies Seleucia-Ctesiphon, Babylon and Dura-Europos. Rome +300 talents and +10 legitimacy; Parthia −2 stability.',
      effects: guard('throne', (ctx, h) => {
        occupy(ctx, ['Dura-Europos', 'Seleucia-Ctesiphon', 'Babylon'], 'ROM', ['PAR', 'ADI']);
        h.adjust(ctx, 'ROM', { treasury: 300, legitimacy: 10 });
        h.adjust(ctx, 'PAR', { stability: -2, legitimacy: -15 });
        h.setFlag(ctx, 'ctesiphonFell', true);
        h.chronicle(ctx, 'war', 'Ctesiphon opens its gates to Trajan. The golden throne of the Arsacids is loaded onto a wagon.');
      }),
    }],
  },

  {
    id: 'ev115w_if_i_were_still_young',
    title: 'If I Were Still Young',
    worldLabel: 'Trajan stands on the shore of the Persian Gulf',
    desc: 'The river ran out, and there was the sea. A ship was leaving for India. The Emperor watched '
      + 'it go down the channel until it was hull down, and said that he would certainly have '
      + 'crossed over too, if he were still young.\n\n'
      + 'He is sixty-two. He asked a good many questions about India. It is the furthest any of them '
      + 'will ever get, and behind him, all the way back to the Euphrates, they have started killing '
      + 'his garrisons.',
    forTag: 'both',
    decider: 'ROM',
    date: { y: 116, m: 7 },
    world: true,
    when: (ctx) => alive(ctx, 'ROM') && flag(ctx, 'ctesiphonFell'),
    aiOption: 0,
    historical: 'Dio LXVIII.29, where he learns of the revolts at Babylon on the way back, having gone to see the '
      + 'room where Alexander died.',
    options: [{
      label: 'The ship goes out of sight',
      tooltip: 'Charax pays Rome for its friendship: Rome +80 talents, and its opinion of Rome +60.',
      effects: guard('gulf', (ctx, h) => {
        h.adjust(ctx, 'ROM', { treasury: 80 });
        opinion(ctx, 'CHX', 'ROM', 60);
        h.chronicle(ctx, 'era', 'Trajan reaches the Persian Gulf, and turns round.');
      }),
    }],
  },

  {
    id: 'ev115w_everything_taken_rises',
    title: 'Everything He Took',
    worldLabel: 'Mesopotamia rises behind the Emperor',
    desc: 'It happened everywhere at once, which takes either a very good conspiracy or a very bad '
      + 'government. The garrisons were expelled or cut down at Seleucia, at Nisibis, at Edessa. A '
      + 'consular general was killed in the field with his army. Jews were in it, by all accounts, '
      + 'in the cities where they are many; so was everybody else.\n\n'
      + 'He has sent for the Moor, Lusius Quietus, whose horsemen ride without bridles. Our people '
      + 'will have trouble with that name. In their mouths it is going to come out as Qitos.',
    forTag: 'both',
    decider: 'ROM',
    date: { y: 116, m: 10 },
    world: true,
    major: true,
    when: (ctx) => alive(ctx, 'ROM') && !!warBetween(ctx, 'ROM', 'PAR'),
    aiOption: 0,
    historical: 'Dio LXVIII.29–30: Maximus was defeated and killed; Quietus recovered Nisibis and sacked and burned '
      + 'Edessa; Seleucia was taken and burned. Eusebius says Quietus was ordered to clear Mesopotamia of Jews.',
    options: [{
      label: 'Send the Moor',
      tooltip: 'Rome loses its grip on every city it occupies on the two rivers, and −8,000 manpower. Quietus burns Edessa and Seleucia: both lose half their tax for ten years.',
      effects: guard('rises', (ctx, h) => {
        const back = { 'Seleucia-Ctesiphon': 'PAR', 'Babylon': 'PAR', 'Dura-Europos': 'PAR', 'Arbela': 'ADI', 'Assur': 'ADI' };
        for (const n of Object.keys(back)) {
          if (controls(ctx, 'ROM', n) && ownedBy(ctx, n, back[n])) h.changeController(ctx, n, back[n]);
        }
        h.adjust(ctx, 'ROM', { manpower: -8000, warExhaustion: 2 });
        for (const n of ['Edessa', 'Seleucia-Ctesiphon']) {
          h.addProvinceModifier(ctx, n, {
            id: 'burned_by_quietus', name: 'Burned by Quietus', months: 120, effects: { taxMult: 0.5, unrest: 2 },
          });
        }
        if (ownedBy(ctx, 'Nisibis', 'ROM')) {
          h.addProvinceModifier(ctx, 'Nisibis', {
            id: 'nisibis_retaken', name: 'Nisibis Retaken', months: 24, effects: { unrest: 4 },
          });
        }
        h.setFlag(ctx, 'mesopotamiaRose', true);
        h.chronicle(ctx, 'war', 'Mesopotamia rises behind Trajan. Lusius Quietus is sent to put it down, and the communities of the two rivers learn to say Qitos.');
      }),
    }],
  },

  {
    id: 'ev115w_a_king_given_to_the_parthians',
    title: 'A King Given to the Parthians',
    worldLabel: 'Trajan crowns Parthamaspates',
    desc: 'Having found that he cannot govern the country, the Emperor has decided to give it a king. '
      + 'He had a platform put up on the plain outside Ctesiphon, called the Romans and the Parthians '
      + 'together, made a speech about his own achievements and put a diadem on a prince named '
      + 'Parthamaspates, who seemed as surprised as anybody.\n\n'
      + '"A king given to the Parthians", the coin says. The Parthians have two already.',
    forTag: 'both',
    decider: 'ROM',
    date: { y: 117, m: 2 },
    world: true,
    when: (ctx) => alive(ctx, 'ROM') && alive(ctx, 'PAR') && !!warBetween(ctx, 'ROM', 'PAR'),
    aiOption: 0,
    historical: 'Dio LXVIII.30; the coins read REX PARTHIS DATUS. He was driven out within the year, and Hadrian '
      + 'gave him Osrhoene for a while instead.',
    options: [{
      label: 'Rex Parthis Datus',
      tooltip: 'Parthia is left with three kings: −10% morale and +1 unrest for 12 months. Rome +5 legitimacy.',
      effects: guard('datus', (ctx, h) => {
        mod(ctx, 'PAR', 'three_kings', 'Three Kings', { moraleMult: 0.9, unrestAll: 1 }, 12);
        h.adjust(ctx, 'ROM', { legitimacy: 5 });
        h.chronicle(ctx, 'diplomacy', 'Parthamaspates is crowned on a platform outside Ctesiphon. He asks where he is to sleep.');
      }),
    }],
  },

  {
    id: 'ev115w_the_flies_of_hatra',
    title: 'The Flies of Hatra',
    worldLabel: 'Trajan fails to take Hatra',
    desc: 'Hatra is a round town in a desert, sacred to the sun, with no water outside the walls and no '
      + 'fodder and no shade. It is not large. The Emperor rode past it himself, having taken off '
      + 'the purple so as not to be recognized; they recognized the white hair, and killed the '
      + 'trooper beside him.\n\n'
      + 'There was thunder whenever the legions attacked. There were flies in the food and in the '
      + 'drink. He has gone away from it, and shortly afterwards he began to be ill.',
    forTag: 'both',
    decider: 'ROM',
    date: { y: 117, m: 5 },
    world: true,
    when: (ctx) => alive(ctx, 'ROM') && !!warBetween(ctx, 'ROM', 'PAR'),
    aiOption: 0,
    historical: 'Dio LXVIII.31, flies included.',
    options: [{
      label: 'The siege is raised',
      tooltip: 'Rome −5,000 manpower, −5 legitimacy and +2 war exhaustion.',
      effects: guard('hatra', (ctx, h) => {
        h.adjust(ctx, 'ROM', { manpower: -5000, legitimacy: -5, warExhaustion: 2 });
        h.chronicle(ctx, 'war', 'Trajan goes away from Hatra. The Hatrenes put up an inscription about the sun.');
      }),
    }],
  },

  {
    id: 'ev115w_qitos_comes_to_judaea',
    title: 'Qitos Comes to Judaea',
    worldLabel: 'Lusius Quietus is made governor of Judaea',
    desc: 'For services in Mesopotamia he has been given a consulship and a province. The province is '
      + 'ours. He has brought his horsemen and a second legion with him, which is one legion more than '
      + 'the province has ever needed, and nobody has explained what they are for.\n\n'
      + 'The sages have noticed. In this war, they have ruled, a bridegroom shall not wear a crown, '
      + 'nor a bride go through the streets in a litter. They do not say which war. Everybody in '
      + 'the land knows its name.',
    forTag: 'both',
    decider: 'ROM',
    date: { y: 117, m: 6 },
    world: true,
    when: (ctx) => alive(ctx, 'ROM') && ['Caesarea Maritima', 'Ptolemais', 'Antioch'].some((n) => controls(ctx, 'ROM', n)),
    aiOption: 0,
    historical: 'Dio LXVIII.32; Eusebius HE IV.2.5; the "war of Qitos" (most editions misprint Titus) is in m. Sotah '
      + '9:14 and Seder Olam Rabbah 30. A second legion in Judaea from about 117 is argued from milestones.',
    options: [{
      label: 'The horsemen ride without bridles',
      tooltip: 'Quietus arrives on the coast with 4,000 foot and 4,000 horse. Unrest in Jerusalem, Lydda and Sepphoris +2 for 36 months where Rome holds them.',
      effects: guard('qitos', (ctx, h) => {
        const at = ['Caesarea Maritima', 'Ptolemais', 'Antioch'].find((n) => controls(ctx, 'ROM', n));
        if (at) {
          h.spawnArmy(ctx, 'ROM', at, {
            inf: 4, cav: 4, name: 'The Army of Quietus',
            general: { name: 'Lusius Quietus', fire: 2, shock: 5, maneuver: 5 },
          });
        }
        for (const n of ['Jerusalem', 'Lydda', 'Sepphoris']) {
          if (!controls(ctx, 'ROM', n)) continue;
          h.addProvinceModifier(ctx, n, {
            id: 'the_year_of_qitos', name: 'The Year of Qitos', months: 36, effects: { unrest: 2 },
          });
        }
        h.chronicle(ctx, 'war', 'Lusius Quietus is governor of Judaea. The sages forbid the crowns of bridegrooms, and do not say why.');
      }),
    }],
  },

  {
    id: 'ev115w_trajan_dies_at_selinus',
    title: 'Selinus',
    worldLabel: 'Trajan dies in Cilicia; Hadrian is emperor',
    desc: 'He was being taken home by sea, swollen and half paralyzed and certain he had been poisoned, '
      + 'and they put in at a small port called Selinus, and he died in it. He had been going to '
      + 'name an heir. His wife says that he did. The letter to the Senate says so too, and is in '
      + 'her handwriting.\n\n'
      + 'It is Hadrian, who has the army of Syria. He has a beard, reads Greek for pleasure, and is '
      + 'said to have opened the map of the East on the first morning and looked at it for some time.',
    forTag: 'both',
    decider: 'ROM',
    date: { y: 117, m: 8 },
    world: true,
    major: true,
    when: (ctx) => alive(ctx, 'ROM'),
    aiOption: 0,
    historical: 'Dio LXVIII.33 and LXIX.1, who had it from his father, once governor of Cilicia, that the adoption '
      + 'was Plotina\'s work and that she signed the letters.',
    options: [{
      label: 'In her handwriting',
      tooltip: 'Hadrian becomes Emperor. The army comes home from the Tigris: Rome\'s remaining passivity ends, +12,000 manpower, −10 legitimacy.',
      effects: guard('selinus', (ctx, h) => {
        h.setRuler(ctx, 'ROM', { name: 'Hadrian', title: 'Emperor', gov: 5, infl: 4, mar: 3, age: 41 });
        h.removeModifier(ctx, 'ROM', 'the_legions_are_on_the_tigris');
        h.adjust(ctx, 'ROM', { manpower: 12000, legitimacy: -10 });
        h.setFlag(ctx, 'hadrianEmperor', true);
        h.chronicle(ctx, 'era', 'Trajan dies at Selinus. Hadrian is emperor by a letter in the Empress\'s hand.');
      }),
    }],
  },

  {
    id: 'ev115w_the_provinces_given_back',
    title: 'The Provinces Given Back',
    worldLabel: 'Hadrian abandons Armenia, Mesopotamia and Assyria',
    desc: 'He quoted Cato. The Macedonians, Cato said, should be free, because they could not be '
      + 'protected. On that principle everything beyond the Euphrates and the Tigris has been handed '
      + 'back in one letter: three provinces, two years old, one of which nobody at Rome could have '
      + 'found.\n\n'
      + 'The veterans watched the milestones go by again in the other order. It is said that '
      + 'Hadrian wept, or that he ought to have. What he did was to count the legions this gave him, '
      + 'and ask where else they might be needed.',
    forTag: 'both',
    decider: 'ROM',
    date: { y: 117, m: 10 },
    world: true,
    major: true,
    when: (ctx) => alive(ctx, 'ROM') && alive(ctx, 'PAR'),
    aiOption: 0,
    historical: 'Historia Augusta, Hadrian 5.3; Eutropius VIII.6. Armenia went back to being a client kingdom. Who '
      + 'held Nisibis afterwards is unclear; giving it to Adiabene, which had it before, is the game\'s choice.',
    options: [{
      label: 'Cato\'s principle',
      tooltip: 'The Parthian war ends on its old frontiers. Nisibis returns to Adiabene, with the magazines the army left behind (+250 talents), and Singara goes to Parthia; Armenia is a kingdom again, and Rome\'s client. Rome −10 legitimacy.',
      effects: guard('cato', (ctx, h) => {
        h.endWar(ctx, 'ROM', 'PAR', null);
        if (alive(ctx, 'ADI') && ownedBy(ctx, 'Nisibis', 'ROM')) h.changeOwner(ctx, 'Nisibis', 'ADI');
        // The army left its magazines behind, and somebody has to sell them.
        if (alive(ctx, 'ADI')) h.adjust(ctx, 'ADI', { treasury: 250 });
        if (ownedBy(ctx, 'Singara', 'ROM')) h.changeOwner(ctx, 'Singara', alive(ctx, 'ADI') && isPlayer(ctx, 'ADI') && controls(ctx, 'ADI', 'Singara') ? 'ADI' : 'PAR');
        const lands = ['Tigranocerta', 'Sophene', 'Amida'].filter((n) => ownedBy(ctx, n, 'ROM'));
        if (lands.length && !ctx.game.tags.ARM) {
          const born = h.secedeTag(ctx, 'ROM', 'ARM', {
            provinces: lands, share: 0.02, stability: 1, legitimacy: 50, opinion: 60,
            ruler: { name: 'Vologases', title: 'King', gov: 3, infl: 3, mar: 2, age: 35 },
            chronicle: 'Armenia is a kingdom again, after three years as a province.',
          });
          if (born && ctx.game.tags.ARM) ctx.game.tags.ARM.overlord = who(ctx, 'ROM');
        }
        h.adjust(ctx, 'ROM', { legitimacy: -10, manpower: 6000 });
        h.setFlag(ctx, 'theEastGivenBack', true);
        h.chronicle(ctx, 'peace', 'Hadrian gives back everything beyond the rivers. The Parthian war ends where it started, less Trajan.');
      }),
    }],
  },

  {
    id: 'ev115w_the_four_consulars',
    title: 'The Four Consulars',
    worldLabel: 'Four of Trajan\'s generals are put to death; Quietus among them',
    desc: 'Four men who had been consul are dead, on the vote of the Senate, for a plot that the Senate '
      + 'had heard about that morning. One was killed at Tarracina and one at Baiae; one at '
      + 'Faventia; and one, on a road somewhere, on his way home to Mauretania, was Lusius '
      + 'Quietus.\n\n'
      + 'The Emperor says he never ordered it. He has sworn that he will never put a senator to '
      + 'death again. In several cities where his name is pronounced Qitos there was some singing, '
      + 'which the elders stopped.',
    forTag: 'both',
    decider: 'ROM',
    date: { y: 118, m: 7 },
    world: true,
    when: (ctx) => alive(ctx, 'ROM') && flag(ctx, 'hadrianEmperor'),
    aiOption: 0,
    historical: 'Historia Augusta, Hadrian 7; Dio LXIX.2. Hadrian blamed his guardian Attianus.',
    options: [{
      label: 'On a road somewhere',
      tooltip: 'Rome −10 legitimacy and −1 stability. Quietus is dead, and his army has lost its general.',
      effects: guard('consulars', (ctx, h) => {
        h.killGeneral(ctx, 'ROM', 'Lusius Quietus');
        h.adjust(ctx, 'ROM', { legitimacy: -10, stability: -1 });
        h.chronicle(ctx, 'era', 'Lusius Quietus is killed on the road home. The war will keep his name, slightly misspelled, for as long as anybody studies Mishnah.');
      }),
    }],
  },

  {
    id: 'ev115w_the_wall_in_britain',
    title: 'The Wall',
    worldLabel: 'Hadrian orders a wall across Britain',
    desc: 'He has been travelling for a year and has reached the end of the Empire, which turns out to be '
      + 'a hill with sheep on it. He has ordered a wall there, from one sea to the other, eighty '
      + 'miles long. There is a precedent for walls. There is no precedent for an emperor who '
      + 'announces, in stone, that this is far enough.\n\n'
      + 'Every court on every border has heard about it, and is trying to decide whether to be '
      + 'relieved or insulted.',
    forTag: 'both',
    decider: 'ROM',
    date: { y: 122, m: 7 },
    world: true,
    when: (ctx) => alive(ctx, 'ROM'),
    aiOption: 0,
    historical: 'Historia Augusta, Hadrian 11.2: "he was the first to build a wall, eighty miles long, to separate '
      + 'the barbarians from the Romans."',
    options: [{
      label: 'This is far enough',
      tooltip: 'Rome for ten years: "Far Enough" (+10% income, −0.5 unrest, and it seeks no new wars).',
      effects: guard('wall', (ctx, h) => {
        mod(ctx, 'ROM', 'far_enough', 'Far Enough', { incomeMult: 1.1, unrestAll: -0.5, noOpportunisticWars: true }, 120);
        h.chronicle(ctx, 'era', 'Hadrian builds a wall across Britain, and the Empire has, for the first time, an edge.');
      }),
    }],
  },

  {
    id: 'ev115w_the_meeting_on_the_euphrates',
    title: 'The Meeting on the Euphrates',
    worldLabel: 'Hadrian and the King of Kings make peace in person',
    desc: 'There were rumors of another war, and so he went to see. The two of them met on the river, '
      + 'with their interpreters, and talked, and the war did not take place. It is hard to convey '
      + 'to anybody under thirty how odd this is.\n\n'
      + 'The daughter who was captured at Ctesiphon has been sent home to her father. The golden '
      + 'throne is mentioned. The Emperor says that he will look into the throne.',
    forTag: 'both',
    decider: 'ROM',
    date: { y: 123, m: 6 },
    world: true,
    when: (ctx) => alive(ctx, 'ROM') && alive(ctx, 'PAR') && !warBetween(ctx, 'ROM', 'PAR'),
    aiOption: 0,
    historical: 'Historia Augusta, Hadrian 12.8 and 13.8. The throne was asked for again under Antoninus, and refused.',
    options: [{
      label: 'He will look into the throne',
      tooltip: 'Rome and Parthia: opinions +60 both ways, and +5% trade for each for 15 years.',
      effects: guard('meeting', (ctx, h) => {
        opinion(ctx, 'ROM', 'PAR', 60);
        opinion(ctx, 'PAR', 'ROM', 60);
        for (const t of ['ROM', 'PAR']) mod(ctx, t, 'the_euphrates_quiet', 'The Euphrates Quiet', { tradeMult: 1.05 }, 180);
        h.chronicle(ctx, 'diplomacy', 'Hadrian and the King of Kings settle a war by meeting. Neither historian who mentions it can find anything to describe.');
      }),
    }],
  },

  {
    id: 'ev115w_aelia_capitolina',
    title: 'Aelia Capitolina',
    worldLabel: 'Hadrian founds a colony on the ruins of Jerusalem',
    desc: 'The Emperor has been to see Jerusalem. He found a camp, some kilns, seven poor synagogues and '
      + 'a very good site, and is a man who cannot see a very good site without founding something. '
      + 'It is to be called Aelia, after his family, and Capitolina, after the god of the '
      + 'Capitol.\n\n'
      + 'He is genuinely puzzled by the way people look at him. He has been restoring cities all '
      + 'round the Mediterranean for thirteen years, and in all the others they put up a statue.',
    forTag: 'both',
    decider: 'ROM',
    date: { y: 130, m: 6 },
    world: true,
    major: true,
    when: (ctx) => alive(ctx, 'ROM') && controls(ctx, 'ROM', 'Jerusalem') && !alive(ctx, 'JUD'),
    aiOption: 0,
    historical: 'Dio LXIX.12 makes the colony the cause of the Bar Kokhba revolt. Epiphanius counts the seven '
      + 'synagogues. Coins of Aelia found with coins of the revolt show the founding came first.',
    options: [{
      label: 'A very good site',
      tooltip: 'Jerusalem, Hebron, Lydda and Emmaus: +4 unrest for 48 months where Rome holds them.',
      effects: guard('aelia', (ctx, h) => {
        for (const n of ['Jerusalem', 'Hebron', 'Lydda', 'Emmaus']) {
          if (!controls(ctx, 'ROM', n)) continue;
          h.addProvinceModifier(ctx, n, {
            id: 'the_plough_on_the_mount', name: 'The Plough on the Mount', months: 48, effects: { unrest: 4 },
          });
        }
        h.setFlag(ctx, 'aeliaFounded', true);
        h.chronicle(ctx, 'era', 'Hadrian orders a Roman colony on the site of Jerusalem. He expects to be thanked.');
      }),
    }],
  },

  // The next war, for whoever is still here to watch it. It rises only in a
  // world where the land stayed Roman: a Judaea that rose in 116, or that the
  // Host reached, has already had this argument.
  {
    id: 'ev115w_the_son_of_the_star',
    title: 'The Son of the Star',
    worldLabel: 'Judaea rises under Shimon bar Kosiba',
    desc: 'They have been digging for two years: rooms under the villages, with cisterns and turnings, '
      + 'and nobody told the Romans, who had remarked that the Jews were making very poor armor '
      + 'lately and sent it back. Now everybody has come up at once.\n\n'
      + 'The man\'s name is Shimon bar Kosiba. Rabbi Akiva has looked at him and quoted Balaam: '
      + '"There shall come a star out of Jacob." Another sage has told Akiva that grass will grow '
      + 'through his cheeks first. A letter has reached us, four lines long. He does not ask '
      + 'nicely.',
    forTag: 'player',
    date: { y: 132, m: 5 },
    world: true,
    major: true,
    when: (ctx) => alive(ctx, 'ROM') && controls(ctx, 'ROM', 'Jerusalem') && !ctx.game.tags.JUD,
    aiOption: 1,
    historical: 'Dio LXIX.12–14, including the armor made badly on purpose; y. Ta\'anit 4:8 for Akiva and Yohanan ben '
      + 'Torta. Bar Kosiba\'s surviving letters are indeed short, and not polite.',
    options: [
      {
        label: 'Send men. We remember 117',
        tooltip: 'Judaea rises against Rome with 14,000 men, and is allied to you. −100 talents, −4,000 manpower; +15 legitimacy. Rome\'s opinion of you −80.',
        effects: guard('star:0', (ctx, h) => {
          if (raiseTheStar(ctx)) {
            const jud = ctx.game.tags.JUD;
            const me = ctx.game.tags[P(ctx)];
            jud.allies = Array.isArray(jud.allies) ? jud.allies : [];
            me.allies = Array.isArray(me.allies) ? me.allies : [];
            if (jud.allies.indexOf(P(ctx)) < 0) jud.allies.push(P(ctx));
            if (me.allies.indexOf('JUD') < 0) me.allies.push('JUD');
            opinion(ctx, 'JUD', P(ctx), 150);
          }
          h.adjust(ctx, P(ctx), { treasury: -100, manpower: -4000, legitimacy: 15 });
          opinion(ctx, 'ROM', P(ctx), -80);
          h.chronicle(ctx, 'war', 'Judaea rises under Bar Kosiba, and this time somebody comes.');
        }),
      },
      {
        label: 'Send the silver, and keep the border',
        tooltip: 'Judaea rises against Rome with 14,000 men. −120 talents, +25 influence points; Judaea\'s opinion of you +60.',
        effects: guard('star:1', (ctx, h) => {
          raiseTheStar(ctx);
          opinion(ctx, 'JUD', P(ctx), 60);
          h.adjust(ctx, P(ctx), { treasury: -120, infl: 25 });
          h.chronicle(ctx, 'war', 'Judaea rises under Bar Kosiba. We send money, and he writes back that he had asked for men.');
        }),
      },
    ],
  },

  {
    id: 'ev115w_severus_from_britain',
    title: 'Severus From Britain',
    worldLabel: 'Rome sends for Julius Severus',
    desc: 'The Emperor has sent for the best general he has, and the best general he has was in Britain, '
      + 'which tells you how it is going. Severus does not offer battle. He looked at the country '
      + 'and the numbers and the state of the other side\'s nerves, and began closing it off, one '
      + 'valley at a time, like a man shutting the doors in a house.\n\n'
      + 'The Emperor has left out the usual opening when he writes to the Senate. It goes: "If you '
      + 'and your children are in health, it is well. I and the legions are in health."',
    forTag: 'both',
    decider: 'ROM',
    date: { y: 133, m: 9 },
    world: true,
    when: (ctx) => alive(ctx, 'ROM') && flag(ctx, 'theStarRose') && alive(ctx, 'JUD'),
    aiOption: 0,
    historical: 'Dio LXIX.13–14, who gives the omitted formula and the arithmetic: fifty forts and nine hundred and '
      + 'eighty-five villages destroyed.',
    options: [{
      label: 'One valley at a time',
      tooltip: 'Severus lands in the north with 14,000 foot and 3,000 horse. Rome +3 war exhaustion.',
      effects: guard('severus', (ctx, h) => {
        const at = ['Caesarea Maritima', 'Ptolemais', 'Antioch'].find((n) => controls(ctx, 'ROM', n));
        if (at) {
          h.spawnArmy(ctx, 'ROM', at, {
            inf: 14, cav: 3, name: 'The Army of Severus',
            general: { name: 'Julius Severus', fire: 3, shock: 4, maneuver: 4 },
          });
        }
        h.adjust(ctx, 'ROM', { warExhaustion: 3 });
        h.chronicle(ctx, 'war', 'Julius Severus is brought from Britain to Judaea. The Emperor\'s letter to the Senate leaves out that the army is well.');
      }),
    }],
  },

  {
    id: 'ev115w_animula_vagula',
    title: 'Little Soul, Little Wanderer',
    worldLabel: 'Hadrian dies at Baiae',
    desc: 'He had wanted to die for some time, and could get nobody to help him. In the end it was the '
      + 'heart. He wrote a poem to his own soul, five lines long, asking it where it thought it was '
      + 'going, without its clothes on, in the cold. It is a good poem. Nobody had expected that.\n\n'
      + 'He is the emperor who gave the East back, and walled the Empire in, and came to look at '
      + 'Jerusalem. Our people, when they write his name, put three words after it. The words are: '
      + '"may his bones rot".',
    forTag: 'both',
    decider: 'ROM',
    date: { y: 138, m: 7 },
    world: true,
    major: true,
    when: (ctx) => alive(ctx, 'ROM'),
    aiOption: 0,
    historical: 'Historia Augusta, Hadrian 24–25, with the poem; the curse is in Genesis Rabbah 78:1 and elsewhere. '
      + 'Antoninus Pius succeeded, and let the Jews circumcise their sons.',
    options: [{
      label: 'Where it thought it was going',
      tooltip: 'Antoninus Pius becomes Emperor: Rome +1 stability and +15 legitimacy, and for 22 years "The Man Who Never Left Italy": it seeks no new wars.',
      effects: guard('animula', (ctx, h) => {
        h.setRuler(ctx, 'ROM', { name: 'Antoninus Pius', title: 'Emperor', gov: 5, infl: 4, mar: 1, age: 51 });
        h.adjust(ctx, 'ROM', { stability: 1, legitimacy: 15 });
        mod(ctx, 'ROM', 'the_man_who_never_left_italy', 'The Man Who Never Left Italy', { noOpportunisticWars: true }, 264);
        h.chronicle(ctx, 'era', 'Hadrian dies at Baiae, having written five lines to his soul. It is the last thing anybody will remember him for in Rome, and nowhere near the first in Judaea.');
      }),
    }],
  },
];

function raiseTheStar(ctx) {
  const h = ctx.helpers;
  const ground = ['Jerusalem', 'Hebron', 'Emmaus', 'Lydda', 'Jericho', 'Adora', 'Engaddi']
    .filter((n) => ownedBy(ctx, n, 'ROM'));
  if (!ground.length) return false;
  const born = h.secedeTag(ctx, 'ROM', 'JUD', {
    provinces: ground, share: 0.03, stability: 1, legitimacy: 70, opinion: -200,
    ruler: { name: 'Shimon bar Kosiba', title: 'Nasi of Israel', gov: 3, infl: 2, mar: 5, age: 40 },
    heir: null,
    chronicle: 'Judaea rises under Shimon bar Kosiba.',
  });
  if (!born) return false;
  h.declareWar(ctx, 'JUD', 'ROM', 'The War of Bar Kosiba');
  const w = warBetween(ctx, 'JUD', 'ROM');
  if (w) { w.noNegotiation = true; w.independenceSide = 'att'; }
  mod(ctx, 'JUD', 'the_rooms_under_the_villages', 'The Rooms Under the Villages', { moraleMult: 1.15, maintMult: 0.6 }, 30);
  h.spawnArmy(ctx, 'JUD', ground[0], {
    inf: 9, name: 'The Army of the Nasi',
    general: { name: 'Shimon bar Kosiba', fire: 3, shock: 5, maneuver: 4 },
  });
  h.spawnArmy(ctx, 'JUD', ground[1] || ground[0], { inf: 5, name: 'The Men From Underground' });
  h.setFlag(ctx, 'theStarRose', true);
  return true;
}
