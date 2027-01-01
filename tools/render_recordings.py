#!/usr/bin/env python3
"""Render the score's recorded pieces to audio/*.mp3.

    python3 tools/render_recordings.py [outDir] [id ...]

The songs of js/data/songs.js are played live by oscillators. The pieces here
are not: each is a public-domain motet or a traditional melody, written out below
from the source named beside it, played by sampled instruments, and shipped as an MP3 that
js/ui/sound.js streams through the music bus (RECORDINGS in songs.js).

Needs: fluidsynth, ffmpeg, numpy, scipy, mido, and the MuseScore General
soundfont (MIT; Debian package musescore-general-soundfont), or any General
MIDI soundfont named in JU_SOUNDFONT. The same input renders the same audio.

Notation: `pitch:length` in quarter notes, `r:length` a rest, a trailing `~`
ties the note to the next one, `|` a bar line. Every bar is checked against
the meter, and every line of a piece must be the same length.
"""
import os
import re
import subprocess
import sys
import tempfile
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

import mido
import numpy as np
from scipy.signal import butter, fftconvolve, sosfilt

ROOT = Path(__file__).resolve().parent.parent
SOUNDFONT = os.environ.get('JU_SOUNDFONT', '/usr/share/sounds/sf3/MuseScore_General_Full.sf3')
SR = 44100
LOUDNESS = -17.0   # LUFS: the level of the first two recordings
TPB = 480

# ------------------------------------------------------------- the scores --
# Tribulationes civitatum, Palestrina: Motettorum quinque vocibus liber
# quintus (Rome, 1584). From Palestrina's Werke IV, ed. F. Espagne (Leipzig,
# 1874), pp. 154-155: the first section, to the cadence on "defecimus".
TRIBULATIONES = {
    'cantus': '''r:8 | r:8 | r:8 | r:8 | r:8 | r:4 A4:4~ | A4:4 C5:4 | D5:4 E5:4 |
      F5:4 F5:2 F5:2~ | F5:2 E5:2 D5:4 | C5:4 C5:4 | C5:6 C5:2 | A4:8~ | A4:8 | r:8 | r:4 A4:4~ |
      A4:4 C5:4 | D5:4 E5:4 | F5:4 F5:2 F5:2~ | F5:2 E5:2 D5:4 | C5:2 A4:2 C5:2 C5:2 | D5:8 | r:8 | r:8 |
      C5:4 F5:4~ | F5:2 D5:2 D5:2 D5:2~ | D5:2 C5:2 D5:2 D5:2 | E5:4 A4:4 | C5:2 D5:2 D5:2 F5:1 E5:1 |
      D5:1 C5:1 D5:2 Bb4:2 C5:2~ | C5:2 B4:1 A4:1 B4:2 B4:2 | C5:8''',
    'altus': '''r:8 | r:8 | r:8 | r:8 | r:8 | r:8 | A4:8 | F4:4 G4:4 |
      A4:4 Bb4:4 | Bb4:2 Bb4:4 A4:2 | G4:4 F4:4 | A4:4 G4:4~ | G4:2 F4:2 E4:2 A3:2 | A3:2 D4:3 E4:1 F4:1 G4:1 | A4:4 G4:4 | E4:4 F4:4 |
      F4:3 G4:1 A4:2 G4:2 | F4:4 E4:2 C5:2~ | C5:2 A4:3 G4:.5 A4:.5 Bb4:2~ | Bb4:1 A4:1 A4:4 G4:2 | A4:8 | r:2 F4:4 Bb4:2~ | Bb4:2 G4:2 G4:2 G4:2~ | G4:2 F4:2 G4:2 G4:2 |
      A4:8~ | A4:4 Bb4:4~ | Bb4:2 G4:2 A4:2 B4:2 | C5:4 r:2 C5:2 | A4:2 A4:2 F4:4 |
      G4:6 G4:2 | A4:4 G4:4 | G4:8''',
    'tenor': '''A3:8 | C4:4 D4:4 | E4:4 F4:4~ | F4:2 F4:2 F4:3 E4:1 | D4:2 C4:2 D4:2 E4:2 | F4:2 C4:2 D4:3 D4:1 | C4:4 r:4 | r:6 C4:2~ |
      C4:2 F4:4 D4:2 | F4:2 G4:3 F4:1 F4:2~ | F4:1 E4:.5 D4:.5 E4:2 A4:3 G4:.5 F4:.5 | E4:2 F4:3 E4:1 E4:2~ | E4:1 D4:1 D4:4 C#4:2 | D4:2 A3:4 D4:2~ | D4:2 C4:4 Bb3:2 | C4:2 A3:2 C4:3 Bb3:1 |
      A3:3 G3:1 F3:2 G3:2 | A3:2 G3:1 F3:1 G3:4 | A3:2 F4:3 E4:1 D4:2~ | D4:1 C4:1 C4:2 Bb3:2 Bb3:2 | A3:8 | r:8 | r:8 | r:6 C4:2~ |
      C4:2 F4:4 D4:2 | D4:4 G4:4~ | G4:2 E4:2 F4:2 G4:2 | E4:4 C4:4 | F4:6 D4:2 |
      D4:2 D4:4 E4:2 | D4:6 D4:2 | E4:8''',
    'quintus': '''r:8 | r:8 | r:8 | D4:8 | F4:4 G4:4 | A4:4 F4:4 | F4:2 F4:4 E4:2 | D4:4 C4:3 Bb3:1 |
      A3:2 C4:2 D4:2 F4:2 | Bb3:4 r:4 | r:4 A3:4~ | A3:4 C4:4 | D4:4 E4:4 | F4:4 F4:2 F4:2~ | F4:2 E4:2 D4:4 | C4:4 A3:3 Bb3:1 |
      C4:2 D4:3 C4:1 C4:2~ | C4:2 B3:2 C4:4 | r:2 C4:2 D4:4 | E4:4 F4:2 E4:1 D4:1 | E4:2 C4:4 F4:2~ | F4:2 D4:2 D4:2 G4:2~ | G4:1 F4:1 E4:1 D4:1 E4:4~ | E4:2 C4:2 D4:2 E4:2 |
      F4:3 E4:1 D4:4 | r:8 | r:6 G3:2 | C4:6 A3:2 | A3:4 D4:3 C4:1 |
      Bb3:3 A3:1 G3:2 G4:2 | F4:3 E4:1 D4:2 D4:2 | C4:8''',
    'bassus': '''r:4 A3:4~ | A3:4 F3:4 | G3:4 A3:4 | Bb3:4 Bb3:2 Bb3:2~ | Bb3:2 A3:2 G3:4 | F3:4 D3:4 | F3:3 G3:1 A3:2 A3:2 | D3:4 r:4 |
      F3:4 Bb3:4~ | Bb3:2 G3:2 Bb3:4 | C4:3 C4:1 F3:4 | r:8 | r:8 | D3:8 | F3:4 G3:4 | A3:4 F3:4 |
      F3:2 F3:4 E3:2 | D3:4 C3:4 | F3:4 D3:2 D3:2 | A3:4 r:4 | r:4 F3:4 | Bb3:6 G3:2 | G3:4 C4:4~ | C4:2 A3:2 Bb3:2 C4:2 |
      F3:4 r:4 | r:8 | r:8 | C3:4 F3:4~ | F3:2 D3:2 D3:4 |
      G3:6 E3:2 | F3:4 G3:4 | C3:8''',
}

# Ma'oz Tzur: the traditional tune as printed in The Jewish Encyclopedia VIII
# (New York, 1904), p. 316, set there to the verse "Yewanim nikbezu 'alai".
MAOZ = '''F4:1 C4:1 F4:1 Bb4:1 | A4:1 G4:1 F4:2 | C5:1 D5:1 G4:1 Bb4:1 | A4:1 G4:1 F4:2 |
  F4:1 C4:1 F4:1 Bb4:1 | A4:1 G4:1 F4:2 | C5:1 F5:1 E5:1 D5:1 | C5:1 B4:1 C5:2 |
  C5:1 C5:1 D5:1 E5:1 | F5:2 C5:2 | F5:1 E5:1 D5:1 C5:1 | C5:.5 Bb4:.5 A4:.5 Bb4:.5 G4:2 |
  A4:1.5 Bb4:.5 C5:1.5 D5:.5 | G4:1 A4:1 Bb4:2 | A4:1 F4:1 D5:1 C5:.5 Bb4:.5 | A4:1 G4:1 F4:2'''
MAOZ_C = '''F:3 Bb:1 | F:1 C:1 F:2 | F:1 Bb:1 C:2 | F:1 C:1 F:2 | F:3 Bb:1 | F:1 C:1 F:2 | F:2 C:1 G:1 | C:1 G:1 C:2 |
  F:2 Bb:1 C:1 | F:4 | F:1 C:1 Bb:1 F:1 | F:2 C:2 | F:4 | C:2 Gm:2 | F:2 Bb:1 C:1 | F:1 C:1 F:2'''

# Shirat ha-Yam: a Moroccan Jewish tune for the Song at the Sea, handed down by
# ear. Written out by ear from Mor Karbasi's singing of it: the verse with its
# two endings, the middle strain and the refrain, at the pitch she sings. Her
# instrumental parts, and a passage she sings only once, are not here.
SHIRAT = {
    'open': '''D4:2 E4:1 G4:1~ | G4:1 B4:1 A4:1 G4:1 | F4:.5 G4:.5 F4:.5 E4:.5 D4:2 | F4:1 E4:1 D4:1 B3:1 |
      C4:1 D4:1 E4:.5 F4:.5 D4:1~ | D4:3 r:1''',
    'close': '''D4:2 E4:1 G4:1~ | G4:1 A4:.5 B4:.5 A4:1 G4:1 | F4:.5 G4:.5 F4:.5 E4:.5 D4:2 | F4:1 E4:1 D4:1 B3:1 |
      C4:1 D4:1 E4:.5 F4:.5 D4:.5 E4:.5 | D4:1.5 C4:.5 B3:2''',
    'middle': '''B3:3.5 C4:.5 | A3:2 B3:.5 C4:.5 B3:.5 C4:.5 | B3:1 C4:.5 A3:.5 G3:2 | A3:1.5 B3:.5 G3:1 B3:1~ | B3:3 r:1 |
      B3:2 C4:1 D4:1 | B3:3 r:1 | B3:2 B3:1.5 C4:.5 | A3:2 B3:.5 C4:.5 D4:.5 E4:.5 | D4:.5 C4:.5 B3:.5 A3:.5 G3:2''',
    'refrain': 'G4:1 A4:1 B4:1 G4:1 | A4:1 G4:1 E4:1 D4:1 | G4:1 F4:.5 E4:.5 D4:2',
}
SHIRAT_C = {
    'open': 'G:4 | G:4 | Dm:4 | Dm:3 G:1 | C:2 Dm:2 | Dm:4',
    'close': 'G:4 | G:4 | Dm:4 | Dm:3 G:1 | C:4 | G:4',
    'middle': 'G:4 | Am:2 G:2 | G:4 | Am:2 G:2 | G:4 | G:4 | Em:4 | G:4 | Am:2 C:2 | G:4',
    'refrain': 'G:4 | Am:2 G:2 | G:1 F:1 Dm:2',
}

# --------------------------------------------------------------- notation --
STEP = {'C': 0, 'D': 2, 'E': 4, 'F': 5, 'G': 7, 'A': 9, 'B': 11}


def midi(name):
    m = re.fullmatch(r'([A-G])([#b]?)(-?\d)', name)
    return 12 * (int(m[3]) + 1) + STEP[m[1]] + {'#': 1, 'b': -1, '': 0}[m[2]]


def read(text, meter):
    """-> [(beat, length, token)], ties joined, bars checked; and the length."""
    out, beat, tied = [], 0.0, False
    for n, bar in enumerate(text.split('|'), 1):
        start = beat
        for tok in bar.split():
            head, length = tok.split(':')
            tie = length.endswith('~')
            length = float(length.rstrip('~'))
            if tied:
                assert out[-1][2] == head, f'bar {n}: a tie from {out[-1][2]} to {head}'
                out[-1] = (out[-1][0], out[-1][1] + length, head)
            elif head != 'r':
                out.append((beat, length, head))
            tied = tie
            beat += length
        assert abs(beat - start - meter) < 1e-6, f'bar {n} holds {beat - start}, not {meter}: {bar}'
    return out, beat


def triad(name):
    minor = name.endswith('m')
    root = midi(name.rstrip('m') + '3') % 12
    return root, [root, root + (3 if minor else 4), root + 7]


# -------------------------------------------------------------- the player --
class Part:
    """One instrument: its notes in beats, and its seat in the room."""

    def __init__(self, program, pan=0.0, gain=0.0, wet=0.25, bank=0, breathe=False, lowcut=60):
        self.program, self.pan, self.gain, self.wet = program, pan, gain, wet
        self.bank, self.breathe, self.lowcut, self.notes = bank, breathe, lowcut, []

    def add(self, beat, length, key, vel=80):
        self.notes.append((beat, length, key, vel))

    def line(self, text, meter, at=0.0, vel=80, shift=0):
        notes, length = read(text, meter)
        for beat, ln, name in notes:
            strong = 5 if beat % meter == 0 else 0
            self.add(at + beat, ln, midi(name) + shift, vel + strong)
        return length


def render_part(part, seconds_at, total, rng, drums):
    mid = mido.MidiFile(ticks_per_beat=TPB)
    track = mido.MidiTrack()
    mid.tracks.append(track)
    ch = 9 if drums else 0
    tick = lambda s: int(round(s * TPB * 2))   # 120 bpm: 1 s = 960 ticks
    ev = [(0, 0, mido.Message('program_change', channel=ch, program=part.program)),
          (0, 1, mido.Message('control_change', channel=ch, control=91, value=0)),
          (0, 1, mido.Message('control_change', channel=ch, control=93, value=0)),
          (0, 1, mido.Message('control_change', channel=ch, control=7, value=110))]
    for beat, ln, key, vel in part.notes:
        t0 = seconds_at(beat) + rng.normal(0, 0.006) + 0.02
        t1 = seconds_at(beat + ln)
        t1 = max(t0 + 0.05, t1 - 0.03 if part.breathe else t1)
        v = int(np.clip(vel + rng.normal(0, 3), 20, 118))
        t0 = max(0, t0)
        if part.breathe:
            # a player leans into a long note and lets it go
            span = t1 - t0
            for i, f in enumerate(np.linspace(0, 1, max(2, int(span / 0.05)))):
                swell = 0.80 + 0.20 * np.sin(np.pi * min(1, f * 1.15) ** 0.8) if span > 0.7 else 0.94
                ev.append((tick(t0 + f * span * 0.98), 1, mido.Message('control_change', channel=ch, control=11, value=int(127 * swell))))
        ev.append((tick(t0), 2, mido.Message('note_on', channel=ch, note=key, velocity=v)))
        ev.append((tick(t1), 0, mido.Message('note_off', channel=ch, note=key)))
    ev.sort(key=lambda e: (e[0], e[1]))
    last = 0
    for t, _, msg in ev:
        track.append(msg.copy(time=t - last))
        last = t
    with tempfile.TemporaryDirectory() as tmp:
        mf, raw = Path(tmp, 'p.mid'), Path(tmp, 'p.raw')
        mid.save(mf)
        subprocess.run(['fluidsynth', '-ni', '-q', '-g', '0.5', '-r', str(SR), '-R', '0', '-C', '0', '-T', 'raw', '-O', 'float',
                        '-F', str(raw), SOUNDFONT, str(mf)], check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
        x = np.fromfile(raw, '<f4').reshape(-1, 2)
    out = np.zeros((int(total * SR), 2))
    n = min(len(x), len(out))
    out[:n] = x[:n]
    return out


def hall(rng, decay, size=0.022):
    """A stone room: two unlike channels of noise, the treble dying first."""
    n = int(SR * decay * 1.3)
    t = np.arange(n) / SR
    ir = np.zeros((n, 2))
    for lo, hi, length in [(120, 700, 1.0), (700, 2500, 0.85), (2500, 6000, 0.55), (6000, 12000, 0.3)]:
        sos = butter(2, [lo, hi], 'band', fs=SR, output='sos')
        ir += sosfilt(sos, rng.normal(size=(n, 2)), axis=0) * np.exp(-6.9 * t / (decay * length))[:, None]
    ir *= np.clip(t / 0.02, 0, 1)[:, None]
    ir = np.vstack([np.zeros((int(size * SR), 2)), ir])
    for k in range(8):                       # the first walls
        ir[int(SR * rng.uniform(0.008, 0.06)), k % 2] += rng.uniform(0.5, 1.0) * 6
    return ir / np.sqrt((ir ** 2).sum(0))


def perform(piece, out_dir):
    rng = np.random.default_rng(piece['seed'])
    tempo = piece['tempo']                   # [(beat, bpm)], linear between
    grid = np.arange(0, piece['beats'] + 8, 0.25)
    bpm = np.interp(grid, [b for b, _ in tempo], [v for _, v in tempo])
    secs = np.concatenate([[0], np.cumsum(0.25 * 60 / bpm[:-1])])
    seconds_at = lambda b: float(np.interp(b, grid, secs))
    total = seconds_at(piece['beats']) + piece['tail']
    dry, wet = np.zeros((int(total * SR), 2)), np.zeros((int(total * SR), 2))
    # each player has a seed of their own, so the parts can render side by side
    def play(job):
        n, part = job
        return render_part(part, seconds_at, total, np.random.default_rng([piece['seed'], n]), drums=part.bank == 128)
    with ThreadPoolExecutor(os.cpu_count() or 2) as pool:
        stems = list(pool.map(play, enumerate(piece['parts'].values())))
    for (name, part), x in zip(piece['parts'].items(), stems):
        x = sosfilt(butter(2, part.lowcut, 'high', fs=SR, output='sos'), x, axis=0)
        # seat it: narrow the sample's own stereo, then pan at equal power
        mono, side = x.mean(1), (x[:, 0] - x[:, 1]) / 2
        a = (part.pan + 1) * np.pi / 4
        g = 10 ** (part.gain / 20)
        seat = np.stack([mono * np.cos(a) + side * 0.2, mono * np.sin(a) - side * 0.2], 1) * g * 1.41
        dry += seat
        if os.environ.get('JU_STEMS'):
            live = np.abs(seat).max(1) > 1e-4
            print(f'  {name:16} {10 * np.log10((seat[live] ** 2).mean() + 1e-12):6.1f} dB')
        wet += seat * part.wet
    ir = hall(rng, piece['room'])
    mix = dry + np.stack([fftconvolve(wet[:, c], ir[:, c])[:len(dry)] for c in (0, 1)], 1)
    fade = int(1.5 * SR)
    mix[-fade:] *= (np.cos(np.linspace(0, np.pi, fade)) / 2 + 0.5)[:, None]
    mix /= np.abs(mix).max() * 1.12

    dest = Path(out_dir, piece['id'] + '.mp3')
    def ff(filters, *tail):
        return subprocess.run(['ffmpeg', '-hide_banner', '-nostats', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', '2', '-i', '-',
                               '-af', filters, *tail], input=mix.astype('<f4').tobytes(), capture_output=True, check=True).stderr.decode()
    lufs = float(re.findall(r'I:\s+(-?[\d.]+) LUFS', ff('ebur128', '-f', 'null', '-'))[-1])
    gain = LOUDNESS - lufs
    ff(f'volume={gain:.2f}dB,alimiter=limit=0.7:level=false:attack=4:release=80', '-codec:a', 'libmp3lame', '-b:a', '160k',
       '-metadata', 'title=' + piece['title'], '-metadata', 'artist=Judaea Universalis', '-metadata', 'comment=' + piece['source'], str(dest))
    print(f"{piece['id']:16} {total:6.2f}s  {dest.stat().st_size / 1e6:.2f} MB  gain {gain:+.1f} dB")


# --------------------------------------------------------- the arrangements --
def tribulationes():
    # No voices: a consort of viols has the five parts over a plucked bass.
    # From "quas passae sunt" (bar 21) the winds double them, a part each.
    parts = {}
    seats = {'cantus': (40, -0.35, 2, 73, 0), 'altus': (41, 0.3, 2, 69, -1), 'tenor': (41, -0.15, 2, 71, -3),
             'quintus': (42, 0.45, -3, 70, -4), 'bassus': (42, 0.05, 0, 57, -9)}
    for v, (viol, pan, gain, wind, wgain) in seats.items():
        bow = parts[v] = Part(viol, pan, gain, 0.34, breathe=True, lowcut=60)
        beats = bow.line(TRIBULATIONES[v], 8, vel=80)
        blown = parts[v + '-wind'] = Part(wind, -pan * 0.8, wgain, 0.38, breathe=True, lowcut=90)
        for beat, ln, name in read(TRIBULATIONES[v], 8)[0]:
            if beat >= 160:
                blown.add(beat, ln, midi(name), 74)
    oud = parts['oud'] = Part(24, 0.15, -2, 0.3)
    for beat, ln, name in read(TRIBULATIONES['bassus'], 8)[0]:
        oud.add(beat, ln, midi(name) - 12, 74)
        oud.add(beat, ln, midi(name), 62)
    return dict(id='tribulationes', title='Tribulationes civitatum', seed=1584, parts=parts, beats=beats, room=2.6, tail=3.5,
                tempo=[(0, 148), (160, 156), (232, 152), (248, 118), (256, 104), (999, 104)],
                source='Palestrina, 1584; from the 1874 edition of his works, vol. IV')


def harmony(text, meter, at, bass=None, strum=None, pad=None, vel=70, tonic=5, pattern=None):
    """Lay a chord line under a tune: a bass, a plucked pattern, a held pad."""
    for beat, ln, name in read(text, meter)[0]:
        root, tones = triad(name)
        if bass:
            low = 36 + root if root >= 4 else 48 + root
            bass.add(at + beat, ln, low, vel)
            if ln >= 3:
                bass.add(at + beat + 2, ln - 2, low + 7 if low + 7 < 55 else low - 5, vel - 10)
        if strum:
            ladder = sorted(48 + t + 12 * o for t in tones for o in (0, 1, 2) if 50 <= 48 + t + 12 * o <= 74)
            step = pattern or 0.5
            for i in range(int(round(ln / step))):
                k = [0, 2, 4, 3, 5, 3, 4, 2][int(round((beat + i * step) / step)) % 8]
                strum.add(at + beat + i * step, max(step * 1.8, 0.8), ladder[min(k, len(ladder) - 1)], vel - 14 + (6 if i == 0 else 0))
        if pad:
            for t in tones:
                pad.add(at + beat, ln, 55 + (t - 7) % 12, vel - 12)


def maoz_tzur():
    # Kinnor and flute light the first verse; the whole band sings the second.
    kinnor, flute = Part(46, -0.35, 1, 0.3), Part(73, 0.25, -1, 0.35, breathe=True, lowcut=200)
    reed, choir = Part(68, 0.35, -2, 0.35, breathe=True, lowcut=180), Part(52, -0.1, -3, 0.5, breathe=True, lowcut=120)
    oud, bass = Part(24, -0.5, -1, 0.22), Part(32, 0.05, -3, 0.12, lowcut=35)
    pad, horn = Part(48, 0.0, -9, 0.45, breathe=True, lowcut=140), Part(60, 0.45, -8, 0.45, breathe=True)
    hand, bells = Part(0, 0.15, -1, 0.25, bank=128, lowcut=50), Part(14, 0.5, -6, 0.5, lowcut=300)
    at = 8
    for i, k in enumerate([53, 60, 65, 69, 72, 69, 65, 60] * 2):
        kinnor.add(i * 0.5, 1.5, k, 62 + i)
    half = MAOZ.split('|')
    first, last = '|'.join(half[:8]), '|'.join(half[8:])
    kinnor.line(first, 4, at, 84)
    flute.line(last, 4, at + 32, 82)
    kinnor.line(last, 4, at + 32, 62)
    harmony(MAOZ_C, 4, at, bass=bass, strum=oud, vel=72)
    harmony('|'.join(MAOZ_C.split('|')[8:]), 4, at + 32, pad=pad, vel=68)
    two = at + 64
    flute.line(MAOZ, 4, two, 88, shift=12)
    reed.line(MAOZ, 4, two, 86)
    choir.line(MAOZ, 4, two, 84, shift=-12)
    choir.line(last, 4, two + 32, 84)
    horn.line(last, 4, two + 32, 78, shift=-12)
    harmony(MAOZ_C, 4, two, bass=bass, strum=oud, pad=pad, vel=82)
    for bar in range(24):
        b = at + 32 + bar * 4
        full = bar >= 8
        v = 78 if full else 56
        for off, key, dv in [(0, 64, 10), (1, 62, -8), (1.5, 62, -14), (2, 64, 2), (3, 63, -2), (3.5, 62, -12)]:
            hand.add(b + off, 0.4, key, v + dv)
        if full:
            for off in (1, 3):
                hand.add(b + off, 0.3, 54, 58)
    for beat, ln, name in read(last, 4)[0]:
        if ln >= 1:
            bells.add(two + 32 + beat, 2, midi(name) + 12, 60)
    end = two + 64
    for part, keys in [(kinnor, [53, 60, 65, 69, 72, 77]), (oud, [53, 57, 60, 65])]:
        for i, k in enumerate(keys):
            part.add(end + i * 0.12, 4, k, 76)
    for part, keys in [(pad, [60, 65, 69]), (choir, [53, 60, 65]), (bass, [41])]:
        for k in keys:
            part.add(end, 4, k, 74)
    hand.add(end, 1, 64, 88)
    parts = dict(kinnor=kinnor, flute=flute, reed=reed, choir=choir, oud=oud, bass=bass, pad=pad, horn=horn, hand=hand, bells=bells)
    return dict(id='maoz-tzur', title='Ma’oz Tzur', seed=164, parts=parts, beats=end + 4, room=1.9, tail=3.0,
                tempo=[(0, 96), (8, 104), (70, 104), (76, 110), (128, 112), (136, 84), (999, 84)],
                source='Traditional; from The Jewish Encyclopedia VIII, 1904')


def shirat_hayam():
    # An oud tells it alone, then the crossing: violin and ney over the drums,
    # the middle strain low and then high, and the refrain twice each time.
    oud, qanun = Part(24, -0.3, 2, 0.25), Part(15, 0.45, 2, 0.3, lowcut=150)
    violin, ney = Part(40, -0.15, 1, 0.36, breathe=True, lowcut=170), Part(73, 0.3, -2, 0.4, breathe=True, lowcut=200)
    cello, reed = Part(42, 0.2, -2, 0.34, breathe=True), Part(68, 0.4, -4, 0.35, breathe=True, lowcut=170)
    pad, bass = Part(48, 0.0, -10, 0.45, breathe=True, lowcut=140), Part(32, 0.05, -2, 0.12, lowcut=35)
    hand = Part(0, 0.1, 2, 0.25, bank=128, lowcut=50)
    size = {k: read(t, 4)[1] for k, t in SHIRAT.items()}

    def drums(at, beats, vel, bells=False):
        for bar in range(int(beats // 4)):       # maqsum: dum tek . tek dum . tek .
            b = at + bar * 4
            for off, key, dv in [(0, 64, 10), (0.5, 62, -6), (1.5, 62, -4), (2, 64, 4), (3, 63, -4), (3.5, 62, -20)]:
                hand.add(b + off, 0.4, key, vel + dv)
            if bells:
                for off in (1, 3):
                    hand.add(b + off, 0.3, 54, vel - 22)

    def strain(key, at, players, vel, band=True, strings=False):
        for part, shift, dv in players:
            part.line(SHIRAT[key], 4, at, vel + dv, shift=shift)
        if band:
            harmony(SHIRAT_C[key], 4, at, bass=bass, strum=qanun, pad=pad if strings else None, vel=vel - 10)
        return at + size[key]

    # the oud alone, over an open fifth
    for b in range(0, 52, 8):
        cello.add(b, 8, 38, 56)
        cello.add(b, 8, 45, 50)
    at = strain('open', 4, [(oud, 0, 0), (oud, -12, -14)], 86, band=False)
    at = strain('close', at, [(oud, 0, 0), (oud, -12, -14)], 88, band=False)
    # the middle strain, low, then the refrain
    start = at
    at = strain('middle', at, [(cello, 0, 0), (oud, 0, -4)], 84)
    for n in range(2):
        at = strain('refrain', at, [(violin, 0, 0), (oud, 0, -6)] + ([(ney, 12, -8)] if n else []), 84, strings=True)
    drums(start + 16, at - start - 16, 70)
    # the verse again, everyone; the middle strain an octave up; the refrain
    start = at
    at = strain('open', at, [(violin, 0, 0), (ney, 12, -6), (oud, 0, -4)], 88, strings=True)
    at = strain('close', at, [(violin, 0, 0), (ney, 12, -6), (oud, 0, -4), (reed, 0, -6)], 90, strings=True)
    at = strain('middle', at, [(violin, 12, 0), (reed, 12, -6), (cello, 0, -4), (oud, 0, -4)], 90, strings=True)
    for n in range(2):
        at = strain('refrain', at, [(violin, 0, 0), (ney, 12, -2), (reed, 0, -4), (cello, -12, -4), (oud, 0, 0)], 94, strings=True)
    drums(start, at - start, 80, bells=True)
    for part, keys in [(oud, [38, 50, 57, 62]), (qanun, [62, 69, 74, 81])]:
        for i, k in enumerate(keys):
            part.add(at + i * 0.15, 4, k, 82)
    for part, keys in [(pad, [57, 62, 69]), (violin, [62]), (cello, [38]), (bass, [38])]:
        for k in keys:
            part.add(at, 4, k, 78)
    hand.add(at, 1, 64, 92)
    parts = dict(oud=oud, qanun=qanun, violin=violin, ney=ney, cello=cello, reed=reed, pad=pad, bass=bass, hand=hand)
    return dict(id='shirat-hayam', title='Shirat ha-Yam', seed=1501, parts=parts, beats=at + 4, room=1.9, tail=3.0,
                tempo=[(0, 118), (46, 118), (52, 132), (116, 137), (at - 6, 137), (at, 104), (999, 104)],
                source='Traditional Moroccan Jewish melody')


PIECES = {'tribulationes': tribulationes, 'maoz-tzur': maoz_tzur, 'shirat-hayam': shirat_hayam}

if __name__ == '__main__':
    out = Path(sys.argv[1] if len(sys.argv) > 1 else ROOT / 'audio')
    out.mkdir(parents=True, exist_ok=True)
    lengths = {v: read(t, 8)[1] for v, t in TRIBULATIONES.items()}
    assert len(set(lengths.values())) == 1, lengths
    assert read(MAOZ, 4)[1] == read(MAOZ_C, 4)[1] == 64
    assert all(read(t, 4)[1] == read(SHIRAT_C[k], 4)[1] for k, t in SHIRAT.items())
    for pid in sys.argv[2:] or PIECES:
        perform(PIECES[pid](), out)
