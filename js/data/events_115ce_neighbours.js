// Judaea Universalis — the other side of the line: 116–137 CE (SPEC §320).
// Content package. Zero imports; every effect runs through ctx.helpers.
//
// Who lives along this war's edges, from the Garamantes of the deep Sahara to
// the Alans beyond the Caucasus, and what each of them offers a small Jewish
// court that has just become interesting. Both chairs of the chapter read these
// cards, so each is written to be true at Cyrene and at Arbela.
//
// Sources: Cassius Dio LXVIII–LXIX; Arrian's Periplus and his Order of Battle
// Against the Alans; the Lambaesis inscription of Hadrian's speeches (ILS 2487);
// the Babatha archive; the Palmyrene caravan inscriptions; the Periplus of the
// Erythraean Sea; Pausanias on Athens; the Rabatak inscription for Kanishka.

const _warned = new Set();
function warnOnce(key, e) {
  if (_warned.has(key)) return;
  _warned.add(key);
  console.warn('[events_115ce_neighbours] ' + key, e || '');
}

function guard(key, fn) {
  return function (ctx) {
    try { fn(ctx, ctx.helpers); } catch (e) { warnOnce('effects:' + key, e); }
  };
}

function P(ctx) { return ctx.game.playerTag; }

function mod(ctx, id, name, effects, months) {
  ctx.helpers.addTagModifier(ctx, P(ctx), {
    id, name, months: Number.isFinite(months) ? months : -1, effects,
  });
}

export const EVENTS_115_NEIGHBOURS = [

  {
    id: 'ev115n_the_people_behind_the_desert',
    title: 'The People Behind the Desert',
    desc: 'The Garamantes live where the map stops. They drive four horses at a time across country '
      + 'where a Roman column dies in a week, and they grow wheat out there by means that they decline '
      + 'to discuss.\n\n'
      + 'An envoy has come up out of the sand with ivory, and red stones, and a proposition. They have '
      + 'always sold to the Romans on the coast. This year the Romans are not on the coast. He would '
      + 'like to know who one sells to now, and whether that person has salt.',
    forTag: 'player',
    date: { y: 116, m: 4 },
    aiOption: 0,
    historical: 'The wheat was grown on foggaras, hundreds of miles of tunneled water channel in the Fezzan. The '
      + 'four-horse chariots are in Herodotus IV.183.',
    options: [
      {
        label: 'That person has salt',
        tooltip: '−40 talents: "The Road South" (+8% trade) for twenty years.',
        effects: guard('garamantes:0', (ctx, h) => {
          h.adjust(ctx, P(ctx), { treasury: -40 });
          mod(ctx, 'the_road_south', 'The Road South', { tradeMult: 1.08 }, 240);
          h.chronicle(ctx, 'diplomacy', 'Salt goes south to the Garamantes, and ivory comes north, by a road neither side will draw for the other.');
        }),
      },
      {
        label: 'Ask how they grow the wheat',
        tooltip: '−30 influence points: "Water From Under the Sand" (+6% growth) permanently.',
        effects: guard('garamantes:1', (ctx, h) => {
          h.adjust(ctx, P(ctx), { infl: -30 });
          mod(ctx, 'water_from_under_the_sand', 'Water From Under the Sand', { growthMult: 1.06 });
          h.chronicle(ctx, 'era', 'A Garamantian who has quarrelled with his uncle shows our people how to dig a water tunnel. It is mostly a matter of not stopping.');
        }),
      },
    ],
  },
  {
    id: 'ev115n_the_caravan_tribunes',
    title: 'The Leaders of the Caravans',
    desc: 'Palmyra puts up statues to people who bring caravans home. It has a street of them. The one who '
      + 'has come to see us has two already, and is hoping for a third: he would like to move four '
      + 'hundred camels of silk past two armies and through a rebellion.\n\n'
      + 'He is not asking for protection. He has archers. He wants a letter, with a seal on it, saying '
      + 'that we have never seen him. He is getting one from everybody.',
    forTag: 'player',
    date: { y: 117, m: 4 },
    aiOption: 0,
    historical: 'Palmyrene inscriptions thank caravan leaders by name for bringing men home "at their own expense" '
      + 'through trouble; the series runs from the 10s BCE to the 260s CE, through Trajan\'s war.',
    options: [
      {
        label: 'We have never seen him',
        tooltip: '+90 talents, +10 influence points.',
        effects: guard('palmyra:0', (ctx, h) => {
          h.adjust(ctx, P(ctx), { treasury: 90, infl: 10 });
          h.chronicle(ctx, 'diplomacy', 'Four hundred camels that nobody saw go past, in good order, for most of a day.');
        }),
      },
      {
        label: 'We will see him every year, at a reduced rate',
        tooltip: '−30 talents: "The Third Statue" (+6% trade and +3% income) for twenty years.',
        effects: guard('palmyra:1', (ctx, h) => {
          h.adjust(ctx, P(ctx), { treasury: -30 });
          mod(ctx, 'the_third_statue', 'The Third Statue', { tradeMult: 1.06, incomeMult: 1.03 }, 240);
          h.chronicle(ctx, 'diplomacy', 'A standing arrangement is made with Palmyra. The third statue is said to be a very good likeness.');
        }),
      },
    ],
  },
  {
    id: 'ev115n_the_province_of_arabia',
    title: 'The Province of Arabia',
    desc: 'It used to be the kingdom of the Nabataeans. It has been a province for thirteen years, and has a '
      + 'road, which was finished on time, from Bostra to the Red Sea, straight as a rule. The people '
      + 'there say "the king\'s road", still, out of politeness to the dead.\n\n'
      + 'There are Jewish farmers at the south end of the Dead Sea, growing dates under the new '
      + 'government. One of them has sent to ask our court for a copy of a marriage contract. She has '
      + 'been widowed once, and has a lawyer, and is keeping everything.',
    forTag: 'player',
    date: { y: 119, m: 10 },
    aiOption: 1,
    historical: 'Arabia was annexed in 106; the Via Nova Traiana was complete by 114. Babatha of Mahoza kept thirty-five '
      + 'documents, dated 94 to 132, and hid them in a cave in the Judaean desert, where they were found in 1961.',
    options: [
      {
        label: 'Send a clerk down that road, to count the dates',
        tooltip: '−30 talents: "The Date Merchants of Mahoza" (+5% trade, +3% income) for fifteen years.',
        effects: guard('arabia:0', (ctx, h) => {
          h.adjust(ctx, P(ctx), { treasury: -30 });
          mod(ctx, 'the_date_merchants_of_mahoza', 'The Date Merchants of Mahoza', { tradeMult: 1.05, incomeMult: 1.03 }, 180);
          h.chronicle(ctx, 'diplomacy', 'Dates from the south end of the Dead Sea are sold in our markets. They have been taxed by Rome, and taste of it.');
        }),
      },
      {
        label: 'Send her the copy, and ask what else she has',
        tooltip: '+30 governance points, +10 influence points: she has everything.',
        effects: guard('arabia:1', (ctx, h) => {
          h.adjust(ctx, P(ctx), { gov: 30, infl: 10 });
          h.chronicle(ctx, 'era', 'A widow named Babatha is sent a copy of her own marriage contract. She writes back pointing out an error in it.');
        }),
      },
    ],
  },
  {
    id: 'ev115n_the_queens_of_meroe',
    title: 'The Kings of the Two Lands',
    desc: 'Above the cataracts there is a kingdom that never stopped being Egypt. It has pharaohs, and '
      + 'pyramids, small steep ones, which it is still building. Its kings write their names in rings and '
      + 'call themselves lords of the Two Lands, and have not held either one for seven hundred '
      + 'years.\n\n'
      + 'Their ambassador is bringing gold to the temple at Philae, as he does. He has come out of his '
      + 'way to look at us. He says that he has never before seen a people older than his that was doing '
      + 'something new.',
    forTag: 'player',
    date: { y: 121, m: 2 },
    aiOption: 0,
    historical: 'Meroë kept envoys at Philae well into the third century. Pyramid burials went on there until about 350.',
    options: [
      {
        label: 'Give him a seat of honor and buy the iron',
        tooltip: '−50 talents: "Iron From Meroë" (+4% morale and +4% manpower) for fifteen years.',
        effects: guard('meroe:0', (ctx, h) => {
          h.adjust(ctx, P(ctx), { treasury: -50 });
          mod(ctx, 'iron_from_meroe', 'Iron From Meroë', { moraleMult: 1.04, manpowerMult: 1.04 }, 180);
          h.chronicle(ctx, 'diplomacy', 'Meroë sends iron, by a very long way round, wrapped as something else.');
        }),
      },
      {
        label: 'Ask him how one stays that long',
        tooltip: '+25 influence points, +25 governance points.',
        effects: guard('meroe:1', (ctx, h) => {
          h.adjust(ctx, P(ctx), { infl: 25, gov: 25 });
          h.chronicle(ctx, 'diplomacy', 'The ambassador of Meroë is asked how a kingdom lasts. One moves upriver, he says, and does not stop doing the ceremonies.');
        }),
      },
    ],
  },
  {
    id: 'ev115n_the_philosopher_king_at_athens',
    title: 'The Philosopher at Athens',
    desc: 'Hadrian is at Athens, being happy. He has been initiated at Eleusis; he has judged the games, '
      + 'in Greek dress; he has found the temple of Zeus that a tyrant began six hundred and fifty years '
      + 'ago and nobody could afford to finish, and he is going to finish it.\n\n'
      + 'A Christian named Quadratus has handed him a book explaining that Christians are harmless. It '
      + 'seems to have been well received. This has given several people here the idea of handing him a '
      + 'book.',
    forTag: 'player',
    date: { y: 124, m: 10 },
    aiOption: 1,
    historical: 'Eusebius HE IV.3 quotes a sentence of Quadratus. The Olympieion was dedicated in 131/2. No Jewish '
      + 'address to Hadrian survives, though the Midrash has him arguing with Rabbi Joshua about nearly everything.',
    options: [
      {
        label: 'Hand him a book',
        tooltip: '−40 influence points, −30 talents: "The Address to Hadrian" (+0.15 legitimacy a month and +4% trade) for fifteen years.',
        effects: guard('athens:0', (ctx, h) => {
          h.adjust(ctx, P(ctx), { infl: -40, treasury: -30 });
          mod(ctx, 'the_address_to_hadrian', 'The Address to Hadrian', { legitimacyAdd: 0.15, tradeMult: 1.04 }, 180);
          h.chronicle(ctx, 'diplomacy', 'The Emperor is handed a book about us. He reads it on the road, and writes "but why the pigs?" in the margin.');
        }),
      },
      {
        label: 'Send Joshua, who is funnier',
        tooltip: '+35 influence points, +5 legitimacy.',
        effects: guard('athens:1', (ctx, h) => {
          h.adjust(ctx, P(ctx), { infl: 35, legitimacy: 5 });
          h.chronicle(ctx, 'diplomacy', 'Rabbi Joshua is asked by the Emperor to show him his God. Look at the sun, says Joshua. I can\'t, says Hadrian. That, says Joshua, is a servant.');
        }),
      },
    ],
  },
  {
    id: 'ev115n_the_round_city_of_the_sun',
    title: 'The Round City of the Sun',
    desc: 'Hatra has become rich on having not been taken. Pilgrims come to see the wall. Its lords have '
      + 'started calling themselves something close to king, and there is a new temple, very large, to a '
      + 'god who had the sense to send flies.\n\n'
      + 'They would like it to be understood that the thing can be done. They will send anyone who asks '
      + 'an engineer who will explain about the ditch, and the double wall, and the burning naphtha '
      + 'in pots. There is a fee.',
    forTag: 'player',
    date: { y: 126, m: 9 },
    aiOption: 0,
    historical: 'Hatra held out against Trajan in 117 and against Septimius Severus twice, in 198 and about 200; Dio and '
      + 'Herodian both describe the naphtha and the pots of insects.',
    options: [
      {
        label: 'Pay the fee',
        tooltip: '−80 talents: "The Double Wall" (+1 fort defence) permanently.',
        effects: guard('hatra:0', (ctx, h) => {
          h.adjust(ctx, P(ctx), { treasury: -80 });
          mod(ctx, 'the_double_wall', 'The Double Wall', { fortDefBonus: 1 });
          h.chronicle(ctx, 'war', 'An engineer from Hatra walks round our walls with his hands behind his back, making a small noise at intervals.');
        }),
      },
      {
        label: 'Buy only the naphtha',
        tooltip: '−30 talents: +25 martial points and "Fire in Pots" (+1 siege) for ten years.',
        effects: guard('hatra:1', (ctx, h) => {
          h.adjust(ctx, P(ctx), { treasury: -30, mar: 25 });
          mod(ctx, 'fire_in_pots', 'Fire in Pots', { siegeBonus: 1 }, 120);
          h.chronicle(ctx, 'war', 'A quantity of black oil is bought from Hatra, and one barn is lost learning what it is.');
        }),
      },
    ],
  },
  {
    id: 'ev115n_the_speech_at_lambaesis',
    title: 'The Speech at Lambaesis',
    desc: 'He came to Africa to watch the army drill, and it rained the day he landed, after five years '
      + 'without any, so that Africa adores him. Then he sat on a horse at Lambaesis in the July sun and '
      + 'marked the Third Augusta, unit by unit, like a schoolmaster.\n\n'
      + 'We have a copy. It has been cut in stone. "You did in one day what others take several to do." '
      + '"You threw your javelins gracefully, though the throw was difficult." To one wing, about '
      + 'charging too wide: "Caution is required." Our captains have read it twice, and have gone '
      + 'very quiet.',
    forTag: 'player',
    date: { y: 128, m: 9 },
    aiOption: 0,
    historical: 'ILS 2487 and 9133–35, found at Lambaesis in Algeria: the only surviving speech of an emperor to his '
      + 'troops on manoeuvres. The rain is in the Historia Augusta, Hadrian 22.14.',
    options: [
      {
        label: 'Drill to that standard',
        tooltip: '−60 talents: "Caution Is Required" (+5% discipline) for fifteen years.',
        effects: guard('lambaesis:0', (ctx, h) => {
          h.adjust(ctx, P(ctx), { treasury: -60 });
          mod(ctx, 'caution_is_required', 'Caution Is Required', { disciplineMult: 1.05 }, 180);
          h.chronicle(ctx, 'war', 'The Emperor\'s remarks on the Third Augusta are read to our own army, which is then asked to throw its javelins gracefully.');
        }),
      },
      {
        label: 'Mark them for the wells instead',
        tooltip: '+20 governance points and "The Company That Dug" (+5% growth, −4% maintenance) for fifteen years.',
        effects: guard('lambaesis:1', (ctx, h) => {
          h.adjust(ctx, P(ctx), { gov: 20 });
          mod(ctx, 'the_company_that_dug', 'The Company That Dug', { growthMult: 1.05, maintMult: 0.96 }, 180);
          h.chronicle(ctx, 'era', 'Our companies are inspected on the wells they have dug. One is told that it did in a day what others take several to do.');
        }),
      },
    ],
  },
  {
    id: 'ev115n_the_boy_in_the_nile',
    title: 'The Boy in the Nile',
    desc: 'The Emperor had a companion, a boy from Bithynia named Antinous, and he has drowned in the '
      + 'river. It may have been an accident. There are people who say that somebody had told Hadrian '
      + 'that a life could be given in exchange for his. He wept, says one account, like a woman; and '
      + 'then he made the boy a god.\n\n'
      + 'There is a city on the bank already, laid out in straight lines, and statues of him going up '
      + 'from Britain to the Euphrates. The face is always the same, looking a little down and to the '
      + 'left. A sculptor asks if we would like one.',
    forTag: 'player',
    date: { y: 130, m: 11 },
    aiOption: 1,
    historical: 'Dio LXIX.11; Historia Augusta, Hadrian 14.5. Antinoopolis was founded on 30 October 130. About a hundred '
      + 'portraits survive.',
    options: [
      {
        label: 'Send condolences. A boy has died',
        tooltip: '+25 influence points, +5 legitimacy.',
        effects: guard('antinous:0', (ctx, h) => {
          h.adjust(ctx, P(ctx), { infl: 25, legitimacy: 5 });
          h.chronicle(ctx, 'diplomacy', 'A letter of condolence goes to the Emperor that does not mention a god. It is the only one of its kind, and he keeps it.');
        }),
      },
      {
        label: 'Explain to the sculptor about statues',
        tooltip: '+8 legitimacy and "No Face in the Square" (−0.3 unrest) for ten years.',
        effects: guard('antinous:1', (ctx, h) => {
          h.adjust(ctx, P(ctx), { legitimacy: 8 });
          mod(ctx, 'no_face_in_the_square', 'No Face in the Square', { unrestAll: -0.3 }, 120);
          h.chronicle(ctx, 'era', 'A sculptor is told, kindly, why we cannot have one. He says that it is a pity, as we have the light for it.');
        }),
      },
    ],
  },
  {
    id: 'ev115n_the_peacock_and_the_monsoon',
    title: 'The Peacock and the Monsoon',
    desc: 'Every summer the wind blows to India, and every winter it blows back, and on that hinge hangs '
      + 'most of the pepper in the world. The captain in front of us has made the crossing eleven times. '
      + 'He has a peacock with him. It is not for sale; he simply has it.\n\n'
      + 'There is a great king out there now, beyond the Indus, who puts every god he has heard of on his '
      + 'coins: Greek, Persian, Indian. The captain has looked through a bagful. He says that ours is not '
      + 'on any of them, and wonders whether we would like him to mention it.',
    forTag: 'player',
    date: { y: 131, m: 10 },
    aiOption: 0,
    historical: 'Kanishka, probably from about 127. His coins show some two dozen deities. The monsoon crossing is '
      + 'described in the Periplus and by Pliny; Jewish merchants on the route are attested later.',
    options: [
      {
        label: 'Put money in his next voyage',
        tooltip: '−100 talents now; "Pepper" (+10% trade and +4% income) for twelve years.',
        effects: guard('monsoon:0', (ctx, h) => {
          h.adjust(ctx, P(ctx), { treasury: -100 });
          mod(ctx, 'pepper', 'Pepper', { tradeMult: 1.1, incomeMult: 1.04 }, 144);
          h.chronicle(ctx, 'era', 'The treasury takes a share in a pepper ship. The officials responsible do not sleep until it is sighted.');
        }),
      },
      {
        label: 'Please do not mention it',
        tooltip: '+15 legitimacy, +15 influence points.',
        effects: guard('monsoon:1', (ctx, h) => {
          h.adjust(ctx, P(ctx), { legitimacy: 15, infl: 15 });
          h.chronicle(ctx, 'diplomacy', 'The king of the Kushans remains uninformed. It is felt to be the more respectful course.');
        }),
      },
    ],
  },
  {
    id: 'ev115n_the_alans_through_the_gate',
    title: 'The Alans Through the Gate',
    desc: 'The king of Iberia opened the mountain gate, out of spite, and the Alans came through it: men and '
      + 'horses both in scale armor, with lances twelve feet long. They have been all over Media and '
      + 'into Armenia. They turned back from the Roman border, because the governor of Cappadocia had '
      + 'drawn up two legions across the valley and written down in advance what every man was to do.\n\n'
      + 'He is a philosopher\'s pupil, named Arrian. He has published it. It contains the shout.',
    forTag: 'player',
    date: { y: 135, m: 5 },
    aiOption: 0,
    historical: 'Arrian\'s Order of Battle Against the Alans survives in part: eight ranks, the first four with pikes, and '
      + '"when they are within range, all shout to Ares". Dio LXIX.15 blames Pharasmanes.',
    options: [
      {
        label: 'Get the book, and write our own shout',
        tooltip: '+40 martial points and "Eight Ranks Deep" (+4% morale) for fifteen years.',
        effects: guard('alans:0', (ctx, h) => {
          h.adjust(ctx, P(ctx), { mar: 40 });
          mod(ctx, 'eight_ranks_deep', 'Eight Ranks Deep', { moraleMult: 1.04 }, 180);
          h.chronicle(ctx, 'war', 'Arrian\'s order of battle is copied for our army, with the name of the god taken out of the shout.');
        }),
      },
      {
        label: 'Buy the horses they left behind',
        tooltip: '−70 talents: "Alan Remounts" (+6% manpower and +5% reinforcement) for fifteen years.',
        effects: guard('alans:1', (ctx, h) => {
          h.adjust(ctx, P(ctx), { treasury: -70 });
          mod(ctx, 'alan_remounts', 'Alan Remounts', { manpowerMult: 1.06, reinforceMult: 1.05 }, 180);
          h.chronicle(ctx, 'war', 'Two hundred big horses from beyond the Caucasus are bought cheap. They bite.');
        }),
      },
    ],
  },
  {
    id: 'ev115n_the_incense_kings',
    title: 'The Incense Kings',
    desc: 'The kings of Himyar, at the bottom of Arabia, live in stone towers nine storeys high and own the '
      + 'smoke that rises in every temple in the world. They have sent to ask us, very delicately, '
      + 'whether we are ever likely to need any.\n\n'
      + 'There was a House once that burned it morning and evening, to a recipe that one family kept and '
      + 'would never explain. The ambassador has heard that the family died out. He has brought a small '
      + 'box. He thinks he may have the recipe.',
    forTag: 'player',
    date: { y: 136, m: 12 },
    aiOption: 1,
    historical: 'The house of Avtinas and its secret are in m. Yoma 3:11 and b. Yoma 38a. The kings of Himyar themselves '
      + 'took up a Jewish monotheism about two hundred and fifty years later.',
    options: [
      {
        label: 'Buy the frankincense. We will always need some',
        tooltip: '−50 talents: "The Incense Contract" (+7% trade) for twenty years.',
        effects: guard('incense:0', (ctx, h) => {
          h.adjust(ctx, P(ctx), { treasury: -50 });
          mod(ctx, 'the_incense_contract', 'The Incense Contract', { tradeMult: 1.07 }, 240);
          h.chronicle(ctx, 'diplomacy', 'An incense contract is signed with Himyar for a quantity that suits a small state with no particular use for it.');
        }),
      },
      {
        label: 'Open the box',
        tooltip: '+20 legitimacy, +20 influence points.',
        effects: guard('incense:1', (ctx, h) => {
          h.adjust(ctx, P(ctx), { legitimacy: 20, infl: 20 });
          h.chronicle(ctx, 'era', 'The box from Himyar is opened in council. An old priest is brought in, and smells it, and is asked, and says: no. But close.');
        }),
      },
    ],
  },
];
