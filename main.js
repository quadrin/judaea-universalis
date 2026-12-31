// Judaea Universalis — boot & frame loop. This file is the authoritative consumer of
// every cross-module API (see SPEC.md §10). Modules must load unmodified under it.
import { initAppSupport } from './js/ui/install.js';
import { createBootProgress } from './js/ui/boot_progress.js';
import { DEFINES } from './js/data/defines.js';
import { MAP_DATA, validateMapData } from './js/data/map_data.js';
import { buildProvinceMapping, mapProfileKey } from './js/data/map_profile.js';
import { ERAS, PLAYABLE_ERAS } from './js/data/compendium.js';
import { entryFork } from './js/data/chapter_paths.js';
import { bus } from './js/core/bus.js';
import { initRenderer } from './js/map/renderer.js';
import { createCamera } from './js/map/camera.js';
import { computeGeometry } from './js/map/geometry.js';
import { computeMapmodeColors } from './js/map/mapmodes.js';
import { createOverlay } from './js/map/overlay.js';
import { createLabels } from './js/map/labels.js';
import {
  initGame, makeCtx, gameActions, reviveGame, reconcileGameProvinces, SAVE_VERSION,
} from './js/sim/init.js';
import { tickDay } from './js/sim/tick.js';
import { tagDef } from './js/sim/military.js';
import { monthlyCourtPlans } from './js/sim/court_plans.js';
import { initUI } from './js/ui/ui.js';
import { initSound } from './js/ui/sound.js';
import { getSetting } from './js/ui/settings.js';
import { createLobby } from './js/ui/lobby.js';
import {
  remapGuestChairs, resolveSnapshotChair, restoreHostChair, runUnderChair,
} from './js/net/mp_state.js';
import {
  isCloudOn, cloudEndpoint, cloudHealth, untrustedEndpoint, trustLinkEndpoint,
  playerKey, setPlayerKey, prettyKey, normalizeKey,
  cloudListSaves, cloudGetSave, cloudPutSave, cloudDeleteSave,
} from './js/net/cloud.js';
import {
  shelfPut, shelfGet, shelfList, shelfDelete, shelfIsFallback,
  requestPersistence, storageEstimate,
} from './js/core/shelf.js';

async function boot() {
  // The loading bar (SPEC §319): the files are in; the boot's own steps follow.
  const progress = createBootProgress();
  progress.step('setup');
  await progress.paint();
  const issues = validateMapData();
  if (issues.length) console.warn('[map-data] validation issues:', issues);

  const canvas = document.getElementById('map-canvas');
  const overlayCanvas = document.getElementById('overlay-canvas');
  const labelsEl = document.getElementById('labels-layer');
  const container = document.getElementById('map-container');

  const renderer = await initRenderer(canvas, MAP_DATA, DEFINES, { progress });
  progress.step('borders');
  await progress.paint();
  let provinceMap = buildProvinceMapping(MAP_DATA, null);
  renderer.setProvinceMapping(provinceMap);
  progress.step('ui');
  await progress.paint();
  // geom starts EMPTY and is filled by the first applyMapProfile, which every
  // path into a campaign runs before anything reads it (startGame calls it on
  // its first line). It used to be computed here as well, and that pass was
  // dead on arrival: profileKey starts '' while any bookmark keys to at
  // least '||', so the early-return below cannot hit on the first call and the
  // result was always recomputed and thrown away. Two full W×H passes plus an
  // open-sea flood fill — 25.0M texels at the §160 frame — on every boot, for
  // a value nothing had yet looked at.
  //
  // Safe because the object identity is what the readers captured, not its
  // contents: overlay and labels take `geom` at construction and both bail
  // before touching it until a game exists (overlay.js `if (!game) return`,
  // labels.js `if (ctx && ctx.game && camera)`), and applyMapProfile fills
  // this same object with Object.assign rather than replacing it.
  const geom = {};
  let profileKey = '';
  // SPEC §279. `computeGeometry` walks the whole 46-megapixel atlas, and it is
  // the stall a player feels when a game starts. It is also pure: the same
  // raster and the same mapping give the same answer, and nothing downstream
  // writes to what it returns. So a profile already computed is remembered —
  // browsing the bookmark list and starting a chapter twice now pays for the
  // walk once. Bounded, because each entry holds a Set per province and there
  // is no reason to keep every profile a long session touches.
  const GEOM_CACHE_MAX = 6;
  const geomCache = new Map();
  function applyMapProfile(bookmark) {
    // The key covers all three profile levers: two eras with the same active
    // list can still merge different base cells (SPEC §47), and an era that
    // draws its own province borders (SPEC §271) cannot share a raster with
    // one that does not.
    const nextKey = mapProfileKey(bookmark);
    if (nextKey === profileKey) return provinceMap;
    provinceMap = buildProvinceMapping(MAP_DATA, bookmark);
    // The raster first, then the mapping over it: the drawn borders change
    // idArray in place (or restore the atlas raster for a chapter without
    // them), and setProvinceMapping re-derives the border field over whatever
    // raster stands. A chapter whose rings match the last raster's costs
    // nothing here.
    renderer.setMapRegions((bookmark && bookmark.mapRegions) || null);
    renderer.setProvinceMapping(provinceMap);
    let computed = geomCache.get(nextKey);
    if (computed) {
      // Touch it, so the least recently used profile is the one evicted.
      geomCache.delete(nextKey);
    } else {
      computed = computeGeometry(renderer.idArray, MAP_DATA, provinceMap);
      while (geomCache.size >= GEOM_CACHE_MAX) geomCache.delete(geomCache.keys().next().value);
    }
    geomCache.set(nextKey, computed);
    // `geom` is the object every consumer already holds a reference to, so the
    // result is copied into it rather than swapped for it.
    Object.assign(geom, computed);
    profileKey = nextKey;
    return provinceMap;
  }
  const camera = createCamera(container, MAP_DATA);
  const overlay = createOverlay(overlayCanvas, geom, MAP_DATA, DEFINES);
  const labels = createLabels(labelsEl, MAP_DATA, geom);

  const staticCtx = { DEFINES, MAP_DATA, geom, bus, renderer, camera, overlay, labels, onMainMenu: returnToMainMenu };
  window._camera = camera; // debug/test handle
  window._overlay = overlay; // its ships() says where each hull was drawn (SPEC §290)
  window._renderer = renderer;
  const ui = initUI(staticCtx);

  let ctx = null;
  let actions = null;
  initSound(bus, () => (ctx ? ctx.game : null));
  let mapmode = 'political';
  let colorsDirty = true;

  // The trade map mode draws the markets and their lanes over the map (SPEC
  // §292): the overlay is handed our view of the world's trade when the mode
  // opens, each month, and after any order of ours.
  function refreshTradeView() {
    let v = null;
    if (mapmode === 'trade' && actions && typeof actions.getTrade === 'function') {
      try { v = actions.getTrade(); } catch (e) { console.warn('[trade view]', e); }
    }
    overlay.setTradeView(v);
  }
  bus.on('mapmode', (m) => { mapmode = m; colorsDirty = true; refreshTradeView(); overlay.setFortMode(m === 'forts'); });
  bus.on('month', () => { if (mapmode === 'trade') { colorsDirty = true; refreshTradeView(); } });
  bus.on('actionTaken', () => { if (mapmode === 'trade') refreshTradeView(); if (mapmode === 'forts') colorsDirty = true; });
  // Bombing raids play out on the overlay (SPEC §30), in the raider's color.
  bus.on('airRaid', (p) => {
    if (!p || !ctx) return;
    try {
      const t = ctx.game.tags[p.tag];
      overlay.addRaidFx(p.from, p.prov, t && t.color);
    } catch (e) { /* the theater is optional */ }
  });
  ['month', 'provinceOwner', 'provinceController', 'siegeEnd', 'war', 'eventResolved', 'provinceDev', 'peaceHighlight']
    .forEach((ev) => bus.on(ev, () => { colorsDirty = true; }));

  // ------------------------------------------------------------- save/load --
  // The era registry lives in js/data/compendium.js (SPEC §71) so the wiki
  // reads the exact chains the engine plays. Chronological order — this is
  // also the title-screen card order.
  const BOOKMARKS = PLAYABLE_ERAS;
  const byId = (id) => ERAS.find((e) => e.bookmark.id === id) || BOOKMARKS[0];
  const hasBookmark = (id) => ERAS.some((e) => e.bookmark.id === id);
  const fmtYr = (y) => (y < 0 ? (-y) + ' BCE' : y + ' CE');

  // Saves are a shelf, not a downloads folder (SPEC §93). Every campaign has
  // an id: `auto-<chapter>` (the January autosave, overwritten each year) or
  // `manual-<chapter>-<stamp>` (the quill, one row per press). The shelf is the
  // browser's own database (js/core/shelf.js) — free, nothing to configure, and
  // roomy enough that a save is never refused. A cloud, if one is configured,
  // is an EXTRA copy on top that follows the player between devices; it is not
  // required, and nothing here waits on it.
  const MAX_LOCAL_MANUAL = 30;           // ~100KB each against a ~1GB budget
  const CLOUD_LIST_BUDGET_MS = 5000;     // the title screen never waits longer

  const autoId = (bookmarkId) => 'auto-' + bookmarkId;
  const isManualId = (id) => String(id).startsWith('manual-');

  function saveMeta(game, id, savedAt) {
    const tag = game.playerTag;
    const live = (game.tags && game.tags[tag]) || {};
    const def = (DEFINES.TAGS && DEFINES.TAGS[tag]) || {};
    const entry = byId(game.bookmarkId);
    const d = game.date || { m: 1, y: 0 };
    return {
      id,
      v: SAVE_VERSION,
      savedAt: savedAt || Date.now(),
      bookmarkId: game.bookmarkId,
      chapterName: entry.bookmark.name,
      tag,
      nationName: live.name || def.name || tag,
      dateLabel: (DEFINES.MONTH_NAMES[d.m - 1] || d.m) + ' ' + fmtYr(d.y),
      kind: isManualId(id) ? 'manual' : 'auto',
    };
  }

  // ------------------------------------------------------------ local shelf --
  // js/core/shelf.js owns the storage itself (IndexedDB, with a localStorage
  // fallback and a one-time migration of saves the old build left there).
  // These wrappers add only what the game knows: what a valid payload is, and
  // how to describe one.
  async function localRead(id) {
    const rec = await shelfGet(id);
    if (!rec || !rec.json) return null;
    try {
      const parsed = JSON.parse(rec.json);
      if (!parsed || parsed.v !== SAVE_VERSION || !parsed.game) return null;
      if (!hasBookmark(parsed.game.bookmarkId)) return null;
      return parsed;
    } catch (e) { return null; } // corrupt save: it simply is not there
  }

  // `json` is the already-serialized payload: the caller stringifies the world
  // exactly once and hands the same string to every shelf that wants it.
  async function localWrite(id, json, meta) {
    const ok = await shelfPut(id, meta, json);
    if (!ok) console.warn('[save] the local shelf refused the write');
    return ok;
  }

  // Rows carry their metadata beside the body, so listing never parses a
  // world. A row written by a build that predates the metadata (or migrated
  // from the old layout without an index entry) is parsed once and repaired.
  async function localList() {
    const rows = [];
    for (const rec of await shelfList()) {
      let meta = rec.meta;
      if (!meta || !meta.savedAt) {
        const parsed = await localRead(rec.id);
        if (!parsed) continue;
        meta = saveMeta(parsed.game, rec.id, parsed.savedAt);
        await shelfPut(rec.id, meta, JSON.stringify(parsed));
      }
      rows.push({ ...meta, id: rec.id, source: 'local' });
    }
    return rows;
  }

  async function pruneLocalManual() {
    const manual = (await localList()).filter((r) => r.kind === 'manual')
      .sort((a, b) => (b.savedAt || 0) - (a.savedAt || 0));
    if (manual.length <= MAX_LOCAL_MANUAL) return;
    for (const row of manual.slice(MAX_LOCAL_MANUAL)) await shelfDelete(row.id);
  }

  let activeEntry = BOOKMARKS[0];
  function startGame(game, entry, wrapActions) {
    activeEntry = entry;
    const activeProvinceMap = applyMapProfile(entry.bookmark);
    reconcileGameProvinces({
      game, DEFINES, MAP_DATA, geom, bookmark: entry.bookmark, provinceMap: activeProvinceMap,
    });
    ctx = makeCtx({
      game, DEFINES, MAP_DATA, geom, bus, bookmark: entry.bookmark,
      events: entry.events, provinceMap: activeProvinceMap,
    });
    monthlyCourtPlans(ctx);
    renderer.setProvinceTerrains(game.provinces);
    actions = gameActions(ctx);
    if (wrapActions) actions = wrapActions(actions);
    ui.bindGame(ctx, actions);
    // A chapter opens on Jerusalem, unless it says its players live elsewhere
    // (115 CE: Kirene and Adiabene are both off that screen), and then on the
    // seat, wherever the campaign has moved it to.
    const seat = entry.bookmark.openOnSeat && (tagDef(ctx, game.playerTag) || {}).capital;
    const home = (seat && ctx.prov(seat)) || ctx.prov('Jerusalem');
    if (home) camera.centerOn(home.x, home.y, 1.8);
    colorsDirty = true;
    window._ctx = ctx; // debug handles
    window._actions = actions;
    refreshTradeView(); // a new campaign's markets, if the trade map is open
  }

  // ------------------------------------------------------------ multiplayer --
  // No lobby server (the game is a static site): the host's browser IS the
  // server. Host runs the sim and broadcasts snapshots; guests mirror the
  // world, run read-only queries locally, and send their orders as commands
  // that the host executes under the guest's chair (playerTag swap).
  const mp = {
    role: null, guests: [], peer: null, myTag: null,
    lastSnapAt: 0, snapDirty: false, capturing: false, hostChair: null,
  };
  const MP_QUERY_RE = /^(get|explain|can|evaluate)/;
  window._mp = mp; // debug/test handle

  // The roster the sim reads (SPEC §18, §216): the host's chair first, then
  // every chair a guest is sitting in — one entry per throne however many
  // hands are on it, because `humanTags` answers "is anybody home", not "how
  // many".
  const mpHumanTags = (hostTag, guests) => [hostTag]
    .concat(guests.map((g) => g.tag))
    .filter((t, i, a) => t && a.indexOf(t) === i);

  // The host's OWN chair, even mid-swap. A guest's order runs with the host's
  // `playerTag` set to that guest's throne, and a card fired inside that
  // window — an order that provokes one, an effect that chains into another —
  // would otherwise read as addressed to the host and reach its guest
  // read-only, with nobody left able to answer it.
  const hostChairTag = () => (mp.capturing && mp.hostChair) || (ctx && ctx.game.playerTag);

  function hostRunGuestCommand(guest, m) {
    if (!ctx || !actions || !m || typeof m.name !== 'string') return;
    if (MP_QUERY_RE.test(m.name) || typeof actions[m.name] !== 'function') return;
    const g = ctx.game;
    if (!guest || !g.tags[guest.tag]) return;
    // The clock, if the host is keeping it (SPEC §243). Refused HERE rather
    // than hidden on the guest's screen, because the guest applies pause and
    // speed optimistically on its own mirror — so the press has to be answered
    // or it reads as a control that half-works. The next snapshot puts the
    // mirror straight; the toast says why it moved back.
    if (g.table && g.table.guestClock === false && (m.name === 'togglePause' || m.name === 'setSpeed')) {
      guest.peer.send({ t: 'toast', items: [{
        title: 'The host keeps the clock',
        text: 'Only the host pauses this world or changes its speed.',
        type: 'info',
      }] });
      mp.snapDirty = true; // and the mirror is corrected on the next tick
      return;
    }
    // An ANSWER runs under the chair the card was dealt to, not under the
    // hand that clicked it (SPEC §216). For a court's own decision those are
    // the same chair. For world history and a foreign court's notice — which
    // either player may answer — they are not: the effects belong where the
    // card was addressed, so a guest acknowledging Rome's business must not
    // make it happen to the guest's realm.
    let chair = guest.tag;
    if (m.name === 'chooseEventOption' && Array.isArray(m.args)) {
      const pe = (g.pendingEvents || []).find((x) => x && x.instanceId === m.args[0]);
      if (pe && pe.forTag && g.tags[pe.forTag]) chair = pe.forTag;
    }
    // The order runs under that crown and the bus is held shut until ours is
    // back under us — `runUnderChair` is where that rule lives, and why
    // (SPEC §216: the host's own panels used to redraw as the guest).
    mp.capturing = true;
    mp.hostChair = g.playerTag;
    const order = runUnderChair({
      game: g,
      bus,
      chair,
      run: () => actions[m.name](...(Array.isArray(m.args) ? m.args : [])),
      onError: (e) => console.warn('[mp] guest command failed:', m.name, e),
    });
    mp.capturing = false;
    mp.hostChair = null;
    if (order.notify.length) guest.peer.send({ t: 'toast', items: order.notify });
    // Now that we are sitting down again: everything the order raised, in the
    // order it raised it. A card dealt in here reaches its guest through the
    // ordinary relay, and our own panels redraw as ourselves.
    order.replay();
    // A guest's order can put a card on OUR table — an ultimatum answered, a
    // war declared on us. It was dealt while the bus believed the guest was
    // the player, so this screen was not offered it; the sweep collects it.
    ui.rescanEvents();
    mp.snapDirty = true;
    colorsDirty = true;
  }

  function mpBindHost(guests) {
    mp.role = 'host';
    mp.guests = guests;
    for (const guest of guests) {
      guest.peer.setHandlers({
        onMessage: (m) => { if (m && m.t === 'cmd') hostRunGuestCommand(guest, m); },
        onClose: () => {
          const i = mp.guests.indexOf(guest);
          if (i >= 0) mp.guests.splice(i, 1);
          // hand the nation back to the AI unless another guest shares it
          const stillHuman = (t) => t === ctx.game.playerTag || mp.guests.some((o) => o.tag === t);
          const left = ctx && ctx.game.tags[guest.tag];
          if (left && !stillHuman(guest.tag)) {
            left.ai = true;
            ctx.game.humanTags = mpHumanTags(ctx.game.playerTag, mp.guests);
            // A card left standing in an abandoned chair has nobody to answer
            // it and would sit in `pendingEvents` for the rest of the
            // campaign. Close it on the departed court's behalf: the fixed
            // course where the card carries one (a §70 notice), its first road
            // otherwise.
            for (const pe of (ctx.game.pendingEvents || []).slice()) {
              if (!pe || pe.forTag !== guest.tag) continue;
              actions.chooseEventOption(pe.instanceId, Number.isFinite(pe.optIdx) ? pe.optIdx : 0);
            }
          }
          // The table may have asked for the world to stop when this happens
          // (SPEC §243), so the rest of it can decide whether to carry on or
          // put the campaign back on the shelf and wait for them.
          const stops = ctx && ctx.game.table && ctx.game.table.pauseOnDrop && !ctx.game.paused;
          if (stops) { ctx.game.paused = true; bus.emit('pause', true); }
          bus.emit('notify', {
            title: 'A player has left',
            text: (left && left.name ? left.name + ' reverts' : 'Their nation reverts') + ' to the AI.'
              + (stops ? ' The world stands still until you start it again.' : ''),
            type: 'bad',
          });
          if (!mp.guests.length) mp.role = null; // the campaign carries on solo
        },
      });
    }
    // Shared eyes, per chair (SPEC §216). Everything the host's chair sees
    // goes to the guests who SIT in that chair; a guest on a Jewish throne of
    // its own is a court in its own right and reads its own dispatches, not
    // ours. Toasts raised by a guest's own command are captured before they
    // reach the bus and routed back to that guest, so this never double-sends.
    // Registered once.
    if (!mp._relaysBound) {
      mp._relaysBound = true;
      const toGuests = (msg) => { if (mp.role === 'host') for (const guest of mp.guests) guest.peer.send(msg); };
      const toChair = (tag, msg) => {
        if (mp.role !== 'host' || !tag) return;
        for (const guest of mp.guests) if (guest.tag === tag) guest.peer.send(msg);
      };
      // A verdict ends the world rather than a realm: everyone at the table
      // is in it, whichever throne they are sitting on.
      bus.on('gameover', (p) => toGuests({ t: 'over', p: p || {} }));
      bus.on('notify', (p) => toChair(hostChairTag(), { t: 'toast', items: [p || {}] }));
      bus.on('tagSwitched', (p) => {
        if (!p || typeof p.from !== 'string' || typeof p.to !== 'string') return;
        remapGuestChairs(mp.guests, p.from, p.to);
      });
      // Event cards travel to the chair they are ADDRESSED to (SPEC §216).
      // Effects are functions and never cross the wire — only the display
      // fields do. A foreign-decider notice (SPEC §70) is collapsed to its
      // fixed course before it travels, so the far end sees exactly the
      // single-button card the host would see.
      //
      // Who answers it follows from WHOSE COURT IT LANDS ON.
      //
      //   a court's own decision — the player sitting in that court answers,
      //     and nobody else: its effects land on that realm and no other hand
      //     should be on them. A guest sharing the host's throne still mirrors
      //     the host's read-only, the v1.8 rule — one realm, one pen.
      //   nobody's court — world history (`world: true`) and a foreign court's
      //     decision (§70's notice, which is an acknowledgement rather than a
      //     choice) land on the chapter rather than on a realm. Those go to
      //     EVERY chair with live buttons, and whichever player gets to it
      //     first answers for the table: the card is resolved by instanceId,
      //     so the second click finds nothing to resolve and does nothing.
      bus.on('event', (p) => {
        if (!p || !p.event) return;
        const ev = p.event;
        const audience = p.forTag;
        const hostChair = hostChairTag();
        const shared = ev.world === true || p.notice === true;
        const readers = shared ? mp.guests.slice() : mp.guests.filter((guest) => guest.tag === audience);
        if (!readers.length) return; // a card for a court nobody at this table holds
        // Live buttons: a chair of one's own, or a card that is nobody's chair.
        const theirs = shared || audience !== hostChair;
        // Indices stay the event's own: the mask below renames positions, and
        // an answer that travels has to name the option, not its place in a
        // filtered list.
        let options = (Array.isArray(ev.options) ? ev.options : [])
          .map((o, i) => ({ label: o && o.label, tooltip: o && o.tooltip, stakes: o && o.stakes, idx: i }));
        let deciderName = null;
        // The guest mirrors the host's card, so it mirrors the host's mask
        // too (SPEC §128) — a spectator watching an accession should see the
        // three roads that were open, not the four that exist.
        if (Array.isArray(p.allowed) && p.allowed.length && !p.notice) {
          const mask = p.allowed.filter((i) => options[i]);
          if (mask.length) options = mask.map((i) => options[i]);
        }
        if (p.notice && options.length) {
          const idx = Math.max(0, Math.min(options.length - 1, p.optIdx | 0));
          options = [options[idx]];
          const t = ctx && ctx.game.tags[p.decider];
          deciderName = (t && t.name) || p.decider || null;
        }
        // The fork badge travels resolved (SPEC §184): a guest has no chapter
        // context, so the host sends the fork's question or nothing.
        let fork = null;
        try {
          const fk = entryFork(ctx && ctx.bookmark && ctx.bookmark.id, ev.id);
          if (fk) fork = { question: fk.question };
        } catch (e) { /* a card without a badge is still a card */ }
        const card = {
          t: 'event',
          p: {
            instanceId: p.instanceId,
            title: ev.title,
            desc: ev.desc,
            historical: ev.historical,
            sources: ev.sources,
            world: ev.world === true,
            deciderName,
            options,
            fork,
            mine: theirs, // live buttons: this chair has no other human in it
          },
        };
        for (const guest of readers) guest.peer.send(card);
        // The world pauses for every card (SPEC §6.5), and a card the host
        // cannot see would otherwise pause it for no visible reason. Say whose
        // dispatch we are all waiting on — unless we are inside that guest's
        // own order, where the bus is theirs and the note would go back to the
        // court it is about.
        if (theirs && !mp.capturing) {
          const t = ctx && ctx.game.tags[audience];
          bus.emit('notify', {
            title: 'A dispatch reaches ' + ((t && t.name) || audience),
            text: 'The world waits while they answer it.',
            type: 'info',
          });
        }
      });
      bus.on('eventResolved', (p) => toGuests({ t: 'eventDone', instanceId: p && p.instanceId }));
    }
  }

  function mpApplySnapshot(snapGame) {
    if (!ctx || !snapGame || typeof snapGame !== 'object') return;
    const g = ctx.game;
    const prev = { d: g.date.d, m: g.date.m, y: g.date.y };
    const prevTag = g.playerTag;
    const prevSeat = g.tags && g.tags[prevTag]
      ? { name: g.tags[prevTag].name, flag: g.tags[prevTag].flag, color: String(g.tags[prevTag].color) }
      : null;
    const keepUi = g.ui;
    for (const k of Object.keys(g)) delete g[k];
    Object.assign(g, snapGame);
    g.ui = keepUi;               // selections are ours, not the host's
    // Keep our assigned chair when it still exists. If a formable replaced it,
    // the authoritative snapshot's chair is the safe fallback.
    const snapTag = g.playerTag;
    g.playerTag = resolveSnapshotChair(g.tags, mp.myTag, snapTag) || snapTag;
    mp.myTag = g.playerTag;
    colorsDirty = true;
    if (prevTag !== g.playerTag) bus.emit('tagSwitched', { from: prevTag, to: g.playerTag });
    else if (prevSeat) {
      // An in-place rebrand of our own seat (SPEC §68) arrives only via
      // snapshot — the topbar rebuilds its banner solely on tagSwitched, so
      // re-emit when the identity changed under the same three letters.
      const now = g.tags && g.tags[g.playerTag];
      if (now && (now.name !== prevSeat.name || now.flag !== prevSeat.flag || String(now.color) !== prevSeat.color)) {
        bus.emit('tagSwitched', { from: g.playerTag, to: g.playerTag });
      }
    }
    if (prev.d !== g.date.d || prev.m !== g.date.m || prev.y !== g.date.y) {
      bus.emit('day', { date: { ...g.date } });
      if (prev.m !== g.date.m || prev.y !== g.date.y) bus.emit('month', { date: { ...g.date } });
    }
  }

  // `resumed` is a campaign lifted off the shelf ({game, entry}): the guests
  // receive that world instead of a fresh one and join it mid-flight. Note
  // that reviveGame deliberately collapses a save back to a solo campaign, so
  // the human seats below are re-established after it, not before.
  function startMultiplayerHost(entry, hostTag, guests, resumed, terms) {
    const activeProvinceMap = applyMapProfile(entry.bookmark);
    const table = (terms && terms.table) || null;
    const game = resumed ? resumed.game : initGame({
      DEFINES, MAP_DATA, geom, bookmark: entry.bookmark, events: entry.events,
      playerTag: hostTag, rngSeed: (Date.now() % 2147483647) || 1,
      provinceMap: activeProvinceMap,
      // The challenge the host actually picked (SPEC §243). This was simply
      // never passed: multiplayer read the dial off the host panel that did
      // not have one, so every hosted campaign was played on Normal.
      difficulty: (terms && terms.difficulty) || 'normal',
      table,
    });
    if (resumed) game.playerTag = hostTag;
    // A resumed world keeps its own challenge — it is the one the campaign was
    // begun on — but the house rules are the TABLE's, and this is a new table.
    if (resumed && table) game.table = { ...(game.table || {}), ...table };
    // The lobby's seating, checked against the world that actually exists: a
    // throne this campaign has no tag for seats its guest beside the host
    // rather than nowhere at all (SPEC §216).
    for (const g of guests) if (!game.tags[g.tag]) g.tag = hostTag;
    game.humanTags = mpHumanTags(hostTag, guests).filter((t) => game.tags[t]);
    for (const t of game.humanTags) game.tags[t].ai = false;
    document.getElementById('start-screen').classList.add('hidden');
    startGame(game, entry);
    mpBindHost(guests);
    const json = JSON.stringify(game);
    for (const g of guests) {
      g.peer.send({ t: 'start', bookmarkId: entry.bookmark.id, yourTag: g.tag, game: json });
    }
    const ownThrones = guests.filter((g) => g.tag !== hostTag)
      .map((g) => (game.tags[g.tag] && game.tags[g.tag].name) || g.tag)
      .filter((n, i, a) => a.indexOf(n) === i);
    bus.emit('notify', {
      title: resumed ? 'The campaign continues' : 'The campaign begins',
      text: guests.length + (guests.length === 1 ? ' player has' : ' players have')
        + ' joined your world' + (resumed ? ', as it stands' : '') + '.'
        + (ownThrones.length ? ' ' + ownThrones.join(' and ')
          + (ownThrones.length === 1 ? ' is' : ' are') + ' theirs to rule.' : ''),
      type: 'good',
    });
  }

  function startMultiplayerGuest(entry, myTag, gameJson, peer) {
    let game = null;
    try { game = JSON.parse(gameJson); } catch (e) { console.warn('[mp] bad start payload', e); return; }
    game.playerTag = myTag;
    mp.role = 'guest';
    mp.peer = peer;
    mp.myTag = myTag;
    document.getElementById('start-screen').classList.add('hidden');
    // Orders leave for the host; questions are answered from the local mirror.
    //
    // The clock is the exception, and it is a feel thing (SPEC §216). Pause and
    // speed are the two controls a player expects to answer under the finger,
    // and a round trip to the host and back in the next snapshot is long enough
    // to read as a dropped press — so the guest also runs them on its own
    // mirror at once. Nothing is risked by it: a guest never ticks, so its
    // `paused` and `speed` are display until the host's snapshot lands, and if
    // the host declines — it will not start the clock while a dispatch is open
    // at another chair — the very next snapshot puts the mirror straight.
    const OPTIMISTIC = new Set(['togglePause', 'setSpeed']);
    startGame(game, entry, (local) => {
      const out = {};
      for (const k of Object.keys(local)) {
        out[k] = MP_QUERY_RE.test(k)
          ? local[k]
          : (...args) => {
            mp.peer.send({ t: 'cmd', name: k, args });
            if (OPTIMISTIC.has(k)) local[k](...args);
          };
      }
      return out;
    });
    peer.setHandlers({
      onMessage: (m) => {
        if (!m) return;
        if (m.t === 'snap') mpApplySnapshot(m.game);
        else if (m.t === 'chair' && typeof m.tag === 'string') mp.myTag = m.tag;
        else if (m.t === 'toast') for (const p of m.items || []) bus.emit('notify', p || {});
        else if (m.t === 'event') ui.showRemoteEvent(m.p || {});
        else if (m.t === 'eventDone') ui.closeRemoteEvent(m.instanceId);
        else if (m.t === 'over') { ctx.game.over = true; bus.emit('gameover', m.p || {}); }
      },
      onClose: () => {
        if (ctx) ctx.game.paused = true;
        bus.emit('notify', { title: 'Connection lost', text: 'The host is gone. The world stands frozen where it was.', type: 'bad' });
      },
    });
  }

  const lobby = createLobby({
    DEFINES,
    bookmarks: BOOKMARKS,
    onHostStart: startMultiplayerHost,
    onGuestStart: startMultiplayerGuest,
    // Hosting from a save (SPEC §93). These close over hoisted declarations
    // below rather than the `saveTools` object, which is not built until the
    // title screen goes up — long after the lobby is constructed.
    saveTools: {
      list: () => listSaves(),
      async resolve(id) {
        const r = await resolveSave(id);
        return r ? { game: r.game, entry: r.entry, meta: saveMeta(r.game, id, r.savedAt) } : null;
      },
    },
  });
  // ------------------------------------------------------------- writing --
  // The local shelf is the campaign's home and always gets the write. A cloud,
  // if one is configured, gets an extra copy so the campaign follows the
  // player between devices — but it is never what the save depends on. A
  // manual save (the quill) opens a new row; the yearly autosave overwrites
  // the chapter's single auto row.
  let askedToPersist = false;
  async function doSave(silent, { localOnly = false, requireLocal = false } = {}) {
    if (!ctx) return null;
    const now = Date.now();
    const id = silent ? autoId(ctx.game.bookmarkId)
      : 'manual-' + ctx.game.bookmarkId + '-' + now;
    const meta = saveMeta(ctx.game, id, now);
    // One serialization for every shelf: the world is stringified once, so the
    // copies are byte-identical and a big save is not paid for twice.
    const json = JSON.stringify({ v: SAVE_VERSION, savedAt: now, game: ctx.game });
    const localOk = await localWrite(id, json, meta);
    if (!localOk && requireLocal) throw new Error('This browser could not save the campaign. Please try again.');
    if (!silent) await pruneLocalManual();
    // The first save is the honest moment to ask the browser not to evict us.
    if (!askedToPersist) { askedToPersist = true; requestPersistence(); }
    let cloudOk = false;
    if (!localOnly && isCloudOn()) {
      try {
        await cloudPutSave(id, meta, json);
        cloudOk = true;
      } catch (e) {
        console.warn('[save] the cloud refused the extra copy', e);
      }
    }
    if (!silent) {
      let where;
      if (!localOk) where = 'This browser would not store it';
      else if (cloudOk) where = 'Kept on this device and in the cloud';
      else if (!localOnly && isCloudOn()) where = 'Kept on this device — the cloud copy did not go through';
      else where = 'Kept on this device';
      bus.emit('notify', {
        title: localOk ? 'Chronicle written' : 'The chronicle would not take',
        text: 'Campaign saved — ' + meta.dateLabel + '. ' + where + '.',
        type: localOk ? 'info' : 'bad',
      });
    }
    return meta;
  }
  bus.on('saveRequest', () => { doSave(false).catch((e) => console.warn('[save]', e)); });
  // Yearly autosave. Fire-and-forget: a slow shelf must never stall the tick.
  // The player may turn it off (SPEC §289).
  bus.on('month', ({ date }) => {
    if (!getSetting('autosave')) return;
    if (date && date.m === 1) doSave(true).catch((e) => console.warn('[autosave]', e));
  });

  // ------------------------------------------------------------- reading --
  // The saves list is this device's shelf, plus anything a configured cloud
  // knows about that is not here yet. When an id is on both, the newer of the
  // two dates wins the row — the bodies are the same save either way.
  async function listSaves() {
    const rows = new Map();
    for (const row of await localList()) rows.set(row.id, row);
    if (isCloudOn()) {
      let cloud = [];
      try {
        cloud = await cloudListSaves();
      } catch (e) {
        console.warn('[saves] could not read the cloud shelf', e);
      }
      for (const meta of cloud) {
        if (!meta || !meta.id) continue;
        const here = rows.get(meta.id);
        // A campaign that is on this device stays labelled as being on this
        // device — the cloud copy is an extra, not a relocation. Only a save
        // this browser has never seen is listed as living elsewhere.
        if (here) { here.alsoCloud = true; continue; }
        rows.set(meta.id, { ...meta, source: 'cloud' });
      }
    }
    return [...rows.values()].sort((a, b) => (b.savedAt || 0) - (a.savedAt || 0));
  }

  // Resolve one id to a revived game. This device first — it is the same bytes
  // and needs no network. The cloud is the fallback for a save made elsewhere.
  async function resolveSave(id) {
    let parsed = await localRead(id);
    if (!parsed && isCloudOn()) {
      const remote = await cloudGetSave(id);
      if (remote && remote.v === SAVE_VERSION && remote.game && hasBookmark(remote.game.bookmarkId)) {
        parsed = remote;
        // Bring it home, so the next load needs nothing but this browser.
        await localWrite(id, JSON.stringify(remote), saveMeta(remote.game, id, remote.savedAt));
      }
    }
    if (!parsed) return null;
    const game = reviveGame(parsed.game);
    if (!game || !hasBookmark(game.bookmarkId)) return null;
    return { game, entry: byId(game.bookmarkId), savedAt: parsed.savedAt || 0 };
  }

  // The title screen's Continue button. This device's shelf answers on its
  // own; a configured cloud is raced against a short budget, so a dead network
  // costs a moment rather than the title screen, and a newer campaign left on
  // another device wins when it arrives in time.
  const cloudListPromise = isCloudOn()
    ? cloudListSaves().catch((e) => { console.warn('[saves] cloud list failed', e); return []; })
    : Promise.resolve([]);

  async function newestSave() {
    let localBest = null;
    for (const row of await localList()) {
      if (!localBest || (row.savedAt || 0) > (localBest.savedAt || 0)) localBest = row;
    }
    let best = localBest;
    if (isCloudOn()) {
      const cloud = await Promise.race([
        cloudListPromise,
        new Promise((res) => setTimeout(() => res([]), CLOUD_LIST_BUDGET_MS)),
      ]);
      for (const meta of cloud || []) {
        if (!meta || !meta.id || meta.v !== SAVE_VERSION) continue;
        if (!best || (meta.savedAt || 0) > (best.savedAt || 0)) best = { ...meta, source: 'cloud' };
      }
    }
    if (!best) return null;
    // Reading a cloud-only body is a second round trip and can be megabytes.
    // It gets the same budget as the list: past it, Continue offers the newest
    // campaign this device already holds rather than making the player wait.
    // The shelf still lists the newer one, and loading it there has no clock.
    try {
      const bounded = best.source === 'cloud' && !(await localRead(best.id))
        ? await Promise.race([
          resolveSave(best.id),
          new Promise((res) => setTimeout(() => res(null), CLOUD_LIST_BUDGET_MS)),
        ])
        : await resolveSave(best.id);
      if (bounded) return bounded;
    } catch (e) {
      console.warn('[saves] could not open the newest save', e);
    }
    if (localBest && localBest.id !== best.id) {
      try { return await resolveSave(localBest.id); } catch (e) { /* nothing to continue */ }
    }
    return null;
  }

  // ------------------------------------------------------------- loading --
  const PENDING_LOAD = 'ju_pending_load';
  function loadIntoGame(loaded) {
    document.getElementById('start-screen').classList.add('hidden');
    startGame(loaded.game, loaded.entry);
  }

  async function loadSave(id) {
    const loaded = await resolveSave(id);
    if (!loaded) return false;
    if (ctx) {
      // A campaign is already bound to the UI (and possibly to a live
      // multiplayer peer). Rebinding in place is not a thing this chrome
      // supports, so the load goes through a reload — the save is already
      // on the shelf, so nothing is lost crossing it.
      try { sessionStorage.setItem(PENDING_LOAD, id); } catch (e) { /* fall through */ }
      window.location.reload();
      return true;
    }
    loadIntoGame(loaded);
    return true;
  }

  // Rebuild through the same clean boot used by in-campaign loading. Keep a
  // manual local save first; a slow cloud must not hold the player here.
  let returningToMenu = false;
  async function returnToMainMenu() {
    if (returningToMenu) return;
    returningToMenu = true;
    const game = ctx && ctx.game;
    const wasPaused = game && game.paused;
    try {
      if (game) {
        game.paused = true;
        await doSave(false, { localOnly: true, requireLocal: true });
      }
      try { sessionStorage.removeItem(PENDING_LOAD); } catch (e) { /* unavailable */ }
      // An invitation URL should not reopen the multiplayer lobby on return.
      const url = new URL(window.location.href);
      if (url.searchParams.has('join')) {
        url.searchParams.delete('join');
        window.history.replaceState(null, '', url);
      }
      window.location.reload();
    } catch (e) {
      if (game) game.paused = wasPaused;
      throw e;
    } finally { returningToMenu = false; }
  }

  async function removeSave(id) {
    await shelfDelete(id);
    if (isCloudOn()) {
      try { await cloudDeleteSave(id); } catch (e) { console.warn('[saves] cloud delete failed', e); }
    }
    return true;
  }

  async function exportSave(id) {
    let parsed = await localRead(id);
    if (!parsed && isCloudOn()) parsed = await cloudGetSave(id);
    if (!parsed || parsed.v !== SAVE_VERSION || !parsed.game || !hasBookmark(parsed.game.bookmarkId)) {
      throw new Error('That campaign could not be read.');
    }
    return { filename: 'Judaea-Universalis-' + String(id).replace(/[^a-zA-Z0-9_-]/g, '_') + '.json',
      json: JSON.stringify(parsed) };
  }

  async function importSave(file) {
    if (!file || file.size > 50 * 1024 * 1024) throw new Error('Choose a save file smaller than 50 MB.');
    let parsed;
    try { parsed = JSON.parse(await file.text()); }
    catch (e) { throw new Error('That file is not a JSON campaign save.'); }
    if (!parsed || parsed.v !== SAVE_VERSION || !parsed.game || !hasBookmark(parsed.game.bookmarkId)) {
      throw new Error('That save is from an unsupported game version or chapter.');
    }
    const game = reviveGame(parsed.game);
    if (!game || !game.tags || !game.tags[game.playerTag] || !game.date || !Number.isFinite(game.date.y)) {
      throw new Error('That campaign is incomplete.');
    }
    const id = 'manual-' + game.bookmarkId + '-import-' + Date.now() + '-' + Math.random().toString(36).slice(2, 8);
    const savedAt = Date.now();
    const json = JSON.stringify({ v: SAVE_VERSION, savedAt, game });
    if (!await localWrite(id, json, saveMeta(game, id, savedAt))) {
      throw new Error('The browser could not store this campaign.');
    }
    return id;
  }

  const saveTools = {
    exportSave,
    importSave,
    cloudOn: () => isCloudOn(),
    endpoint: () => cloudEndpoint(),
    status: () => cloudHealth(),
    // Where the campaigns actually are, for the line at the foot of the panel.
    async storage() {
      const est = await storageEstimate();
      let persisted = null;
      try {
        persisted = navigator.storage && navigator.storage.persisted
          ? await navigator.storage.persisted() : null;
      } catch (e) { persisted = null; }
      return { persisted, fallback: shelfIsFallback(), usage: est && est.usage, quota: est && est.quota };
    },
    // An endpoint a link offered but this player has not accepted for saves.
    offered: () => untrustedEndpoint(),
    acceptOffered: () => trustLinkEndpoint(),
    playerCode: () => prettyKey(playerKey()),
    setPlayerCode: (code) => (normalizeKey(code) ? !!setPlayerKey(code) : false),
    list: listSaves,
    load: loadSave,
    remove: removeSave,
  };

  // A load requested from inside a running campaign comes back around here.
  let pendingLoad = null;
  try {
    pendingLoad = sessionStorage.getItem(PENDING_LOAD);
    if (pendingLoad) sessionStorage.removeItem(PENDING_LOAD);
  } catch (e) { pendingLoad = null; }
  let resumed = null;
  if (pendingLoad) {
    try { resumed = await resolveSave(pendingLoad); } catch (e) { console.warn('[load]', e); }
  }

  // The saves panel is built by initUI from these tools, so it must be handed
  // over even when a pending load means the title screen is never seen.
  const saved = resumed ? null : await newestSave();
  const savedTag = saved && DEFINES.TAGS[saved.game.playerTag];
  ui.showStartScreen(BOOKMARKS.map((e) => e.bookmark), (bookmark, playerTag, opts) => {
    const entry = byId(bookmark.id);
    const activeProvinceMap = applyMapProfile(entry.bookmark);
    const game = initGame({
      DEFINES, MAP_DATA, geom, bookmark: entry.bookmark, events: entry.events,
      playerTag, rngSeed: 20260711, provinceMap: activeProvinceMap,
      difficulty: opts && opts.difficulty,
    });
    startGame(game, entry);
  }, saved ? {
    label: (savedTag ? savedTag.name : saved.game.playerTag) + ', '
      + (DEFINES.MONTH_NAMES[saved.game.date.m - 1] || saved.game.date.m) + ' ' + fmtYr(saved.game.date.y),
    onContinue: () => startGame(saved.game, saved.entry),
  } : null, saveTools, () => lobby.open());
  progress.finish();
  // A load asked for from inside a running campaign: the reload lands here and
  // goes straight into the world, past the title screen it just drew.
  if (resumed) loadIntoGame(resumed);
  else {
    // …or the player followed a `?join=CODE` invite link (SPEC §93): open the
    // lobby already joining, so the whole handshake is one click for them.
    try {
      const joinCode = new URLSearchParams(window.location.search).get('join');
      if (joinCode) lobby.openJoin(joinCode);
    } catch (e) { /* no URL to read */ }
  }

  camera.onClick((mapX, mapY, sx, sy, mods) => {
    if (!ctx) return;
    const stack = overlay.hitTestStack ? overlay.hitTestStack(sx, sy, ctx.game, camera) : null;
    const armyId = stack ? stack.id : overlay.hitTestArmy(sx, sy, ctx.game, camera);
    const armyIds = stack ? stack.ids : (armyId != null ? [armyId] : null);
    const fleetId = overlay.hitTestFleet ? overlay.hitTestFleet(sx, sy, ctx.game, camera) : null;
    const wingId = overlay.hitTestWing ? overlay.hitTestWing(sx, sy, ctx.game, camera) : null;
    const battleProv = overlay.hitTestBattle ? overlay.hitTestBattle(sx, sy, ctx.game, camera) : 0;
    const provId = renderer.provIdAt(mapX, mapY);
    bus.emit('mapclick', {
      mapX, mapY, sx, sy, provId, armyId, armyIds, fleetId, wingId, battleProv,
      shift: !!(mods && mods.shift),
    });
  });
  camera.onRightClick((mapX, mapY, sx, sy) => {
    if (!ctx) return;
    const provId = renderer.provIdAt(mapX, mapY);
    bus.emit('maprightclick', { mapX, mapY, sx, sy, provId });
  });
  bus.on('select', (provId) => renderer.setSelected(provId || 0));

  let hoveredProvince = 0;
  container.addEventListener('pointermove', e => {
    if (!ctx || e.buttons || e.pointerType === 'touch') return;
    const rect = container.getBoundingClientRect();
    const [x, y] = camera.screenToMap(e.clientX - rect.left, e.clientY - rect.top);
    const id = renderer.provIdAt(x, y);
    if (id !== hoveredProvince) { hoveredProvince = id; bus.emit('maphover', id); }
  });
  container.addEventListener('pointerleave', () => { hoveredProvince = 0; bus.emit('maphover', 0); });

  let last = performance.now();
  let acc = 0;
  let frameWarned = false;
  function frame(now) {
    // Re-schedule FIRST: one bad frame must cost a frame, not the whole game.
    requestAnimationFrame(frame);
    try {
      const dt = Math.min(100, now - last);
      last = now;
      camera.update(dt);
      // Guests never tick: the host's snapshots are the only source of time.
      if (ctx && mp.role !== 'guest' && !ctx.game.paused && !ctx.game.over) {
        acc += dt;
        const msPerDay = DEFINES.SPEED_MS[ctx.game.speed] || 450;
        let guard = 0;
        while (acc >= msPerDay && guard++ < 30) {
          acc -= msPerDay;
          tickDay(ctx);
          colorsDirty = true;
          mp.snapDirty = true;
          if (ctx.game.paused || ctx.game.over) { acc = 0; break; }
        }
      } else {
        acc = 0;
      }
      // Host: broadcast the world — promptly when dirty, and as a slow
      // heartbeat so pause/speed changes reach guests even between ticks.
      if (mp.role === 'host' && ctx && mp.guests.length
          && (mp.snapDirty ? now - mp.lastSnapAt > 250 : now - mp.lastSnapAt > 1200)) {
        mp.lastSnapAt = now;
        mp.snapDirty = false;
        const snap = { t: 'snap', game: ctx.game };
        for (const g of mp.guests) g.peer.send(snap);
      }
      if (colorsDirty && ctx) {
        const res = computeMapmodeColors(ctx, mapmode);
        renderer.setProvinceColors(res.primary, res.secondary, res.flags);
        if (res.params) renderer.setMapmodeParams(res.params);
        colorsDirty = false;
      }
      renderer.render(camera, now);
      // sub-day fraction: overlay slides marching armies between the daily sim steps
      const running = ctx && !ctx.game.paused && !ctx.game.over;
      const dayFrac = running ? Math.min(1, acc / (DEFINES.SPEED_MS[ctx.game.speed] || 450)) : 0;
      overlay.draw(ctx ? ctx.game : null, camera, now, dayFrac);
      labels.update(ctx, camera, mapmode, overlay.labelObstacles());
    } catch (e) {
      if (!frameWarned) { frameWarned = true; console.error('[frame]', e); }
    }
  }
  requestAnimationFrame(frame);

  window.addEventListener('resize', () => {
    renderer.resize();
    if (camera.handleResize) camera.handleResize();
  });
}

boot().catch((e) => {
  console.error(e);
  const el = document.createElement('pre');
  el.style.cssText = 'position:fixed;inset:10px;background:#2a0f0f;color:#f5c9c9;padding:14px;z-index:9999;overflow:auto;white-space:pre-wrap;font:12px monospace;border:1px solid #a33';
  el.textContent = 'Boot failed:\n' + (e.stack || e);
  document.body.appendChild(el);
});

// Install support and a complete offline-cache check, shared by app and tab.
initAppSupport();
