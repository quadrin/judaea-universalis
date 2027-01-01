// js/ui/sound.js — synthesized Web Audio SFX + generative music (SPEC §27, §51).
// Recordings plus oscillators, filtered noise, envelopes, a light feedback-delay
// reverb — and a sweeping generative score: chord progressions on a warm
// string pad, a recurring heroic refrain (Hava Nagila takes its turn in
// 1948), harp arpeggios in the quiet stretches, drums that swell with the
// mood. Each age keeps its own lead voice — kinnor, reed, horns. All playback
// is a silent no-op until the first user gesture creates the AudioContext.
//
// The settings (SPEC §289) set three levels — the whole mix, the music, the
// effects — and the score hands over to composed songs (js/data/songs.js)
// between stretches of the open score.
import { getSetting, onSettingChange, VOLUME_LIMITS } from './settings.js';
import { ALL_SONGS, songCatalogue, songAgeOf, warVersionOf, isWarSong } from '../data/songs.js';
import { buildTimeline, createLiveMix, createSongVoices } from './song_engine.js';

export function initSound(bus, getGame) {
  // ------------------------------------------------------------- state
  let ac = null;            // AudioContext (lazy)
  let master = null;        // master gain (~0.22 × the main volume)
  let muteGain = null;      // 1 or 0, after master
  let verbIn = null;        // reverb send input
  let sfxBus = null;        // the effects, × the effects volume, into master
  let sfxSend = null;       // the effects' reverb sends, × the same
  let noiseBuf = null;      // shared white-noise buffer
  let muted = false;
  let musicOn = true;
  try { muted = localStorage.getItem('ju_muted') === '1'; } catch (e) { /* ignore */ }
  try { musicOn = localStorage.getItem('ju_music') !== '0'; } catch (e) { /* ignore */ }

  let lastLoudAt = 0;                    // timestamp of last non-click cue
  const cooldowns = Object.create(null); // category -> last play time
  const COOLDOWN_MS = { click: 150, battle: 1200, siege: 1200, notify: 600, event: 500, war: 1500, fanfare: 400, save: 400, tick: 90, raid: 2000, march: 420 };
  const warned = Object.create(null);
  const battleTags = new Map();          // provId -> Set of participant tags

  function warnOnce(key, e) {
    if (warned[key]) return;
    warned[key] = true;
    console.warn('[sound:' + key + ']', e);
  }

  function allow(cat) {
    const t = (typeof performance !== 'undefined' ? performance.now() : Date.now());
    const cd = COOLDOWN_MS[cat] || 0;
    if (cooldowns[cat] && t - cooldowns[cat] < cd) return false;
    cooldowns[cat] = t;
    return true;
  }

  function markLoud() {
    lastLoudAt = (typeof performance !== 'undefined' ? performance.now() : Date.now());
  }

  // ------------------------------------------------------------- audio graph (lazy)
  function ensureCtx() {
    if (ac) {
      if (ac.state === 'suspended') { ac.resume().catch(() => {}); }
      return true;
    }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return false;
    ac = new AC();
    master = ac.createGain();
    master.gain.value = MASTER_LVL * level('master');
    muteGain = ac.createGain();
    muteGain.gain.value = muted ? 0 : 1;
    master.connect(muteGain);
    muteGain.connect(ac.destination);

    // feedback-delay "reverb" bus: delay -> lowpass -> feedback, wet into master
    verbIn = ac.createGain();
    verbIn.gain.value = 1;
    const delay = ac.createDelay(0.5);
    delay.delayTime.value = 0.17;
    const fb = ac.createGain();
    fb.gain.value = 0.34;
    const damp = ac.createBiquadFilter();
    damp.type = 'lowpass';
    damp.frequency.value = 2400;
    const wet = ac.createGain();
    wet.gain.value = 0.5;
    verbIn.connect(delay);
    delay.connect(damp);
    damp.connect(fb);
    fb.connect(delay);
    damp.connect(wet);
    wet.connect(master);

    sfxBus = ac.createGain();
    sfxBus.gain.value = level('sfx');
    sfxBus.connect(master);
    sfxSend = ac.createGain();
    sfxSend.gain.value = level('sfx');
    sfxSend.connect(verbIn);

    noiseBuf = ac.createBuffer(1, ac.sampleRate, ac.sampleRate);
    const d = noiseBuf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    try { startMusic(); } catch (e) { warnOnce('music-start', e); }
    return true;
  }

  function unlock() {
    try { ensureCtx(); } catch (e) { warnOnce('unlock', e); }
  }
  window.addEventListener('pointerdown', unlock, { once: true, capture: true });
  window.addEventListener('keydown', unlock, { once: true, capture: true });

  function ready() { return !!ac && ensureCtx(); }

  // Volume is squared, so the travel feels even to the ear. Music extends
  // beyond 100% for a louder score; both its dry mix and reverb follow it.
  const MASTER_LVL = 0.22;
  function level(k) {
    const v = Number(getSetting(k));
    return Number.isFinite(v) ? Math.pow(Math.max(0, Math.min(VOLUME_LIMITS[k], v)) / 100, 2) : 1;
  }
  function glide(param, v) {
    try { param.setTargetAtTime(v, ac.currentTime, 0.06); } catch (e) { param.value = v; }
  }
  // A moved slider is heard on the next note.
  onSettingChange((k) => {
    if (!ac) return;
    if (k === 'master') glide(master.gain, MASTER_LVL * level('master'));
    else if (k === 'sfx') { glide(sfxBus.gain, level('sfx')); glide(sfxSend.gain, level('sfx')); }
    else if (k === 'music') applyMusicLevel();
    else if (k === 'song') songChoiceChanged();
  });

  // ------------------------------------------------------------- primitives
  // Detuned oscillator pair with exponential-decay envelope.
  // opts: {freq, type, t (start), attack, dur, gain, detune (cents), glideTo, glideDur, lpf, send}
  function tone(opts) {
    const t0 = opts.t !== undefined ? opts.t : ac.currentTime;
    const type = opts.type || 'triangle';
    const attack = opts.attack !== undefined ? opts.attack : 0.005;
    const dur = opts.dur !== undefined ? opts.dur : 0.4;
    const peak = opts.gain !== undefined ? opts.gain : 0.5;
    const det = opts.detune !== undefined ? opts.detune : 4;
    const g = ac.createGain();
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.linearRampToValueAtTime(peak, t0 + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + attack + dur);
    let out = g;
    if (opts.lpf) {
      const f = ac.createBiquadFilter();
      f.type = 'lowpass';
      f.frequency.value = opts.lpf;
      g.connect(f);
      out = f;
    }
    out.connect(sfxBus);
    if (opts.send) {
      const s = ac.createGain();
      s.gain.value = opts.send;
      out.connect(s);
      s.connect(sfxSend);
    }
    const oscs = det > 0 ? [det, -det] : [0];
    for (const cents of oscs) {
      const o = ac.createOscillator();
      o.type = type;
      o.frequency.setValueAtTime(opts.freq, t0);
      if (opts.glideTo) {
        o.frequency.exponentialRampToValueAtTime(Math.max(1, opts.glideTo), t0 + (opts.glideDur || dur));
      }
      o.detune.value = cents;
      const split = ac.createGain();
      split.gain.value = oscs.length > 1 ? 0.55 : 1;
      o.connect(split);
      split.connect(g);
      o.start(t0);
      o.stop(t0 + attack + dur + 0.1);
    }
  }

  // Filtered noise burst. opts: {t, dur, attack, gain, type ('lowpass'|'bandpass'|'highpass'),
  //   freq, freqEnd, q, send}
  function noise(opts) {
    const t0 = opts.t !== undefined ? opts.t : ac.currentTime;
    const dur = opts.dur !== undefined ? opts.dur : 0.3;
    const attack = opts.attack !== undefined ? opts.attack : 0.005;
    const peak = opts.gain !== undefined ? opts.gain : 0.3;
    const src = ac.createBufferSource();
    src.buffer = noiseBuf;
    src.loop = true;
    const f = ac.createBiquadFilter();
    f.type = opts.type || 'lowpass';
    f.frequency.setValueAtTime(opts.freq || 800, t0);
    if (opts.freqEnd) f.frequency.exponentialRampToValueAtTime(Math.max(20, opts.freqEnd), t0 + dur);
    f.Q.value = opts.q !== undefined ? opts.q : 0.8;
    const g = ac.createGain();
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.linearRampToValueAtTime(peak, t0 + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + attack + dur);
    src.connect(f);
    f.connect(g);
    g.connect(sfxBus);
    if (opts.send) {
      const s = ac.createGain();
      s.gain.value = opts.send;
      g.connect(s);
      s.connect(sfxSend);
    }
    src.start(t0);
    src.stop(t0 + attack + dur + 0.1);
  }

  const FIFTH = 1.4983; // just-ish perfect fifth ratio

  // ------------------------------------------------------------- sound recipes
  const sfx = {
    uiTick() {
      tone({ freq: 1800, type: 'sine', attack: 0.002, dur: 0.035, gain: 0.09, detune: 0 });
      noise({ dur: 0.02, gain: 0.03, type: 'bandpass', freq: 3000, q: 1.5 });
    },
    woodTick() {
      tone({ freq: 820, glideTo: 520, glideDur: 0.04, type: 'sine', attack: 0.002, dur: 0.06, gain: 0.28, detune: 0 });
      noise({ dur: 0.025, gain: 0.06, type: 'bandpass', freq: 1900, q: 3 });
    },
    eventCard() {
      // parchment whoosh
      noise({ dur: 0.38, attack: 0.06, gain: 0.16, type: 'lowpass', freq: 900, freqEnd: 180, q: 0.6 });
      // soft chime, two gentle partials
      const t = ac.currentTime + 0.1;
      tone({ t, freq: 880, type: 'sine', attack: 0.01, dur: 0.9, gain: 0.16, detune: 3, send: 0.5 });
      tone({ t, freq: 1318.5, type: 'sine', attack: 0.01, dur: 0.6, gain: 0.07, detune: 3, send: 0.5 });
    },
    battleStart() {
      // metallic clash: bright bandpass burst + inharmonic ringing partials
      noise({ dur: 0.22, attack: 0.003, gain: 0.4, type: 'bandpass', freq: 2600, freqEnd: 1400, q: 6, send: 0.35 });
      noise({ dur: 0.1, attack: 0.002, gain: 0.2, type: 'highpass', freq: 4000, q: 0.7 });
      const t = ac.currentTime + 0.01;
      const partials = [831, 1244, 1873, 2513];
      for (let i = 0; i < partials.length; i++) {
        tone({ t, freq: partials[i], type: 'sine', attack: 0.003, dur: 0.55 - i * 0.08, gain: 0.07, detune: 5, send: 0.4 });
      }
    },
    motif(dir) {
      // dir: 1 rising, -1 falling
      const seq = dir > 0 ? [293.66, 349.23, 440] : [440, 349.23, 293.66]; // D4 F4 A4
      for (let i = 0; i < seq.length; i++) {
        tone({
          t: ac.currentTime + i * 0.14, freq: seq[i], type: 'triangle',
          attack: 0.01, dur: 0.42, gain: 0.24, detune: 6, send: 0.35, lpf: 3200,
        });
      }
    },
    drumHit(fHi, fLo, dur, gainV) {
      tone({ freq: fHi || 130, glideTo: fLo || 48, glideDur: (dur || 0.35) * 0.7, type: 'sine', attack: 0.004, dur: dur || 0.35, gain: gainV !== undefined ? gainV : 0.7, detune: 0 });
      noise({ dur: 0.06, attack: 0.002, gain: 0.18, type: 'lowpass', freq: 400, q: 0.7 });
    },
    siegeStart() { sfx.drumHit(120, 44, 0.42, 0.75); },
    siegeEnd() {
      // low boom + rumble tail
      tone({ freq: 70, glideTo: 34, glideDur: 0.8, type: 'sine', attack: 0.005, dur: 1.3, gain: 0.8, detune: 0 });
      noise({ dur: 1.6, attack: 0.02, gain: 0.28, type: 'lowpass', freq: 160, freqEnd: 45, q: 0.6, send: 0.3 });
    },
    hornSwell() {
      // detuned saws, slow attack — D3 + A3
      const t = ac.currentTime;
      tone({ t, freq: 146.83, type: 'sawtooth', attack: 0.55, dur: 1.2, gain: 0.22, detune: 9, lpf: 1100, send: 0.45 });
      tone({ t: t + 0.08, freq: 220, type: 'sawtooth', attack: 0.6, dur: 1.1, gain: 0.13, detune: 9, lpf: 1300, send: 0.45 });
      sfx.drumHit(110, 40, 0.5, 0.5);
    },
    warCadence() {
      // resolving cadence: E-minorish colour falling home to open D fifth
      const t = ac.currentTime;
      for (const f of [164.81, 246.94, 329.63]) { // E3 B3 E4
        tone({ t, freq: f, type: 'triangle', attack: 0.06, dur: 0.5, gain: 0.14, detune: 6, lpf: 2200, send: 0.4 });
      }
      for (const f of [146.83, 220, 293.66]) {    // D3 A3 D4
        tone({ t: t + 0.55, freq: f, type: 'triangle', attack: 0.06, dur: 1.1, gain: 0.16, detune: 6, lpf: 2200, send: 0.5 });
      }
    },
    bellGood() {
      tone({ freq: 1046.5, type: 'sine', attack: 0.005, dur: 0.8, gain: 0.16, detune: 3, send: 0.5 });
      tone({ freq: 1046.5 * 2.61, type: 'sine', attack: 0.005, dur: 0.35, gain: 0.05, detune: 0, send: 0.5 });
    },
    thudBad() {
      tone({ freq: 150, glideTo: 70, glideDur: 0.12, type: 'triangle', attack: 0.004, dur: 0.28, gain: 0.5, detune: 0, lpf: 700 });
      noise({ dur: 0.05, gain: 0.1, type: 'lowpass', freq: 350, q: 0.7 });
    },
    drumSmall() { sfx.drumHit(190, 70, 0.22, 0.45); },
    infoTick() {
      tone({ freq: 1400, type: 'sine', attack: 0.002, dur: 0.06, gain: 0.1, detune: 0 });
    },
    fanfareWin() {
      // D Dorian, layered fifths: D4 E4 F4 A4 C5 D5
      const seq = [293.66, 329.63, 349.23, 440, 523.25, 587.33];
      const t0 = ac.currentTime + 0.05;
      for (let i = 0; i < seq.length; i++) {
        const t = t0 + i * 0.21;
        const last = i === seq.length - 1;
        const dur = last ? 1.6 : 0.5;
        tone({ t, freq: seq[i], type: 'triangle', attack: 0.015, dur, gain: 0.26, detune: 7, lpf: 3400, send: 0.55 });
        tone({ t, freq: seq[i] * FIFTH, type: 'sine', attack: 0.02, dur: dur * 0.9, gain: 0.11, detune: 5, send: 0.55 });
        if (last) tone({ t, freq: seq[i] / 2, type: 'sawtooth', attack: 0.04, dur: 1.6, gain: 0.1, detune: 8, lpf: 900, send: 0.5 });
      }
      sfx.drumHit(120, 46, 0.4, 0.55);
    },
    lamentLoss() {
      // slow descent by minor seconds: A4 -> Ab4 -> G4
      const seq = [440, 415.3, 392];
      const t0 = ac.currentTime + 0.05;
      for (let i = 0; i < seq.length; i++) {
        const t = t0 + i * 0.85;
        const last = i === seq.length - 1;
        tone({ t, freq: seq[i], type: 'triangle', attack: 0.25, dur: last ? 2.2 : 1.0, gain: 0.22, detune: 8, lpf: 1800, send: 0.6 });
        tone({ t, freq: seq[i] / 2, type: 'sine', attack: 0.3, dur: last ? 2.2 : 1.0, gain: 0.12, detune: 0, send: 0.5 });
      }
    },
    quillScratch() {
      // a few shaped high-noise grains
      const t0 = ac.currentTime;
      const grains = [[0, 0.07], [0.09, 0.05], [0.17, 0.1], [0.3, 0.06]];
      for (const [off, dur] of grains) {
        noise({ t: t0 + off, dur, attack: 0.01, gain: 0.12, type: 'bandpass', freq: 3400 + off * 2000, q: 2.2 });
      }
    },
    airRaid() {
      // engines droning in, a falling whistle, three bombs walking the target
      const t = ac.currentTime;
      tone({ t, freq: 88, type: 'sawtooth', attack: 0.18, dur: 1.25, gain: 0.10, detune: 9, lpf: 420 });
      tone({ t, freq: 66, type: 'sawtooth', attack: 0.18, dur: 1.25, gain: 0.08, detune: 7, lpf: 360 });
      tone({ t: t + 0.5, freq: 1400, glideTo: 260, glideDur: 0.55, type: 'sine', attack: 0.03, dur: 0.6, gain: 0.06 });
      for (let i = 0; i < 3; i++) {
        const bt = t + 0.95 + i * 0.24;
        noise({ t: bt, dur: 0.4, attack: 0.004, gain: 0.3, type: 'lowpass', freq: 900, freqEnd: 130, q: 0.7, send: 0.5 });
        tone({ t: bt, freq: 72, glideTo: 34, glideDur: 0.3, type: 'sine', attack: 0.004, dur: 0.42, gain: 0.26 });
      }
    },

    // ---------------------------------------------- the arms speak (SPEC §191)
    // What an order to march sounds like, by the arm that sets the column's
    // pace. Every one is the same two primitives the rest of this file uses —
    // a shaped noise burst is a footfall, a hoof, or a track link; a low
    // sawtooth held under it is an engine.
    march() {
      // tramping feet: four soft thuds on a walking cadence, kit rattling
      const t = ac.currentTime;
      for (let i = 0; i < 4; i++) {
        const bt = t + i * 0.17;
        noise({ t: bt, dur: 0.1, attack: 0.004, gain: 0.16, type: 'lowpass', freq: 260, freqEnd: 110, q: 0.7 });
        noise({ t: bt + 0.02, dur: 0.05, attack: 0.003, gain: 0.035, type: 'bandpass', freq: 2600, q: 2.2 });
      }
    },
    marchDrum() {
      // the musket age marches to a drum: the same feet, a snare over them
      sfx.march();
      const t = ac.currentTime;
      for (const off of [0, 0.34]) {
        noise({ t: t + off, dur: 0.07, attack: 0.002, gain: 0.09, type: 'bandpass', freq: 1900, q: 1.2 });
        noise({ t: t + off + 0.085, dur: 0.05, attack: 0.002, gain: 0.05, type: 'bandpass', freq: 2300, q: 1.4 });
      }
    },
    marchBoots() {
      // boots and slung rifles: heavier tread, less kit, a truck somewhere off
      const t = ac.currentTime;
      for (let i = 0; i < 5; i++) {
        const bt = t + i * 0.14;
        noise({ t: bt, dur: 0.09, attack: 0.003, gain: 0.19, type: 'lowpass', freq: 200, freqEnd: 80, q: 0.8 });
      }
      tone({ t, freq: 58, type: 'sawtooth', attack: 0.2, dur: 0.7, gain: 0.05, detune: 6, lpf: 240 });
    },
    hooves() {
      // a canter: the four-beat gait, unevenly spaced, with a whinny of dust
      const t = ac.currentTime;
      const beats = [0, 0.085, 0.155, 0.24, 0.42, 0.505, 0.575, 0.66];
      for (let i = 0; i < beats.length; i++) {
        const bt = t + beats[i];
        const strong = i % 4 === 0;
        noise({ t: bt, dur: 0.075, attack: 0.002, gain: strong ? 0.26 : 0.17, type: 'bandpass', freq: 340, q: 1.6 });
        tone({ t: bt, freq: strong ? 150 : 190, glideTo: 70, glideDur: 0.06, type: 'sine', attack: 0.002, dur: 0.09, gain: strong ? 0.2 : 0.12, detune: 0 });
      }
      noise({ t: t + 0.12, dur: 0.5, attack: 0.1, gain: 0.045, type: 'highpass', freq: 3200, q: 0.6 });
    },
    engines() {
      // armor on the move: a diesel note that rises and settles, track links
      // clattering over it. This is the cue the 1948 chapter is built for.
      const t = ac.currentTime;
      tone({ t, freq: 44, glideTo: 62, glideDur: 0.5, type: 'sawtooth', attack: 0.1, dur: 1.4, gain: 0.24, detune: 11, lpf: 300 });
      tone({ t: t + 0.06, freq: 88, glideTo: 124, glideDur: 0.5, type: 'square', attack: 0.14, dur: 1.25, gain: 0.07, detune: 8, lpf: 380 });
      for (let i = 0; i < 9; i++) {
        noise({ t: t + 0.1 + i * 0.115, dur: 0.045, attack: 0.002, gain: 0.075, type: 'bandpass', freq: 2900 + (i % 3) * 400, q: 3.2 });
      }
    },
    timber() {
      // engines on ox-carts: rope creaking on a windlass, wheels on stone
      const t = ac.currentTime;
      for (let i = 0; i < 3; i++) {
        const bt = t + i * 0.3;
        tone({ t: bt, freq: 230, glideTo: 168, glideDur: 0.26, type: 'sawtooth', attack: 0.05, dur: 0.3, gain: 0.07, detune: 12, lpf: 900 });
        noise({ t: bt + 0.12, dur: 0.14, attack: 0.01, gain: 0.09, type: 'lowpass', freq: 420, freqEnd: 190, q: 0.9 });
      }
    },
    limber() {
      // guns coming out of park: a tractor note and the trail dropping onto
      // the hook — one clank, and it is the loudest thing in the cue
      const t = ac.currentTime;
      tone({ t, freq: 52, glideTo: 72, glideDur: 0.45, type: 'sawtooth', attack: 0.12, dur: 1.0, gain: 0.16, detune: 9, lpf: 280 });
      noise({ t: t + 0.55, dur: 0.24, attack: 0.002, gain: 0.2, type: 'bandpass', freq: 1500, q: 1.1, send: 0.4 });
      tone({ t: t + 0.55, freq: 620, type: 'triangle', attack: 0.002, dur: 0.35, gain: 0.1, detune: 6, send: 0.5 });
    },

    // What a field sounds like when the two hosts meet, by the arm leading it.
    clash() { sfx.battleStart(); },                       // iron on iron, as it always was
    charge() {
      // hooves at the gallop into a horn, then the crash of contact
      sfx.hooves();
      const t = ac.currentTime;
      tone({ t: t + 0.1, freq: 175, type: 'sawtooth', attack: 0.06, dur: 0.7, gain: 0.16, detune: 10, lpf: 1200, send: 0.45 });
      tone({ t: t + 0.28, freq: 262, type: 'sawtooth', attack: 0.05, dur: 0.6, gain: 0.11, detune: 10, lpf: 1400, send: 0.45 });
      noise({ t: t + 0.66, dur: 0.3, attack: 0.003, gain: 0.34, type: 'bandpass', freq: 2200, freqEnd: 1100, q: 4, send: 0.4 });
    },
    stones() {
      // slings and bows: whipping air, then a scatter of hits on shields
      const t = ac.currentTime;
      for (let i = 0; i < 5; i++) {
        const bt = t + i * 0.055;
        noise({ t: bt, dur: 0.12, attack: 0.004, gain: 0.09, type: 'bandpass', freq: 2400 + i * 250, freqEnd: 900, q: 4 });
      }
      for (let i = 0; i < 6; i++) {
        noise({ t: t + 0.3 + i * 0.045, dur: 0.06, attack: 0.002, gain: 0.1, type: 'bandpass', freq: 800 + (i % 3) * 300, q: 2 });
      }
    },
    engines_() {
      // torsion engines: the ratchet, the release, the shock through the frame
      const t = ac.currentTime;
      for (let i = 0; i < 4; i++) {
        noise({ t: t + i * 0.06, dur: 0.03, attack: 0.002, gain: 0.07, type: 'bandpass', freq: 1700, q: 5 });
      }
      noise({ t: t + 0.32, dur: 0.18, attack: 0.002, gain: 0.26, type: 'lowpass', freq: 1200, freqEnd: 260, q: 0.9, send: 0.4 });
      tone({ t: t + 0.32, freq: 120, glideTo: 55, glideDur: 0.2, type: 'triangle', attack: 0.003, dur: 0.35, gain: 0.2 });
    },
    volley() {
      // the musket age: a ragged rank fire, then the second rank
      const t = ac.currentTime;
      for (const off of [0, 0.5]) {
        for (let i = 0; i < 7; i++) {
          noise({ t: t + off + i * 0.012 + Math.random() * 0.02, dur: 0.13, attack: 0.002, gain: 0.13, type: 'lowpass', freq: 1800, freqEnd: 300, q: 0.8, send: 0.3 });
        }
        tone({ t: t + off, freq: 96, glideTo: 44, glideDur: 0.18, type: 'sine', attack: 0.003, dur: 0.3, gain: 0.2 });
      }
    },
    rifleFire() {
      // magazine rifles and a machine gun somewhere down the line
      const t = ac.currentTime;
      for (let i = 0; i < 14; i++) {
        noise({ t: t + i * 0.055 + Math.random() * 0.03, dur: 0.07, attack: 0.001, gain: 0.1, type: 'bandpass', freq: 1700 + Math.random() * 900, q: 1.6, send: 0.25 });
      }
    },
    cannonade() {
      // guns firing in battery: three rounds, each a crack and a long roll
      const t = ac.currentTime;
      for (let i = 0; i < 3; i++) {
        const bt = t + i * 0.33;
        noise({ t: bt, dur: 0.5, attack: 0.002, gain: 0.34, type: 'lowpass', freq: 1400, freqEnd: 90, q: 0.7, send: 0.55 });
        tone({ t: bt, freq: 84, glideTo: 32, glideDur: 0.35, type: 'sine', attack: 0.003, dur: 0.55, gain: 0.3 });
      }
    },
    armorFire() {
      // tanks going in: engines under a high-velocity crack and its echo
      sfx.engines();
      const t = ac.currentTime;
      for (const off of [0.35, 0.72]) {
        noise({ t: t + off, dur: 0.16, attack: 0.001, gain: 0.32, type: 'bandpass', freq: 2600, freqEnd: 700, q: 2.5, send: 0.5 });
        tone({ t: t + off, freq: 110, glideTo: 40, glideDur: 0.22, type: 'sine', attack: 0.002, dur: 0.4, gain: 0.24 });
      }
    },
  };

  // ------------------------------------------------------------- music (SPEC §27, §51)
  // A sweeping generative score: slow chord progressions on a warm string
  // pad (no static drone), a recurring heroic refrain, harp arpeggios in the
  // quiet stretches, drums that swell with the mood. The Jewish identity
  // lives in the modes — peace speaks Adonai Malakh (the majestic synagogue
  // mode, major with a flat seventh), war Freygish (Ahava Rabbah) — and in
  // each age's lead voice:
  //   'lyre'    (167 BCE – 66 CE): kinnor plucks doubled by a soft horn.
  //   'klezmer' (115 – 614):       a warm, gently breathing reed.
  //   'hora'    (1948):            a horn ensemble — and Hava Nagila (the
  //             traditional nigun) returns as an occasional refrain rather
  //             than a loop; a military snare underlines the war.
  const MODES = {
    dorian: [0, 2, 3, 5, 7, 9, 10],
    freygish: [0, 1, 4, 5, 7, 8, 10],       // Ahava Rabbah
    adonai: [0, 2, 4, 5, 7, 9, 10],         // Adonai Malakh — major, flat 7
  };
  // The Hava Nagila refrain (freygish degrees, eighth grid, null = rest).
  const HORA_TUNE = [
    0, null, 1, 2, 3, null, 3, null, 4, 3, 2, 3, 2, 1, null, null,
    0, null, 1, 2, 3, null, 3, null, 4, 3, 2, 1, 0, null, null, null,
  ];
  // The heroic refrain (scale degrees, one per beat; 7 = the octave): a
  // rising arpeggio sweep, a settling answer, the sweep again, a high close.
  const THEME = [0, 2, 4, 7, 5, 4, 2, 4, 0, 2, 4, 7, 8, 7, null, null];
  // Chord progressions (semitone offset from D, minor?) — one chord per two
  // bars. Peace strides I–bVII–IV–I; war marches i–bVI–bVII–i; battle surges
  // on the phrygian second.
  const PROGS = {
    peace: [[0, false], [-2, false], [5, false], [0, false]],
    war: [[0, true], [8, false], [10, false], [0, true]],
    battle: [[0, true], [1, false], [10, false], [0, true]],
  };
  const CHORD_BEATS = 8;
  const MUSIC_LVL = 0.55;   // into master (which already sits at ~0.22)
  // Both recordings and live performances reach this fader at the same level.
  const SCORE_LVL = 1;
  const SONG_LVL = 0.45;
  const SCORE_IN = 1.4;     // time constant of the score's return
  // SPEC §296: one music at a time. A campaign's music is its songs, one
  // after another with a breath between; the open score is the title
  // screen's, and leaves by finishing — a fade, then a rest — before the
  // first song begins on its own first bar.
  const SCORE_FADE = 3;     // seconds the open score takes to leave
  const REST = 1.5;         // the silence after it, before the first song
  // A month turn can hold the page for half a second (1948: up to ~0.45 s
  // of simulation alone), and a note scheduled late is a note dropped: the
  // songs are written out this far ahead.
  const SONG_AHEAD = 1.5;
  const mus = {
    started: false,
    gain: null, droneGain: null, droneFilter: null, droneOscs: [],
    padVoices: [],          // [{osc, gain}] — root, fifth, third of the chord
    timer: null,
    nextBeat: 0, beat: 0,
    mood: 'peace', era: 'antique', style: 'lyre',
    scoreMood: 'peace',     // the mood the open score is playing in
    chordIdx: -1,           // which chord of the progression is sounding
    themePos: -1,           // -1 = between refrains; else index into the tune
    refrainIn: 18,          // beats until the next refrain begins
    horaTurn: 0,            // 1948 alternates the heroic theme and the hora
    arpStep: 0,             // harp arpeggio position on the chord tones
    notes: 0,               // debug counter (tests read this)
    scoreInput: null,       // dry instruments and room return share the fade
    send: null,
    // The songs (SPEC §289): one plays at a time, on its own bus, and the
    // open score (everything above) rests while it does.
    song: null,             // {def, events, idx, start, end, bus}
    nextSongAt: 0,          // ac time the next song may begin
    recent: [],             // ids of the last songs, so they do not repeat
    // SPEC §295/§296: the open score and the songs each have a bus, and
    // never play over each other.
    scoreBus: null,
    scoreOn: true,          // the open score is playing (or coming back)
    scoreUntil: 0,          // ac time its fade-out ends (it plays until then)
    meter: null,            // an analyser on the whole score, for the tests
    campaign: null,         // the game whose music this is (a new one begins again)
  };

  function noteHz(rootHz, mode, degree) {
    const scale = MODES[mode] || MODES.dorian;
    const oct = Math.floor(degree / scale.length);
    const semi = scale[((degree % scale.length) + scale.length) % scale.length];
    return rootHz * Math.pow(2, oct + semi / 12);
  }

  // Which age sings (SPEC §48): by bookmark, falling back to the year.
  const STYLE_BY_BOOKMARK = {
    '931bce': 'lyre', '732bce': 'lyre', '597bce': 'lyre',
    '167bce': 'lyre', '67bce': 'lyre', '40bce': 'lyre', '66ce': 'lyre',
    '115ce': 'klezmer', '132ce': 'klezmer', '351ce': 'klezmer', '614ce': 'klezmer',
    '1948ce': 'hora',
  };

  function pollMood() {
    let mood = 'peace';
    let era = 'antique';
    let style = 'lyre';
    try {
      const g = getGame ? getGame() : null;
      if (g) {
        era = g.date.y >= 1900 ? 'modern' : g.date.y >= 500 ? 'medieval' : 'antique';
        style = STYLE_BY_BOOKMARK[g.bookmarkId]
          || (era === 'modern' ? 'hora' : era === 'medieval' ? 'klezmer' : 'lyre');
        const me = g.playerTag;
        const t = g.tags && g.tags[me];
        const inBattle = (g.battles || []).some((b) =>
          [].concat(b.atk || [], b.def || []).some((id) => {
            const a = g.armies && g.armies[id];
            return a && a.tag === me;
          }));
        if (inBattle) mood = 'battle';
        else if (t && ((t.atWarWith || []).some((e) => g.tags[e]?.alive)
          || (g.wars || []).some(w => w.attackers.includes(me) || w.defenders.includes(me)))) {
          // A starting coalition can exist before the player's enemy list is populated.
          mood = 'war';
        }
      }
    } catch (e) { warnOnce('mood', e); }
    mus.mood = mood;
    mus.era = era;
    mus.style = style;
    try {
      const g = getGame ? getGame() : null;
      if (g) songAge = songAgeOf(g.bookmarkId, g.date && g.date.y);
      // A campaign has begun (a new game, a loaded one): its music begins.
      if (g && g !== mus.campaign && ac) {
        mus.campaign = g;
        beginCampaign();
      }
    } catch (e) { warnOnce('song-age', e); }
  }

  function musTone(opts) {
    // like tone(), but into the music bus
    const t0 = opts.t !== undefined ? opts.t : ac.currentTime;
    const g = ac.createGain();
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.linearRampToValueAtTime(opts.gain || 0.1, t0 + (opts.attack || 0.005));
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + (opts.attack || 0.005) + (opts.dur || 0.8));
    let out = g;
    if (opts.lpf) {
      const f = ac.createBiquadFilter();
      f.type = 'lowpass';
      f.frequency.value = opts.lpf;
      g.connect(f);
      out = f;
    }
    out.connect(mus.scoreInput);
    if (opts.send) {
      const s = ac.createGain();
      s.gain.value = opts.send;
      out.connect(s);
      s.connect(mus.send);
    }
    const o = ac.createOscillator();
    o.type = opts.type || 'triangle';
    o.frequency.setValueAtTime(opts.freq, t0);
    if (opts.glideTo) o.frequency.exponentialRampToValueAtTime(Math.max(1, opts.glideTo), t0 + (opts.glideDur || opts.dur || 0.4));
    if (opts.detune) o.detune.value = opts.detune;
    if (opts.vibrato) { // {hz, cents} — the clarinet breathes (SPEC §48)
      const lfo = ac.createOscillator();
      lfo.frequency.value = opts.vibrato.hz || 5.5;
      const vg = ac.createGain();
      vg.gain.value = opts.vibrato.cents || 12;
      lfo.connect(vg);
      vg.connect(o.detune);
      lfo.start(t0);
      lfo.stop(t0 + (opts.attack || 0.005) + (opts.dur || 0.8) + 0.1);
    }
    o.connect(g);
    o.start(t0);
    o.stop(t0 + (opts.attack || 0.005) + (opts.dur || 0.8) + 0.1);
    mus.notes++;
  }

  function musNoise(opts) {
    const t0 = opts.t !== undefined ? opts.t : ac.currentTime;
    const src = ac.createBufferSource();
    src.buffer = noiseBuf;
    src.loop = true;
    const f = ac.createBiquadFilter();
    f.type = opts.type || 'bandpass';
    f.frequency.value = opts.freq || 2000;
    f.Q.value = opts.q !== undefined ? opts.q : 1;
    const g = ac.createGain();
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.linearRampToValueAtTime(opts.gain || 0.05, t0 + (opts.attack || 0.004));
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + (opts.attack || 0.004) + (opts.dur || 0.08));
    src.connect(f);
    f.connect(g);
    g.connect(mus.scoreInput);
    src.start(t0);
    src.stop(t0 + (opts.attack || 0.004) + (opts.dur || 0.08) + 0.1);
  }

  function startMusic() {
    if (mus.started || !ac) return;
    mus.started = true;
    mus.gain = ac.createGain();
    mus.gain.gain.value = musicOn ? MUSIC_LVL * level('music') : 0;
    mus.gain.connect(master);
    mus.scoreBus = ac.createGain();
    mus.scoreBus.gain.value = SCORE_LVL;
    mus.scoreBus.connect(mus.gain);
    mus.meter = ac.createAnalyser();
    mus.meter.fftSize = 2048;
    mus.gain.connect(mus.meter);
    const score = createLiveMix(ac, mus.scoreBus, 'score');
    mus.scoreInput = score.input;
    mus.send = score.send;

    // The string pad: three persistent voices (root, fifth, third) that
    // glide between chords through a slow-breathing lowpass — a section,
    // not a drone. The progression sequencer retunes them every two bars.
    mus.droneGain = ac.createGain();
    mus.droneGain.gain.value = 0.05;
    mus.droneFilter = ac.createBiquadFilter();
    mus.droneFilter.type = 'lowpass';
    mus.droneFilter.frequency.value = 640;
    mus.droneFilter.Q.value = 0.6;
    mus.droneFilter.connect(mus.droneGain);
    mus.droneGain.connect(mus.scoreInput);
    for (const [hz, level] of [[73.42, 1], [110, 0.7], [92.5, 0.55]]) {
      const o = ac.createOscillator();
      o.type = 'sawtooth';
      o.frequency.value = hz;
      o.detune.value = (Math.random() * 8) - 4;
      const og = ac.createGain();
      og.gain.value = level * 0.5;
      o.connect(og);
      og.connect(mus.droneFilter);
      o.start();
      mus.droneOscs.push(o);
      mus.padVoices.push({ osc: o, gain: og, level });
    }
    // A very slow LFO breathes the pad's filter.
    const lfo = ac.createOscillator();
    lfo.frequency.value = 0.045;
    const lfoGain = ac.createGain();
    lfoGain.gain.value = 160;
    lfo.connect(lfoGain);
    lfoGain.connect(mus.droneFilter.frequency);
    lfo.start();

    mus.nextBeat = ac.currentTime + 0.2;
    // The title screen hears the open score and no song (SPEC §295); pollMood
    // begins a campaign's music the moment a game appears.
    mus.nextSongAt = Infinity;
    mus.scoreOn = true;
    mus.campaign = null;
    mus.timer = setInterval(scheduleAhead, 200);
  }

  // ---------------------------------------------------------- the songs --
  let songAge = 'temple';

  // Which song is next, by the setting: one song, every song, or (automatic)
  // a song of this age written for this mood, not one heard just now.
  // At war every song plays as its war version (SPEC §295): a chosen song,
  // the shuffle and the automatic choice alike. Automatic at war draws on the
  // age's war songs and the war versions of its songs of peace.
  function pickSong() {
    const choice = getSetting('song');
    if (choice === 'score') return null;
    const atWar = mus.mood !== 'peace';
    const dress = (x) => (atWar ? warVersionOf(x) : x);
    if (choice !== 'auto' && choice !== 'shuffle') {
      const one = ALL_SONGS.find((x) => x.id === choice);
      // Peace-only recordings have no war arrangement. Use the age's
      // wartime pool until peace, preserving the player's saved choice.
      if (one && (!atWar || isWarSong(dress(one)))) return dress(one);
    }
    let pool = choice === 'shuffle' ? ALL_SONGS.filter(x => !atWar || isWarSong(dress(x)))
      : ALL_SONGS.filter((x) => x.ages.includes(songAge)
        && (!x.bookmarks || x.bookmarks.includes(mus.campaign?.bookmarkId))
        && (x.recording ? x.moods.includes(mus.mood) : atWar || x.moods.includes('peace')));
    if (!pool.length) return null;
    const fresh = pool.filter((x) => !mus.recent.includes(x.id));
    if (fresh.length) pool = fresh;
    return dress(pool[(Math.random() * pool.length) | 0]);
  }

  const recordings = new Map();
  async function loadRecording(path) {
    const embedded = globalThis.__JU_ASSETS__?.[path];
    let bytes;
    if (embedded) {
      const data = atob(embedded.slice(embedded.indexOf(',') + 1));
      bytes = Uint8Array.from(data, ch => ch.charCodeAt(0)).buffer;
    } else {
      const res = await fetch(path);
      if (!res.ok) throw new Error('Recording HTTP ' + res.status);
      bytes = await res.arrayBuffer();
    }
    return ac.decodeAudioData(bytes);
  }

  async function startRecording(cur, at) {
    const path = cur.def.recording;
    try {
      // A decoded minute is some 20 MB: keep only the recording that plays.
      for (const held of recordings.keys()) if (held !== path) recordings.delete(held);
      if (!recordings.has(path)) recordings.set(path, loadRecording(path));
      const buffer = await recordings.get(path);
      if (mus.song !== cur) return;
      const source = ac.createBufferSource();
      source.buffer = buffer;
      source.connect(cur.bus);
      cur.start = Math.max(at, ac.currentTime);
      cur.end = cur.start + buffer.duration;
      cur.source = source;
      source.start(cur.start);
    } catch (e) {
      recordings.delete(path);
      warnOnce(path, e);
      if (mus.song === cur) cur.end = ac.currentTime;
    }
  }

  // Begin `def` at ac time `at`. `fromBeat`: start at that beat of its form
  // (the war band taking up a tune where the song had got to), with the
  // harmony already sounding at that beat taken up too.
  function startSong(def, at, fromBeat) {
    const tl = def.recording ? { events: [], beats: 0, duration: def.duration } : buildTimeline(def);
    const spb = def.bpm ? 60 / def.bpm : 0;
    const skip = fromBeat > 0 ? fromBeat * spb : 0;
    const songBus = ac.createGain();
    songBus.gain.value = SONG_LVL;
    songBus.connect(mus.gain);
    let play = null;
    if (!def.recording) {
      const { input, send } = createLiveMix(ac, songBus, def.id);
      play = createSongVoices(ac, input, send, noiseBuf);
    }
    let idx = 0;
    while (idx < tl.events.length && tl.events[idx].t < skip - 1e-6) idx++;
    for (let i = 0; i < idx; i++) {
      const ev = tl.events[i];
      if (ev.kind === 'chord' && ev.t + ev.dur > skip + 0.05) {
        try { play({ ...ev, dur: ev.t + ev.dur - skip }, at); } catch (e) { warnOnce('song-note', e); }
      }
    }
    mus.song = {
      def, events: tl.events, idx, start: at - skip, end: at - skip + tl.duration, bus: songBus,
      beats: tl.beats, spb, from: fromBeat || 0, play, cut: null, noTurn: false,
    };
    if (def.recording) startRecording(mus.song, at);
    const base = def.base || def.id;
    mus.recent = mus.recent.filter((x) => x !== base);
    mus.recent.push(base);
    while (mus.recent.length > Math.min(3, ALL_SONGS.length - 1)) mus.recent.shift();
  }

  // A song's bus goes quiet from `at` (its last notes released, not cut),
  // and is let go once it has.
  function releaseSong(cur, at, tc) {
    try {
      cur.bus.gain.cancelScheduledValues(at);
      cur.bus.gain.setTargetAtTime(0, at, tc);
      if (cur.source) cur.source.stop(at + tc * 8);
      const ms = Math.max(0, at - ac.currentTime) * 1000 + tc * 8000;
      setTimeout(() => { try { cur.bus.disconnect(); } catch (e) { /* gone */ } }, ms);
    } catch (e) { warnOnce('song-end', e); }
  }

  // Let the song go now, with a short fade. What follows it waits for the
  // fade (the callers set nextSongAt), so two songs never sound at once.
  function endSong() {
    const cur = mus.song;
    if (!cur) return;
    mus.song = null;
    releaseSong(cur, ac.currentTime, 0.35);
  }

  // Stop a gain's planned moves where it stands — a fade turned back midway
  // goes on from where it had got to, not from where it began. Now: the
  // value it has now, written as an event (a gain set by .value has none,
  // and a ramp with no event before it runs from time zero — a cut). Later:
  // held where its moves will have taken it by then.
  function holdAt(p, at) {
    if (at > ac.currentTime + 0.05 && p.cancelAndHoldAtTime) { p.cancelAndHoldAtTime(at); return; }
    const v = p.value;
    p.cancelScheduledValues(at);
    p.setValueAtTime(v, at);
  }

  // The open score leaves by fading over SCORE_FADE seconds — it keeps
  // playing under the fade, so it is heard ending, not cut.
  function scoreLeaves(at, duration = SCORE_FADE) {
    mus.scoreOn = false;
    mus.scoreUntil = at + duration;
    try {
      const p = mus.scoreBus.gain;
      holdAt(p, at);
      p.linearRampToValueAtTime(0, at + duration);
    } catch (e) { /* fine */ }
  }
  // …and comes back gently: the title screen, the open-score setting, or an
  // hour with no song for it.
  function scoreReturns(at) {
    mus.scoreOn = true;
    try {
      holdAt(mus.scoreBus.gain, at);
      mus.scoreBus.gain.setTargetAtTime(SCORE_LVL, at, SCORE_IN);
    } catch (e) { /* fine */ }
  }

  // The next song: once whatever is sounding has gone. A song is never
  // begun over the open score: the score leaves first, then a rest.
  function songAfter(wait) {
    const now = ac.currentTime;
    if (mus.scoreOn) {
      scoreLeaves(now);
      mus.nextSongAt = now + SCORE_FADE + REST;
    } else {
      mus.nextSongAt = Math.max(now + wait, mus.scoreUntil + REST);
    }
  }

  // A campaign begins (SPEC §296): what was playing ends — the title
  // screen's open score by fading out, a last campaign's song by its short
  // fade — and after a rest its first song begins at its first bar.
  function beginCampaign() {
    mus.recent = [];
    if (getSetting('song') === 'score') return; // the open score plays on
    const had = !!mus.song;
    endSong();
    if (mus.mood !== 'peace' && mus.scoreOn) {
      // The audio clock runs during the opening pause. Clear the title
      // score quickly and skip its usual rest for an active war.
      scoreLeaves(ac.currentTime, 0.18);
      mus.nextSongAt = mus.scoreUntil;
      return;
    }
    songAfter(had ? 1.6 : 0.3);
  }

  // Between songs, a breath of silence — never the open score talking in.
  function gapAfterSong() {
    return getSetting('song') === 'auto' ? 4 + Math.random() * 4 : 2.5;
  }

  function songChoiceChanged() {
    if (!ac || !mus.started) return;
    mus.recent = [];
    const had = !!mus.song;
    endSong();
    if (getSetting('song') === 'score') {
      mus.nextSongAt = Infinity;
      if (!mus.scoreOn) scoreReturns(ac.currentTime + (had ? 1.4 : 0.1));
      return;
    }
    if (!mus.campaign) return; // the title screen keeps its score; the choice waits
    songAfter(had ? 1.6 : 0.3);
  }

  // Skip ahead: the next song of the hour (one chosen song starts over).
  function nextSong() {
    if (!ac || !mus.started || !mus.campaign || getSetting('song') === 'score') return;
    const had = !!mus.song;
    endSong();
    songAfter(had ? 1.6 : 0.3);
  }

  // War comes (SPEC §295/§296): the war band takes up the tune at the next
  // bar line after the notes already written out, at the same beat of the
  // form — no gap, no jump ahead. A song all but over ends as it is.
  function planWarTurn(cur, horizon) {
    const war = warVersionOf(cur.def);
    if (!war || war === cur.def) { cur.noTurn = true; return; }
    const meter = cur.def.meter || 4;
    const bar = meter * cur.spb;
    const beat = Math.max(0, Math.ceil((horizon - cur.start) / bar - 1e-6)) * meter;
    if (beat > cur.beats - 2 * meter) { cur.noTurn = true; return; }
    cur.cut = { at: cur.start + beat * cur.spb, def: war, beat };
  }

  // Called every scheduler pass: keeps the song fed, ends it, starts the next.
  function songTick(horizon) {
    const now = ac.currentTime;
    const cur = mus.song;
    if (cur) {
      // Never the other way: a war version plays out after the peace.
      if (mus.mood !== 'peace' && !isWarSong(cur.def) && !cur.cut && !cur.noTurn) {
        if (cur.def.recording) {
          endSong();
          songAfter(1.6);
          return;
        }
        planWarTurn(cur, horizon);
      }
      const until = cur.cut ? Math.min(horizon, cur.cut.at) : horizon;
      while (cur.idx < cur.events.length && cur.start + cur.events[cur.idx].t < until) {
        const ev = cur.events[cur.idx++];
        const at = cur.start + ev.t;
        if (at < now - 0.05) continue; // fell behind (muted, a hidden tab): drop, keep time
        try { cur.play(ev, Math.max(at, now)); mus.notes++; } catch (e) { warnOnce('song-note', e); }
      }
      if (cur.cut && horizon >= cur.cut.at) {
        const { at, def, beat } = cur.cut;
        releaseSong(cur, at, 0.12);
        startSong(def, at, beat);
        return;
      }
      if (now >= cur.end) {
        mus.song = null;
        try { cur.bus.disconnect(); } catch (e) { /* gone */ }
        mus.nextSongAt = now + gapAfterSong();
      }
      return;
    }
    if (now >= mus.nextSongAt) {
      const def = pickSong();
      if (!def) { // nothing for this hour: the open score, and look again
        if (!mus.scoreOn) scoreReturns(now);
        mus.nextSongAt = now + 30;
        return;
      }
      if (mus.scoreOn) { songAfter(0); return; } // the open score leaves first
      startSong(def, now + 0.1, 0);
    }
  }

  function scheduleAhead() {
    if (!ac || !musicOn || muted) return;
    try {
      pollMood();
      songTick(ac.currentTime + SONG_AHEAD);
      const now = ac.currentTime;
      // the open score plays while it is on, and under its own fade-out —
      // in the mood it had, so a campaign at war does not drum it out
      if (!mus.scoreOn && now >= mus.scoreUntil) return;
      if (mus.scoreOn) mus.scoreMood = mus.mood;
      const horizon = now + 0.6;
      // after a mute/toggle, resume from now — never burst-schedule the gap
      if (mus.nextBeat < now) mus.nextBeat = now + 0.1;
      while (mus.nextBeat < horizon) {
        const beatDur = mus.scoreMood === 'battle' ? 0.44 : mus.scoreMood === 'war' ? 0.52 : 0.66;
        scheduleBeat(mus.nextBeat, mus.beat++, beatDur);
        mus.nextBeat += beatDur;
      }
    } catch (e) { warnOnce('sched', e); }
  }

  // The progression sequencer: retune the pad to the mood's current chord.
  function tuneChord(t, mood, chordIdx) {
    const prog = PROGS[mood] || PROGS.peace;
    const [off, minor] = prog[chordIdx % prog.length];
    const root = 73.42 * Math.pow(2, off / 12); // around D2
    const targets = [root, root * Math.pow(2, 7 / 12), root * Math.pow(2, (minor ? 3 : 4) / 12) * 2];
    for (let v = 0; v < mus.padVoices.length; v++) {
      const pv = mus.padVoices[v];
      try { pv.osc.frequency.setTargetAtTime(targets[v] || root, t, 0.5); }
      catch (e) { pv.osc.frequency.value = targets[v] || root; }
    }
    return { off, minor, root };
  }

  // The lead: each age's voice, warm and unhurried — no squares, no sobbing.
  function leadNote(t, hz, dur, gain, style) {
    if (style === 'lyre') {
      musTone({ t, freq: hz, type: 'triangle', attack: 0.005, dur: dur * 1.15, gain, lpf: 2400, send: 0.5, detune: 3 });
      musTone({ t, freq: hz / 2, type: 'sawtooth', attack: 0.09, dur, gain: gain * 0.45, lpf: 950, send: 0.55, vibrato: { hz: 4.4, cents: 7 } });
    } else if (style === 'klezmer') {
      musTone({ t, freq: hz, type: 'triangle', attack: 0.05, dur, gain, lpf: 2100, send: 0.5, vibrato: { hz: 5, cents: 9 } });
      musTone({ t, freq: hz / 2, type: 'sine', attack: 0.05, dur, gain: gain * 0.5, send: 0.35 });
    } else {
      musTone({ t, freq: hz, type: 'sawtooth', attack: 0.07, dur, gain: gain * 0.7, lpf: 1500, send: 0.55, detune: -5, vibrato: { hz: 4.8, cents: 8 } });
      musTone({ t, freq: hz, type: 'sawtooth', attack: 0.07, dur, gain: gain * 0.7, lpf: 1500, send: 0.55, detune: 5 });
      musTone({ t, freq: hz / 2, type: 'sine', attack: 0.06, dur, gain: gain * 0.4, send: 0.3 });
    }
  }

  function scheduleBeat(t, i, beatDur) {
    const mood = mus.scoreMood;
    const style = mus.style;
    const mode = mood === 'peace' ? 'adonai' : 'freygish';
    // the piece breathes, gently — swells, never dead air
    const breath = 0.75 + 0.25 * Math.sin(i / 24);

    // ---- harmony: one chord per two bars, pads swelling with the mood ----
    const chordIdx = (i / CHORD_BEATS) | 0;
    let chord = null;
    if (chordIdx !== mus.chordIdx) {
      mus.chordIdx = chordIdx;
      chord = tuneChord(t, mood, chordIdx);
    }
    const padTarget = (mood === 'battle' ? 0.085 : mood === 'war' ? 0.068 : 0.052) * breath;
    mus.droneGain.gain.setTargetAtTime(padTarget, t, 1.2);
    mus.droneFilter.frequency.setTargetAtTime(mood === 'peace' ? 680 : mood === 'war' ? 500 : 580, t, 1.5);

    const prog = PROGS[mood] || PROGS.peace;
    const [chordOff, chordMinor] = prog[chordIdx % prog.length];
    const chordRootHz = 146.83 * Math.pow(2, chordOff / 12); // D3 region

    // ---- the refrain: the heroic theme returns; 1948 alternates the hora ----
    if (mus.themePos >= 0) {
      const horaRefrain = style === 'hora' && (mus.horaTurn % 2 === 1);
      if (horaRefrain) {
        for (const half of [0, 1]) {
          const slot = mus.themePos * 2 + half;
          if (slot < HORA_TUNE.length) {
            const deg = HORA_TUNE[slot];
            if (deg !== null) leadNote(t + half * beatDur * 0.5, noteHz(293.66, 'freygish', deg), beatDur * 0.6, 0.075, style);
          }
        }
        mus.themePos++;
        if (mus.themePos * 2 >= HORA_TUNE.length) mus.themePos = -1;
      } else {
        const deg = THEME[mus.themePos];
        if (deg !== null) {
          leadNote(t, noteHz(293.66, mode, deg), beatDur * 1.5, mood === 'battle' ? 0.11 : 0.09, style);
        }
        mus.themePos++;
        if (mus.themePos >= THEME.length) mus.themePos = -1;
      }
      if (mus.themePos === -1) {
        mus.horaTurn++;
        mus.refrainIn = mood === 'battle' ? 16 + ((Math.random() * 8) | 0)
          : mood === 'war' ? 28 + ((Math.random() * 12) | 0)
            : 44 + ((Math.random() * 28) | 0);
      }
    } else if (--mus.refrainIn <= 0) {
      mus.themePos = 0;
    }

    // ---- the quiet texture: harp arpeggios on the chord tones ----
    const arpChance = (mus.themePos >= 0 ? 0.18 : mood === 'peace' ? 0.5 : 0.34) * breath;
    if (Math.random() < arpChance) {
      const tones = [0, chordMinor ? 3 : 4, 7, 12, chordMinor ? 15 : 16];
      mus.arpStep = (mus.arpStep + 1 + ((Math.random() * 2) | 0)) % tones.length;
      const hz = chordRootHz * 2 * Math.pow(2, tones[mus.arpStep] / 12);
      musTone({ t: t + (Math.random() < 0.35 ? beatDur * 0.5 : 0), freq: hz, type: 'triangle', attack: 0.004, dur: 1.0, gain: 0.05 * breath + 0.015, lpf: 2600, send: 0.55 });
    }

    // ---- the low pulse and the drums ----
    const bar = i % 4;
    if (mood !== 'peace') {
      if (bar === 0 || (mood === 'battle' && bar === 2)) {
        musTone({ t, freq: chordRootHz / 2, type: 'sine', attack: 0.008, dur: 0.4, gain: mood === 'battle' ? 0.13 : 0.1 });
      }
      if (style === 'hora') {
        if (bar === 0) musTone({ t, freq: 105, glideTo: 42, glideDur: 0.16, type: 'sine', attack: 0.004, dur: 0.2, gain: 0.2 });
        if (bar === 1 || bar === 3 || mood === 'battle') {
          musNoise({ t, type: 'bandpass', freq: 1800, q: 0.9, attack: 0.002, dur: 0.11, gain: bar === 3 ? 0.07 : 0.04 });
        }
      } else {
        if (bar === 0) musTone({ t, freq: 100, glideTo: 40, glideDur: 0.2, type: 'sine', attack: 0.004, dur: 0.3, gain: mood === 'battle' ? 0.24 : 0.18 });
        if (bar === 2) musTone({ t, freq: 92, glideTo: 44, glideDur: 0.16, type: 'sine', attack: 0.004, dur: 0.2, gain: mood === 'battle' ? 0.16 : 0.09 });
        if (mood === 'battle' && (bar === 1 || bar === 3)) {
          musNoise({ t, type: 'bandpass', freq: 3000, q: 2.5, attack: 0.002, dur: 0.05, gain: 0.03 });
        }
      }
    }
  }

  function applyMusicLevel(tc) {
    if (!mus.gain || !ac) return;
    const v = musicOn ? level('music') : 0;
    try {
      mus.gain.gain.setTargetAtTime(MUSIC_LVL * v, ac.currentTime, tc || 0.06);
    } catch (e) { mus.gain.gain.value = MUSIC_LVL * v; }
  }

  function setMusicOn(v) {
    musicOn = !!v;
    try { localStorage.setItem('ju_music', musicOn ? '1' : '0'); } catch (e) { /* ignore */ }
    applyMusicLevel(0.4);
    if (musicBtn) applyMusicBtn();
  }

  // named access for debugging / other modules
  const byName = {
    click: () => sfx.uiTick(),
    tick: () => sfx.woodTick(),
    event: () => sfx.eventCard(),
    battleStart: () => sfx.battleStart(),
    battleWin: () => sfx.motif(1),
    battleLoss: () => sfx.motif(-1),
    siegeStart: () => sfx.siegeStart(),
    siegeEnd: () => sfx.siegeEnd(),
    war: () => sfx.hornSwell(),
    warEnd: () => sfx.warCadence(),
    good: () => sfx.bellGood(),
    bad: () => sfx.thudBad(),
    notifyWar: () => sfx.drumSmall(),
    info: () => sfx.infoTick(),
    win: () => sfx.fanfareWin(),
    loss: () => sfx.lamentLoss(),
    save: () => sfx.quillScratch(),
    // The arms, by cue key (SPEC §191) — the roster names these, sound.js
    // owns what they are made of, and the two meet on this table.
    march: () => sfx.march(),
    marchDrum: () => sfx.marchDrum(),
    marchBoots: () => sfx.marchBoots(),
    hooves: () => sfx.hooves(),
    engines: () => sfx.engines(),
    timber: () => sfx.timber(),
    limber: () => sfx.limber(),
    clash: () => sfx.clash(),
    charge: () => sfx.charge(),
    stones: () => sfx.stones(),
    engines_: () => sfx.engines_(),
    volley: () => sfx.volley(),
    rifleFire: () => sfx.rifleFire(),
    cannonade: () => sfx.cannonade(),
    armorFire: () => sfx.armorFire(),
  };

  function play(name) {
    if (!ready()) return;
    const fn = byName[name];
    if (!fn) return;
    try { fn(); } catch (e) { warnOnce('play:' + name, e); }
  }

  function playerTag() {
    try {
      const g = getGame ? getGame() : null;
      return g ? g.playerTag : null;
    } catch (e) { warnOnce('getGame', e); return null; }
  }

  // ------------------------------------------------------------- bus wiring
  function on(ev, cat, fn) {
    bus.on(ev, (payload) => {
      if (!ready()) return;
      if (cat && !allow(cat)) return;
      try { fn(payload); markLoud(); } catch (e) { warnOnce(ev, e); }
    });
  }

  on('event', 'event', () => { sfx.eventCard(); });

  on('battleStart', 'battle', (p) => {
    // remember participants so battleEnd can tell whether WE were in it
    let ours = null;
    try {
      const g = getGame ? getGame() : null;
      if (g && p && p.prov !== undefined) {
        const b = (g.battles || []).find((x) => x.prov === p.prov);
        if (b) {
          const tags = new Set();
          for (const id of [].concat(b.atk || [], b.def || [])) {
            const a = g.armies && g.armies[id];
            if (a && a.tag) tags.add(a.tag);
          }
          battleTags.set(p.prov, tags);
          // Which side is OURS decides which cue we hear (SPEC §191): you
          // hear your own arms go in. A battle we are not in keeps the old
          // clash of iron, whatever is fighting in it.
          const me = playerTag();
          if (me) {
            const inSide = (ids) => (ids || []).some((id) => {
              const a = g.armies && g.armies[id];
              return a && a.tag === me;
            });
            if (inSide(b.atk)) ours = p.atkCue;
            else if (inSide(b.def)) ours = p.defCue;
          }
        }
      }
    } catch (e) { warnOnce('battleTags', e); }
    const cue = ours && byName[ours] ? byName[ours] : null;
    if (cue) cue();
    else sfx.battleStart();
  });

  // A column takes the road (SPEC §191): you hear the arm that sets its pace.
  // Own armies only — the map is full of other people's marching.
  on('armyMarch', 'march', (p) => {
    const me = playerTag();
    if (!me || !p || p.tag !== me) return;
    const cue = p.cue && byName[p.cue] ? byName[p.cue] : null;
    if (cue) cue();
  });

  on('battleEnd', 'battle', (p) => {
    const me = playerTag();
    const tags = p && battleTags.get(p.prov);
    if (p) battleTags.delete(p.prov);
    if (!me) return;
    const winner = p ? p.winnerTag : null;
    if (winner === me) { sfx.motif(1); return; }
    const involved = tags ? tags.has(me) : false;
    if (involved) { sfx.motif(-1); return; }
    // player not involved: stay quiet
  });

  on('siegeStart', 'siege', () => { sfx.siegeStart(); });
  on('siegeEnd', 'siege', () => { sfx.siegeEnd(); });

  on('war', 'war', (p) => {
    if (p && p.ended) sfx.warCadence();
    else sfx.hornSwell();
  });

  on('notify', 'notify', (p) => {
    const type = p && p.type;
    if (type === 'good') sfx.bellGood();
    else if (type === 'bad') sfx.thudBad();
    else if (type === 'war') sfx.drumSmall();
    else sfx.infoTick();
  });

  on('gameover', 'fanfare', (p) => {
    if (p && p.result === 'win') sfx.fanfareWin();
    else sfx.lamentLoss();
  });

  on('saveRequest', 'save', () => { sfx.quillScratch(); });
  on('pause', 'tick', () => { sfx.woodTick(); });
  on('speed', 'tick', () => { sfx.woodTick(); });
  // A new banner rises (SPEC §25) — but an in-place rebrand (from === to,
  // SPEC §68) is a foreign coup unless the banner is our own: the Free
  // Officers deposing Farouk is world news, not the player's fanfare.
  on('tagSwitched', 'fanfare', (p) => {
    if (p && p.from === p.to && p.to !== playerTag()) return;
    sfx.fanfareWin();
  });

  // Bombing raids (SPEC §30): heard when our wings fly or our ground is hit.
  on('airRaid', 'raid', (p) => {
    const me = playerTag();
    if (!me || !p) return;
    if (p.tag === me || p.victimTag === me) sfx.airRaid();
  });

  // very soft tick for any <button> click, unless a louder cue just played
  window.addEventListener('click', (e) => {
    try {
      if (!ac) return; // context not unlocked yet
      const t = e.target;
      if (!t || !t.closest || !t.closest('button')) return;
      const now = (typeof performance !== 'undefined' ? performance.now() : Date.now());
      if (now - lastLoudAt < 280) return;
      if (!getSetting('clicks')) return; // the player turned the ticks off (SPEC §289)
      if (!allow('click')) return;
      if (!ready()) return;
      sfx.uiTick();
    } catch (err) { warnOnce('clickTick', err); }
  }, true);

  // ------------------------------------------------------------- mute button
  const SVG_ON =
    '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">' +
    '<path d="M11 5 6.5 9H3v6h3.5L11 19V5z" fill="currentColor" stroke="none"/>' +
    '<path d="M15 9.5a3.5 3.5 0 0 1 0 5"/><path d="M17.5 7a7 7 0 0 1 0 10"/></svg>';
  const SVG_OFF =
    '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">' +
    '<path d="M11 5 6.5 9H3v6h3.5L11 19V5z" fill="currentColor" stroke="none"/>' +
    '<path d="M15.5 9.5 20 14"/><path d="M20 9.5 15.5 14"/></svg>';

  const SVG_NOTE =
    '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">' +
    '<path d="M9 18V6l10-2v11.5"/><circle cx="6.5" cy="18" r="2.5" fill="currentColor" stroke="none"/>' +
    '<circle cx="16.5" cy="15.5" r="2.5" fill="currentColor" stroke="none"/></svg>';

  let btn = null;
  let musicBtn = null;
  function applyMusicBtn() {
    if (!musicBtn) return;
    musicBtn.innerHTML = SVG_NOTE;
    musicBtn.title = musicOn ? 'Music on — click to silence the lyre' : 'Music off — click for the lyre';
    musicBtn.setAttribute('aria-label', musicBtn.title);
    musicBtn.classList.toggle('ju-sound-muted', !musicOn);
  }
  function applyMute() {
    if (muteGain) {
      try { muteGain.gain.setTargetAtTime(muted ? 0 : 1, ac.currentTime, 0.01); }
      catch (e) { muteGain.gain.value = muted ? 0 : 1; }
    }
    try { localStorage.setItem('ju_muted', muted ? '1' : '0'); } catch (e) { /* ignore */ }
    if (btn) {
      btn.innerHTML = muted ? SVG_OFF : SVG_ON;
      btn.title = muted ? 'Unmute (sound off)' : 'Mute (sound on)';
      btn.setAttribute('aria-label', btn.title);
      btn.classList.toggle('ju-sound-muted', muted);
    }
  }
  function setMuted(v) { muted = !!v; applyMute(); }

  function buildButton() {
    try {
      const style = document.createElement('style');
      style.textContent =
        '#ju-sound-btn,#ju-music-btn{position:fixed;left:12px;z-index:9999;width:34px;height:34px;' +
        'display:flex;align-items:center;justify-content:center;padding:0;cursor:pointer;' +
        'pointer-events:auto;color:#c9a227;border:1px solid #c9a227;border-radius:6px;' +
        'background:linear-gradient(180deg,#2a2118,#1d1710);' +
        'box-shadow:0 2px 6px rgba(0,0,0,.55),inset 0 1px 0 rgba(201,162,39,.18);}' +
        '#ju-sound-btn{bottom:12px;}#ju-music-btn{bottom:52px;}' +
        '#ju-sound-btn:hover,#ju-music-btn:hover{color:#e8dcc0;border-color:#e0c25a;' +
        'box-shadow:0 2px 8px rgba(0,0,0,.6),0 0 8px rgba(201,162,39,.35),inset 0 1px 0 rgba(201,162,39,.25);}' +
        '#ju-sound-btn.ju-sound-muted,#ju-music-btn.ju-sound-muted{color:#7a6a45;border-color:#6e5c33;}' +
        '#ju-sound-btn svg,#ju-music-btn svg{display:block;}';
      document.head.appendChild(style);

      btn = document.createElement('button');
      btn.id = 'ju-sound-btn';
      btn.type = 'button';
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        setMuted(!muted);
        if (!muted) play('tick');
      });
      const root = document.getElementById('ui-root') || document.body;
      root.appendChild(btn);
      applyMute();

      musicBtn = document.createElement('button');
      musicBtn.id = 'ju-music-btn';
      musicBtn.type = 'button';
      musicBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        try { ensureCtx(); } catch (err) { warnOnce('musicBtn', err); }
        setMusicOn(!musicOn);
      });
      root.appendChild(musicBtn);
      applyMusicBtn();
    } catch (e) { warnOnce('button', e); }
  }
  if (document.body) buildButton();
  else document.addEventListener('DOMContentLoaded', buildButton, { once: true });

  // ------------------------------------------------------------- debug handle
  window._sound = {
    play,
    mute() { setMuted(true); },
    unmute() { setMuted(false); },
    // the live gains, for tests (SPEC §289)
    levels() {
      if (!ac) return null;
      return { master: master.gain.value, sfx: sfxBus.gain.value, music: mus.gain ? mus.gain.gain.value : null };
    },
    music: {
      on() { setMusicOn(true); },
      off() { setMusicOn(false); },
      toggle() { setMusicOn(!musicOn); },
      state() {
        const cur = mus.song;
        return {
          on: musicOn, started: mus.started, mood: mus.mood, era: mus.era, style: mus.style, notes: mus.notes,
          age: songAge,
          song: cur ? { id: cur.def.id, title: cur.def.title, blurb: cur.def.blurb, war: isWarSong(cur.def), base: cur.def.base || cur.def.id,
            from: cur.from, meter: cur.def.meter, at: ac.currentTime - cur.start, length: cur.end - cur.start } : null,
          score: mus.scoreBus ? mus.scoreBus.gain.value : null,
          scoreOn: mus.scoreOn,
          now: ac ? ac.currentTime : 0,
          songIn: cur || !ac ? 0 : Math.max(0, mus.nextSongAt - ac.currentTime),
        };
      },
      // The songs (SPEC §289): the catalogue, and the next one now.
      songs() { return songCatalogue(); },
      // The score's loudness now (RMS of the music bus, dBFS), for the tests.
      meter() {
        if (!mus.meter) return null;
        const buf = new Float32Array(mus.meter.fftSize);
        mus.meter.getFloatTimeDomainData(buf);
        let sum = 0;
        for (let i = 0; i < buf.length; i++) sum += buf[i] * buf[i];
        const rms = Math.sqrt(sum / buf.length);
        return rms > 0 ? 20 * Math.log10(rms) : -120;
      },
      next() { nextSong(); },
      // Tests: let the song reach its end now, as if it had played out.
      endNow() { if (mus.song && ac) mus.song.end = ac.currentTime; },
    },
  };

  return window._sound;
}
