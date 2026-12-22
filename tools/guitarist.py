# SPDX-License-Identifier: GPL-3.0-or-later
"""Guitarist rig and clips (no Mixamo data).

blender --background --factory-startup --disable-autoexec --python-exit-code 1 \
        --python tools/guitarist.py -- <out.glb> [preview.blend]

Input from assets/band: the static models guitarist and explorer, and live/guitarist-rig.npz with the joints and skin
weights of the author's own Meshy rig. The shared machinery is in tools/string_player.py, this file has the guitar,
the chords, the pick and the movement. Clips are written in beats. Frames: tools/bassist_preview.py.
"""
import math
import sys
import types
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
SC = .60
sys.modules['player'] = types.SimpleNamespace(
    EXTRA=(('Bass', 'Hips'),), NAME='Guitarist', INSTRUMENT_NAME='Explorer', BODY='guitarist', INSTRUMENT='explorer', RIG='guitarist-rig.npz', LAID=math.pi / 2,
    # Back view of the right hand, joints in its pixels.
    VIEW=(-.87852, -.13285, .45886), MID={'R': (-.5049, -.1032, .0179), 'L': (.5079, -.1052, .0129)},
    JOINTS={'Index': ((598, 440), (670, 800)), 'Middle': ((502, 452), (545, 850)), 'Ring': ((412, 462), (426, 812)), 'Pinky': ((318, 490), (328, 703))},
    THUMB=((560, 165), (662, 268), (735, 380), (798, 500)),
    # The guitar: size against the model, nut, scale length, x of the six strings at the nut and at the bridge, their height.
    SC=SC, NUT=.658, SCALE=1.054, STRINGS=tuple((.0165 + .0119 * i, -.001 + .0172 * i) for i in range(6)), HIGH=(-.0455, -.0095),
    HANG=(-.085, -.135, .185), HOOK=(0, .056, -.36),  # where the body hangs in the rest pose, the point of its back that hangs there
    STRAPPED=dict(raise_=math.radians(27), push=math.radians(8), tip=math.radians(8)),
    GRIP={'L': dict(tilt=16, yaw=10), 'R': dict(tilt=12, yaw=22)}, EDGE=.091 * SC, NECK_BACK=.013 * SC, PAD=.0075)
from string_player import *  # noqa: E402,F403


# ---------------------------------------------------------------- left hand
SHAPES = {  # finger, strings above the root, frets above the index finger
    'power': ((0, 0, 0), (2, 1, 2), (3, 2, 2)), 'barre': ((0, 0, 0), (2, 1, 2), (3, 2, 2), (1, 3, 1)), 'octave': ((0, 0, 0), (2, 2, 2)),
    '0': ((0, 0, 0),), '1': ((1, 0, 1),), '2': ((2, 0, 2),), '3': ((3, 0, 3),)}


def behind(n):
    """Where a finger presses fret n: a little behind the wire."""
    return fret(n) + .32 * (fret(n - 1) - fret(n))


def palm(home):
    return behind(home) - .024 / SC


def wrist_left(s, z):
    p = string(s, z)
    return V((cfg.EDGE + .033 + .012 * (s - 2.5) / 2.5, p.y * SC - .010, z * SC)) - LEAN['L'] @ hand['L']['mid']


def over(shape, s):
    """String under the middle of the hand."""
    return s + (.8 if len(SHAPES[shape]) > 1 else 0)


def shape_poses(shape, s, home):
    """(pressed, lifted) poses of the four fingers."""
    if (shape, s, home) not in poses:
        wrist = wrist_left(over(shape, s), palm(home))
        used, down, up = {f: (s + a, home + b) for f, a, b in SHAPES[shape]}, {}, {}
        for i, f in enumerate(FINGERS):
            t, n = used.get(i, (over(shape, s), home + i))
            p = string(t, behind(n)) * SC
            if i in used:
                down[f] = solve(('L', f, shape, s, home), 'L', f, wrist, p + basis(0, 0, cfg.PAD), last=basis(0, .35, -1).normalized(), along=.004)
                up[f] = solve(('L', f, shape, s, home, 'up'), 'L', f, wrist, p + basis(.001, -.002, cfg.PAD + .011), like=down[f] * (1, .88, .92, .9), along=.01)
            else:
                # A finger that does not play keeps the arch of a playing one and only opens a little at the knuckle.
                down[f] = up[f] = solve(('L', f, shape, s, home), 'L', f, wrist, p + basis(0, 0, cfg.PAD + .002), along=.03) - np.array((0, .17 + .02 * i, .10, .08))
        poses[shape, s, home] = down, up
    return poses[shape, s, home]


for s in range(6):
    NECK['at'] = wrist_left(s, palm(5))
    p = string(2.4, palm(5) + .02) * SC
    solve(('L', 'Thumb', s), 'L', 'Thumb', NECK['at'], V((p.x, cfg.NECK_BACK + .009, p.z)), like=(0, 0, 0, .2), rest=(.45, .45, .45, .2))

# ---------------------------------------------------------------- right hand
PICK = -.27          # height of the pick over the strings, between the pickups
HELD = {'Index': np.array((.02, .62, 1.05, .55)), 'Middle': np.array((-.02, .60, .85, .45)), 'Ring': np.array((-.04, .68, .85, .45)), 'Pinky': np.array((-.08, .70, .80, .45))}
way = math.copysign(1, hand['R']['loc']['Thumb'][1].z)
dirs, tip = finger('R', 'Index', HELD['Index'])
pinch = tip - dirs[2] * hand['R']['size']['Index'][2] * .35 + V((0, 0, way * .009))
HELD['Thumb'], miss = reach('R', 'Thumb', pinch + V((0, 0, way * .007)), (0, 0, 0, .25))
print('right thumb on the pick', round(miss * 1000, 1), 'mm', np.degrees(HELD['Thumb']).round())
POINT = V((.25, 1, 0)).normalized()   # the pick points out of the hand towards the strings
END = pinch + POINT * .019
F = hand['R']['F']
flat = POINT.cross(V((0, 0, 1))).normalized()
mesh = bpy.data.meshes.new('Pick')
outline = [END, END - POINT * .012 + flat * .008, END - POINT * .024 + flat * .009, END - POINT * .027, END - POINT * .024 - flat * .009, END - POINT * .012 - flat * .008]
verts = [bones['HandR'][0] + F @ (p + V((0, 0, d))) for d in (-.0006, .0006) for p in outline]
mesh.from_pydata([tuple(v) for v in verts], [], [tuple(range(5, -1, -1)), tuple(range(6, 12))] + [(i, (i + 1) % 6, 6 + (i + 1) % 6, 6 + i) for i in range(6)])
mesh.update()
pick = bpy.data.objects.new('Pick', mesh)
scene.collection.objects.link(pick)
ivory = bpy.data.materials.new('Pick')
ivory.use_nodes = True
shade = next(n for n in ivory.node_tree.nodes if n.type == 'BSDF_PRINCIPLED')
shade.inputs['Base Color'].default_value = (.75, .70, .58, 1)
shade.inputs['Roughness'].default_value = .4
mesh.materials.append(ivory)
swing = V((0, 1, 0))
if (LEAN['R'] @ (Q(swing, .1) @ END) - LEAN['R'] @ END).x < 0:
    swing = -swing


def right_hand(r, lift):
    """Pick over string r (may be fractional), lifted off the strings. Half of the way comes from the wrist."""
    goal = string(r, PICK) * SC + basis(0, 0, .001 + lift)
    turn_ = Q(swing, (r - 2.5) * .0103 * .6 / .11)
    st = dict(HELD)
    st['turn'] = turn_
    st['wrist'] = goal - LEAN['R'] @ turn_.to_matrix() @ END
    st['elbow'] = (-1, .55, -.45)
    return st


# ---------------------------------------------------------------- riffs
def played(notes, bpm, beats):
    """notes: (beat, shape, string of the root, fret of the index finger, length, 'd' or 'u')."""
    quick = .07 * bpm / 60
    notes = sorted(notes)
    L, place, r, lift, touches = {f: [] for f in FINGERS}, [], [], [], []
    for i, (t, shape, s, home, size, way_) in enumerate(notes):
        nxt = notes[(i + 1) % len(notes)]
        prev = notes[i - 1]
        gap = (nxt[0] - t) % beats or beats
        size = min(size, gap - quick * .9)
        down, up = shape_poses(shape, s, home)
        if prev[1:4] != (shape, s, home):
            for f in FINGERS:
                L[f] += [(t - quick * .45, up[f]), (t - quick * .08, down[f])]
        for f in FINGERS:
            if nxt[1:4] != (shape, s, home):
                L[f] += [(t + size, down[f]), (t + size + quick * .35, up[f])]
        spot = np.array((palm(home), over(shape, s)))
        place += [(t - quick * .2, spot), (t + size, spot)]
        touches += [(t, FINGERS[f], s + a) for f, a, _ in SHAPES[shape]]
        # The stroke runs over the strings of the chord and a little beyond.
        wide = max(a for _, a, _ in SHAPES[shape])
        a, b = s - (.6 if not wide else 1.0), s + wide + (.6 if not wide else 1.3)
        if way_ == 'u':
            a, b = b, a
        r += [(t - quick * .35, np.array((a,))), (t + quick * (.35 + .1 * wide), np.array((b,)))]
        back = (nxt[5] == way_)
        off = t + quick * (.45 + .1 * wide)
        lift += [(t - quick * .35, np.array((0.,))), (off, np.array((0.,))), ((off + t + gap - quick * .35) / 2, np.array((.009 if back else .004,)))]
    for f in L:
        L[f] = tidy(L[f], beats) or [(0, shape_poses(*notes[0][1:4])[0][f])]
    place, r, lift = tidy(place, beats), tidy(r, beats), tidy(lift, beats)
    held = [(t, size) for t, shape, _, _, size, _ in notes if size > 1.2 and len(shape) == 1]

    def at(b):
        z, s = keys_at(place, b, beats)
        sing = max((smooth(((b - t) % beats - .5) / .4) * smooth((size - (b - t) % beats) / .2) for t, size in held if (b - t) % beats < size), default=0)
        shake = (.0010 + .0024 * sing) * math.sin(2 * math.pi * b * 60 / bpm * 5.2)
        left = {f: keys_at(L[f], b, beats) for f in FINGERS}
        i = min(4, max(0, int(s)))
        left['Thumb'] = poses['L', 'Thumb', i] * (1 - s + i) + poses['L', 'Thumb', i + 1] * (s - i)
        left['wrist'] = wrist_left(s, z) + basis(shake, 0, 0)
        left['elbow'] = (.42, .15, -1)
        return left, right_hand(float(keys_at(r, b, beats)[0]), float(keys_at(lift, b, beats)[0]))
    return at, touches


def report_reach():
    bad = sorted(((round(e * 1000, 1), k) for k, e in worst.items() if k[1] != 'Thumb'), key=lambda x: -x[0])[:14]
    print('fingertips, worst mm:', bad)


# ---------------------------------------------------------------- body
def idle_body(b):
    """32 seconds of waiting: weight from leg to leg, a look back at the drummer, loose shoulders, a nod to the crowd with the neck up."""
    b %= 32
    breath = sin(w * b / 4)
    side = shift(b - 4, 32 / 3, .45)
    groove = .35 + .65 * max(during(b, 0, 5), during(b, 17, 25))
    beat_ = cos(w * b)
    drums, loose, crowd, frets = during(b, 6, 10.5), during(b, 11.5, 16.5), during(b, 18, 24), during(b, 26, 31)
    return dict(x=.098 * side, y=.014 * sin(w * b / 8 + 1) - .02 * crowd, z=-.034 - .004 * breath - .015 * groove * beat_ - .012 * crowd, hip_y=-.110 * side, hip_z=.12 * sin(w * b / 8) - .16 * drums, side=.155 * shift(b - 4.4, 32 / 3, .45) + .03 * sin(w * b / 4 + 1),
                twist=-.10 * side - .28 * drums + .17 * loose * sin(w * (b - 11.5) / 2.5), lean=.03 + .018 * breath - .08 * loose + .08 * frets - .09 * crowd + .035 * groove * cos(w * (b - .08)), nod=.08 + .12 * groove * cos(w * (b - .14)) + .17 * frets - .08 * crowd - .10 * loose,
                look=-.62 * drums + .26 * crowd + .30 * frets + .05 * sin(w * b / 8 + 2), tilt=.06 * shift(b - 4.8, 32 / 3, .4) + .17 * loose * sin(w * (b - 11.5) / 5),
                neck=math.radians(-6 + 1.4 * breath + 17 * crowd + 8 * frets + 2 * sin(w * b / 8)), heelR=.24 * bump(b) * smooth(side * 2) * groove, heelL=.24 * bump(b) * smooth(-side * 2) * groove)


def slow_body(b):
    down = cos(w * b)
    side = shift(b - .6, 8, .4)
    glance = smooth((sin(w * (b + 3) / 16) - .1) / .5)         # out to the crowd, otherwise down at the frets
    return dict(x=.088 * side, y=.016 * sin(w * b / 4), z=-.018 - .012 * down, hip_y=-.075 * side, hip_z=.10 * sin(w * b / 8 - .5), side=.13 * shift(b - .95, 8, .4), twist=-.11 * sin(w * b / 8 - .4) + .03 * sin(w * b / 2),
                lean=.06 + .035 * cos(w * (b - .1)), nod=.14 + .12 * cos(w * (b - .14)) - .12 * glance, look=.30 * (1 - glance) - .20 * glance, tilt=.07 * shift(b - 1.2, 8, .4),
                neck=math.radians(3 * sin(w * b / 16) + .8 * down), heelR=.32 * bump(b + .5, .17) * smooth(side * 2 + .2))


def fast_body(b):
    down = cos(w * b)
    side = shift(b - .3, 8, .3)
    dip = smooth((sin(w * (b - 18) / 32) - .5) / .35)          # low over the guitar once in the clip
    return dict(out=.006 + .030 * dip, x=.065 * side, y=.02 * sin(w * b / 4), z=-.055 - .020 * down - .05 * dip, hip_x=.03 * down, hip_y=-.06 * side, hip_z=.13 * sin(w * b / 8), side=.11 * shift(b - .6, 8, .3),
                twist=-.17 * sin(w * (b - .3) / 8) - .05 * sin(w * b / 2), lean=.13 + .07 * cos(w * (b - .08)) + .14 * dip, nod=.14 + .22 * cos(w * (b - .13)) - .08 * dip, look=.20 * sin(w * b / 16 + 1), tilt=.09 * shift(b - .9, 8, .3),
                neck=math.radians(3 + 7 * sin(w * b / 16) + 6 * dip + 1.4 * down), push=.04 * sin(w * b / 8), heelL=.28 * bump(b + .5, .16) * smooth(-side + .3), heelR=.28 * bump(b + .5, .16) * smooth(side - .3))


def bang_body(b):
    # Hair down on every beat, twice as deep on the first of two.
    hit = (.5 + .5 * cos(w * (b - .1))) ** 1.2 * (.72 + .28 * cos(w * (b - .1) / 2))
    side = sin(w * b / 8)
    return dict(x=.04 * side, y=.01 * cos(w * b), z=-.065 - .022 * hit, hip_x=.05 * hit, hip_y=-.05 * side, hip_z=.09 * sin(w * b / 8), side=.07 * sin(w * (b - .3) / 8), twist=-.10 * sin(w * b / 8), out=.012,
                lean=.07 + .27 * hit, nod=-.08 + .58 * hit, tilt=.10 * sin(w * (b - .1) / 4), look=.08 * side, neck=math.radians(3 + 5 * sin(w * b / 8) - 4 * hit), heelR=.15 * bump(b + .5, .16))


def solo_body(b):
    # Leaning back with the neck of the guitar up, then down over the strings for the quick part.
    back = smooth((sin(w * (b - 1) / 16) + .25) / .7)
    down = cos(w * b)
    side = shift(b - 1, 16, .4)
    return dict(out=.004 + .016 * (1 - back), x=.06 * side, y=-.035 * back + .01 * sin(w * b / 4), z=-.045 - .010 * down - .015 * back, hip_x=-.06 * back, hip_y=-.06 * side, hip_z=.10 * sin(w * b / 16), side=.09 * shift(b - 1.5, 16, .4),
                twist=-.12 * sin(w * b / 8), lean=.12 - .30 * back + .03 * cos(w * (b - .1)), nod=.20 - .34 * back + .09 * cos(w * (b - .13)), look=.30 * (1 - back) + .08 * sin(w * b / 8), tilt=.10 * sin(w * b / 8 + .5),
                neck=math.radians(2 + 13 * back + 3 * sin(w * b / 8)), heelL=.22 * bump(b + .5, .16) * (1 - back))


def riff(bars):
    """bars: ((string and fret of the root), pattern). Pattern: beat, shape, length, stroke."""
    return [(i * 4 + t, shape, s, home, size, way_) for i, ((s, home), pattern) in enumerate(bars) for t, shape, size, way_ in pattern]


def lick(start, home, text):
    """text: string (1 = high e), finger, length in beats and stroke by turns."""
    out, t = [], start
    for i, (s, f, size) in enumerate(text):
        out.append((t, str(f), 6 - s, home, size, 'du'[i % 2]))
        t += size
    return out


RING = [(0, 'power', 1.4, 'd'), (1.5, 'power', .45, 'd'), (2, 'power', .9, 'd'), (3, 'power', .45, 'd'), (3.5, 'power', .45, 'u')]
OPEN = [(0, 'barre', 1.9, 'd'), (2, 'barre', .45, 'd'), (2.5, 'barre', .45, 'u'), (3, 'barre', .45, 'd'), (3.5, 'barre', .45, 'u')]
DRIVE = [(i / 2, 'power', .45, 'd') for i in range(6)] + [(3, 'power', .45, 'd'), (3.5, 'power', .45, 'u')]
GALLOP = [(t + k, 'power', .22 if k else .45, 'd' if k != .75 else 'u') for t in range(4) for k in (0, .5, .75)]
STAB = [(0, 'power', .8, 'd'), (1, 'octave', .45, 'd'), (1.5, 'octave', .45, 'u'), (2, 'power', .8, 'd'), (3, 'power', .45, 'd'), (3.5, 'power', .45, 'u')]
B, G, A, C, D_ = (0, 7), (0, 3), (0, 5), (1, 3), (1, 5)
TURN = [(3, 0, .5), (3, 2, .5), (2, 0, .5), (2, 3, .5)]
SOLO = (lick(0, 12, [(3, 2, 2.0), *TURN]) + lick(4, 12, [(1, 0, 1.0), (2, 3, .5), (2, 0, .5), (3, 2, 2.0)]) + lick(8, 12, [(2, 3, .5), (1, 0, .5), (1, 3, 1.0), (1, 0, .5), (2, 3, .5), (2, 0, .5), (3, 2, .5)])
        + lick(12, 12, [(3, 0, .5), (3, 2, .5), (4, 2, .5), (4, 0, .5), (3, 2, 2.0)]) + lick(16, 9, [(1, 3, 2.0), (1, 0, .5), (2, 3, .5), (2, 0, .5), (3, 2, .5)]) + lick(20, 9, [(3, 0, .5), (3, 2, .5), (2, 0, 1.0), (2, 3, 2.0)])
        + lick(24, 12, [*TURN, (1, 0, .5), (1, 3, .5), (1, 0, .5), (2, 3, .5)]) + lick(28, 12, [(2, 0, .5), (3, 2, .5), (3, 0, .5), (4, 2, .5), (3, 2, 2.0)]))
# A few quiet strokes while waiting.
STILL = [(0, 'power', 0, 5, .9, 'd'), (1, 'power', 0, 5, .9, 'd'), (2, 'power', 0, 5, 3, 'd'), (10.5, 'power', 0, 3, 6, 'd'), (18, 'power', 0, 7, 1.8, 'd'), (20, 'power', 0, 7, .9, 'd'), (21, 'power', 0, 7, 3, 'u'),
         (26, '0', 2, 5, .9, 'd'), (27, '2', 2, 5, .9, 'u'), (28, '0', 3, 5, .9, 'd'), (29, '2', 2, 5, 1.6, 'u')]
STANCE = {'L': [(0, .245, -.075, .22)], 'R': [(0, -.225, -.055, -.20)]}

actions = [
    clip('idle', 60, 32, 12, played(STILL, 60, 32), idle_body,
         {'L': [(0, .195, -.09, .18), (17.6, .265, -.19, .16), (25, .195, -.09, .18)], 'R': [(0, -.185, -.06, -.14), (6.4, -.265, .01, -.34), (12.2, -.185, -.06, -.14)]}),
    clip('slow', 92, 32, 16, played(riff([(A, RING), (A, OPEN), (G, RING), (G, OPEN), (C, RING), (D_, RING), (A, OPEN), (B, RING)]), 92, 32), slow_body,
         {'L': [(0, .225, -.08, .20), (13, .205, -.13, .15), (29, .225, -.08, .20)], 'R': [(0, -.21, -.06, -.17), (9, -.235, -.02, -.23), (25, -.21, -.06, -.17)]}),
    clip('fast', 150, 32, 12, played(riff([(A, DRIVE), (A, GALLOP), (G, DRIVE), (G, STAB), (C, DRIVE), (D_, DRIVE), (A, GALLOP), (B, STAB)]), 150, 32), fast_body,
         {'L': [(0, .27, -.09, .26), (11, .24, -.15, .18), (19, .27, -.09, .26)], 'R': [(0, -.25, -.04, -.22), (7, -.275, .00, -.30), (23, -.25, -.04, -.22)]}),
    clip('headbang', 126, 16, 14, played(riff([(A, DRIVE), (A, STAB), (G, DRIVE), (B, DRIVE)]), 126, 16), bang_body, {'L': [(0, .285, -.11, .28)], 'R': [(0, -.265, -.01, -.26)]}),
    clip('solo', 132, 32, 14, played(SOLO, 132, 32), solo_body, {'L': [(0, .25, -.13, .22), (15, .235, -.09, .20), (31, .25, -.13, .22)], 'R': [(0, -.235, .00, -.24), (17, -.23, -.04, -.20), (30, -.235, .00, -.24)]}),
]
report_reach()

top, end = pin(-.062, .015, -.085), pin(.042, .015, -.785)
route = [top, skin((.10, .03, .43), (.12, -1, 0)), skin((.115, .03, .50), (.05, -1, .25)), skin((.115, .03, .50), (0, -.35, 1)), skin((.112, .03, .50), (0, .5, 1)),
         skin((.09, .03, .45), (0, 1, .1)), skin((.03, .03, .36), (0, 1, 0), True), skin((-.02, .03, .30), (0, 1, 0), True), skin((-.07, .03, .23), (-.1, 1, 0), True), skin((-.05, .02, .15), (-1, .75, 0), True), skin((-.05, .02, .09), (-1, 0, 0), True), end]
finish(actions, route, [(pick, 'HandR')])
