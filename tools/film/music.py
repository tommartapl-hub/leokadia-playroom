"""python tools/film/music.py <out.wav> <seconds>
A small, cheerful tune of our own for the film: a plucked ukulele, a soft bass, a toy glockenspiel and a shaker. Nobody else's music in it."""
import sys
import wave

import numpy as np

out, seconds = sys.argv[1], float(sys.argv[2]); R = 48000; rnd = np.random.default_rng(3)
beat = 60 / 108; n = int((seconds + 3) * R); L, Rr = np.zeros(n), np.zeros(n); hz = lambda m: 440 * 2 ** ((m - 69) / 12)


def add(sig, t, vol, pan=0.0):
    i = max(0, int(t * R))
    if i >= n: return
    sig = sig[:n - i]; L[i:i + len(sig)] += sig * vol * np.sqrt((1 - pan) / 2); Rr[i:i + len(sig)] += sig * vol * np.sqrt((1 + pan) / 2)


cache = {}
def pluck(m, dur=1.3):
    if m not in cache:      # a string: a burst of noise going round a loop, a little duller each time; tuned between two samples
        f = hz(m); N = R / f - 0.5; k = int(N); fr = N - k; ln = int(dur * R); d = np.zeros(ln + 2); b = rnd.uniform(-1, 1, k + 2)
        for _ in range(3): b = (b + np.roll(b, 1)) / 2
        d[:k + 2] = b - b.mean()
        for i in range(k + 2, ln):
            a = d[i - k] * (1 - fr) + d[i - k - 1] * fr; z = d[i - k - 1] * (1 - fr) + d[i - k - 2] * fr; d[i] = 0.996 * (a + z) / 2
        d = d[:ln]; env = np.minimum(1, (ln - np.arange(ln)) / (0.25 * R)); cache[m] = d / np.abs(d).max() * env
    return cache[m]


def bell(m, dur=1.4):
    t = np.arange(int(dur * R)) / R; f = hz(m); s = np.sin(2 * np.pi * f * t) * np.exp(-t * 4) + 0.28 * np.sin(2 * np.pi * f * 2.76 * t) * np.exp(-t * 9) + 0.1 * np.sin(2 * np.pi * f * 5.4 * t) * np.exp(-t * 18); s[:96] *= np.linspace(0, 1, 96); return s


def bass(m, dur):
    t = np.arange(int(dur * R)) / R; f = hz(m); s = np.sin(2 * np.pi * f * t) + 0.25 * np.sin(4 * np.pi * f * t); return s * np.exp(-t * 2.4) * np.minimum(1, t / 0.008) * np.minimum(1, (dur - t) / 0.03)


def shake(v=1.0):
    k = int(0.07 * R); s = np.diff(rnd.uniform(-1, 1, k + 1)); return s * np.exp(-np.arange(k) / (0.016 * R)) * np.minimum(1, np.arange(k) / 200) * v


C = {'C': (48, [60, 64, 67, 72]), 'G': (43, [59, 62, 67, 71]), 'Am': (45, [57, 64, 69, 72]), 'F': (41, [60, 65, 69, 72]), 'Dm': (50, [57, 62, 65, 69])}
song = ['C', 'G', 'Am', 'F', 'C', 'G', 'F', 'C', 'F', 'C', 'Dm', 'G', 'F', 'C', 'G', 'C']
tune = [[(0, 76), (1, 79), (2, 84)], [(0, 83), (1.5, 81), (2, 79)], [(0, 81), (1, 76), (2, 79)], [(0, 77), (2, 76)], [(0, 76), (1, 79), (2, 84)], [(0, 86), (1.5, 84), (2, 83)], [(0, 81), (1, 77), (2, 81)], [(0, 84)],
        [(0, 81), (1, 81), (2, 84), (3, 81)], [(0, 79), (2, 76)], [(0, 77), (1, 77), (2, 81), (3, 77)], [(0, 74), (2, 79)], [(0, 81), (1, 84), (2, 81)], [(0, 79), (1, 76), (2, 79)], [(0, 74), (1, 77), (2, 83)], [(0, 84)]]
bar, bars = 0, int(np.ceil(seconds / (4 * beat)))
for bar in range(bars):
    t0 = bar * 4 * beat; root, notes = C[song[bar % 16]]; last = bar == bars - 1
    for i, k in enumerate([0, 2, 1, 3, 2, 1, 3, 2]):                                  # eight quavers, the second of each pair a touch late
        t = t0 + (i // 2 + (0.56 if i % 2 else 0)) * beat + rnd.uniform(-0.004, 0.004); add(pluck(notes[k]), t, 0.30 * (1 if i % 2 == 0 else 0.72), -0.25)
        if bar >= 2: add(shake(), t, 0.10 if i % 2 else 0.05, 0.4)
    add(bass(root, 1.5 * beat), t0, 0.34); add(bass(root + (7 if root < 50 else -5), 1.2 * beat), t0 + 2 * beat, 0.26)
    if bar >= 1 and (bar // 8) % 2 == 0 or bar % 2 == 0:
        for b, m in tune[bar % 16]: add(bell(m), t0 + b * beat, 0.13, 0.25)
mix = np.stack([L, Rr], 1)
for d, g in ((0.031, 0.16), (0.047, 0.12), (0.071, 0.09), (0.113, 0.06)): k = int(d * R); mix[k:] += mix[:-k][:, ::-1] * g      # a small room
mix = mix[:int(seconds * R)]; mix[:int(0.6 * R)] *= np.linspace(0, 1, int(0.6 * R))[:, None]; f = int(1.6 * R); mix[-f:] *= np.linspace(1, 0, f)[:, None] ** 1.5
mix = np.tanh(mix / np.abs(mix).max() * 1.1) * 0.7
with wave.open(out, 'wb') as w: w.setnchannels(2); w.setsampwidth(2); w.setframerate(R); w.writeframes((mix * 32767).astype('<i2').tobytes())
print('music', seconds, 's, rms', round(float(np.sqrt((mix ** 2).mean())), 3))
