"""Learns to hear singing in a full mix (src/scene/voiceMix.ts).

Usage: python tools/voice_mix.py <folder with .f32 files> <out.ts>
A file v_*.f32 holds rows of FEATURES numbers from mixFeatures() for a song mixed down from its separate tracks,
and in the last column the loudness (RMS) of the vocal track in that frame. Files n_*.f32 (songs without a
vocal track) are only listed with the result. UH_ALL=1 trains on every song, for the weights that go to the repository.
SPDX-License-Identifier: GPL-3.0-or-later
"""
import base64
import glob
import os
import sys

import numpy as np

FEATURES, HIDDEN = 81, 24
rng = np.random.default_rng(int(os.environ.get('UH_SEED', 5)))
songs = []
for path in sorted(glob.glob(os.path.join(sys.argv[1], 'v_*.f32'))):
    data = np.fromfile(path, np.float32).reshape(-1, FEATURES + 1)
    level = data[:, -1]
    if level.max() < .01:
        continue
    sung = level > max(.004, np.percentile(level, 95) * .08)
    # A breath between words still counts as singing.
    near = np.convolve(sung, np.ones(5), 'same') > 0
    songs.append((os.path.basename(path)[2:-4], data[:, :-1], np.convolve(near, np.ones(5), 'same') > 4.5))
order = rng.permutation(len(songs))
held = 0 if os.environ.get('UH_ALL') else max(4, len(songs) // 5)
test, train = [songs[i] for i in order[:held]], [songs[i] for i in order[held:]]
X, Y = np.concatenate([s[1] for s in train]), np.concatenate([s[2] for s in train]).astype(np.float32)
mean, dev = X.mean(0), X.std(0) + 1e-4
X = (X - mean) / dev
W1, B1 = rng.normal(0, .15, (FEATURES, HIDDEN)).astype(np.float32), np.zeros(HIDDEN, np.float32)
W2, B2 = rng.normal(0, .15, HIDDEN).astype(np.float32), np.zeros((), np.float32)
P = [W1, B1, W2, B2]
M, V = [np.zeros_like(p) for p in P], [np.zeros_like(p) for p in P]


def score(x):
    return 1 / (1 + np.exp(-(np.tanh(x @ P[0] + P[1]) @ P[2] + P[3])))


step = 0
for epoch in range(14):
    for at in np.array_split(rng.permutation(len(X)), len(X) // 512):
        x, y = X[at], Y[at]
        x = x + rng.normal(0, .12, x.shape).astype(np.float32)
        h = np.tanh(x @ P[0] + P[1])
        d = (1 / (1 + np.exp(-(h @ P[2] + P[3]))) - y) / len(at)
        back = d[:, None] * P[2] * (1 - h * h)
        grads = [x.T @ back + 2e-4 * P[0], back.sum(0), h.T @ d + 2e-4 * P[2], d.sum()]
        step += 1
        rate = .003 * .5 ** (epoch / 4)
        for i, g in enumerate(grads):
            M[i] = .9 * M[i] + .1 * g
            V[i] = .999 * V[i] + .001 * g * g
            P[i] = P[i] - rate * (M[i] / (1 - .9 ** step)) / (np.sqrt(V[i] / (1 - .999 ** step)) + 1e-8)


def smooth(p, n=11):
    return np.convolve(np.pad(p, n // 2, 'edge'), np.ones(n) / n, 'valid')


right = []
for name, x, y in test:
    p = smooth(score((x - mean) / dev))
    right.append(((p > .5) == y).mean())
    print(f"{right[-1]:.2f}  sung {y.mean():.2f} heard {(p > .5).mean():.2f}  top {np.percentile(p, 90):.2f}  {name}")
if test:
    print(f"right frames in {len(test)} songs left out of the training: mean {np.mean(right):.3f}, worst {min(right):.3f}")
for path in sorted(glob.glob(os.path.join(sys.argv[1], 'n_*.f32'))):
    data = np.fromfile(path, np.float32).reshape(-1, FEATURES + 1)
    p = smooth(score((data[:, :-1] - mean) / dev))
    print(f"no data: heard {(p > .5).mean():.2f} top {np.percentile(p, 90):.2f}  {os.path.basename(path)[2:-4]}")
flat = np.concatenate([mean, dev, P[0].ravel(), P[1], P[2], [P[3]]]).astype(np.float32)
text = base64.b64encode(flat.astype('<f2').tobytes()).decode()
with open(sys.argv[2], 'w', encoding='utf8', newline='\n') as f:
    f.write(f"/** Made by tools/voice_mix.py: means, deviations and weights of the network in voiceMix.ts (half floats, base64). */\nexport const HIDDEN = {HIDDEN};\nexport const WEIGHTS = '{text}';\n")
print('weights', len(flat))
