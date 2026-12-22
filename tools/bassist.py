# SPDX-License-Identifier: GPL-3.0-or-later
"""Bassist rig and clips (no Mixamo data).

blender --background --factory-startup --disable-autoexec --python-exit-code 1 \
        --python tools/bassist.py -- <out.glb> [preview.blend]

Input from assets/band: the static models rockstar (bassist) and instrument (bass), and live/bassist-rig.npz with
the joints and skin weights of the author's own Meshy rig. The script adds fingers, twist bones, the bass and its
strap, then plays bass lines written in beats (CLIPS). Every clip has a whole number of beats, so the game can lock
it to the song. Frames: tools/bassist_preview.py.
"""
import json
import math
import random
import sys
from pathlib import Path

import bpy
import numpy as np
from mathutils import Matrix as M, Quaternion as Q, Vector as V
from mathutils.bvhtree import BVHTree

ARGS = sys.argv[sys.argv.index('--') + 1:]
OUT = Path(ARGS[0]).resolve()
BAND = Path(__file__).resolve().parent.parent / 'assets/band'
SIDES = ((-1, 'R'), (1, 'L'))
FINGERS = ('Index', 'Middle', 'Ring', 'Pinky')
FPS = 30

bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
scene.render.fps = FPS


def activate(*objs):
    bpy.ops.object.select_all(action='DESELECT')
    for o in objs:
        o.select_set(True)
    bpy.context.view_layer.objects.active = objs[-1]


def load(name):
    before = set(bpy.data.objects)
    bpy.ops.import_scene.gltf(filepath=str(BAND / (name + '.gltf')))
    group = [o for o in bpy.data.objects if o not in before]
    mesh = next(o for o in group if o.type == 'MESH')
    world = mesh.matrix_world.copy()
    mesh.parent = None
    mesh.matrix_world = world
    activate(mesh)
    bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
    for o in group:
        if o != mesh:
            bpy.data.objects.remove(o)
    return mesh


def smooth(x):
    x = max(0., min(1., x))
    return x * x * (3 - 2 * x)


def euler(x=0, y=0, z=0):
    return Q((0, 0, 1), z) @ Q((0, 1, 0), y) @ Q((1, 0, 0), x)


def frame(x, y):
    x = x.normalized()
    y = (y - x * y.dot(x)).normalized()
    return M((x, y, x.cross(y))).transposed()


def turn(x0, y0, x1, y1):
    return (frame(x1, y1) @ frame(x0, y0).transposed()).to_quaternion()


girl, bass = load('rockstar'), load('instrument')
points = [v.co.copy() for v in girl.data.vertices]
co = np.array(points)

# ---------------------------------------------------------------- skeleton
# The model faces -Y in an A pose, its right hand is on -X. Joints come from the Meshy rig.
data = np.load(BAND / 'live/bassist-rig.npz')
meshy = [str(n) for n in data['names']]
J = {n: V(map(float, p)) for n, p in zip(meshy, data['joints'])}

# Finger joints read off a back view of the right hand (pixels, .25 mm each), then moved to the bone depth.
VIEW = V((-.82617, -.08784, .55654)).normalized()
LOOK = VIEW.to_track_quat('Z', 'Y')
MID = V((-.4684, -.016, -.0105))
JOINTS = {'Index': ((556, 365), (590, 770)), 'Middle': ((466, 358), (486, 805)), 'Ring': ((392, 370), (385, 745)),
          'Pinky': ((322, 388), (284, 640))}
THUMB = ((605, 150), (690, 262), (752, 372), (806, 470))


def pick(px, py, depth):
    p = MID + LOOK @ V(((px - 500) * .00025, (500 - py) * .00025, 0))
    ok, hit, _, _ = girl.ray_cast(p + VIEW * .15, -VIEW, distance=.28)
    if not ok:
        raise ValueError(f'No hand surface at {px}, {py}')
    return hit - VIEW * depth


hand_joints = {}
for f, (k, t) in JOINTS.items():
    at = lambda u: (k[0] + (t[0] - k[0]) * u, k[1] + (t[1] - k[1]) * u)
    hand_joints[f] = [pick(*at(0), .012), pick(*at(.45), .009), pick(*at(.74), .008), pick(*at(.96), .0065)]
hand_joints['Thumb'] = [pick(*p, d) for p, d in zip(THUMB, (.014, .011, .009, .0075))]

bones, parent = {}, {}
rig = bpy.data.objects.new('BassistRig', bpy.data.armatures.new('BassistRig'))
scene.collection.objects.link(rig)
activate(rig)
bpy.ops.object.mode_set(mode='EDIT')


def bone(name, head, tail, up=None):
    e = rig.data.edit_bones.new(name)
    e.head, e.tail = head, tail
    bones[name] = (V(head), V(tail))
    parent[name] = up
    if up:
        e.parent = rig.data.edit_bones[up]


bone('Hips', J['Hips'], J['Spine'])
bone('Spine', J['Spine'], J['Spine1'], 'Hips')
bone('Spine1', J['Spine1'], J['Spine2'], 'Spine')
bone('Spine2', J['Spine2'], J['Neck'], 'Spine1')
bone('Neck', J['Neck'], J['Head'], 'Spine2')
bone('Head', J['Head'], J['HeadTop_End'], 'Neck')
chain, source = {}, {'Hips': 'Hips', 'Spine': 'Spine', 'Spine1': 'Spine1', 'Spine2': 'Spine2', 'Neck': 'Neck', 'Head': 'Head',
                     'headfront': 'Head', 'HeadTop_End': 'Head'}
for s, n in SIDES:
    side = 'Right' if s < 0 else 'Left'
    j = {k: J[side + k] for k in ('Shoulder', 'Arm', 'ForeArm', 'Hand', 'UpLeg', 'Leg', 'Foot', 'ToeBase')}
    chain[n] = {f: [V((p.x * -s, p.y, p.z)) for p in js] for f, js in hand_joints.items()}
    bone('Clavicle' + n, j['Shoulder'], j['Arm'], 'Spine2')
    bone('UpperArm' + n, j['Arm'], j['ForeArm'], 'Clavicle' + n)
    bone('UpperTwist' + n, j['Arm'].lerp(j['ForeArm'], .5), j['ForeArm'], 'UpperArm' + n)
    bone('Forearm' + n, j['ForeArm'], j['Hand'], 'UpperArm' + n)
    bone('ForeTwist' + n, j['ForeArm'].lerp(j['Hand'], .5), j['Hand'], 'Forearm' + n)
    bone('Hand' + n, j['Hand'], (chain[n]['Middle'][0] + chain[n]['Ring'][0]) / 2, 'ForeTwist' + n)
    for f, js in chain[n].items():
        for i in range(3):
            bone(f'{f}{i + 1}{n}', js[i], js[i + 1], f'{f}{i}{n}' if i else 'Hand' + n)
    bone('Thigh' + n, j['UpLeg'], j['Leg'], 'Hips')
    bone('Shin' + n, j['Leg'], j['Foot'], 'Thigh' + n)
    bone('Foot' + n, j['Foot'], j['ToeBase'], 'Shin' + n)
    bone('Toe' + n, j['ToeBase'], j['ToeBase'] + V((s * .02, -.1, 0)), 'Foot' + n)
    source.update({side + 'Shoulder': 'Clavicle' + n, side + 'Arm': 'UpperArm' + n, side + 'ForeArm': 'Forearm' + n, side + 'Hand': 'Hand' + n,
                   side + 'UpLeg': 'Thigh' + n, side + 'Leg': 'Shin' + n, side + 'Foot': 'Foot' + n, side + 'ToeBase': 'Toe' + n})
bone('Bass', (0, -.2, .1), (.2, -.2, .1), 'Hips')
bpy.ops.object.mode_set(mode='OBJECT')

# ---------------------------------------------------------------- weights
names = list(bones)
col = {b: i for i, b in enumerate(names)}
W = np.zeros((len(points), len(names)))
to = np.array([col[source[n]] for n in meshy])
for k in range(4):
    np.add.at(W, (np.arange(len(points)), to[data['index'][:, k]]), data['weight'][:, k] / 255)
W /= W.sum(1, keepdims=True)
ramp = lambda x: np.clip(x, 0, 1) ** 2 * (3 - 2 * np.clip(x, 0, 1))
for s, n in SIDES:
    # The lower halves of the arm carry the twist, so that neither the shoulder nor the elbow is wrung.
    for a, t in (('UpperArm' + n, 'UpperTwist' + n), ('Forearm' + n, 'ForeTwist' + n)):
        p, q = map(np.array, bones[a])
        part = ramp((co - p) @ (q - p) / ((q - p) @ (q - p)))
        W[:, col[t]] = W[:, col[a]] * part
        W[:, col[a]] *= 1 - part


def along(p, js):
    """Distance to a chain of joints and the arc length of the nearest point (negative before the first joint)."""
    best, start = (9., 0.), 0.
    for a, b in zip(js, js[1:]):
        size = (b - a).length
        u = (p - a).dot(b - a) / size ** 2
        if u < 0:
            q, pos = a, start + (u * size if a is js[0] else 0)
        elif u > 1:
            q, pos = b, start + size
        else:
            q, pos = a.lerp(b, u), start + u * size
        best = min(best, ((p - q).length, pos))
        start += size
    return best


# Texture seams split the mesh. Vertices in one place share their neighbours and weights, or the skin would crack.
where = {}
for i, p in enumerate(points):
    where.setdefault(tuple(round(c * 2e4) for c in p), []).append(i)
near = [set() for _ in points]
same = {i: g for g in where.values() for i in g}
for e in girl.data.edges:
    a, b = e.vertices
    for i in same[a]:
        near[i].add(b)
    for i in same[b]:
        near[i].add(a)

hand_verts = []
for s, n in SIDES:
    h = col['Hand' + n]
    wrist = bones['Hand' + n][0]
    for i in np.nonzero(W[:, h] > .02)[0]:
        p, share = points[i], W[i, h]
        close = min((along(p, chain[n][f]), f) for f in FINGERS)
        palm = min(along(p, [wrist, chain[n][f][0]])[0] for f in FINGERS)
        thumb = along(p, chain[n]['Thumb'])
        w = {}

        def spread(f, pos, amount):
            js = chain[n][f]
            a = (js[1] - js[0]).length
            b = a + (js[2] - js[1]).length
            k = [smooth((pos - at) / (2 * e) + .5) for at, e in zip((0, a, b), (.009, .005, .004))]
            for name, part in (('Hand' + n, 1 - k[0]), (f + '1' + n, k[0] - k[1] * k[0]),
                               (f + '2' + n, k[0] * k[1] * (1 - k[2])), (f + '3' + n, k[0] * k[1] * k[2])):
                w[name] = w.get(name, 0) + part * amount

        t = smooth((min(close[0][0], palm) - thumb[0]) / .014 + .5)
        spread('Thumb', thumb[1], t)
        spread(close[1], close[0][1], 1 - t)
        W[i, h] = 0
        for name, part in w.items():
            W[i, col[name]] += part * share
        hand_verts.append(i)
for _ in range(3):
    fresh = {i: .5 * W[i] + .5 * W[list(near[i])].mean(0) for i in hand_verts if near[i]}
    for i, w in fresh.items():
        W[i] = w
for g in where.values():
    if len(g) > 1:
        W[g] = W[g].mean(0)
# The game uses four bones per vertex. Cut the rest gradually, so that neighbours keep similar sets.
print('weight beyond four bones', np.sort(W, 1)[:, :-4].sum(1).max().round(3))
for left in (.5, .25, 0):
    fifth = np.sort(W, 1)[:, -5:-4]
    W = np.maximum(W - fifth * (1 - left), 0)
    W /= W.sum(1, keepdims=True)


def bind(o, weights):
    for b in names:
        o.vertex_groups.new(name=b)
    for b, c in col.items():
        for i in np.nonzero(weights[:, c] > .002)[0]:
            o.vertex_groups[b].add([int(i)], float(weights[i, c]), 'REPLACE')
    o.modifiers.new('rig', 'ARMATURE').object = rig
    o.parent = rig


bind(girl, W)

# ---------------------------------------------------------------- bass
SC = .625            # size of the bass against the model
NUT, SCALE = .5985, 1.395
STRINGS = ((-.038, -.052), (-.021, -.022), (-.004, .004), (.013, .031))  # x at the nut and at the bridge, E A D G
HANG = V((-.105, -.168, .125))  # where the bass body hangs in the rest pose
HOOK = V((0, .056, -.52))       # the point of the back that hangs there


def fret(n):
    return NUT - SCALE * (1 - 2 ** (-n / 12))


def string(s, z):
    """Point on string s (0 = E, may be fractional) at height z of the bass, in its own metres."""
    k = max(0, min(2, int(s)))
    u = (NUT - z) / 1.395
    x = [a + (b - a) * u for a, b in STRINGS]
    return V((x[k] + (x[k + 1] - x[k]) * (s - k), -.044 - .0145 * u, z))


def bass_axes(raise_, push, tip):
    """Rotation of the bass: neck elevation, headstock forward, face tipped up (radians)."""
    neck = V((math.cos(raise_) * math.cos(push), -math.cos(raise_) * math.sin(push), math.sin(raise_)))
    face = V((0, -math.cos(tip), math.sin(tip)))
    face = (face - neck * face.dot(neck)).normalized()
    over = face.cross(neck) * -1
    if over.z < 0:
        over = -over
    return M((-over, -face, neck)).transposed()


# The bass bone starts where the mesh of the bass lies in the rest pose.
STRAPPED = dict(raise_=math.radians(32), push=math.radians(5), tip=math.radians(10))
X0 = bass_axes(**STRAPPED)
START = HANG - X0 @ (HOOK * SC)
activate(rig)
bpy.ops.object.mode_set(mode='EDIT')
e = rig.data.edit_bones['Bass']
e.head, e.tail = START, START + X0.col[2] * .2
bpy.ops.object.mode_set(mode='OBJECT')
bones['Bass'] = (START, START + X0.col[2] * .2)


# ---------------------------------------------------------------- hands
def limb(a, b, size):
    return max(-1., min(1., (a * a + size * size - b * b) / (2 * a * size)))


def length(b):
    return (bones[b][1] - bones[b][0]).length


hand = {}
for s, n in SIDES:
    wrist = bones['Hand' + n][0]
    F = frame(bones['Hand' + n][1] - wrist, V((s * VIEW.x, -VIEW.y, -VIEW.z)))
    Fi = F.transposed()
    loc = {f: [Fi @ (p - wrist) for p in js] for f, js in chain[n].items()}
    hand[n] = dict(F=F, loc=loc, size={f: [(q[i + 1] - q[i]).length for i in range(3)] for f, q in loc.items()},
                   rest={f: [(q[i + 1] - q[i]).normalized() for i in range(3)] for f, q in loc.items()}, mid=(loc['Middle'][0] + loc['Index'][0]) / 2)


def finger(n, f, a):
    """Directions of the phalanges and the tip in the hand frame. a = spread, three bends."""
    h = hand[n]
    p, dirs, total = h['loc'][f][0].copy(), [], 0
    if f == 'Thumb':
        rot = euler(a[0], a[1], a[2])
        d1 = rot @ h['rest'][f][0]
        hinge = rot @ h['rest'][f][0].cross(V((0, 1, 0))).normalized()
        for i in range(3):
            d = Q(hinge, a[3] * i * .5) @ (rot @ h['rest'][f][i])
            dirs.append(d)
            p = p + d * h['size'][f][i]
        return dirs, p
    for i in range(3):
        total += a[1 + i]
        d = V((math.cos(total) * math.cos(a[0]), math.sin(total), math.cos(total) * math.sin(a[0])))
        dirs.append(d)
        p = p + d * h['size'][f][i]
    return dirs, p


def reach(n, f, goal, like, last=None):
    """Bends that bring the fingertip to a point of the hand frame, close to a natural hand (damped least squares)."""
    x = np.array(like, float)
    soft = np.array((.25, .5, .45, .4) if f != 'Thumb' else (.35, .35, .35, .4))

    def residual(x):
        dirs, p = finger(n, f, x)
        r = [*((p - goal) / .0007), *((x - like) / soft)]
        if f == 'Thumb':
            r.append(min(0, x[3]) / .03)
            if n == 'L':
                # The neck of the bass is solid: the thumb goes round it.
                q = hand[n]['loc'][f][0].copy()
                for i in range(3):
                    for u in (.33, .67, 1):
                        a = NECK_AT + LEAN[n] @ (q + dirs[i] * hand[n]['size'][f][i] * u)
                        r.append(max(0, min(EDGE + .010 - a.x, .005 + .009 - a.y)) / .0012)
                    q += dirs[i] * hand[n]['size'][f][i]
        else:
            r += [(x[3] - .62 * x[2]) / .12, min(0, x[2] - .12) / .02, min(0, x[3] - .03) / .02, max(0, x[2] - 1.75) / .05]
            if last is not None:
                r.append((1 - dirs[2].dot(last)) / .35)
        return np.array(r)
    lam, r = 1e-2, residual(x)
    for _ in range(40):
        jac = np.stack([(residual(x + d) - r) / 1e-4 for d in np.eye(4) * 1e-4], 1)
        step = np.linalg.solve(jac.T @ jac + lam * np.diag((jac * jac).sum(0) + 1e-6), -jac.T @ r)
        new = residual(x + step)
        if new @ new < r @ r:
            x, r, lam = x + step, new, lam * .4
        else:
            lam *= 4
        if lam > 1e6:
            break
    return x, (finger(n, f, x)[1] - goal).length


# Hand frames in the axes of the bass: along the neck, over (towards her face), out of the front.
def basis(neck, over, face):
    return V((-over, -face, neck))


GRIP = {'L': dict(tilt=16, yaw=10), 'R': dict(tilt=35, yaw=17)}


def hand_axes(n, dyaw=0, dtilt=0):
    g = GRIP[n]
    tilt, yaw = math.radians(g['tilt'] + dtilt), math.radians(g['yaw'] + dyaw)
    if n == 'L':
        hd, palm = basis(0, math.sin(tilt), math.cos(tilt)), basis(0, math.cos(tilt), -math.sin(tilt))
    else:
        hd, palm = basis(0, -math.cos(tilt), math.sin(tilt)), basis(0, -math.sin(tilt), -math.cos(tilt))
    neck = basis(1, 0, 0)
    hd = hd * math.cos(yaw) + neck * math.sin(yaw)
    return frame(hd, palm)


LEAN = {'L': hand_axes('L'), 'R': hand_axes('R')}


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
EDGE = .031 * SC
NECK_AT = V()
poses, worst = {}, {}
LIKE = {'L': (0, .75, .85, .5), 'R': (0, .55, .7, .4)}


def solve(key, n, f, s, z, tip, like=None, last=None):
    """tip: point in the metres of the scaled bass."""
    goal = LEAN[n].transposed() @ (tip - wrist_of(n, s, z))
    a, err = reach(n, f, goal, like if like is not None else LIKE[n], LEAN[n].transposed() @ last if last else None)
    poses[key] = a
    worst[key] = err
    return a


# Left hand: each finger has its own place along the neck, pressed on or held over every string.
STEP = (.030, .004, -.024, -.050)  # from the middle of the hand, index towards the nut
PAD = .0075
HOME = fret(5)
for i, f in enumerate(FINGERS):
    for s in range(4):
        z = HOME + STEP[i] / SC
        p = string(s, z) * SC
        press = solve(('L', f, s, 1), 'L', f, s, HOME, p + basis(0, 0, PAD), last=basis(0, .35, -1).normalized())
        solve(('L', f, s, 0), 'L', f, s, HOME, p + basis(.001, -.002, PAD + .015 + .003 * i), like=press * (1, .85, .9, .9))
for s in range(4):
    NECK_AT = wrist_of('L', s, HOME)
    p = string(2.2, HOME + .012 / SC) * SC
    solve(('L', 'Thumb', s, 0), 'L', 'Thumb', s, HOME, V((p.x, .008 * SC + .009, p.z)), like=(0, 0, 0, .2))
# Right hand: index and middle finger pull the strings in turn, the thumb rests on the pickup.
for i, f in enumerate(FINGERS):
    for s in range(4):
        z = PLUCK + (.011, -.011, -.03, -.045)[i] / SC
        p = string(s, z) * SC
        if i < 2:
            solve(('R', f, s, 'touch'), 'R', f, s, PLUCK, p + basis(0, -.004, .0045))
            like = poses['R', f, s, 'touch']
            solve(('R', f, s, 'pull'), 'R', f, s, PLUCK, p + basis(0, .0125, .0050), like=like * (1, 1.05, 1.25, 1.2))
            solve(('R', f, s, 'away'), 'R', f, s, PLUCK, p + basis(0, -.013, .0145), like=like * (1, .85, .8, .8))
        else:
            solve(('R', f, s, 'away'), 'R', f, s, PLUCK, p + basis(0, -.022 + .006 * (i - 2), .020 + .003 * i))
for s in range(4):
    solve(('R', 'Thumb', s, 'away'), 'R', 'Thumb', s, PLUCK, V((-.066 * SC + .004 * s, -.066 * SC, (-.50) * SC)), like=(0, 0, 0, .2))
bad = sorted(((round(e * 1000, 1), k) for k, e in worst.items()), key=lambda x: -x[0])[:8]
print('fingertips, worst mm:', bad)


# ---------------------------------------------------------------- bass lines
def keys_at(keys, b, beats):
    """keys: sorted (beat, vector). Smooth steps between them, looped."""
    b %= beats
    i = max((k for k in range(len(keys)) if keys[k][0] <= b), default=-1)
    a = keys[i] if i >= 0 else (keys[-1][0] - beats, keys[-1][1])
    c = keys[i + 1] if i + 1 < len(keys) else (keys[0][0] + beats, keys[0][1])
    u = smooth((b - a[0]) / max(1e-6, c[0] - a[0]))
    return a[1] * (1 - u) + c[1] * u


def tidy(keys, beats):
    out = []
    for t, v in sorted(((t % beats, v) for t, v in keys), key=lambda k: k[0]):
        if out and t - out[-1][0] < 1e-3:
            out[-1] = (t, v)
        else:
            out.append((t, v))
    return out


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
        R[hit] += [(t - quick * 1.6, poses['R', hit, s, 'away']), (t - quick * .35, poses['R', hit, s, 'touch']), (t + quick * .35, poses['R', hit, s, 'pull']),
                   (t + quick * 1.6, poses['R', hit, nxt[1], 'away'])]
        for k in FINGERS[2:]:
            R[k].append((t, poses['R', k, s, 'away']))
    for d in (L, R):
        for f in d:
            d[f] = tidy(d[f], beats)
    # A finger may be asked for twice within a few hundredths of a beat. Press and pull win.
    return L, R, tidy(place, beats), tidy(over_r, beats)


# ---------------------------------------------------------------- body
FEET = {n: bones['Toe' + n][0].copy() for n in 'LR'}


def pose(st):
    D, P = {}, {}

    def put(n, d, pos=None):
        p = parent[n]
        D[n] = d
        P[n] = pos if pos is not None else P[p] + D[p] @ (bones[n][0] - bones[p][0])
        return d

    hips = put('Hips', euler(st['hip_x'], st['hip_y'], st['hip_z']), bones['Hips'][0] + V((st['x'], st['y'], st['z'])))
    each = lambda k: euler(st['lean'] * k, st['side'] * k, st['twist'] * k)
    put('Spine', hips @ each(.3))
    put('Spine1', D['Spine'] @ each(.35))
    put('Spine2', D['Spine1'] @ each(.35))
    put('Neck', D['Spine2'] @ euler(st['nod'] * .4, st['tilt'] * .4, st['look'] * .4))
    put('Head', D['Neck'] @ euler(st['nod'] * .6, st['tilt'] * .6, st['look'] * .6))

    # The bass rests on the hips and hangs from the shoulder.
    carry = D['Hips'].slerp(D['Spine2'], .5)
    X = carry.to_matrix() @ bass_axes(st['neck'], st['push'], st['tip'])
    anchor = P['Spine'] + D['Hips'].slerp(D['Spine'], .5) @ (HANG - bones['Spine'][0]) + V((0, -st['out'], 0))
    origin = anchor - X @ (HOOK * SC)
    st['X'], st['origin'] = X, origin
    D['Bass'], P['Bass'] = (X @ X0.transposed()).to_quaternion(), origin

    st['wrist'], st['short'], st['roll'] = {}, 0, {}
    ahead = V((0, -1, 0))
    for s, n in SIDES:
        h = hand[n]
        where_, turn_ = st[n]['wrist'], st[n].get('turn', Q())
        R = X @ LEAN[n] @ turn_.to_matrix()
        wr = origin + X @ where_
        hd = (R @ h['F'].transposed()).to_quaternion()
        r0 = (bones['UpperArm' + n][1] - bones['UpperArm' + n][0]).normalized()
        r1 = (bones['Forearm' + n][1] - bones['Forearm' + n][0]).normalized()
        A, B = length('UpperArm' + n), length('Forearm' + n)
        girdle = Q()
        for _ in range(3):
            put('Clavicle' + n, girdle @ D['Spine2'])
            sh = P['Clavicle' + n] + D['Clavicle' + n] @ (bones['UpperArm' + n][0] - bones['Clavicle' + n][0])
            d = wr - sh
            size, most = d.length, (A + B) * .985
            if size > most:
                st['short'] = max(st['short'], size - most)
                size = most
            u, c = d.normalized(), limb(A, B, size)
            hint = D['Spine2'] @ V(st[n]['elbow'])
            hint = (hint - u * hint.dot(u)).normalized()
            el = sh + u * A * c + hint * A * math.sqrt(1 - c * c)
            up = (el - sh).normalized()
            girdle = Q().slerp((D['Spine2'] @ r0).rotation_difference(up), .22)
        wr = sh + u * size
        fo = (wr - el).normalized()
        hinge = up.cross(fo)
        full = turn(r0, r0.cross(ahead), up, hinge)
        swing = (D['Clavicle' + n] @ r0).rotation_difference(up) @ D['Clavicle' + n]
        st['roll'][n] = math.degrees(min(swing.rotation_difference(full).angle, 2 * math.pi - swing.rotation_difference(full).angle))
        put('UpperArm' + n, swing.slerp(full, .3))
        put('UpperTwist' + n, full)
        bend = turn(r1, r1.cross(ahead), fo, hinge)
        rest_palm = h['F'].col[1]
        palm = turn(r1, rest_palm, fo, hd @ rest_palm)
        put('Forearm' + n, bend.slerp(palm, .2))
        put('ForeTwist' + n, bend.slerp(palm, .8))
        put('Hand' + n, hd)
        st['wrist'][n] = math.degrees((hd @ h['F'].col[0]).angle(fo))
        for f in (*FINGERS, 'Thumb'):
            dirs, _ = finger(n, f, st[n][f])
            for i, d in enumerate(dirs):
                put(f'{f}{i + 1}{n}', hd @ (h['F'] @ h['rest'][f][i]).rotation_difference(h['F'] @ d))

        # Feet stay on the floor: the ball of the foot leads, the heel may rise.
        ball, yaw, heel = st['foot' + n]
        flat = euler(0, 0, yaw)
        foot = flat @ euler(-heel, 0, 0).inverted()
        ankle = ball + foot @ (bones['Foot' + n][0] - FEET[n])
        hp = P['Hips'] + D['Hips'] @ (bones['Thigh' + n][0] - bones['Hips'][0])
        A, B = length('Thigh' + n), length('Shin' + n)
        d = ankle - hp
        st['leg'] = max(st.get('leg', 0), d.length / (A + B))
        size = min(d.length, (A + B) * .9985)
        u, c = d.normalized(), limb(A, B, size)
        hint = euler(0, 0, yaw * .8 + st['hip_z'] * .3) @ V((s * .10, -1, .1))
        hint = (hint - u * hint.dot(u)).normalized()
        kn = hp + u * A * c + hint * A * math.sqrt(max(0, 1 - c * c))
        up, lo = (kn - hp).normalized(), (ankle - kn).normalized()
        r0 = (bones['Thigh' + n][1] - bones['Thigh' + n][0]).normalized()
        r1 = (bones['Shin' + n][1] - bones['Shin' + n][0]).normalized()
        back = V((0, 1, 0))
        axis = euler(0, 0, yaw * .8 + st['hip_z'] * .3) @ V((1, 0, 0))
        put('Thigh' + n, turn(r0, r0.cross(back), up, axis))
        put('Shin' + n, turn(r1, r1.cross(back), lo, axis))
        put('Foot' + n, foot)
        put('Toe' + n, foot.slerp(flat, .8))
    return D, P


REST = {b: rig.data.bones[b].matrix_local.copy() for b in bones}
for b in rig.pose.bones:
    b.rotation_mode = 'QUATERNION'
rig.animation_data_create()


def world(name, D, P):
    return M.Translation(P[name]) @ D[name].to_matrix().to_4x4() @ REST[name].to_3x3().to_4x4()


def local_key(name, D, P):
    p = parent[name]
    if not p:
        return REST[name].inverted() @ world(name, D, P)
    return (REST[p].inverted() @ REST[name]).inverted() @ world(p, D, P).inverted() @ world(name, D, P)


def steps(moves, beats, n):
    """moves: (beat, x, y, yaw) landing places of a foot. Returns ball position, yaw and lift at a beat."""
    moves = sorted(moves)

    def at(b):
        b %= beats
        i = max((k for k in range(len(moves)) if moves[k][0] <= b), default=-1)
        a = moves[i]
        c = moves[(i + 1) % len(moves)]
        land = (c[0] - b) % beats
        u = 1 - land / .62 if land < .62 and a[1:] != c[1:] else 0
        k = smooth(u)
        x, y, yaw = (a[j] + (c[j] - a[j]) * k for j in (1, 2, 3))
        return V((x, y, FEET[n].z + .055 * math.sin(math.pi * u) ** 1.3)), yaw, .32 * math.sin(math.pi * min(1, u * 1.35)) if u < .74 else 0
    return at


report = {}


def clip(name, bpm, beats, per_beat, notes, body, feet):
    quick = .07 * bpm / 60
    L, R, place, over = line(notes, beats, quick)
    foot = {n: steps(feet[n], beats, n) for n in 'LR'}

    def state(b):
        st = dict(hip_x=0, hip_y=0, hip_z=0, x=0, y=0, z=-.02, lean=0, side=0, twist=0, nod=0, tilt=0, look=0,
                  neck=STRAPPED['raise_'], push=STRAPPED['push'], tip=STRAPPED['tip'], out=0, heelL=0, heelR=0)
        for k, v in body(b).items():
            st[k] += v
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
        st['L'], st['R'] = left, right
        for n in 'LR':
            ball, yaw, heel = foot[n](b)
            st['foot' + n] = (ball, yaw, heel + max(0, st['heel' + n]))
        return st

    action = bpy.data.actions.new(name)
    action.use_fake_user = True
    rig.animation_data.action = action
    before, wrists, short, rolls, legs, tips = {}, {'L': [], 'R': []}, 0, {'L': [], 'R': []}, 0, []
    for i in range(round(beats * per_beat) + 1):
        b = i / per_beat
        st = state(b)
        D, P = pose(st)
        for n in 'LR':
            wrists[n].append(st['wrist'][n])
            rolls[n].append(st['roll'][n])
        short, legs = max(short, st['short']), max(legs, st['leg'])
        for t, s, home, f, _ in notes:
            if abs(t - b) < 1e-4:
                _, tip = finger('L', FINGERS[f], st['L'][FINGERS[f]])
                p = st['L']['wrist'] + LEAN['L'] @ tip
                q = string(s, p.z / SC) * SC + basis(0, 0, PAD)
                tips.append((p - q).length)
        at = i / per_beat * 60 / bpm * FPS
        for n in bones:
            key = local_key(n, D, P)
            q = key.to_quaternion()
            if n in before and before[n].dot(q) < 0:
                q.negate()
            before[n] = q
            pb = rig.pose.bones[n]
            pb.rotation_quaternion = q
            pb.keyframe_insert('rotation_quaternion', frame=at)
            if n in ('Hips', 'Bass'):
                pb.location = key.to_translation()
                pb.keyframe_insert('location', frame=at)
    print(f"{name}: {len(notes)} notes, fingertip off the string {max(tips) * 1000:.1f} mm, wrist L {np.median(wrists['L']):.0f}/{max(wrists['L']):.0f} R {np.median(wrists['R']):.0f}/{max(wrists['R']):.0f} deg,"
          f" arm roll L {max(rolls['L']):.0f} R {max(rolls['R']):.0f}, arm short {short * 100:.1f} cm, leg stretch {legs:.3f}")
    report[name] = dict(bpm=bpm, beats=beats)
    return action


w = 2 * math.pi
sin, cos = math.sin, math.cos


def bump(x, wide=.18):
    """1 on the beat, softly falling around it."""
    x = (x + .5) % 1 - .5
    return math.exp(-(x / wide) ** 2)


def shift(b, period, hold=.62):
    """-1..1: weight on one leg, a calm move to the other one."""
    x = sin(w * b / period)
    return math.tanh(x / (1 - hold) * .8) / math.tanh(1 / (1 - hold) * .8)


def idle_body(b):
    breath = sin(w * b / 4)
    side = shift(b - 1, 16, .55)
    look = shift(b + 3, 16, .7)
    return dict(x=.048 * side, y=.008 * sin(w * b / 8), z=-.006 - .002 * breath, hip_y=-.055 * side, hip_z=.05 * side + .03 * sin(w * b / 8), side=.075 * side,
                twist=-.06 * side, lean=.03 + .014 * breath, nod=.10 + .05 * sin(w * b / 8 + 1) + .02 * breath, look=.24 * look, tilt=.06 * sin(w * b / 8),
                neck=math.radians(-9 + 1.5 * breath), heelR=.03 * max(0, side), push=.02)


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
WIDE = {'L': [(0, .205, -.075, .20)], 'R': [(0, -.185, -.105, -.16)]}

actions = [
    clip('idle', 60, 16, 12, [(0, 0, 5, 0, 5), (8, 1, 5, 2, 5)], idle_body, {'L': [(0, .165, -.10, .16)], 'R': [(0, -.16, -.085, -.10)]}),
    clip('slow', 92, 32, 16, riff([(A, ROOTS), (A, WALK), (G, ROOTS), (G, OCTAVE), (C, ROOTS), (C, WALK), (D_, ROOTS), (E, WALK)], 32), slow_body,
         {'L': [(0, .205, -.075, .20), (15, .185, -.13, .16), (31, .205, -.075, .20)], 'R': [(0, -.185, -.105, -.16), (11, -.21, -.06, -.22), (27, -.185, -.105, -.16)]}),
    clip('fast', 150, 32, 12, riff([(A, DRIVE), (A, JUMP), (G, DRIVE), (G, FILL), (C, DRIVE), (C, DRIVE), (D_, DRIVE), (E, FILL)], 32), fast_body,
         {'L': [(0, .25, -.06, .26), (7, .215, -.14, .18), (15, .25, -.06, .26), (23, .27, -.10, .30), (31, .25, -.06, .26)],
          'R': [(0, -.225, -.09, -.20), (5, -.25, -.03, -.28), (13, -.225, -.09, -.20), (21, -.20, -.13, -.14), (29, -.225, -.09, -.20)]}),
    clip('headbang', 126, 16, 14, riff([(E, DRIVE), (E, JUMP), (G, DRIVE), (A, JUMP)], 16), sway_body, {'L': [(0, .27, -.10, .28)], 'R': [(0, -.25, -.03, -.26)]}),
]

# ---------------------------------------------------------------- strap, joins and export
rig.animation_data.action = None
for b in rig.pose.bones:
    b.matrix_basis = M()
bpy.context.view_layer.update()

bass_rest = M.Translation(START) @ X0.to_4x4() @ M.Scale(SC, 4)
tree = BVHTree.FromPolygons(points, [tuple(p.vertices) for p in girl.data.polygons])


def skin(origin, way):
    """Innermost surface seen from inside the body, so that the strap runs under the hair."""
    hit, _, _, _ = tree.ray_cast(V(origin), V(way).normalized())
    return hit + V(way).normalized() * .009


def pin(x, y, z):
    return bass_rest @ V((x, y, z))


top, end = pin(-.183, .015, .020), pin(0, .015, -.955)
route = [top, skin((.10, .03, .43), (.12, -1, 0)), skin((.115, .03, .52), (.05, -1, .25)), skin((.115, .03, .50), (0, -.35, 1)), skin((.112, .03, .50), (0, .5, 1)),
         skin((.09, .03, .47), (0, 1, .1)), skin((.03, .03, .36), (0, 1, 0)), skin((-.04, .03, .25), (-.1, 1, 0)), skin((-.05, .02, .15), (-1, .75, 0)), skin((-.05, .02, .09), (-1, 0, 0)), end]


def curve(p, count):
    q = [p[0] * 2 - p[1], *p, p[-1] * 2 - p[-2]]
    out = []
    for i in range(count + 1):
        u = i / count * (len(p) - 1)
        k = min(int(u), len(p) - 2)
        t, (a, b, c, d) = u - k, q[k:k + 4]
        out.append(((b * 2) + (c - a) * t + (a * 2 - b * 5 + c * 4 - d) * t ** 2 + (b * 3 - a - c * 3 + d) * t ** 3) * .5)
    return out


path = curve(route, 60)
verts, faces, uv = [], [], []
for i, p in enumerate(path):
    along_ = (path[min(i + 1, 60)] - path[max(i - 1, 0)]).normalized()
    mid = V((.02, .03, p.z - .05))
    out = p - mid
    out = (out - along_ * out.dot(along_)).normalized()
    across = along_.cross(out).normalized()
    wide = .0175 * (.45 + .55 * smooth(min(i, 60 - i) / 5))
    for k, (a, o) in enumerate(((-1, 0), (-1, .0035), (1, .0035), (1, 0))):
        verts.append(p + across * wide * a + out * o)
        uv.append((k / 3, i / 6))
    if i:
        for k in range(4):
            a, b = (i - 1) * 4 + k, (i - 1) * 4 + (k + 1) % 4
            faces.append((a, b, b + 4, a + 4))
mesh = bpy.data.meshes.new('Strap')
mesh.from_pydata(verts, [], faces)
mesh.update()
strap = bpy.data.objects.new('Strap', mesh)
scene.collection.objects.link(strap)
leather = bpy.data.materials.new('Strap')
leather.use_nodes = True
shade = next(n for n in leather.node_tree.nodes if n.type == 'BSDF_PRINCIPLED')
shade.inputs['Base Color'].default_value = (.022, .019, .021, 1)
leather.diffuse_color = (.06, .05, .055, 1)
shade.inputs['Roughness'].default_value = .55
mesh.materials.append(leather)
SW = np.zeros((len(verts), len(names)))
levels = [(b, bones[b][0].lerp(bones[b][1], .5).z) for b in ('Hips', 'Spine', 'Spine1', 'Spine2')]
for i, p in enumerate(verts):
    k = i // 4
    held = max(1 - smooth(k / 7), 1 - smooth((60 - k) / 9))
    for (a, za), (b, zb) in zip(levels, levels[1:]):
        if za <= p.z <= zb:
            u = smooth((p.z - za) / (zb - za))
            SW[i, col[a]], SW[i, col[b]] = 1 - u, u
    if not SW[i].any():
        SW[i, col['Spine2' if p.z > levels[-1][1] else 'Hips']] = 1
    SW[i] *= 1 - held
    SW[i, col['Bass']] += held
bind(strap, SW)

bass.data.transform(bass_rest)
BW = np.zeros((len(bass.data.vertices), len(names)))
BW[:, col['Bass']] = 1
bind(bass, BW)
girl.name, bass.name = 'Bassist', 'BassGuitar'

# Feet at zero, so that the game only has to put her on the stage.
rig.matrix_world = M.Translation((0, 0, .951))
if len(ARGS) > 1:
    bpy.ops.wm.save_as_mainfile(filepath=str(Path(ARGS[1]).resolve()))
for a in actions:
    t = rig.animation_data.nla_tracks.new()
    t.name = a.name
    t.strips.new(a.name, 0, a)
activate(girl, bass, strap, rig)
OUT.parent.mkdir(parents=True, exist_ok=True)
bpy.ops.export_scene.gltf(filepath=str(OUT), use_selection=True, export_image_format='AUTO',
                          export_animation_mode='NLA_TRACKS', export_force_sampling=True, export_optimize_animation_size=True, export_extras=False)
print('CLIPS', json.dumps(report))
