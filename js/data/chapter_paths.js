// Judaea Universalis — the branching path tree (SPEC §119). Data only, zero
// imports, zero DOM. The map of what each chapter can become.
//
// Every chapter in this game asks one or more questions it will not ask twice —
// does the Temple burn, does Pompey get an answer, is there a Lebanon — and
// then plays out a different set of cards depending on the answer. Until now
// that structure existed only as predicates scattered through seven content
// packages (`judaeaStands`, `romanAftermath`, `judaeaEndures`, `noLebanon`,
// `judaeaFree`), each re-derived from live state at the point of use, and
// nothing anywhere said how many roads a chapter had or whether they all went
// somewhere.
//
// This file says it. It does NOT re-implement the predicates — that would be
// two sources of truth for the same question and they would drift within a
// month. What it records is the evidence: the FLAG each road sets when it is
// taken, the card that opens the road, and the card that closes it. A test can
// then check the tree against the chain it claims to describe — every marker is
// really set by a live card, every named card really exists, no two exclusive
// roads fire in one campaign, and every road actually ends somewhere.
//
// That last check is why this file exists. Assembling it found, without a
// single game being played, that the 132 chapter's REDEMPTION road — the one a
// player most wants to reach, where Bar Kokhba wins and the state is restored —
// had its last card at 163 CE in a chapter that runs to 425. Two hundred and
// sixty-two silent years on the best outcome in the game, while both losing
// roads ran to the end. SPEC §118 is that gap closed; this file is the thing
// that found it, and the thing that will find the next one.
//
// A road is: { id, name, marker, entry, terminal, note }
//   marker    the flag that is set if and only if this road was taken. The
//             tree's whole claim to being true rests on this: a flag no live
//             card sets is a road that no longer exists.
//   entry     the card that opens the road.
//   terminal  the card that closes it, at or near the chapter's last year.
//             `null` is a declared gap, not an omission — see GAPS below.
//   note      what the road is, in one line, for the renderer.
//
// A fork is one question, asked once, with two or more mutually exclusive
// roads. Forks within a chapter are independent of each other: 167 asks about
// Lysias and about Sidetes separately, and the answers do not interact.

export const CHAPTER_PATHS = Object.freeze([

  Object.freeze({
    id: '931bce',
    title: 'The Kingdom Divided',
    // SPEC §268. The chapter runs to 722 — the year the northern kingdom stops
    // existing and one of the two parties to every argument in it is deported.
    lastYear: -722,
    forks: [
      Object.freeze({
        id: 'the_yoke',
        question: 'The assembly at Shechem asks for the yoke to be lightened. What does the son of Solomon say?',
        roads: [
          Object.freeze({
            id: 'scorpions', name: 'Scorpions',
            marker: 'scorpionsAnswer', entry: 'ev931_the_yoke',
            terminal: 'ev931_what_the_yoke_bought',
            historical: '1 Kings 12:14. The young men\'s advice, taken word for word, and the '
              + 'chronicler preserves both the advice and the answer.',
            note: 'SPEC §268. The recorded answer: no negotiation with an assembly, ever, on '
              + 'anything. It buys four hundred years of undisputed succession in a kingdom '
              + 'a third the size it could have been, and it ends in the eighth century with '
              + 'a chronicle that has never once had to explain a usurpation.',
          }),
          Object.freeze({
            id: 'lighter_yoke', name: 'The Lighter Yoke',
            marker: 'yokeLightened', entry: 'ev931_the_yoke',
            terminal: 'ev931_what_the_yoke_bought',
            note: 'SPEC §268. The old men\'s advice, which nobody took: the corvée cut and the '
              + 'northern districts reassessed. The division still happens — Ahijah had already '
              + 'torn his cloak into twelve pieces — but it happens as a tax dispute rather '
              + 'than a blood feud, and the two kingdoms spend two centuries trading.',
          }),
        ],
      }),
      Object.freeze({
        id: 'the_calves',
        question: 'Three times a year the ten tribes are expected in the other kingdom\'s capital. Does the north build its own altars?',
        roads: [
          Object.freeze({
            id: 'calves_raised', name: 'Bethel and Dan',
            marker: 'calvesRaised', entry: 'ev931_the_two_calves',
            terminal: 'ev931_what_the_calves_became',
            historical: '1 Kings 12:28-30. Two shrines, a new priesthood and the autumn feast '
              + 'moved a month; every northern king afterwards is condemned in one formula.',
            note: 'SPEC §268. An establishment of the kingdom\'s own: the tithe stays north, the '
              + 'calendar is the crown\'s, and the priesthood is appointed rather than inherited. '
              + 'It ends at Bethel in the 750s with a royal chaplain telling a shepherd from '
              + 'Tekoa that this is the king\'s sanctuary and the king\'s court.',
          }),
          Object.freeze({
            id: 'pilgrimage_kept', name: 'The Road South Kept Open',
            marker: 'pilgrimageKept', entry: 'ev931_the_two_calves',
            terminal: 'ev931_what_the_calves_became',
            note: 'SPEC §268. The road nobody took: the north keeps the one house both kingdoms '
              + 'recognise, and pays for it in tithe going over a border three times a year. '
              + 'What it buys is a standing claim on the other kingdom\'s capital that no '
              + 'chronicler ever works out how to condemn.',
          }),
        ],
      }),
      Object.freeze({
        id: 'shishaks_price',
        question: 'Pharaoh is on the coast road with twelve hundred chariots and a price. Is it paid?',
        roads: [
          Object.freeze({
            id: 'tribute_paid', name: 'The Gold of the House',
            marker: 'shishakTributePaid', entry: 'ev931_shishak_comes_north',
            terminal: 'ev931_what_pharaoh_left',
            historical: '1 Kings 14:25-28. Rehoboam paid with the treasures of the Temple and '
              + 'the palace, Solomon\'s gold shields included, and replaced them with bronze.',
            note: 'SPEC §268. Nothing burns and the treasury takes two generations to refill. '
              + 'The fortified towns that are not sacked in 925 are the towns the next empire '
              + 'will have to besiege, which is the whole argument for paying.',
          }),
          Object.freeze({
            id: 'gates_held', name: 'The Gates Held',
            marker: 'shishakGatesHeld', entry: 'ev931_shishak_comes_north',
            terminal: 'ev931_what_pharaoh_left',
            note: 'SPEC §268. The country outside the walls pays instead: burn layers under a '
              + 'dozen floors, a stele at Megiddo, and a capital that was never entered. It is '
              + 'a different kind of memory from a paid tribute, and the men who muster keep it.',
          }),
        ],
      }),
      Object.freeze({
        id: 'the_tyrian_marriage',
        question: 'Tyre offers a daughter, a treaty and a fleet share, and the daughter brings her god. Is the marriage made?',
        roads: [
          Object.freeze({
            id: 'marriage_made', name: 'The Sidonian Queen',
            marker: 'tyrianMarriage', entry: 'ev931_the_tyrian_marriage',
            terminal: 'ev931_what_the_marriage_cost',
            historical: '1 Kings 16:31. Ahab married Ethbaal\'s daughter; the kingdom reached '
              + 'its commercial and military peak in that generation, and its own prophetic '
              + 'tradition never forgave it.',
            note: 'SPEC §268. The richest fifty years this country ever has, and a permanent '
              + 'quarrel inside it: the ivory house, the two thousand chariots at Qarqar, the '
              + 'temple of Baal in the capital and a man from Gilead in a hair cloak, all in '
              + 'one reign.',
          }),
          Object.freeze({
            id: 'marriage_refused', name: 'No Foreign Altar',
            marker: 'tyrianMarriageRefused', entry: 'ev931_the_tyrian_marriage',
            terminal: 'ev931_what_the_marriage_cost',
            note: 'SPEC §268. A kingdom a third poorer, with quiet hills, no purge, and no '
              + 'Elijah. The road that costs the north its golden age and spares it the '
              + 'civil war that ends it.',
          }),
        ],
      }),
    ],
  }),

  Object.freeze({
    id: '732bce',
    title: 'The Assyrian Flood',
    // SPEC §268. The chapter runs to 609 — the summer a Judahite army marched
    // out to hold a pass against an Egyptian column, for reasons nobody has
    // ever satisfactorily explained, and the independent history of this
    // country effectively stopped.
    lastYear: -609,
    forks: [
      Object.freeze({
        id: 'the_tribute',
        question: 'The empire sends an itemised, audited, annual assessment. Is it signed?',
        roads: [
          Object.freeze({
            id: 'tribute_paid', name: 'The Annual Assessment',
            marker: 'tributeAssyria', entry: 'ev732_the_tribute_schedule',
            terminal: 'ev732_what_the_tribute_bought',
            historical: 'Tiglath-Pileser III\'s tribute lists name Ahaz of Judah, Hoshea of '
              + 'Israel and the kings of Moab, Ammon, Edom, Ashkelon, Gaza and Tyre in one column.',
            note: 'SPEC §268. The difference between a vassal and a province, bought annually: '
              + 'the crown, the courts, the army and the gods stay, and a century of this '
              + 'kingdom\'s revenue goes north. Every kingdom on this coast that kept paying '
              + 'was still a kingdom a lifetime later.',
          }),
          Object.freeze({
            id: 'tribute_refused', name: 'Not a Province',
            marker: 'tributeRefused', entry: 'ev732_the_tribute_schedule',
            terminal: 'ev732_what_the_tribute_bought',
            note: 'SPEC §268. The road almost nobody took, against the only state in the world '
              + 'with a standing army, a siege train and a population policy. It ends in a '
              + 'smaller, harder country that knows exactly what it is.',
          }),
        ],
      }),
      Object.freeze({
        id: 'the_altar_of_damascus',
        question: 'The king has sent home the pattern of a Syrian altar and a deadline. Does it stand in the court of the house?',
        roads: [
          Object.freeze({
            id: 'altar_installed', name: 'The Great Altar',
            marker: 'damascusAltar', entry: 'ev732_the_altar_at_damascus',
            terminal: 'ev732_what_the_altar_meant',
            historical: '2 Kings 16:10-16. Urijah the priest built it from the pattern before '
              + 'the king got home, and the bronze altar was moved to the north side.',
            note: 'SPEC §268. A court that is visibly inside the empire\'s system, in the one '
              + 'place in the kingdom where everybody can see what the crown believes. It buys '
              + 'eighty quiet years and gives the reforming party its founding grievance.',
          }),
          Object.freeze({
            id: 'altar_refused', name: 'The Bronze Kept',
            marker: 'damascusAltarRefused', entry: 'ev732_the_altar_at_damascus',
            terminal: 'ev732_what_the_altar_meant',
            note: 'SPEC §268. The new altar broken up in the court before the king is back over '
              + 'the Jordan. It costs the crown a great deal of Assyrian goodwill and buys the '
              + 'one thing this kingdom can rarely afford: a priesthood on its side.',
          }),
        ],
      }),
      Object.freeze({
        id: 'the_egyptian_letter',
        question: 'The last king in Samaria has a draft letter to Egypt on the table. Does it go?',
        roads: [
          Object.freeze({
            id: 'letter_sent', name: 'The Letter to So',
            marker: 'egyptLetterSent', entry: 'ev732_the_letter_to_so',
            terminal: 'ev732_what_the_letter_cost',
            historical: '2 Kings 17:4: "the king of Assyria found conspiracy in Hoshea." The '
              + 'siege of Samaria began that year and the Egyptian help never came.',
            note: 'SPEC §268. The recorded road, and the one that ends the northern kingdom: a '
              + 'conspiracy charge, a three-year siege and a population counted out and marched '
              + 'to the cities of the Medes.',
          }),
          Object.freeze({
            id: 'letter_burned', name: 'The Draft Burned',
            marker: 'egyptLetterBurned', entry: 'ev732_the_letter_to_so',
            terminal: 'ev732_what_the_letter_cost',
            note: 'SPEC §268. The least glorious decision available and the only one that keeps '
              + 'the kingdom: the assessment paid on time in the year the sources have it '
              + 'stopped, and no annals worth writing about it.',
          }),
        ],
      }),
      Object.freeze({
        id: 'hezekiahs_rebellion',
        question: 'An Assyrian king has been killed in battle and his body not recovered. Does the tribute stop?',
        roads: [
          Object.freeze({
            id: 'defiance', name: 'The Kingdom in Arms',
            marker: 'sennacheribDefied', entry: 'ev732_the_death_of_sargon',
            terminal: 'ev732_what_701_left',
            historical: 'Sargon II died in Tabal in 705; Hezekiah, Sidon, Ashkelon and Ekron all '
              + 'revolted, and Sennacherib came west in 701 and took forty-six fortified towns.',
            note: 'SPEC §268. The ruined lowland and the capital nobody took: Sennacherib\'s own '
              + 'prism claims forty-six towns and then concedes, in the phrase about the bird in '
              + 'the cage, that it never claimed the forty-seventh.',
          }),
          Object.freeze({
            id: 'loyalty', name: 'The Quiet Vassal',
            marker: 'sennacheribPaid', entry: 'ev732_the_death_of_sargon',
            terminal: 'ev732_what_701_left',
            note: 'SPEC §268. The instalment sent north in the year everybody else stopped '
              + 'paying. The Shephelah is not burned, the second city is not lost, and no room '
              + 'in Nineveh is decorated with reliefs of this kingdom.',
          }),
        ],
      }),
      Object.freeze({
        id: 'the_scroll_in_the_house',
        question: 'The workmen repairing the house have found a scroll that says almost everything this country has done was forbidden. What is done with it?',
        roads: [
          Object.freeze({
            id: 'scroll_enforced', name: 'The Covenant Enforced',
            marker: 'scrollEnforced', entry: 'ev732_the_book_found',
            terminal: 'ev732_what_the_book_became',
            historical: '2 Kings 22-23: the eighteenth year of Josiah, the scroll, and the most '
              + 'thorough religious reorganisation in the history of either kingdom.',
            note: 'SPEC §268. One altar, one book, one law — and a scribal class that begins '
              + 'writing the history of this country from inside the party that won the '
              + 'argument. Everything anybody ever knows about the preceding three centuries '
              + 'comes through them.',
          }),
          Object.freeze({
            id: 'scroll_shelved', name: 'The Scroll in the Chamber',
            marker: 'scrollShelved', entry: 'ev732_the_book_found',
            terminal: 'ev732_what_the_book_became',
            note: 'SPEC §268. The reform deferred to a king with a quieter frontier, which in '
              + 'the event never arrives. The high places stay on the ridges, the villages go on '
              + 'mustering, and the men copying the text stop expecting a king to enforce it.',
          }),
        ],
      }),
    ],
  }),

  Object.freeze({
    id: '597bce',
    title: 'The Yoke of Babylon',
    // SPEC §268. The chapter runs to 445 — the year the wall goes up in
    // fifty-two days and the shape of this country is fixed for four hundred
    // years: a province with a temple, a wall, a high priest and a register.
    lastYear: -445,
    forks: [
      Object.freeze({
        id: 'the_oath_to_babylon',
        question: 'The new king was made to swear by his own god. Does the oath hold?',
        roads: [
          Object.freeze({
            id: 'oath_kept', name: 'The Oath Kept',
            marker: 'oathKept', entry: 'ev597_the_oath',
            terminal: 'ev597_what_the_oath_was_worth',
            note: 'SPEC §268. The road not taken: a vassal kingdom that is still a kingdom, with '
              + 'its king, its house and its courts, paying an empire that will not outlive it. '
              + 'No siege, no burning and no book of Lamentations — and no way of knowing what '
              + 'this people would have become without them.',
          }),
          Object.freeze({
            id: 'oath_broken', name: 'Egypt Has Promised Cavalry',
            marker: 'oathBroken', entry: 'ev597_the_oath',
            terminal: 'ev597_what_the_oath_was_worth',
            historical: '2 Chronicles 36:13 and Ezekiel 17: the oath sworn in the name of the '
              + 'God of Israel is the specific charge, and the Babylonian vassal treaties used '
              + 'exactly that device.',
            note: 'SPEC §268. The recorded road: eighteen months, an Egyptian column that comes '
              + 'as far as the frontier and goes home, a thirty-month siege, and the end of the '
              + 'state — and, because of what was written down first, not the end of anything '
              + 'else.',
          }),
        ],
      }),
      Object.freeze({
        id: 'the_prophets_quarrel',
        question: 'Two men in the temple court, one wearing a yoke. Two years or seventy?',
        roads: [
          Object.freeze({
            id: 'yoke_of_wood', name: 'Within Two Full Years',
            marker: 'yokeOfWood', entry: 'ev597_the_two_prophets',
            terminal: 'ev597_what_the_word_was',
            historical: 'Jeremiah 28: Hananiah broke the yoke off Jeremiah\'s neck in the court '
              + 'of the house and promised the vessels back within two years.',
            note: 'SPEC §268. The answer everybody in the building wants: the coalition is worth '
              + 'joining, the cavalry is worth believing, and the fields are worth holding for '
              + 'men who are coming back. It is wrong by sixty-eight years.',
          }),
          Object.freeze({
            id: 'yoke_of_iron', name: 'Seventy Years',
            marker: 'yokeOfIron', entry: 'ev597_the_two_prophets',
            terminal: 'ev597_what_the_word_was',
            note: 'SPEC §268. A court that budgets for a generation it will not see: tribute '
              + 'paid, archive copied, exiles told to buy land, and a text prepared for readers '
              + 'who will have no Temple. Nobody cheers and it is the half that works.',
          }),
        ],
      }),
      Object.freeze({
        id: 'the_letter_to_the_exiles',
        question: 'What does this court tell the ten thousand households in Babylonia?',
        roads: [
          Object.freeze({
            id: 'exiles_settled', name: 'Build Houses and Plant Gardens',
            marker: 'exilesSettled', entry: 'ev597_the_letter_to_the_exiles',
            terminal: 'ev597_what_the_letter_made',
            historical: 'Jeremiah 29:4-7; the Al-Yahudu tablets show the community farming, '
              + 'leasing, litigating and paying taxes under its own names for over a century.',
            note: 'SPEC §268. The sentence this whole game is downstream of: a deported people '
              + 'that settles in one place, keeps its own elders and writes everything down '
              + 'becomes a second centre instead of a statistic. Every later chapter has '
              + 'Babylonia in it because of this card.',
          }),
          Object.freeze({
            id: 'exiles_promised_return', name: 'Keep the Bags Packed',
            marker: 'exilesPromisedReturn', entry: 'ev597_the_letter_to_the_exiles',
            terminal: 'ev597_what_the_letter_made',
            note: 'SPEC §268. Waiting is not a form of organisation. What comes back comes back '
              + 'angry and unregistered, and the men who stayed have had forty years of '
              + 'undisturbed possession of the terraces.',
          }),
        ],
      }),
      Object.freeze({
        id: 'the_house_rebuilt',
        question: 'There is a permit, a subsidy and an inventory. What do the first stones go into?',
        roads: [
          Object.freeze({
            id: 'house_first', name: 'The House on the Mount',
            marker: 'houseRebuilt', entry: 'ev597_the_edict_of_cyrus',
            terminal: 'ev597_what_was_rebuilt',
            historical: 'Ezra 3 and 6: the foundation laid, the old men weeping and the young '
              + 'men shouting, and the house finished in 516 — seventy years, to the year.',
            note: 'SPEC §268. A cult centre with a priesthood at the top of it, which is the '
              + 'constitution this country keeps until the Maccabees inherit it — and a '
              + 'community building it with no wall round them and neighbours writing letters.',
          }),
          Object.freeze({
            id: 'walls_first', name: 'The Wall Round the Builders',
            marker: 'wallsFirst', entry: 'ev597_the_edict_of_cyrus',
            terminal: 'ev597_what_was_rebuilt',
            note: 'SPEC §268. A community that decides who belongs before it decides what to '
              + 'worship in: the wall in fifty-two days, every man building with one hand and '
              + 'holding a weapon in the other, and the house a generation behind it.',
          }),
        ],
      }),
    ],
  }),

  Object.freeze({
    id: '167bce',
    title: 'The Maccabean Revolt',
    // SPEC §121 pushed this out from −64. The chapter used to stop at Pompey
    // and leave a surviving Hasmonean state sixty-eight silent years; it now
    // runs to the year the NEXT chapter's history ended without it.
    lastYear: 6,
    forks: [
      Object.freeze({
        id: 'the_lysias_expedition',
        question: 'Does the regent march, or has the war already been settled?',
        roads: [
          Object.freeze({
            id: 'expedition', name: 'The Boy King Takes the Field',
            marker: 'royalExpedition', entry: 'ev_royal_expedition',
            terminal: 'ev_jerusalem_terms',
            note: 'Lysias comes south with the elephants and the arc runs to the Honorable Terms.',
          }),
          Object.freeze({
            id: 'settled_early', name: 'The War It Belonged To Was Already Settled',
            marker: null, entry: null, terminal: null,
            retired: 'ev_royal_expedition',
            note: 'A Judaea at peace by −162 never sees the expedition. The engine RETIRES the card '
              + 'with that reason and shows the player the page — this road is a recorded absence, '
              + 'which is why it has no marker and needs no cards.',
          }),
        ],
      }),
      Object.freeze({
        id: 'the_charter',
        question: 'The Greek chancery is embraced and the Hellenizers hold the court. Does the city take a constitution?',
        roads: [
          Object.freeze({
            id: 'greek_jerusalem', name: 'Antioch-at-Jerusalem',
            marker: 'greekJerusalem', entry: 'ev_hz_antioch_at_jerusalem',
            terminal: 'ev_hz_the_greek_jerusalem',
            note: 'SPEC §171. The road the chapter never had: a polis constitution laid over the '
              + 'Temple state, the ephebate question, the families walking out to the wilderness, '
              + 'and a settlement two generations on that neither party expected.',
          }),
          Object.freeze({
            id: 'charter_refused', name: 'It Was Given at Sinai',
            marker: 'charterRefused', entry: 'ev_hz_antioch_at_jerusalem',
            terminal: 'ev_hz_antioch_at_jerusalem',
            note: 'The petition is refused in the one language that ends the argument, and the '
              + 'chancery stays a tool of the crown rather than a constitution. The road is one '
              + 'card long by design: refusing is the end of the question, and the technology '
              + 'surcharge for refusing it (SPEC §166) is what the realm keeps paying instead.',
          }),
        ],
      }),
      Object.freeze({
        id: 'the_line_continues',
        question: 'A Hasmonean Judaea reaches the year Parthia sweeps Syria. Which empire?',
        roads: [
          Object.freeze({
            id: 'western_march', name: 'The Western March',
            marker: 'westernMarch', entry: 'ev_w_the_year_parthia_came',
            terminal: 'ev_w_the_year_of_the_other_history',
            note: 'SPEC §121. Judaea anchors the Arsacid frontier and takes the war with Rome '
              + 'that answer has always cost. The largest bet in the chapter, with a documented '
              + 'outcome — Ventidius, within two years.',
          }),
          Object.freeze({
            id: 'declined_the_march', name: 'Declined in Writing',
            marker: 'declinedTheMarch', entry: 'ev_w_the_year_parthia_came',
            terminal: 'ev_w_the_year_of_the_other_history',
            note: 'SPEC §121. The envoys go away with gifts and Antioch is told they did. The '
              + 'useful thing was never which empire you choose but being seen to have chosen.',
          }),
        ],
      }),
      Object.freeze({
        id: 'the_settlement_with_sidetes',
        question: 'How does Judaea settle with the last Seleucid who matters?',
        roads: [
          Object.freeze({
            id: 'terms_by_siege', name: 'The Honorable Terms',
            marker: 'jerusalemTerms', entry: 'ev_sidetes_siege',
            terminal: 'ev_hyrcanus_east',
            note: 'The king invests the city and the terms are what end the siege.',
          }),
          Object.freeze({
            id: 'terms_by_letter', name: 'The King Who Cannot Besiege You',
            marker: 'sidetesAccord', entry: 'ev_w_sidetes_summons',
            terminal: 'ev_hyrcanus_east',
            note: 'SPEC §115. A Judaea already at peace gets the letter instead of the towers, '
              + 'and pays. Same destination, no siege.',
          }),
          Object.freeze({
            id: 'refused', name: 'Taken From Enemies, Not Borrowed',
            marker: 'sidetesRefused', entry: 'ev_w_sidetes_summons',
            terminal: 'ev_jerusalem_terms',
            note: 'The demand is refused, the treaty breaks, and the original arc becomes '
              + 'reachable again on the road it was written for.',
          }),
        ],
      }),
      Object.freeze({
        id: 'where_the_king_sits',
        question: 'A Jewish king holds Antioch. Where does the empire keep its capital?',
        requires: 'seleucidSuccessor',
        roads: [
          Object.freeze({
            id: 'seat_jerusalem', name: 'The Slow Capital',
            marker: 'seatJerusalem', entry: 'ev_x_where_the_king_sits',
            terminal: 'ev_x_what_the_empire_was_for',
            note: 'SPEC §125. The court refuses the Orontes and governs an empire at the speed '
              + 'of a courier out of the hills, because the alternative is a Temple whose king '
              + 'is three hundred miles away.',
          }),
          Object.freeze({
            id: 'seat_antioch', name: 'The Seat at Antioch',
            marker: 'seatAntioch', entry: 'ev_x_where_the_king_sits',
            terminal: 'ev_x_what_the_empire_was_for',
            note: 'SPEC §125. The machinery finally fits the realm, and the office the state was '
              + 'founded on no longer fits the man holding it.',
          }),
          Object.freeze({
            id: 'two_courts', name: 'Two Courts',
            marker: 'twoCourts', entry: 'ev_x_where_the_king_sits',
            terminal: 'ev_x_what_the_empire_was_for',
            note: 'SPEC §125. Winters on the Orontes, festivals in Jerusalem, two chanceries and '
              + 'a duplicated government called temporary for sixty years.',
          }),
        ],
      }),
      Object.freeze({
        id: 'the_diadem',
        question: 'The house governs a country. Does its head put on a crown?',
        roads: [
          Object.freeze({
            id: 'diadem_taken', name: 'The Diadem',
            marker: 'diademTaken', entry: 'ev_h_the_diadem',
            terminal: 'ev_h_what_the_crown_became',
            historical: 'Aristobulus I took it in 104 BCE, and Josephus says he was the first.',
            note: 'SPEC §197. A king of the Jews for the first time since Zedekiah, addressed as '
              + 'a peer by every chancery — and a permanent party at home that reads the Great '
              + 'Assembly\'s decree aloud every year with the missing word left where it was.',
          }),
          Object.freeze({
            id: 'priesthood_alone', name: 'The Mitre Alone',
            marker: 'priesthoodAlone', entry: 'ev_h_the_diadem',
            terminal: 'ev_h_what_the_crown_became',
            note: 'SPEC §197. The road the chronicles do not have: a commonwealth governed by '
              + 'priesthood and assembly, with no diadem for the schools to dispute — so the '
              + 'quarrel that outlived the dynasty never starts.',
          }),
        ],
      }),
    ],
  }),

  Object.freeze({
    id: '67bce',
    title: 'The War of the Brothers',
    // SPEC §123 pushed this out from −29 to the same 6 CE hinge every chapter
    // of this period now runs to.
    lastYear: 6,
    forks: [
      Object.freeze({
        id: 'pompeys_arbitration',
        question: 'Who answers Pompey, and does anyone refuse him?',
        roads: [
          Object.freeze({
            id: 'hyrcanus', name: 'Pompey Chooses the Elder',
            marker: 'submittedHYR', entry: 'ev4_embassy_hyr',
            terminal: 'ev4_c_the_year_the_petition_came',
            note: 'The historical road: Hyrcanus submits, Antipater rises, and the house ends '
              + 'with Herod\'s queen.',
          }),
          Object.freeze({
            id: 'aristobulus', name: 'The Younger Brother\'s Answer',
            marker: 'submittedARI', entry: 'ev4_embassy_ari',
            terminal: 'ev4_c_the_year_the_petition_came',
            note: 'The same settlement reached through the soldier rather than the priest.',
          }),
          Object.freeze({
            id: 'sovereign', name: 'The Kingdom They Never Renamed',
            marker: 'neverRenamed', entry: 'ev4_v_eagle_refused',
            terminal: 'ev4_c_the_year_nobody_petitioned',
            note: 'Rome is refused and the kingdom keeps its gates: the whole ev4_v_* branch.',
          }),
        ],
      }),
      Object.freeze({
        id: 'the_client_succession',
        question: 'A throne Rome gave has to be given again. Who decides?',
        requires: 'submittedHYR',
        roads: [
          Object.freeze({
            id: 'settled_in_rome', name: 'The Settled Succession',
            marker: 'successionSettled', entry: 'ev4_c_the_succession_a_client_cannot_have',
            terminal: 'ev4_c_the_year_the_petition_came',
            note: 'SPEC §123. The crown is carried to Italy and settled in public — a crown '
              + 'taken to Rome is a crown admitted to be on loan, and it is still a crown.',
          }),
          Object.freeze({
            id: 'withheld', name: 'An Unsettled House',
            marker: 'successionWithheld', entry: 'ev4_c_the_succession_a_client_cannot_have',
            terminal: 'ev4_c_the_year_the_petition_came',
            note: 'SPEC §123. The will stays in Jerusalem and every notable in Judaea begins '
              + 'quietly making arrangements of his own.',
          }),
        ],
      }),
      Object.freeze({
        id: 'the_augustan_question',
        question: 'A court with no patron meets the settlement of the East.',
        requires: 'neverRenamed',
        roads: [
          Object.freeze({
            id: 'signed_as_a_power', name: 'Signed as a Power',
            marker: 'signedAsAPower', entry: 'ev4_c_nothing_to_apologise_for',
            terminal: 'ev4_c_the_year_nobody_petitioned',
            note: 'SPEC §123. A treaty between states: no subsidy, no protection, and no clause '
              + 'anybody can later read as a leash.',
          }),
          Object.freeze({
            id: 'took_the_friendship', name: 'Friend and Ally',
            marker: 'tookTheFriendship', entry: 'ev4_c_nothing_to_apologise_for',
            terminal: 'ev4_c_the_year_nobody_petitioned',
            note: 'SPEC §123. The kingdom that refused the eagle takes the subsidy and the word '
              + 'that comes with it; the country knows the date.',
          }),
        ],
      }),
      Object.freeze({
        id: 'the_price_of_petra',
        question: 'Aretas will enter the war of the brothers for the cities of Moab. Does '
          + 'the elder brother pay?',
        roads: [
          Object.freeze({
            id: 'the_lances_hired', name: 'The Lances of Aretas',
            marker: 'aretasMarches', entry: 'ev4_aretas_price',
            terminal: 'ev4_the_moabite_bill',
            note: 'SPEC §187. The historical road: Medaba ceded, eight thousand horse hired, '
              + 'and a decade later the deed is a fact with a Roman survey team standing on '
              + 'it. What the war of the brothers spent, the peace of the clerks files.',
          }),
          Object.freeze({
            id: 'the_cities_kept', name: 'The Cities Are Israel\'s',
            marker: 'moabKept', entry: 'ev4_aretas_price',
            terminal: 'ev4_the_moabite_bill',
            note: 'SPEC §187. The price refused: the elder fights with what Idumea alone can '
              + 'raise, and Aretas spends the years neither forgiving nor forgetting. The '
              + 'grudge is priced into the Peraea roads until somebody pays it out.',
          }),
        ],
      }),
      Object.freeze({
        id: 'the_proconsuls_bill',
        question: 'Crassus is at the treasury doors on his way to the Euphrates. What does '
          + 'a client crown do when the man robbing it is the man governing it?',
        roads: [
          Object.freeze({
            id: 'the_ransom_of_the_veil', name: 'The Beam and the Oath',
            marker: 'crassusRansom', entry: 'ev4_the_proconsuls_bill',
            terminal: 'ev4_what_carrhae_left',
            note: 'SPEC §187. The historical road: Eleazar\'s beam of gold, the oath taken on '
              + 'it, and the rest of the treasure out the same door. After Carrhae the '
              + 'community rebuilds the rite by subscription, telling the story every time.',
          }),
          Object.freeze({
            id: 'the_open_treasury', name: 'A Client\'s Contribution',
            marker: 'crassusAppeased', entry: 'ev4_the_proconsuls_bill',
            terminal: 'ev4_what_carrhae_left',
            note: 'SPEC §187. If it cannot be kept it can at least be given: the gift is '
              + 'entered in the proconsul\'s books among friends — and the willing payer is '
              + 'invoiced again by the men Carrhae leaves behind.',
          }),
          Object.freeze({
            id: 'the_shut_doors', name: 'The Doors Sealed',
            marker: 'crassusRefused', entry: 'ev4_the_proconsuls_bill',
            terminal: 'ev4_what_carrhae_left',
            note: 'SPEC §187. The refusal on record: the gold goes east regardless, by '
              + 'engineers, and what is bought is the record of who sealed the doors — '
              + 'which Cassius\' requisitions test at length.',
          }),
        ],
      }),
      Object.freeze({
        id: 'caesar_or_pompey',
        question: 'Rome splits, and for once nobody asks Judaea to kneel — both halves ask '
          + 'it to help. A sovereign\'s wager, not a vassal\'s tribute.',
        requires: 'eagleRefused',
        roads: [
          Object.freeze({
            id: 'backed_caesar', name: 'Grain and Gold for Caesar',
            marker: 'jvBackedCaesar', entry: 'ev4_v_caesar_or_pompey',
            terminal: 'ev4_v_pharsalus_wager',
            note: 'SPEC §187. The wager on the new man, settled at Pharsalus: amicitia between '
              + 'sovereigns if he wins, and grain sailing west by treaty rather than tribute.',
          }),
          Object.freeze({
            id: 'backed_pompey', name: 'The Old Settlement Honored',
            marker: 'jvBackedPompey', entry: 'ev4_v_caesar_or_pompey',
            terminal: 'ev4_v_pharsalus_wager',
            note: 'SPEC §187. Treaties kept are legitimacy banked — and a kingdom that backed '
              + 'the corpse buys its pardon at the victor\'s rate, invoiced to a kingdom, not '
              + 'a province.',
          }),
        ],
      }),
      Object.freeze({
        id: 'antony_or_octavian',
        question: 'The grandfathers chose between Caesar and Pompey. Now the same dice, '
          + 'thrown by the same free hand.',
        requires: 'eagleRefused',
        roads: [
          Object.freeze({
            id: 'backed_octavian', name: 'The Cold Young Man',
            marker: 'jvBackedOctavian', entry: 'ev4_v_antony_or_octavian',
            terminal: 'ev4_v_actium_sovereign',
            note: 'SPEC §187. Grain and pilots for the west: after Actium, Octavian signs with '
              + 'the one eastern crown he never gave — a treaty read in Jerusalem as '
              + 'vindication.',
          }),
          Object.freeze({
            id: 'backed_antony', name: 'The East Holds Together',
            marker: 'jvBackedAntony', entry: 'ev4_v_antony_or_octavian',
            terminal: 'ev4_v_actium_sovereign',
            note: 'SPEC §187. The near Roman backed and the wager lost: the indemnity is paid '
              + 'in full and on time, by a kingdom, to a treasury, with no diadem changing '
              + 'hands.',
          }),
        ],
      }),
    ],
  }),

  Object.freeze({
    id: '40bce',
    title: 'The Parthian Interlude',
    // SPEC §124 pushed this out from 6 CE to the spring of 66 — the year the
    // sacrifices ceased in the history the next chapter opens on.
    lastYear: 66,
    forks: [
      Object.freeze({
        id: 'who_wears_the_crown',
        question: 'Antigonus or Herod?',
        roads: [
          Object.freeze({
            id: 'herod', name: 'The Senate Names a King',
            marker: 'herodKing', entry: 'ev5_senate',
            terminal: 'ev5_p_the_spring_of_sixty_six',
            note: 'The historical road, ending at Berytus with the sons.',
          }),
          Object.freeze({
            id: 'hasmonean', name: 'Mattathias, High Priest',
            marker: 'hasmoneanHolds', entry: 'ev5_atg_crowned',
            terminal: 'ev5_k_the_year_the_other_country_rose',
            note: 'The last Hasmonean holds the throne against Rome. SPEC §120 carries it from '
              + 'Actium to 6 CE — the year it does NOT become a province, because Rome annexed '
              + 'thrones it found embarrassing rather than thrones it found inconvenient.',
          }),
          Object.freeze({
            id: 'greater_herod', name: 'Too Large to Be a Favour',
            marker: 'largerThanTheFavour', entry: 'ev5_h_too_large_to_be_a_favour',
            terminal: 'ev5_k_the_year_the_other_country_rose',
            note: 'SPEC §120. A Herod who took Damascus or Petra has outgrown the word client. '
              + 'ev5_provincia used to depose him on the historical schedule regardless; it now '
              + 'stands aside, and this road gets its own 6 CE.',
          }),
        ],
      }),
      Object.freeze({
        id: 'the_statue',
        question: 'Caligula wants his image in the Temple. What does this country have to answer with?',
        roads: [
          Object.freeze({
            id: 'statue_refused', name: 'The Field at Ptolemais',
            marker: 'statueRefused', entry: 'ev5_p_the_statue_and_the_crowd',
            terminal: 'ev5_p_the_spring_of_sixty_six',
            note: 'SPEC §124. A province with no instrument but the crowd: Petronius writes that '
              + 'it would have to be depopulated first, and the emperor dies before the statue '
              + 'goes up.',
          }),
          Object.freeze({
            id: 'statue_erected', name: 'The Abomination',
            marker: 'statueErected', entry: 'ev5_p_the_statue_and_the_crowd',
            terminal: 'ev5_p_the_spring_of_sixty_six',
            note: 'SPEC §124. The order is carried out, and nothing in this province for the '
              + 'next twenty-six years is separable from that sentence.',
          }),
          Object.freeze({
            id: 'order_never_given', name: 'The Order That Was Never Given',
            marker: 'orderNeverGiven', entry: 'ev5_k_the_order_that_was_never_given',
            terminal: 'ev5_k_the_year_the_other_country_rose',
            note: 'SPEC §124. A kingdom has an ambassador. The statue is talked out of existence '
              + 'at a dinner — the most expensive meal in the chapter and the cheapest war never '
              + 'fought.',
          }),
          Object.freeze({
            id: 'refused_in_advance', name: 'We Said So First',
            marker: 'refusedInAdvance', entry: 'ev5_k_the_order_that_was_never_given',
            terminal: 'ev5_k_the_year_the_other_country_rose',
            note: 'SPEC §124. The kingdom refuses before it is asked, in writing, with its army '
              + 'on the border — a thing a kingdom can do and a province cannot.',
          }),
        ],
      }),
      Object.freeze({
        id: 'the_queens_portion',
        question: 'Antony has given Cleopatra the balsam groves of Jericho. What does the '
          + 'crown admit about its own best land?',
        roads: [
          Object.freeze({
            id: 'paid_in_rent', name: 'The Queen\'s Rent',
            marker: 'grovesLeased', entry: 'ev5_x_the_queens_portion',
            terminal: 'ev5_x_the_grovekeepers_ledger',
            note: 'SPEC §187. The historical road: Herod leased his own groves back at two '
              + 'hundred talents a year and paid to the obol. The rent receipts are read out '
              + 'in the audit of the East after Actium, with approval.',
          }),
          Object.freeze({
            id: 'refused_the_survey', name: 'Not Antony\'s to Give',
            marker: 'grovesRefused', entry: 'ev5_x_the_queens_portion',
            terminal: 'ev5_x_the_grovekeepers_ledger',
            note: 'SPEC §187. The deed returned unread, and the insult entered in the ledger '
              + 'where the queen keeps such things. If the crown outlives her, the defiance '
              + 'is refiled as foresight by men who never liked her.',
          }),
          Object.freeze({
            id: 'ceded_outright', name: 'The Valley Sold',
            marker: 'grovesCeded', entry: 'ev5_x_the_queens_portion',
            terminal: 'ev5_x_the_grovekeepers_ledger',
            note: 'SPEC §187. Jericho ceded whole for a price paid in full. The valley comes '
              + 'home in the settlement of Egypt\'s estate, and the clerk keeps the old sale '
              + 'price in the file.',
          }),
        ],
      }),
      Object.freeze({
        id: 'where_the_king_stood',
        question: 'Antony musters the East against Octavian, and the queen has other plans '
          + 'for this army. Which letter does the king obey?',
        requires: 'herodKing',
        roads: [
          Object.freeze({
            id: 'the_arab_war', name: 'The War of the Water Rights',
            marker: 'foughtTheArabWar', entry: 'ev5_x_the_musters_of_actium',
            terminal: 'ev5_x_the_verdict_of_rhodes',
            note: 'SPEC §187. The historical road, and the luckiest diversion of the reign: '
              + 'sent against Malichus by the queen\'s design, the king misses Actium, backs '
              + 'nobody, and is confirmed and enlarged at Rhodes.',
          }),
          Object.freeze({
            id: 'sailed_with_antony', name: 'The Banner in the Line',
            marker: 'sailedWithAntony', entry: 'ev5_x_the_musters_of_actium',
            terminal: 'ev5_x_the_verdict_of_rhodes',
            note: 'SPEC §187. The first letter obeyed to the hull: the kingdom\'s banner in '
              + 'the line at Actium, on the losing side of it, and the diadem returned at '
              + 'Rhodes with an indemnity attached.',
          }),
          Object.freeze({
            id: 'kept_the_army_home', name: 'The Documented Famine',
            marker: 'keptTheArmyHome', entry: 'ev5_x_the_musters_of_actium',
            terminal: 'ev5_x_the_verdict_of_rhodes',
            note: 'SPEC §187. Neither letter: the levies bring in the harvest and the excuse '
              + 'is paid for, documented, and disbelieved by everybody who accepts it. '
              + 'Confirmed at Rhodes, with a note in the file.',
          }),
        ],
      }),
      Object.freeze({
        id: 'the_old_man_in_babylon',
        question: 'A Hasmonean Jerusalem stands, and the last elder of the house lives on '
          + 'among the Jews of Babylonia. What does the dynasty owe him?',
        requires: 'hasmoneanHolds',
        roads: [
          Object.freeze({
            id: 'brought_home', name: 'Two Hasmoneans in One City',
            marker: 'hyrcanusHome', entry: 'ev5_atg_hyrcanus',
            terminal: 'ev5_atg_the_last_of_the_elders',
            note: 'SPEC §187. The old man comes home in honor and every malcontent learns '
              + 'his address. He dies at home, of age — the first man of the house in three '
              + 'generations to manage it.',
          }),
          Object.freeze({
            id: 'pensioned_east', name: 'Babylon Keeps Its Treasure',
            marker: 'hyrcanusPensioned', entry: 'ev5_atg_hyrcanus',
            terminal: 'ev5_atg_the_last_of_the_elders',
            note: 'SPEC §187. A pension eastward instead of a homecoming. The communities of '
              + 'the river country line the cortege road a decade later and keep their own '
              + 'account of the arithmetic.',
          }),
        ],
      }),
      Object.freeze({
        id: 'the_testament',
        question: 'The reign ends. Does the realm pass whole, or in thirds?',
        roads: [
          Object.freeze({
            id: 'kingdom_whole', name: 'The Undivided Realm',
            marker: 'kingdomWhole', entry: 'ev5_the_testament',
            terminal: 'ev5_what_the_will_produced',
            note: 'SPEC §197. One heir, one army, one set of accounts — and no third of a '
              + 'kingdom for a prefect to inherit ten years later, which is the road by which '
              + 'Judaea historically became a province.',
          }),
          Object.freeze({
            id: 'kingdom_divided', name: 'The Tetrarchies',
            marker: 'kingdomDivided', entry: 'ev5_the_testament',
            terminal: 'ev5_what_the_will_produced',
            historical: 'The sixth will divided it three ways; Augustus ratified the division '
              + 'and withheld the royal title from all three.',
            note: 'SPEC §197. The sons satisfied, the secretaries delighted, and a realm that '
              + 'cannot act as one again — three men Rome can replace one at a time.',
          }),
        ],
      }),
    ],
  }),

  Object.freeze({
    id: '66ce',
    title: 'The Great Revolt',
    // SPEC §122 pushed this out from 96. Both roads used to stop at Domitian's
    // death; both now run to 130, the year Aelia was founded in the history
    // that produced Bar Kokhba.
    lastYear: 130,
    forks: [
      Object.freeze({
        id: 'how_the_revolt_ends',
        question: 'Does the House fall, or does the Second Kingdom begin?',
        roads: [
          Object.freeze({
            id: 'house_falls', name: 'The Ninth of Av',
            marker: 'templeBurned', entry: 'ev_temple_burns',
            terminal: 'ev_a_a_city_with_another_name',
            note: 'Rome storms the city; the sages begin again at Yavneh, and SPEC §122 carries '
              + 'the road on to the surveyors laying out Aelia in 130.',
          }),
          Object.freeze({
            id: 'second_kingdom', name: 'The House That Stood',
            marker: 'secondKingdom', entry: 'ev_house_that_stood',
            terminal: 'ev_b_no_aelia',
            note: 'Twelve cards that were written and, until SPEC §112 gave risings an ending, '
              + 'had never once been reachable in play — and SPEC §122 carries them on to a 130 '
              + 'in which there is no ruin to found a colony on.',
          }),
        ],
      }),
      Object.freeze({
        id: 'the_east_rises_without_a_state',
        question: 'Cyrene is burning and the letters reach Yavneh. Does the land rise?',
        requires: 'templeBurned',
        roads: [
          Object.freeze({
            id: 'joined_the_rising', name: 'The Hour Has Come',
            marker: 'joinedTheRising', entry: 'ev_a_the_east_is_burning',
            terminal: 'ev_a_a_city_with_another_name',
            note: 'SPEC §122. Judaea rises with the diaspora while Trajan is across the Tigris, '
              + 'and the schools that opposed it are broken by it.',
          }),
          Object.freeze({
            id: 'refused_the_rising', name: 'The Hour Has Not Come',
            marker: 'refusedTheRising', entry: 'ev_a_the_east_is_burning',
            terminal: 'ev_a_a_city_with_another_name',
            note: 'SPEC §122. The academy forbids it in writing. The land is spared what Cyrene '
              + 'is not, and the communities that burned know who answered them and how.',
          }),
        ],
      }),
      Object.freeze({
        id: 'the_flank_of_trajans_war',
        question: 'Trajan is at the Gulf and the East has risen behind him. A kingdom sits on the road home.',
        requires: 'secondKingdom',
        roads: [
          Object.freeze({
            id: 'road_held_open', name: 'The Road Held Open',
            marker: 'roadHeldOpen', entry: 'ev_b_the_flank_of_the_war',
            terminal: 'ev_b_no_aelia',
            note: 'SPEC §122. The army comes home through a Jewish kingdom, and the communities '
              + 'that rose know exactly who did not come.',
          }),
          Object.freeze({
            id: 'road_shut', name: 'The Road Is Shut',
            marker: 'roadShut', entry: 'ev_b_the_flank_of_the_war',
            terminal: 'ev_b_no_aelia',
            note: 'SPEC §122. Neutrality with teeth: a neutral on your retreat route is a threat '
              + 'by geometry whatever it intends.',
          }),
          Object.freeze({
            id: 'rose_with_the_east', name: 'With the Whole East',
            marker: 'roseWithTheEast', entry: 'ev_b_the_flank_of_the_war',
            terminal: 'ev_b_no_aelia',
            note: 'SPEC §122. The kingdom rises with the emperor on the wrong side of it, and '
              + 'the army that took Ctesiphon has to come home through a hostile country.',
          }),
        ],
      }),
      Object.freeze({
        id: 'what_kind_of_kingdom',
        question: 'If the House stood, what kind of state is it?',
        requires: 'secondKingdom',
        roads: [
          Object.freeze({
            id: 'altar', name: 'The Kingdom of the Altar',
            marker: 'kingdomOfTheAltar', entry: 'ev_kind_priest_king', terminal: 'ev_kind_priest_king',
            note: 'Priest-king; the altar is the state.',
          }),
          Object.freeze({
            id: 'chamber', name: 'The Commonwealth of the Chamber',
            marker: 'commonwealthOfTheChamber', entry: 'ev_kind_commonwealth',
            terminal: 'ev_kind_commonwealth',
            note: 'Legitimacy stops depending on a life.',
          }),
          Object.freeze({
            id: 'useful', name: 'The Kingdom Worth More Standing',
            marker: 'worthMoreStanding', entry: 'ev_kind_useful_kingdom',
            terminal: 'ev_kind_useful_kingdom',
            note: 'Rome decides the client is cheaper than the province.',
          }),
        ],
      }),
      Object.freeze({
        id: 'a_state_or_a_nation',
        question: 'Four Jews in five live under other kings. Does the crown speak for them?',
        requires: 'secondKingdom',
        roads: [
          Object.freeze({
            id: 'speaker_for_the_nation', name: 'Speaker for the Nation',
            marker: 'speakerForTheNation', entry: 'ev_n_the_greater_nation',
            terminal: 'ev_n_what_the_house_was_for',
            note: 'SPEC §125. Jerusalem claims to answer for Jews who are subjects of other '
              + 'kings. No ancient state has made the claim and no law covers it.',
          }),
          Object.freeze({
            id: 'state_not_nation', name: 'A Country, Not a People',
            marker: 'stateNotNation', entry: 'ev_n_the_greater_nation',
            terminal: 'ev_n_what_the_house_was_for',
            note: 'SPEC §125. Sovereignty stops at the frontier — and Babylonia, asked nothing '
              + 'and owed nothing, begins deciding for itself.',
          }),
        ],
      }),
      Object.freeze({
        id: 'the_second_government',
        question: 'The war is over and the emergency with it. Does the priestly settlement survive peace?',
        requires: 'secondKingdom',
        roads: [
          Object.freeze({
            id: 'temple_state', name: 'The Temple-State',
            marker: 'settlementTempleState', entry: 'ev_s_the_second_government',
            terminal: 'ev_s_the_argument_at_sixty',
            note: 'SPEC §130. The ancient constitution restored — the only one of the four with '
              + 'a working precedent, and it hands the country back to the four houses that '
              + 'Pesachim 57a curses by name.',
          }),
          Object.freeze({
            id: 'the_lottery', name: 'The Lot',
            marker: 'settlementLottery', entry: 'ev_s_the_second_government',
            terminal: 'ev_s_the_argument_at_sixty',
            note: 'SPEC §130. What the Zealots actually did in 67, kept: the High Priesthood by '
              + 'lot, and hereditary priestly power ends in an afternoon.',
          }),
          Object.freeze({
            id: 'the_jubilee', name: 'The Jubilee Enforced',
            marker: 'settlementJubilee', entry: 'ev_s_the_second_government',
            terminal: 'ev_s_the_argument_at_sixty',
            note: 'SPEC §130. Leviticus 25 applied — the Sicarii burned the debt archives in 66 '
              + 'and Simon bar Giora proclaimed liberty. Obeying the Torah and destroying the '
              + 'credit system are the same act.',
          }),
          Object.freeze({
            id: 'no_ruler_but_god', name: 'No Ruler But God',
            marker: 'settlementNoRuler', entry: 'ev_s_the_second_government',
            terminal: 'ev_s_the_argument_at_sixty',
            note: 'SPEC §130. Judas the Galilean\'s doctrine, held sixty years and never once '
              + 'implemented, because implementing it means having no state to implement it '
              + 'with. Menahem came in royal dress and his own side killed him.',
          }),
        ],
      }),
      Object.freeze({
        id: 'the_royal_robes',
        question: 'Menahem enters the Temple courts in royal dress with armed Sicarii behind '
          + 'him. Is he the revolt\'s king, or its first casualty?',
        roads: [
          Object.freeze({
            id: 'the_king_of_the_knives', name: 'A King in Royal Robes',
            marker: 'menahemLives', entry: 'ev_menahem',
            terminal: 'ev_what_the_daggers_became',
            note: 'SPEC §192. The road history cut short on the Ophel: the Sicarii armed and '
              + 'their king alive, playing court on Masada — and the state must eventually '
              + 'decide what a second crown on a rock is to it.',
          }),
          Object.freeze({
            id: 'the_pretender_struck', name: 'Struck Down on the Ophel',
            marker: 'menahemStruck', entry: 'ev_menahem',
            terminal: 'ev_what_the_daggers_became',
            note: 'SPEC §192. The historical road: Menahem dies, Eleazar ben Yair takes the '
              + 'remnant to Masada, and the knife-men keep their own war until the reckoning '
              + 'asks what the daggers became.',
          }),
        ],
      }),
      Object.freeze({
        id: 'the_granaries_of_the_city',
        question: 'The stores of Jerusalem could outlast years of siege. Does anyone govern '
          + 'them before the torches do?',
        roads: [
          Object.freeze({
            id: 'the_sealed_stores', name: 'The Sealed Granaries',
            marker: 'storesSealed', entry: 'ev_the_granaries_of_the_city',
            terminal: 'ev_what_the_stores_were_worth',
            note: 'SPEC §192. One granary authority, sealed doors, a published ledger — the '
              + 'road Josephus implies and nobody took. A city that can eat for three years '
              + 'is a different siege problem, and the ring outside discovers it.',
          }),
          Object.freeze({
            id: 'each_feeds_its_own', name: 'The Granary Courts',
            marker: 'storesBurned', entry: 'ev_the_granaries_of_the_city',
            terminal: 'ev_what_the_stores_were_worth',
            note: 'SPEC §192. The historical drift: every faction guards its quarter\'s '
              + 'stores against the others until the first torch, and the famine of 70 '
              + 'is paid for in advance, by the besieged, before Titus closes the ring.',
          }),
        ],
      }),
      Object.freeze({
        id: 'the_clients_war',
        question: 'Rome is eating its own emperors. Does the last Herodian keep faith with it?',
        roads: [
          Object.freeze({
            id: 'agrippa_rose', name: 'The Client\'s War',
            marker: 'agrippaRose', entry: 'ev_ag_the_clients_war',
            terminal: 'ev_ag_what_the_flavians_found',
            note: 'SPEC §197. The independence war the roster never offered: the bond severed '
              + 'first and the war declared after, on the §61 vassal rule, in the one year of '
              + 'the dynasty\'s life when every cohort that could garrison it is somewhere else.',
          }),
          Object.freeze({
            id: 'agrippa_kept_faith', name: 'The Confirmed Client',
            marker: 'agrippaKeptFaith', entry: 'ev_ag_the_clients_war',
            terminal: 'ev_ag_what_the_flavians_found',
            historical: 'Agrippa II lent Vespasian his troops, went to Rome with Titus, was made '
              + 'praetor, and died there the last of his house.',
            note: 'SPEC §197. The letter remembered in Rome for thirty years, which is precisely '
              + 'what it was written to be.',
          }),
        ],
      }),
      Object.freeze({
        id: 'the_tigris_crown',
        question: 'The King of Kings is fighting his own nobility. Whose is the convert kingdom?',
        roads: [
          Object.freeze({
            id: 'tigris_free', name: 'The Crown Between the Rivers',
            marker: 'tigrisFree', entry: 'ev_dm_the_tigris_crown',
            terminal: 'ev_dm_what_the_road_paid',
            note: 'SPEC §197. Arbela stops remitting and starts declaring — the second '
              + 'independence war of the chapter, and the first time since Tigranes that the '
              + 'house between the rivers is nobody\'s client.',
          }),
          Object.freeze({
            id: 'tigris_kept', name: 'The King of Kings\' Peace',
            marker: 'tigrisKept', entry: 'ev_dm_the_tigris_crown',
            terminal: 'ev_dm_what_the_road_paid',
            historical: 'Adiabene stayed in the Arsacid train, and it was no protection at all '
              + 'when Trajan came through in 116.',
            note: 'SPEC §197. Tribute current, frontier untested, escorts unpriced for war — '
              + 'the arrangement a kingdom astride a great road is built to want.',
          }),
        ],
      }),
    ],
  }),

  Object.freeze({
    id: '115ce',
    title: 'The Kitos War',
    lastYear: 166,
    forks: [
      Object.freeze({
        id: 'what_he_is_called',
        question: 'One historian calls him a king. Does anybody else?',
        roads: [
          Object.freeze({
            id: 'crowned', name: 'The King in the Column',
            marker: 'lukuasCrowned', entry: 'ev115_what_he_is_called',
            terminal: 'ev115_what_the_crown_was_for', historical: true,
            note: 'SPEC §320. What Eusebius says happened. The government changes and the name of the state does not.',
          }),
          Object.freeze({
            id: 'council', name: 'The Archons Sign',
            marker: 'hostCouncilKept', entry: 'ev115_what_he_is_called',
            terminal: 'ev115_the_council_sits',
            note: 'SPEC §320. Jewish Cyrene had been run by archons and an assembly for three centuries; here it goes on being.',
          }),
        ],
      }),
      Object.freeze({
        id: 'the_greek_cities',
        question: 'There are ropes on the columns of the temples of Cyrene. Who gives the order, and which one?',
        roads: [
          Object.freeze({
            id: 'thrown_down', name: 'The Terrace Burned',
            marker: 'templesThrownDown', entry: 'ev115_the_temples_of_cyrene',
            terminal: 'ev115_what_the_fire_left', historical: true,
            note: 'SPEC §320. The one thing about this war that archaeology confirms.',
          }),
          Object.freeze({
            id: 'spared', name: 'The Temples Left Standing',
            marker: 'templesSpared', entry: 'ev115_the_temples_of_cyrene',
            terminal: 'ev115_the_city_that_kept_its_gods',
            note: 'SPEC §320. A war on Rome that declines to be a war on the Greeks.',
          }),
        ],
      }),
      Object.freeze({
        id: 'where_the_host_stops',
        question: 'An army can go on for ever. A country has to be somewhere. Where?',
        roads: [
          Object.freeze({
            id: 'zion', name: 'The Road to Zion',
            marker: 'roadToZion', entry: 'ev115_where_the_host_stops',
            terminal: 'ev115_the_house_on_the_hill', historical: true,
            note: 'SPEC §320. The destination historians infer. Its last card is the arrival. Judaea itself is a formable, and wants the hill country and a peace.',
          }),
          Object.freeze({
            id: 'goshen', name: 'Goshen',
            marker: 'riverKept', entry: 'ev115_where_the_host_stops',
            terminal: 'ev115_the_river_rises_for_us',
            note: 'SPEC §320. The Host stops on the Nile and moves its capital there. Goshen itself is a formable, and wants the eastern Delta, Memphis and a peace.',
          }),
          Object.freeze({
            id: 'kirene', name: 'The Green Mountain',
            marker: 'greenMountainKept', entry: 'ev115_where_the_host_stops',
            terminal: 'ev115_the_green_mountain',
            note: 'SPEC §320. Home, with the wells on the road stopped up behind it.',
          }),
        ],
      }),
      Object.freeze({
        id: 'does_the_land_answer',
        question: 'The war of the dispersion writes to the sages at Yavneh. Does Judaea rise with it?',
        roads: [
          Object.freeze({
            id: 'land_rises', name: 'One War From Libya to the Tigris',
            marker: 'landRoseIn117', entry: 'ev115_letters_to_yavneh',
            terminal: 'ev115_the_two_brothers',
            note: 'SPEC §320. Judaea secedes from Rome as its own state, sixteen years before Bar Kosiba.',
          }),
          Object.freeze({
            id: 'land_quiet', name: 'The Land Kept Out of It',
            marker: 'landKeptQuiet', entry: 'ev115_letters_to_yavneh',
            terminal: 'ev115_the_letter_from_yavneh', historical: true,
            note: 'SPEC §320. What the silence of the sources suggests, and it is only a silence.',
          }),
        ],
      }),
      Object.freeze({
        id: 'hadrians_terms',
        question: 'Hadrian gave back three provinces in a month. What would he have given a fourth?',
        roads: [
          Object.freeze({
            id: 'terms_signed', name: 'Those Presently at Cyrene',
            marker: 'hadrianTermsSigned', entry: 'ev115_hadrians_terms',
            terminal: 'ev115_the_annual_gift_falls_due',
            note: 'SPEC §320. Peace on the ground as it stands, less Alexandria, for a yearly gift.',
          }),
          Object.freeze({
            id: 'terms_refused', name: 'Not an Expense',
            marker: 'hadrianTermsRefused', entry: 'ev115_hadrians_terms',
            terminal: 'ev115_the_war_that_did_not_end',
            note: 'SPEC §320. He was hoping to stop, and now he has to win.',
          }),
        ],
      }),
      Object.freeze({
        id: 'the_permit',
        question: 'The Midrash remembers a permit to rebuild the Temple, and its withdrawal. What is done about it?',
        roads: [
          Object.freeze({
            id: 'house_raised', name: 'Smoke on the Mount',
            marker: 'houseRaised', entry: 'ev115_the_permit',
            terminal: 'ev115_smoke_on_the_mount',
            note: 'SPEC §320. Only offered to a player whose people actually hold the hill.',
          }),
          Object.freeze({
            id: 'stones_kept', name: 'The Lion and the Bird',
            marker: 'houseStonesKept', entry: 'ev115_the_permit',
            terminal: 'ev115_the_lion_and_the_bird', historical: true,
            note: 'SPEC §320. Genesis Rabbah 64:10 as it stands, with Joshua ben Hananiah talking a crowd out of a war.',
          }),
        ],
      }),
      Object.freeze({
        id: 'the_bridge_on_the_tigris',
        question: 'Adiabene: Trajan is putting his boats together on the far bank. Hold this one, or cross?',
        roads: [
          Object.freeze({
            id: 'bank_held', name: 'The Bank Held',
            marker: 'tigrisBankHeld', entry: 'ev115a_the_bridge_on_the_tigris',
            terminal: 'ev115a_the_bank_remembered', historical: true,
            note: 'SPEC §320. What Mebarsapes did. He lost the kingdom for it, for eighteen months.',
          }),
          Object.freeze({
            id: 'bowed', name: 'The City Standing',
            marker: 'adiabeneBowed', entry: 'ev115a_the_bridge_on_the_tigris',
            terminal: 'ev115a_the_bowing_remembered',
            note: 'SPEC §320. What Abgar of Edessa did, up to the point where Edessa was burned.',
          }),
        ],
      }),
      Object.freeze({
        id: 'the_two_letters',
        question: 'In 161 Parthia and Rome go to war again, and both of them write. Whose war is it this time?',
        roads: [
          Object.freeze({
            id: 'gates_shut', name: 'The Gates Shut',
            marker: 'gatesShutIn161', entry: 'ev115z_two_letters_in_one_week',
            terminal: 'ev115z_what_the_shut_gate_saw',
            note: 'SPEC §322. Neutral between two empires, for four years, with both armies on the road outside.',
          }),
          Object.freeze({
            id: 'rode_with_the_king', name: 'Forty-Five Years Late',
            marker: 'rodeIn161', entry: 'ev115z_two_letters_in_one_week',
            terminal: 'ev115z_going_home_from_it',
            note: 'SPEC §322. A real war on the map, and a peace the player has to make alone.',
          }),
        ],
      }),
    ],
  }),
  Object.freeze({
    id: '132ce',
    title: 'The Bar Kokhba Revolt',
    lastYear: 425,
    forks: [
      Object.freeze({
        id: 'how_the_revolt_ends',
        question: 'Does Judaea keep Jerusalem, keep the hills, or keep nothing?',
        roads: [
          Object.freeze({
            id: 'redemption', name: 'The Years of the Redemption',
            marker: 'redemptionEra', entry: 'ev2_era_of_redemption',
            terminal: 'ev2_r_three_hundred_years',
            note: 'The revolt wins. SPEC §118 carries it 212–425; before that its last card '
              + 'was at 163 and the best outcome in the game was also the emptiest.',
          }),
          Object.freeze({
            id: 'galilee', name: 'The Kingdom in the Hills',
            marker: 'galileeKingdom', entry: 'ev2_g_kingdom_in_the_hills',
            terminal: 'ev2_g_what_the_office_was_for',
            note: 'SPEC §114. Beaten out of the city, not out of the hills — the outcome the '
              + 'chapter produced most often and described not at all.',
          }),
          Object.freeze({
            id: 'aftermath', name: 'Syria Palaestina',
            marker: 'patriarchateEnded', entry: 'ev2_syria_palaestina',
            terminal: 'ev2_patriarchate_ends',
            note: 'The historical road, ending with the chair left unfilled in 425.',
          }),
        ],
      }),
      Object.freeze({
        id: 'the_book_or_the_court',
        question: 'The Patriarch wants the oral law written down. A state that has a court to ask does not need one.',
        requires: 'redemptionEra',
        roads: [
          Object.freeze({
            id: 'mishnah_written', name: 'The Written Law',
            marker: 'mishnahWritten', entry: 'ev_e_the_book_not_written',
            terminal: 'ev_e_three_hundred_years',
            note: 'SPEC §125. The Mishnah is compiled by a civilisation that does not need it, '
              + 'which is the only condition under which it can be compiled cheaply.',
          }),
          Object.freeze({
            id: 'law_stays_oral', name: 'In the Mouths of the Living',
            marker: 'lawStaysOral', entry: 'ev_e_the_book_not_written',
            terminal: 'ev_e_three_hundred_years',
            note: 'SPEC §125. Declined on the strongest grounds available — there is a state, so '
              + 'there is no need — and nothing portable survives if the state ever stops.',
          }),
        ],
      }),
      Object.freeze({
        id: 'the_house_itself',
        question: 'The altar stands on the cleared Mount. Is a sanctuary built over it, and at what scale?',
        requires: 'redemptionEra',
        roads: [
          Object.freeze({
            id: 'built_great', name: 'On Herod\'s Footings',
            marker: 'houseBuiltGreat', entry: 'ev_h_the_house_itself',
            terminal: 'ev_e_three_hundred_years',
            note: 'SPEC §126. Building large is agreeing with Herod, which is a judgement the '
              + 'revolt did not think it was going to have to make.',
          }),
          Object.freeze({
            id: 'built_small', name: 'What the Country Can Pay For',
            marker: 'houseBuiltSmall', entry: 'ev_h_the_house_itself',
            terminal: 'ev_e_three_hundred_years',
            note: 'SPEC §126. Zerubbabel\'s answer, and the old men who saw the first one wept '
              + 'at it (Ezra 3:12).',
          }),
          Object.freeze({
            id: 'house_declined', name: 'The Altar Is Enough',
            marker: 'houseDeclined', entry: 'ev_h_the_house_itself',
            terminal: 'ev_e_three_hundred_years',
            note: 'SPEC §126. The Ezra move held deliberately: offerings resume in the open air '
              + 'and no building is raised that a defeat could turn into rubble again.',
          }),
        ],
      }),
      Object.freeze({
        id: 'the_accession',
        question: 'The founder left no rule of succession. What is the house of Kosiba?',
        requires: 'redemptionEra',
        roads: [
          Object.freeze({
            id: 'kosiba_crown', name: 'The Crown of Beit Kosiba',
            marker: 'kosibaCrowned', entry: 'ev_bk_the_accession',
            terminal: 'ev_bk_bar_kokhba_or_bar_koziba',
            note: 'SPEC §128. The diadem in one generation where the Hasmoneans took three, '
              + 'from a worse starting position: this house cannot even claim Joarib.',
          }),
          Object.freeze({
            id: 'kosiba_david', name: 'The Davidic Marriage',
            marker: 'kosibaMarriedDavid', entry: 'ev_bk_the_accession',
            terminal: 'ev_bk_bar_kokhba_or_bar_koziba',
            note: 'SPEC §128. Herod\'s move: marry the pedigree you do not have. Needs the east '
              + 'open, costs a generation, and hands the Exilarchate a permanent claim.',
          }),
          Object.freeze({
            id: 'kosiba_two_houses', name: 'Two Houses',
            marker: 'kosibaTwoHouses', entry: 'ev_bk_the_accession',
            terminal: 'ev_bk_bar_kokhba_or_bar_koziba',
            note: 'SPEC §128. Shimon and Eleazar made hereditary, as the coins implied — the '
              + 'Hasmonean collapse run in reverse, which nobody has tried.',
          }),
          Object.freeze({
            id: 'kosiba_nasi', name: 'The Prince of Ezekiel',
            marker: 'kosibaNasiConstitution', entry: 'ev_bk_the_accession',
            terminal: 'ev_bk_bar_kokhba_or_bar_koziba',
            note: 'SPEC §128. A hereditary office engineered not to be a monarchy (Ezek. 44–46), '
              + 'which walks around the Davidic objection because Ezekiel\'s prince was never '
              + 'David\'s heir — and which forbids the land leases the founder lived on.',
          }),
        ],
      }),
      Object.freeze({
        id: 'the_grass_on_akivas_cheeks',
        question: 'Victory inverted the record. What becomes of a century of the academies\' own recorded doubt?',
        requires: 'beitKosibaSettled',
        roads: [
          Object.freeze({
            id: 'doubt_suppressed', name: 'Collect the Copies',
            marker: 'doubtSuppressed', entry: 'ev_bk_grass_on_akivas_cheeks',
            terminal: 'ev_bk_bar_kokhba_or_bar_koziba',
            note: 'SPEC §128. A clean founding, bought by teaching the one institution this '
              + 'civilisation keeps everything in that its records are negotiable.',
          }),
          Object.freeze({
            id: 'doubt_preserved', name: 'Shelve It With Everything Else',
            marker: 'doubtPreserved', entry: 'ev_bk_grass_on_akivas_cheeks',
            terminal: 'ev_bk_bar_kokhba_or_bar_koziba',
            note: 'SPEC §128. An honest tradition, and a book every rival for three hundred '
              + 'years can quote from.',
          }),
          Object.freeze({
            id: 'doubt_canonized', name: 'The Canonised Doubt',
            marker: 'doubtCanonized', entry: 'ev_bk_grass_on_akivas_cheeks',
            terminal: 'ev_bk_bar_kokhba_or_bar_koziba',
            note: 'SPEC §128. The dissent read out at the founding every year, on the grounds '
              + 'that a redeemer who cannot be criticised is an idol. Costs legitimacy '
              + 'permanently and buys the one thing no other answer does.',
          }),
        ],
      }),
      Object.freeze({
        id: 'the_nasis_letters',
        question: 'The revolt is administered in the Nasi\'s own hand, and the hand holds '
          + 'chains. What kind of obedience does a redemption run on?',
        roads: [
          Object.freeze({
            id: 'punishment_exacted', name: 'Iron Discipline',
            marker: 'lettersIronFist', entry: 'ev2_letters',
            terminal: 'ev2_what_the_letters_bought',
            note: 'SPEC §192. The historical road, in the Nasi\'s own surviving words: wheat '
              + 'under requisition, the men of Tekoa seized, chains promised — and two '
              + 'winters later the weary districts send a delegation with the bill.',
          }),
          Object.freeze({
            id: 'the_villages_fed', name: 'Mercy Is Also Policy',
            marker: 'lettersMercy', entry: 'ev2_letters',
            terminal: 'ev2_what_the_letters_bought',
            note: 'SPEC §192. The letters never written: the villages fed first and the '
              + 'chains left in the armory — until the quartermasters arrive with the other '
              + 'ledger, because mercy has a price in wheat and the wheat runs ahead of the war.',
          }),
        ],
      }),
      Object.freeze({
        id: 'the_letters_east',
        question: '115 was the dispersion\'s war without the land; 132 is the land\'s war '
          + 'without the dispersion. Do the letters go east this time?',
        roads: [
          Object.freeze({
            id: 'the_dispersion_called', name: 'Come, and Be Counted',
            marker: 'dispersionCalled', entry: 'ev2_the_letters_east',
            terminal: 'ev2_what_the_east_answered',
            note: 'SPEC §192. The letters sewn into saddle linings and the volunteers at the '
              + 'smugglers\' fords: the answer to 117 the land never sent, and a second '
              + 'question behind it — what the easterners are, in this army and after it.',
          }),
          Object.freeze({
            id: 'the_land_alone', name: 'The Land\'s War Is the Land\'s',
            marker: 'theLandAlone', entry: 'ev2_the_letters_east',
            terminal: 'ev2_the_letters_east',
            note: 'SPEC §192. The historical silence, kept on purpose, one card long by '
              + 'design: refusing is the end of the question, the east is spared the '
              + 'reprisals a failed call would buy, and the ledger of 117 stays open.',
          }),
        ],
      }),
      Object.freeze({
        id: 'the_apostates_offer',
        question: 'A Roman emperor offers to rebuild the Temple to win an argument. Is it taken?',
        roads: [
          Object.freeze({
            id: 'julian_temple', name: 'The Works on the Platform',
            marker: 'julianTemple', entry: 'ev_j_the_apostates_offer',
            terminal: 'ev_j_what_julian_left',
            historical: 'The Jews of the empire answered yes and the works began under Alypius; '
              + 'the fires in the vaults and Julian\'s death at Samarra ended it in months.',
            note: 'SPEC §197. Imperial funds, an imperial architect, and every church in the '
              + 'East an enemy of the project — a House raised to settle somebody else\'s '
              + 'quarrel, and standing either way.',
          }),
          Object.freeze({
            id: 'julian_refused', name: 'The House Not Built by Caesar',
            marker: 'julianRefused', entry: 'ev_j_the_apostates_offer',
            terminal: 'ev_j_what_julian_left',
            note: 'SPEC §197. A three-line refusal copied for eight hundred years: this House '
              + 'will be rebuilt when it is rebuilt, and not as an exhibit in an argument '
              + 'between two sorts of Greek.',
          }),
        ],
      }),
    ],
  }),

  Object.freeze({
    id: '351ce',
    title: 'The Rising Against Gallus',
    // SPEC §235. The chapter runs to 429 — the year the crown gold of the
    // whole Jewish world was redirected to the imperial treasury, because
    // there was no longer anybody to send it to. Every fork here is about
    // that end arriving, or not.
    lastYear: 429,
    forks: [
      Object.freeze({
        id: 'what_he_is_called',
        question: 'A town has raised a man up. Is he a king, or the captain of a muster?',
        roads: [
          Object.freeze({
            id: 'crowned', name: 'A King in Israel',
            marker: 'patriciusCrowned', entry: 'ev351_what_he_is_called',
            terminal: 'ev351_what_the_crown_was_worth',
            historical: 'Socrates (HE II.33) says the Jews of Diocaesarea proclaimed a king '
              + 'named Patricius; the Latin chroniclers say only that they made him leader.',
            note: 'SPEC §235. The diadem, which every chancery in the world understands and '
              + 'which changes the category the Empire files this under from disturbance to '
              + 'usurpation. It ends thirty years on with the only thing a crown reliably '
              + 'buys — a succession everybody in the country can name.',
          }),
          Object.freeze({
            id: 'captain', name: 'Captain of the Muster',
            marker: 'patriciusCaptain', entry: 'ev351_what_he_is_called',
            terminal: 'ev351_the_captains_country',
            note: 'SPEC §235. No diadem, no claim and nothing in writing: the Empire goes on '
              + 'filing this as a police matter for another year, which is a year. It ends in '
              + 'the constitution that grows out of not having a king — a council the Empire '
              + 'cannot invite to Antioch and relieve of its escort.',
          }),
        ],
      }),
      Object.freeze({
        id: 'the_house_of_the_nasi',
        question: 'The Patriarch lives three miles down the shore, in the Empire\'s city. '
          + 'Is he asked?',
        roads: [
          Object.freeze({
            id: 'blessed', name: 'The House Comes Over',
            marker: 'nasiBlessed', entry: 'ev351_the_house_of_the_nasi',
            terminal: 'ev351_the_house_that_chose',
            note: 'SPEC §235. The letters, the courts, the ordinations and the crown gold of '
              + 'every congregation on earth, brought inside a rising that has three towns. '
              + 'It costs the office everything the Empire gave it, and ends with a '
              + 'patriarchate that answers to Jews and reaches half the world it used to.',
          }),
          Object.freeze({
            id: 'stood_aside', name: 'The House Stands Aside',
            marker: 'nasiStoodAside', entry: 'ev351_the_house_of_the_nasi',
            terminal: 'ev351_the_house_that_waited',
            historical: 'The patriarchate survived 351, 352 and every emperor down to '
              + 'Theodosius II. Institutions that endorse failed risings do not do that.',
            note: 'SPEC §235. The historical road, arrived at by silence: the rising gets no '
              + 'letters and no money, and the one Jewish institution emperors write to is '
              + 'still standing sixty years later — on a floor that belongs to somebody else.',
          }),
        ],
      }),
      Object.freeze({
        id: 'the_calendar',
        question: 'Is the moon proclaimed from the Land, or is the reckoning published to '
          + 'everybody?',
        roads: [
          Object.freeze({
            id: 'reckoning', name: 'The Reckoning Published',
            marker: 'reckoningPublished', entry: 'ev351_the_fixed_calendar',
            terminal: 'ev351_the_diaspora_keeps_its_own_time',
            historical: 'Hillel II is credited with fixing the calendar by computation in '
              + '358/9; the shift from proclamation to reckoning happens in this century '
              + 'whoever made it.',
            note: 'SPEC §235. The insurance policy that worked: the festivals of a scattered '
              + 'people become independent of any court, any road and any state. It ends where '
              + 'insurance always ends, with the thing it insured against no longer mattering '
              + '— including this country.',
          }),
          Object.freeze({
            id: 'moon', name: 'The Moon From the Land',
            marker: 'moonKept', entry: 'ev351_the_fixed_calendar',
            terminal: 'ev351_the_courts_of_the_land',
            note: 'SPEC §235. The witnesses, the confirmation and the messengers kept in the '
              + 'hands of a court sitting in this country, which is the single most powerful '
              + 'thing the Land does for everybody outside it — and a thread that runs through '
              + 'this state\'s survival. It ends fifty years on with the centre still holding, '
              + 'because there was still a state to hold it.',
          }),
        ],
      }),
      Object.freeze({
        id: 'the_emperors_offer',
        question: 'A pagan emperor offers to rebuild the House, to spite the Christians. '
          + 'Is the stone laid?',
        roads: [
          Object.freeze({
            id: 'stone_laid', name: 'The Stone Is Laid',
            marker: 'julianStoneLaid', entry: 'ev351_the_stone_is_laid',
            terminal: 'ev351_the_fire_in_the_foundations',
            historical: 'Julian ordered the work in 363 and Alypius began it; Ammianus '
              + 'XXIII.1.3 reports the fires in the foundations that stopped it.',
            note: 'SPEC §235. Imperial money, an imperial architect, and an emperor with '
              + 'twenty months to live. The 132 chapter asks this same question of the same '
              + 'mountain and the two chapters do not know about each other (§119); this one '
              + 'asks it of a state that would have to keep what it built.',
          }),
          Object.freeze({
            id: 'offer_declined', name: 'Not On This Authority',
            marker: 'julianOfferDeclined', entry: 'ev351_the_stone_is_laid',
            terminal: 'ev351_what_declining_bought',
            note: 'SPEC §235. The refusal, on the ground that the House was never the '
              + 'Emperor\'s to grant. It ages better than any other decision of the sixties '
              + 'and it is still a bare mountain, and both of those go on being true together.',
          }),
        ],
      }),
      Object.freeze({
        id: 'the_bishops_terms',
        question: 'A Jewish state now governs Christian cities. On what terms?',
        roads: [
          Object.freeze({
            id: 'settled', name: 'Terms In Writing',
            marker: 'bishopsSettled', entry: 'ev351_the_bishops_terms',
            terminal: 'ev351_the_two_congregations',
            note: 'SPEC §235. The endowments left alone, the pilgrim roads open, the clergy '
              + 'exempt — and in exchange the churches stop being an imperial party inside '
              + 'the borders. The nearest real analogue is the Church of the East under the '
              + 'Sasanians, which is the same bargain seen from the other side.',
          }),
          Object.freeze({
            id: 'unsettled', name: 'Assessed Like Anybody Else',
            marker: 'bishopsRefused', entry: 'ev351_the_bishops_terms',
            terminal: 'ev351_the_law_of_the_other_side',
            note: 'SPEC §235. The exemptions end and the treasury fills, and the bishops write '
              + 'to Antioch by the next post. It ends in the Theodosian Code: the fourth '
              + 'century\'s answer to a Jewish question was always a rescript, and the '
              + 'examples in it come from here.',
          }),
        ],
      }),
      Object.freeze({
        id: 'the_last_nasi',
        question: 'The Empire is taking the patriarchate apart by rescript. Is the office '
          + 'filled anyway, or does the state inherit its work?',
        roads: [
          Object.freeze({
            id: 'office_kept', name: 'The Office Filled',
            marker: 'officeKept', entry: 'ev351_the_last_nasi',
            terminal: 'ev351_the_office_after_the_office',
            note: 'SPEC §235. A Nasi seated in the Land by a Jewish government rather than '
              + 'lapsing through imperial inattention. The office reaches less of the world '
              + 'and holds it on its own authority, which is the whole chapter in one '
              + 'appointment.',
          }),
          Object.freeze({
            id: 'office_lapsed', name: 'The Courts Inherit',
            marker: 'officeLapsed', entry: 'ev351_the_last_nasi',
            terminal: 'ev351_the_courts_inherit',
            historical: 'The patriarchate lapsed by 425 and its tax was taken over by the '
              + 'imperial treasury in 429. Nothing inherited its functions in the Land.',
            note: 'SPEC §235. The office allowed to end, with everything it did moved into a '
              + 'chancery and a court first. Less venerable than what it replaced and '
              + 'considerably harder to abolish by rescript.',
          }),
        ],
      }),
    ],
  }),

  Object.freeze({
    id: '529ce',
    title: 'The Keepers',
    // SPEC §136 shipped the opening chain — 529–531, the statute to the
    // phylarch — with two forks live and every road of both declared open,
    // because their terminals belonged to a tail nobody had written. SPEC §151
    // is that tail: the 531–614 cards the gap list was waiting for, and the
    // two forks §136 charted and left empty. The chapter now has no declared
    // gaps, which is the first time it has been able to say so.
    lastYear: 614,
    forks: [
      Object.freeze({
        id: 'what_kind_of_rising',
        question: 'A people that has never had a king is offered one. Does it take him?',
        roads: [
          Object.freeze({
            id: 'crowned_and_the_charioteer', name: 'A King in Israel',
            marker: 'niciasKilled', entry: 'ev529_the_games_at_neapolis',
            terminal: 'ev529_the_last_rising',
            note: 'SPEC §136. The diadem, the races, and the charioteer executed for winning. '
              + 'The historical road, and the point of no return: a court that kills a sportsman '
              + 'in front of four thousand witnesses has told the empire what it claims to be. '
              + 'It runs to the fourth rising in ninety years, which is the last one the '
              + 'sources on either side bother to record.',
          }),
          Object.freeze({
            id: 'crowned_and_the_palm', name: 'Let Him Take the Palm',
            marker: 'niciasSpared', entry: 'ev529_the_games_at_neapolis',
            terminal: 'ev529_sergius_of_caesarea',
            note: 'SPEC §136. The crown without the sentence. A rising that can still be '
              + 'negotiated with — and a king the men who crowned him have watched flinch. '
              + 'It ends where being negotiable finally pays: the 551 easing, obtained by a '
              + 'Christian bishop on the grounds that the persecution had become inefficient.',
          }),
          Object.freeze({
            id: 'no_king', name: 'The Torah Has No King in It',
            marker: 'crownRefused', entry: 'ev529_the_games_at_neapolis',
            terminal: 'ev529_the_office_they_never_filled',
            note: 'SPEC §136. The priesthood\'s answer and the older one. It costs the rising '
              + 'the thing a crown buys and gains it the thing a crown costs: there is nobody '
              + 'for the empire to send to Constantinople in a box. Its terminal is its own '
              + 'and not a shared one, because forty-four years later the sons of the men who '
              + 'wanted a crown have an argument nobody could have made in 529.',
          }),
        ],
      }),
      Object.freeze({
        id: 'the_mountain',
        question: 'There is a church on the summit and a commandment to build the altar there.',
        roads: [
          Object.freeze({
            id: 'altar_rebuilt', name: 'The Altar on the Mountain',
            marker: 'gerizimCleared', entry: 'ev529_gerizim',
            terminal: 'ev529_the_wall_on_the_summit',
            note: 'SPEC §136. The theology, taken. It is also a garrison on a bare rock with '
              + 'one road up it, which is why the captains asked the crown to say out loud what '
              + 'it was buying. The 132 chapter has this identical decision on a different '
              + 'mountain, and the two claims annihilate each other. It ends where the mountain '
              + 'is answered for the last time — Procopius\' wall, built by whoever holds the '
              + 'rock in 536.',
          }),
          Object.freeze({
            id: 'villages_first', name: 'The Villages First',
            marker: 'gerizimLeft', entry: 'ev529_gerizim',
            terminal: 'ev529_what_the_villages_kept',
            note: 'SPEC §136. The summit left to its garrison and the men kept where the '
              + 'fighting is. A rising that will not take the mountain has to explain, every '
              + 'year, what it is for — and it is answered in 614 by whether there is still a '
              + 'community in those villages when the Persians come up the coast road.',
          }),
        ],
      }),
      Object.freeze({
        id: 'ctesiphon',
        question: 'The rising is broken and the refugees have reached the Persian court. '
          + 'What do they offer?',
        roads: [
          Object.freeze({
            id: 'the_promise', name: 'Fifty Thousand Men',
            marker: 'ctesiphonPromised', entry: 'ev529_the_letter_to_ctesiphon',
            terminal: 'ev529_the_year_the_peace_broke',
            note: 'SPEC §151. The offer Malalas records, made in the community\'s own names. '
              + 'It buys a friendly file in one chancery and a hostile one in the other, and '
              + 'the invasion it asks for arrives in 540, three hundred miles north, for '
              + 'entirely Persian reasons.',
          }),
          Object.freeze({
            id: 'the_men_not_the_letter', name: 'Send the Men, Not the Letter',
            marker: 'sentTheYoungMen', entry: 'ev529_the_letter_to_ctesiphon',
            terminal: 'ev529_the_year_the_peace_broke',
            note: 'SPEC §151. Service in the east without a signature anywhere. The remittances '
              + 'come home for thirty years and the muster rolls do not.',
          }),
          Object.freeze({
            id: 'no_pretext', name: 'A People That Is a Pretext',
            marker: 'ctesiphonRefused', entry: 'ev529_the_letter_to_ctesiphon',
            terminal: 'ev529_the_year_the_peace_broke',
            note: 'SPEC §151. The delegation disowned in writing, in a letter meant to be read '
              + 'by the dux. It buys nothing and removes the one charge the statute did not '
              + 'already contain.',
          }),
        ],
      }),
      Object.freeze({
        id: 'the_two_houses',
        question: 'Caesarea is in the street in 556 and so are the Jews of the same city. '
          + 'Is this one rising or two?',
        roads: [
          Object.freeze({
            id: 'rose_together', name: 'Both Houses, or Neither',
            marker: 'roseWithTheJews', entry: 'ev529_the_praetorium_at_caesarea',
            terminal: 'ev529_the_last_rising',
            note: 'SPEC §151. The one thing in four hundred years the two Israelite communities '
              + 'did together, and the chapter\'s hardest fork: the schism is not settled, it is '
              + 'simply not mentioned for a week. The Eleazarite line has no liturgy for it.',
          }),
          Object.freeze({
            id: 'rose_alone', name: 'The Quarter Rises Alone',
            marker: 'roseAlone', entry: 'ev529_the_praetorium_at_caesarea',
            terminal: 'ev529_the_last_rising',
            note: 'SPEC §151. The rising is ours and so is the punishment. The distinction '
              + 'between the two quarters is entirely lost on the troops sent to restore order.',
          }),
          Object.freeze({
            id: 'quarter_shut', name: 'A Riot With a Governor\'s Body in It',
            marker: 'quarterKeptShut', entry: 'ev529_the_praetorium_at_caesarea',
            terminal: 'ev529_what_the_villages_kept',
            note: 'SPEC §151. The quarter held indoors and the dux told so in writing. It is '
              + 'the road that buys the most years and costs the most to say out loud, and it '
              + 'is answered by the count in 614 rather than by anything in 556.',
          }),
        ],
      }),
      Object.freeze({
        id: 'the_taheb',
        question: 'The restorer of Deuteronomy 18:18 has a claimant in the villages. '
          + 'Is the age the age?',
        roads: [
          Object.freeze({
            id: 'taheb_proclaimed', name: 'The Fanuta Is Over',
            marker: 'tahebProclaimed', entry: 'ev529_the_taheb',
            terminal: 'ev529_what_the_villages_kept',
            note: 'SPEC §151. A state that answers to a prophecy rather than to a council, '
              + 'which is a more dangerous thing than a king and is understood as such by '
              + 'everybody including the High Priest, who is present and does not put his hand '
              + 'on him.',
          }),
          Object.freeze({
            id: 'taheb_awaited', name: 'The Office Kept Open',
            marker: 'tahebAwaited', entry: 'ev529_the_taheb',
            terminal: 'ev529_what_the_villages_kept',
            note: 'SPEC §151. The priesthood\'s oldest function, which is to decline to certify. '
              + 'An expectation nobody has spent is an expectation still available in 614.',
          }),
          Object.freeze({
            id: 'taheb_is_the_people', name: 'The Keeping Is the Restoration',
            marker: 'tahebIsThePeople', entry: 'ev529_the_taheb',
            terminal: 'ev529_what_the_villages_kept',
            note: 'SPEC §151. The Council of Seven\'s answer: a people still here in the morning '
              + 'has done the thing the prophecy describes. It is not popular and it is not '
              + 'overturned, and it is the same claim the chapter\'s victory condition makes.',
          }),
        ],
      }),
    ],
  }),

  Object.freeze({
    id: '614ce',
    title: 'The Persian Conquest',
    lastYear: 692,
    forks: [
      Object.freeze({
        id: 'whose_century',
        question: 'Does the charter hold, or does the Rashidun century arrive?',
        roads: [
          Object.freeze({
            id: 'charter', name: 'The Davidic Charter',
            marker: 'charterDavidic', entry: 'ev_p_v_charter', terminal: 'ev_p_v_outlived',
            note: 'Jerusalem is governed by Jews under Persian licence and the licence holds.',
          }),
          Object.freeze({
            id: 'third_power', name: 'A Kingdom Apart',
            marker: 'kingdomApart', entry: 'ev_p_v_third_power', terminal: 'ev_p_v_outlived',
            note: 'Neither empire\'s client: the state that outlived both the courts that made it.',
          }),
          Object.freeze({
            id: 'rashidun', name: 'The Conquest Century',
            marker: 'arabiaConsolidated', entry: 'ev_p_rashidun', terminal: 'ev_p_dome_rock',
            note: 'The historical road, ending on the Mount in 691.',
          }),
        ],
      }),
      Object.freeze({
        id: 'what_stands_on_the_mount',
        question: 'The platform is cleared and the genealogies exist. Is the altar rebuilt?',
        roads: [
          Object.freeze({
            id: 'altar_restored', name: 'The Altar Restored',
            marker: 'altarRestored', entry: 'ev_t_the_altar_rebuilt',
            terminal: 'ev_t_what_was_built_instead',
            note: 'SPEC §125. Sacrifice resumes for the first time since Titus — and both '
              + 'neighbours acquire a standing theological reason to want the city.',
          }),
          Object.freeze({
            id: 'mount_kept_empty', name: 'Swept, and Left as It Is',
            marker: 'mountKeptEmpty', entry: 'ev_t_the_altar_rebuilt',
            terminal: 'ev_t_what_was_built_instead',
            note: 'SPEC §125. A cleared platform offends nobody: the state stays an '
              + 'administrative fact rather than a claim, and the generation that took the '
              + 'city dies without seeing it.',
          }),
        ],
      }),
      Object.freeze({
        id: 'the_window_of_628',
        question: 'Both empires have destroyed each other and neither can field an army in Syria. Does the kingdom move?',
        roads: [
          Object.freeze({
            id: 'took_the_ground', name: 'The Empty Ground',
            marker: 'tookTheEmptyGround', entry: 'ev_w_both_empires_died',
            terminal: 'ev_t_what_was_built_instead',
            note: 'SPEC §126. The same vacuum the Rashidun walked into, entered first. It is the '
              + 'only decade in the chapter when this state can expand at all.',
          }),
          Object.freeze({
            id: 'depth_not_reach', name: 'Depth, Not Reach',
            marker: 'depthNotReach', entry: 'ev_w_both_empires_died',
            terminal: 'ev_t_what_was_built_instead',
            note: 'SPEC §126. The window is spent on walls and stores instead of ground, on the '
              + 'reasoning that whoever fills the vacuum will arrive either way.',
          }),
        ],
      }),
      Object.freeze({
        id: 'the_line_of_jehoiachin',
        question: 'A throne in Jerusalem and a man with the pedigree for it, in one polity, for the first time since 586 BCE.',
        requires: 'oneCrownBothCentres',
        roads: [
          Object.freeze({
            id: 'david_crowned', name: 'The Crown of David',
            marker: 'davidCrowned', entry: 'ev_d_the_crown_of_david',
            terminal: 'ev_d_the_morning_after',
            note: 'SPEC §126. A son of David is crowned with the offerings going up, and the '
              + 'kingdom spends every morning afterwards explaining what that did and did not '
              + 'mean.',
          }),
          Object.freeze({
            id: 'david_declined', name: 'The Pedigree Honoured, the Crown Kept',
            marker: 'davidDeclined', entry: 'ev_d_the_crown_of_david',
            terminal: 'ev_d_the_morning_after',
            note: 'SPEC §126. The line is acknowledged and seated and not enthroned — the '
              + 'Hasmonean answer, given by a house that knows what it cost them.',
          }),
        ],
      }),
      Object.freeze({
        id: 'the_exilarchate',
        question: 'Persia is coming apart and the other half of the people has a government. '
          + 'One Jewish authority over both centres, for the first time since the First House?',
        roads: [
          Object.freeze({
            id: 'one_crown', name: 'Both Centres Under Jerusalem',
            marker: 'oneCrownBothCentres', entry: 'ev_w_the_other_half',
            terminal: 'ev_w_what_the_centres_became',
            note: 'SPEC §187. The Exilarch comes under the king, and the academies of the '
              + 'east are subject to a court they have never answered to. A generation on, '
              + 'the calendar question tests what the union is made of.',
          }),
          Object.freeze({
            id: 'two_houses', name: 'Two Houses, One People',
            marker: 'twoHousesOnePeople', entry: 'ev_w_the_other_half',
            terminal: 'ev_w_what_the_centres_became',
            note: 'SPEC §187. A federation rather than a conquest: the document is signed by '
              + 'both houses and is careful never to say which is senior — which is exactly '
              + 'the clause the festival dates eventually land on.',
          }),
        ],
      }),
      Object.freeze({
        id: 'the_caliphs_categories',
        question: 'The new power offers submission or treaty, and its envoy is relaxed about '
          + 'which. What does the kingdom sign?',
        roads: [
          Object.freeze({
            id: 'the_treaty', name: 'The Nubian Precedent',
            marker: 'theTreatyState', entry: 'ev_w_the_treaty_state',
            terminal: 'ev_w_the_rate_is_renegotiated',
            note: 'SPEC §187. Sovereignty bought annually, on the pattern the baqt held for '
              + 'six centuries — and re-argued at the distracted rate the first time the '
              + 'caliphate falls into its own war of succession.',
          }),
          Object.freeze({
            id: 'no_category', name: 'In No Category',
            marker: 'refusedTheCategory', entry: 'ev_w_the_treaty_state',
            terminal: 'ev_w_the_rate_is_renegotiated',
            note: 'SPEC §187. Neither submission nor treaty: a frontier with the fastest-'
              + 'expanding power in the world and no document governing it — until the '
              + 'fitna makes a late treaty signable from strength, or the question reopens '
              + 'at the restored caliphate\'s own rate.',
          }),
        ],
      }),
      Object.freeze({
        id: 'the_other_israel',
        question: 'The crown governs Gerizim, and Justinian\'s statutes against the Keepers '
          + 'are now, by conquest, the crown\'s own statutes. Are they repealed?',
        roads: [
          Object.freeze({
            id: 'the_two_torahs', name: 'The Mountain Returned',
            marker: 'twoTorahsPeace', entry: 'ev_t_the_other_israel',
            terminal: 'ev_t_what_gerizim_answered',
            note: 'SPEC §187. The statutes struck, the garrison off the summit, and the '
              + 'schism returned to an argument between kin about a verse. When the south '
              + 'sends riders to the mountain, the hill country answers as one country.',
          }),
          Object.freeze({
            id: 'the_statutes_inherited', name: 'Only the Seal Changes',
            marker: 'oldQuarrelKept', entry: 'ev_t_the_other_israel',
            terminal: 'ev_t_what_gerizim_answered',
            note: 'SPEC §187. The empire\'s apparatus kept under a new seal. The Keepers add '
              + 'a name to the list their chronicles keep — and negotiate their own terms '
              + 'with the conquest, separately, as they have with every power since Assyria.',
          }),
        ],
      }),
    ],
  }),

  Object.freeze({
    id: '1948ce',
    title: 'The War of Independence',
    lastYear: 2000,
    forks: [
      Object.freeze({
        id: 'the_absorption',
        question: 'The population doubles in under four years. What is it paid for with?',
        roads: [
          Object.freeze({
            id: 'development_towns', name: 'The Development Towns',
            marker: 'developmentTowns', entry: 'ev_ab_the_gates',
            terminal: 'ev_ab_what_the_decade_made',
            note: 'SPEC §171. The gates open, the camps are rebuilt in place as towns on borrowed '
              + 'money, and the decade ends with the founding establishment making room.',
          }),
          Object.freeze({
            id: 'the_camps_held', name: 'The Camps Hold',
            marker: 'campsHeld', entry: 'ev_ab_the_gates',
            terminal: 'ev_ab_what_the_decade_made',
            note: 'Rationing tightened and the building deferred. The treasury survives and the '
              + 'camps become a political constituency that remembers — the fault line the state '
              + 'is still arguing about.',
          }),
        ],
      }),
      Object.freeze({
        id: 'is_there_a_lebanon',
        question: 'Does a Lebanese state survive to have its settlement collapse?',
        roads: [
          Object.freeze({
            id: 'lebanon_lives', name: 'The Bus at Ain al-Rummaneh',
            marker: 'lebanonCivilWar', entry: 'ev_i_cairo_agreement', terminal: 'ev_i_the_mire',
            note: 'The historical northern arc, nine major cards from 1969 to the Mire.',
          }),
          Object.freeze({
            id: 'no_lebanon', name: 'The Levant Without a Lebanon',
            marker: 'noLebanonArc', entry: 'ev_l_nowhere_to_regroup',
            terminal: 'ev_l_what_the_north_cost',
            note: 'SPEC §113. An occupier inherits the confessional arithmetic and the Guard '
              + 'comes to the Beqaa anyway.',
          }),
        ],
      }),
      Object.freeze({
        id: 'the_union',
        question: 'Does the union with Egypt come apart?',
        roads: [
          Object.freeze({
            id: 'secession', name: 'The Syrian Arab Republic',
            marker: null, tagMarker: 'SAR', entry: 'ev_i_secession', terminal: null,
            note: 'September 1961: Syria walks out under a new tag. This road is proved by a '
              + 'STATE rather than a flag — nothing is written down, the Syrian Arab Republic '
              + 'simply exists afterwards. It has no terminal because it IS the chapter\'s '
              + 'main line from 1961 on: everything after it is written for a separate Syria.',
          }),
          Object.freeze({
            id: 'union_holds', name: 'One Cabinet, Two Countries',
            marker: 'unionHeldByForce', entry: 'ev_i_secession',
            terminal: 'ev_i_what_the_union_was',
            note: 'SPEC §120. The paratroops land at Latakia and this time they do not '
              + 'surrender. The road existed as an option and went nowhere; it now runs to '
              + 'a 2000 that asks what the union was.',
          }),
        ],
      }),
      Object.freeze({
        id: 'the_basement',
        question: 'What rises at the end of the road to Dimona — and what kind of fact is it?',
        roads: [
          Object.freeze({
            id: 'nuclear_opacity', name: 'The Textile Factory',
            marker: 'dimonaOpaque', entry: 'ev_i_dimona_offer',
            terminal: 'ev_i_dimona_ready',
            note: 'SPEC §182. The historical road: "we will not be the first to introduce '
              + 'them," a sentence engineered to stay true whatever is true. A permanent '
              + 'deterrent, named after its own cover story.',
          }),
          Object.freeze({
            id: 'the_open_test', name: 'A Flash Over the Negev',
            marker: 'dimonaDeclared', entry: 'ev_i_dimona_offer',
            terminal: 'ev_i_dimona_ready',
            note: 'SPEC §182. Declared, tested, undeniable — the stronger deterrent at the '
              + 'full diplomatic price: every arsenal recoils and the pipeline probably '
              + 'dies of it.',
          }),
          Object.freeze({
            id: 'the_sealed_basement', name: 'The Last Door',
            marker: 'dimonaShelved', entry: 'ev_i_dimona_offer',
            terminal: 'ev_i_dimona_ready',
            note: 'SPEC §182. Nine years of budgets sealed behind a door; the physicists '
              + 'disperse to the universities and the state keeps a cheaper secret.',
          }),
        ],
      }),
      Object.freeze({
        id: 'the_oldest_question',
        question: 'The state administers a large population that holds no citizenship in it. What is the arrangement?',
        roads: [
          Object.freeze({
            id: 'one_citizenship', name: 'One State, One Citizenship',
            marker: 'oneCitizenship', entry: 'ev_z_the_question_that_came_back',
            terminal: 'ev_z_what_the_century_asked',
            note: 'SPEC §125. Annexation with the franchise attached. The occupation costs stop '
              + 'and the electorate is not the one the founders drew up.',
          }),
          Object.freeze({
            id: 'the_settled_line', name: 'Two States, One Border',
            marker: 'theSettledLine', entry: 'ev_z_the_question_that_came_back',
            terminal: 'ev_z_what_the_century_asked',
            note: 'SPEC §125. The hill country and Gaza change hands and the letters of '
              + 'recognition are exchanged; the withdrawal is irreversible whether or not the '
              + 'recognition holds.',
          }),
          Object.freeze({
            id: 'settled_later', name: 'To Be Settled Later',
            marker: 'settledLater', entry: 'ev_z_the_question_that_came_back',
            terminal: 'ev_z_what_the_century_asked',
            note: 'SPEC §125. The arrangements continue and are not called permanent. Every '
              + 'other answer stays open and every one of them gets more expensive.',
          }),
        ],
      }),
      Object.freeze({
        id: 'the_altalena',
        question: 'A ship of the Irgun stands off Tel Aviv and will not hand its rifles to '
          + 'the state\'s one army. Is there one army?',
        roads: [
          Object.freeze({
            id: 'the_cannon', name: 'One State, One Army',
            marker: 'altalenaShelled', entry: 'ev_i_altalena',
            terminal: 'ev_i_what_one_army_meant',
            note: 'SPEC §192. The historical road: the cannon Ben-Gurion called holy, the '
              + 'ship burning off the beach, and the monopoly on force settled in an '
              + 'afternoon — leaving five years later the question of what to do with the '
              + 'men it was proved on.',
          }),
          Object.freeze({
            id: 'the_cargo_ashore', name: 'The Negotiated Flag',
            marker: 'altalenaAshore', entry: 'ev_i_altalena',
            terminal: 'ev_i_what_one_army_meant',
            note: 'SPEC §192. The rifles come ashore and the question of who commands is '
              + 'left open on purpose — and every crisis of the decade re-asks it, because '
              + 'once, when it mattered, there were two answers.',
          }),
        ],
      }),
      Object.freeze({
        id: 'the_shilumim',
        question: 'Germany will pay three billion marks against a crime that has no price, '
          + 'and the square outside the Knesset is full. Does the state sign?',
        roads: [
          Object.freeze({
            id: 'the_agreement', name: 'Signed at Luxembourg',
            marker: 'shilumimSigned', entry: 'ev_i_the_shilumim',
            terminal: 'ev_i_what_the_shilumim_built',
            note: 'SPEC §192. The historical road: 61 to 50 with the windows breaking, the '
              + 'agreement signed by men who do not shake hands, and the ports, the grid '
              + 'and the fleet of the second decade rising on the transfer goods.',
          }),
          Object.freeze({
            id: 'the_refusal', name: 'There Are Things a State Does Not Invoice',
            marker: 'shilumimRefused', entry: 'ev_i_the_shilumim',
            terminal: 'ev_i_what_the_shilumim_built',
            note: 'SPEC §192. The square\'s road: the payments refused, the austerity books '
              + 'reprinted for another decade, and everything that stands standing '
              + 'unmortgaged — paid for in the currency principles are paid in.',
          }),
        ],
      }),
    ],
  }),

]);

// The cards that open a road (SPEC §184). Every road's `entry` above, indexed
// so the event window, the multiplayer mirror and the Compendium can badge a
// fork card the moment it is dealt — the badge is read off the tree itself,
// so it can never disagree with §119 or drift from the chains. Lazy, built
// once; an entry shared by several roads of one fork resolves to that fork.
let _entryIndex = null;
export function entryFork(chapterId, eventId) {
  if (!chapterId || !eventId) return null;
  if (!_entryIndex) {
    _entryIndex = new Map();
    for (const ch of CHAPTER_PATHS) {
      for (const fk of ch.forks) {
        for (const rd of fk.roads) {
          if (!rd.entry) continue;
          const key = ch.id + '/' + rd.entry;
          if (!_entryIndex.has(key)) {
            _entryIndex.set(key, Object.freeze({
              chapter: ch.id, fork: fk.id, question: fk.question, roads: fk.roads.length,
            }));
          }
        }
      }
    }
  }
  return _entryIndex.get(String(chapterId) + '/' + String(eventId)) || null;
}

// Roads that knowingly have no ending yet, with why. A test asserts this list
// matches reality exactly: close one of these and forget to remove it here, or
// let a new road go unfinished, and the suite fails. It is a to-do list the
// build enforces rather than a comment nobody rereads.
// The Keepers' five roads were the standing entry here from SPEC §136 until
// §151 wrote the 531–614 tail they were waiting for. What closed them is
// recorded in the chapter above rather than here, which is the only state a
// to-do list is allowed to end in.
export const KNOWN_GAPS = Object.freeze([
  Object.freeze({
    chapter: '1948ce', fork: 'the_union', road: 'secession',
    why: 'Not an unfinished road but the chapter\'s main line: after September 1961 every '
      + 'later card is written for a separate Syria, so the secession has no ending of its own '
      + 'to reach — it simply becomes the spine. Its counterpart, the union held by force, is '
      + 'the one that needed a terminal and now has one (SPEC §120).',
  }),
]);
