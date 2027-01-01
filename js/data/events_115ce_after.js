// Judaea Universalis — the second half of the Kitos chapter: 139–166 CE
// (SPEC §322). Content package. Zero imports; every effect runs through
// ctx.helpers.
//
// The chapter used to stop at Hadrian's deathbed, which is where Rome's part of
// the story has a pause and not where anybody else's does. A Jewish state that
// was still standing in 138 had a generation of quiet in front of it, and then
// the same war again: in 161 Parthia crosses into Armenia, in 165 a Roman army
// burns Ctesiphon for the second time in one lifetime, and in 166 it comes home
// carrying the plague. The chapter now ends where it began, on the Tigris.
//
// What the twenty-eight years ask is what a state is for once it has survived.
// So each road of the chapter's forks is called on again here, a generation
// later, by people who were not there; and there is one new fork, in 161, for
// both chairs: whose war is it this time?
//
// THE WAR IS REAL. `ev115z_elegeia` opens it on the map with no peace table,
// exactly as Trajan's was, and `ev115z_the_two_rivers_again` closes it. A
// player who rides with the King of Kings is a belligerent, and is left to make
// his own peace by the terminal card a month after the empires make theirs.
//
// Sources: Historia Augusta, Antoninus Pius 5, 9, 10 and 12 and Verus 6–8; Dio
// LXXI.2; Lucian, Alexander 27; Digest XLVIII.8.11; Pausanias VIII.16; the
// Talmud for the sages (each card says where); SEG 28.1566 for the quarrels of
// the Libyan cities; the bilingual Heracles of Seleucia; IPalmyra 249–250.

const _warned = new Set();
function warnOnce(key, e) {
  if (_warned.has(key)) return;
  _warned.add(key);
  console.warn('[events_115ce_after] ' + key, e || '');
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

function sideOf(ctx, w, tag) {
  const k = who(ctx, tag);
  if (!w) return null;
  if ((w.attackers || []).indexOf(k) >= 0) return 'att';
  return (w.defenders || []).indexOf(k) >= 0 ? 'def' : null;
}

function warBetween(ctx, a, b) {
  return (ctx.game.wars || []).find((w) => {
    const x = sideOf(ctx, w, a);
    const y = sideOf(ctx, w, b);
    return !!x && !!y && x !== y;
  }) || null;
}

function easternWar(ctx) {
  return alive(ctx, 'ROM') && alive(ctx, 'PAR') ? warBetween(ctx, 'ROM', 'PAR') : null;
}

// The war of 161 is history and not an opportunity: a truce left over from some
// quarrel the AI picked in the 150s does not postpone it.
function clearTruce(ctx, a, b) {
  const g = ctx.game;
  const x = who(ctx, a);
  const y = who(ctx, b);
  if (g.truces) delete g.truces[x < y ? x + '|' + y : y + '|' + x];
}

function free(ctx, tag) { return !(ctx.game.tags[who(ctx, tag)] || {}).overlord; }

// Somebody who was marched into the empires' war by a lord or a treaty, and
// goes home from it. The war goes on without them.
function leaveTheWar(ctx) {
  const w = easternWar(ctx);
  const mine = sideOf(ctx, w, P(ctx));
  if (!mine) return;
  ctx.helpers.endWar(ctx, P(ctx), mine === sideOf(ctx, w, 'ROM') ? 'PAR' : 'ROM', null);
}

export const EVENTS_115_AFTER = [

  // ═══ The quiet reign ═══════════════════════════════════════════════════════
  {
    id: 'ev115z_the_mason_likes_to_be_early',
    title: 'The Mason Likes to Be Early',
    desc: 'The mason has come about the monument. Nobody has ordered a monument. He explains that he '
      + 'likes to be early, because of his hands, and that he has the stone, and that all he '
      + 'needs is the name of the man who led us out.\n\n'
      + 'Half of the council says Lukuas. The other half says Andreas. There are people in the room who '
      + 'marched behind him, whichever he was, and they look at the floor. It is twenty-four years '
      + 'ago. The mason has left the space blank, and would like to know how wide to make it.',
    forTag: 'LUK',
    date: { y: 139, m: 4 },
    when: (ctx) => alive(ctx, 'LUK'),
    aiOption: 1,
    historical: 'Eusebius calls the leader at Cyrene Lukuas and Dio calls him Andreas. Nobody knows whether they '
      + 'were two men, or one man with two names, which was common.',
    options: [
      {
        label: 'Both, side by side, and let them argue',
        tooltip: '−40 talents: +12 legitimacy and "Two Names on One Stone" (−0.4 unrest, permanent).',
        effects: guard('mason:0', (ctx, h) => {
          h.adjust(ctx, 'LUK', { treasury: -40, legitimacy: 12 });
          mod(ctx, 'LUK', 'two_names_on_one_stone', 'Two Names on One Stone', { unrestAll: -0.4 });
          h.chronicle(ctx, 'era', 'A monument is put up to the man who led us out, under both of his names. Visitors take it for a married couple.');
        }),
      },
      {
        label: 'Leave it blank. Cut "and those with him"',
        tooltip: '+40 governance points, +5 legitimacy and "Those With Him" (+5% manpower, permanent).',
        effects: guard('mason:1', (ctx, h) => {
          h.adjust(ctx, 'LUK', { gov: 40, legitimacy: 5 });
          mod(ctx, 'LUK', 'those_with_him', 'Those With Him', { manpowerMult: 1.05 });
          h.chronicle(ctx, 'era', 'The monument to the march has a blank space on it and three words underneath. Old people go up and touch the three words.');
        }),
      },
    ],
  },
  {
    id: 'ev115z_the_sons_of_jews_only',
    title: 'The Sons of Jews Only',
    worldLabel: 'Antoninus allows the Jews to circumcise their own sons',
    desc: 'The new Emperor is a tall, calm man who likes fishing. Somebody asked him what Hadrian\'s law '
      + 'about the knife was supposed to mean, and he has written back. The Jews may circumcise '
      + 'their sons. Their own sons, he says, and nobody else\'s.\n\n'
      + 'The lawyers are very pleased with it. It is one sentence. It has taken a thing that Abraham did '
      + 'at ninety-nine, to everybody in his house, including the ones he had bought, and made it '
      + 'into something that runs in families.',
    forTag: 'both',
    decider: 'ROM',
    date: { y: 139, m: 11 },
    world: true,
    when: (ctx) => alive(ctx, 'ROM'),
    aiOption: 0,
    historical: 'Digest XLVIII.8.11, from Modestinus: "By a rescript of the deified Pius Jews are permitted to '
      + 'circumcise only their own sons." The year is not given. The fishing is in the Historia Augusta (11.2).',
    options: [{
      label: 'One sentence',
      tooltip: 'The cities of Judaea and Galilee under Roman rule, Alexandria and Antioch: −2 unrest for 120 months.',
      effects: guard('sons', (ctx, h) => {
        for (const n of ['Jerusalem', 'Hebron', 'Lydda', 'Tiberias', 'Sepphoris', 'Alexandria', 'Antioch']) {
          if (!controls(ctx, 'ROM', n)) continue;
          h.addProvinceModifier(ctx, n, {
            id: 'their_own_sons', name: 'Their Own Sons', months: 120, effects: { unrest: -2 },
          });
        }
        h.chronicle(ctx, 'era', 'Antoninus Pius permits the Jews to circumcise their own sons, and nobody else\'s. It is the first good news from Rome in a generation, and a wall.');
      }),
    }],
  },
  {
    id: 'ev115z_the_other_one',
    title: 'The Other One',
    desc: 'It was the Sabbath, and Elisha was riding a horse, which is two sins before he had opened his '
      + 'mouth. Rabbi Meir walked along behind it, because Elisha was explaining a verse, and '
      + 'nobody living explains a verse like Elisha.\n\n'
      + 'After a while Elisha said: Meir, turn back. I have been counting the horse\'s steps, and this is as '
      + 'far as you are allowed to walk today. They do not say his name in the schools any more. '
      + 'They say "the Other One". A traveller who saw it says that the horse stood there for '
      + 'some time.',
    forTag: 'player',
    date: { y: 140, m: 5 },
    aiOption: 0,
    historical: 'b. Hagigah 15a on Elisha ben Abuya. Asked how he could learn from such a man, Meir is said to have '
      + 'found a pomegranate, eaten the inside, and thrown away the peel (15b).',
    options: [
      {
        label: 'Eat the fruit, and throw away the peel',
        tooltip: '+35 influence points and "The Pomegranate" (+5% trade and −0.3 unrest) for twenty years.',
        effects: guard('other:0', (ctx, h) => {
          h.adjust(ctx, P(ctx), { infl: 35 });
          mod(ctx, P(ctx), 'the_pomegranate', 'The Pomegranate', { tradeMult: 1.05, unrestAll: -0.3 }, 240);
          h.chronicle(ctx, 'era', 'Our schools will teach what Elisha ben Abuya taught, under the name of whoever heard him say it.');
        }),
      },
      {
        label: 'Put up a stone where the horse stopped',
        tooltip: '+40 governance points and "The Limit Marked" (+0.15 legitimacy a month) for twenty years.',
        effects: guard('other:1', (ctx, h) => {
          h.adjust(ctx, P(ctx), { gov: 40 });
          mod(ctx, P(ctx), 'the_limit_marked', 'The Limit Marked', { legitimacyAdd: 0.15 }, 240);
          h.chronicle(ctx, 'era', 'The Sabbath limit is marked on every road out of every town. Each stone has a small horse on it, which was not in the instructions.');
        }),
      },
    ],
  },
  {
    id: 'ev115z_the_people_at_the_gate',
    title: 'The People at the Gate',
    desc: 'There are eleven of them, from Antioch. They want to be Jews. They had got most of the way there '
      + 'when the Emperor wrote his sentence, and now the man who would have finished the job '
      + 'would be put to death for it, like a gelder.\n\n'
      + 'So they have walked to the one kingdom in the world where the king\'s own great-grandfather did '
      + 'it. They know the story. He was told he could be righteous without it; then a man called '
      + 'Eleazar found him reading the Law, and asked him how long he meant to go on only reading.',
    forTag: 'ADI',
    date: { y: 140, m: 10 },
    when: (ctx) => alive(ctx, 'ADI'),
    aiOption: 1,
    historical: 'The story of Izates, Ananias and Eleazar is Josephus, Antiquities XX.34–48. The Digest sets the '
      + 'castrator\'s penalty for circumcising a gentile. That anybody went to Arbela about it is invented.',
    options: [
      {
        label: 'In the square, with music',
        tooltip: '+30 influence points, +12 legitimacy. Rome\'s opinion of you −50. Proselytes +20.',
        effects: guard('gate:0', (ctx, h) => {
          h.adjust(ctx, 'ADI', { infl: 30, legitimacy: 12 });
          opinion(ctx, 'ROM', 'ADI', -50);
          h.factionShift(ctx, 'ADI', 'proselytes', 20);
          h.chronicle(ctx, 'era', 'Eleven people from Antioch are made Jews in the market square of Arbela. By the autumn there are two hundred at the gate.');
        }),
      },
      {
        label: 'Quietly. There is a doctor by the east wall',
        tooltip: '−30 talents: "The Doctor by the East Wall" (+5% growth and +0.1 legitimacy a month, permanent). Proselytes +10.',
        effects: guard('gate:1', (ctx, h) => {
          h.adjust(ctx, 'ADI', { treasury: -30 });
          mod(ctx, 'ADI', 'the_doctor_by_the_east_wall', 'The Doctor by the East Wall', { growthMult: 1.05, legitimacyAdd: 0.1 });
          h.factionShift(ctx, 'ADI', 'proselytes', 10);
          h.chronicle(ctx, 'era', 'A doctor by the east wall of Arbela has a great many patients from Syria, all men, all with the same complaint.');
        }),
      },
    ],
  },
  {
    id: 'ev115z_the_wall_past_the_wall',
    title: 'The Wall Past the Wall',
    worldLabel: 'Antoninus moves the British frontier north',
    desc: 'There is a second wall in Britain. It is a hundred miles north of the first and made of turf, and '
      + 'the man who built it is Lollius Urbicus, who comes from a small hill town in Numidia, not '
      + 'so very far from Cyrene as these things go.\n\n'
      + 'The Emperor has never been to Britain. He has never been to anywhere. He needed a victory, as a '
      + 'new emperor does, and picked the one that was furthest from his fish pond. Hadrian\'s wall '
      + 'has been left open, with the gates off, in case anybody should want it back.',
    forTag: 'both',
    decider: 'ROM',
    date: { y: 142, m: 8 },
    world: true,
    when: (ctx) => alive(ctx, 'ROM'),
    aiOption: 0,
    historical: 'Historia Augusta, Antoninus Pius 5.4. Urbicus came from Tiddis, where his family\'s tomb stands; he '
      + 'had been decorated by Hadrian in the Jewish war (CIL VIII 6706). The turf wall was given up within twenty years.',
    options: [{
      label: 'The gates are off the old one',
      tooltip: 'Rome −80 talents, +12 legitimacy and +3,000 manpower.',
      effects: guard('turf', (ctx, h) => {
        h.adjust(ctx, 'ROM', { treasury: -80, legitimacy: 12, manpower: 3000 });
        h.chronicle(ctx, 'era', 'A wall of turf is built across Britain, a hundred miles past the wall of stone. The Empire has changed its mind about what is far enough.');
      }),
    }],
  },
  {
    id: 'ev115z_the_harp_on_the_mountain',
    title: 'Let Hananiah Play the Harp',
    desc: 'Hananiah is the nephew of old Joshua, and has settled in Babylonia, and has begun to fix the new '
      + 'moons there and add the leap months, as if it were the Land. Two scholars arrived with a '
      + 'letter. He was so pleased to see them that he praised them in public, and after that it was '
      + 'difficult to take back.\n\n'
      + 'If you will not stop, they said, then go up on a mountain, all of you. Let Ahijah build an altar, '
      + 'and let Hananiah play the harp, and say, every one of you, that you have no share in the God of '
      + 'Israel. At that, the whole congregation burst into tears. Both sides have now written to us.',
    forTag: 'player',
    date: { y: 143, m: 9 },
    major: true,
    aiOption: 0,
    historical: 'b. Berakhot 63a–b. He gave way, because "out of Zion shall go forth the Law". The Land kept the '
      + 'calendar for two more centuries.',
    options: [
      {
        label: 'One moon, and it is seen from the Land',
        tooltip: '+15 legitimacy and "Out of Zion" (+0.2 legitimacy a month and −0.3 unrest) for twenty years.',
        effects: guard('harp:0', (ctx, h) => {
          h.adjust(ctx, P(ctx), { legitimacy: 15 });
          mod(ctx, P(ctx), 'out_of_zion', 'Out of Zion', { legitimacyAdd: 0.2, unrestAll: -0.3 }, 240);
          h.chronicle(ctx, 'era', 'We keep the months of the Land. Hananiah stops, and is said to have been relieved.');
        }),
      },
      {
        label: 'He can count. What else is a calendar?',
        tooltip: '+50 governance points and "The Months of Babylonia" (+6% trade and −4% cost of governing) for twenty years; −8 legitimacy.',
        effects: guard('harp:1', (ctx, h) => {
          h.adjust(ctx, P(ctx), { gov: 50, legitimacy: -8 });
          mod(ctx, P(ctx), 'the_months_of_babylonia', 'The Months of Babylonia', { tradeMult: 1.06, adminMult: 0.96 }, 240);
          h.chronicle(ctx, 'era', 'We keep the months of Babylonia, which arrive on time. Passover is held on two different days, in two countries, in very good health.');
        }),
      },
    ],
  },

  // ═══ Where it stopped, a generation later ══════════════════════════════════
  {
    id: 'ev115z_onias_talks_to_the_donkey',
    title: 'Onias Talks to the Donkey',
    desc: 'Onias is five. His father spoke Greek on the march; his grandfather was sent to Hebrew lessons, '
      + 'and hated them. Onias is standing in the lane talking to a donkey in Egyptian, and the donkey '
      + 'is doing what he says.\n\n'
      + 'The inspector of schools has brought this to us as a problem. He has a table. In the villages past '
      + 'Athribis three children in four now say their prayers in the language of Pharaoh. They say them '
      + 'perfectly well. He was asked what he wanted done. He said that he had only been asked to count.',
    forTag: 'LUK',
    date: { y: 144, m: 6 },
    when: (ctx) => flag(ctx, 'riverKept') && alive(ctx, 'LUK'),
    aiOption: 0,
    historical: 'The Midrash counts it to the credit of Israel in Egypt that they did not change their names or their '
      + 'language (Leviticus Rabbah 32:5). By the third century the papyri have Jews with Egyptian names again.',
    options: [
      {
        label: 'Put the Law into Egyptian',
        tooltip: '−90 talents: "The Law in Egyptian" (+8% growth and −0.5 unrest, permanent), +30 influence points. House of Onias +15, Marchers −10.',
        effects: guard('donkey:0', (ctx, h) => {
          h.adjust(ctx, 'LUK', { treasury: -90, infl: 30 });
          mod(ctx, 'LUK', 'the_law_in_egyptian', 'The Law in Egyptian', { growthMult: 1.08, unrestAll: -0.5 });
          h.factionShift(ctx, 'LUK', 'oniads', 15);
          h.factionShift(ctx, 'LUK', 'marchers', -10);
          h.chronicle(ctx, 'era', 'The Law is put into Egyptian, on the river, for the children. The translators stop for a whole week at the frogs.');
        }),
      },
      {
        label: 'Hebrew at school. The donkey is his own affair',
        tooltip: '−50 talents: "Hebrew at School" (+0.25 legitimacy a month, permanent). Marchers +15.',
        effects: guard('donkey:1', (ctx, h) => {
          h.adjust(ctx, 'LUK', { treasury: -50 });
          mod(ctx, 'LUK', 'hebrew_at_school', 'Hebrew at School', { legitimacyAdd: 0.25 });
          h.factionShift(ctx, 'LUK', 'marchers', 15);
          h.chronicle(ctx, 'era', 'The village schools on the river are to teach in Hebrew. Within a year there is a donkey at Athribis that knows six words of it.');
        }),
      },
    ],
  },
  {
    id: 'ev115z_a_stalk_of_silphium',
    title: 'A Stalk of Silphium',
    desc: 'A shepherd has come down from the edge of the desert with something wrapped in his cloak. It is a '
      + 'thick stalk, with a yellow head and leaves like celery. He has shown it to his grandmother. '
      + 'She sat down.\n\n'
      + 'Cyrene was built on that plant. It was on the coins. It was worth its weight in silver, and cured '
      + 'everything; then the tax farmers put sheep on it, and the last stalk anybody found was sent to '
      + 'the emperor Nero as a curiosity. That is eighty years ago. He says there are nine more. He will '
      + 'not say where until somebody tells him what we are going to do.',
    forTag: 'LUK',
    date: { y: 144, m: 6 },
    when: (ctx) => flag(ctx, 'greenMountainKept') && alive(ctx, 'LUK') && controls(ctx, 'LUK', 'Cyrene'),
    aiOption: 0,
    historical: 'Pliny (NH XIX.39) has the sheep, the tax farmers and the single stalk sent to Nero. A plant seen in '
      + 'Cyrenaica by Synesius about 400 may have been the last. The nine are invented.',
    options: [
      {
        label: 'Keep the sheep out. Tell nobody',
        tooltip: '−60 talents: "Nine Plants and a Fence" (+7% trade and +0.1 legitimacy a month, permanent). Settled Houses +15.',
        effects: guard('silphium:0', (ctx, h) => {
          h.adjust(ctx, 'LUK', { treasury: -60 });
          mod(ctx, 'LUK', 'nine_plants_and_a_fence', 'Nine Plants and a Fence', { tradeMult: 1.07, legitimacyAdd: 0.1 });
          h.factionShift(ctx, 'LUK', 'settled', 15);
          h.chronicle(ctx, 'era', 'The government has built a fence round an empty piece of desert, and put a guard on it, and will not answer questions.');
        }),
      },
      {
        label: 'Sell one. To a doctor, in Alexandria, by the ounce',
        tooltip: '+260 talents, and "Eight Plants" (+4% income) for twenty years.',
        effects: guard('silphium:1', (ctx, h) => {
          h.adjust(ctx, 'LUK', { treasury: 260 });
          mod(ctx, 'LUK', 'eight_plants', 'Eight Plants', { incomeMult: 1.04 }, 240);
          h.chronicle(ctx, 'era', 'One stalk of silphium is sold in Alexandria for the price of a street. The doctor who bought it is found to have been eating it.');
        }),
      },
    ],
  },
  {
    id: 'ev115z_the_synagogue_of_the_cyrenians',
    title: 'The Synagogue of the Cyrenians',
    desc: 'There was always one in Jerusalem, before. Our grandfathers kept it up for when they came on '
      + 'pilgrimage: a hall, some rooms, a cistern, and a bench where you could hear your own accent. '
      + 'The first thing we did here was to find where it had been and put it back.\n\n'
      + 'The warden has come to report that there is nobody in it. He has gone through the lists. The people '
      + 'who were born in Cyrene are dead, or are too old for the steps. Their children pray with '
      + 'everyone else, in the accent of the hills. He has polished the bench. He asks who it is for.',
    forTag: 'LUK',
    date: { y: 144, m: 6 },
    when: (ctx) => flag(ctx, 'roadToZion') && alive(ctx, 'LUK') && controls(ctx, 'LUK', 'Jerusalem'),
    aiOption: 0,
    historical: 'Acts 6:9 names a synagogue of the Cyrenians in Jerusalem. The Theodotus inscription describes one much '
      + 'like this, with rooms and water "for those who come from abroad".',
    options: [
      {
        label: 'For whoever comes next from a long way off',
        tooltip: '−50 talents: "The Long Bench" (+8% growth and +8% pilgrim income, permanent), +25 influence points.',
        effects: guard('bench:0', (ctx, h) => {
          h.adjust(ctx, 'LUK', { treasury: -50, infl: 25 });
          mod(ctx, 'LUK', 'the_long_bench', 'The Long Bench', { growthMult: 1.08, pilgrimMult: 1.08 });
          h.chronicle(ctx, 'era', 'The Synagogue of the Cyrenians is given to strangers in general. It has eleven accents by the winter, and the warden needs a second bench.');
        }),
      },
      {
        label: 'Close it. That is what arriving means',
        tooltip: '+15 legitimacy and "Arrived" (−0.6 unrest, permanent). Settled Houses +15, Marchers −10.',
        effects: guard('bench:1', (ctx, h) => {
          h.adjust(ctx, 'LUK', { legitimacy: 15 });
          mod(ctx, 'LUK', 'arrived', 'Arrived', { unrestAll: -0.6 });
          h.factionShift(ctx, 'LUK', 'settled', 15);
          h.factionShift(ctx, 'LUK', 'marchers', -10);
          h.chronicle(ctx, 'era', 'The Synagogue of the Cyrenians is closed, for the best of reasons. The warden takes the bench home.');
        }),
      },
    ],
  },

  // ═══ The world carries on ══════════════════════════════════════════════════
  {
    id: 'ev115z_what_the_romans_have_made',
    title: 'What the Romans Have Made',
    desc: 'Three rabbis were sitting together. Judah said: how fine are the works of this nation! They have '
      + 'made markets, they have made bridges, they have made baths. Yose said nothing. Simeon ben '
      + 'Yohai said: everything they made, they made for themselves. Markets, to put harlots in; '
      + 'baths, to pamper themselves; bridges, to take tolls.\n\n'
      + 'There was a fourth man there, and he told people. So Judah has been promoted, and Yose has been sent '
      + 'away for saying nothing, and Simeon has been living in a cave with his son, up to the neck in '
      + 'sand, under a carob tree. We have had the same argument in council. We were discussing a bridge.',
    forTag: 'player',
    date: { y: 146, m: 3 },
    when: (ctx) => controls(ctx, 'ROM', 'Sepphoris') || controls(ctx, 'ROM', 'Tiberias'),
    aiOption: 0,
    historical: 'b. Shabbat 33b. He stayed in the cave for twelve years, and when he came out he was so angry to see '
      + 'people ploughing that he was sent back in for another one.',
    options: [
      {
        label: 'Build the bridge. Do not take the toll',
        tooltip: '−120 talents: "A Bridge With No Toll" (+8% trade and +4% growth, permanent).',
        effects: guard('made:0', (ctx, h) => {
          h.adjust(ctx, P(ctx), { treasury: -120 });
          mod(ctx, P(ctx), 'a_bridge_with_no_toll', 'A Bridge With No Toll', { tradeMult: 1.08, growthMult: 1.04 });
          h.chronicle(ctx, 'era', 'We have built a bridge, in answer to a rabbi in a cave. It is two feet wider than a Roman one, and there is nobody sitting at the end of it.');
        }),
      },
      {
        label: 'Get a basket to the cave',
        tooltip: '−20 talents: +12 legitimacy, +30 martial points. Rome\'s opinion of you −15.',
        effects: guard('made:1', (ctx, h) => {
          h.adjust(ctx, P(ctx), { treasury: -20, legitimacy: 12, mar: 30 });
          opinion(ctx, 'ROM', P(ctx), -15);
          h.chronicle(ctx, 'era', 'A basket is left every Friday under a carob tree in Galilee. It comes back empty, with corrections.');
        }),
      },
    ],
  },
  {
    id: 'ev115z_the_new_king_counts_his_kings',
    title: 'The New King Counts His Kings',
    desc: 'There is a new King of Kings, and he means it. Vologases has gone through the whole list. There are '
      + 'eighteen kings under him, by his secretary\'s count, and he has written to every one to '
      + 'say that he is looking forward to meeting them. The letter is charming. It has a list of '
      + 'questions with it.\n\n'
      + 'How many horse. How many of them armored. What was sent to Ctesiphon in the last ten years, and '
      + 'what was sent in the ten before. And then, in the same hand: is it true that the house of '
      + 'Arbela rests one day in seven, and if so, which, so that nobody should be inconvenienced.',
    forTag: 'ADI',
    date: { y: 147, m: 9 },
    when: (ctx) => alive(ctx, 'ADI') && alive(ctx, 'PAR'),
    aiOption: 0,
    historical: 'Vologases IV reigned from 147 to 191. Pliny (NH VI.112) counts eighteen kingdoms under the '
      + 'Arsacids. In 151 he removed one of their kings. The questionnaire is invented.',
    options: [
      {
        label: 'Answer everything, truthfully, and send the horse',
        tooltip: '−80 talents, −1,500 manpower: Parthia\'s opinion of you +80 and "A Seat Near the Front" (+0.2 legitimacy a month and +5% trade) for twenty years. Riders +15.',
        effects: guard('kings:0', (ctx, h) => {
          h.adjust(ctx, 'ADI', { treasury: -80, manpower: -1500 });
          opinion(ctx, 'PAR', 'ADI', 80);
          mod(ctx, 'ADI', 'a_seat_near_the_front', 'A Seat Near the Front', { legitimacyAdd: 0.2, tradeMult: 1.05 }, 240);
          h.factionShift(ctx, 'ADI', 'riders', 15);
          h.chronicle(ctx, 'diplomacy', 'The house of Arbela is seated eleven places from the King of Kings, and is asked to dinner on a Thursday.');
        }),
      },
      {
        label: 'Answer the last question, at length',
        tooltip: '+50 influence points and +10 legitimacy. Parthia\'s opinion of you −40.',
        effects: guard('kings:1', (ctx, h) => {
          h.adjust(ctx, 'ADI', { infl: 50, legitimacy: 10 });
          opinion(ctx, 'PAR', 'ADI', -40);
          h.chronicle(ctx, 'diplomacy', 'The King of Kings receives eleven pages from Arbela on the subject of the Sabbath, and nothing about horses. He notes that down.');
        }),
      },
    ],
  },
  {
    id: 'ev115z_nine_hundred_years',
    title: 'Nine Hundred Years',
    worldLabel: 'Rome is nine hundred years old',
    desc: 'The city of Rome is nine hundred years old, and the Emperor has given it a birthday. There were a '
      + 'hundred lions at one go. There were elephants, and tigers, and crocodiles, and a '
      + 'hippopotamus, which was the success of the week, and which did nothing at all.\n\n'
      + 'Coins have been struck with the wolf on them, and Aeneas, and the sow. Our envoy sat in the '
      + 'foreigners\' seats. He did the sum on his fingers: nine hundred years ago, in Jerusalem, it was '
      + 'the reign of King Uzziah, and the Temple was already old.',
    forTag: 'both',
    decider: 'ROM',
    date: { y: 148, m: 4 },
    world: true,
    when: (ctx) => alive(ctx, 'ROM'),
    aiOption: 0,
    historical: 'Aurelius Victor 15 for the anniversary; Historia Augusta, Antoninus Pius 10.9 for the animals. He had to '
      + 'lower the silver in the coinage to pay for his gifts.',
    options: [{
      label: 'The hippopotamus does nothing',
      tooltip: 'Rome −150 talents, +1 stability and +15 legitimacy.',
      effects: guard('nine', (ctx, h) => {
        h.adjust(ctx, 'ROM', { treasury: -150, stability: 1, legitimacy: 15 });
        h.chronicle(ctx, 'era', 'Rome is nine hundred years old. There will be one more of these, and it will be given by an Arab.');
      }),
    }],
  },
  {
    id: 'ev115z_the_man_with_the_globe',
    title: 'The Man With the Globe',
    desc: 'He lives at Alexandria, and his name is Ptolemy, and no, he is not related. He is writing down where '
      + 'everything is. He has eight thousand places already. For each he wants two numbers: how far '
      + 'round the world it is, and how long the longest day lasts there.\n\n'
      + 'He has got to us. He has an old Roman road-list, in which we do not appear, and he is a careful man '
      + 'and would like to be sure. He asks what the country is called, where it stops, and whether '
      + 'anybody here owns a good water-clock.',
    forTag: 'player',
    date: { y: 149, m: 4 },
    aiOption: 1,
    historical: 'Claudius Ptolemy set up a star table at Canopus in 147/8 and wrote the Geography a little later. '
      + 'Cyrenaica is in book IV, and Arbela and Adiabene, under "Assyria", in book VI. Nobody asked either of them.',
    options: [
      {
        label: 'Tell him our own name for it',
        tooltip: '+20 legitimacy and "Written on the Globe" (+0.2 legitimacy a month, permanent). Rome\'s opinion of you −15.',
        effects: guard('globe:0', (ctx, h) => {
          h.adjust(ctx, P(ctx), { legitimacy: 20 });
          mod(ctx, P(ctx), 'written_on_the_globe', 'Written on the Globe', { legitimacyAdd: 0.2 });
          opinion(ctx, 'ROM', P(ctx), -15);
          h.chronicle(ctx, 'era', 'Claudius Ptolemy has written down our country by its own name. It will be copied out, slightly wrong, for thirteen hundred years.');
        }),
      },
      {
        label: 'Ask him what he knows about the harbors',
        tooltip: '−40 talents: +40 governance points and "Eight Thousand Places" (+8% trade, permanent).',
        effects: guard('globe:1', (ctx, h) => {
          h.adjust(ctx, P(ctx), { treasury: -40, gov: 40 });
          mod(ctx, P(ctx), 'eight_thousand_places', 'Eight Thousand Places', { tradeMult: 1.08 });
          h.chronicle(ctx, 'era', 'Our pilots have a list of eight thousand places, with numbers. They check it against the nearest harbor and it is out by half a day.');
        }),
      },
    ],
  },

  // ═══ The terms, a generation later ═════════════════════════════════════════
  {
    id: 'ev115z_the_knee_retires',
    title: 'The Knee Retires',
    desc: 'He has been coming every March for thirty-two years. He was a young man with a bad knee, and now he '
      + 'is an old man with two. This year he has brought somebody else along, and introduced him, and '
      + 'shown him which chair it is.\n\n'
      + 'The young man has the treaty with him, and has read it, and has noticed that it was made with Hadrian. '
      + 'He mentions this. Then they both wait, in a friendly way. After the young man has gone in to '
      + 'dinner the old one stays where he is. He has been looking at houses here. He would like '
      + 'to know if that would be awkward.',
    forTag: 'LUK',
    date: { y: 150, m: 3 },
    when: (ctx) => flag(ctx, 'hadrianTermsSigned') && alive(ctx, 'LUK') && alive(ctx, 'ROM'),
    aiOption: 0,
    historical: 'A hypothetical. Client treaties really were personal to the emperor who made them, and were asked for '
      + 'again at each accession.',
    options: [
      {
        label: 'Sign it again with Antoninus. And find him a house',
        tooltip: '−120 talents. "The Second Signature": −0.5 unrest and +7% income, permanent. Rome\'s opinion of you +50.',
        effects: guard('knee:0', (ctx, h) => {
          h.adjust(ctx, 'LUK', { treasury: -120 });
          mod(ctx, 'LUK', 'the_second_signature', 'The Second Signature', { unrestAll: -0.5, incomeMult: 1.07 });
          opinion(ctx, 'ROM', 'LUK', 50);
          h.chronicle(ctx, 'diplomacy', 'The treaty is signed again under Antoninus. The Emperor\'s old collector buys a house with no stairs, and pays his taxes in March.');
        }),
      },
      {
        label: 'It was made with Hadrian. Hadrian is dead',
        tooltip: 'The gift stops: +150 talents and "No More Marches" (+6% income and +5% morale, permanent). +10 legitimacy. Rome\'s opinion of you −70.',
        effects: guard('knee:1', (ctx, h) => {
          h.adjust(ctx, 'LUK', { treasury: 150, legitimacy: 10 });
          mod(ctx, 'LUK', 'no_more_marches', 'No More Marches', { incomeMult: 1.06, moraleMult: 1.05 });
          opinion(ctx, 'ROM', 'LUK', -70);
          h.chronicle(ctx, 'diplomacy', 'The annual gift is not paid. Antoninus writes that he is disappointed. It is rather worse than being threatened.');
        }),
      },
    ],
  },
  {
    id: 'ev115z_one_citizen',
    title: 'One Citizen',
    desc: 'The Emperor has a saying, which he got from Scipio, and repeats so often that his secretaries finish '
      + 'it for him. He would rather save one citizen than kill a thousand enemies.\n\n'
      + 'We never signed Hadrian\'s letter. There has been a line in the sand ever since, with onions growing on '
      + 'it. And now a centurion has walked across with a green branch, looking embarrassed, to say that '
      + 'the Emperor has been going through Hadrian\'s drawers, and has found us, and would like to know '
      + 'whether there is anything we want.',
    forTag: 'LUK',
    date: { y: 150, m: 3 },
    when: (ctx) => flag(ctx, 'hadrianTermsRefused') && alive(ctx, 'LUK') && alive(ctx, 'ROM'),
    aiOption: 0,
    historical: 'The saying is in Historia Augusta, Antoninus Pius 9.10. The rest is a hypothetical.',
    options: [
      {
        label: 'To be left out of the next drawer',
        tooltip: 'If a war with Rome still burns, it ends on the ground as it stands. +1 stability, "Out of the Drawer" (−0.6 unrest and +6% trade, permanent). Rome\'s opinion of you +60.',
        effects: guard('citizen:0', (ctx, h) => {
          const w = warBetween(ctx, 'LUK', 'ROM');
          if (w) h.endWar(ctx, 'LUK', 'ROM', sideOf(ctx, w, 'LUK'), { keep: () => true });
          h.adjust(ctx, 'LUK', { stability: 1 });
          mod(ctx, 'LUK', 'out_of_the_drawer', 'Out of the Drawer', { unrestAll: -0.6, tradeMult: 1.06 });
          opinion(ctx, 'ROM', 'LUK', 60);
          h.chronicle(ctx, 'peace', 'The last paper of the war of 115 is taken out of a drawer and torn up, by a man who was looking for something else.');
        }),
      },
      {
        label: 'Alexandria',
        tooltip: '+60 martial points, +15 legitimacy and "He Did Ask" (+6% morale, permanent). Rome\'s opinion of you −40. Marchers +20.',
        effects: guard('citizen:1', (ctx, h) => {
          h.adjust(ctx, 'LUK', { mar: 60, legitimacy: 15 });
          mod(ctx, 'LUK', 'he_did_ask', 'He Did Ask', { moraleMult: 1.06 });
          opinion(ctx, 'ROM', 'LUK', -40);
          h.factionShift(ctx, 'LUK', 'marchers', 20);
          h.chronicle(ctx, 'war', 'Asked by the Emperor what we want, we have told him. The centurion writes it down, and asks how it is spelled.');
        }),
      },
    ],
  },
  {
    id: 'ev115z_the_bronze_heracles',
    title: 'The Bronze Heracles',
    worldLabel: 'Vologases seizes the kingdom at the head of the Gulf',
    desc: 'The King of Kings has taken Charax, where the two rivers come out and the ships leave for India. The '
      + 'king who had it was a cousin of his. He has been chased out, and somebody quieter has been '
      + 'put in.\n\n'
      + 'From the plunder he chose one thing: a bronze Heracles, about three feet high, leaning on a club. He '
      + 'had the story of the war cut into it, on the right thigh in Greek and on the left in Parthian, '
      + 'so that it can be read by anybody who is prepared to walk round. It has gone to the temple of '
      + 'Apollo at Seleucia, by the door, near an old gold chest that nobody opens.',
    forTag: 'both',
    decider: 'PAR',
    date: { y: 151, m: 5 },
    world: true,
    when: (ctx) => alive(ctx, 'PAR') && alive(ctx, 'CHX') && !isPlayer(ctx, 'CHX'),
    aiOption: 0,
    historical: 'The statue was found at Seleucia in 1984, with both inscriptions; its date is 150/51. The chest is from '
      + 'the Historia Augusta (Verus 8.2), and will be opened.',
    options: [{
      label: 'Walk round it',
      tooltip: 'Vologases IV rules Parthia. Charax becomes its client, if it is free and at peace with it. Parthia +100 talents and +15 legitimacy.',
      effects: guard('heracles', (ctx, h) => {
        h.setRuler(ctx, 'PAR', { name: 'Vologases IV', title: 'King of Kings', gov: 4, infl: 3, mar: 3, age: 40 });
        h.adjust(ctx, 'PAR', { treasury: 100, legitimacy: 15 });
        const chx = ctx.game.tags[who(ctx, 'CHX')];
        const par = ctx.game.tags[who(ctx, 'PAR')];
        if (chx && par && !chx.overlord && !par.overlord && !warBetween(ctx, 'CHX', 'PAR')) {
          chx.overlord = who(ctx, 'PAR');
          h.setRuler(ctx, 'CHX', { name: 'Orabazes II', title: 'King', gov: 2, infl: 3, mar: 1, age: 35 });
        }
        h.chronicle(ctx, 'war', 'Vologases takes the kingdom at the head of the Gulf, and has the account of it engraved on the legs of Heracles.');
      }),
    }],
  },
  {
    id: 'ev115z_the_door_that_opens_once',
    title: 'The Door That Opens Once',
    desc: 'A Greek called Pausanias is travelling about writing down tombs. He has done Mausolus. He has come all '
      + 'this way to ask about a door. Our Queen Helena is buried at Jerusalem, and he has heard that '
      + 'her tomb has a stone door which stays shut all year until one day, at one hour, when it '
      + 'opens by itself, and after a little while shuts again.\n\n'
      + 'He asks how it works. If you tried to open it on any other day, he says, he understands that you would '
      + 'break it first. We had not heard about the door. We have sent for somebody\'s aunt, who was there '
      + 'once, and who says: oh, yes. And that she thought everybody knew.',
    forTag: 'ADI',
    date: { y: 152, m: 4 },
    when: (ctx) => alive(ctx, 'ADI'),
    aiOption: 1,
    historical: 'Pausanias VIII.16.4–5, who sets it beside the Mausoleum. The tomb survives, north of the Old City, with '
      + 'a great rolling stone. He did not visit Arbela.',
    options: [
      {
        label: 'Tell him everything the aunt says',
        tooltip: '+40 influence points and "In the Book With Mausolus" (+6% trade and +0.1 legitimacy a month, permanent). Caravans +10.',
        effects: guard('door:0', (ctx, h) => {
          h.adjust(ctx, 'ADI', { infl: 40 });
          mod(ctx, 'ADI', 'in_the_book_with_mausolus', 'In the Book With Mausolus', { tradeMult: 1.06, legitimacyAdd: 0.1 });
          h.factionShift(ctx, 'ADI', 'caravans', 10);
          h.chronicle(ctx, 'era', 'Queen Helena is in a Greek guidebook. People have started arriving to ask about the door, and are sold a small one.');
        }),
      },
      {
        label: 'Ask the aunt which day',
        tooltip: '−60 talents: +20 legitimacy and "The Day the Door Opens" (+0.2 legitimacy a month, permanent). Proselytes +15.',
        effects: guard('door:1', (ctx, h) => {
          h.adjust(ctx, 'ADI', { treasury: -60, legitimacy: 20 });
          mod(ctx, 'ADI', 'the_day_the_door_opens', 'The Day the Door Opens', { legitimacyAdd: 0.2 });
          h.factionShift(ctx, 'ADI', 'proselytes', 15);
          h.chronicle(ctx, 'era', 'The house sends people to Jerusalem every year, to be standing in front of a tomb at a particular hour. They do not say afterwards whether it opened.');
        }),
      },
    ],
  },
  {
    id: 'ev115z_the_prefect_in_the_street',
    title: 'The Prefect in the Street',
    worldLabel: 'The prefect of Egypt is killed in a riot at Alexandria',
    desc: 'They have killed the prefect at Alexandria. It was about bread, or taxes, or a remark; there are '
      + 'several accounts. In the villages the peasants have done what Egyptian peasants do, and simply '
      + 'left. Whole districts have gone to the marshes, and there is no one to read the '
      + 'assessment to.\n\n'
      + 'The Romans are talking about the worst trouble in Egypt for a generation. Then they remember what '
      + 'the last one was, and who is in the room, and ask if we have tried the dates.',
    forTag: 'both',
    decider: 'ROM',
    date: { y: 153, m: 8 },
    world: true,
    when: (ctx) => alive(ctx, 'ROM') && controls(ctx, 'ROM', 'Alexandria'),
    aiOption: 0,
    historical: 'Historia Augusta, Antoninus Pius 5.5 has the revolt, and Malalas XI the death of the prefect, whom he '
      + 'calls Deinarchos. An edict of 154 pardons peasants who had run away, if they came home to sow.',
    options: [{
      label: 'The dates are very good',
      tooltip: 'Alexandria and Memphis, where Rome holds them: +4 unrest and −20% tax for 36 months. Rome −80 talents.',
      effects: guard('prefect', (ctx, h) => {
        for (const n of ['Alexandria', 'Memphis']) {
          if (!controls(ctx, 'ROM', n)) continue;
          h.addProvinceModifier(ctx, n, {
            id: 'gone_to_the_marshes', name: 'Gone to the Marshes', months: 36, effects: { unrest: 4, taxMult: 0.8 },
          });
        }
        h.adjust(ctx, 'ROM', { treasury: -80 });
        h.chronicle(ctx, 'war', 'The prefect of Egypt is killed in the street at Alexandria. For once it is nothing to do with us.');
      }),
    }],
  },
  {
    id: 'ev115z_which_city_comes_first',
    title: 'Which City Comes First',
    desc: 'The delegation from Berenice has been waiting since Tuesday. The delegation from Ptolemais Barca got in on '
      + 'Wednesday, and is sitting on the other side of the room. Cyrene has not sent a delegation, '
      + 'since Cyrene is where the room is, and everybody has noticed that.\n\n'
      + 'Berenice would like the judge to sit there too, at least one month in the year. Barca would like it '
      + 'written down that it is as old as Cyrene. They went to three emperors about this, and have '
      + 'the letters, which they have had cut on marble. Each of them has brought the marble.',
    forTag: 'LUK',
    date: { y: 154, m: 5 },
    when: (ctx) => alive(ctx, 'LUK') && controls(ctx, 'LUK', 'Cyrene'),
    aiOption: 1,
    historical: 'The letters are real (SEG 28.1566): Hadrian and Antoninus to the Libyan cities about rank, games and '
      + 'assizes, the last in 154. Antoninus told Berenice no, because the governor had not the time.',
    options: [
      {
        label: 'The judge will go round. All five, in turn',
        tooltip: '−60 governance points: "The Judge Goes Round" (−0.6 unrest and −6% cost of governing, permanent). Settled Houses +10.',
        effects: guard('cities:0', (ctx, h) => {
          h.adjust(ctx, 'LUK', { gov: -60 });
          mod(ctx, 'LUK', 'the_judge_goes_round', 'The Judge Goes Round', { unrestAll: -0.6, adminMult: 0.94 });
          h.factionShift(ctx, 'LUK', 'settled', 10);
          h.chronicle(ctx, 'era', 'The judge is to sit in each of the five cities of Libya in turn. Emperors had said that there was not time. It takes eleven weeks.');
        }),
      },
      {
        label: 'Read them Antoninus\' letter, slowly',
        tooltip: '+40 influence points and "Cyrene Comes First" (+6% income) for twenty years; Cyrene +2 unrest for 24 months.',
        effects: guard('cities:1', (ctx, h) => {
          h.adjust(ctx, 'LUK', { infl: 40 });
          mod(ctx, 'LUK', 'cyrene_comes_first', 'Cyrene Comes First', { incomeMult: 1.06 }, 240);
          h.addProvinceModifier(ctx, 'Cyrene', {
            id: 'berenice_sulks', name: 'Berenice Sulks', months: 24, effects: { unrest: 2 },
          });
          h.chronicle(ctx, 'era', 'Berenice is told no for the fourth time, and for the first time by somebody who can see its face.');
        }),
      },
    ],
  },

  // ═══ The House, a generation later ═════════════════════════════════════════
  {
    id: 'ev115z_half_a_shekel',
    title: 'Half a Shekel',
    desc: 'It is half a shekel a head, every year, rich and poor the same. After Titus the Romans went on collecting '
      + 'it, for Jupiter. Now there is a House again, and somewhere to send it, and the boxes have begun '
      + 'to come in: from Nehardea, by camel; from Rome itself, hidden in a consignment of fish '
      + 'sauce.\n\n'
      + 'The treasurers have opened them on the steps. There is one from a village in Spain that no one '
      + 'has heard of. It has nineteen half shekels in it, and a note to say that there are really '
      + 'only sixteen of them, but that they did not like to send so few.',
    forTag: 'player',
    date: { y: 155, m: 2 },
    when: (ctx) => flag(ctx, 'houseRaised'),
    aiOption: 0,
    historical: 'Exodus 30:13–15 and m. Shekalim. After 70 Vespasian diverted the tax to the Capitol (Josephus, War '
      + 'VII.218). Everything after that here depends on a House that was not built.',
    options: [
      {
        label: 'Write back to all of them, by name',
        tooltip: '+50 influence points, +10 legitimacy and "Nineteen From Spain" (+12% pilgrim income, permanent).',
        effects: guard('shekel:0', (ctx, h) => {
          h.adjust(ctx, P(ctx), { infl: 50, legitimacy: 10 });
          mod(ctx, P(ctx), 'nineteen_from_spain', 'Nineteen From Spain', { pilgrimMult: 1.12 });
          h.chronicle(ctx, 'era', 'The treasurers of the House write a letter of thanks to sixteen people in Spain. It is still the only letter the village has ever had.');
        }),
      },
      {
        label: 'Count it, and mend the roof',
        tooltip: '+220 talents and "The Right Wood" (+5% income, permanent).',
        effects: guard('shekel:1', (ctx, h) => {
          h.adjust(ctx, P(ctx), { treasury: 220 });
          mod(ctx, P(ctx), 'the_right_wood', 'The Right Wood', { incomeMult: 1.05 });
          h.chronicle(ctx, 'era', 'The House is roofed again, with cedar this time. It has stopped creaking, and some of the priests say that they cannot concentrate.');
        }),
      },
    ],
  },
  {
    id: 'ev115z_the_man_who_counts_the_stones',
    title: 'The Man Who Counts the Stones',
    desc: 'They were cut for the House, and the permit was withdrawn, and they were put away. There are two hundred and '
      + 'twelve. A man was told to look after them until they were wanted. He counts them every '
      + 'morning. That was in the year 119.\n\n'
      + 'He has come in to hand over to his son. Everything is in order. There are two hundred and twelve, and one '
      + 'has a fig growing out of it, which he has entered separately. He asks, as he has at the end '
      + 'of each year, whether there are any instructions.',
    forTag: 'player',
    date: { y: 155, m: 2 },
    when: (ctx) => flag(ctx, 'houseStonesKept'),
    aiOption: 0,
    historical: 'Invented, out of Genesis Rabbah 64:10. In 1 Maccabees 4:46 the stones of the spoiled altar are put away in '
      + 'the same manner, "until a prophet should come to tell what to do with them".',
    options: [
      {
        label: 'The same as last year',
        tooltip: '+20 legitimacy and "Two Hundred and Twelve" (+0.2 legitimacy a month, permanent).',
        effects: guard('stones:0', (ctx, h) => {
          h.adjust(ctx, P(ctx), { legitimacy: 20 });
          mod(ctx, P(ctx), 'two_hundred_and_twelve', 'Two Hundred and Twelve', { legitimacyAdd: 0.2 });
          h.chronicle(ctx, 'era', 'The keeper of the stones retires, and his son begins. He counts two hundred and eleven, and there is a bad hour about the fig.');
        }),
      },
      {
        label: 'Build a school with them. Leave the fig',
        tooltip: '−40 talents: +50 governance points and "The House of Study" (−5% cost of governing and +5% growth, permanent); −8 legitimacy.',
        effects: guard('stones:1', (ctx, h) => {
          h.adjust(ctx, P(ctx), { treasury: -40, gov: 50, legitimacy: -8 });
          mod(ctx, P(ctx), 'the_house_of_study', 'The House of Study', { adminMult: 0.95, growthMult: 1.05 });
          h.chronicle(ctx, 'era', 'Two hundred and eleven stones cut for the Temple are built into a school. The children are not told until they ask why the walls are so good.');
        }),
      },
    ],
  },
  {
    id: 'ev115z_the_throne_again',
    title: 'The Throne, Again',
    worldLabel: 'Antoninus will not give back the throne of the Arsacids',
    desc: 'Trajan took it out of Ctesiphon on a wagon. Hadrian said that he would look into it. That is thirty-nine '
      + 'years ago; and the King of Kings has now written, for the third time, to ask whether anybody has '
      + 'looked.\n\n'
      + 'Antoninus is the kindest man who ever ran the world. He gives back estates. He has said no. Nobody can '
      + 'account for it. Our envoy, who has seen it, says that it is in a storeroom behind the '
      + 'Palatine with a dust-sheet on it, and that a cat sleeps there.',
    forTag: 'both',
    decider: 'ROM',
    date: { y: 155, m: 10 },
    world: true,
    when: (ctx) => alive(ctx, 'ROM') && alive(ctx, 'PAR') && !warBetween(ctx, 'ROM', 'PAR'),
    aiOption: 0,
    historical: 'Historia Augusta, Antoninus Pius 9.7, which adds that he turned the Parthian king back from Armenia '
      + 'with a letter. Six years later a letter was not enough.',
    options: [{
      label: 'The cat is not disturbed',
      tooltip: 'Rome and Parthia: opinions −70 both ways. Parthia for ten years: "The Empty Platform" (+6% manpower and +5% morale).',
      effects: guard('cat', (ctx, h) => {
        opinion(ctx, 'ROM', 'PAR', -70);
        opinion(ctx, 'PAR', 'ROM', -70);
        mod(ctx, 'PAR', 'the_empty_platform', 'The Empty Platform', { manpowerMult: 1.06, moraleMult: 1.05 }, 120);
        h.chronicle(ctx, 'diplomacy', 'Antoninus refuses to give back the golden throne. Vologases holds his audiences standing, next to a platform with nothing on it.');
      }),
    }],
  },
  {
    id: 'ev115z_yarhais_camels',
    title: 'Yarhai\'s Camels',
    desc: 'Palmyra has put up another statue to him. They are running out of columns. Marcus Ulpius Yarhai is not a king, or a '
      + 'general; he is a man who knows somebody at every well between Palmyra and the Gulf, and he '
      + 'will see to it that your camels arrive. This year some men have even come in by ship, from '
      + 'the mouths of the Indus, in a boat belonging to one Honainu, and they have put up a statue '
      + 'as well.\n\n'
      + 'His agent is here. He does not ask for money. He has asked what we make, and who we are afraid of, '
      + 'and written down both.',
    forTag: 'player',
    date: { y: 156, m: 11 },
    aiOption: 0,
    historical: 'IPalmyra 249–250 and others, 155–159: caravans from Spasinou Charax, and merchants back from "Scythia", '
      + 'the Indus delta, in the ship of Honainu, all thank Yarhai in stone.',
    options: [
      {
        label: 'Put our cargo on his camels',
        tooltip: '−100 talents: "Yarhai Sees to It" (+14% trade) for twenty years.',
        effects: guard('camels:0', (ctx, h) => {
          h.adjust(ctx, P(ctx), { treasury: -100 });
          mod(ctx, P(ctx), 'yarhai_sees_to_it', 'Yarhai Sees to It', { tradeMult: 1.14 }, 240);
          h.chronicle(ctx, 'era', 'Our goods go to the Gulf with Yarhai of Palmyra. The camels arrive. We are told what a statue costs.');
        }),
      },
      {
        label: 'Tell him who we are afraid of, and ask what he hears',
        tooltip: '+35 influence points, +25 martial points.',
        effects: guard('camels:1', (ctx, h) => {
          h.adjust(ctx, P(ctx), { infl: 35, mar: 25 });
          h.chronicle(ctx, 'diplomacy', 'Yarhai\'s agent tells us that horses are getting dear in Media. He says it as if it were about horses.');
        }),
      },
    ],
  },
  {
    id: 'ev115z_a_man_called_trypho',
    title: 'A Man Called Trypho',
    desc: 'He got out of the war, and ended up in Corinth, and then Ephesus, and took up philosophy, because it was '
      + 'warm in the colonnades. One morning a man in a philosopher\'s cloak was walking there, and '
      + 'Trypho said good morning, and the man turned out to be a Christian.\n\n'
      + 'They argued for two days. At the end of it neither had moved an inch. Trypho said that he had enjoyed '
      + 'it very much, and that if they could do it more often it would be a help with the scriptures; '
      + 'and that since the other was about to sail, he should think of them as friends. The other man has '
      + 'published it. He gives himself nearly all the lines.',
    forTag: 'player',
    date: { y: 157, m: 6 },
    aiOption: 0,
    historical: 'Justin Martyr, Dialogue with Trypho, about 155–160. Trypho is "a Hebrew of the circumcision, a fugitive '
      + 'from the war lately carried on". He is courteous to the last page. He may be invented.',
    options: [
      {
        label: 'Ask him home, to write down his half',
        tooltip: '−40 talents: +40 influence points and "Trypho\'s Half" (+0.15 legitimacy a month, permanent).',
        effects: guard('trypho:0', (ctx, h) => {
          h.adjust(ctx, P(ctx), { treasury: -40, infl: 40 });
          mod(ctx, P(ctx), 'tryphos_half', 'Trypho\'s Half', { legitimacyAdd: 0.15 });
          h.chronicle(ctx, 'era', 'Trypho has come home and is writing down what he said. It is shorter than the other man\'s book, and has more questions in it.');
        }),
      },
      {
        label: 'Leave him there. He is the best envoy we have',
        tooltip: '+20 influence points and "Good Morning at Ephesus" (+6% trade and −0.2 unrest) for twenty years.',
        effects: guard('trypho:1', (ctx, h) => {
          h.adjust(ctx, P(ctx), { infl: 20 });
          mod(ctx, P(ctx), 'good_morning_at_ephesus', 'Good Morning at Ephesus', { tradeMult: 1.06, unrestAll: -0.2 }, 240);
          h.chronicle(ctx, 'era', 'We have an unpaid representative in the colonnade at Ephesus, who says good morning to everybody.');
        }),
      },
    ],
  },
  {
    id: 'ev115z_the_feast_at_oxyrhynchus',
    title: 'The Feast at Oxyrhynchus',
    desc: 'A man has come back from up the river, where he sells rope, and he was there for the festival. It is a big '
      + 'day. There is wrestling for the boys. They shut the shops and put garlands on the gate and '
      + 'everyone is given a cake.\n\n'
      + 'He asked what it was for. They told him that it was for the victory over the Jews. They were '
      + 'perfectly nice about it. None of them was old enough to have been there. A woman told him he must try '
      + 'the cake; and he says that he stood in the street for some time, holding it, and would like '
      + 'us to tell him what he ought to have done.',
    forTag: 'LUK',
    date: { y: 159, m: 9 },
    when: (ctx) => alive(ctx, 'LUK') && controls(ctx, 'ROM', 'Oxyrhynchus'),
    aiOption: 0,
    historical: 'CPJ II 450, a petition of 199/200, says that Oxyrhynchus still kept a yearly festival for the victory in '
      + '"the war against the Jews". The cake is not mentioned.',
    options: [
      {
        label: 'Eaten it. Then told them where he was from',
        tooltip: '+45 influence points and "The Rope Seller" (+6% trade and −0.3 unrest, permanent).',
        effects: guard('cake:0', (ctx, h) => {
          h.adjust(ctx, 'LUK', { infl: 45 });
          mod(ctx, 'LUK', 'the_rope_seller', 'The Rope Seller', { tradeMult: 1.06, unrestAll: -0.3 });
          h.chronicle(ctx, 'era', 'A seller of rope goes back to Oxyrhynchus for the festival, with cakes. There is a silence. Then somebody asks what is in them.');
        }),
      },
      {
        label: 'Brought it home. We will put it with the other papers',
        tooltip: '+50 martial points and "The Cake in the Archive" (+5% manpower and +4% morale, permanent). Marchers +15.',
        effects: guard('cake:1', (ctx, h) => {
          h.adjust(ctx, 'LUK', { mar: 50 });
          mod(ctx, 'LUK', 'the_cake_in_the_archive', 'The Cake in the Archive', { manpowerMult: 1.05, moraleMult: 1.04 });
          h.factionShift(ctx, 'LUK', 'marchers', 15);
          h.chronicle(ctx, 'era', 'There is a cake in the archive of the state, in a box, with a date on it. Recruits are taken to see it.');
        }),
      },
    ],
  },

  // ═══ The same war again ════════════════════════════════════════════════════
  {
    id: 'ev115z_equanimity',
    title: 'Equanimity',
    worldLabel: 'Antoninus Pius dies; there are two emperors',
    desc: 'He ate too much Alpine cheese at dinner. He was sick in the night, and had a fever by the morning; and on '
      + 'the third day he had the golden statue of Fortune carried into Marcus\' bedroom, and the '
      + 'officer of the guard came for the watchword. The Emperor said "equanimity", and turned over '
      + 'as though to go to sleep.\n\n'
      + 'He reigned for twenty-two years, and the worst thing he did was about a chair. Marcus has made his '
      + 'brother Lucius emperor too, so that there are now two of them, which has never been tried. One '
      + 'is a philosopher. The other one is fun.',
    forTag: 'both',
    decider: 'ROM',
    date: { y: 161, m: 3 },
    world: true,
    major: true,
    when: (ctx) => alive(ctx, 'ROM'),
    aiOption: 0,
    historical: 'Historia Augusta, Antoninus Pius 12.4–6, cheese included. Marcus Aurelius and Lucius Verus were the first '
      + 'two emperors to reign together as equals.',
    options: [{
      label: 'As though to go to sleep',
      tooltip: 'Marcus Aurelius becomes Emperor, with Lucius Verus as his heir: Rome +10 legitimacy and +20 martial points.',
      effects: guard('equanimity', (ctx, h) => {
        h.setRuler(ctx, 'ROM', { name: 'Marcus Aurelius', title: 'Emperor', gov: 5, infl: 4, mar: 2, age: 39 });
        h.setHeir(ctx, 'ROM', { name: 'Lucius Verus', gov: 2, infl: 3, mar: 3, age: 30 });
        h.adjust(ctx, 'ROM', { legitimacy: 10, mar: 20 });
        h.chronicle(ctx, 'ruler', 'Antoninus Pius dies of a cheese. Marcus and Lucius are emperors together, and in the East somebody has been waiting for exactly this.');
      }),
    }],
  },
  {
    id: 'ev115z_elegeia',
    title: 'The Snake With the Linen Head',
    worldLabel: 'Parthia crosses into Armenia; a legion is destroyed',
    desc: 'There is a god on the Black Sea who is a snake. He has hair, and a human face made of linen, and a '
      + 'prophet called Alexander, who works the jaw with a horsehair. Before he marched against the '
      + 'Parthians Severianus, the governor of Cappadocia, asked the snake. The snake saw him coming '
      + 'home to Rome with sunbeams on his head.\n\n'
      + 'He took one legion into Armenia. At Elegeia the horse-archers went round it, and went on going round it '
      + 'for three days. The prophet has since amended the oracle; the corrected copy advises against '
      + 'going. The King of Kings is in Armenia, and the governor of Syria has run away, and it is 116 '
      + 'again with the sides changed over.',
    forTag: 'both',
    decider: 'PAR',
    date: { y: 161, m: 10 },
    world: true,
    major: true,
    when: (ctx) => alive(ctx, 'ROM') && alive(ctx, 'PAR') && free(ctx, 'ROM') && free(ctx, 'PAR'),
    aiOption: 0,
    historical: 'Lucian, Alexander 27, for the oracle and its correction; Dio LXXI.2 for the legion. Which legion it was is '
      + 'not recorded.',
    options: [{
      label: 'The corrected copy',
      tooltip: 'Parthia goes to war with Rome, and neither will talk until it is over. Rome −5,000 manpower; Parthia +30 martial points and "Round and Round" (+8% morale) for 18 months.',
      effects: guard('elegeia', (ctx, h) => {
        clearTruce(ctx, 'PAR', 'ROM');
        const w = easternWar(ctx) || h.declareWar(ctx, 'PAR', 'ROM', 'The War of the Two Emperors');
        if (w) w.noNegotiation = true;
        h.adjust(ctx, 'ROM', { manpower: -5000 });
        h.adjust(ctx, 'PAR', { mar: 30 });
        mod(ctx, 'PAR', 'round_and_round', 'Round and Round', { moraleMult: 1.08 }, 18);
        h.chronicle(ctx, 'war', 'A legion is destroyed at Elegeia on the advice of a snake. Rome and Parthia are at war on the two rivers, forty-five years after the last time.');
      }),
    }],
  },
  {
    id: 'ev115z_two_letters_in_one_week',
    title: 'Two Letters in One Week',
    desc: 'The first is from the King of Kings. He reminds us of 116. He says that there are Jews in every city he '
      + 'rules, that they have never been burned out of one, and that he does not need to say who '
      + 'else can say so. He would like some men.\n\n'
      + 'The second is from Rome. It is very short and very tired. It says that Lucius Caesar is on his way east '
      + 'with three legions, and it hopes that it will not be necessary for anybody to do anything.\n\n'
      + 'The council has both of them on the table. The old men want to answer the second. Everybody under fifty '
      + 'is reading the first.',
    forTag: 'player',
    date: { y: 161, m: 12 },
    major: true,
    when: (ctx) => !!easternWar(ctx),
    aiOption: 0,
    historical: 'No such letters survive. In the history that happened there was no Jewish state to write to, and the '
      + 'communities of both empires are silent about this war.',
    options: [
      {
        label: 'Shut the gates. Two empires are fighting over a chair',
        tooltip: 'You stay out of the war; if a lord or an ally has already marched you into it, you go home. "The Gates Shut": −0.5 unrest and +8% trade for 60 months. +1 stability. Opinions of you: Rome −10, Parthia −30.',
        effects: guard('letters:0', (ctx, h) => {
          leaveTheWar(ctx);
          h.setFlag(ctx, 'gatesShutIn161', true);
          h.adjust(ctx, P(ctx), { stability: 1 });
          mod(ctx, P(ctx), 'the_gates_shut', 'The Gates Shut', { unrestAll: -0.5, tradeMult: 1.08 }, 60);
          opinion(ctx, 'ROM', P(ctx), -10);
          opinion(ctx, 'PAR', P(ctx), -30);
          h.chronicle(ctx, 'diplomacy', 'Both letters are answered by the same courier, in the same words. He is told not to mix them up, and sees that it does not matter.');
        }),
      },
      {
        label: 'Ride. This is the war we asked for in 116',
        when: (ctx) => !!easternWar(ctx) && (ctx.game.tags[P(ctx)] || {}).overlord !== who(ctx, 'ROM'),
        tooltip: 'You enter the war against Rome at Parthia\'s side, unless a truce forbids it, and there is no peace table until the empires make theirs. −100 talents; +3,000 manpower, +10 legitimacy, "Forty-Five Years Late" (+8% morale and +5% reinforcement) for 60 months. Opinions of you: Parthia +100, Rome −100.',
        effects: guard('letters:1', (ctx, h) => {
          const w = easternWar(ctx);
          if (w && sideOf(ctx, w, P(ctx)) && sideOf(ctx, w, P(ctx)) === sideOf(ctx, w, 'ROM')) leaveTheWar(ctx);
          else if (w && !warBetween(ctx, P(ctx), 'ROM')) h.joinWar(ctx, w, P(ctx), sideOf(ctx, w, 'PAR'));
          h.setFlag(ctx, 'rodeIn161', true);
          h.adjust(ctx, P(ctx), { treasury: -100, manpower: 3000, legitimacy: 10 });
          mod(ctx, P(ctx), 'forty_five_years_late', 'Forty-Five Years Late', { moraleMult: 1.08, reinforceMult: 1.05 }, 60);
          opinion(ctx, 'PAR', P(ctx), 100);
          opinion(ctx, 'ROM', P(ctx), -100);
          h.chronicle(ctx, 'war', 'We ride with the King of Kings. The young men are singing something their grandmothers taught them, and have most of the words.');
        }),
      },
    ],
  },
  {
    id: 'ev115z_the_emperor_at_daphne',
    title: 'The Emperor at Daphne',
    worldLabel: 'Rome takes back Armenia; Lucius Verus is at the races',
    desc: 'Lucius Caesar is conducting the war from Daphne, outside Antioch, where there are cypresses. It took him most '
      + 'of a year to get there, because of the hunting. He has a mistress from Smyrna called Panthea. She '
      + 'said that she did not care for the beard, and he has shaved it off.\n\n'
      + 'Meanwhile the war is going extremely well. His generals are all very good, and are left entirely alone. One '
      + 'of them has taken the capital of Armenia and burned it and built a better one. The gamblers '
      + 'of Antioch have made up songs about the beard.',
    forTag: 'both',
    decider: 'ROM',
    date: { y: 163, m: 7 },
    world: true,
    when: (ctx) => !!easternWar(ctx),
    aiOption: 0,
    historical: 'Historia Augusta, Verus 6–7; Lucian wrote two dialogues in praise of Panthea. Statius Priscus took Artaxata '
      + 'in 163, and Sohaemus was put on the Armenian throne.',
    options: [{
      label: 'The songs are quite good',
      tooltip: 'Rome for 36 months: "Left Entirely Alone" (+8% discipline and +10% reinforcement). Armenia, if it stands, is given King Sohaemus: its opinion of Rome +100.',
      effects: guard('daphne', (ctx, h) => {
        mod(ctx, 'ROM', 'left_entirely_alone', 'Left Entirely Alone', { disciplineMult: 1.08, reinforceMult: 1.1 }, 36);
        if (alive(ctx, 'ARM') && !isPlayer(ctx, 'ARM')) {
          h.setRuler(ctx, 'ARM', { name: 'Sohaemus', title: 'King', gov: 2, infl: 3, mar: 1, age: 42 });
          opinion(ctx, 'ARM', 'ROM', 100);
        }
        h.chronicle(ctx, 'war', 'Armenia has a new capital and a new king, and Lucius Verus has no beard. The coins show him with one.');
      }),
    }],
  },
  {
    id: 'ev115z_the_boats_again',
    title: 'The Boats, Again',
    desc: 'Avidius Cassius is building boats. He is doing it at Zeugma, on the other river, out of other woods; but the '
      + 'riders who saw it came home at a gallop, and the word went through Arbela in one hour, from '
      + 'the gate to the top of the hill, and people came out of their doors and stood there.\n\n'
      + 'There is one man left who was on the bank in 116. He is asked what one does. He thinks about it. He says that '
      + 'the thing nobody tells you is how much noise there is, from the hammers, for weeks; and then one '
      + 'morning it stops.',
    forTag: 'ADI',
    date: { y: 165, m: 4 },
    when: (ctx) => alive(ctx, 'ADI') && !!easternWar(ctx),
    aiOption: 1,
    historical: 'Cassius crossed the Euphrates on a bridge of boats in 165 (Dio LXXI.3). Roman troops reached Media. '
      + 'Nothing is recorded of Adiabene in this war.',
    options: [
      {
        label: 'Man the bank',
        tooltip: '−100 talents: +5,000 manpower and "The Second Bank" (+8% morale and +1 hill-country defence) for 36 months. Riders +15.',
        effects: guard('boats:0', (ctx, h) => {
          h.adjust(ctx, 'ADI', { treasury: -100, manpower: 5000 });
          mod(ctx, 'ADI', 'the_second_bank', 'The Second Bank', { moraleMult: 1.08, hillDefBonus: 1 }, 36);
          h.factionShift(ctx, 'ADI', 'riders', 15);
          h.chronicle(ctx, 'war', 'The bank of the Tigris is manned, as in 116. The old man is put in a chair at the front, and asked to say when it goes quiet.');
        }),
      },
      {
        label: 'Get the villages up into the hills, now, early',
        tooltip: '−60 talents: +12 legitimacy and "Up in Good Time" (−0.8 unrest and +6% growth) for ten years. Proselytes +10, Caravans +10.',
        effects: guard('boats:1', (ctx, h) => {
          h.adjust(ctx, 'ADI', { treasury: -60, legitimacy: 12 });
          mod(ctx, 'ADI', 'up_in_good_time', 'Up in Good Time', { unrestAll: -0.8, growthMult: 1.06 }, 120);
          h.factionShift(ctx, 'ADI', 'proselytes', 10);
          h.factionShift(ctx, 'ADI', 'caravans', 10);
          h.chronicle(ctx, 'era', 'The river villages of Adiabene are in the hills before the boats are finished. They took the doors with them. Somebody remembered about the doors.');
        }),
      },
    ],
  },

  // ═══ Fifty years ═══════════════════════════════════════════════════════════
  {
    id: 'ev115z_the_fiftieth_year',
    title: 'The Fiftieth Year',
    desc: '"And you shall hallow the fiftieth year, and proclaim liberty throughout the land to all its inhabitants; and '
      + 'you shall return every man to his possession, and every man to his family."\n\n'
      + 'It is fifty years this autumn since the hills above the sea. Somebody counted, and the whole country has '
      + 'been counting since. The slaves are to go free; that is clear enough. But every man to '
      + 'his possession, the lawyers say: which one? The house by the harbor at Salamis? The garden in '
      + 'the Delta quarter, that is a tannery now? A woman has brought in a key. It is her grandmother\'s. '
      + 'She has never seen the door. She puts it on the table, and asks what it opens.',
    forTag: 'LUK',
    date: { y: 165, m: 10 },
    major: true,
    when: (ctx) => alive(ctx, 'LUK'),
    aiOption: 0,
    historical: 'Leviticus 25:10. The sages held that the Jubilee lapsed when the tribes went into exile, and that it '
      + 'returns when all its inhabitants are in the land (b. Arakhin 32b). By 165 there had been no Jews at Cyrene '
      + 'for forty-eight years.',
    options: [
      {
        label: 'Blow the horn. Here. This is the possession',
        tooltip: '+2 stability, +25 legitimacy and "The Jubilee" (−1 unrest and +8% growth, permanent); −150 talents. Settled Houses +25.',
        effects: guard('jubilee:0', (ctx, h) => {
          h.adjust(ctx, 'LUK', { stability: 2, legitimacy: 25, treasury: -150 });
          mod(ctx, 'LUK', 'the_jubilee', 'The Jubilee', { unrestAll: -1, growthMult: 1.08 });
          h.factionShift(ctx, 'LUK', 'settled', 25);
          h.chronicle(ctx, 'era', 'The horn is blown for the fiftieth year. The slaves go out of the houses, and some of them come back in the evening for their things, and are asked to stay to supper.');
        }),
      },
      {
        label: 'Hang up the key, where everyone can see it',
        tooltip: '+15 legitimacy, +80 influence points and "The Hall of Keys" (+0.3 legitimacy a month and +5% morale, permanent). Marchers +25.',
        effects: guard('jubilee:1', (ctx, h) => {
          h.adjust(ctx, 'LUK', { legitimacy: 15, infl: 80 });
          mod(ctx, 'LUK', 'the_hall_of_keys', 'The Hall of Keys', { legitimacyAdd: 0.3, moraleMult: 1.05 });
          h.factionShift(ctx, 'LUK', 'marchers', 25);
          h.chronicle(ctx, 'era', 'There is a wall with keys on it: from Salamis, from the Delta quarter, from towns that are only a name. By the spring there are four thousand, and when the door opens they move.');
        }),
      },
    ],
  },
  {
    id: 'ev115z_the_chest_in_the_temple',
    title: 'The Gold Chest',
    worldLabel: 'Avidius Cassius burns Seleucia and Ctesiphon',
    desc: 'Seleucia opened its gates to him. It is a Greek city, and it came out with garlands. Cassius accepted the '
      + 'garlands, and stayed a few weeks, and then there was some disagreement about supplies, and he '
      + 'burned it, with about four hundred thousand people\'s worth of houses; and then he crossed the '
      + 'river and pulled down the King of Kings\' palace.\n\n'
      + 'In the temple of Apollo the soldiers went past a bronze Heracles with writing on his legs. Behind him was '
      + 'an old gold chest. They thought that there would be something in it, and somebody put the point '
      + 'of a sword under the lid.',
    forTag: 'both',
    decider: 'ROM',
    date: { y: 165, m: 12 },
    world: true,
    major: true,
    when: (ctx) => !!easternWar(ctx),
    aiOption: 0,
    historical: 'Dio LXXI.2–3; Historia Augusta, Verus 8, where the pestilence comes out of a chest in the temple of Apollo. '
      + 'Eutropius (VIII.10) has the four hundred thousand. The Historia blames Cassius, who broke an agreement.',
    options: [{
      label: 'Under the lid',
      tooltip: 'Rome occupies Dura-Europos and Seleucia-Ctesiphon where Parthia still holds them. Seleucia-Ctesiphon: −60% tax and +3 unrest for 120 months. Rome +250 talents; Parthia −2 stability and −20 legitimacy.',
      effects: guard('chest', (ctx, h) => {
        for (const n of ['Dura-Europos', 'Seleucia-Ctesiphon']) {
          if (controls(ctx, 'PAR', n)) h.changeController(ctx, n, 'ROM');
        }
        h.addProvinceModifier(ctx, 'Seleucia-Ctesiphon', {
          id: 'burned_by_cassius', name: 'Burned by Cassius', months: 120, effects: { taxMult: 0.4, unrest: 3 },
        });
        h.adjust(ctx, 'ROM', { treasury: 250 });
        h.adjust(ctx, 'PAR', { stability: -2, legitimacy: -20 });
        h.setFlag(ctx, 'ctesiphonFellAgain', true);
        h.chronicle(ctx, 'war', 'Cassius burns Seleucia, which had opened its gates, and Ctesiphon, which had not. The army starts home. Several of the men are not feeling well.');
      }),
    }],
  },
  {
    id: 'ev115z_the_lamp_by_the_door',
    title: 'The Lamp by the Door',
    desc: 'Queen Helena gave the Temple a golden lamp. It hung over the door, and when the sun came up it caught the '
      + 'light and threw sparks, and everyone in Jerusalem knew that it was time to say the Shema. '
      + 'Titus had it melted. That is ninety-six years ago. The house has been through Trajan since '
      + 'then, and most of Cassius.\n\n'
      + 'The goldsmiths of Arbela have made another one. Nobody asked them to. They have brought it up the hill under a '
      + 'cloth. It is a good deal too big for any door we have, and they would like to know where '
      + 'to hang it.',
    forTag: 'ADI',
    date: { y: 166, m: 2 },
    major: true,
    when: (ctx) => alive(ctx, 'ADI'),
    aiOption: 1,
    historical: 'm. Yoma 3:10 and b. Yoma 37b, where the sparks show the hour for the Shema. There were '
      + 'still Jews at Arbela in the twentieth century.',
    options: [
      {
        label: 'In Jerusalem. Somebody will have to build a door',
        tooltip: '−120 talents: +30 legitimacy, +60 influence points and "The Lamp Sent West" (+0.3 legitimacy a month, permanent). Proselytes +25.',
        effects: guard('lamp:0', (ctx, h) => {
          h.adjust(ctx, 'ADI', { treasury: -120, legitimacy: 30, infl: 60 });
          mod(ctx, 'ADI', 'the_lamp_sent_west', 'The Lamp Sent West', { legitimacyAdd: 0.3 });
          h.factionShift(ctx, 'ADI', 'proselytes', 25);
          h.chronicle(ctx, 'era', 'A golden lamp goes from Arbela to Jerusalem by night, under hay. It is said to be in a cellar there. It is said that some mornings there is light under the door.');
        }),
      },
      {
        label: 'From the top of the citadel, facing east',
        tooltip: '−60 talents: +2 stability, +20 legitimacy and "The Hour for the Shema" (−0.8 unrest and +6% growth, permanent). Caravans +15, Proselytes +10.',
        effects: guard('lamp:1', (ctx, h) => {
          h.adjust(ctx, 'ADI', { treasury: -60, stability: 2, legitimacy: 20 });
          mod(ctx, 'ADI', 'the_hour_for_the_shema', 'The Hour for the Shema', { unrestAll: -0.8, growthMult: 1.06 });
          h.factionShift(ctx, 'ADI', 'caravans', 15);
          h.factionShift(ctx, 'ADI', 'proselytes', 10);
          h.chronicle(ctx, 'era', 'The lamp is hung at the top of Arbela. At sunrise it throws sparks as far as the river, and the whole plain says the Shema, or at any rate wakes up.');
        }),
      },
    ],
  },
  {
    id: 'ev115z_the_two_rivers_again',
    title: 'The Two Rivers, Again',
    worldLabel: 'Rome and Parthia make peace',
    desc: 'It is over. There was no ceremony. The King of Kings came down out of the hills when the soldiers had gone, '
      + 'and had a look at where the palace had been, and sent a secretary. Rome keeps Dura, a caravan '
      + 'town on a cliff. Everything else goes back to where it was.\n\n'
      + 'So the two armies have marched to the Gulf and back, twice, in one old woman\'s lifetime, and have moved the '
      + 'line by about four days\' ride. Nobody has said anything about the throne.',
    forTag: 'both',
    decider: 'ROM',
    date: { y: 166, m: 4 },
    world: true,
    when: (ctx) => !!easternWar(ctx),
    aiOption: 0,
    historical: 'The terms are not recorded. Dura-Europos was Roman from 165 until the Persians took it in 256. Lucius '
      + 'celebrated his triumph at Rome in October 166.',
    options: [{
      label: 'Four days\' ride',
      tooltip: 'The war between Rome and Parthia ends on its old frontiers, except that Parthia loses Dura-Europos to Rome. Any other court still at war has to make its own peace.',
      effects: guard('rivers', (ctx, h) => {
        h.endWar(ctx, 'ROM', 'PAR', null);
        if (ownedBy(ctx, 'Dura-Europos', 'PAR')) h.changeOwner(ctx, 'Dura-Europos', 'ROM');
        h.chronicle(ctx, 'peace', 'Rome and Parthia make peace on the two rivers, as in 117, and for the same reasons.');
      }),
    }],
  },
  {
    id: 'ev115z_what_the_shut_gate_saw',
    title: 'What the Shut Gate Saw',
    desc: 'They went past for four years. First one army, and then the other; then the first one again, with fewer '
      + 'wagons. We sold them water. The gatekeeper made a mark on the post for every thousand men going '
      + 'east, and another for every thousand coming back, and has come to show us the post.\n\n'
      + 'The young men who wanted to ride are four years older. One of them has told the council that he still thinks '
      + 'we were wrong. He said it quite calmly. He has two children now, and had brought one of them '
      + 'with him, because there was nobody to leave it with.',
    forTag: 'player',
    date: { y: 166, m: 5 },
    when: (ctx) => flag(ctx, 'gatesShutIn161'),
    aiOption: 0,
    historical: 'A hypothetical, like the letters.',
    options: [
      {
        label: 'Keep the post',
        tooltip: '+15 legitimacy and "The Marks on the Post" (−0.6 unrest and +8% growth, permanent).',
        effects: guard('post:0', (ctx, h) => {
          h.adjust(ctx, P(ctx), { legitimacy: 15 });
          mod(ctx, P(ctx), 'the_marks_on_the_post', 'The Marks on the Post', { unrestAll: -0.6, growthMult: 1.08 });
          h.chronicle(ctx, 'era', 'The gatepost is kept. There are a hundred and sixty marks on one side of it, and ninety-four on the other.');
        }),
      },
      {
        label: 'Give the young man a seat on the council',
        tooltip: '+50 governance points, +40 martial points and "Somebody Who Disagrees" (−5% cost of governing and +5% manpower, permanent).',
        effects: guard('post:1', (ctx, h) => {
          h.adjust(ctx, P(ctx), { gov: 50, mar: 40 });
          mod(ctx, P(ctx), 'somebody_who_disagrees', 'Somebody Who Disagrees', { adminMult: 0.95, manpowerMult: 1.05 });
          h.chronicle(ctx, 'era', 'The council has a new member, who votes against most things. It is found that the remaining things are better.');
        }),
      },
    ],
  },
  {
    id: 'ev115z_going_home_from_it',
    title: 'Going Home From It',
    desc: 'The King of Kings has made his peace, and has sent us a robe. It is a very good robe. There is nothing in the '
      + 'letter about Rome, or about what is to happen to people who were at war with Rome because he '
      + 'had asked them.\n\n'
      + 'The captains have come in. They went out as boys who knew all the songs. They were good; everybody says so; they '
      + 'did some of the things in the songs. They have brought back the standard, and a good many '
      + 'pairs of shoes. They would like to know whether we have finished.',
    forTag: 'player',
    date: { y: 166, m: 5 },
    major: true,
    when: (ctx) => flag(ctx, 'rodeIn161'),
    aiOption: 0,
    historical: 'A hypothetical. The robe is the ordinary present from an Arsacid to a king who had been useful.',
    options: [
      {
        label: 'Finished. We keep what we are standing on',
        tooltip: 'If you are at war with Rome, it ends on the ground as it stands. +1 stability, +10 legitimacy and "The Songs, Corrected" (+6% discipline and −0.4 unrest, permanent).',
        effects: guard('home:0', (ctx, h) => {
          const w = warBetween(ctx, P(ctx), 'ROM');
          if (w) h.endWar(ctx, P(ctx), 'ROM', sideOf(ctx, w, P(ctx)), { keep: () => true });
          h.adjust(ctx, P(ctx), { stability: 1, legitimacy: 10 });
          mod(ctx, P(ctx), 'the_songs_corrected', 'The Songs, Corrected', { disciplineMult: 1.06, unrestAll: -0.4 });
          h.chronicle(ctx, 'peace', 'The captains come home from the war of the two emperors. They have put some extra verses in the songs, and nobody sings those to children.');
        }),
      },
      {
        label: 'Not while they are this tired',
        tooltip: 'If you are at war with Rome, it goes on. +80 martial points, +4,000 manpower and "The Robe Sent Back" (+10% morale) for 60 months; +0.5 unrest for 60 months. Parthia\'s opinion of you −40.',
        effects: guard('home:1', (ctx, h) => {
          h.adjust(ctx, P(ctx), { mar: 80, manpower: 4000 });
          mod(ctx, P(ctx), 'the_robe_sent_back', 'The Robe Sent Back', { moraleMult: 1.1, unrestAll: 0.5 }, 60);
          opinion(ctx, 'PAR', P(ctx), -40);
          h.chronicle(ctx, 'war', 'The robe goes back to the King of Kings. We have pointed out that it was not a robe we were fighting for.');
        }),
      },
    ],
  },
  {
    id: 'ev115z_what_was_in_the_chest',
    title: 'What Was in the Chest',
    worldLabel: 'The plague comes west with the army',
    desc: 'It begins with a fever and a great thirst. On the ninth day there is a rash, black, over the whole body, and then '
      + 'you live or you do not. It came up the river with the army. It has been at Nisibis and '
      + 'Antioch and Smyrna; it is at Rome by now, where they are taking them out on carts. It does not seem to '
      + 'have an opinion about anybody.\n\n'
      + 'There is a case here, in the street behind the prayer-house. It is a soldier\'s child. The doctor has shut '
      + 'the door, and is standing on the inside of it. He calls through to ask what the government '
      + 'would like. Everybody in the street has come out to hear what we say. Somebody in the crowd, '
      + 'quite an old woman, has brought a kettle.',
    forTag: 'player',
    date: { y: 166, m: 10 },
    world: true,
    major: true,
    aiOption: 0,
    historical: 'The Antonine Plague, probably smallpox; Galen describes the rash and the ninth day. It went on for fifteen '
      + 'years and may have killed a tenth of the Empire. No Jewish source mentions it.',
    options: [
      {
        label: 'Open the door, and take in some water',
        tooltip: '−5,000 manpower, −80 talents: +30 legitimacy, +1 stability and "The Ones Who Went In" (+0.3 legitimacy a month and +5% growth, permanent). Rome −15,000 manpower, Parthia −8,000; Antioch, Alexandria, Smyrna and Seleucia-Ctesiphon lose 25% of their tax for 60 months.',
        effects: guard('plague:0', (ctx, h) => {
          thePlague(ctx);
          h.adjust(ctx, P(ctx), { manpower: -5000, treasury: -80, legitimacy: 30, stability: 1 });
          mod(ctx, P(ctx), 'the_ones_who_went_in', 'The Ones Who Went In', { legitimacyAdd: 0.3, growthMult: 1.05 });
          h.chronicle(ctx, 'era', 'The plague is here. A woman with a copper kettle went in first. She said that it was only going to spill.');
        }),
      },
      {
        label: 'Close the harbors. Close the roads. Burn the bedding',
        tooltip: '−1,500 manpower, −200 talents: "The Year of Closed Doors" (−15% trade and +0.5 unrest) for 36 months, +60 governance points. Rome −15,000 manpower, Parthia −8,000; Antioch, Alexandria, Smyrna and Seleucia-Ctesiphon lose 25% of their tax for 60 months.',
        effects: guard('plague:1', (ctx, h) => {
          thePlague(ctx);
          h.adjust(ctx, P(ctx), { manpower: -1500, treasury: -200, gov: 60 });
          mod(ctx, P(ctx), 'the_year_of_closed_doors', 'The Year of Closed Doors', { tradeMult: 0.85, unrestAll: 0.5 }, 36);
          h.chronicle(ctx, 'era', 'The harbors are shut, and the plague mostly goes round us. The child in the street behind the prayer-house gets better. Nobody can say why.');
        }),
      },
    ],
  },
];

// What came out of it goes everywhere, whatever our own street decides.
function thePlague(ctx) {
  const h = ctx.helpers;
  if (alive(ctx, 'ROM')) h.adjust(ctx, 'ROM', { manpower: -15000, warExhaustion: 2 });
  if (alive(ctx, 'PAR')) h.adjust(ctx, 'PAR', { manpower: -8000 });
  for (const n of ['Antioch', 'Alexandria', 'Smyrna', 'Seleucia-Ctesiphon']) {
    h.addProvinceModifier(ctx, n, {
      id: 'the_ninth_day', name: 'The Ninth Day', months: 60, effects: { taxMult: 0.75, unrest: 1 },
    });
  }
  h.setFlag(ctx, 'theChestOpened', true);
}
