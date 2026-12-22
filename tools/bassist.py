# SPDX-License-Identifier: GPL-3.0-or-later
"""Bassist rig and clips (no Mixamo data).

blender --background --factory-startup --disable-autoexec --python-exit-code 1 \
        --python tools/bassist.py -- <out.glb> [preview.blend]

Input from assets/band: the static models rockstar (bassist) and instrument (bass), and live/bassist-rig.npz with
the joints and skin weights of the author's own Meshy rig. The script adds fingers, twist bones, the bass and its
strap, then plays bass lines written in beats (CLIPS). Every clip has a whole number of beats, so the game can lock
it to the song. Frames: tools/bassist_preview.py.
"""
import math
import sys
import types
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
SC = .625
sys.modules['player'] = types.SimpleNamespace(
    EXTRA=(('Bass', 'Hips'),), NAME='Bassist', INSTRUMENT_NAME='BassGuitar', BODY='rockstar', INSTRUMENT='instrument', RIG='bassist-rig.npz', LAID=0,
    # Back view of the right hand, joints in its pixels.
    VIEW=(-.82617, -.08784, .55654), MID={'R': (-.4684, -.016, -.0105), 'L': (.4684, -.016, -.0105)},
    JOINTS={'Index': ((556, 365), (590, 770)), 'Middle': ((466, 358), (486, 805)), 'Ring': ((392, 370), (385, 745)), 'Pinky': ((322, 388), (284, 640))},
    THUMB=((605, 150), (690, 262), (752, 372), (806, 470)),
    # The bass: size against the model, nut, scale length, x of the strings at the nut and at the bridge (E A D G), their height.
    SC=SC, NUT=.5985, SCALE=1.395, STRINGS=((-.038, -.052), (-.021, -.022), (-.004, .004), (.013, .031)), HIGH=(-.044, -.0145),
    HANG=(-.105, -.168, .125), HOOK=(0, .056, -.52),  # where the body hangs in the rest pose, the point of its back that hangs there
    STRAPPED=dict(raise_=math.radians(32), push=math.radians(5), tip=math.radians(10)),
    GRIP={'L': dict(tilt=16, yaw=10), 'R': dict(tilt=35, yaw=17)}, EDGE=.031 * SC, NECK_BACK=.005, PAD=.0075)
from string_player import *  # noqa: E402,F403


def knuckles(n, s, z):
    """Middle of the index and middle knuckles in the metres of the scaled bass."""
    p = string(s, z)
    if n == 'L':
        edge = .031 + .012 * (NUT - z)
        return V((edge * SC + .021 + .006 * (s - 1.5) / 1.5, p.y * SC - .004, z * SC))
    return V((p.x * SC - .030, p.y * SC - .046, z * SC - .004))


def wrist_of(n, s, z):
    return knuckles(n, s, z) - LEAN[n] @ hand[n]['mid']


PLUCK = -.575
# Left hand: each finger has its own place along the neck, pressed on or held over every string.
STEP = (.030, .004, -.024, -.050)  # from the middle of the hand, index towards the nut
PAD = .0075
HOME = fret(5)
for i, f in enumerate(FINGERS):
    for s in range(4):
        z = HOME + STEP[i] / SC
        p = string(s, z) * SC
        press = solve(('L', f, s, 1), 'L', f, wrist_of('L', s, HOME), p + basis(0, 0, PAD), last=basis(0, .35, -1).normalized(), along=.004)
        solve(('L', f, s, 0), 'L', f, wrist_of('L', s, HOME), p + basis(.001, -.002, PAD + .015 + .003 * i), like=press * (1, .85, .9, .9), along=.01)
for s in range(4):
    NECK['at'] = wrist_of('L', s, HOME)
    p = string(2.2, HOME + .012 / SC) * SC
    solve(('L', 'Thumb', s, 0), 'L', 'Thumb', NECK['at'], V((p.x, .008 * SC + .009, p.z)), like=(0, 0, 0, .2))
# Right hand: index and middle finger pull the strings in turn, the thumb rests on the pickup.
for i, f in enumerate(FINGERS):
    for s in range(4):
        z = PLUCK + (.011, -.011, -.03, -.045)[i] / SC
        p = string(s, z) * SC
        if i < 2:
            touch = solve(('R', f, s, 'touch'), 'R', f, wrist_of('R', s, PLUCK), p + basis(0, -.002, .0045), along=.02)
            # A pluck is a small bend of the finger. Nothing moves sideways.
            poses['R', f, s, 'pull'] = touch + np.array((0, .05, .05, .03))
            poses['R', f, s, 'away'] = touch - np.array((0, .10, .02, .02))
        else:
            solve(('R', f, s, 'away'), 'R', f, wrist_of('R', s, PLUCK), p + basis(0, -.022 + .006 * (i - 2), .020 + .003 * i), along=.03)
for s in range(4):
    solve(('R', 'Thumb', s, 'away'), 'R', 'Thumb', wrist_of('R', s, PLUCK), V((-.066 * SC + .004 * s, -.066 * SC, -.50 * SC)), like=(0, 0, 0, .15), rest=(.22, .22, .22, .12))
bad = sorted(((round(e * 1000, 1), k) for k, e in worst.items()), key=lambda x: -x[0])[:8]
print('fingertips, worst mm:', bad)


# ---------------------------------------------------------------- bass lines
def line(notes, beats, quick):
    """notes: (beat, string, fret of the index finger, finger 0..3, length). quick = beats of 70 ms."""
    notes = sorted(notes)
    L = {f: [] for f in FINGERS}
    R = {f: [] for f in FINGERS}
    place, over_l, over_r = [], [], []
    for i, (t, s, home, f, size) in enumerate(notes):
        nxt = notes[(i + 1) % len(notes)]
        gap = (nxt[0] - t) % beats or beats
        size = min(size, gap - quick * .55)
        name = FINGERS[f]
        same_note = nxt[1:4] == (s, home, f)
        L[name].append((t - quick * .9, poses['L', name, s, 0]))
        L[name].append((t - quick * .12, poses['L', name, s, 1]))
        L[name].append((t + size, poses['L', name, s, 1]))
        if not same_note:
            L[name].append((t + size + quick * .8, poses['L', name, nxt[1], 0]))
        for k, other in enumerate(FINGERS):
            if k != f:
                L[other].append((t, poses['L', other, s, 0]))
        spot = np.array((fret(home) - .015, s))
        place += [(t - quick * .5, spot), (t + size, spot)]
        over_r += [(t - quick * .8, np.array((s,))), (t + quick * .5, np.array((s,)))]
        hit, rest = (FINGERS[0], FINGERS[1]) if i % 2 == 0 else (FINGERS[1], FINGERS[0])
        R[hit] += [(t - quick * 2.5, poses['R', hit, s, 'away']), (t - quick * .5, poses['R', hit, s, 'touch']), (t + quick * .5, poses['R', hit, s, 'pull']),
                   (t + quick * 2.6, poses['R', hit, nxt[1], 'away'])]
        for k in FINGERS[2:]:
            R[k].append((t, poses['R', k, s, 'away']))
    for d in (L, R):
        for f in d:
            d[f] = tidy(d[f], beats)
    # A finger may be asked for twice within a few hundredths of a beat. Press and pull win.
    return L, R, tidy(place, beats), tidy(over_r, beats)


def played(notes, bpm, beats):
    L, R, place, over = line(notes, beats, .07 * bpm / 60)

    def at(b):
        z, s = keys_at(place, b, beats)
        shake = .0012 * math.sin(2 * math.pi * b * (60 / bpm) * 5.0)
        left = {f: keys_at(L[f], b, beats) for f in FINGERS}
        left['Thumb'] = poses['L', 'Thumb', 1, 0]
        left['wrist'] = wrist_of('L', s, z) + basis(shake, 0, 0)
        left['elbow'] = (.38, .20, -1)
        r = float(keys_at(over, b, beats)[0])
        right = {f: keys_at(R[f], b, beats) for f in FINGERS}
        i = min(2, int(r))
        right['Thumb'] = poses['R', 'Thumb', i, 'away'] * (1 - r + i) + poses['R', 'Thumb', i + 1, 'away'] * (r - i)
        right['wrist'] = wrist_of('R', r, PLUCK)
        right['elbow'] = (-1, .75, -.35)
        return left, right

    return at, [(t, FINGERS[f], s) for t, s, _, f, _ in notes]


# ---------------------------------------------------------------- body
def idle_body(b):
    """32 seconds of waiting: weight from leg to leg, a tapping foot, looks at the crowd and the band, a neck roll, a check of the frets."""
    b %= 32
    breath = sin(w * b / 4)
    side = shift(b - 1, 32 / 3, .45)
    groove = .35 + .65 * max(during(b, 7, 14), during(b, 26, 31))     # small bounce with the song in her head
    beat_ = cos(w * b)
    band, crowd, frets = during(b, 3, 7), during(b, 9, 13.5), during(b, 25.5, 30)
    roll = during(b, 17, 22.5)
    turn_ = w * (b - 17) / 5.5
    return dict(x=.100 * side, y=.014 * sin(w * b / 8), z=-.030 - .004 * breath - .013 * groove * beat_, hip_y=-.135 * side, hip_z=.13 * sin(w * b / 8 - .5) + .06 * band, side=.175 * shift(b - 1.4, 32 / 3, .45) + .03 * sin(w * b / 4),
                twist=-.12 * side + .22 * band - .14 * crowd, lean=.03 + .018 * breath + .08 * frets - .07 * roll + .03 * groove * cos(w * (b - .08)), nod=.08 + .10 * groove * cos(w * (b - .14)) + .18 * frets - .07 * crowd + roll * (.10 - .24 * cos(turn_)),
                look=.62 * band - .42 * crowd + .30 * frets + .05 * sin(w * b / 8), tilt=.07 * shift(b - 1.8, 32 / 3, .4) + .26 * roll * sin(turn_),
                neck=math.radians(-9 + 1.5 * breath + 14 * frets + 9 * crowd + 2 * sin(w * b / 8)), push=.02, heelR=.24 * bump(b) * smooth(side * 2) * groove, heelL=.20 * bump(b) * smooth(-side * 2) * groove)


def slow_body(b):
    late = b - .10
    side = shift(b - .4, 8, .45)
    big = sin(w * b / 32)
    down = cos(w * b)
    glance = smooth((sin(w * (b - 5) / 16) - .1) / .5)         # out to the crowd, otherwise down at the frets
    return dict(x=.082 * side, y=.014 * sin(w * b / 4), z=-.012 - .012 * down, hip_y=-.10 * side, hip_z=.12 * sin(w * b / 8 - .5) + .05 * big, side=.135 * shift(b - .75, 8, .45) + .02 * sin(w * b / 4),
                twist=-.12 * sin(w * b / 8 - .5) + .04 * sin(w * b / 2), lean=.045 + .03 * cos(w * late), nod=.13 + .10 * cos(w * (b - .14)) - .11 * glance, look=.30 * (1 - glance) - .16 * glance,
                tilt=.09 * shift(b - 1.0, 8, .4), neck=math.radians(3 * sin(w * b / 16) + .8 * down), heelR=.30 * bump(b * .5 + .28, .13) * smooth(side * 2), heelL=.30 * bump(b * .5 + .28, .13) * smooth(-side * 2))


def fast_body(b):
    down = cos(w * b)
    side = shift(b - .3, 4, .3)
    phrase = smooth((sin(w * (b - 4) / 16) + .1) / .6)
    dip = smooth((sin(w * (b - 10) / 32) - .55) / .35)       # a deep bend once in the clip
    return dict(out=.006 + .034 * dip, x=.080 * side, y=.02 * sin(w * b / 4) - .02 * dip, z=-.040 - .020 * down - .055 * dip, hip_x=.05 * down * .5, hip_y=-.085 * side, hip_z=.16 * sin(w * b / 8) + .05 * sin(w * b / 2),
                side=.155 * shift(b - .55, 4, .3) - .05 * dip, twist=-.20 * sin(w * (b - .3) / 8) - .07 * sin(w * b / 2), lean=.10 + .065 * cos(w * (b - .08)) + .16 * dip,
                nod=.10 + .20 * cos(w * (b - .13)) + .05 * phrase - .1 * dip, look=.28 * (1 - phrase) - .22 * phrase, tilt=.12 * shift(b - .8, 4, .3),
                neck=math.radians(5 + 7 * sin(w * b / 16) + 9 * dip + 1.6 * down), push=.05 * sin(w * b / 8), heelL=.26 * bump(b + .5, .16) * smooth(-side), heelR=.26 * bump(b + .5, .16) * smooth(side))


def sway_body(b):
    # Head and hair go down on every other beat, a circle through the side in the second half of the phrase.
    hit = (.5 + .5 * cos(w * (b - .1) / 2)) ** 1.35
    circle = smooth((sin(w * (b - 8) / 16)) * 3)
    side = sin(w * b / 4)
    return dict(x=.05 * side, y=-.01 + .015 * cos(w * b / 2), z=-.045 - .028 * hit, hip_x=.05 * hit, hip_y=-.07 * side, hip_z=.10 * sin(w * b / 8), side=.09 * sin(w * (b - .3) / 4) + .05 * circle * sin(w * (b - .1) / 2),
                twist=-.12 * sin(w * b / 8), out=.010, lean=.02 + .33 * hit, nod=-.12 + .66 * hit, tilt=.20 * circle * sin(w * (b - .1) / 2) + .05 * side, look=.10 * side,
                neck=math.radians(4 + 6 * sin(w * b / 8) - 5 * hit), heelL=.18 * bump(b + .5, .16))


def riff(bars, beats):
    """bars: (string and index fret of the root, pattern). Pattern notes: beat, strings up, finger, length."""
    out = []
    for i, ((s, home), pattern) in enumerate(bars):
        out += [(i * 4 + t, s + up, home, f, size) for t, up, f, size in pattern]
    assert all(0 <= n[1] < 4 and n[0] < beats for n in out)
    return out


ROOTS = [(0, 0, 0, 1.3), (1.5, 0, 0, .45), (2, 0, 0, .9), (3, 1, 2, .9)]
WALK = [(0, 0, 0, 1.3), (1.5, 0, 0, .45), (2, 1, 2, .8), (3, 1, 0, .45), (3.5, 0, 3, .45)]
OCTAVE = [(0, 0, 0, .9), (1, 0, 0, .45), (1.5, 2, 3, .45), (2, 0, 0, .9), (3, 2, 2, .45), (3.5, 1, 2, .45)]
DRIVE = [(i / 2, 0, 0, .42) for i in range(6)] + [(3, 1, 2, .42), (3.5, 1, 0, .42)]
JUMP = [(0, 0, 0, .42), (.5, 0, 0, .42), (1, 2, 3, .42), (1.5, 0, 0, .42), (2, 0, 0, .42), (2.5, 2, 3, .42), (3, 1, 2, .42), (3.5, 1, 0, .42)]
FILL = [(0, 0, 0, .42), (.5, 0, 3, .42), (1, 1, 0, .42), (1.5, 1, 2, .42), (2, 2, 0, .42), (2.5, 2, 2, .42), (3, 1, 2, .42), (3.5, 1, 0, .42)]
E, G, A, C, D_ = (0, 7), (0, 3), (0, 5), (1, 3), (1, 5)
# A few quiet notes while waiting: string, index fret, finger, length.
NOODLE = [(0, 0, 5, 0, 2.5), (3, 1, 5, 2, 2), (8, 0, 3, 0, .9), (9, 0, 3, 0, .9), (10, 1, 3, 2, .9), (11, 1, 3, 0, 2.5), (15, 0, 5, 0, 6), (26, 1, 7, 0, .9), (27, 1, 7, 2, .9), (28, 2, 7, 0, .9), (29, 1, 7, 2, 1.5)]
WIDE = {'L': [(0, .205, -.075, .20)], 'R': [(0, -.185, -.105, -.16)]}

actions = [
    clip('idle', 60, 32, 12, played(NOODLE, 60, 32), idle_body,
         {'L': [(0, .165, -.10, .16), (13.2, .255, -.035, .30), (29, .165, -.10, .16)], 'R': [(0, -.16, -.085, -.10), (7.6, -.235, -.145, -.24), (23.6, -.16, -.085, -.10)]}),
    clip('slow', 92, 32, 16, played(riff([(A, ROOTS), (A, WALK), (G, ROOTS), (G, OCTAVE), (C, ROOTS), (C, WALK), (D_, ROOTS), (E, WALK)], 32), 92, 32), slow_body,
         {'L': [(0, .205, -.075, .20), (15, .185, -.13, .16), (31, .205, -.075, .20)], 'R': [(0, -.185, -.105, -.16), (11, -.21, -.06, -.22), (27, -.185, -.105, -.16)]}),
    clip('fast', 150, 32, 12, played(riff([(A, DRIVE), (A, JUMP), (G, DRIVE), (G, FILL), (C, DRIVE), (C, DRIVE), (D_, DRIVE), (E, FILL)], 32), 150, 32), fast_body,
         {'L': [(0, .25, -.06, .26), (7, .215, -.14, .18), (15, .25, -.06, .26), (23, .27, -.10, .30), (31, .25, -.06, .26)],
          'R': [(0, -.225, -.09, -.20), (5, -.25, -.03, -.28), (13, -.225, -.09, -.20), (21, -.20, -.13, -.14), (29, -.225, -.09, -.20)]}),
    clip('headbang', 126, 16, 14, played(riff([(E, DRIVE), (E, JUMP), (G, DRIVE), (A, JUMP)], 16), 126, 16), sway_body, {'L': [(0, .27, -.10, .28)], 'R': [(0, -.25, -.03, -.26)]}),
]

top, end = pin(-.183, .015, .020), pin(0, .015, -.955)
route = [top, skin((.10, .03, .43), (.12, -1, 0)), skin((.115, .03, .52), (.05, -1, .25)), skin((.115, .03, .50), (0, -.35, 1)), skin((.112, .03, .50), (0, .5, 1)),
         skin((.09, .03, .47), (0, 1, .1)), skin((.03, .03, .36), (0, 1, 0)), skin((-.04, .03, .25), (-.1, 1, 0)), skin((-.05, .02, .15), (-1, .75, 0)), skin((-.05, .02, .09), (-1, 0, 0)), end]
finish(actions, route)
