// js/data/era_ideas.js — the ideas of the age (SPEC §179). DOM-free data +
// pure helpers, the institutions.js pattern: one module owns the whole table.
//
// EU4 unlocks idea GROUPS at named technology levels; this is that, per
// chapter. Every bookmark carries four era idea groups — arts the age itself
// argued about — and each group opens when the matching technology ladder
// reaches its unlock level (`bookmark.techNames` gives that rung its name, so
// the locked card can say "Unlocked at The Greek Art of War (7)" instead of
// "mar 7"). Tiers are bought in order with the group's monarch point, and the
// institutions surcharge (SPEC §166) applies exactly as it does to the
// ladders themselves: a realm behind the world pays more to think.
//
// Contracts (pinned by smoke112):
// - group keys are globally unique (effects resolve from the flat registry,
//   because applyReformsToTag has a tag but no bookmark);
// - `unlock.ladder === point` — the ladder that opens a group is the ladder
//   that pays for it, one mental model, no exceptions;
// - every unlock level sits inside the bookmark's base..ceiling window, so
//   nothing is dangled that the century cannot reach;
// - every effects key is one the sim already consumes.
//
// State: `t.eraIdeas = { groupKey: tiersOwned }` — plain data, rides saves.

export const ERA_IDEA_TIERS = 3;

// Cost in the group's monarch point to buy `tier` (0-based). Dearer than the
// universal reform trees (50+25t): the age's own arts are the premium sink.
export function eraIdeaCost(tier) {
  return 60 + 30 * Math.max(0, tier | 0);
}

// ---------------------------------------------------------------- the groups
// Four per bookmark. Effects use only keys resolveTagMult/resolveTagAdd
// already consume (same contract as the reform trees and the tech ladders).
export const ERA_IDEA_GROUPS = {
  // ---- 597 BCE, The Yoke of Babylon ---------------------------------------
  the_written_covenant: {
    name: 'The Written Covenant', icon: 'scroll', point: 'gov',
    unlock: { ladder: 'gov', level: 4 },
    desc: 'A polity whose constitution is a text, read out in public and explained — which nobody else on this map has, and which is why this one is recoverable after the state is gone.',
    tiers: [
      { name: 'The Copies Made', desc: 'Two copies of everything, and one of them somewhere else: −8% cost of governing.', effects: { adminMult: 0.92 } },
      { name: 'The Register of Families', desc: 'Who belongs, by household, town and descent: −0.5 unrest everywhere.', effects: { unrestAll: -0.5 } },
      { name: 'The Law Read Aloud', desc: 'Read in the open place from morning until midday, and the sense given: +0.25 legitimacy a month.', effects: { legitimacyAdd: 0.25 } },
    ],
  },
  the_portable_faith: {
    name: 'The Faith That Travels', icon: 'diaspora', point: 'infl',
    unlock: { ladder: 'infl', level: 5 },
    desc: 'The seventh day, the covenant of the flesh and a room where the text is read: a religion that can be carried, invented by people who had to carry it.',
    tiers: [
      { name: 'The Seventh Day Kept', desc: 'A marker of who we are that works anywhere: −0.5 unrest everywhere.', effects: { unrestAll: -0.5 } },
      { name: 'The Room and the Reading', desc: 'A congregation without an altar, which no previous century has needed: +10% income.', effects: { incomeMult: 1.10 } },
      { name: 'The Letters of the Dispersion', desc: 'Communities in three empires writing to one another about the calendar and expecting answers: +1 diplomatic seat, +8% trade.', effects: { diploSeats: 1, tradeMult: 1.08 } },
    ],
  },
  // ---- 732 BCE, The Assyrian Flood ----------------------------------------
  the_water_and_the_wall: {
    name: 'The Water and the Wall', icon: 'bricks', point: 'mar',
    unlock: { ladder: 'mar', level: 4 },
    desc: 'The answer of a small kingdom to a siege train: put the spring inside the wall and make every town cost a season.',
    tiers: [
      { name: 'The Shaft and the Channel', desc: 'A tunnel from the spring to a pool inside the defences: +12% siege endurance.', effects: { siegeMult: 1.12 } },
      { name: 'The Broad Wall', desc: 'Seven metres thick, straight through the houses that were in the way: +1 fort defence.', effects: { fortDefBonus: 1 } },
      { name: 'The Provisioned Towns', desc: 'Stamped jars in four royal storehouses, filled before the campaigning season: +8% siege endurance, +5% manpower.', effects: { siegeMult: 1.08, manpowerMult: 1.05 } },
    ],
  },
  the_vassal_arts: {
    name: 'The Arts of the Vassal', icon: 'scales', point: 'infl',
    unlock: { ladder: 'infl', level: 3 },
    desc: 'Everything a kingdom learns when the alternative to diplomacy is a population transfer.',
    tiers: [
      { name: 'The Assessment Met', desc: 'On time, in full, and audited before the auditor arrives: −8% cost of governing.', effects: { adminMult: 0.92 } },
      { name: 'The Loyal Report', desc: 'Our own account of the province reaches the capital before anybody else\'s: +8% income.', effects: { incomeMult: 1.08 } },
      { name: 'The Letters Both Ways', desc: 'A court that corresponds with the empire and with everyone the empire is fighting: +1 diplomatic seat.', effects: { diploSeats: 1 } },
    ],
  },
  // ---- 931 BCE, The Kingdom Divided ---------------------------------------
  // The arts of an Iron Age kingdom: a storehouse that keeps receipts, a
  // treaty with the people who own the sea, a chariot corps, and an
  // establishment of one's own. Unlocks sit inside base 1 .. ceiling 6.
  the_kings_storehouses: {
    name: 'The King\'s Storehouses', icon: 'granary', point: 'gov',
    unlock: { ladder: 'gov', level: 2 },
    desc: 'A district, a clerk who can write, a jar that is expected and a man at court who answers for it.',
    tiers: [
      { name: 'The Districts Assessed', desc: 'Somebody knows what every village owes: +8% income.', effects: { incomeMult: 1.08 } },
      { name: 'The Sherd and the Jar', desc: 'Receipts in ink on broken pottery, dated by regnal year: −8% cost of governing.', effects: { adminMult: 0.92 } },
      { name: 'The Royal Estates', desc: 'Crown vineyards and olive presses in four valleys: +6% growth.', effects: { growthMult: 1.06 } },
    ],
  },
  the_purple_and_the_grain: {
    name: 'The Purple and the Grain', icon: 'ship', point: 'infl',
    unlock: { ladder: 'infl', level: 2 },
    desc: 'A coast with no fields beside a country with no harbour: the oldest working partnership in the Levant.',
    tiers: [
      { name: 'Cedar for Wheat', desc: 'The standing exchange, in writing: +10% trade.', effects: { tradeMult: 1.10 } },
      { name: 'The Factors at Akko', desc: 'Our own men in their warehouses: +7% income.', effects: { incomeMult: 1.07 } },
      { name: 'A Share of the Voyage', desc: 'A berth on the ships that go west past Cyprus: +8% trade, +4% growth.', effects: { tradeMult: 1.08, growthMult: 1.04 } },
    ],
  },
  the_chariot_line: {
    name: 'The Chariot Line', icon: 'horseshoe', point: 'mar',
    unlock: { ladder: 'mar', level: 3 },
    desc: 'The most expensive arm in the world, and the only one that decides a battle in the plain.',
    tiers: [
      { name: 'Horses Out of Egypt', desc: 'Bought at the going rate and worth it: +5% army strength.', effects: { milPowerMult: 1.05 } },
      { name: 'The Chariot Cities', desc: 'Stalls, yards and crews at Megiddo, Hazor and Gezer: +8% force limit.', effects: { forceLimitMult: 1.08 } },
      { name: 'Two Thousand at Qarqar', desc: 'The largest contingent in the coalition, and the annals say so: +8% morale.', effects: { moraleMult: 1.08 } },
    ],
  },
  the_establishment_of_the_crown: {
    name: 'An Establishment of Our Own', icon: 'altar', point: 'gov',
    unlock: { ladder: 'gov', level: 4 },
    desc: 'A priesthood the crown appoints, a calendar the crown proclaims, and a tithe that stops at the border.',
    tiers: [
      { name: 'The Appointed Courses', desc: 'Priests from among all the people, paid by the treasury: +0.15 legitimacy a month.', effects: { legitimacyAdd: 0.15 } },
      { name: 'The Feast Proclaimed', desc: 'The year belongs to the throne that fixes it: −0.4 unrest everywhere.', effects: { unrestAll: -0.4 } },
      { name: 'The Tithe That Stays', desc: 'Nothing crosses a border three times a year any more: +8% income.', effects: { incomeMult: 1.08 } },
    ],
  },
  the_ridge_forts: {
    name: 'The Forts of the Ridge', icon: 'walls', point: 'mar',
    unlock: { ladder: 'mar', level: 2 },
    desc: 'A kingdom that cannot win in the valley learns to make the valley not worth entering.',
    tiers: [
      { name: 'The Casemate Wall', desc: 'Two walls with rooms between them, on every approach: +1 fort defence.', effects: { fortDefBonus: 1 } },
      { name: 'The Shephelah Line', desc: 'Lachish, Azekah and Beth-Shemesh garrisoned together: +1 hill defence.', effects: { hillDefBonus: 1 } },
      { name: 'The Water Shaft', desc: 'A tunnel to the spring inside the wall: +10% siege endurance and +5% manpower.', effects: { siegeMult: 1.10, manpowerMult: 1.05 } },
    ],
  },
  the_house_of_david_idea: {
    name: 'The House of David', icon: 'lamp', point: 'gov',
    unlock: { ladder: 'gov', level: 2 },
    desc: 'One family, father to son, for four hundred years — which no other state on this map manages for forty.',
    tiers: [
      { name: 'The Lamp in Jerusalem', desc: 'A succession nobody has to fight over: +0.2 legitimacy a month.', effects: { legitimacyAdd: 0.2 } },
      { name: 'The Queen Mother\'s Office', desc: 'A named regency with a seat and a title: +1 stability recovery and −0.3 unrest.', effects: { unrestAll: -0.3, legitimacyAdd: 0.1 } },
      { name: 'A Prince in Every Fortress', desc: 'Patronage as garrison policy: +6% manpower, −4% income.', effects: { manpowerMult: 1.06, incomeMult: 0.96 } },
    ],
  },
  the_scribes_of_judah: {
    name: 'The Scribes of Judah', icon: 'quill', point: 'gov',
    unlock: { ladder: 'gov', level: 4 },
    desc: 'The recorder, the scribe and the man over the household: three offices, and the only government this kingdom has.',
    tiers: [
      { name: 'The Royal Seals', desc: 'A stamped jar handle is a tax receipt: −8% cost of governing.', effects: { adminMult: 0.92 } },
      { name: 'The Four Towns', desc: 'Storage jars stamped "belonging to the king" from four royal centres: +8% income.', effects: { incomeMult: 1.08 } },
      { name: 'The Book of the Chronicles', desc: 'A kingdom that writes down what it did last year can plan the next one: +5% growth, +0.1 legitimacy a month.', effects: { growthMult: 1.05, legitimacyAdd: 0.1 } },
    ],
  },
  the_southern_caravans: {
    name: 'The Southern Caravans', icon: 'amphora', point: 'infl',
    unlock: { ladder: 'infl', level: 3 },
    desc: 'Incense out of Arabia, copper out of the Arabah, and a fort at every well between them.',
    tiers: [
      { name: 'The Wells Garrisoned', desc: 'Arad, Beersheba and the Negeb forts on one road: +8% trade.', effects: { tradeMult: 1.08 } },
      { name: 'The Copper of the Arabah', desc: 'Smelting camps under the crown\'s protection: +7% income.', effects: { incomeMult: 1.07 } },
      { name: 'The Ships of Tarshish', desc: 'A fleet at the head of the gulf and a share of what it brings back: +8% trade, +4% growth.', effects: { tradeMult: 1.08, growthMult: 1.04 } },
    ],
  },
  // ---- 167 BCE, The Maccabean Revolt --------------------------------------
  zeal_of_phinehas: {
    name: 'The Zeal of Phinehas', icon: 'flame', point: 'mar',
    unlock: { ladder: 'mar', level: 3 },
    desc: 'The war the hills taught: ambush, night marches, and a cause worth a covenant.',
    tiers: [
      { name: 'Ambush in the Passes', desc: 'The ascents of Beth Horon belong to those born on them: +1 to hill-country defense.', effects: { hillDefBonus: 1 } },
      { name: 'The Sabbath Ruling', desc: '"If we all do as our brothers have done, they will root us out" — the bands survive to fight: +10% manpower.', effects: { manpowerMult: 1.1 } },
      { name: 'The Hammer\'s Blow', desc: 'Strike the camp before it forms: +5% army strength.', effects: { milPowerMult: 1.05 } },
    ],
  },
  law_restored: {
    name: 'The Law Restored', icon: 'scroll', point: 'infl',
    unlock: { ladder: 'infl', level: 4 },
    desc: 'The scrolls burned in the squares are recopied in the hills — a people bound by a book.',
    tiers: [
      { name: 'Scribes of the Covenant', desc: 'The Law read aloud is the crown\'s best herald: +0.1 legitimacy a month.', effects: { legitimacyAdd: 0.1 } },
      { name: 'The Scrolls Recopied', desc: 'Every village keeps the book again: −0.5 unrest everywhere.', effects: { unrestAll: -0.5 } },
      { name: 'Hasidean Devotion', desc: 'Men who chose the covenant over the cave fight like it: +10% morale.', effects: { moraleMult: 1.1 } },
    ],
  },
  cleansed_house: {
    name: 'The Cleansed House', icon: 'lamp', point: 'gov',
    unlock: { ladder: 'gov', level: 5 },
    desc: 'A purified Temple is an exchequer as well as an altar: the half-shekel, the festivals, the stores.',
    tiers: [
      { name: 'The Half-Shekel Renewed', desc: 'Every man of Israel owes the House its due: +8% income.', effects: { incomeMult: 1.08 } },
      { name: 'Festival Pilgrims', desc: 'Three times a year the roads fill and the inns charge: +10% trade.', effects: { tradeMult: 1.1 } },
      { name: 'The Storehouses', desc: 'Grain in the Temple courts is a siege survived: +10% manpower.', effects: { manpowerMult: 1.1 } },
    ],
  },
  greek_art_of_war: {
    name: 'The Greek Art of War', icon: 'helmet', point: 'mar',
    unlock: { ladder: 'mar', level: 7 },
    desc: 'The Hasmoneans ended the war fighting like the kings they fought: engines, mercenaries, drilled ranks.',
    tiers: [
      { name: 'Engines of the Greeks', desc: 'Rams and towers taken, copied, and turned around: +20% siege progress.', effects: { siegeMult: 1.2 } },
      { name: 'Mercenary Captains', desc: 'Hired professionals drill the levies between campaigns: +5% discipline.', effects: { disciplineMult: 1.05 } },
      { name: 'The Phalanx Answered', desc: 'A line that can stand where the king\'s line stands: +5% army strength.', effects: { milPowerMult: 1.05 } },
    ],
  },

  // 167 BCE, the king's side: the arts of the kingdom of the Greeks.
  seleucid_phalanx: {
    name: 'The Seleucid Phalanx', icon: 'helmet', point: 'mar',
    unlock: { ladder: 'mar', level: 5 },
    desc: 'The grand army of the Epiphany: silver shields, siege parks, and the last war elephants.',
    tiers: [
      { name: 'The Argyraspides', desc: 'The guard regiments drill the line: +5% discipline.', effects: { disciplineMult: 1.05 } },
      { name: 'The Siege Park', desc: 'Rams, towers and engineers on the royal roster: +20% siege progress.', effects: { siegeMult: 1.2 } },
      { name: 'The Elephant Corps', desc: 'The beasts of Beth Zechariah: +5% army strength.', effects: { milPowerMult: 1.05 } },
    ],
  },
  royal_cities: {
    name: 'The Royal Cities', icon: 'bricks', point: 'gov',
    unlock: { ladder: 'gov', level: 4 },
    desc: 'The kingdom is a chain of founded cities; charters, colonists and satrapal order hold it together.',
    tiers: [
      { name: 'The Polis Charters', desc: 'A chartered city taxes itself for you: +8% income.', effects: { incomeMult: 1.08 } },
      { name: 'The King\'s Colonists', desc: 'Veterans settled on the land owe service for it: +10% manpower.', effects: { manpowerMult: 1.1 } },
      { name: 'The Satrapal Order', desc: 'A governor in every province, answerable and replaceable: −0.5 unrest everywhere.', effects: { unrestAll: -0.5 } },
    ],
  },
  kings_friends: {
    name: 'The King\'s Friends', icon: 'laurel', point: 'infl',
    unlock: { ladder: 'infl', level: 3 },
    desc: 'The court of the Friends, the festival at Daphne, and the word of a king who means to be seen.',
    tiers: [
      { name: 'The Court of Friends', desc: 'Honors bind tighter than garrisons: +0.15 legitimacy a month.', effects: { legitimacyAdd: 0.15 } },
      { name: 'The Festival of Daphne', desc: 'A month of spectacle tells the world the kingdom stands: +10% trade.', effects: { tradeMult: 1.1 } },
      { name: 'The Royal Word', desc: 'Edicts that arrive with gifts attached: −0.25 unrest, +5% income.', effects: { unrestAll: -0.25, incomeMult: 1.05 } },
    ],
  },

  // ---- 67 BCE, The Judaean Civil War --------------------------------------
  hasmonean_court: {
    name: 'The Hasmonean Court', icon: 'laurel', point: 'gov',
    unlock: { ladder: 'gov', level: 4 },
    desc: 'Three generations from the hills to a palace: a chancery, an assessment, a court that keeps books.',
    tiers: [
      { name: 'The King\'s Assessment', desc: 'Jannaeus\' surveyors mapped every terrace: +8% income.', effects: { incomeMult: 1.08 } },
      { name: 'Royal Garrisons', desc: 'The fortress line from Alexandrium to Machaerus holds the countryside: −0.5 unrest everywhere.', effects: { unrestAll: -0.5 } },
      { name: 'The Court of the Nasi', desc: 'A court that speaks both Greek and the Law: +0.1 legitimacy a month.', effects: { legitimacyAdd: 0.1 } },
    ],
  },
  schools_of_jerusalem: {
    name: 'The Schools of Jerusalem', icon: 'scroll', point: 'infl',
    unlock: { ladder: 'infl', level: 5 },
    desc: 'Pharisee and Sadducee argue in the same porticoes — and either school can crown a cause.',
    tiers: [
      { name: 'The Houses of Study', desc: 'Learning is a public work: +0.1 legitimacy a month.', effects: { legitimacyAdd: 0.1 } },
      { name: 'The Courts in the Gates', desc: 'Judgment seen is order kept: −0.5 unrest everywhere.', effects: { unrestAll: -0.5 } },
      { name: 'The Word Sent Abroad', desc: 'Letters to Alexandria and Babylon carry your case: +10% trade.', effects: { tradeMult: 1.1 } },
    ],
  },
  hired_lances: {
    name: 'Hired Lances', icon: 'horseshoe', point: 'mar',
    unlock: { ladder: 'mar', level: 6 },
    desc: 'Pisidians, Cilicians, Idumean riders: the brothers\' war is fought with bought steel.',
    tiers: [
      { name: 'The Paymaster\'s Muster', desc: 'Silver raises soldiers faster than sermons: +15% reinforcement speed.', effects: { reinforceMult: 1.15 } },
      { name: 'Veterans of Every War', desc: 'Men who have seen sieges before: +5% discipline.', effects: { disciplineMult: 1.05 } },
      { name: 'The Squadrons of Idumea', desc: 'Antipater\'s country rides for its patron: +10% manpower.', effects: { manpowerMult: 1.1 } },
    ],
  },
  roman_shadow: {
    name: 'The Roman Shadow', icon: 'shield', point: 'infl',
    unlock: { ladder: 'infl', level: 8 },
    desc: 'Pompey is in the east and every court learns the new grammar: embassies, bribes, and patience.',
    tiers: [
      { name: 'Envoys to the Proconsul', desc: 'The first court heard keeps the initiative: +0.15 legitimacy a month.', effects: { legitimacyAdd: 0.15 } },
      { name: 'Gifts That Are Remembered', desc: 'Eight hundred talents, judiciously placed: +10% trade.', effects: { tradeMult: 1.1 } },
      { name: 'Clients of the Republic', desc: 'Rome\'s friendship, priced and paid: −0.5 unrest everywhere, +5% income.', effects: { unrestAll: -0.5, incomeMult: 1.05 } },
    ],
  },

  // ---- 40 BCE, Herod's Rise ------------------------------------------------
  antipaters_web: {
    name: 'Antipater\'s Web', icon: 'coins', point: 'infl',
    unlock: { ladder: 'infl', level: 4 },
    desc: 'The father\'s inheritance: tolls, favors, and a friend in every port from Ascalon to Damascus.',
    tiers: [
      { name: 'The Customs Houses', desc: 'Every road south pays somebody; let it be you: +10% trade.', effects: { tradeMult: 1.1 } },
      { name: 'Quiet Arrangements', desc: 'A dinner in Damascus is worth a garrison: +0.1 legitimacy a month.', effects: { legitimacyAdd: 0.1 } },
      { name: 'The Family\'s Men', desc: 'Brothers and cousins hold the keys: +5% income.', effects: { incomeMult: 1.05 } },
    ],
  },
  friends_of_the_triumvirs: {
    name: 'Friends of the Triumvirs', icon: 'dove', point: 'infl',
    unlock: { ladder: 'infl', level: 6 },
    desc: 'Antony owes the family; Octavian will inherit the debt. Rome\'s civil wars are a ladder.',
    tiers: [
      { name: 'The Senate\'s Decree', desc: 'A kingship voted in an afternoon: +0.15 legitimacy a month.', effects: { legitimacyAdd: 0.15 } },
      { name: 'Legions on Loan', desc: 'Sosius marches when asked: +15% reinforcement speed.', effects: { reinforceMult: 1.15 } },
      { name: 'The Tribute Farmed', desc: 'Collect Rome\'s dues and keep the difference: +8% income.', effects: { incomeMult: 1.08 } },
    ],
  },
  builders_eye: {
    name: 'The Builder\'s Eye', icon: 'bricks', point: 'gov',
    unlock: { ladder: 'gov', level: 6 },
    desc: 'Cisterns at Masada, walls at every pass: the man builds like other men besiege.',
    tiers: [
      { name: 'The Desert Cisterns', desc: 'Water counted is a siege won before it starts: +1 to hill-country defense.', effects: { hillDefBonus: 1 } },
      { name: 'Fortress Granaries', desc: 'Ten years of corn behind every wall: +10% manpower.', effects: { manpowerMult: 1.1 } },
      { name: 'The Royal Foundations', desc: 'Towns rise where the king points: +10% town growth.', effects: { growthMult: 1.1 } },
    ],
  },
  a_kings_army: {
    name: 'A King\'s Army', icon: 'helmet', point: 'mar',
    unlock: { ladder: 'mar', level: 7 },
    desc: 'Galilean hillmen, Idumean riders and hired veterans, drilled into one instrument.',
    tiers: [
      { name: 'The Galilee Campaigns', desc: 'An army learns by winning small wars first: +5% discipline.', effects: { disciplineMult: 1.05 } },
      { name: 'The Siege of the Rock', desc: 'Engineers who have taken cave and crag: +20% siege progress.', effects: { siegeMult: 1.2 } },
      { name: 'The King\'s Own', desc: 'Paid from the king\'s purse, loyal to the king\'s person: +5% army strength.', effects: { milPowerMult: 1.05 } },
    ],
  },

  // 40 BCE, the last Hasmonean's side: a priest-king with Parthia at his back.
  anointed_house: {
    name: 'The Anointed House', icon: 'altar', point: 'gov',
    unlock: { ladder: 'gov', level: 5 },
    desc: 'Antigonus is what the Idumean can never be: high priest and king of the blood.',
    tiers: [
      { name: 'The High Priest\'s Court', desc: 'The office and the crown in one hand: +0.15 legitimacy a month.', effects: { legitimacyAdd: 0.15 } },
      { name: 'The Temple\'s Purse', desc: 'The House\'s revenues stand behind the House\'s king: +8% income.', effects: { incomeMult: 1.08 } },
      { name: 'The House\'s Clients', desc: 'Every family the dynasty raised owes it sons: +10% manpower.', effects: { manpowerMult: 1.1 } },
    ],
  },
  king_of_kings_friendship: {
    name: 'The King of Kings\' Friendship', icon: 'horseshoe', point: 'infl',
    unlock: { ladder: 'infl', level: 4 },
    desc: 'Pacorus\' lancers put the crown on; keeping their friendship keeps it on.',
    tiers: [
      { name: 'The Parthian Compact', desc: 'The horse archers ride when asked: +15% reinforcement speed.', effects: { reinforceMult: 1.15 } },
      { name: 'The Eastern Trade', desc: 'The silk and incense roads run for the King of Kings\' friends: +10% trade.', effects: { tradeMult: 1.1 } },
      { name: 'The Arsacid Ear', desc: 'A word at Ctesiphon outweighs a legion at Antioch: +0.1 legitimacy a month.', effects: { legitimacyAdd: 0.1 } },
    ],
  },
  zealous_city: {
    name: 'The Zealous City', icon: 'walls', point: 'mar',
    unlock: { ladder: 'mar', level: 6 },
    desc: 'Jerusalem chose Antigonus and will stand a siege for him — the city is the army.',
    tiers: [
      { name: 'The Walls Manned', desc: 'Every quarter takes a stretch of rampart: +1 to hill-country defense.', effects: { hillDefBonus: 1 } },
      { name: 'The City\'s Oath', desc: 'A cause sworn in the Temple courts: +10% morale.', effects: { moraleMult: 1.1 } },
      { name: 'The Last Muster', desc: 'The dynasty\'s final levy empties the villages: +10% manpower.', effects: { manpowerMult: 1.1 } },
    ],
  },

  // ---- 66 CE, The Great Revolt --------------------------------------------
  fourth_philosophy: {
    name: 'The Fourth Philosophy', icon: 'flame', point: 'mar',
    unlock: { ladder: 'mar', level: 5 },
    desc: 'No master but God: the creed Josephus blamed for everything, under arms.',
    tiers: [
      { name: 'No King but God', desc: 'A cause that cannot surrender: +10% morale.', effects: { moraleMult: 1.1 } },
      { name: 'The Sicarii\'s Shadow', desc: 'Collaboration has a price collected at festivals: −0.5 unrest in our own streets.', effects: { unrestAll: -0.5 } },
      { name: 'The Oath of the Free', desc: 'Every man sworn is a soldier found: +10% manpower.', effects: { manpowerMult: 1.1 } },
    ],
  },
  treasury_of_the_house: {
    name: 'The Treasury of the House', icon: 'coins', point: 'gov',
    unlock: { ladder: 'gov', level: 6 },
    desc: 'Seventeen talents started the war; the rest of the treasury will have to finish it.',
    tiers: [
      { name: 'The Korban Administered', desc: 'The House\'s wealth, audited and spent with care: +8% income.', effects: { incomeMult: 1.08 } },
      { name: 'The Coined Revolution', desc: '"Year One" silver in every market: +10% trade.', effects: { tradeMult: 1.1 } },
      { name: 'The War Chest', desc: 'What Florus could not steal pays the walls\' defenders: +10% manpower.', effects: { manpowerMult: 1.1 } },
    ],
  },
  walls_of_jerusalem: {
    name: 'The Walls of the City', icon: 'walls', point: 'gov',
    unlock: { ladder: 'gov', level: 8 },
    desc: 'Agrippa\'s third wall, finished in haste by the men it must protect.',
    tiers: [
      { name: 'The Third Wall Finished', desc: 'The north side closed at last: +1 to hill-country defense.', effects: { hillDefBonus: 1 } },
      { name: 'The City Provisioned', desc: 'Granaries filled before the ring closes: +10% manpower.', effects: { manpowerMult: 1.1 } },
      { name: 'Every Tower Manned', desc: 'A wall is its watch: −0.5 unrest everywhere.', effects: { unrestAll: -0.5 } },
    ],
  },
  nation_in_arms: {
    name: 'A Nation in Arms', icon: 'spears', point: 'mar',
    unlock: { ladder: 'mar', level: 8 },
    desc: 'Josephus drilled Galilee in the Roman manner; the nation must learn what its enemies know.',
    tiers: [
      { name: 'Drill in the Roman Manner', desc: 'Ranks, signals, and the short sword\'s discipline: +5% discipline.', effects: { disciplineMult: 1.05 } },
      { name: 'The Armories of Galilee', desc: 'Every town forges and every town stores: +15% reinforcement speed.', effects: { reinforceMult: 1.15 } },
      { name: 'Veterans of the First Year', desc: 'Beth Horon\'s victors teach the new men: +5% army strength.', effects: { milPowerMult: 1.05 } },
    ],
  },

  // 66 CE, the empire's side: Vespasian's war of method.
  flavian_method: {
    name: 'The Flavian Method', icon: 'tower', point: 'mar',
    unlock: { ladder: 'mar', level: 8 },
    desc: 'No battles that can be refused, no fortress left behind the line: the war won by procedure.',
    tiers: [
      { name: 'The Methodical Advance', desc: 'Reduce everything, garrison everything, hurry nothing: +20% siege progress.', effects: { siegeMult: 1.2 } },
      { name: 'The Legions Combined', desc: 'Three legions maneuvering as one instrument: +5% discipline.', effects: { disciplineMult: 1.05 } },
      { name: 'The Auxilia Raised', desc: 'The client kings and the provinces fill the second line: +10% manpower.', effects: { manpowerMult: 1.1 } },
    ],
  },
  grain_of_egypt: {
    name: 'The Grain of Egypt', icon: 'grain', point: 'gov',
    unlock: { ladder: 'gov', level: 7 },
    desc: 'Vespasian took Egypt before he took Rome: the war is a supply problem solved.',
    tiers: [
      { name: 'The Alexandrian Corn', desc: 'The granary of the world feeds the army first: +10% manpower.', effects: { manpowerMult: 1.1 } },
      { name: 'The Supply Depots', desc: 'Caesarea and Ptolemais stocked for years of war: +15% reinforcement speed.', effects: { reinforceMult: 1.15 } },
      { name: 'The War Paid For', desc: 'The East\'s taxes fund the East\'s reconquest: +8% income.', effects: { incomeMult: 1.08 } },
    ],
  },
  client_kings_managed: {
    name: 'The Client Kings Managed', icon: 'dove', point: 'infl',
    unlock: { ladder: 'infl', level: 5 },
    desc: 'Agrippa, Antiochus, Soaemus: the East\'s crowned heads march for Rome when handled well.',
    tiers: [
      { name: 'The Loyal Tetrarchs', desc: 'Kings pleading Rome\'s case in their own tongues: +0.1 legitimacy a month.', effects: { legitimacyAdd: 0.1 } },
      { name: 'The Eastern Settlements', desc: 'Quarrels judged before they become risings: −0.5 unrest everywhere.', effects: { unrestAll: -0.5 } },
      { name: 'The Kings\' Contingents', desc: 'Every client crown owes a column: +10% manpower.', effects: { manpowerMult: 1.1 } },
    ],
  },

  // ---- 115 CE, The Kitos War -----------------------------------------------
  the_long_march: {
    name: 'The Long March', icon: 'horseshoe', point: 'mar',
    unlock: { ladder: 'mar', level: 5 },
    desc: 'Nine hundred miles of desert road with families in the column: an army that can do that can do most things.',
    tiers: [
      { name: 'Wells Before Walls', desc: 'Every stage planned from water to water: −10% army maintenance.', effects: { maintMult: 0.9 } },
      { name: 'The Column Closes Up', desc: 'Stragglers are fetched and the files kept: +15% reinforcement speed.', effects: { reinforceMult: 1.15 } },
      { name: 'Farmers No Longer', desc: 'What is left after the desert is soldiers: +5% discipline.', effects: { disciplineMult: 1.05 } },
    ],
  },
  the_chora_assessed: {
    name: 'The Countryside Assessed', icon: 'granary', point: 'gov',
    unlock: { ladder: 'gov', level: 6 },
    desc: 'The Ptolemies counted every goose in Egypt, and the registers are still in the village offices.',
    tiers: [
      { name: 'The Registers Captured', desc: 'Nobody has to be asked what they owe: +8% income.', effects: { incomeMult: 1.08 } },
      { name: 'The Village Scribes Retained', desc: 'The same clerks, under another seal: −8% cost of governing.', effects: { adminMult: 0.92 } },
      { name: 'The Dikes Kept', desc: 'Whoever keeps the canals is the government: +10% town growth.', effects: { growthMult: 1.1 } },
    ],
  },
  the_four_shores: {
    name: 'The Four Shores', icon: 'anchor', point: 'infl',
    unlock: { ladder: 'infl', level: 6 },
    desc: 'Libya, Egypt, Cyprus, the Tigris: four risings that have never met, and a great many small boats.',
    tiers: [
      { name: 'Letters Between Harbors', desc: 'The prayer-houses pass the mail: +10% trade.', effects: { tradeMult: 1.1 } },
      { name: 'A Bed in Every Port', desc: 'Volunteers arrive who were never sent for: +8% manpower.', effects: { manpowerMult: 1.08 } },
      { name: 'One Fast Day', desc: 'Four shores keep the same fast on the same day: +0.15 legitimacy a month.', effects: { legitimacyAdd: 0.15 } },
    ],
  },
  altar_in_egypt: {
    name: 'An Altar in the Land of Egypt', icon: 'altar', point: 'gov',
    unlock: { ladder: 'gov', level: 7 },
    desc: 'Isaiah 19:19, and two hundred and eighty years of argument about whether Onias had read it correctly.',
    tiers: [
      { name: 'The Genealogies Read', desc: 'A priesthood that can prove itself: +0.15 legitimacy a month.', effects: { legitimacyAdd: 0.15 } },
      { name: 'The Garrison Villages', desc: 'The land of Onias was always a military colony: +8% manpower.', effects: { manpowerMult: 1.08 } },
      { name: 'Two Houses, One Law', desc: 'An uneasy peace with the sages: −0.5 unrest everywhere.', effects: { unrestAll: -0.5 } },
    ],
  },

  // ---- 132 CE, The Bar Kokhba Revolt --------------------------------------
  method_of_the_caves: {
    name: 'The Method of the Caves', icon: 'mountain', point: 'mar',
    unlock: { ladder: 'mar', level: 5 },
    desc: 'Dio\'s complaint: they did not meet Rome in the open, and the hides and tunnels were dug first.',
    tiers: [
      { name: 'The Hideout Systems', desc: 'A war fought from under the hills: +1 to hill-country defense.', effects: { hillDefBonus: 1 } },
      { name: 'The Underground Granaries', desc: 'Stores the columns never find: +10% manpower.', effects: { manpowerMult: 1.1 } },
      { name: 'Rise, Strike, Vanish', desc: 'The road belongs to whoever holds its shoulders: +5% army strength.', effects: { milPowerMult: 1.05 } },
    ],
  },
  prince_of_israel: {
    name: 'The Prince of Israel', icon: 'star8', point: 'gov',
    unlock: { ladder: 'gov', level: 6 },
    desc: 'The letters from Wadi Murabba\'at are a functioning state\'s: leases, rations, and a Nasi who signs.',
    tiers: [
      { name: 'The Land Leased Anew', desc: 'The Nasi\'s clerks re-let every confiscated field: +8% income.', effects: { incomeMult: 1.08 } },
      { name: 'The Prince\'s Writ', desc: 'Orders that arrive and are obeyed: −0.5 unrest everywhere.', effects: { unrestAll: -0.5 } },
      { name: 'The Camps Provisioned', desc: 'Salt, wheat and wine move on schedule: +15% reinforcement speed.', effects: { reinforceMult: 1.15 } },
    ],
  },
  sages_sanction: {
    name: 'The Sages\' Sanction', icon: 'lamp', point: 'infl',
    unlock: { ladder: 'infl', level: 7 },
    desc: 'Akiva carried the arms-bearer\'s star: the schools\' blessing makes a rising a redemption.',
    tiers: [
      { name: 'The Star Proclaimed', desc: '"A star has gone forth from Jacob": +0.15 legitimacy a month.', effects: { legitimacyAdd: 0.15 } },
      { name: 'The Ordination Kept', desc: 'Teachers ordained in defiance of the decrees: −0.5 unrest everywhere.', effects: { unrestAll: -0.5 } },
      { name: 'Sanctifiers of the Name', desc: 'Men who know exactly what they risk: +10% morale.', effects: { moraleMult: 1.1 } },
    ],
  },
  redemption_mint: {
    name: 'The Redemption Coinage', icon: 'coins', point: 'gov',
    unlock: { ladder: 'gov', level: 8 },
    desc: 'Denarii of the oppressor, overstruck with the Temple facade and a new calendar.',
    tiers: [
      { name: 'The Overstruck Denarii', desc: 'Every coin in the land re-minted for the cause: +8% income.', effects: { incomeMult: 1.08 } },
      { name: '"For the Freedom of Jerusalem"', desc: 'The legend on the silver is a promise kept public: +0.1 legitimacy a month.', effects: { legitimacyAdd: 0.1 } },
      { name: 'The Years of the Redemption', desc: 'A state that dates its own documents: +5% income, −0.25 unrest.', effects: { incomeMult: 1.05, unrestAll: -0.25 } },
    ],
  },

  // 132 CE, the empire's side: the war Hadrian refused to lose.
  expedita_army: {
    name: 'The Expeditionary Army', icon: 'helmet', point: 'mar',
    unlock: { ladder: 'mar', level: 8 },
    desc: 'Severus from Britain, vexillations from every frontier: the empire\'s whole toolbox, brought to one province.',
    tiers: [
      { name: 'The Vexillations Gathered', desc: 'Picked detachments of a dozen armies: +5% discipline.', effects: { disciplineMult: 1.05 } },
      { name: 'The Counter-Ambush School', desc: 'Severus fights the hills\' war in the hills: +1 to hill-country defense.', effects: { hillDefBonus: 1 } },
      { name: 'The Engineers Forward', desc: 'Every cave system mapped, mined and starved: +20% siege progress.', effects: { siegeMult: 1.2 } },
    ],
  },
  provincia_restituta: {
    name: 'The Province Restored', icon: 'bricks', point: 'gov',
    unlock: { ladder: 'gov', level: 7 },
    desc: 'Hadrian builds even while he burns: roads, colonies, and the assessment that follows the standards.',
    tiers: [
      { name: 'The Roads Rebuilt', desc: 'The legionary highways carry taxes as well as columns: +8% income.', effects: { incomeMult: 1.08 } },
      { name: 'The Colonies Planted', desc: 'Veterans settled on confiscated land hold it cheap: +10% town growth.', effects: { growthMult: 1.1 } },
      { name: 'The Assessment Resumed', desc: 'A province that pays again is a province again: +5% income, −0.25 unrest.', effects: { incomeMult: 1.05, unrestAll: -0.25 } },
    ],
  },
  hadrians_peace: {
    name: 'The Emperor\'s Peace', icon: 'laurel', point: 'infl',
    unlock: { ladder: 'infl', level: 5 },
    desc: 'The most-traveled emperor governs by presence: the progress, the Panhellenion, the settled frontier.',
    tiers: [
      { name: 'The Emperor\'s Progress', desc: 'The court arrives, judges, endows, departs: +0.15 legitimacy a month.', effects: { legitimacyAdd: 0.15 } },
      { name: 'The Panhellenion', desc: 'The Greek cities enrolled in one imperial communion: +10% trade.', effects: { tradeMult: 1.1 } },
      { name: 'The Frontier Settled', desc: 'Walls, treaties and subsidies quiet every border but this one: −0.5 unrest everywhere.', effects: { unrestAll: -0.5 } },
    ],
  },

  // ---- 351 CE, The Rising Against Gallus -----------------------------------
  the_stolen_armoury: {
    name: 'The Stolen Armoury', icon: 'spears', point: 'mar',
    unlock: { ladder: 'mar', level: 7 },
    desc: 'A cohort\'s equipment, taken in one night, and everything a country of villages can '
      + 'learn from having it.',
    tiers: [
      { name: 'The Chest Divided', desc: 'Sixty swords is sixty men who are worth mustering: +10% manpower.', effects: { manpowerMult: 1.1 } },
      { name: 'The Village Smithies', desc: 'Ploughshares run the other way too, once somebody has seen the pattern: +8% reinforcement.', effects: { reinforceMult: 1.08 } },
      { name: 'The Pattern Copied', desc: 'Oval shield, weighted javelin, the drill that goes with them — copied off the men who dropped them: +6% army strength.', effects: { milPowerMult: 1.06 } },
    ],
  },
  the_apostoloi: {
    name: 'The Patriarch\'s Post', icon: 'note', point: 'infl',
    unlock: { ladder: 'infl', level: 8 },
    desc: 'The apostoloi ride from this country to every congregation on earth, carrying '
      + 'rulings, ordinations, the date of the festivals — and a collection.',
    tiers: [
      { name: 'The Crown Gold', desc: 'A tax nobody levies and everybody pays: +8% income.', effects: { incomeMult: 1.08 } },
      { name: 'The Letters of Ordination', desc: 'A judge is a judge because this court says so, in Spain as in Babylonia: +0.2 legitimacy a month.', effects: { legitimacyAdd: 0.2 } },
      { name: 'The World\'s Address', desc: 'One place the Jews of the world can be written to, and it is here: +10% trade.', effects: { tradeMult: 1.1 } },
    ],
  },
  the_houses_of_study: {
    name: 'The Houses of Study', icon: 'scroll', point: 'gov',
    unlock: { ladder: 'gov', level: 9 },
    desc: 'Tiberias, Sepphoris, Lydda and Caesarea: an administration that took three centuries '
      + 'to build and is currently being written down in a hurry.',
    tiers: [
      { name: 'The Court of Three', desc: 'Every village within a day of a court that can rule: −0.5 unrest everywhere.', effects: { unrestAll: -0.5 } },
      { name: 'The Ruling Written Down', desc: 'A precedent is cheaper than a magistrate: −10% cost of governing.', effects: { adminMult: 0.9 } },
      { name: 'The Redaction', desc: 'The tractate finished instead of abandoned, and a people that can be governed out of a book: +0.2 legitimacy a month, +5% growth.', effects: { legitimacyAdd: 0.2, growthMult: 1.05 } },
    ],
  },
  the_terraced_hills: {
    name: 'The Terraced Hills', icon: 'mountain', point: 'mar',
    unlock: { ladder: 'mar', level: 10 },
    desc: 'The Galilee fought as the Galilee: broken ground, short marches, and villages that '
      + 'know which wadi comes out where.',
    tiers: [
      { name: 'The Wadis Known', desc: 'Ground fought over since Josephus, by the people who farm it: +1 to hill-country defence.', effects: { hillDefBonus: 1 } },
      { name: 'The Short March', desc: 'Nobody in this army is more than two days from a threshing floor that will feed them: −15% maintenance.', effects: { maintMult: 0.85 } },
      { name: 'The Walled Village', desc: 'Cisterns, a tower and a granary in every third settlement: +1 siege bonus, +6% morale.', effects: { siegeBonus: 1, moraleMult: 1.06 } },
    ],
  },
  the_two_fronts_purse: {
    name: 'The Two Fronts', icon: 'scales', point: 'gov',
    unlock: { ladder: 'gov', level: 8 },
    desc: 'The eastern prefecture\'s art: financing a Persian war and a civil war out of the '
      + 'same assessment, and losing neither.',
    tiers: [
      { name: 'The Assessment Recut', desc: 'The indiction reissued and collected in kind where the coin has gone: +8% income.', effects: { incomeMult: 1.08 } },
      { name: 'The Annona Militaris', desc: 'An army fed off the province it stands in: −10% maintenance.', effects: { maintMult: 0.9 } },
      { name: 'The Comitatus', desc: 'A field army that exists to be moved, and a frontier army that exists to be where it is: +6% discipline.', effects: { disciplineMult: 1.06 } },
    ],
  },
  the_limes_and_the_law: {
    name: 'The Limes and the Law', icon: 'walls', point: 'mar',
    unlock: { ladder: 'mar', level: 9 },
    desc: 'Diocletian\'s frontier as Constantius inherited it: forts a day apart, roads behind '
      + 'them, and a rescript for everything else.',
    tiers: [
      { name: 'The Strata Diocletiana', desc: 'The desert road with a fort on every stage of it: +1 to hill-country defence.', effects: { hillDefBonus: 1 } },
      { name: 'The Limitanei', desc: 'Soldiers who farm the ground they garrison, cheap and immovable: −12% maintenance.', effects: { maintMult: 0.88 } },
      { name: 'The Siege Train Kept', desc: 'The engines at Antioch, maintained between emergencies by men who expect one: +1 siege bonus.', effects: { siegeBonus: 1 } },
    ],
  },
  the_endowed_church: {
    name: 'The Endowed Church', icon: 'shrine', point: 'infl',
    unlock: { ladder: 'infl', level: 9 },
    desc: 'The century\'s real instrument in this province: land, exemptions, basilicas on '
      + 'purchased ground, and a clergy on the imperial post.',
    tiers: [
      { name: 'The Basilicas Built', desc: 'Imperial money in stone, on the sites the pilgrims are told to visit: +6% conversion.', effects: { convertMult: 1.06 } },
      { name: 'The Exemptions', desc: 'A clergy that pays no tax and owes no service is the cheapest administration ever devised: −8% cost of governing.', effects: { adminMult: 0.92 } },
      { name: 'The Pilgrim Road', desc: 'Every road to Aelia paved by somebody with a reason to use it: +10% trade, +0.1 legitimacy a month.', effects: { tradeMult: 1.1, legitimacyAdd: 0.1 } },
    ],
  },

  // ---- 529 CE, The Keepers -------------------------------------------------
  mountain_of_blessing: {
    name: 'The Mountain of Blessing', icon: 'altar', point: 'infl',
    unlock: { ladder: 'infl', level: 9 },
    desc: 'Gerizim, not Jerusalem: the one sanctuary the Keepers ever needed, church on its summit or no.',
    tiers: [
      { name: 'The True Sanctuary', desc: 'The mountain gathers the faithful as it always has: +0.15 legitimacy a month.', effects: { legitimacyAdd: 0.15 } },
      { name: 'The Feasts Kept', desc: 'Passover on the summit in open defiance: +10% morale.', effects: { moraleMult: 1.1 } },
      { name: 'The Blessing and the Curse', desc: 'A people that knows which mountain it stands on: −0.5 unrest everywhere.', effects: { unrestAll: -0.5 } },
    ],
  },
  villages_of_the_hills: {
    name: 'The Villages of the Hills', icon: 'spears', point: 'mar',
    unlock: { ladder: 'mar', level: 10 },
    desc: 'Samaria\'s terraced country raised a hundred thousand once before; the muster rolls are the villages.',
    tiers: [
      { name: 'The Terrace Wall Levies', desc: 'Every village fights for its own stones: +10% manpower.', effects: { manpowerMult: 1.1 } },
      { name: 'The Hill Paths', desc: 'Columns move by ways the dux\'s maps omit: +1 to hill-country defense.', effects: { hillDefBonus: 1 } },
      { name: 'The Young Men Sworn', desc: 'The rising\'s first act was an oath: +10% morale.', effects: { moraleMult: 1.1 } },
    ],
  },
  keepers_law: {
    name: 'The Keepers\' Torah', icon: 'scroll', point: 'gov',
    unlock: { ladder: 'gov', level: 11 },
    desc: 'Five books, one mountain, and a priesthood that never lapsed: law enough to run a kingdom.',
    tiers: [
      { name: 'The Priests\' Courts', desc: 'The high priest\'s judgment replaces the prefect\'s: −0.5 unrest everywhere.', effects: { unrestAll: -0.5 } },
      { name: 'The Tithes Gathered', desc: 'What Byzantium assessed, the Keepers now collect: +8% income.', effects: { incomeMult: 1.08 } },
      { name: 'The Book of the Kingdom', desc: 'A king under the Law is a king the villages accept: +0.1 legitimacy a month.', effects: { legitimacyAdd: 0.1 } },
    ],
  },
  baba_rabbas_inheritance: {
    name: 'Baba Rabba\'s Inheritance', icon: 'lamp', point: 'gov',
    unlock: { ladder: 'gov', level: 13 },
    desc: 'The reformer\'s synagogues, schools and districts — a shadow administration two centuries old.',
    tiers: [
      { name: 'The Eight Districts', desc: 'The land already divided for governing: +8% income.', effects: { incomeMult: 1.08 } },
      { name: 'The Synagogue Schools', desc: 'Literate villages administer themselves: +10% town growth.', effects: { growthMult: 1.1 } },
      { name: 'The Elders Restored', desc: 'The reformer\'s councils seated again: +0.1 legitimacy a month.', effects: { legitimacyAdd: 0.1 } },
    ],
  },

  // 529 CE, the kingdom beyond the strait (SPEC §208): the client court at
  // Zafar studies its own survival — the customs, the castles, and the
  // formula the covenant's kings signed with.
  incense_crown: {
    name: 'The Incense Crown', icon: 'coins', point: 'gov',
    unlock: { ladder: 'gov', level: 9 },
    desc: 'The customs of Aden and Mawza and the caravan assessments of the inland road: the money every empire crossed a sea for.',
    tiers: [
      { name: 'The Customs of the Two Seas', desc: 'The harbor dues collected by the crown\'s own weighers: +8% income.', effects: { incomeMult: 1.08 } },
      { name: 'The Caravan Assessments', desc: 'Every camel on the inland road pays at Shabwa\'s old rates: +10% trade.', effects: { tradeMult: 1.1 } },
      { name: 'The King\'s Storehouses', desc: 'Granaries against the bad monsoon, and a country that knows it: −0.25 unrest everywhere.', effects: { unrestAll: -0.25 } },
    ],
  },
  qayls_of_the_mist: {
    name: 'The Qayls of the Mist', icon: 'spears', point: 'mar',
    unlock: { ladder: 'mar', level: 10 },
    desc: 'The lords of the highland castles and their tower-by-tower levies: the only army this country has ever fielded.',
    tiers: [
      { name: 'The Highland Musters', desc: 'The castles owe the crown their spears, counted and sworn: +10% manpower.', effects: { manpowerMult: 1.1 } },
      { name: 'The Passes Held', desc: 'Every road up from the Tihama runs under somebody\'s tower: +1 to hill-country defense.', effects: { hillDefBonus: 1 } },
      { name: 'The Oath of the Spears', desc: 'The levies sworn to the crown rather than to the season: +8% morale.', effects: { moraleMult: 1.08 } },
    ],
  },
  rahmanan_formula: {
    name: 'The Formula of Rahmanan', icon: 'scroll', point: 'infl',
    unlock: { ladder: 'infl', level: 10 },
    desc: 'The invocation the kings signed with for a century and a half — the Merciful, Lord of the heavens — and everything it binds.',
    tiers: [
      { name: 'The Style Proclaimed', desc: 'The old formula back at the head of every inscription: +0.15 legitimacy a month.', effects: { legitimacyAdd: 0.15 } },
      { name: 'The Synagogue and the Court', desc: 'The covenant\'s congregations and the crown\'s law in one hand: −0.5 unrest everywhere.', effects: { unrestAll: -0.5 } },
      { name: 'The Letters to Tiberias', desc: 'The academies write back, and the whole dispersion reads the correspondence: +5% income, +5% trade.', effects: { incomeMult: 1.05, tradeMult: 1.05 } },
    ],
  },

  // 529 CE, the empire's side: Justinian's spring — the Codex is published
  // the very month the rising begins.
  codex_of_laws: {
    name: 'The Codex of Laws', icon: 'scroll', point: 'gov',
    unlock: { ladder: 'gov', level: 12 },
    desc: 'April 529: one law for the whole inhabited world, and assessors who answer to the book.',
    tiers: [
      { name: 'One Law for the Oikoumene', desc: 'The same rule in every province ends a thousand quarrels: −0.5 unrest everywhere.', effects: { unrestAll: -0.5 } },
      { name: 'The Assessors Incorruptible', desc: 'Tax farmed by the book, not the farmer: +8% income.', effects: { incomeMult: 1.08 } },
      { name: 'The Novels Follow', desc: 'A living law announces a living empire: +0.1 legitimacy a month.', effects: { legitimacyAdd: 0.1 } },
    ],
  },
  federate_lances: {
    name: 'The Federate Lances', icon: 'horseshoe', point: 'mar',
    unlock: { ladder: 'mar', level: 11 },
    desc: 'Ghassanid phylarchs, bucellarii and paid limitanei: the sixth-century army is a web of contracts.',
    tiers: [
      { name: 'The Ghassanid Compact', desc: 'The phylarch\'s riders arrive before the field army does: +15% reinforcement speed.', effects: { reinforceMult: 1.15 } },
      { name: 'The Bucellarii', desc: 'Private regiments of picked veterans: +5% discipline.', effects: { disciplineMult: 1.05 } },
      { name: 'The Limitanei Paid', desc: 'Border soldiers paid on time stay border soldiers: +10% manpower.', effects: { manpowerMult: 1.1 } },
    ],
  },
  two_fronts_purse: {
    name: 'The Two Fronts', icon: 'scales', point: 'infl',
    unlock: { ladder: 'infl', level: 9 },
    desc: 'Persia in the east, ambition in the west: the empire buys the peace it cannot fight for.',
    tiers: [
      { name: 'The Eternal Peace, Priced', desc: 'Gold to Ctesiphon is cheaper than a second war: +10% trade.', effects: { tradeMult: 1.1 } },
      { name: 'The Silk Diplomacy', desc: 'The routes east pay for the wars west: +5% income, +5% trade.', effects: { incomeMult: 1.05, tradeMult: 1.05 } },
      { name: 'The Emperor\'s Agents', desc: 'Word of trouble arrives before the trouble does: −0.5 unrest everywhere.', effects: { unrestAll: -0.5 } },
    ],
  },

  // ---- 614 CE, The Persian Gambit -----------------------------------------
  exilarchs_silver: {
    name: 'The Exilarch\'s Silver', icon: 'coins', point: 'infl',
    unlock: { ladder: 'infl', level: 10 },
    desc: 'Babylonia is rich, organized, and watching: the Return is financed from the Euphrates.',
    tiers: [
      { name: 'The House of David\'s Purse', desc: 'The Exilarch\'s treasurers open accounts: +8% income.', effects: { incomeMult: 1.08 } },
      { name: 'The Caravans of Mahoza', desc: 'Silk-road silver moves through friendly hands: +10% trade.', effects: { tradeMult: 1.1 } },
      { name: 'Benjamin\'s Muster', desc: 'The rich man of Tiberias arms whom he funds: +10% manpower.', effects: { manpowerMult: 1.1 } },
    ],
  },
  kings_covenant: {
    name: 'The King of Kings\' Covenant', icon: 'star8', point: 'infl',
    unlock: { ladder: 'infl', level: 11 },
    desc: 'Khosrow\'s war made the Return possible; managing Khosrow makes it survivable.',
    tiers: [
      { name: 'The Court at Ctesiphon', desc: 'A standing embassy where the decisions are made: +0.15 legitimacy a month.', effects: { legitimacyAdd: 0.15 } },
      { name: 'The Shahrbaraz Understanding', desc: 'The general\'s goodwill, separately purchased: +15% reinforcement speed.', effects: { reinforceMult: 1.15 } },
      { name: 'Tribute Weighed, Not Seized', desc: 'A fixed sum beats an open hand: +5% income, −0.25 unrest.', effects: { incomeMult: 1.05, unrestAll: -0.25 } },
    ],
  },
  remnants_walls: {
    name: 'The Remnant\'s Walls', icon: 'walls', point: 'mar',
    unlock: { ladder: 'mar', level: 12 },
    desc: 'Whatever Persia decides, the Return must be expensive to remove.',
    tiers: [
      { name: 'The City Refortified', desc: 'Jerusalem\'s breaches closed with Persian consent or without it: +1 to hill-country defense.', effects: { hillDefBonus: 1 } },
      { name: 'The Watch of the Hills', desc: 'Beacons from Hebron to Galilee: +5% discipline.', effects: { disciplineMult: 1.05 } },
      { name: 'A People Under Arms', desc: 'Five centuries of waiting armed a generation: +10% manpower.', effects: { manpowerMult: 1.1 } },
    ],
  },
  rule_of_the_academies: {
    name: 'The Rule of the Academies', icon: 'scroll', point: 'gov',
    unlock: { ladder: 'gov', level: 12 },
    desc: 'Sura and Pumbedita have governed a nation without a state for four centuries; now with one.',
    tiers: [
      { name: 'The Law of the Land', desc: 'Courts that already exist begin to rule: −0.5 unrest everywhere.', effects: { unrestAll: -0.5 } },
      { name: 'The Kallah Months', desc: 'Twice a year the whole people is convened and counted: +0.1 legitimacy a month.', effects: { legitimacyAdd: 0.1 } },
      { name: 'The Geonic Chancery', desc: 'Responsa move like dispatches: +8% income.', effects: { incomeMult: 1.08 } },
    ],
  },

  // 614 CE, the empire's side: Heraclius rebuilding a state out of a shipwreck.
  heraclian_reform: {
    name: 'The Heraclian Reform', icon: 'scales', point: 'gov',
    unlock: { ladder: 'gov', level: 11 },
    desc: 'Half the coinage, all of the church plate, and an empire reorganized to survive.',
    tiers: [
      { name: 'The Coinage Halved, the Army Paid', desc: 'Austerity with a purpose: +8% income.', effects: { incomeMult: 1.08 } },
      { name: 'The Church\'s Plate', desc: 'The Patriarch melts the vessels for the war of the Cross: +10% manpower.', effects: { manpowerMult: 1.1 } },
      { name: 'The Themes Foreshadowed', desc: 'Soldiers settled on the land they defend: −0.5 unrest everywhere.', effects: { unrestAll: -0.5 } },
    ],
  },
  true_cross_banner: {
    name: 'The Banner of the Cross', icon: 'flag', point: 'infl',
    unlock: { ladder: 'infl', level: 11 },
    desc: 'The first crusade in all but name: the relic taken from Jerusalem is the war\'s own standard.',
    tiers: [
      { name: 'The War of the Icons', desc: 'The image carried before the army: +10% morale.', effects: { moraleMult: 1.1 } },
      { name: 'The Patriarch\'s Loan', desc: 'Sergius funds what he sanctifies: +8% income.', effects: { incomeMult: 1.08 } },
      { name: 'The Christian Oikoumene', desc: 'Every see from Carthage to the Caucasus prays for the emperor: +0.15 legitimacy a month.', effects: { legitimacyAdd: 0.15 } },
    ],
  },
  thematic_muster: {
    name: 'The Thematic Muster', icon: 'helmet', point: 'mar',
    unlock: { ladder: 'mar', level: 12 },
    desc: 'The army Heraclius takes east in 622: drilled through two winters, paid in land, fighting for home.',
    tiers: [
      { name: 'The Soldiers\' Lands', desc: 'A farm held for service is a soldier held for life: +10% manpower.', effects: { manpowerMult: 1.1 } },
      { name: 'The Cataphract Answer', desc: 'Armored horse to meet the Persian pattern: +5% army strength.', effects: { milPowerMult: 1.05 } },
      { name: 'The Winter Drills', desc: 'Two years in Anatolia forging one instrument: +5% discipline.', effects: { disciplineMult: 1.05 } },
    ],
  },

  // ---- 1948, The War of Independence --------------------------------------
  national_institutions: {
    name: 'The National Institutions', icon: 'scales', point: 'gov',
    unlock: { ladder: 'gov', level: 19 },
    desc: 'The state existed before it was declared: an executive, a fund, a labor federation, a shadow treasury.',
    tiers: [
      { name: 'The Situation Committee', desc: 'The handover planned department by department: −0.5 unrest everywhere.', effects: { unrestAll: -0.5 } },
      { name: 'The National Funds', desc: 'A treasury with donors on five continents: +8% income.', effects: { incomeMult: 1.08 } },
      { name: 'The Civil Service Stands Up', desc: 'Ministries out of mandate departments overnight: +10% town growth.', effects: { growthMult: 1.1 } },
    ],
  },
  arms_ships: {
    name: 'The Arms Ships', icon: 'ship', point: 'infl',
    unlock: { ladder: 'infl', level: 20 },
    desc: 'The war will be decided by what clears customs: Czech rifles, surplus Messerschmitts, sterling credits.',
    tiers: [
      { name: 'The Prague Contracts', desc: 'Somebody will always sell; find them first: +15% reinforcement speed.', effects: { reinforceMult: 1.15 } },
      { name: 'The Blockade Runners', desc: 'Freighters with false manifests and real cargo: +10% trade.', effects: { tradeMult: 1.1 } },
      { name: 'The Foreign Purchasing Missions', desc: 'Geneva accounts, Panama flags, Prague airfields: +5% fleet strength, +5% income.', effects: { navalMult: 1.05, incomeMult: 1.05 } },
    ],
  },
  people_in_arms: {
    name: 'The People in Arms', icon: 'spears', point: 'mar',
    unlock: { ladder: 'mar', level: 21 },
    desc: 'Total mobilization: every man and woman of military age, every truck, every machine shop.',
    tiers: [
      { name: 'The Draft of the Whole', desc: 'Conscription without exemption: +10% manpower.', effects: { manpowerMult: 1.1 } },
      { name: 'The Home Front Workshops', desc: 'Sten guns from bed frames, armor from boiler plate: +15% reinforcement speed.', effects: { reinforceMult: 1.15 } },
      { name: 'The Veterans of Two Wars', desc: 'The world war\'s sergeants train the new brigades: +5% discipline.', effects: { disciplineMult: 1.05 } },
    ],
  },
  armored_school: {
    name: 'The Armored School', icon: 'helmet', point: 'mar',
    unlock: { ladder: 'mar', level: 23 },
    desc: 'The next war\'s doctrine, written while this one is still being fought: concentration, speed, the indirect approach.',
    tiers: [
      { name: 'The Brigade Group', desc: 'All arms under one radio net: +5% discipline.', effects: { disciplineMult: 1.05 } },
      { name: 'The Night Attack Doctrine', desc: 'Darkness is a force multiplier for the side that trains in it: +10% morale.', effects: { moraleMult: 1.1 } },
      { name: 'Concentration of Effort', desc: 'The schwerpunkt, learned and taught: +5% army strength.', effects: { milPowerMult: 1.05 } },
    ],
  },

  // 1948, the kingdom's side: the one Arab army the war made heavier.
  arab_legion: {
    name: 'The Arab Legion', icon: 'helmet', point: 'mar',
    unlock: { ladder: 'mar', level: 20 },
    desc: 'Long-service regulars, British-officered, the best-drilled force between Cairo and Baghdad.',
    tiers: [
      { name: 'The Officer Cadre', desc: 'Professionals command every company: +5% discipline.', effects: { disciplineMult: 1.05 } },
      { name: 'The Desert Patrol', desc: 'The force that knows every wadi holds every ridge: +1 to hill-country defense.', effects: { hillDefBonus: 1 } },
      { name: 'The Long-Service Men', desc: 'Soldiers by profession, not conscription: +10% morale.', effects: { moraleMult: 1.1 } },
    ],
  },
  hashemite_court: {
    name: 'The Hashemite Court', icon: 'star8', point: 'gov',
    unlock: { ladder: 'gov', level: 19 },
    desc: 'A dynasty of the Prophet\'s house, a diwan that hears every sheikh, and two banks to govern.',
    tiers: [
      { name: 'The King\'s Diwan', desc: 'The audience is the administration: +0.15 legitimacy a month.', effects: { legitimacyAdd: 0.15 } },
      { name: 'The Tribal Subsidies', desc: 'The desert paid is the desert quiet: −0.5 unrest everywhere.', effects: { unrestAll: -0.5 } },
      { name: 'The Two Banks Administered', desc: 'The kingdom absorbs what it holds: +8% income.', effects: { incomeMult: 1.08 } },
    ],
  },
  foreign_subsidy: {
    name: 'The Foreign Subsidy', icon: 'coins', point: 'infl',
    unlock: { ladder: 'infl', level: 19 },
    desc: 'Sterling balances, treaty ports and quiet understandings: a small state\'s great-power arithmetic.',
    tiers: [
      { name: 'The Sterling Balances', desc: 'London pays the Legion\'s wages: +8% income.', effects: { incomeMult: 1.08 } },
      { name: 'The Treaty Ports', desc: 'Aqaba and the oil road earn their keep: +10% trade.', effects: { tradeMult: 1.1 } },
      { name: 'The Quiet Understandings', desc: 'What is agreed across the river need not be signed: +0.1 legitimacy a month.', effects: { legitimacyAdd: 0.1 } },
    ],
  },

  // ---- the client courts (SPEC §185) --------------------------------------
  // Adiabene's arts, taught across the four chapters it can be played in.
  // The governing art changes faith with the house — the old kingdom before
  // the conversion, the proselyte crown after it; the road and the horse
  // are the same road and the same horse for two hundred years.
  house_between_rivers: {
    name: 'The House Between the Rivers', icon: 'bricks', point: 'gov',
    unlock: { ladder: 'gov', level: 4 },
    desc: 'A small kingdom on a great road: assessors at the fords, granaries at Arbela, and a court every empire finds useful.',
    tiers: [
      { name: 'The Assessors at the Fords', desc: 'Every crossing weighed and receipted: +8% income.', effects: { incomeMult: 1.08 } },
      { name: 'The Granaries of Arbela', desc: 'A house that can feed a bad year rules a loyal one: +10% manpower.', effects: { manpowerMult: 1.1 } },
      { name: 'The Useful Court', desc: 'Small, solvent, and never worth conquering: −0.5 unrest everywhere.', effects: { unrestAll: -0.5 } },
    ],
  },
  proselyte_crown: {
    name: 'The Proselyte Crown', icon: 'lamp', point: 'gov',
    unlock: { ladder: 'gov', level: 5 },
    desc: 'The house took the God of Israel and kept the throne: a court that prays toward Jerusalem and governs between the empires.',
    tiers: [
      { name: 'The Covenant of the House', desc: 'A crown with a faith is a crown with a reason: +0.15 legitimacy a month.', effects: { legitimacyAdd: 0.15 } },
      { name: 'The Queen\'s Charity', desc: 'Helena\'s grain ships taught the west the house\'s name: +8% income.', effects: { incomeMult: 1.08 } },
      { name: 'The Palace in Jerusalem', desc: 'The house builds where it prays, and is believed: −0.5 unrest everywhere.', effects: { unrestAll: -0.5 } },
    ],
  },
  gulf_road_custom: {
    name: 'The Custom of the Gulf Road', icon: 'coins', point: 'infl',
    unlock: { ladder: 'infl', level: 6 },
    desc: 'Silk, spice and silver cross the Tigris at the house\'s fords — the northern tolls of the road the whole East rides.',
    tiers: [
      { name: 'The Northern Tolls', desc: 'The frontier of customs is wherever the house\'s scales stand: +10% trade.', effects: { tradeMult: 1.1 } },
      { name: 'The Caravanserais', desc: 'Beds, water and warehouses, all at a price: +8% income.', effects: { incomeMult: 1.08 } },
      { name: 'The Letters of Credit', desc: 'Nehardea\'s silver moves by the house\'s word alone: +10% trade.', effects: { tradeMult: 1.1 } },
    ],
  },
  riders_of_arbela: {
    name: 'The Riders of Arbela', icon: 'horseshoe', point: 'mar',
    unlock: { ladder: 'mar', level: 7 },
    desc: 'The armored horse of the Tigris bank: the arm that makes a small client worth keeping, drilled the Parthian way.',
    tiers: [
      { name: 'The Landed Squadrons', desc: 'Every estate owes a lance and a remount: +10% manpower.', effects: { manpowerMult: 1.1 } },
      { name: 'The Median Studs', desc: 'Horses bred to carry armor and keep coming: +5% discipline.', effects: { disciplineMult: 1.05 } },
      { name: 'The Charge Pressed Home', desc: 'The lance decides what the bow prepared: +5% army strength.', effects: { milPowerMult: 1.05 } },
    ],
  },

  // 66 CE, the last Herodian's side: the arts of surviving as a client.
  herodian_purse: {
    name: 'The Herodian Purse', icon: 'coins', point: 'gov',
    unlock: { ladder: 'gov', level: 5 },
    desc: 'Estates, tolls and grain contracts: the family business of ruling profitably on Rome\'s behalf.',
    tiers: [
      { name: 'The Royal Estates', desc: 'Batanea\'s grain and the Huleh\'s pastures, stewarded to the shekel: +8% income.', effects: { incomeMult: 1.08 } },
      { name: 'The Toll of the North Road', desc: 'Damascus to the coast pays the king\'s gate: +10% trade.', effects: { tradeMult: 1.1 } },
      { name: 'The Grain Contracts', desc: 'Rome\'s quartermasters buy where the king sells: +8% income.', effects: { incomeMult: 1.08 } },
    ],
  },
  kings_advocacy: {
    name: 'The King\'s Advocacy', icon: 'scroll', point: 'infl',
    unlock: { ladder: 'infl', level: 6 },
    desc: 'The speech in the Xystus, the letters to the legate, Berenice barefoot before the procurator: a kingdom argued into existence daily.',
    tiers: [
      { name: 'The Speech Remembered', desc: 'The king who warned the city is the king Rome believes: +0.15 legitimacy a month.', effects: { legitimacyAdd: 0.15 } },
      { name: 'The Letters to the Legate', desc: 'A client heard in Antioch is a client kept: −0.5 unrest everywhere.', effects: { unrestAll: -0.5 } },
      { name: 'The Table of Kings', desc: 'Dinners where provinces are re-drawn: +8% income.', effects: { incomeMult: 1.08 } },
    ],
  },
  babylonian_horse: {
    name: 'The Babylonian Horse', icon: 'horseshoe', point: 'mar',
    unlock: { ladder: 'mar', level: 7 },
    desc: 'Zamaris\' colony in Batanea: Jewish lancers settled to hold the road, three generations deep and proud of it.',
    tiers: [
      { name: 'The Colony\'s Muster', desc: 'Every farm owes a rider and knows it: +10% manpower.', effects: { manpowerMult: 1.1 } },
      { name: 'Philip\'s Drill', desc: 'Ben Jacimus works the squadrons like a legate: +5% discipline.', effects: { disciplineMult: 1.05 } },
      { name: 'The Road Held', desc: 'The lancers\' whole purpose, achieved daily: +1 to hill-country defense.', effects: { hillDefBonus: 1 } },
    ],
  },
};

// Which groups each chapter teaches WHOM, in panel order (locked cards keep
// their seats, the EU4 screen's fixed slots). Each side of a chapter learns
// its own arts — a Seleucid king is not sold the Zeal of Phinehas, and the
// Nasi is not offered the Emperor's Peace. `default` covers the courts the
// chapter never wrote a curriculum for: the Hellenistic world defaults to
// the king's arts, the shared Levantine chapters to the common set, and the
// eras whose sides share nothing default to none at all.
export const ERA_IDEAS_BY_BOOKMARK = {
  '597bce': {
    JDH: ['the_written_covenant', 'the_portable_faith', 'the_vassal_arts', 'the_water_and_the_wall'],
  },
  '732bce': {
    JDH: ['the_ridge_forts', 'the_scribes_of_judah', 'the_water_and_the_wall', 'the_vassal_arts'],
    ISL: ['the_kings_storehouses', 'the_chariot_line', 'the_establishment_of_the_crown', 'the_vassal_arts'],
  },
  '931bce': {
    ISL: ['the_kings_storehouses', 'the_purple_and_the_grain', 'the_chariot_line', 'the_establishment_of_the_crown'],
    JDH: ['the_ridge_forts', 'the_house_of_david_idea', 'the_scribes_of_judah', 'the_southern_caravans'],
  },
  '167bce': {
    HAS: ['zeal_of_phinehas', 'law_restored', 'cleansed_house', 'greek_art_of_war'],
    SEL: ['royal_cities', 'kings_friends', 'seleucid_phalanx'],
    default: ['royal_cities', 'kings_friends', 'seleucid_phalanx'],
  },
  // The brothers' war: both courts are the same court, quarreling — and so
  // are their neighbors, playing the same game of schools, mercenaries and
  // Roman patience.
  '67bce': {
    HYR: ['hasmonean_court', 'schools_of_jerusalem', 'hired_lances', 'roman_shadow'],
    ARI: ['hasmonean_court', 'schools_of_jerusalem', 'hired_lances', 'roman_shadow'],
    ADI: ['house_between_rivers', 'gulf_road_custom', 'riders_of_arbela'],
    default: ['hasmonean_court', 'schools_of_jerusalem', 'hired_lances', 'roman_shadow'],
  },
  '40bce': {
    HER: ['antipaters_web', 'friends_of_the_triumvirs', 'builders_eye', 'a_kings_army'],
    ATG: ['anointed_house', 'king_of_kings_friendship', 'zealous_city'],
    ADI: ['house_between_rivers', 'gulf_road_custom', 'riders_of_arbela'],
  },
  '66ce': {
    JUD: ['fourth_philosophy', 'treasury_of_the_house', 'walls_of_jerusalem', 'nation_in_arms'],
    ROM: ['grain_of_egypt', 'client_kings_managed', 'flavian_method'],
    AGR: ['herodian_purse', 'kings_advocacy', 'babylonian_horse'],
    ADI: ['proselyte_crown', 'gulf_road_custom', 'riders_of_arbela'],
  },
  '115ce': {
    LUK: ['the_long_march', 'the_chora_assessed', 'the_four_shores', 'altar_in_egypt'],
    ROM: ['hadrians_peace', 'grain_of_egypt', 'expedita_army'],
    ADI: ['proselyte_crown', 'gulf_road_custom', 'riders_of_arbela'],
  },
  '132ce': {
    JUD: ['method_of_the_caves', 'prince_of_israel', 'sages_sanction', 'redemption_mint'],
    ROM: ['hadrians_peace', 'provincia_restituta', 'expedita_army'],
    ADI: ['proselyte_crown', 'gulf_road_custom', 'riders_of_arbela'],
  },
  '351ce': {
    JUD: ['the_stolen_armoury', 'the_apostoloi', 'the_houses_of_study', 'the_terraced_hills'],
    ROM: ['the_two_fronts_purse', 'the_limes_and_the_law', 'the_endowed_church'],
  },
  '529ce': {
    SAM: ['mountain_of_blessing', 'villages_of_the_hills', 'keepers_law', 'baba_rabbas_inheritance'],
    BYZ: ['two_fronts_purse', 'federate_lances', 'codex_of_laws'],
    HMY: ['incense_crown', 'qayls_of_the_mist', 'rahmanan_formula'],
  },
  '614ce': {
    JUD: ['exilarchs_silver', 'kings_covenant', 'remnants_walls', 'rule_of_the_academies'],
    BYZ: ['heraclian_reform', 'true_cross_banner', 'thematic_muster'],
  },
  '1948ce': {
    ISR: ['national_institutions', 'arms_ships', 'people_in_arms', 'armored_school'],
    JOR: ['hashemite_court', 'foreign_subsidy', 'arab_legion'],
  },
};

// The groups a chapter teaches THIS court, def + key. Empty array off the
// map (a sim without a bookmark, a bookmark without a table, a court the
// chapter wrote no curriculum for) — never null. A formed crown keeps its
// founder's curriculum: pass the tag object and its `lineage` (the record
// switchTagCore already keeps, SPEC §102) is walked before the default —
// the Kingdom of Israel reads Judaea's ideas, not the empire's. Tiers
// already bought keep paying from t.eraIdeas regardless.
export function eraIdeaGroupsFor(bookmark, tag, t) {
  const table = bookmark && ERA_IDEAS_BY_BOOKMARK[bookmark.id];
  if (!table) return [];
  let keys = table[tag];
  if (!keys && t && Array.isArray(t.lineage)) {
    for (const old of t.lineage) {
      if (table[old]) { keys = table[old]; break; }
    }
  }
  if (!keys) keys = table.default;
  const out = [];
  for (const key of keys || []) {
    const def = ERA_IDEA_GROUPS[key];
    if (def) out.push({ key, ...def });
  }
  return out;
}

// Has this court's ladder reached the group's rung? Reads only tag state, so
// the sim can ask it anywhere.
export function eraIdeaUnlocked(t, def) {
  if (!def || !def.unlock) return false;
  const lvl = t && t.tech && Number.isFinite(t.tech[def.unlock.ladder]) ? t.tech[def.unlock.ladder] : 0;
  return (lvl | 0) >= (def.unlock.level | 0);
}

// Total era-idea tiers a court has taken up — mission checks read this.
export function eraIdeaTiersOwned(t) {
  const owned = t && t.eraIdeas;
  if (!owned) return 0;
  let n = 0;
  for (const k of Object.keys(owned)) {
    if (ERA_IDEA_GROUPS[k]) n += Math.max(0, Math.min(ERA_IDEA_TIERS, owned[k] | 0));
  }
  return n;
}

// Merge every owned tier into one effects map — same contract as
// computeIdeaEffects (Mult keys multiply, everything else adds). Keys resolve
// from the flat registry: a tier bought stays bought even if a formed crown
// carries the state into a chain the new chapter does not sell.
export function computeEraIdeaEffects(eraIdeas) {
  const out = {};
  if (!eraIdeas) return out;
  for (const key of Object.keys(eraIdeas)) {
    const def = ERA_IDEA_GROUPS[key];
    if (!def) continue;
    const n = Math.max(0, Math.min(def.tiers.length, eraIdeas[key] | 0));
    for (let i = 0; i < n; i++) {
      const eff = def.tiers[i].effects || {};
      for (const k of Object.keys(eff)) {
        if (k.endsWith('Mult')) out[k] = (out[k] === undefined ? 1 : out[k]) * eff[k];
        else out[k] = (out[k] === undefined ? 0 : out[k]) + eff[k];
      }
    }
  }
  return out;
}
