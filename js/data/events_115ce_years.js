// Judaea Universalis — the years between: 116–137 CE (SPEC §320).
// Content package. Zero imports; every effect runs through ctx.helpers.
//
// What a Jewish court of these twenty-two years had to answer that was not the
// war: a calendar that has to reach four shores, a Greek Bible that has become
// somebody else's, captives on every market, a synagogue in Alexandria so big
// that the Amen was given by flag. Both chairs of the chapter live in the same
// world, so every card here is addressed to whoever is playing.
//
// Sources: m. Sotah 9:14 and m. Yevamot 16:7; b. Ta'anit 18b and Megillat
// Ta'anit for Trajan's Day; t. Sukkah 4:6 and b. Sukkah 51b for the basilica of
// Alexandria; y. Megillah 1:9 for Aquila; b. Bava Batra 60b for the ascetics;
// CIL VI 967 for the burned tax bonds; Jerome on Zechariah 11 for the markets.

const _warned = new Set();
function warnOnce(key, e) {
  if (_warned.has(key)) return;
  _warned.add(key);
  console.warn('[events_115ce_years] ' + key, e || '');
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

export const EVENTS_115_YEARS = [

  {
    id: 'ev115y_the_letter_that_took_four_months',
    title: 'The Letter That Took Four Months',
    desc: 'It asks whether we have heard that there is a war. It gives the numbers of an army that no '
      + 'longer exists, and advises us to beware of a general who was dead when it was written. It '
      + 'closes with greetings to a man we buried in the autumn.\n\n'
      + 'This is how the communities are fighting: four risings, on four shores, each answering the '
      + 'last thing it heard. The courier waits to see if there is an answer. He is about sixteen, and '
      + 'has walked most of it.',
    forTag: 'player',
    date: { y: 116, m: 2 },
    aiOption: 0,
    historical: 'No letter between the risings survives, and it is disputed whether they were coordinated at all. '
      + 'Four months is about right for a private letter from the Tigris to Libya.',
    options: [
      {
        label: 'Buy horses, and houses to change them at',
        tooltip: '−60 talents: "Horses at Every House" (+0.1 legitimacy a month and +5% trade) for ten years, +15 influence points.',
        effects: guard('letter:0', (ctx, h) => {
          h.adjust(ctx, P(ctx), { treasury: -60, infl: 15 });
          mod(ctx, 'horses_at_every_house', 'Horses at Every House', { legitimacyAdd: 0.1, tradeMult: 1.05 }, 120);
          h.chronicle(ctx, 'era', 'A chain of houses is bought along the road, with a horse at each. News now arrives merely late.');
        }),
      },
      {
        label: 'Keep the boy. He knows the road',
        tooltip: '+20 martial points and "The Boy Who Walked It" (+6% reinforcement) for eight years.',
        effects: guard('letter:1', (ctx, h) => {
          h.adjust(ctx, P(ctx), { mar: 20 });
          mod(ctx, 'the_boy_who_walked_it', 'The Boy Who Walked It', { reinforceMult: 1.06 }, 96);
          h.chronicle(ctx, 'era', 'A courier of sixteen is taken on as a guide to the army. He is given shoes, and wears them round his neck.');
        }),
      },
    ],
  },
  {
    id: 'ev115y_the_flags_of_the_great_synagogue',
    title: 'The Flags of the Great Synagogue',
    desc: 'An old man from Alexandria is telling the children about it. It was a double colonnade, one '
      + 'inside the other. There were seventy-one golden chairs. The goldsmiths sat by themselves, '
      + 'and the coppersmiths, and the weavers, so that a stranger could come in and find his own '
      + 'trade and somebody to feed him.\n\n'
      + 'It was so big that nobody at the back could hear. So a man stood on a wooden platform in the '
      + 'middle with a cloth, and when it was time to say Amen he waved it. The children want to know '
      + 'what color the cloth was. He has started to cry, and says he cannot remember.',
    forTag: 'player',
    date: { y: 116, m: 11 },
    aiOption: 0,
    historical: 'Tosefta Sukkah 4:6: "Whoever has not seen the double colonnade of Alexandria has never seen the glory '
      + 'of Israel." The Talmud adds that Trajan destroyed it (b. Sukkah 51b, where the name is garbled).',
    options: [
      {
        label: 'Seat our own by their trades',
        tooltip: '"The Coppersmiths\' Bench": +6% income and −0.3 unrest for twenty years.',
        effects: guard('flags:0', (ctx, h) => {
          mod(ctx, 'the_coppersmiths_bench', 'The Coppersmiths\' Bench', { incomeMult: 1.06, unrestAll: -0.3 }, 240);
          h.chronicle(ctx, 'era', 'Our prayer-houses are to seat men by their trades, as in Alexandria, so that a stranger can find somebody to feed him.');
        }),
      },
      {
        label: 'Have him tell it to a scribe',
        tooltip: '−20 talents: +25 influence points and +8 legitimacy.',
        effects: guard('flags:1', (ctx, h) => {
          h.adjust(ctx, P(ctx), { treasury: -20, infl: 25, legitimacy: 8 });
          h.chronicle(ctx, 'era', 'The great synagogue of Alexandria is written down by a man who sat in it. He never does remember the color.');
        }),
      },
    ],
  },
  {
    id: 'ev115y_no_crowns_for_the_bridegroom',
    title: 'No Crowns for the Bridegroom',
    desc: 'The ruling has come from Yavneh. Because of the war, brides are not to wear crowns; and a man '
      + 'is not to teach his son Greek.\n\n'
      + 'It was written in Hebrew and has reached us in Greek, because Greek is what we speak. The '
      + 'elder who read it aloud got as far as the second clause, and stopped, and looked at the page, '
      + 'and then up at a room full of people who had understood every word of it.',
    forTag: 'player',
    date: { y: 117, m: 7 },
    aiOption: 1,
    historical: 'm. Sotah 9:14. The Mishnah puts bridegrooms\' crowns under Vespasian and brides\' crowns and Greek '
      + 'under Qitos. The Jews of Cyrenaica left their inscriptions almost entirely in Greek.',
    options: [
      {
        label: 'Hebrew teachers, for everyone, from now',
        tooltip: '−70 talents: "The Holy Tongue" (+0.15 legitimacy a month) permanently, −4% trade.',
        effects: guard('crowns:0', (ctx, h) => {
          h.adjust(ctx, P(ctx), { treasury: -70 });
          mod(ctx, 'the_holy_tongue', 'The Holy Tongue', { legitimacyAdd: 0.15, tradeMult: 0.96 });
          h.chronicle(ctx, 'era', 'Hebrew teachers are paid for out of the treasury. The first lesson is conducted, unavoidably, in Greek.');
        }),
      },
      {
        label: 'We will give up the crowns',
        tooltip: '+30 influence points and "The Plain Weddings" (+4% income, −0.2 unrest) for ten years.',
        effects: guard('crowns:1', (ctx, h) => {
          h.adjust(ctx, P(ctx), { infl: 30 });
          mod(ctx, 'the_plain_weddings', 'The Plain Weddings', { incomeMult: 1.04, unrestAll: -0.2 }, 120);
          h.chronicle(ctx, 'era', 'Brides go bareheaded for the war. Yavneh is informed that the first clause has been adopted in full.');
        }),
      },
    ],
  },
  {
    id: 'ev115y_the_twelfth_of_adar',
    title: 'The Twelfth of Adar',
    desc: 'The judge had them brought in, the two brothers, at Laodicea, and said: if you are of the '
      + 'people of Hananiah, Mishael and Azariah, let your God come and save you from my hand. They '
      + 'said that those three had been righteous and Nebuchadnezzar had been a real king, and that he '
      + 'was neither, only a wicked man; and that God has plenty of bears.\n\n'
      + 'They had not moved from the place, the story goes, when a dispatch came from Rome and the '
      + 'judge\'s brains were knocked out with clubs. Everybody is telling it. There are already two '
      + 'versions, and in the other one nobody comes.',
    forTag: 'player',
    date: { y: 118, m: 3 },
    aiOption: 0,
    historical: 'b. Ta\'anit 18b and Sifra, Emor 9. The day was kept as Trajan\'s Day and afterwards abolished, "since '
      + 'Shemaiah and Ahijah were killed on it".',
    options: [
      {
        label: 'Keep the day, and tell the first version',
        tooltip: '"Trajan\'s Day": +4% morale and −0.4 unrest for fifteen years, +5 legitimacy.',
        effects: guard('adar:0', (ctx, h) => {
          h.adjust(ctx, P(ctx), { legitimacy: 5 });
          mod(ctx, 'trajans_day', 'Trajan\'s Day', { moraleMult: 1.04, unrestAll: -0.4 }, 180);
          h.chronicle(ctx, 'era', 'The twelfth of Adar is made a holiday. It is the day before the fast before Purim, and nobody gets any work done.');
        }),
      },
      {
        label: 'Tell both',
        tooltip: '+30 influence points and "Two Versions" (+0.12 legitimacy a month) for twenty years.',
        effects: guard('adar:1', (ctx, h) => {
          h.adjust(ctx, P(ctx), { infl: 30 });
          mod(ctx, 'two_versions', 'Two Versions', { legitimacyAdd: 0.12 }, 240);
          h.chronicle(ctx, 'era', 'The story of the brothers at Laodicea is taught in both its endings, one after the other, and the children are asked which.');
        }),
      },
    ],
  },
  {
    id: 'ev115y_the_bonfire_in_the_forum',
    title: 'The Bonfire in the Forum',
    desc: 'Hadrian has cancelled nine hundred million sesterces of unpaid taxes, and had the bonds '
      + 'carried into the Forum and burned in front of the people who owed them. There was cheering. '
      + 'It is, everybody agrees, a magnificent way of admitting that you were never going to get '
      + 'the money.\n\n'
      + 'Our own treasurer has been going through the arrears of the war years. A good third of the '
      + 'names on them belong to nobody. He asks whether we own a brazier.',
    forTag: 'player',
    date: { y: 118, m: 11 },
    aiOption: 0,
    historical: 'CIL VI 967 and Dio LXIX.8; coins show a lictor setting light to the pile.',
    options: [
      {
        label: 'Burn ours too',
        tooltip: '−80 talents: "The Arrears Burned" (−0.8 unrest and +5% growth) for ten years.',
        effects: guard('bonfire:0', (ctx, h) => {
          h.adjust(ctx, P(ctx), { treasury: -80 });
          mod(ctx, 'the_arrears_burned', 'The Arrears Burned', { unrestAll: -0.8, growthMult: 1.05 }, 120);
          h.chronicle(ctx, 'era', 'The arrears of the war are burned in a brazier. It is a small fire. A surprising number of people come to look at it.');
        }),
      },
      {
        label: 'Read out the names first, and keep that list',
        tooltip: '+40 governance points and "The Names Without Taxes" (+0.1 legitimacy a month) for twenty years.',
        effects: guard('bonfire:1', (ctx, h) => {
          h.adjust(ctx, P(ctx), { gov: 40 });
          mod(ctx, 'the_names_without_taxes', 'The Names Without Taxes', { legitimacyAdd: 0.1 }, 240);
          h.chronicle(ctx, 'era', 'The tax rolls of the war are read aloud, and turn out to be the only complete list of the dead.');
        }),
      },
    ],
  },
  {
    id: 'ev115y_the_ones_who_gave_up_meat',
    title: 'The Ones Who Gave Up Meat',
    desc: 'They have given up meat, because it was offered on the altar, and wine, because it was poured '
      + 'there. They are very thin and entirely reasonable, and there are more of them every '
      + 'year.\n\n'
      + 'Rabbi Joshua is said to have gone and sat with some of them once. Then we should give up '
      + 'bread, he said, because of the meal-offering. They thought that they could live on fruit. '
      + 'And fruit, because of the first-fruits; and water, because of the water-libation. They were '
      + 'quiet for a bit. Not to mourn at all is impossible, he told them, and to mourn too much is '
      + 'impossible too.',
    forTag: 'player',
    date: { y: 120, m: 4 },
    aiOption: 0,
    historical: 'b. Bava Batra 60b; t. Sotah 15:11. His ruling was that a man plasters his house and leaves one small '
      + 'patch bare.',
    options: [
      {
        label: 'Plaster the house, and leave one patch bare',
        tooltip: '"One Patch Bare": −0.5 unrest and +5% growth for twenty years.',
        effects: guard('meat:0', (ctx, h) => {
          mod(ctx, 'one_patch_bare', 'One Patch Bare', { unrestAll: -0.5, growthMult: 1.05 }, 240);
          h.chronicle(ctx, 'era', 'New houses are to be plastered all over, less one small square by the door. Visitors ask about it, which is the idea.');
        }),
      },
      {
        label: 'Feed them, and let them be',
        tooltip: '−30 talents: +12 legitimacy and +20 influence points.',
        effects: guard('meat:1', (ctx, h) => {
          h.adjust(ctx, P(ctx), { treasury: -30, legitimacy: 12, infl: 20 });
          h.chronicle(ctx, 'era', 'The ones who gave up meat are sent lentils at the public expense. They ask whether lentils were ever offered. They were not.');
        }),
      },
    ],
  },
  {
    id: 'ev115y_two_witnesses_and_a_new_moon',
    title: 'Two Witnesses and a New Moon',
    desc: 'The month begins when two people say they have seen the moon, and a court believes them. In the '
      + 'land they then light fires on the hills. The fires do not reach us. So there are communities '
      + 'keeping the Day of Atonement on two different days, and some, to be safe, on both, which means '
      + 'not eating for forty-nine hours.\n\n'
      + 'Two shepherds are in the courtyard. They have seen it. They say so. We are not the court that '
      + 'has the right to believe them.',
    forTag: 'player',
    date: { y: 121, m: 9 },
    aiOption: 1,
    historical: 'm. Rosh ha-Shanah 2. Hananiah, the nephew of Rabbi Joshua, did fix the calendar in Babylonia about a '
      + 'generation later, and was made to stop (b. Berakhot 63a).',
    options: [
      {
        label: 'Believe them ourselves',
        tooltip: '+40 governance points and "Our Own New Moons" (+0.2 legitimacy a month) for ten years, but −25 influence points: Yavneh will hear of it.',
        effects: guard('moon:0', (ctx, h) => {
          h.adjust(ctx, P(ctx), { gov: 40, infl: -25 });
          mod(ctx, 'our_own_new_moons', 'Our Own New Moons', { legitimacyAdd: 0.2 }, 120);
          h.chronicle(ctx, 'era', 'The month is proclaimed here, on the word of two shepherds. A letter from Yavneh is expected, and is dreaded.');
        }),
      },
      {
        label: 'Pay for faster messengers from Yavneh',
        tooltip: '−50 talents: "One Calendar" (+4% trade and −0.3 unrest) for twenty years, +15 influence points.',
        effects: guard('moon:1', (ctx, h) => {
          h.adjust(ctx, P(ctx), { treasury: -50, infl: 15 });
          mod(ctx, 'one_calendar', 'One Calendar', { tradeMult: 1.04, unrestAll: -0.3 }, 240);
          h.chronicle(ctx, 'era', 'Messengers are paid to bring the new moon from Yavneh. It arrives, on average, at the quarter.');
        }),
      },
    ],
  },
  {
    id: 'ev115y_the_translators_apprentice',
    title: 'Every Word, in the Same Order',
    desc: 'Aquila was born a pagan at Sinope, and is some sort of relation of the Emperor\'s. He has '
      + 'translated the Law into Greek. There was a Greek Law already; the trouble is that the '
      + 'Christians have it, and quote it at us.\n\n'
      + 'His is different. It is every word, in the same order, one for one, including the ones Greek '
      + 'has no use for. No Greek ever spoke like that. It is like watching a man walk in somebody '
      + 'else\'s footprints. Rabbi Eliezer and Rabbi Joshua heard him read it and quoted him a psalm: '
      + '"You are fairer than the children of men."',
    forTag: 'player',
    date: { y: 124, m: 2 },
    aiOption: 0,
    historical: 'y. Megillah 1:9 (71c), punning on Japheth and "fairer". Fragments of Aquila\'s version came out of the '
      + 'Cairo Genizah. Epiphanius gives the date and the relationship, not very reliably.',
    options: [
      {
        label: 'Order copies for every community that speaks Greek',
        tooltip: '−80 talents: "Aquila\'s Greek" (+0.15 legitimacy a month and +4% trade) permanently.',
        effects: guard('aquila:0', (ctx, h) => {
          h.adjust(ctx, P(ctx), { treasury: -80 });
          mod(ctx, 'aquilas_greek', 'Aquila\'s Greek', { legitimacyAdd: 0.15, tradeMult: 1.04 });
          h.chronicle(ctx, 'era', 'Aquila\'s Greek is read in our prayer-houses. It is agreed to be ugly, and is agreed to be ours.');
        }),
      },
      {
        label: 'Keep the old one. Our grandmothers knew it',
        tooltip: '+35 influence points and "The Seventy" (−0.3 unrest) for twenty years.',
        effects: guard('aquila:1', (ctx, h) => {
          h.adjust(ctx, P(ctx), { infl: 35 });
          mod(ctx, 'the_seventy', 'The Seventy', { unrestAll: -0.3 }, 240);
          h.chronicle(ctx, 'era', 'We go on reading the old Greek Law of the seventy elders, on the ground that we had it first.');
        }),
      },
    ],
  },
  {
    id: 'ev115y_a_school_with_a_roof',
    title: 'A School With a Roof',
    desc: 'The boys are ten, and none of them remembers it. They play Qitos and the Jews in the lane '
      + 'behind the granary, and there is always trouble about who has to be the Jews.\n\n'
      + 'The schoolmaster teaches in the open, under a fig, and stops when it rains. He has worked out '
      + 'what a roof would cost. He has also worked out how many boys in the lane can read. He has '
      + 'written the two numbers on one potsherd and sent it in without any comment.',
    forTag: 'player',
    date: { y: 125, m: 10 },
    aiOption: 0,
    historical: 'Public elementary teaching is credited to Joshua ben Gamla in the 60s (b. Bava Batra 21a): twenty-five '
      + 'boys to a teacher, and an assistant at forty.',
    options: [
      {
        label: 'A roof, and twenty-five boys to a teacher',
        tooltip: '−90 talents: "Twenty-Five to a Teacher" (−5% cost of governing and +5% income) permanently.',
        effects: guard('school:0', (ctx, h) => {
          h.adjust(ctx, P(ctx), { treasury: -90 });
          mod(ctx, 'twenty_five_to_a_teacher', 'Twenty-Five to a Teacher', { adminMult: 0.95, incomeMult: 1.05 });
          h.chronicle(ctx, 'era', 'Schools are roofed at the public expense. The schoolmaster asks what is to be done about the fig, which has grown attached.');
        }),
      },
      {
        label: 'And a drill yard behind it',
        tooltip: '−60 talents: +20 martial points and "The Yard Behind the School" (+5% manpower) permanently.',
        effects: guard('school:1', (ctx, h) => {
          h.adjust(ctx, P(ctx), { treasury: -60, mar: 20 });
          mod(ctx, 'the_yard_behind_the_school', 'The Yard Behind the School', { manpowerMult: 1.05 });
          h.chronicle(ctx, 'era', 'The boys of the lane are taught letters in the morning and spears in the afternoon, and still argue about who has to be the Jews.');
        }),
      },
    ],
  },
  {
    id: 'ev115y_akiva_passes_through',
    title: 'Akiva Passes Through',
    desc: 'He is over seventy and travels like a man of thirty, and nobody is sure why he travels. To fix '
      + 'the calendar, he says; to collect for the poor. He has been to Nehardea and Ginzak, to '
      + 'Mazaca, to Africa, to Gaul.\n\n'
      + 'Wherever he stops he teaches one thing, looks over the young men, and has a short private talk '
      + 'with whoever is in charge of the granary. He could not read until he was forty. Tonight he '
      + 'taught on "love your neighbor as yourself", and tomorrow, before light, he would like to be '
      + 'shown the walls.',
    forTag: 'player',
    date: { y: 127, m: 4 },
    aiOption: 0,
    historical: 'Akiva\'s journeys are scattered through the Talmud (m. Yevamot 16:7; b. Rosh ha-Shanah 26a). That they '
      + 'were preparation for the revolt of 132 is an old theory with no evidence behind it.',
    options: [
      {
        label: 'Show him the walls',
        tooltip: '+30 martial points, +8 legitimacy and "He Asked About the Gate" (+4% morale) for ten years.',
        effects: guard('akiva:0', (ctx, h) => {
          h.adjust(ctx, P(ctx), { mar: 30, legitimacy: 8 });
          mod(ctx, 'he_asked_about_the_gate', 'He Asked About the Gate', { moraleMult: 1.04 }, 120);
          h.chronicle(ctx, 'era', 'Rabbi Akiva inspects the walls before dawn and asks one question, about the hinges of the north gate. They are replaced.');
        }),
      },
      {
        label: 'Fill the poor-box, and show him the school',
        tooltip: '−60 talents: +40 influence points and +10 legitimacy.',
        effects: guard('akiva:1', (ctx, h) => {
          h.adjust(ctx, P(ctx), { treasury: -60, infl: 40, legitimacy: 10 });
          h.chronicle(ctx, 'era', 'Rabbi Akiva hears the boys their letters. He tells the slowest one, privately, that he himself began at forty.');
        }),
      },
    ],
  },
  {
    id: 'ev115y_the_man_who_counted_wrong',
    title: 'The Man Who Counted',
    desc: 'He is a Greek with ink on his sleeve, writing a history of the late troubles, and he has come to '
      + 'us to check a figure. He has two hundred and twenty thousand dead in Cyrene and two hundred '
      + 'and forty thousand in Cyprus. He would like to know whether we would put it higher.\n\n'
      + 'We ask what those are the numbers of. The people we killed, he says; and he turns a page and '
      + 'reads us what we are supposed to have done with them. He reads rather well. When he has '
      + 'finished nobody says anything, and he looks up, and for the first time seems to notice who is '
      + 'in the room.',
    forTag: 'player',
    date: { y: 129, m: 3 },
    aiOption: 0,
    historical: 'Dio wrote a century later, from sources like this man. The figures and the atrocities are his '
      + '(LXVIII.32) and are generally thought inflated; they were still being quoted against Jews in modern times.',
    options: [
      {
        label: 'Give him our own numbers, for both sides',
        tooltip: '+25 influence points, +10 legitimacy and "Both Columns" (−0.3 unrest) for twenty years.',
        effects: guard('counted:0', (ctx, h) => {
          h.adjust(ctx, P(ctx), { infl: 25, legitimacy: 10 });
          mod(ctx, 'both_columns', 'Both Columns', { unrestAll: -0.3 }, 240);
          h.chronicle(ctx, 'era', 'A Greek historian is given two columns of figures, theirs and ours. He thanks us. He uses one of them.');
        }),
      },
      {
        label: 'Commission a history of our own',
        tooltip: '−100 talents: "Our Own Historian" (+0.18 legitimacy a month) permanently.',
        effects: guard('counted:1', (ctx, h) => {
          h.adjust(ctx, P(ctx), { treasury: -100 });
          mod(ctx, 'our_own_historian', 'Our Own Historian', { legitimacyAdd: 0.18 });
          h.chronicle(ctx, 'era', 'A history of the war is commissioned from somebody who was in it. This is the book that nobody in the other world ever got to read.');
        }),
      },
    ],
  },
  {
    id: 'ev115y_the_decree_about_the_covenant',
    title: 'The Decree About the Knife',
    desc: 'The Emperor has decided to be kind to boys. Long ago Domitian forbade the gelding of slaves; '
      + 'Hadrian has made it a capital crime, for the surgeon as well as the master. All the provinces '
      + 'have thanked him.\n\n'
      + 'Some governors, reading it carefully, have asked whether it covers us. It says '
      + '"castration", in one place, and in another something that could be read as any cutting '
      + 'at all. Nobody at Rome seems to have thought of it. A lawyer at Berytus says that if one does '
      + 'not ask, one has not been told.',
    forTag: 'player',
    date: { y: 131, m: 2 },
    aiOption: 0,
    historical: 'The Historia Augusta (Hadrian 14.2) blames the revolt of 132 on a ban on circumcision. Whether there was '
      + 'one before the revolt, or only after, is among the most argued questions in the field.',
    options: [
      {
        label: 'Do not ask. Write to every midwife',
        tooltip: '"The Eighth Day Kept": +0.12 legitimacy a month and +4% growth for twenty years.',
        effects: guard('knife:0', (ctx, h) => {
          mod(ctx, 'the_eighth_day_kept', 'The Eighth Day Kept', { legitimacyAdd: 0.12, growthMult: 1.04 }, 240);
          h.chronicle(ctx, 'era', 'The communities are told that a decree has been issued about something else.');
        }),
      },
      {
        label: 'Ask, loudly, and send him the verse',
        tooltip: '−40 influence points: +15 legitimacy, +25 martial points.',
        effects: guard('knife:1', (ctx, h) => {
          h.adjust(ctx, P(ctx), { infl: -40, legitimacy: 15, mar: 25 });
          h.chronicle(ctx, 'diplomacy', 'The seventeenth chapter of Genesis is sent to the Emperor, in Aquila\'s translation. He is said to have corrected the Greek.');
        }),
      },
    ],
  },
  {
    id: 'ev115y_the_price_of_a_horse',
    title: 'The Price of a Horse',
    desc: 'The dealers follow every war at a distance of about two days, like gulls. There is always one '
      + 'fair where you can see from the prices how it went. A man used to cost what a horse costs. This '
      + 'year, at the terebinth fair, you could have a man for a horse\'s feed.\n\n'
      + 'The Law on it is not complicated: there is no commandment greater than redeeming captives, and '
      + 'you may sell a scroll of the Torah to do it. The only limit the sages set is that you must not '
      + 'pay more than a person is worth on the market, in case it encourages the dealers.',
    forTag: 'player',
    date: { y: 134, m: 8 },
    aiOption: 0,
    historical: 'Jerome (on Jeremiah 31 and Zechariah 11) and the Chronicon Paschale describe the sale of Jews at the '
      + 'terebinth of Hebron after 135, each for a horse\'s ration. The ruling is m. Gittin 4:6.',
    options: [
      {
        label: 'Pay more than they are worth',
        tooltip: '−200 talents: +5,000 manpower, +20 legitimacy.',
        effects: guard('horse:0', (ctx, h) => {
          h.adjust(ctx, P(ctx), { treasury: -200, manpower: 5000, legitimacy: 20 });
          h.chronicle(ctx, 'era', 'Every captive at the terebinth fair is bought by one buyer, at a price that breaks the Mishnah and several dealers.');
        }),
      },
      {
        label: 'Pay the price, and buy as many as that buys',
        tooltip: '−90 talents: +2,500 manpower, +8 legitimacy and "The Captives\' Fund" (+3% growth) for twenty years.',
        effects: guard('horse:1', (ctx, h) => {
          h.adjust(ctx, P(ctx), { treasury: -90, manpower: 2500, legitimacy: 8 });
          mod(ctx, 'the_captives_fund', 'The Captives\' Fund', { growthMult: 1.03 }, 240);
          h.chronicle(ctx, 'era', 'A standing fund for captives is opened. The treasurer is told never to say aloud how he chooses.');
        }),
      },
    ],
  },
  {
    id: 'ev115y_the_last_one_who_was_there',
    title: 'The Last One Who Was There',
    desc: 'She was nine. She carried a kettle. For years people asked her about the battles, and she told '
      + 'them about the kettle, and they went away disappointed; and now everyone who could have told '
      + 'them about the battles is dead, and they have come back.\n\n'
      + 'It was a copper kettle with a mended handle. On the march everyone wanted water, and nobody '
      + 'would say so, because of the children. Her mother would walk down the column with the kettle '
      + 'and say: this is only going to spill, somebody had better have it. She still has it. She '
      + 'asks if we would like something hot.',
    forTag: 'player',
    date: { y: 137, m: 5 },
    aiOption: 0,
    historical: 'Nothing whatever is recorded of any woman or child in this war.',
    options: [
      {
        label: 'Sit down, and have some',
        tooltip: '+15 legitimacy, +1 stability.',
        effects: guard('kettle:0', (ctx, h) => {
          h.adjust(ctx, P(ctx), { legitimacy: 15, stability: 1 });
          h.chronicle(ctx, 'era', 'The last person who walked in the war of 115 gives the government something hot to drink.');
        }),
      },
      {
        label: 'Ask her what the song was',
        tooltip: '+40 influence points, +20 governance points.',
        effects: guard('kettle:1', (ctx, h) => {
          h.adjust(ctx, P(ctx), { infl: 40, gov: 20 });
          h.chronicle(ctx, 'era', 'The marching song of the Host is taken down from a woman of thirty-one, who has all the verses, including the ones about the captains.');
        }),
      },
    ],
  },
];
