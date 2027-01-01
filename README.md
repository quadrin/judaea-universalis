# Judaea Universalis

<p align="center"><img src="icons/judaea-universalis-logo.webp" alt="Judaea Universalis" width="250"></p>

**▶ Play it now: https://quadrin.github.io/judaea-universalis/**

**Install as an app:** open the game in Chrome or Edge, choose **Install game**,
and wait for **Ready to play offline**. It opens in its own window with the lion
icon. The installed app and website share campaigns in the same browser profile.
This shares saves on that computer; cross-device sync still needs the optional
cloud service. To transfer a campaign from the standalone HTML, export it under
Saved campaigns and import it on the website once.

**[Download the offline game](https://quadrin.github.io/judaea-universalis/downloads/Judaea-Universalis-Offline.zip)**

Unzip the download and open `Judaea-Universalis-Offline.html` in a current
Chrome or Edge browser. It runs directly from the file without Wi-Fi,
an installer, or a local server. Single-player campaigns, maps, artwork,
and synthesized sound are included. Cloud saves and multiplayer stay disabled
in this copy. The download contains the same game code as this repository.

Use **Saved campaigns → Download** to back up a campaign and **Import save file**
to bring one into another copy. Browser saves belong to that browser and copy;
keep the HTML at the same path and export saves before moving it or clearing
browser data. You can also export a campaign from the website and import it
into the offline game.

Rebuild the download with Python 3.10 or later (standard library only):

```sh
python3 tools/build_offline.py
```

The build writes a preview HTML to `dist/` and both the standalone HTML and ZIP
to `downloads/`. Rebuild and commit the downloads whenever game code changes.
A [single HTML download](https://quadrin.github.io/judaea-universalis/downloads/Judaea-Universalis-Offline.html)
is also available (save the page as HTML, then open that file).

An EU4-style grand-strategy game set in the ancient Near East. Twelve bookmarks,
every one played from an Israelite side:
**The Kingdom Divided, 931 BCE** (Israel or Judah, at war with each other from
the first spring),
**The Assyrian Flood, 732 BCE** (Judah under the schedule, or the last ten
years of the northern kingdom),
**The Yoke of Babylon, 597 BCE** (Zedekiah, an oath and eleven years),
**The Maccabean Revolt, 167 BCE** (Hasmonean Judaea),
**The Struggle for Judaea, 67 BCE** (the civil war, foreign patrons and the conditional rise of Herod),
**The Great Revolt, 66 CE** (Judaea, Agrippa II's kingdom, or Adiabene),
**The Kitos War, 115 CE** (Kirene — the rising of Jewish Cyrene — or Adiabene),
**The Bar Kokhba Revolt, 132 CE** (Judaea or Adiabene),
**The Rising Against Gallus, 351 CE** (the Galilee, while the Empire fights itself),
**The Keepers, 529 CE** (Samaria under Justinian),
**The Persian Gambit, 614 CE** (the Return),
and **The War of Independence, 1948** (Israel).

Zero dependencies, no build step: browser ES modules + WebGL2.

The title screen uses the approved engraved Lion of Judah artwork. The favicon
and installed-game icons use its lion head. Original PNG masters live in
`icons/source/`; browser artwork is exported with `bash tools/build_icons.sh`.

**Court flags.** All 210 catalog and releasable courts carry distinct vector
artwork, including Antipas’s and Philip’s tetrarchies. Ancient flags use one
large insignia on a solid field, without corner ornaments or decorative frames.
Qedar has a bow; Saba has an abstract horn-and-disc mark. Court headers
show them at 34px. Browse every design and its game-size samples in
[`tools/flags.html`](tools/flags.html).

**Historical turning points.** Jonathan can back Alexander Balas or Demetrius
in a real Seleucid succession war. Hyrcanus and Aristobulus can negotiate an
accord, keep it, or reopen the succession with an independence war. Herod’s
final will can divide the map into separate tetrarchies, while an undivided
inheritance needs Roman agreement or risks intervention. Event choices show
icon-led stakes and expandable primary-text references; the historical
background distinguishes recorded outcomes from playable alternatives.

Six further crises cover Egypt’s change of allegiance (145 BCE), Tryphon’s
invitation and Jonathan’s ransom (143 BCE), Rome’s annexation of Nabataea
(106 CE), the Lakhmid succession at Hira (602), the Roman–Persian peace
(628), and the Luxembourg Agreement (1952). These can change wars, rulers,
sovereignty and access. Reparations arrive as funded goods from March 1953;
invest them in chosen provinces under Court → Court → Administration and local government.

The former 40 BCE bookmark remains loadable from existing saves. New succession
campaigns start in 67 BCE; their later events follow the houses that survive.

## Run

**Court strategy.** AI courts keep a main ambition and a secondary aim, review
them as rulers and circumstances change, and prepare reserves before pursuing
territorial goals. Their recruitment, frontier defenses and development follow
those priorities. Small courts seek protection and diplomatic support.
Courts negotiate with each other and send offers to the player; open
**Court → World** to read and answer incoming proposals, or inspect a foreign
court's intentions where diplomatic contact allows. Agreements, attacks,
territorial losses and broken promises affect later dealings. Historical crisis
decisions also take the current balance of power and existing settlements into
account. Court plans and diplomatic offers travel with campaign saves.

```sh
python3 -m http.server 8613 --directory .
# open http://localhost:8613
```

**More from Josephus.** The Great Revolt includes John’s Syrian oil licence,
the disputed royal baggage at Tarichaea, Joppa’s refugee flotilla, and the
petitions against Antioch’s Jewish charters. Each offers choices with game
effects and a passage reference. Historical notes distinguish Josephus’s
accusations and self-defence from the game’s alternative policies. Earlier
Hasmonean and Herodian cards also include references to *Jewish War*; the
golden-eagle card identifies *Antiquities* as the source of its eclipse notice.

**Campaign planning.** Open the **Macrobuilder** with **B**, the bricks button
in the topbar, or the campaign tools menu. Compare building costs, completion
times, and projected monthly income; select provinces to begin an affordable
batch. The **Army templates** tab saves a composition and distributes training
across safe, connected provinces. Completed regiments march to the selected
rally province and merge. A manual movement order takes over from the rally.
Selections and live updates preserve the dialog's scroll position and keyboard
focus, and the opening animation runs only when the dialog opens.

**Ideas.** Open your court with the topbar flag, then select **Ideas**. The tab
is laid out like EU4's idea screen: three columns, **Government**, **Influence**
and **Martial**, each with that point's balance in its header. Every idea group
is one card: an emblem, its name, a row of idea icons (lit when adopted) and an
adopt button that shows the next idea's cost. A tag on each card names its kind:
**Reform** (open to every realm), **Path** (a national path; it takes a slot) or
**Age** (an idea of the age; a lock shows the technology level that opens it).
Hover over an idea to read it, or select it to show its effect inside the card.
On a wide screen the panel widens to hold all three columns; on a phone they
stack. Technology and institutions remain in **Technology**. Foreign courts
show the groups they have adopted, with purchasing controls hidden.

**National paths.** Maritime Leagues, Dynastic Ambition, Military Colonies,
Subversion and Federated Rule are idea groups with three tiers of permanent
bonuses. The first idea of a path takes one of your **national path slots**:
two at the start and a third at government technology base + 3; the slot bar
above the columns shows them. Paths no longer come with Operations dialogs.
Veterans on the Land (Military Colonies) also lets you send expeditions into
unclaimed waste, settle the camp and annex it: select the waste province and
use the buttons in its panel. Saves from earlier versions close any old
concessions, claimants, colonies, networks and city charters once on load and
return their stored talents and recruits.

**Allied coordination.** During a shared war, open **Court → World → Allied
coordination** to request defense of a province, relief of a siege, or an
offensive objective. Allies assess trust, interests, available armies, routes,
and their own security. Accepted requests last up to six months and use the
ordinary army planner; urgent home defense and unsafe battles take precedence.

**Chapter strategy.** Decisions specific to your bookmark now appear in
**Court**, **Defense**, **Trade**, or **World**, alongside the activity they
affect. Missions retains the mission tree and chapter record.
Each decision shows its location or partner, upfront
cost, recurring obligations and current availability. Projects advance with the
monthly clock and pause if funding or control is lost.

| Chapter | New decisions |
|---|---|
| 931 BCE | Provincial tax and levy charters, royal governors, a new capital |
| 732 BCE | Cash or military service, autonomy guarantees, coordinated independence pledges |
| 597 BCE | Farm, administration and population reconstruction; paid service for autonomy |
| 167 BCE | Local supporters, stored recruits, regional levies and professional army reforms |
| 67 BCE | Estate backing, rival patron agreements and postwar consolidation |
| 66 CE | Regional commands, requisitions, emergency taxation and unified command |
| 115 CE | Requisition on the march, a network carried with the army, taxes once there is ground to assess |
| 132 CE | Prepared depots, finite local supplies and networks that occupation suppresses |
| 351 CE | Imperial commitments and separate local-government, recognition and independence peace terms |
| 529 CE | Municipal funding, local worship guarantees and religious law |
| 614 CE | Local or imperial occupation administration and patron-service guarantees |
| 1948 | Mobilization levels and paid arms shipments with ports, delays and embargo risks |

Chapter institutions and agreements survive saves and national formations.
AI playable courts use the same costs and validation for their quarterly decisions.

**Allies and settlements.** Declare War now opens a planning card showing each
ally's trust, favors, and reasons for joining or staying home. Spend favors or
promise a province they want. Assign promised land to the ally in the peace
table; a victorious settlement that breaks the promise damages trust. The
peace preview also lists enemy war enthusiasm, its acceptance factors, and
regional concern generated by the selected conquests, including coalition risk.
Icon-led factors and short risk indicators keep this preview compact; hover the
numeric summaries and risk labels for the detailed explanations.

**Battle frontage.** Terrain limits how many men can fight simultaneously.
Additional troops form a reserve pool that fills losses as fighting continues
and suffers reduced morale shock. The battle window shows the fighting line
and reserves; the AI's forecast uses the same frontage rules.

**Fort-controlled routes.** Press **F** or choose the tower map button to see
fortresses and their guarded approaches. A manned hostile fort stops transit
through its own province and protects neighboring enemy land: approach the
fort, retrace your entry route, or find a way around. Occupying a neighboring
town does not remove its fort's protection. Capture the fort to open the
corridor; overlapping forts must be cleared separately. Empty and mothballed
forts exert no control. Selecting an army shows hostile approaches and its
withdrawal route; hovering a destination names any fort blocking the march.
The AI uses the same restrictions and values forts that unlock nearby land.

**Message controls.** Settings (**O**) lets each category of news use a short
notice, persistent alert, popup, automatic pause with an alert, or silence.
Categories include battles, sieges, approaching armies, expiring truces, and
recruitment. Persistent alerts have a dismiss button. These preferences stay
in the browser, while diplomatic commitments and army templates travel with
campaign saves.

**Offline.** Open the game once with a connection, and it plays with none
after that: the first visit saves every file of the game in the browser
(SPEC §288). Later visits open from that copy without downloading the game
again; a new release downloads in the background and runs from the next
visit. The map's province borders, the slowest part of the first start, are
kept in the browser too, so later starts take seconds, not most of a minute
(SPEC §318). On a phone or tablet, *Add to Home Screen* gives it an icon of its
own. Saves stay on the device. Only the optional cloud and online multiplayer
need the network.

**Settings.** The gear in the topbar (or **O**, or the Settings tile
on a phone's tools sheet) opens the settings: the main, effects and music
volumes, the button clicks, the song, the yearly autosave, how long notices
stay, and reduce motion (SPEC §289). They are kept in this browser, not in
the save. Music volume goes up to **200%**; values above 100% boost the score.
**Main menu** saves the current campaign on this device and returns to the bookmark screen.

**Ships at sea.** Merchantmen and fleets sail where they are going: along
the water, around capes and through straits, a little further each moment,
turned to their course and trailing a wake (SPEC §290). A fleet's order line
follows the same water to a ring at its harbor. The traders are a corbita
before 300, a lateen trader after it, and a steamer in 1948.

**Trade, as in EU4.** Every province belongs to one of 27 markets, from
Merv and Charax to Rome. A market is worth what its provinces produce, plus
what flows into it from upstream, and every court with trade power there
(its provinces, its merchants, its warships) holds a share. A court collects
its share in its home market and wherever it posts a merchant to collect;
everywhere else its share is steered downstream, toward home. The roads end
at Tyre, Rome, Byzantion or Suez, by age. Merchant ships are fitted out at a
shipyard harbor and caravans at a market town or the capital; send them from
the Trade tab of the realm panel (or the Merchants line of the outliner) to
collect or to steer. Warships guard a market's lanes or raid them, and a
raider at war can take the enemy's merchant ships. The trade map mode shows
each market, what it is worth, and the lanes as arrows (SPEC §292).

**Upkeep.** Armies, fleets and forts all cost money every month, and the
ledger shows each (Army maintenance, Naval maintenance, Fortresses). A fort
can be mothballed (the province panel, or the Walls list in the Defense tab):
it costs nothing, but a siege takes it like an open town, and when it is
manned again its garrison takes months to grow back. A squadron in a harbor
of ours can be laid up in ordinary (the anchor button in the outliner): a
quarter of the upkeep, but it cannot sail, fights at half strength, and is
lost if the harbor falls; recommissioning takes 30 days (SPEC §293).

**Fleets.** A warship flies an ensign in its court's colour with its hull
count (a merchant ship flies none), and an army aboard rides on it instead
of standing on the shore it left. A sea fight shows on the map where it is
fought, with each side's hulls. Selecting a squadron opens the fleet panel:
where it is, its admiral, the troops aboard, its upkeep, and labelled orders
(embark, land, merge, admiral, refit, lay up, trade mission) (SPEC §294).

**The score.** Ten composed songs now join the generative score, each age with
its own for peace and for war: *Song of the Well*, *The Hill Country*, *By the
Rivers*, *The Hammer*, *Watchfires on the Walls*, *Lamps of Tiberias*, *The
Wedding at Sepphoris*, *The Banner of the Return*, *Dawn over the Negev* and
*The Road to Jerusalem*. They are notes, not recordings — the game plays them
live. One music plays at a time: the title screen has the open score; a
campaign's music is its songs, one after another with a breath of silence
between, and the open score fades out before the first song begins (SPEC
§296). The settings offer "The open score only" for the score and no songs.
Every song of peace has a war version of the same tune (Freygish or the
minor, quicker, horns and drums): when war comes, the war band takes up the
song playing on its next bar line (SPEC §295, §296). To hear them outside
the game:

```sh
JU_PW_DIR=/opt/node22/lib node tools/render_songs.mjs songs-out   # WAV, and MP3 with ffmpeg
```

Five recorded pieces join the songs in the two Hasmonean chapters (167 and
67 BCE), and the settings list them by name: *Ornaverunt faciem templi* and
*Ma'oz Tzur* for peace, *Mi Y'malel* and *Shirat ha-Yam* for war and battle,
*Tribulationes civitatum* for war. They are MP3s in `audio/`, played by
sampled instruments. The notes of the last three, and the source of
each, are in `tools/render_recordings.py` (SPEC §321):

```sh
python3 tools/render_recordings.py   # needs fluidsynth, ffmpeg and a soundfont
```

## Map readability and balance coverage

**The enemy now fights for the war score** (SPEC §284). The old field AI
gathered every army into one stack and marched it at the nearest cheap
province. The new war planner (`js/sim/ai_war.js`) gives each army a job by
what it is worth in war score: relieve a siege of its own land, take back what
it lost, meet your column on its road when it can get there first, hold the war
goal and the capital, and besiege only where no army that could beat it can
arrive in time. It fights only at odds of 3 in 4 or better, and an army that
would lose steps away before you arrive, so you do not get cheap battle score.
Every judgement uses a forecast that runs the real battle formulas forward,
with the same terrain, generals, discipline, morale and pips. The odds are
calibrated against real battles, and the battle window now shows you the same
number. A court at war with you looks at the field every five days, and
between looks it watches the routes of your columns: if one is coming that
would beat it, it moves at once.

Four levers now have memories, for you and the AI alike: a won battle scores
the loser's losses (0.5 to 4 points) instead of a flat 2; withdrawing after a
round has been fought gives the enemy the battle; establishing rule costs more
in rich provinces and works once a year per province; and the reserves answer
once a year. The AI also keeps stability at +2 and builds markets and shrines
in peacetime. The best 614 CE ending now needs two years of holding, and the
529 CE rising is fed by its hills like every other rising.

The Levant now keeps small capitals, selected provinces, and important towns
readable at campaign zoom. Province labels avoid army banners and landmark
icons; political colors are softer, desert texture is quieter, and the Jezreel
valley separates the Galilee relief from the central hills. Campaign clocks
use larger text, and mapmode buttons expose their names and selection state
to assistive technology. Development and manpower are unchanged.

Every chapter now has a **year with a shape** (SPEC §272). The Levantine
calendar is four seasons and each one does something: the rains turn the
Sharon to mud, bleed a host caught in the open, stall a siege camp and shut
the sea outright (*mare clausum* — Vegetius closes it on 11 November and
opens it on 10 March); the campaign season costs nothing, which is what makes
it the campaign season; the heat kills whoever is crossing the desert and
speeds a siege, because in Av the cisterns decide it; the harvest lets a
column feed itself off the country it stands in. Engines and metalled roads
blunt all of it by 1948 and abolish none of it. The realm panel names the
season and lists every number it is imposing.

Riding on it: **twenty weather cards** about this rift and this sky — the
earth moving along the Jordan, the Damiya landslide damming the river, the
locust out of the south, the khamsin, snow on the passes, the cisterns going
down, the winter sea — and **the Dateline**, a third tab in the chronicle
where the world murmurs. Fifty-nine murmurs with no modal and no button: a
toll-keeper's new schedule, a caravan forty days out of the incense country,
a telegram that arrived in clear rather than in cipher. The dateline costs
the seeded stream nothing, so the balance harness stays comparable.

The three Iron Age chapters (931, 732 and 597 BCE) draw the Levant's
provinces along its landscape — the Jordan, the Yarmuk, the Jabbok and the
Zered, the Carmel and the Lebanon crest, the edges of the Jezreel and the
Shephelah — instead of the Roman-era Voronoi cells every other chapter uses
(`js/data/iron_age_map.js`, SPEC §271). The other ten chapters keep every
border they had; `node tools/provshape.mjs 931bce --png` previews the drawn
map without a browser.

Client tribute now reaches the overlord in full, including the trade and
pilgrimage share already deducted from the client. The [balance harness](tools/README.md)
can compare every playable faction across reproducible seeds, AI personalities
and difficulty settings, and export campaign outcomes and financial trajectories.

## Saves

Saved campaigns go into your browser's own database (IndexedDB) and are listed
in **▤ Saved campaigns** on the title screen, or behind the amphora in the
topbar while you play. Click one to load it, or Delete to remove it (two taps,
so a mis-tap costs nothing). There is nothing to configure and nothing to
download — the old export/import-a-file buttons are gone.

Two things worth knowing: clearing this site's data in your browser settings
removes them (the game asks the browser to mark them as worth keeping, which
Chrome grants silently and Firefox prompts for), and they are per-browser. If
you want them to follow you between devices, set up the optional cloud below.

## The cloud (optional)

Six-character invite codes and save-syncing between devices are backed by one
small key-value service — a ~180-line Cloudflare Worker in
[`server/`](server/README.md), the only server this game has. **Saves work
without it.** Deploy it once and point the game at it:

```sh
cd server && npx wrangler kv namespace create JU   # paste the id into wrangler.toml
npx wrangler deploy
```

Then set `DEFAULT_ENDPOINT` in `js/net/cloud.js`. You can also pass
`?cloud=https://ju-cloud.<you>.workers.dev` in the URL, but an endpoint that
arrives that way is used for the multiplayer handshake only until you accept it
in the Saves panel — a shared link should not be able to redirect your saves.

**Without it nothing is broken**: saves live in your browser as described above,
and multiplayer falls back to hand-carried invite/reply codes. Nothing about the
static site, the zero dependencies, or the missing build step changes.

## What's in the slice

- **The war between the wars (SPEC §320).** In 115 CE, while Trajan was on the
  Tigris, the Jews of Cyrene, Egypt and Cyprus rose, and by the autumn of 117
  the oldest and richest communities of the dispersion were gone. The game went
  from 66 to 132 and never mentioned it. The chapter's state is **Kirene**, the
  Hebrew name of the city it starts in. At peace, it can form
  *Goshen* from the Decisions panel once it holds the eastern Delta, or *Judaea*
  once it holds Jerusalem and the hill country. A Judaea that rises when it is asked
  is its ally from the first day. Rome fights two wars at once with a fourteen-month counter on its
  books; when the counter ends, Marcius Turbo lands. **Adiabene** plays the same
  years from the other bank of the Tigris. The chapter runs fifty years (SPEC §322),
  to the second sack of Ctesiphon and the plague that came home from it in 166.
  Eight charted forks, two mission trees, and a hundred and seventeen cards from
  the letters, papyri and rubble that are most of what survives.
- **Three chapters before every other chapter (SPEC §268).** The game used to
  begin in 167 BCE and call itself a game about the Jewish state; the state it
  is about is nine hundred years older than that. **931 BCE** is the only
  chapter with two playable Israelite kingdoms, at war on day one because the
  sources say they were — Israel with the valleys, the trade road and nine
  dynasties in two centuries, Judah with a limestone ridge and a house that has
  ruled since David. **732 BCE** is the century the word *empire* is invented
  in: Damascus made into three provinces, the Galilee into three more, and a
  tribute schedule that is itemised, dated and audited. **597 BCE** is the
  chapter about what survives a state — an oath sworn by the wrong god, two
  prophets shouting *two years* and *seventy* in the temple court, and a letter
  north telling ten thousand deported households to build houses and plant
  gardens, which is the sentence the other nine chapters are downstream of.
  Twenty-one new courts, four Iron Age religions, two new quarrels, thirteen
  charted forks, and some two hundred provinces under the names their own
  century used — Shechem, Tirzah, Chinnereth, Ramoth-Gilead, Ezion-Geber,
  Arpad, Carchemish, Nasibina, Opis, Bit-Yakin, Tanis, Sais.

- Province map of the whole classical world — the Atlantic to the edge of
  India's approaches, Britain to the Horn of Africa: all of Iran to the
  Makran and Merv, all of Ethiopia to the lakes, Nubia, Arabia entire, the
  Sahel to the Gulf of Guinea (~415 permanent cells, Judaea at city/district
  density), GPU-generated province-ID texture, EU4-style mapmode shaders,
  heightmap relief, parchment crossfade at strategic zoom. Europe's country
  borders are DRAWN, not grown: nineteen hand-traced 1948 rings that the
  raster obeys to the pixel (SPEC §232), so France is France-shaped — and in
  the 1948 chapter every established country plays as one province under its
  own name, while the theatre keeps the districts the war is fought in.
- A political west — and, beyond the Euphrates and the cataracts, a political
  east and south — in every chapter: twelve per-era maps seat some 80 courts
  on the ground beyond the original theater. Carthage, Masinissa's Numidia
  and the Arverni hegemony in 167 BCE; Kush under its warrior queens, the
  Periplus' own cast of 66 CE (Zoscales' Aksum, Charibael's Himyar-and-Saba,
  Eleazus' frankincense kingdom), Sakastan and Greco-Bactria on the Helmand;
  the Tervingi in the Dacia Rome gave up, the Alamanni on the far Rhine bank
  and a post-Meroitic Nile in 351; the Ostrogoths, Vandals, Franks and
  Moorish kings in 529 (Justinian no longer holds an Italy he hadn't
  reconquered yet — and Kaleb of Aksum holds the Yemen he took four years
  before); the Avar khaganate and the Sclaveni
  in 614; Stalin's Europe in 1948, Paris to Moscow under their 1948 names,
  with Haile Selassie's Ethiopia, the Imam's Yemen and one-year-old Pakistan
  at the map's new edges. Every one is a living AI court — convening,
  electing, dying, fighting its own wars — and every province beyond the
  theater carries a levy share (1 / 0.2 / 0.1 by century) so Rome's Rhine
  legions stay on the Rhine instead of doubling the army it brings to Judaea.
- **And the boundaries between those maps are wars you watch happen.** The 167
  BCE chapter runs to 6 CE, and it used to move the Mediterranean boundary
  exactly twice in a hundred and seventy-three years while the chapter next
  door opened on the map all of it was supposed to produce. Nineteen cards now
  carry the century's other half — the wars that made the Mediterranean Roman
  rather than the politics that got written about: the ultimatum that tells
  Carthage to move its city ten miles inland and the six days in its streets
  that end it, Mummius' dice on the paintings at Corinth, Brutus carrying the
  standard across the river of forgetfulness alone, the silver armour of
  Bituitus and the road to Spain, a kingdom left to Rome by will and then
  governed by nobody for twenty-two years, Sulla cutting down the Academy for
  siege timber, the most honest man in Rome sent to steal Cyprus by statute,
  the two walls at Alesia, Massalia spared for its antiquity and stripped of
  everything else, Cato reading the Phaedo twice at Utica, Cassius leaving
  Rhodes nothing but the chariot of the Sun, and the morning the last of
  Alexander's generals' houses ends in Alexandria and Egypt becomes one man's
  private estate. Carthage, Numidia, the leagues of Hellas and Ptolemaic
  Egypt stop being courts on the map inside the chapter; the Lusitani,
  Mauretania and the Delmatae deliberately do not, because they did not. One
  of the nineteen is addressed to you: the relief column marching on
  Alexandria has to come through the Jewish military district in the Delta,
  and Jerusalem can write the letter that opens the road — or let two Roman
  armies settle it and owe nobody a favour.
- **And they are wars, not boundary changes.** Nine more cards put the
  century's Roman wars on the board with armies on both sides and a peace at
  the end: the Third Punic War from the ultimatum to the six days in the
  streets; the Achaean League cancelling its debts to raise the army Mummius
  destroys; Mithridates VI taking Roman Asia and Greece in a single season
  and having eighty thousand Italians killed on one appointed day, then Sulla
  clearing Greece at Chaeronea and Orchomenus with an army his own government
  has outlawed, then the peace at Dardanus that gives the king his kingdom
  back because the proconsul has a civil war to get to; the third war that
  ends with a king immune to his own poisons asking a Gaul of his guard to do
  it with a sword; Octavian on the collapsing gangway at Metulum; and Antony's
  will read out in the Senate so that war can be declared on a foreign queen
  with a fetial spear rather than on a Roman — and then Actium, and then
  Alexandria. Between them they close the map: by 6 CE Rome holds Greece and
  Egypt entire, Pontus, the Anatolian interior, the Rhine bank, the Spanish
  northwest, the Alps, Illyricum, Moesia, Pannonia and a German province that
  history gives it for sixteen years. What it does **not** hold is everything
  whose date falls past the chapter's last page — client Thrace, Commagene,
  Osroene, the Bosporus, Mauretania, Britain — and Armenia, which is beaten
  twice here and annexed never.
- Map labels that name the ground: zoom in for province names, out for nations —
  one name per *region* a court holds rather than one per court, so a realm in two
  places reads **JUDAEA** at home and **JUDAEAN GREECE** across the sea instead of
  averaging the two into one label floating in the water between them.
- Mapmodes: political, diplomatic, trade, terrain, religion, culture,
  development, unrest, estates, and the dispersion — where the Jewish
  communities of the diaspora are, how large, and how they regard your crown.
- The realm panel is seven tabs behind a pinned header — Crown, Missions,
  Court, Technology, Host, Faith, World — so the ruler, the four numbers you
  watch and the five levers stay put while twenty sections take turns
  underneath them. Each section is filed by what it *is*: the doctrine needles
  are a portrait of the realm and hang on Crown beside faith and tongue; the
  world's way of doing things is a surcharge on every rung of every ladder and
  so is listed under the ladders it taxes; the chapter you are living through
  is what history asks of you and sits above the mission tree that asks the
  rest; and the patterns your three arms muster as are the army's business,
  read on the Host even though the ladders that buy them are on Technology.
- Pausable daily tick (5 speeds), monthly economy/manpower, armies, battles, sieges, attrition.
- Three land arms with eighteen soldiers between them, and each one has a face,
  a gait and a weakness. **The foot** holds the line, **the horse** breaks it,
  **the shot** — slingers, archers, bolt engines, naphtha crews, cannon,
  anti-tank guns — outranges both. They answer each other in a triangle: the
  shot breaks a formed line, the line brakes a charge, the charge rides down
  the shot. Every pattern flies its own emblem on the map (a spear at 167 BCE,
  a barded cataphract under the Hasmoneans, a tank in 1948), marches at its
  own pace — a column keeps its slowest arm's, so an ordinary hop is four days
  for horse, five for foot and six once the guns are along — and makes its own
  noise when you put it on the road or into the line: tramping feet, a
  four-beat canter of hooves, diesel and track clatter. Armor is the century's
  exception: nothing on foot stops it, and the guns, the sky and broken ground
  are what do.
- Flagship system: unrest → revolt, plus a ~25-event scripted chain from Josephus
  (Beth Horon, Vespasian's landing, the Zealot coup, the Year of the Four Emperors, the Temple).
- Win/loss per side; alt-history window for a surviving Judaea.
- A shelf of saved campaigns (yearly autosave + a row per press of the quill), listed
  with nation, date and chapter, loadable in one click from the title screen or
  mid-campaign. They live in your browser's own database — nothing to set up, nothing to
  download, and no file to hunt for when you want to play again. Optionally copied to a
  cloud so they follow you between devices. Monarch-point sinks too (develop provinces,
  buy stability, call reserves).
- A realm panel behind the topbar flag: your ruler and their skills (which drive monthly
  monarch points), religion/culture/capital, stability, legitimacy, war exhaustion, economy,
  manpower & armies, allies/wars/truces — plus the central levers (reserves, stability, loans)
  and five national decisions (festival, rites, trade expeditions, drills, resettlement)
  for peacetime play.
- Province names follow integration, not occupation. Every Jewish state in every
  bookmark inherits a shared pen of more than sixty Hebrew and historic Jewish names,
  from Yerushalayim and Tzor to Mahoza, Shushan, Saloniki and Kushta; bookmark-specific
  choices such as Herod's foundations and 1948 Israel's Nitzana override it.
- EU4-style peace negotiation for non-scripted wars: build a deal from occupied provinces
  (highlighted gold on the map while you negotiate), an indemnity, humiliation, or
  subjugation into a tribute-paying client kingdom — priced against your war score; losing
  AIs sue for peace, AI-vs-AI wars settle themselves, and five-year truces follow every
  treaty. Victorious courts now negotiate according to their character and war aim:
  conquerors press claims, containment wars dismantle rivals, overlords restore the yoke,
  and spare leverage buys clients, reparations, prestige or gold. Exhausted coalition
  members initiate their own separate offers, and an overreaching player demand may return
  as an affordable counteroffer instead of a flat refusal. Fabricating a claim from a
  foreign province's diplomacy block costs 30 influence points up front and takes four
  months before the claim becomes a usable casus belli.
- Diplomatic wars now name a concrete **war goal** — conquest, a pressed claim,
  liberation, independence, containment, a punitive coalition, or succession.
  Holding the objective after a six-month grace period generates ticking war score
  (up to 25); the war overview shows its controller and contribution. The peace table
  discounts demands that fulfill the stated purpose and makes unrelated annexations
  costlier, while historical scripted wars keep their authored score rules.
- Win hard enough and the treaty can force the enemy to **free states**: restore a fallen
  court, return an old homeland to a still-living neutral country, or raise one of the old
  names this ground carries (below) from enemy territory even when no country there was
  recently conquered. Every
  package is priced by development against war score and the one-treaty dismemberment cap;
  the old master keeps its capital, remembers the loss, and plots reconquest. Liberation
  earns no infamy. The same congress can transfer one of the enemy's direct client kingdoms
  to you intact — its land, ruler and army survive while its tribute and war duty change hands.
- **The old names.** The states you could pull out of an empire used to be a fallen court or
  a formula — the *Greek State of Straton's Tower*, the *Aramean State of Babylon* — which is
  an honest description of a census category and a poor description of the ground. The
  formula is gone and in its place are **thirty-five countries this map really carried**,
  each with the provinces that make it that country. Hold the war score, catch the enemy
  sitting on all of them, and the treaty raises the old name again — **Phoenicia** out of
  Tyre and Sidon, **Philistia**, **Idumaea**, **Moab**, **Ammon**, **Aram**, **Palmyra**,
  **Emesa**, **the Decapolis**, **Assyria**, **Babylonia**, **Elam**, **Media**, **Persis**,
  **Cilicia**, **Cappadocia**, **Galatia**, the **Ionian** and **Hellenic** leagues,
  **Bithynia**, **Macedon**, **Cyprus**, **Crete**, **Cyrenaica**, a pharaonic **Egypt** —
  and, in 1948, **Kurdistan**, **Assyria** again, the **Alawite State**, the
  **Jabal al-Druze** and the **Hejaz**. Nearer home it carries the ground these chapters are
  actually played over: **the Galilee** under its own Nasi, **Samaria** under the priests of
  Gerizim, and the small dynasties Rome swallowed one by one — **Nabataea**, **Ituraea**,
  **Osrhoene**, **Commagene**. A Judaea that has lost the north can make Rome give it back
  as a country rather than as provinces. Each asks for a century that fits (no Kurdistan in
  167 BCE, no Moab in 1948), a war score scaled to its ambition (25 for a coastal league,
  50 for Babylon), one connected piece of land, and never the enemy's own capital. What
  rises is a real court — its own banner, adjective, constitution and founding ideas, a
  named ruler from its own era's name pool, and the faith of its own ground, so a Phoenicia
  raised from a Byzantine Tyre is Christian and one raised from a Seleucid Tyre is not. The
  ones just out of reach are shown too, dimmed, with the reason in the row: *they do not hold
  Sidon*; *the war has not gone far enough: 30% of 35%*. **And nothing else** — the
  culture-and-faith bucket that used to catch the leftovers, and named the result *Greek
  State of Straton's Tower* or *Aramean State of Babylon*, is gone. A congress that cannot
  name a country does not invent one; it leaves the province where it is, and the answer to
  wanting that province is to demand it. The same catalogue now names what you hand out of
  your own realm as a client kingdom, so that panel proclaims **Phoenicia** rather than the
  Phoenician State of Ptolemais.
- **The chancery has only so many envoys.** A standing bond is an establishment, not a
  purchase: every alliance, guarantee, royal marriage, subsidy and client kingdom takes one
  of your realm's seats (four, plus influence technology, plus a ruler who is good at this).
  With the seats spent, the next offer is refused — and so is theirs, because a court whose
  own chancery is full has no envoy to spare for you. What you keep past the establishment is
  billed monthly in influence, and every court that owes you nothing thinks a little less of
  you for it. The peace table is the exception, because a treaty is force and not diplomacy:
  a subjugation clause lands on you whatever your establishment can staff. Client kingdoms
  bring their own pressure on top — hold more collars than you can attend to, or collars that
  weigh too much of the realm, and every client's regard sinks toward a floor below what a
  union needs, so a wide client empire can be held but not digested. A single client that
  grows strong chafes on its own: past half your development its regard sinks month by month,
  and one as large as you settles where a rising starts — it stays home from your wars, then
  rises in a war of independence unless envoys and gifts hold it (SPEC §298). And a state you freed at
  your own table will not kneel to the hand that freed it for a generation, which is what
  stopped "free four nations, collar them with their own gratitude, and eat them one by one"
  from being the cheapest expansion in the game. The 1948 chapter, whose diplomacy is blocs
  and pacts, keeps none of this.
- **A crown of its own.** Every road to a client kingdom used to run through somebody else's
  country — subjugate them at the peace table, take an enemy's vassal at a congress, offer an
  ally the collar. So a realm sitting on foreign towns it will never digest had two answers,
  hold them or lose them, and never the one the ancient east actually used: hand the ground
  its own crown and keep the tribute. Now a province of yours can be **released as a client
  kingdom** from its own panel. A court you conquered rises again on its own homeland under
  its own name; land whose people are not your people becomes a new state of its culture and
  faith, seated at its best town under an **ethnarch** of its own; and a second grant of the
  same people joins the client you already made instead of founding a rival to it. The land
  goes at its own autonomy with the conqueror's mark struck off, pays you the client's 15%,
  follows you to war, takes a chancery seat — and can be woven back into the realm years
  later, once it is devoted enough. It costs influence and no infamy at all: nobody was
  conquered. What you may never let go of is the capital, a living court's old homeland
  (that is a cession, and it is agreed at a table with them), ground an enemy army is
  standing in, more than half the realm at once — or your own people, because a state carved
  out of your own is a secession and secessions are suffered rather than granted.
- **A client kingdom keeps no foreign policy.** The collar used to be tribute and war duty
  and nothing else: a client went on signing alliances with whoever it liked, extending its
  word to whoever asked, and declaring its own wars on third parties while its levies
  answered to somebody else. That is a sovereign with a standing order to show up. Now the
  **lord speaks abroad** — a court with a living overlord signs no alliance (on either side
  of the table: yours is not yours to pledge, theirs is not theirs to sign), guarantees
  nobody, and declares no war at all. The rising reads like a hole in that rule and is the
  proof of it: declaring independence strikes the bond *before* the herald is sent, so the
  court that declares is nobody's client. Everything about a client's own survival is
  untouched — it defends itself, it is called to its lord's wars and fights them, it keeps
  its truces, gifts, marriages and subsidies, it can be guaranteed by a third power, and it
  can always rise. What it loses is the ability to start something its lord would have to
  finish. The word it had already given lapses when the collar goes on, the way its
  alliances always did; the word given *to* it survives, because that is a third crown's
  pledge and not the client's policy. A player under a collar wears exactly the same three
  bars, with the reason on the button: *We answer to Rome — a client kingdom declares no
  wars but its own independence.*
- **And the collar comes off.** A client kingdom used to have exactly three exits and none of
  them was yours: you died, you ate them, or they rose and won. **Release Them** now sits
  beside Incorporate on the client's own panel and does the opposite thing — nothing moves
  except the fealty. They keep every province at the autonomy it had, every regiment where it
  was standing, their court, their treasury and their laws, and walk off with the lot. The
  tribute stops, your chancery seat comes back, the collars you keep chafe less for it, and
  they remember the hand that struck it — though they will not take that hand's collar again
  for a decade, so it is not a move to make twice. It costs no influence at all: the price is
  the client. The one thing that refuses it is a war, because a client that walks out of one
  has not been freed, it has deserted.
- **The crown is one.** Two courts claiming one throne is the oldest shape in this game's
  material — Hyrcanus and Aristobulus in 67 BCE, Antigonus and Herod in 40 — and the engine
  used to see a border dispute. A chapter now names its **claimants**, and the war between
  them is a crown war: its pen belongs to the claimant rather than to whichever great power
  is fighting beside him, so Rome and Parthia settle no Jewish crowns and a client claimant
  is not handed a junior's withdrawal form for the one war his chapter is about. And its
  table can write the answer both men say they are fighting for. **Take the whole kingdom**
  at 80 war score: the loser renounces, every province of his passes at once whether your
  armies are standing in it or not, his host disperses, and his court passes into memory.
  One flat price, because a kingdom is one thing and not a list of towns — the old road
  (occupy every acre and demand all of it) priced Antigonus' Judaea at more war score than
  exists. It replaces every other term, the world counts it once rather than by the acre,
  and it is symmetric: the AI signs it too, so a crown war lost badly enough is a crown lost.
- **And the collar can be thrown off from below.** A client kingdom's exits all belonged to
  somebody else — the lord dies, the lord absorbs you, the lord lets you go, or (for an AI
  alone) you rise and win. A human client had no move at all, which is a strange thing to
  hand a player whose chapter starts him in a collar: Herod is Rome's client from the first
  day of 40 BCE, and Adiabene rides in Parthia's train in three bookmarks with *stand free
  of every overlord* written into its own victory text. **Throw Off the Yoke** now sits on
  your overlord's own panel. The bond breaks first and the war follows — an ordinary war of
  independence, no infamy for the soil you are standing on, and if you lose it the yoke goes
  back on at the table. It costs no influence; the price is the war. Not in the middle of
  somebody else's, because a crown that breaks its word while its levies stand in another
  man's line has not won its freedom, it has changed sides.
- **Peace demands and concessions are separate.** Demand provinces, gold, reparations,
  humiliation or subjects according to your war score and the enemy's willingness to
  settle. To surrender land, clear your demands and select your own provinces to offer.
  Their value must cover what the enemy has won. Offered provinces never provide credit
  toward demands, and mixed treaties are refused. Outside a war, **Give It Away** on your own
  province hands it to the court that governs next door or to one you are sworn to: no war,
  no treaty, no price, and a court that will not forget it. Not while an enemy stands in the
  province, not while a war is running, and never the last province of the realm.
- A foreign court's decision is not yours to make: events that dramatize another realm's
  choice (what Rome decrees, what the Nasi ordains, what Cairo funds) now arrive for
  everyone else as a single-button notice naming the deciding court — the historical
  course simply happens. Play the deciding nation and the full choice is yours.
  And where both answers belonged to a court nobody can play — whether Uthman burns
  the variant leaves, whether Rome deifies Vespasian, whether al-Hajjaj's catapults
  pause for the sanctuary at Mecca — the campaign rolls for it instead of asking:
  the recorded course two times in three, the road the chronicles did not take the
  rest. Twenty-five such cards, from the ambush that killed Sidetes to Black
  September. The roll is the campaign's own seeded stream, so a replay, a reload
  and a multiplayer guest all see the same world.
- **The Compendium** (📖 on the title screen): the game's own wiki, generated live from
  the data — every chapter with its timeline and every event's printed consequences,
  the playable standards with their guidance and win/loss contracts, every nation of
  every era (temperament, national character, rulers, crowns), the formable nations
  with requirement checklists, and the shared pool of omens. It can never go stale,
  because it reads the same modules the engine plays — and it lives on the title
  screen alone, where campaigns are chosen rather than fought.
- Mortal rulers with heirs, regencies and succession crises; mission trees per playable
  nation; a shared pool of random events; holy sites and wonders that pay their keeper.
- **The decades the chain skips.** Every chapter is a crisis and then a long tail, and
  the tail is where a campaign spends most of its life: the Maccabean chapter puts
  fifty-one of its seventy dated cards in its first twenty years, the crown's chapter
  puts forty-nine of fifty-five before Herod dies, and 132 runs three centuries on one
  card every five years. Each of the twelve now carries its own thin-decade package —
  a hundred and twelve dated cards across the nine chapters that already had chains
  and thirty-three more across the three Iron Age ones, all seated where the chain
  runs out, and about the years' own business rather than the war or the empire's
  calendar. The high
  priesthood standing empty for seven years; the second altar in Egypt; Gabinius
  replacing one national council with five; the oath six thousand men would not swear;
  a capital founded on a graveyard; the morning the doorkeeper was taken off the study
  house; the majority that overruled a voice from heaven; the couriers who carried a
  calendar from the Galilee to the Rhône; the slave law that ended Jewish agriculture;
  the wheel with the sun at its hub on a synagogue floor; the commandment about Gerizim
  that is in one Torah and not the other; the head of the exile confirmed by a caliph;
  the transit camps; and the month the shekel stopped meaning anything. Each is a real
  choice with a printed price, and each records what the record actually did, so a
  campaign that answers differently gets the road not taken written into its ledger.
- **The other side of the line.** The same audit turned up the second half of the
  hole: the game knew two scales, the empire and the realm, and almost nothing in
  between. Petra appeared in the Maccabean chapter twice in a hundred and seven
  years; Chalcis, Emesa, Commagene, Osrhoene, Hatra and Palmyra had four cards
  between them across nine chapters, three of which were the empires annexing
  them. Every chapter now carries a **neighbours** package too — a hundred and
  eighty-seven dated cards about the courts a courier can reach in three days,
  ninety of them added to the three Iron Age chapters, which were the last to get
  one and the thinnest in the game without it. The same audit, run again on the
  world spines, found the Iron Age narrating two centuries of the ancient world
  with **eleven cards each** — no Solon, no Cleisthenes, no Twelve Tables, no
  Carthage in the islands, and no Cyrus taking Ecbatana, which is the founding
  act of the Persian empire. Sixty more world cards now cover the great powers
  from 911 to 447 BCE, and a world card changes the other court's ledger rather
  than only reporting to yours. The copper road and the queens of
  the Arabs; the governor at Megiddo and the reaper who petitioned the crown over
  a cloak; five courts in one room with a prophet wearing a yoke; the Tyrian mint
  that strikes the Temple's own coin; Gabinius replacing one national council with
  five; the priest-king at Chalcis who shelters anybody's fugitives for a price;
  five hundred Babylonian horse-archers looking for a frontier to hold; Hatra's
  double wall, which two emperors failed against; the belt of buffer kingdoms and
  the thirty years in which both empires quietly dismantle all of it; Mavia's
  cavalry and the bishop she took as her peace terms; the abna who stop being a
  garrison and become a caste; and an armistice line drawn with a grease pencil
  whose mark was sixty metres wide on the ground. Placement is arithmetic rather
  than taste: every decade with real room in a chapter's window now carries at
  least two dated cards, and a regression suite refuses the claim if it stops
  being true — which is how the three Iron Age chapters came to need thin-decade
  packages of their own the moment they were registered, for the two centuries of
  ninth-century statecraft between the division and Amos, the half-century in which
  nothing happens to Judah except that it pays, and the fifty years of exile with
  no king, no army, no capital and no annals.
- **A crown can be taken from the court that wore it.** Forming a nation used to require a
  banner nobody had *ever* flown, which quietly reserved every crown on the map for the
  court that started with it — beat that court out of existence and its name sat in the
  records forever, unusable. Now a banner is free when nobody is flying it, and the crown
  the rule exists for is Agrippa II's. The last Herodian spent his life as king of a Golan
  valley and two towns Nero was feeling generous about, while his family asked Caesar for
  Judaea entire; play him, put the rising down, hold Jerusalem and the country at Jericho,
  Sepphoris and Tiberias, and — with Caesar content, or having stopped asking him — you
  **proclaim the Kingdom of Judaea** and are styled King of the Jews. It pays like a kingdom
  rather than a client: levies, a treasury, and the custody of the vestments that made the
  Herodian title worth more than a governorship. The dead court's debts do not come with its
  name, so nobody inherits a rival's alliances along with the crown.
- **Statecraft**: twenty repeatable decisions that arrive because you rule, not because the
  weather turned — and they open as the realm grows. A small state argues about judges who
  disagree on ancestral custom, a garrison nobody has paid, and a second city that wants a
  charter. A larger one rules people who are not its own: a shut temple whose city petitions
  every year, a contractor bidding to farm a province's taxes, a client king dead with three
  claimants, and whose likeness — if any — goes on the coin. A realm with no enemy left faces
  the most dangerous questions it will ever face: what to do with veterans who have no war, a
  diaspora that writes as though you were a power, a High Priesthood that has become an
  auction, and a prophet in the desert whom arresting would not disperse. Every one has two
  or three answers with a real price on both sides, and the whole pool speaks as one channel
  so a campaign that has outrun its own chapter still has something to answer.
- **And one card is gated on a town rather than on a century.** Somewhere in the first ten
  years of most chapters, a letter arrives four months stale from Tingis, where the purple is
  boiled: a Jew called Ikus who teaches boys their numbers has proved something he cannot get
  anyone to restate, and has stopped losing wagers — not seldom, but never. The town concluded
  Jewish magic and flogged him in the market. Send for the man, send for the theorem and never
  mind the man, send a letter under your seal and a purse for his back, or agree that Tingis
  is a long way from here. Every campaign gets the letter once, on a month of its own — it
  may reach you in your first winter or in your ninth — except 1948, which never does,
  because by then the map calls the town Tangier.
- A war overview (score broken into battles / occupation / war goal / events, who holds what), a
  sortable ledger of nations (L), a diplomatic map mode, and the saved-campaign shelf.
- A painterly map: hand-inked organic province borders (sub-texel shader melt of the ID
  staircase), procedural terrain grain per province (dunes, crags, fields, reeds), sandy
  beaches and a breathing coastal foam line.
- Armies that march: standards (pole + rippling pennant) slide along their path day by day
  instead of teleporting, battles rock and spark, sieges smoke — and clicking a battle (on
  the map or in the outliner) opens a live battle window with the day's dice, both hosts
  army by army, morale and the running butcher's bill.
- Multiplayer: the host's browser runs the world and friends join over a direct
  WebRTC link by typing a six-character invite code like `KFR-2M9` (⚔ Multiplayer on the
  title screen) — there is nothing to send back. With no cloud configured it falls back to
  the original hand-carried codes, so the game still plays with nothing behind it.
  You can host a **new** campaign or **continue a saved one** — pick it off the shelf in
  the lobby and your friends join the war already in progress, on the saved date with the
  saved armies.
  Two ways to share a world, chosen per guest in the lobby. **A throne each** is the
  default wherever the chapter has more than one standard: Hyrcanus against Aristobulus,
  Herod against Antigonus, Judaea beside Agrippa's kingdom or Adiabene, Samaria beside
  Himyar. Each of you rules your own realm — your own treasury, court, missions, armies
  and event cards to answer — in the one world, on one clock. Your court's
  decisions are yours alone; world history and the doings of foreign courts
  reach both of you and either can answer for the table. A card stops the
  world for everybody, and nobody can start it again while a dispatch is still
  open at the other throne. Or seat a guest
  **beside you** and you share a nation: any player can move the armies, spend the
  treasury and steer the clock, story cards appear on every screen with the host
  making the choice, and every toast the realm receives reaches all of you.
- A title screen that breathes: one chapter at a time in a sliding carousel (arrows, dots,
  swipe) instead of a wall of cards.
- Wars that actually end: annihilating or utterly dominating an enemy closes the war
  (winners keep what the sword holds), a chapter's verdict signs the peace, and even
  fight-to-the-death scripted wars open to negotiation at 75% war score. The full
  game-over card appears only if your nation is truly wiped out — historical verdicts
  are chronicled in a toast and the campaign sails on.
- Stacks: armies of one nation sharing a province march under a single banner with a
  count badge — click it to grab the whole host, right-click to move it as one, and
  merge-all to make it one army.
- Reform trees (three five-tier idea lines as monarch-point sinks), a hired court
  (advisors per point pool; generals earn epithets from their victories), navies
  (build ships at your harbors, carry armies over the sea, blockade enemy ports,
  fight broadsides), and five trade routes whose stops and chokepoints pay whoever
  holds them — with a trade mapmode to read it all.
- A living world: nations have personalities (cautious Characene, rapacious Rome —
  and the great powers are ponderous, slow to anger but relentless once roused),
  armies sized to what treasuries can actually pay, and a wider east — Osrhoene,
  Adiabene and Characene as Parthian client kingdoms astride the new Gulf Road.
- **Every seated Jewish court is a chair.** The rosters offer every Jewish
  nation a chapter puts on the map, not only the rebels: Adiabene — the house
  beyond the Tigris whose kings took the God of Israel — is playable in
  67 BCE, 40 BCE, 66 CE and 132 CE; Agrippa II's kingdom fights its
  impossible war as a playable standard in 66 CE; and in 529 the client
  kingdom of Himyar — the house beyond the strait that took the same God a
  century before the negus broke it for the choice — plays the far end of
  the Keepers' century: a Christian client crown on a Jewish country, an
  Aksumite garrison that history says will mutiny, and eight convict ships
  due in 570 for whatever is still broken. Each carries its own court
  of estates (Arbela's Fire Priests give way to the Proselyte House as the
  dynasty converts; Agrippa seats the Pious, the Stewards and the Babylonian
  Horse; Zafar seats the Negus' Men against the House of Yazan), its own
  mission tree with roads not taken, its own ideas of the
  age, first-moves guidance, and a dated client's contract — be seated at
  Arbela, or Caesarea Philippi, or Zafar, when the age reads its verdict,
  and freer or richer for the bonuses.
- Conquest has a price: infamy that sours every court, defensive coalitions that
  league against a rampaging conqueror, and overextension unrest when too much of
  the realm is freshly seized land.
- The Chronicle (topbar lamp, C key): the era's history — wars, peaces, crowns,
  coalitions, fallen nations — recorded newest-first under year headings. Foreign
  affairs arrive as quiet "News from abroad" toasts; only your own wars sound the
  alarm. Balance is enforced by an all-AI harness (`tools/autorun.mjs`) that replays
  every bookmark and flags snowballs, debt spirals and dead economies.
- The world keeps moving after the local chapter turns: a separate world-history
  clock follows Parthia, Roman civil wars, Actium and Augustus, Hadrian's
  succession, the rise of the Rashidun Caliphate, and the coups, pacts, unions,
  and wars of the 1950s — and, since the map grew south and east, the far
  ends of it too: the Saka breaking Greek Bactria and Sakastan taking its
  name, Himyar rising out of old Saba, the one-eyed Kandake burying the head
  of Augustus under a temple doorsill and getting her treaty on Samos, the
  Periplus written down port by port, Ezana's Cross and the fall of Meroe,
  Kaleb's Yemen lost to Abraha and then to Wahriz's eight convict ships, the
  hijra to the king in whose land no one is wronged, Badhan's province
  transferred by letter, the Nubian archers signing the Baqt at Dongola, and
  the 1950s of Tehran, Asmara and Sana'a. These events launch pressure
  against the realm that actually holds a region; they do not hand
  historical provinces across a map the player has already changed.
- Technology: three ladders (government, influence, military) bought with monarch
  points, EU4-style — keeping pace with the age is cheap, racing ahead costs +50% a
  level. Military tech is the biggest lever on the battlefield and unlocks new
  patterns of soldier (Tribal Levies → Professional Legions → … → Rifle Brigades and
  Armored Corps); armies remember what they were raised as, and you modernize them
  for gold when the art advances.
- **Every rung has a name, and the ladders sell ideas.** Each bookmark names its
  technology levels in the era's own vocabulary (167 BCE climbs from The Shepherd
  Slingers to The Royal Phalanx; 1948 from The Mandate Departments to The Planned
  Decade), and reaching a named rung unlocks **ideas of the age** — EU4's idea
  groups, catered to each chapter and each side of it. The Maccabees study the
  Zeal of Phinehas and, eventually, The Greek Art of War; the Seleucid king
  answers with The Royal Cities and The Seleucid Phalanx; the Fourth Philosophy
  faces the Flavian Method, the Keepers' Torah faces Justinian's Codex, and the
  People in Arms faces the Arab Legion — seventy groups across the nine
  chapters, three tiers each, bought with the ladder's own point, with locked
  cards that tell you exactly which rung opens them ("Unlocked at The Third
  Wall (8)") — and they are read where they are bought: the Ideas block sits
  directly under the Technology block on the same tab of the realm panel, in
  every chapter, so the card naming a rung and the ladder climbing toward it
  are one screen. The AI buys its side's curriculum on the same terms, and every
  playable side's mission tree grew two branches that assign it: master the
  era's named art, and take up its ideas.
- **The mission tree shows the roads not taken.** Every playable side's tree
  now carries the chapter's alternate-history forks as standing hypotheticals —
  eighty-two spectral medallions across the nine chapters naming the pages
  history never wrote (a Jewish king seated at Antioch, the coast subjugated,
  the eagle refused, the House that stood, the Levant without a Lebanon), each
  desc teaching exactly what state of the world makes those cards arrive, each
  paying a bonus on arrival. They complete off the same flags the fork cards
  themselves set, and they are counted apart — "2 of 7 accomplished · 1 of 6
  roads history never took" — because a hypothetical no campaign reaches is
  not a failure. And the fork cards themselves say so at the table: every
  event card that opens a road of the path tree is dealt wearing a dashed
  violet badge — "the road forks here" — whose tooltip asks the fork's own
  question, in singleplayer, on multiplayer guests' mirrored cards, and on
  the same card's page in the Compendium.
- **Accomplishments are claimed, not collected.** The mission tree used to run
  itself — read the world every month, decide you had done something, pay you,
  and tell you afterwards. Now a mission whose terms are met goes gold, says
  **Claim** under its name, and waits: nothing is banked and nothing is paid
  until you click it, the Missions tab wears a badge for what it owes you, and
  the terms have to still hold at the moment you click. Lose the province in
  April and March's accomplishment goes with it. Nothing holds a claim back
  but the terms themselves — bank two in one month if you have earned two.
  (The AI has no panel to click, so its chains go on banking on the calendar —
  the symmetry is the point: it earns exactly what you earn.)
- **Harder asks, and rewards you keep.** Every muster, purse, development and
  war-score bar in the game went up — twenty thousand men becomes twenty-eight
  thousand — and every mission modifier is now **permanent**: the manpower
  bonus, the discipline drill, the coinage. Point grants run 25–120 instead of
  a flat 25, talents and manpower doubled. What a chapter asks of a realm is
  now what the realm keeps. The descriptions were cut to the ask at the same
  time — a median of 196 characters down to 95, the essays moved off the
  tooltip where the Compendium already tells the story — and where a check
  counts something the desc prints the number the check asks for, so the two
  cannot drift.
- **The road not taken is X'd out, and the fork says which you chose.** A
  hypothetical is one road of one fork, and the roads of a fork are one
  question asked once. Watch the Temple burn and *The House That Stood* is
  struck through with an ✕ — with the branch hanging off it — and its tooltip
  names the road your campaign actually took. Under the tree, **The Forks**
  writes the whole either/or out: each question, the road taken with a check,
  the roads it cost struck through, and every answer still on the table while
  the question is open.
- **The thin trees made thick.** The lighter chapters caught up on forks,
  major decisions and conquest branches: Herod's Rise grew from two forks to
  five (Cleopatra's demand for the balsam groves of Jericho, the musters of
  Actium with the verdict read at Rhodes, and the old man in Babylon on the
  Hasmonean road), the war of the brothers from three to seven (the price of
  Petra coming due under a Roman survey, Crassus at the treasury doors on his
  way to Carrhae, and the sovereign kingdom's two Roman civil wars, now
  charted), and the Persian Gambit from four to seven (the Exilarchate under
  one crown or two houses, the caliph's categories renegotiated in the fitna,
  and the Other Israel — the first Israelite state ever positioned to repeal
  Justinian's statutes against the Keepers of Gerizim, or keep them running
  under a new seal). Thirteen expansion missions beside them, every target the
  era's own: the Decapolis grants, Jannaeus' coast, the twelve cities of Moab,
  the Ladder of Tyre, the King's Highway, the granary of Egypt, and the coast
  road out of the Samaritan hills.
- **The heavy chapters take their turn.** The Great Revolt, Bar Kokhba and 1948
  get the same pass: Menahem's royal robes and the granaries of Jerusalem
  (sealed under one ledger, or burned by the factions before Titus ever
  closes the ring), the Nasi's letters — iron or mercy, billed either way two
  winters later — and the letters east that Babylonia never got, the Altalena
  answered five years after the cannon, and the shilumim vote with the windows
  breaking. Beside them, the conquests the wars reached for: the cities that
  killed their Jews, the client king's Golan, Bar Kokhba's port and the
  Arabian legion's nest, the strip to Rafah and the Hebron hills Allon begged
  for.
- Eleven chapters spanning 931 BCE to 1948 CE, each with its own provincial,
  diplomatic or military decisions. The Struggle for Judaea combines the
  succession war and Herodian rise; old 40 BCE saves remain loadable.
- Formable nations: win the brothers' war as Hyrcanus or Aristobulus and restore
  Hasmonean Judaea; break Antigonus as Herod and proclaim the Kingdom of Judaea —
  the whole realm (map color, armies, wars, treaties, your own throne) takes the
  new banner, with a requirement checklist in the Decisions panel and a permanent
  founding bonus. Endgame crowns too: the Kingdom of Israel for a fully
  independent, stable Jewish realm that consolidates the historic heartland,
  not merely any victorious revolt,
  Jewish arc, the United Arab Republic through a victorious Arab campaign or
  the 1958 Egyptian-Syrian union, and the Roman Empire restored for a Heraclius
  who takes Ctesiphon.
- A living land: towns grow each January (markets, granaries, capitals and low
  autonomy help; war and unrest freeze it), and you can develop provinces with
  monarch points at prices that scale with size. Deeper diplomacy: monthly
  subsidies, guarantees of independence that pull you into your ward's defensive
  wars, and war reparations at the peace table.
- The map speaks each era's language: in 1948 the labels read Tel Aviv-Jaffa,
  Latrun, Amman, Cairo and Baghdad, and the modern cities carry modern
  populations — while the sim keeps its canonical ancient keys underneath.
- Provinces that are subdivisions of an ancient region in one bookmark become
  their own borders in another: 1948 splits the Levant into 28 modern
  districts and cells (Netanya, Ramallah, Beersheba, Dimona, Mitzpe Ramon,
  Eilat, Gaza's Khan Yunis and Rafah, the Galilee panhandle, Jordan's Azraq
  Badia, Iraq's Rutba desert…) over the very same land raster, redistributing
  — not inventing — their development. Every 1948 nation wears its real
  shape: Lebanon holds the Beqaa, Syria holds Qamishli and the Golan, Jordan
  reaches its eastern panhandle — and Israel's modern borders are actually
  formable: the greater verdict — From Dan to Eilat — requires marching the
  Arabah and holding Eilat, just as Operation Uvda did. The ancient eras keep
  the same honesty: Masada and Machaerus don't exist before Jannaeus builds
  them and never return after Rome razes them, Modi'in stands in 167 BCE as
  the rebels' home village, and Betar stands in 132 CE for the last stand. Empty land is real land now: every province sits on a habitation
  ladder (uninhabited → frontier → rural → town → urban), and a settlement
  project spends influence to raise a settleable province one rung — founding on
  the frontier so you can then develop what you founded. Only prosperity makes
  the final leap to a metropolis. And wasteland does not exist in 1948: the
  Sinai, the Syrian and Arabian deserts open as sovereign frontier — crossable,
  settleable, and brutal to campaign through — while the ancient eras keep
  their walls.
- Governments: monarchies crown heirs (and suffer regencies), republics vote
  every four years — Rome is a republic until the emperors, and 1948 Israel
  elects its head of government — theocracies never anoint a child, and tribal
  confederations field every tent's sons.
- The Ethnarchy of Judaea and Kingdom of Judaea can be formed after adopting
  their corresponding governments. Each has national ideas, founding rewards
  and an eleven-node mission tree. Formation preserves the chosen constitution,
  and both retain a route to the Kingdom of Israel. Priestly and republican
  settlements keep the existing Judaean or Hasmonean state identity.
- Armies wear their age on the map: antiquity's swallow-tailed standards, the
  lance ages' pennons, and squared modern brigade flags with rifle or tank
  glyphs — and modern armies march half again as fast and break fortress walls
  with artillery, while Bar Kokhba's war stays hill forts and patience.
- Armies know their age too: recruiting raises the era's actual pattern
  (Rifle Brigades in 1948, Drilled Spearmen in 66 CE — never "infantry"), and
  each generation carries doctrines that ride the battle dice: the shieldwall
  holds, professional drill presses assaults and sieges, lancers charge,
  muskets volley, and combined arms does it all. Equal ages cancel; a
  generation's edge is felt.
- The land wears its works: markets, granaries, walls, shrines and airfields
  appear as tiny glyphs on their provinces, fleets ride at anchor — and in
  1948 the Airfield building bases air wings that park as visible warplanes,
  rebase between your fields, and lend their +1 to the fire die over any
  friendly battle within two provinces. Fields that fall burn the wings on
  the ground.
- You can always sue for peace — every war, even the scripted fights to the
  death, hears your envoys: white peace when even, territory when winning,
  refusal when you're beaten. And scripted endings stopped gifting empires:
  the Terms from Antioch are now an offer you may accept (Judaea keeps the
  hills of the faith it holds — not half of occupied Syria) or refuse and
  fight on for everything.
- Nothing decides for you: every "the enemy concedes" ending in every era —
  Pompey's settlement, Rome suing after Beth Horon, Hadrian letting go,
  Persia returning the Cross — arrives as an event card you may accept or
  refuse, offered exactly once.
- The Mount stands bare after 70 CE — and Bar Kokhba's Judaea or the
  Persian-era Return can crown its mission chain by raising the Third
  Temple: hold Jerusalem rich and steady, spend 300 talents, and the House
  (and its wonder-star on the map, and its monthly yield) returns.
- The game tells you how to play it: every standard names three first moves,
  the campaign's signature system, its win/loss contract, and the first dated
  pressure; the contract and next danger clock stay pinned beside your armies.
  Event choices print their consequences instead of hiding them behind hover.
  H opens a one-page primer, winning enemies send ultimatums you may accept or
  refuse, and a battle going wrong has a Withdraw button — shattered, but
  marching. The full verification battery — 125 headless sim suites and 40
  Playwright browser suites — ships in `tools/tests/`.
- Armies can be stood down from the outliner when the treasury needs relief;
  troops demobilized in controlled home territory mostly return to manpower.
  Peace changes the event timeline too: later canonical battle phases retire
  instead of firing after their war has already ended.
- Coastal provinces can build shipyards and commission a five-berth merchant
  marine. Civilian hulls earn trade while their home port is controlled, open,
  and unblocked. (Since SPEC §292 the shipyard fits out merchant ships that
  are sent to the markets instead.) Future infrastructure stays out of earlier building lists
  until the required technology exists.
- The 1948 chapter no longer freezes at Rhodes: the armed armistice suppresses
  random border wars while the Arab League's 1950 joint-defense treaty builds
  a mutual guarantee web, rival staffs slow coordination, and threatened states
  turn their treasuries into peacetime forces. The 1955 arms agreement raises
  both Egyptian and Israeli readiness for the next war.
- Navies age like armies: hulls are laid down to the era's pattern —
  Penteconters through Trireme Squadrons to Destroyer Flotillas — hit harder
  each generation, and re-rig at anchor when the art advances. Fleets take
  admirals and wings take squadron commanders (both rolled like generals);
  fleets and air wings sit in the outliner beside your armies with counts,
  cargo, rearm clocks and hire buttons.
- Wings fly with their crews aboard, and they carry bombs: raid any hostile
  presence in range — thin an enemy host, soften walls you besiege, crack a
  garrison — then rearm for twelve days. Enemy fighters in range contest the
  sky (raids driven off, or downed). The raid plays out on the map: a plane
  in your colors sweeps the target, bombs blossom, smoke climbs — with
  engines, a falling whistle and the thump of bombs in the soundtrack.
- Every flag is a door: click a nation's chip anywhere — the ledger, a war
  overview, a battle window, a province panel, the outliner, another court's
  treaty rows — and that nation's panel opens read-only: their ruler and heir,
  purse and armies, technology and reforms, seated advisors, their whole web
  of treaties (walkable court to court), and how they feel about you. Your
  own flag in the corner of a foreign panel, or the topbar flag, brings you
  home.
- The realm divided: every playable crown seats two or three estates and court
  factions —
  Pharisees and Sadducees, Zealots and the peace party, Senate and legions,
  the Blues and Greens of the Hippodrome, the Coalition and the Revisionists
  of 1948 — each with an approval bar in the realm panel that drifts with the
  era's politics. Loyal estates (60–79) grant half their boon and devoted
  ones (80+) grant it in full; discontent estates (21–40) exact half their
  bane and hostile ones (20−) exact it in full. Estates at 35 or less send
  demand cards you may grant or refuse, and an appeasement lever pays an
  estate's price once a year. Scripted
  history moves the court: fire on the Altalena and the Revisionists remember;
  burn the list of the Forty-Five and the Sanhedrin does. Your politics only —
  the AI's courts stay offstage.
- The thin eras made thick: Herod's Rise, the Persian Gambit and 1948
  roughly double their scripted chains — the cisterns of Masada, Silo's
  winter and the basket-men at the caves; Benjamin of Tiberias, the ships
  for Carthage and the intercepted letter that benched Persia's best
  marshal; Spitfires over
  Tel Aviv, the roads from Lydda, the secret wire to Amman and the ballot
  under fire.
- Wars end honestly: objectives retire into a single settled line once the
  chapter's verdict is in, a freshly declared war refuses white peace for a
  year unless the aggressor is actually losing, and defying Persia over
  Jerusalem in 614 brings a punitive column to your border, not a paper war.
- The peace table stands beside the map, not over it: the terms card docks
  to the left with no dimming scrim, and the map itself negotiates — click
  a gold-pulsing occupied province to demand it (it burns solid gold in the
  deal), click again to strike it from the terms.
- **The realm has a character.** The game was already remembering what you
  chose — 165 narrative flags across seven eras — and reading almost none of
  it back. Four doctrine axes now do: the Wall and the Gate (zealous ←→
  accommodating), the Two Horizons (westward ←→ eastward), the Crown and the
  Council, the Sword and the Purse. They're computed from the choices you
  already made — raze Gerizim or spare it, the Law as a wall or a gate, Rome's
  friendship or the King of Kings' covenant — and shown as four needles in the
  realm panel, each tooltip listing the decisions that put them there. Only
  choices count: the flags every option of an event sets record that a thing
  happened, not what you picked, and they stay out.
- **Historical friends put quarrels down.** A grudge over taken land used to be
  permanent while you held it. Now it matures: every month the two courts are
  neither at war nor rivals, the wound closes a little — halfway for strangers,
  nearly all the way for pairs the era names historical friends, and once
  mended they will ally with you again *without* the land going back. Take
  Jerusalem back from Persia in 614 and Ctesiphon will hate you for it, and
  then, if you keep facing east and never name them an enemy, forgive you.
  Swing west and the old friendship lapses with the horizon it depended on. So
  "we choose not to rival them" is a real move: you can name up to two rivals
  for cheap claims and a martial dividend, and the price is that no wound
  between you will ever close.
- **A province rises for a reason.** Five kinds of rising instead of one:
  separatists under the old flag (read straight off the grudge book — the game
  already knew who lost that province), a named pretender who bleeds your
  legitimacy monthly and takes your throne if they hold the capital six months,
  religious risings for the altar, national risings that go over to a
  co-religionist neighbor, and peasants — the biggest hosts and the most
  brittle. Each can send a demands card: buy the province back from itself,
  marry the claim into the house, seal a writ of toleration.
- **And a rising can walk off the edge of the governed world.** Nobody governs
  the frontier at the rim — Gaetulia, Scythia, the Danakil — so nobody comes for
  a band that takes it. One that is still standing there two years later stops
  being a rising: the camp becomes a state, λῃσταί inland under an *archilestes*,
  πειραταί on a coast under an *archipirata* and three hulls, governed by the
  shortest constitution on the map (the men keep the chief who feeds them). Once
  a campaign, at most, and only out where there was nothing — rebels may sit in
  Carthage for eight years and found nothing at all.
- **The Road Not Taken** (Chronicle → second tab): your campaign set beside
  the record it was given. Every turning where this age chose otherwise — what
  the chronicles say, what you did — every scripted chapter that never got
  written because the world had changed, and the alternate worlds those choices
  opened, from the Eagle Refused to the Lines We Drew Ourselves. It needed no
  new authoring: every event already carried the historical course in the
  option its AI takes.
- **What kind of kingdom.** Winning a bookmark used to produce one state with
  one set of modifiers. Now the victory strand asks what you became: 66 CE's
  Second Kingdom becomes the Kingdom of the Altar, the Commonwealth of the
  Chamber, or a state Worth More Standing; the 614 Return becomes the east's
  western wall, a kingdom apart from both empires, or the one polity everybody
  finds it cheaper to deal with than to conquer. And the sandbox chapters that
  follow are addressed to that realm — a zealous crown is set to purifying the
  land, a conciliar one to governing rather than winning, and any realm sitting
  on land it took in war can be asked for the hardest objective in the game:
  mend that quarrel without giving the land back.
- **Offer your protection.** A client kingdom used to require a war — the peace
  table's knee-bending clause, or taking someone else's vassal off them. Now a
  sworn ally who is at most half your size and genuinely devoted to you can
  simply be asked to come under your wing: their court, army and laws stand,
  their tribute and their wars become yours, and because nobody was conquered
  it costs no infamy at all. They say yes on devotion alone if they adore you,
  and at a lower bar if they're much smaller or fighting a war they can't win.
  Ask and be refused, and they won't hear it again for five years.
- **…but a court has only so many envoys.** Every standing bond — alliance,
  guarantee, royal marriage, subsidy, client kingdom — occupies one seat of a
  realm's diplomatic establishment, and the establishment is small: four seats,
  plus what influence technology and a capable ruler add. Fill it and the next
  offer is refused, by you or by them; keep more than it can staff and the
  extra envoys are paid for monthly in influence while every court you owe
  nothing thinks less of you for the sprawl. Client kingdoms chafe on top of
  that: past three collars — the King of Kings' own client system is the
  measure — or once your clients together weigh half the realm, every one of
  them cools month by month toward a floor below what an incorporation needs.
  You can hold a wide client empire. You cannot swallow it. And a nation you
  freed at the peace table will not accept your collar for a generation: the
  gratitude liberation earns is real, and it is not a down payment.
- **Recognition, not alliance.** In 1948 no Arab capital will sign a military
  pact with Israel — not at the start, not after a warm decade, not after the
  treaty on the lawn. What is on offer instead is the thing that actually got
  signed: recognition. An exchange of letters ends the state of war between
  two courts, retires the era's rivalry, and forbids either from declaring war
  on the other while it stands — and obliges neither army to fight for the
  other. Tearing it up is possible and public: their opinion collapses,
  your own country marks you down for it, and only then is the road back to
  war open. Camp David's treaty and the Arava treaty of 1994 sign real ones.
- **The region's other histories.** The chain after the armistice used to be
  Israel's alone. Now the Ba'ath takes Damascus and Baghdad (and each state
  rebrands in place, down to Assad's Syria flying the hawk of the federation
  rather than Baghdad's three stars); Karameh makes the fedayeen a fact and
  Black September becomes an actual civil war in the kingdom, with a rebel
  host the Legion has to beat; Lebanon's war runs from the bus at Ain
  al-Rummaneh through the Syrian Deterrent Force taking the Beqaa, Litani,
  the 1982 invasion with real divisions on the northern border, the camps and
  their commission, and the withdrawal that invents the next adversary; and
  the age of wars between armies ends in the two uprisings, the sealed rooms
  of 1991, and the letters of 1993. Greece, meanwhile, finally flies its own
  modern flag in 1948 instead of the ancient laurel wreath.
- **A Hebrew name waits for people, not only for paperwork.** The victors'
  pens (names following integration) asked for a schoolhouse or a settlement.
  A Jewish pen now asks for both: full integration AND a Jewish community
  living in the town. The road to it is the campaign's own — the absorption
  of the great immigration into the frontier towns, or the choice to keep the
  newcomers on the coast and leave the map's names as the war left them.
- **Crises that brew.** Nothing in this game falls over in a month any more.
  A king who ages without naming an heir sets the court whispering; if he then
  dies heirless the question is open, the houses married into yours discover a
  sudden interest in your constitution, and — if nobody settles it — a
  pretender raises the old banner in the provinces and every marriage contract
  becomes a casus belli. The same clock runs under the books: late pay, then
  creditors at the door and your advisers walking out, then bankruptcy, which
  repudiates the debts, empties the chest and sends a quarter of the army
  home. Each era adds its own: 1948 has The Closed Sea (what a blockade does
  to a state that imports its war), 66 CE has The Factions in the City. The
  realm panel shows what is brewing, how hot it is, and exactly what it is
  costing you.
- **The pressure short of war.** In 1948 the Western powers do not raise
  punitive leagues — that is not what they did. A court that dislikes you
  closes its markets, and each closed market takes another bite out of your
  trade. A court that detests you AND has hulls at sea can blockade your
  coast: every port you hold earns half of everything — customs, markets,
  shipyards, the routes through the harbor — and the treasury starts falling
  toward the crisis clock. Both are public, both are reversible, and the Arab
  League's boycott of Israel is exactly this, played by the AI.
- **The arsenal is somebody else's.** Nothing in the 1948 theater builds its
  own tanks or aircraft: armor and air wings are imports, raised only under a
  weapons transfer agreement with an arsenal state — America, Russia, Britain,
  France, Czechoslovakia — signed at the supplier's regard and cut by cooling,
  war, or embargo (1967 is de Gaulle signing something). The Arab states open
  under the real treaty system; Israel opens under nobody and buys its way from
  Prague to Paris to Washington. The United States itself sits off the map but
  on the ledger: click its flag there and Truman's court opens like any other —
  courtable, embargo-capable, intrigue-able, unconquerable. And at the end of
  the French road, if you hold the deep Negev, something can rise at Dimona
  that the budget calls a textile factory.
- **…until the works are yours.** The other answer to an embargo is to build
  the thing yourself, and 1948 lets you: eight named programs, each opened by
  a rung of the military ladder and by whatever your shops delivered before
  it, each paid for in talents, martial points and years of a monthly
  development line on the ledger. The Uzi, the Shafrir, the Gabriel and the
  missile boats, the Nesher (the fighter the supplier was paid for and never
  delivered, built anyway), the Merkava, the Kfir, the Ofek — and the Lavi,
  which needs an aircraft industry *and* a tank industry, sits at the top of
  the ladder and the top of the budget, and can be abandoned mid-flight for
  Washington's gratitude, exactly as the Knesset abandoned it 12–11. A
  delivered work ends the import for **its own arm only**: your own fighter
  buys the sky and not the ground. Build both and you need no supplier at
  all — and other courts start signing weapons transfer agreements with
  *you*, at your regard, for a fee that lands in your treasury. Nasser's
  Helwan is on the same table, priced against Egypt's own books, and the AI
  closes a line the month its purse turns over, which is what happened.
- **The purse is somebody else's too.** The other thing the great powers
  signed was credits: in 1948 any court may petition Washington, Moscow,
  London or Paris for financial aid from the donor's own panel — granted at
  the donor's regard for you, sized to the donor's own purse (the American
  package is the deep one, which is the plain 1948 fact), and paid monthly
  for a year down the ordinary subsidy pipe. Asking leaves a mark, each
  donor hears one petition every thirty months, and a granted package runs
  its term whatever the friendship does after — only war or an embargo
  stops the checks. The AI petitions too, when it is poor: the British
  subvention that paid the Arab Legion emerges from the seeded book instead
  of being scripted. Israel's own road is the historical one — court Truman
  past the bar and the Export-Import credits of January '49 arrive on
  schedule, or mend two years of fences with London for a smaller purse.
- **No rifle brigades at Masada.** Every age now declares how far up the
  technology ladder it can climb: the ancient bookmarks stop at professional
  legions, 614 at thematic regulars, and only 1948 reaches rifle brigades and
  armored corps. Banking martial points no longer buys you a century.
- **A poor country stays poor.** A treasury holds about eighteen months of its
  own income; anything far past that drains away into palaces, walls and
  salaries. So minors no longer bank thousands for decades — and absorbing a
  client brings a quarter of its coffers, capped at a year of its income,
  instead of the whole chest.
- **The crown is new; the country is not.** Proclaiming a kingdom used to empty
  half your panel. Now a formed nation remembers what it was: the estates keep
  convening, the age keeps stating its objectives — and the crown brings its
  own payoff (coin, men, ministries and a modifier that says what this kingdom
  is FOR) plus a fresh mission chain addressed to the new identity.
- **The crown speaks in the age it was crowned in.** The Kingdom of Israel can
  be proclaimed in six of the nine chapters, and it used to read the same four
  missions in all of them. Those four are still the spine — settle the crown,
  muster the kingdom, hold the land of the twelve, build rather than merely
  hold — but each chapter now hangs three of its own off the crowning: finish
  the Seleucid throne and take Simon's harbours in 167 BCE; hold the Greek
  cities of the Jordan, bring Petra under the crown and get an answer out of
  Babylonia in 67; keep the balsam groves Cleopatra took and build the harbour
  Herod would have built in 40; take the procurators' coast, absorb the last
  Herodian's tetrarchy and endow a House that never burned in 66; unmake Aelia
  between the sea and the Jordan and raise the Third House in 132; raise the
  altar on the swept Mount, reach the Exilarchate and watch the southern road
  in 614. Eighteen in all — and because the Third House is now one of them,
  taking the greater crown no longer costs you the mission the chapter is
  about.
- **Playable on a phone, properly.** The handheld pass: one tools button in the
  topbar opens a sheet with the chronicle, the ledger, the primer, the quill
  and your saved campaigns — a phone could not previously save its own game,
  because those buttons are hidden at 390px and there is no keyboard to press
  C, L or H. The floating sound toggles moved into that sheet instead of
  sitting on top of the mapmode grid and every panel; the buttons you actually
  play with are thumb-sized; long values stack instead of running through their
  labels; the title screen's era card fits the screen; and in landscape the
  panels become a full-height side panel so the map keeps half the screen.
- **A client keeps no war of its own.** Take a court as a client and the wars
  it was fighting for its old master end with the collar: status quo on its
  fronts and a truce, the way the collar already settled a quarrel with the
  lord itself. Agrippa's kingdom, won at the table in the middle of the Great
  Revolt, no longer stands in the field against an empire you have just signed
  peace with — and your own realm inherits none of its quarrels, because a
  client that cannot start a war cannot hand you one either. A crown a king is
  already fighting for is still his own to win: what ends is what he was
  carrying for somebody else.
- **The mission tree is a ladder of difficulty.** It used to be a hand-drawn
  grid paced by a stopwatch: one accomplishment a month, then two months of
  rest, with a line in the panel explaining that your realm was consolidating.
  Now every objective is priced by asking its own victory condition against a
  realm grown a twelfth at a time — eleven thousand men, a war score of forty,
  the Queen's nine years of peace — and it sits as far down the tree as the
  answer says, one below anything it depends on. Nothing rests any more: what
  spaces your accomplishments out is that the next thing down the tree is
  harder, which is the only honest reason for a gap.
- **Three Roman governments, when there were three.** The rival banner used to
  be singular, so the third century could show Palmyra or the Gallic empire but
  never both — and the Gallic empire, fourteen years of consuls and coinage
  from the Antonine Wall to the Pyrenees, lost the toss. There is a second
  banner now, and four more civil wars on the map with it: Postumus' Gaul
  beside Zenobia's east, the two legions at Mogontiacum whose plan needed a
  frozen Rhine, Magnus Maximus' five recognized years in the west, and the
  court Arbogast raised in Italy — each with a verdict of its own, two of them
  decided by the weather, the way the sources say they were.
- **The record is likely, not certain.** A civil war used to end the way the
  chronicles ended it, on the month they ended it, in every campaign ever
  played. Now the pivots are drawn: the record is the likelier road, the war
  you actually watched being fought bends the odds, and nothing is ever a
  promise in either direction. Sometimes the siege of Mecca fails and the
  caliphate passes to the house of Zubayr; sometimes the Colline Gate holds
  and there are no proscription lists; sometimes the Gallic councils vote the
  other way and the Rhine becomes a border. Where a chapter's next forty cards
  are written for one man's victory, what is drawn is the price of it instead
  — the oath after the First Fitna is bargained for rather than acclaimed, and
  the peninsula is enrolled on Italy's terms rather than Rome's. Twenty-one
  more foreign courts' pivots draw at their own weights, from the Seleucid
  succession to Baghdad's coups. **And none of it is announced.** No badge, no
  odds in the Compendium, no percentages in a tooltip, and no entry in the
  chronicle for the road the world did not take: one card arrives, written for
  the world that happened.
- **Every civil war is a country now.** A civil war used to be a ruler swap and
  a modifier: Caesar crossed the Rubicon and the map showed one Rome, the First
  and Second Fitnas were −10% income on one undivided caliphate, Italy raised
  its own senate and its own coinage and the map showed Roman Italy, and the
  Judaean civil war of the nineties — six years, a Seleucid king invited in by
  Judaeans, eight hundred crosses — was a hidden flag. Ten more of them are on
  the map: Pompey's Republic in the East and the Liberators after him, Labienus
  ruling Roman Asia for Parthia, the confederacy at Italica and Sulla's landing
  at Brundisium, the empire of the Gauls on the Rhine, Mu'awiya's Damascus and
  Ibn al-Zubayr's Mecca, the Imamate in the Yemeni mountains — each a real
  court with its own colour, treasury, armies and war, raised by the card that
  raises the claim and folded back by the card that settles it. Only what the
  parent still holds ever goes over, so a Judaea that has taken the coast keeps
  it, and both roads on a card raise the claimant: what you choose is what your
  court does about a civil war, not whether there is one. Jannaeus' war is the
  sectarian one and is not a court at all — the hill country simply rises,
  under hosts you have to beat or outlive.
- **Ships in one harbour can be one fleet.** New hulls join the idle squadron of
  their own pattern, so a re-rigged yard, a squadron sailed in from another
  port and a fleet with an admiral used to sit at one anchor as three commands
  you had to move three times. The fleet row now carries the armies' merge
  button: every other squadron of ours at that anchor comes under one command,
  the cargo and the better admiral come with it, and the merged line fights at
  its oldest pattern.
- **Nobody else had a court.** Every foreign power was a treasury, an army and an
  opinion score, and the only bad thing that ever happened to one was you. Now
  every court on the map convenes: two or three parties by constitution (a
  monarchy has the King's Men, the Great Houses and the Soldiers; a republic the
  Senate, the People and the Legions), drifting on the same rules your own
  estates drift on — whether the army is paid, whether the war is going, what was
  lost this year, whose boot is on which province. And when a court spends long
  enough on the floor it does something: reverses its policy, deposes whoever is
  on the throne, loses a province to a neighbour, or comes apart into civil war.
  It is chronicled, it reaches you as news from abroad, and you did not cause it.
- **You can interfere in anyone's politics.** Three operations, priced in
  influence and gold, aimed at a named party at a named foreign court. Pay into
  it and they warm to you. Pay against it and — because a court's own pressure
  clock counts the parties on the floor — a decade of your money is a policy
  reversed, then a ruler removed, then a province gone, then a civil war you
  arranged. A third of the time the letters are read at the other end, and then
  it is public and expensive. Or back a claimant outright and open their
  succession. This is the period's own diplomacy: the Pharisees invited
  Demetrius, Antipater ran Hyrcanus, Herod bought a Senate — all of it was in
  the game as scripted cards you watched, and none of it was a verb you had.
- **Institutions, and a geography of being behind.** Thirteen ways of running a
  state — the polis, coined money, the standing army, the Greek chancery, Roman
  law, the established faith, the codex, the diwan, gunpowder, industry, a
  general staff, total mobilization, the national idea — each born in a real
  place in a real year, spreading province by province and along the trade
  routes. Every one alive in the world that your realm has not taken up makes
  every level of every technology ladder dearer. Embracing costs, moves your
  estates, and buys you nothing except that you stop paying the surcharge.
  **And the Hellenizer quarrel finally has teeth**: the Greek chancery stops at
  the edge of the Jewish hill country and will not cross it, so a Hasmonean
  Judaea is structurally behind until it either schools its own provinces or
  takes the Greek coast — which is exactly how the Hasmoneans stopped being
  behind, and nobody had to write it as an event.
- **The estates have ground under them.** The Pharisees used to stand at 62
  everywhere at once. Now every party has a strength in every province, read off
  what the province is — town or country, coast or hills, its faith against its
  ruler's, a trade stop, a fort, a holy site. It decides how much each estate's
  mood is actually worth at your court, it puts a named party in the unrest
  breakdown ("the Hellenizers hold this ground, and they are furious"), and it
  has its own mapmode. The point: **take the Greek coast and the Hellenizers go
  from 5% of your realm's political ground to 33% of it**, whether or not they
  like you. Conquest became an act of domestic politics.
- **Am I winning.** A standing table ranks every court of the age by
  development, income, army, technology and the clients that answer to it. The
  realm panel prints where you sit. A small court now wants a wider margin
  before it starts a war with a great one, and the powers everybody has heard of
  are the ones your agents can reach without a shared border.
- **The age itself changes.** Four ages, with boundaries at the years the rule
  changed rather than the years a textbook starts a chapter: Pompey's settlement
  in 63 BCE, the conquest in 640, Berlin in 1878. In the Age of Kingdoms a
  client kingdom is a status a house holds for two centuries. In the Age of
  Provinces it is a waiting room — pressure builds every month you stay one, and
  your overlord eventually rules your land directly whether you consent or not.
  Being large, being devoted, or fighting their war beside them slows it; being
  small hurries it. Herod died a king and his son's country became a prefecture,
  and now that is a rule rather than a script.
- **The hope, the office and the ascents.** A messianic expectation that pays
  real manpower and morale while it runs and takes your legitimacy apart on the
  first setback — the only system here where success is dangerous. The High
  Priesthood as an office with an occupant, seated from one of the parties at
  your court, paying you legitimacy while the two of you agree and costing it
  while you do not, and worse than either while it stands empty. And the ascents
  as a line in the ledger: three festivals a year and the half-shekel from every
  community in the world, paying more while the country is expecting something
  and very nearly stopping the month a war closes the roads.
- **The years, and the eye.** Weather stopped being a coin. A climate cycle
  wanders between drought and abundance over about a generation and bends the
  odds on harvests and failed rains in both directions — and because it is
  computed from the date and the campaign's seed, two players on one seed get
  the same decade of drought. Meanwhile the great powers notice you in
  proportion to what you have actually taken from them: hold enough of somebody
  else's empire and foreign courts start moving against you on a thinner margin
  than they would otherwise accept. A campaign that conquers nothing is never
  noticed at all.
- **Two roads the chapters did not have.** The Maccabean chapter had forty
  cards about refusing the Greek way of doing things and none about taking it —
  so there is now a Greek Jerusalem: petition the charter, argue about where a
  Jew who is also a citizen stops, watch the purists walk out to camps in the
  wilderness, and end up with the wealthiest Jewish state that ever existed and
  the least sure what it is. It is gated on the Hellenizers being strong AND the
  Greek chancery actually embraced, because before institutions existed this
  branch could only have been flavour. And 1948 gets the decade it was missing:
  the gates, the ma'abarot, the money from Germany, and the bill in 1959 — the
  population doubling in under four years, with nowhere to put anyone and no
  money, which is the largest thing the state did in its first decade and was
  previously one line about schoolhouses.
- **Write to the dispersion.** The Diaspora used to be one row in a panel with a
  bar on it. It is thirty-seven communities now — Alexandria, Babylon,
  Nehardea, Antioch, Cyrene, Rome, the House of Adiabene, the temple at
  Leontopolis, and the sea's whole western half besides: Smyrna and Tarsus,
  Athens and the Kinsmen at Sparta, Rhodes and Crete, Campania and Sicily,
  Carthage, Tripoli and Constantine, Sepharad, Marseille and the farthest west
  at Volubilis — and you reach them by clicking the province they live in. Ask
  for letters (what a congregation at the centre of an empire hears before the
  provinces do), for silver, for a word with their patrons, or for their sons.
  What you can ask depends on how big they are, how they regard your crown, and
  whether their empire is watching. **Every one of them is a hostage**: each
  request can be intercepted, and when it is, the reprisal falls on them and
  they remember whose asking caused it. Alexandria's community ends in 117 with
  the Kitos War and Babylon's outlasts everything, so where your friends are
  changes across a long campaign — the Aegean deportations of 1944 and the
  expulsions of 1306-1541 mean the 1948 map draws half that sea as memory,
  hatched where Sepharad and Sicily and Rhodes once answered, while the
  Maghreb's windows close on their own dates (Tripoli 1952, Constantine 1962,
  Tunis 1967) and Morocco's never quite does. And the dispersion reaches past
  the map's own edge: London (from the Resettlement of 1656) and the Jews of
  America — the largest community there has ever been, seated on Truman's
  off-map court — are written to from their host's own panel, where a foreign
  court's Abroad tab now lists every community under its flag. Their sons
  answer on day one in 1948, because Machal did; Attlee's Britain lists
  Tripoli beside London, because the British Military Administration really
  held it.
- **Idumea has its own gods.** Hyrcanus' famous offer to the conquered south —
  the covenant or the road, kinship instead of tribute — used to convert a
  country the map had already drawn as Jewish, because the atlas is painted for
  66 CE and by then it had been Jewish for a century and a half. In the
  Maccabean chapter Adora and Hebron now swear by Qos, whose name is half the
  Idumean names on the Marisa ostraca and stands at the head of Herod's family
  tree, and a foreign altar under a Jewish crown costs what a foreign altar
  costs: a standing +3 unrest in each, from the day you take the south until
  the day you do something about it. Take the covenant and the people convert,
  not the paint — they become Jews of Idumean stock, which is exactly how an
  Idumean house ends up on the throne three generations later — and the
  standing 3 becomes a 1 that expires. Leave them tributaries and you keep the
  double assessment and the unrest together, forever. It bites at the peace
  table too: the Terms from Antioch return everything that is not of the faith,
  so an Idumea you took but never converted goes back to Antioch with the rest
  of the occupied towns — unless your own missionaries got there first.
- The sound of the age, synthesized from nothing (no audio files): parchment
  and chimes for events, clashing steel for battles, horns for war and bells
  for good news — under a sweeping generative score. A warm string pad
  strides through slow chord progressions (peace in Adonai Malakh, the
  majestic synagogue mode; war in Freygish), a heroic refrain returns on the
  quiet stretches and hardens as the fighting does, and harp arpeggios carry
  the bars between. Each chapter keeps its own lead voice — kinnor plucks
  and a soft horn in antiquity, a breathing reed in the middle ages, a horn
  ensemble in 1948, where Hava Nagila itself takes a turn as the refrain.
  Speaker and note buttons (bottom-left) mute the lot or just the music;
  both choices persist.
- **The mission tree stays on the board.** Two ways it used to vanish from a
  campaign still being played. Winning your chapter emptied it — even though
  the verdict deliberately leaves the campaign running, and the sim went on
  quietly completing missions and toasting you for a tree no longer on any
  screen. And proclaiming a crown that carries no chain of its own — Herod's
  Kingdom of Judaea, Jordan's United Arab Republic, Byzantium's restored Rome
  — took the tree with it, because the era's chain was filed under the name
  the proclamation had just retired. The tree now leaves the panel when the
  realm does, and a new crown that brings no chain keeps the one you were
  already working, accomplishments and all.
- **The Rising Against Gallus, 351 CE.** A ninth chapter, and the only one
  whose antagonist has no army. In the spring of 351 Constantius II went west
  with the field army to fight a usurper, left the East to a twenty-five-year-
  old cousin, and lost fifty thousand Roman soldiers to other Roman soldiers at
  Mursa in September; Shapur II was over the border every summer. In the middle
  of that window a garrison at Diocaesarea — Sepphoris — was disarmed in the
  night and a man named Patricius was raised up, and the whole affair lasted one
  season and got a sentence and a half in Ammianus. You get three towns, a chest
  of stolen weapons, no government at all, and thirty months before the Empire
  is free again. The Patriarch of the Jews lives three miles down the shore in
  the Empire's own city and has everything to lose; the real enemy is the fourth
  century itself, running as a conversion curve that no battle touches and that
  dips only for the twenty months Julian reopens the temples and offers to
  rebuild the Temple. Six forks — what the man is called, whether the Patriarch
  answers, who keeps the calendar after Hillel's tables exist, what to do about
  the Emperor's offer, what terms the bishops get, and who fills the
  patriarchate when Constantinople stops — and a victory condition that counts
  the provinces still keeping the Torah in 400 rather than the provinces held.
  The court is seated as **Galilee**, at Diocaesarea, under a standard of its
  own: the zodiac roundel of the synagogue floors at Hammat Tiberias, Beth
  Alpha and Sepphoris, on the light blue of the lake. The Keepers' chapter
  dresses the same court the same way — Judaea was struck off the map in 135,
  and a chapter that renames a country should not still be flying the other
  one's menorah. A Galilee that fights its way to Jerusalem may proclaim the
  **Kingdom of Israel** like the risings of 66, 132 and 614: the chapter plays
  the House of David road, so it can seat the king that crown asks for.

- **What stands on the ground.** The game has had buildings since the first
  slice and no way to look at them: the only door into a province's works was
  the panel, and the panel refused to open for any province you did not both own
  and control. So you could not see where Egypt kept its runways or which of
  Rome's harbors was a working shipyard, and your own thirty provinces were a
  memory test one click deep. There is now a **structures** mapmode. It paints
  each province for the *kind* of work that speaks for it — a wonder, an
  airfield, a shipyard, a fortification, a market, a granary, a shrine, in that
  order of rank — shades it for how many works stand, and stripes it in
  scaffolding gold, pulsing, wherever something is going up. Fortresses count
  even where no build order raised them, which is how Masada gets on the map,
  and the great works count and are read live: Jerusalem is painted for the
  Temple in 167 BCE, falls back to its citadel in 1948, and lights up again for
  any chapter that rebuilds it. The panel now answers for anybody's ground, so
  every colour on the map can be looked up. One thing the mode makes plain that
  nobody had noticed: an AI court never builds a market, a granary, a wall or a
  shrine all campaign — only shipyards and airfields.

- **The terms of the table.** The multiplayer host screen decided three things —
  chapter, throne, seating — and the code decided everything else on the table's
  behalf. One of those decisions was a bug: the start screen has offered a
  Normal/Veteran dial for a long time and the host screen never did, so *every*
  campaign anyone had ever hosted quietly played on Normal, however hard the
  host wanted it. The panel now has a **table** section with that dial and three
  house rules: whether a guest may work the clock or the host keeps it, whether
  the world waits while somebody reads a dispatch at another chair or the months
  turn anyway, and whether a player dropping stops the world. Every default is
  the game exactly as it was, so a solo campaign and an old save notice nothing.
  The host keeping the clock is refused where a guest's order actually arrives
  rather than hidden on their screen — a guest applies pause and speed to its
  own mirror before the host hears about it, so a hidden control would be a key
  that half-works. And a guest is shown the terms before it sits down, printing
  only what the host has moved off the default.

- **What we have under arms.** The realm panel's Defense tab — the Host, before
  §245 gave it one name in every century — was three numbers and two read-only
  cards. Everything else a commander wants to know could only be got one army
  at a time by clicking each host in the outliner: where the fleet is, how many
  wings are up, who has no general, what is still armed to the pattern before
  last. One question was answerable nowhere at all — whether anything is **out
  of supply**, which is the single condition that costs men every month it goes
  unnoticed; the sim had always been able to answer it and nothing on screen
  ever asked. The tab now opens
  with the whole host in five lines, each of which hides itself when it has
  nothing to say, so a Maccabean realm with no navy and no air force sees the
  block vanish rather than read four zeroes. And it carries three levers the
  outliner cannot: **refit the host** and **refit the fleet**, re-equipping
  everything that can be in one order, and **commission commanders**, filling
  every empty command the martial points will pay for. All three are armed on
  the first tap and paid on the second, with the bill named both times. The
  third is there because the first two are not: nothing is obsolete at a
  chapter's start date, so a block with only the refits had no buttons at all
  on the screen a player opens first. It starts disabled — every chapter opens
  with an empty martial pool — and says what it is and what a commission costs
  until the crown can afford one.

- **What wants orders.** The Defense tab could tell you *Without a general: 2 of
  6* and give you no way to do anything about it — the counts named no host, and
  the bulk levers spent on everything at once or nothing. Between reading a
  number and emptying the treasury there was nothing, though every other tab has
  had the middle all along: Faith seats a High Priest from named candidates,
  Court hires named advisors, each a card with a button. The army now has the
  same list. One card per command that wants something — an army under nobody, a
  fleet on an old rig, a host cut off from supply — carrying the orders that
  answer it and the price of each. It is a to-do list rather than a roster, so a
  realm in good order sees nothing at all, and the list shrinks as you work
  through it. Orders you cannot afford are shown greyed with the arithmetic in
  the tooltip, because deciding what to save for needs the price.

- **Borders that are lines, and ground under the paint.** The map's borders
  were a one-texel test on the province raster — a hard eight-pixel staircase
  at the closest zoom, dotted fragments at the farthest, and no line at all on
  the shoreline. They now come from a distance field built once per map
  profile: anti-aliased at every zoom, one width when the map is far and
  another when it fills the screen, the shore inked, the selection rim soft.
  The relief plane is sixteen bits (it terraced at eight) and lit twice, with
  valleys in shadow; and a nation's colour is no longer a flat slab — the
  terrain's own hue and brightness tint it and every province carries a shade
  of its own, so a red held on desert and a red held on farmland differ. The
  modes whose colour is the data keep their ramps clean.

- **A group marches on a click.** Shift-click the armies — banners on the map
  or rows in the outliner; on a phone, the group toggle stands in for the key
  — then click a province: every army in the group marches there by its own
  road, and the group stays selected for the next order. One army selected
  keeps the old reading, click to inspect and right-click to move. The
  outliner's roster is sorted largest first, and every row says what the
  column is made of: each arm's face and regiment count under the name, so a
  mixed host reads as one at a glance.

- **A client goes free from its lord's wars.** Throw Off the Yoke was refused
  for as long as the court stood in any war — and Agrippa's kingdom opens the
  Great Revolt on Rome's side, so it was refused for the whole chapter. The
  rising now leaves the lord's wars at status quo, truced to the side it
  faced, and is barred only by a war of the court's own. The Agrippa card
  takes the same road instead of leaving the kingdom at war with Rome and
  beside Rome at once. And a human client no longer holds up its lord's war:
  where the lord stands on the same side, the lord signs, the client keeps
  what its own standards hold, and is told.

- **Rome makes a province of what it holds.** Once the Temple has burned and
  Rome holds Jerusalem, a card of Rome's enters every Judaean province the
  legions hold in the census — Roman ground now, mid-war, no longer yours to
  win back at the table — while what still flies the standard is still yours
  to fight for. And when Masada falls the war closes by the sword: Rome keeps
  what it holds, a Judaea of the hills keeps what it held, and a Judaea with
  nothing left is stood down under IVDAEA CAPTA.

- **The decades a player actually plays.** The rule that every roomy decade
  carries two dated cards was only ever checked to each chapter's generation
  horizon — which is not where a chapter ends. Eight of the twelve run past
  it, and measured over the span a player can really reach, ten decades were
  thin and one was empty: the 40 BCE chapter had nothing at all between the
  Passover crush of 48 CE and the spring of 66. Three new packages fill them —
  the road to the Revolt on both of its roads (Pilate's aqueduct, the gilded
  shields, the man at Gerizim, the torn scroll, Felix, the dagger-men, the
  prophet on the Mount of Olives, whose city Caesarea is, and eighteen thousand
  masons paid off three years early), the Persian century in Yehud (the great
  army's grain, a governor's seal with a woman's name on it, and the two
  letters Ezra preserves), and the Augustan decades (a harbour where the sea
  gave no bay, a thousand priests taught masonry, and the sentence a client
  earns for crossing a border without leave). Four more cards fill the last
  thin decades of the Iron Age chapters.

- **A client does not sign, and a client is not left behind.** You could make
  peace with a crown and keep fighting its clients, and make peace with a
  client and keep fighting its lord. A separate peace is now made with a party
  — the court that signs and every client standing beside it — and a party
  that covers the whole enemy side is the congress, not a corridor. A client
  pulled into its lord's war has no peace table at all: its lord signs. What it
  has is the petition, in the war panel — influence spent to put one more voice
  in the lord's council, up to four standing at once, each one lowering the war
  score and the months that council will settle at.

- **Judah may end the split.** The Iron Age chapters open on the morning the
  kingdom comes apart at Shechem and gave Judah two hundred years of being the
  smaller half with no way to stop being it: beat Israel and you had a bigger
  Judah and nothing else. Judah can now proclaim **All Israel** — the crown the
  elders came to Shechem to make and did not — once the northern kingdom is
  finished and Samaria, Shechem, the valley, the Galilee and Panion are held.
  It is not the Kingdom of Israel the later chapters form: that crown is the
  Second Temple endgame and wears a faith this age has not reached. This one
  keeps the age's own, flies Ezekiel's two sticks joined instead of the
  hexagram, and on the day it is proclaimed it writes every Israelite district
  the crown holds into its rolls — held that morning, owned that afternoon —
  with a mission tree of its own for the things neither half could ask: one
  altar, a coast, and a succession nobody contested.

- **When an empire falls, the map says so.** "Babylon falls" did not make
  Babylon fall: the card applied a −65% modifier to the dead empire and a +25%
  one to the live one, and Babylon kept all fifty-one of its provinces and went
  on governing them. Damascus was plainer — its own chronicle line says the
  city "becomes three Assyrian provinces" and the three of them stayed
  Aramaean for ever. Aram, Lydia, Assyria (in two stages, because 612 did not
  end it and 605 did), Babylon, the Ptolemies and the Goths now actually end,
  and their ground actually changes hands. Egypt is made a satrapy instead of
  deleted, because it revolts again sixty years later. What a card can never do
  is take a province off anybody but the named loser — so the ground you
  conquered stays yours — or confiscate the court the player is sitting in.

- **The Greek world was never one country.** A tag called "Greece" held
  Corinth, Athens, Sparta, Gortyn and Rhodes as a single state in 732 BCE — and
  Syracuse, Tarentum and Rhegium with them. In 167 it also held Thessalonica,
  which is Macedon, along with Nicaea, Ancyra and Smyrna. Fourteen courts now
  stand where the blob did: Macedon, Athens, Sparta, Corinth, the Achaean
  League, Rhodes, Crete, Syracuse, Tarentum, Cyrene, the Milesian colonies,
  Pergamon, Bithynia and Galatia, each wearing what it actually struck — the
  owl, the lambda, the Vergina sun, the rose, the labyrinth, the silphium, the
  torc. The Iron Age and Maccabean boards went from 27, 20 and 54 courts to 35,
  31 and 57, and "Greece" is now what it should be: modern Greece, in 1948.

- **Starting a game no longer stalls.** The freeze was `computeGeometry`
  walking the whole 46-megapixel province atlas on the main thread — 2.5
  seconds on a busy raster — to derive neighbours, areas, centroids and
  bounds. The walk is now run-length rather than per-pixel: a real cell is
  about 333 pixels across, so each row is encoded as runs once and the
  arithmetic that ran 46 million times runs once per run, with the adjacency
  kept in a 173 KB bitmap instead of a Set-add at every border pixel. 650 ms,
  down from 2495. And a profile already computed is remembered, so browsing
  the bookmark list and starting a chapter twice pays for the walk once.

- **The west had its own powers.** The Iron Age boards ran from the Nile to
  the Zagros and left Italy, Iberia and the islands as unclaimed waste — in
  the centuries when Tartessos was the richest thing west of Tyre and Sardinia
  had built seven thousand stone towers. Etruria, Tartessos, the Iberians,
  Sardinia and the Celtiberians now hold their own ground, wearing the fasces,
  a warrior stele, the falcata and a nuraghe. Rome joins them in 597 only:
  931 and 732 had already called it villages sharing a market, and those
  boards keep their judgement. Court counts went 19, 35 and 31 to 24, 40
  and 37.

## Architecture

See `SPEC.md`. `main.js` is the boot/frame loop; `js/map/` rendering; `js/sim/` DOM-free
simulation; `js/ui/` chrome; `js/data/` defines, map data, and the 66 CE scenario.

