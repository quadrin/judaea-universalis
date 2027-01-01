#!/usr/bin/env python3
"""Render the score's recorded pieces to audio/*.mp3.

    python3 tools/render_recordings.py [outDir] [id ...]

The songs of js/data/songs.js are played live by oscillators. The pieces here
are not: each is a public-domain melody or motet, written out below from a
printed source, played by sampled instruments, and shipped as an MP3 that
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

# Shirat ha-Yam, the Song at the Sea: the Portuguese-Sephardi chant, first
# transcribed by E. Aguilar for D. A. de Sola (London, 1857), as printed in
# The Jewish Encyclopedia II (New York, 1902), p. 189, version C, verses 1-4.
# Each verse is a line here; its pickup is the last beat of the line before.
SHIRAT = {
    'v1': 'B4:1.5 A4:.5 B4:.5 C5:.5 | B4:2 A4:.75 B4:.25 | C5:1.5 D5:.5 B4:.5 C5:.5 | A4:1.5 A4:.5 A4:.5 A4:.5 | '
          'A4:.5 B4:.5 C5:.5 D5:.5 E5:.75 D5:.25 | D5:.75 C5:.25 B4:1 G4:1 | G4:.75 A4:.25 B4:1 A4:1 | G4:2 G4:.75 A4:.25',
    'v1b': 'B4:1.5 A4:.5 B4:.5 C5:.5 | B4:2 A4:.5 B4:.5 | C5:2 B4:1 | A4:2 r:1 | '
           'A4:.5 B4:.5 C5:.5 D5:.5 E5:.75 D5:.25 | D5:.75 C5:.25 B4:1 G4:1 | G4:.75 A4:.25 B4:1 A4:1 | G4:2 D5:1',
    'v2': 'C5:1.5 D5:.5 B4:.5 C5:.5 | A4:2 D5:.25 D5:.25 C5:.5 | B4:1 G4:1 A4:1 | B4:2 A4:.5 A4:.5 | '
          'A4:.5 B4:.5 C5:.5 D5:.5 E5:.75 D5:.25 | D5:.75 C5:.25 B4:.5 G4:.25 G4:.25 G4:.5 G4:.5 | '
          'G4:.5 A4:.25 A4:.25 B4:1 A4:1 | G4:1 G4:1 D5:.5 D5:.5',
    'v3': 'C5:1.5 D5:.5 B4:.5 C5:.5 | A4:2 D5:.5 D5:.5 | B4:1 G4:1 A4:1 | B4:2 G4:.75 A4:.25',
    'v4': 'B4:.5 B4:.5 B4:.75 A4:.25 B4:.75 C5:.25 | B4:2 A4:.75 B4:.25 | C5:2 B4:1 | A4:2 A4:.5 A4:.5 | '
          'A4:.5 B4:.5 C5:.5 D5:.5 E5:.5 D5:.5 | D5:.75 C5:.25 B4:1 G4:.75 G4:.25 | G4:.75 A4:.25 B4:.5 B4:.5 A4:1 | G4:3',
}
SHIRAT_C = {
    'v1': 'G:3 | G:3 | C:3 | D:3 | Am:3 | G:3 | G:2 D:1 | G:3',
    'v1b': 'G:3 | G:3 | C:2 G:1 | D:3 | Am:3 | G:3 | G:2 D:1 | G:3',
    'v2': 'C:3 | D:3 | G:1 Em:1 D:1 | G:3 | Am:3 | G:3 | G:2 D:1 | G:3',
    'v3': 'C:3 | D:3 | G:1 Em:1 D:1 | G:3',
    'v4': 'G:3 | G:3 | C:2 G:1 | D:3 | Am:3 | G:3 | G:2 D:1 | G:3',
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
    # A consort of viols under five voices; a plucked bass marks the ground,
    # and a low brass takes the bass line from "quas passae sunt".
    parts, seats = {}, {'cantus': (40, -0.22, 0), 'altus': (41, 0.2, 0), 'tenor': (41, -0.1, 1), 'quintus': (42, 0.28, 0), 'bassus': (42, 0.04, 0)}
    beats = 0
    for v, (viol, pan, gain) in seats.items():
        voice = Part(52, pan, gain + 1, 0.3, breathe=True, lowcut=90)
        bow = Part(viol, pan, gain - (7 if viol == 42 else 4), 0.22, breathe=True, lowcut=70)
        beats = voice.line(TRIBULATIONES[v], 8, vel=78)
        bow.line(TRIBULATIONES[v], 8, vel=70)
        parts[v], parts[v + '-viol'] = voice, bow
    pluck, sackbut = Part(24, 0.15, -7, 0.35, lowcut=60), Part(57, 0.2, -13, 0.5, breathe=True)
    for beat, ln, name in read(TRIBULATIONES['bassus'], 8)[0]:
        pluck.add(beat, ln, midi(name) - 12, 72)
        if beat >= 164:
            sackbut.add(beat, ln, midi(name), 62)
    parts['pluck'], parts['sackbut'] = pluck, sackbut
    return dict(id='tribulationes', title='Tribulationes civitatum', seed=1584, parts=parts, beats=beats, room=2.9, tail=3.5,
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
    # Horns call, the timbrels answer, and the verses gather the whole camp.
    oud, reed = Part(24, -0.4, 2, 0.22), Part(69, 0.3, 5, 0.3, breathe=True, lowcut=160)
    flute, kinnor = Part(73, 0.45, -3, 0.35, breathe=True, lowcut=220), Part(46, -0.55, -3, 0.3)
    horn, brass = Part(60, -0.15, -2, 0.5, breathe=True), Part(57, 0.2, -6, 0.45, breathe=True)
    choir, pad = Part(52, 0.05, -3, 0.5, breathe=True, lowcut=120), Part(48, 0.0, -9, 0.45, breathe=True, lowcut=140)
    bass, hand = Part(32, 0.0, -3, 0.12, lowcut=35), Part(0, 0.12, -1, 0.25, bank=128, lowcut=50)
    great = Part(116, -0.05, -5, 0.35, lowcut=35)
    for k, oct_gain in [(0, 84), (-12, 78)]:
        horn.line('G4:1.5 D5:1.5 | D5:3 | G4:.5 B4:.5 D5:2 | D5:2 r:1', 3, 0, oct_gain, shift=k)
    at = 12
    plan = [('v1', [(oud, 88, 0)], 1), ('v1b', [(reed, 86, 0), (oud, 70, 0)], 2), ('v2', [(flute, 88, 12), (reed, 74, 0), (kinnor, 76, 0)], 2),
            ('v3', [(horn, 84, 0), (brass, 74, -12), (choir, 80, -12)], 3), ('v4', [(reed, 88, 0), (flute, 86, 12), (horn, 74, -12), (choir, 86, 0), (oud, 74, 0)], 3)]
    # the pickup into the first verse
    for bar in range(4):
        hand.add(bar * 3, 0.4, 54, 54 + bar * 6)
        for i in range(4):
            hand.add(bar * 3 + 2 + i * 0.25, 0.2, 54, 40 + bar * 5 + i * 3)
        great.add(bar * 3, 2, 40, 64 + bar * 4)
    for verse, players, level in plan:
        for part, vel, shift in players:
            length = part.line(SHIRAT[verse], 3, at, vel, shift)
        harmony(SHIRAT_C[verse], 3, at, bass=bass, strum=kinnor if level == 1 else oud if verse in ('v3',) else None,
                pad=pad if level >= 2 else None, vel=68 + 5 * level)
        for bar in range(int(length / 3)):
            b = at + bar * 3
            v = 56 + 9 * level
            hits = [(0, 64, 8), (1, 62, -10), (1.5, 63, -4), (2, 62, -8), (2.5, 62, -16)]
            for off, key, dv in hits:
                hand.add(b + off, 0.4, key, v + dv)
            if level >= 2:
                for off in (1, 2):
                    hand.add(b + off, 0.3, 54, 38 + 8 * level)
            if level >= 3:
                great.add(b, 2, 40, 70)
        at += length
    for part, keys in [(horn, [55, 62, 67]), (choir, [55, 59, 62, 67]), (pad, [59, 62, 67]), (bass, [43]), (oud, [43, 50, 55, 59, 62, 67])]:
        for i, k in enumerate(keys):
            part.add(at + (i * 0.06 if part is oud else 0), 4, k, 82)
    great.add(at, 2, 38, 92)
    hand.add(at, 1, 54, 74)
    parts = dict(oud=oud, reed=reed, flute=flute, kinnor=kinnor, horn=horn, brass=brass, choir=choir, pad=pad, bass=bass, hand=hand, great=great)
    return dict(id='shirat-hayam', title='Shirat ha-Yam', seed=1857, parts=parts, beats=at + 4, room=2.0, tail=2.8,
                tempo=[(0, 104), (11, 104), (12, 116), (90, 120), (114, 120), (120, 92), (999, 92)],
                source='Portuguese-Sephardi chant; from The Jewish Encyclopedia II, 1902')


PIECES = {'tribulationes': tribulationes, 'maoz-tzur': maoz_tzur, 'shirat-hayam': shirat_hayam}

if __name__ == '__main__':
    out = Path(sys.argv[1] if len(sys.argv) > 1 else ROOT / 'audio')
    out.mkdir(parents=True, exist_ok=True)
    lengths = {v: read(t, 8)[1] for v, t in TRIBULATIONES.items()}
    assert len(set(lengths.values())) == 1, lengths
    assert read(MAOZ, 4)[1] == read(MAOZ_C, 4)[1] == 64
    assert all(read(SHIRAT[v], 3)[1] == read(SHIRAT_C[v], 3)[1] for v in SHIRAT)
    for pid in sys.argv[2:] or PIECES:
        perform(PIECES[pid](), out)
