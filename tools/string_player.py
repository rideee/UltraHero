# SPDX-License-Identifier: GPL-3.0-or-later
"""Shared part of tools/bassist.py and tools/guitarist.py (run those, not this file).

A player script registers its settings as the module `player`, then imports everything from here: loading the static
model, skeleton and weights from the author's Meshy rig, fingers and twist bones, the instrument, the finger solver,
arms and legs, clips written in beats, strap and export.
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

import player as cfg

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


girl, bass = load(cfg.BODY), load(cfg.INSTRUMENT)
bass.data.transform(M.Rotation(cfg.LAID, 4, 'X'))  # neck up, strings to the front
points = [v.co.copy() for v in girl.data.vertices]
co = np.array(points)

# ---------------------------------------------------------------- skeleton
# The model faces -Y in an A pose, its right hand is on -X. Joints come from the Meshy rig.
data = np.load(BAND / 'live' / cfg.RIG)
meshy = [str(n) for n in data['names']]
J = {n: V(map(float, p)) for n, p in zip(meshy, data['joints'])}

# Finger joints read off a back view of the right hand (pixels, .25 mm each), then moved to the bone depth.
VIEW = V(cfg.VIEW).normalized()
LOOK = VIEW.to_track_quat('Z', 'Y')


def pick(s, px, py, depth):
    """Joint under a pixel of the hand view. The hands are not quite mirrored, so a miss looks around for the skin."""
    flip = lambda v: V((v.x * -s, v.y, v.z))
    for far in range(0, 45, 4):
        for k in range(12 if far else 1):
            x, y = px + far * math.cos(k * math.pi / 6), py + far * math.sin(k * math.pi / 6)
            p = V(cfg.MID['R' if s < 0 else 'L']) + flip(LOOK @ V(((x - 500) * .00025, (500 - y) * .00025, 0)))
            ok, hit, _, _ = girl.ray_cast(p + flip(VIEW) * .15, -flip(VIEW), distance=.19)
            if ok:
                return hit - flip(VIEW) * depth
    raise ValueError(f'No hand surface at {px}, {py}')


def hand_joints(s):
    out = {}
    for f, (k, t) in cfg.JOINTS.items():
        at = lambda u: (k[0] + (t[0] - k[0]) * u, k[1] + (t[1] - k[1]) * u)
        out[f] = [pick(s, *at(0), .012), pick(s, *at(.45), .009), pick(s, *at(.74), .008), pick(s, *at(.96), .0065)]
    out['Thumb'] = [pick(s, *p, d) for p, d in zip(cfg.THUMB, (.014, .011, .009, .0075))]
    return out



bones, parent = {}, {}
rig = bpy.data.objects.new(cfg.NAME + 'Rig', bpy.data.armatures.new(cfg.NAME + 'Rig'))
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
    chain[n] = hand_joints(s)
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

# ---------------------------------------------------------------- instrument (bone 'Bass' for both players)
SC, NUT, SCALE, STRINGS, STRAPPED = cfg.SC, cfg.NUT, cfg.SCALE, cfg.STRINGS, cfg.STRAPPED
HANG, HOOK = V(cfg.HANG), V(cfg.HOOK)


def fret(n):
    return NUT - SCALE * (1 - 2 ** (-n / 12))


def string(s, z):
    """Point on string s (0 = low E, may be fractional) at height z of the instrument, in its own metres."""
    k = max(0, min(len(STRINGS) - 2, int(s)))
    u = (NUT - z) / SCALE
    x = [a + (b - a) * u for a, b in STRINGS]
    return V((x[k] + (x[k + 1] - x[k]) * (s - k), cfg.HIGH[0] + cfg.HIGH[1] * u, z))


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


# How far a knuckle turns sideways without looking broken (radians). The knuckle hardly bends backwards.
SPREAD = {'Index': .20, 'Middle': .14, 'Ring': .17, 'Pinky': .30}


def reach(n, f, goal, like, last=None, rest=None, along=.0007):
    """Bends that bring the fingertip to a point of the hand frame, close to a natural hand (damped least squares)."""
    x = np.array(like, float)
    soft = np.array((.25, .5, .45, .4) if f != 'Thumb' else (.35, .35, .35, .4))

    def residual(x):
        dirs, p = finger(n, f, x)
        # along: how exact the place along the string is. The string itself always has to be met.
        off = LEAN[n] @ (p - goal)
        r = [off.x / .0007, off.y / .0007, off.z / along, *((x - like) / soft)]
        if rest is not None:
            # A resting thumb keeps its shape. Only its height over the bass matters, the place along the body is free.
            r = [off.x / .012, off.y / .0007, off.z / .012, *((x - like) / rest)]
        if f == 'Thumb':
            r.append(min(0, x[3]) / .03)
            if n == 'L':
                # The neck of the bass is solid: the thumb goes round it.
                q = hand[n]['loc'][f][0].copy()
                for i in range(3):
                    for u in (.33, .67, 1):
                        a = NECK['at'] + LEAN[n] @ (q + dirs[i] * hand[n]['size'][f][i] * u)
                        r.append(max(0, min(cfg.EDGE + .010 - a.x, cfg.NECK_BACK + .009 - a.y)) / .0012)
                    q += dirs[i] * hand[n]['size'][f][i]
        else:
            r += [max(0, abs(x[0]) - SPREAD[f]) / .012, min(0, x[1] + .12) / .02, (x[3] - .62 * x[2]) / .12, min(0, x[2] - .12) / .02, min(0, x[3] - .03) / .02, max(0, x[2] - 1.75) / .05, max(0, x[3] - 1.2) / .05]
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


GRIP = cfg.GRIP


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


poses, worst = {}, {}
slid = {}  # how far a fingertip lies from its place along the string
LIKE = {'L': (0, .75, .85, .5), 'R': (0, .55, .7, .4)}
NECK = {'at': V()}  # wrist against the instrument while a thumb is solved


def solve(key, n, f, wrist, tip, like=None, last=None, rest=None, along=.0007):
    """wrist, tip: points in the metres of the scaled instrument."""
    goal = LEAN[n].transposed() @ (tip - wrist)
    a, err = reach(n, f, goal, like if like is not None else LIKE[n], LEAN[n].transposed() @ last if last else None, rest, along)
    off = LEAN[n] @ (finger(n, f, a)[1] - goal)
    slid[key] = off.z
    err = math.hypot(off.x, off.y) if along > .001 else err
    poses[key] = a
    worst[key] = err
    return a


# ---------------------------------------------------------------- lines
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

    st['wrist'], st['short'], st['roll'] = {}, {'L': 0, 'R': 0}, {}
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
                st['short'][n] = max(st['short'][n], size - most)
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


def clip(name, bpm, beats, per_beat, played, body, feet):
    """played: (function beat -> left and right hand, touches (beat, finger, string)) of the player's own line."""
    hands_at, touches = played
    foot = {n: steps(feet[n], beats, n) for n in 'LR'}

    def state(b):
        st = dict(hip_x=0, hip_y=0, hip_z=0, x=0, y=0, z=-.02, lean=0, side=0, twist=0, nod=0, tilt=0, look=0,
                  neck=STRAPPED['raise_'], push=STRAPPED['push'], tip=STRAPPED['tip'], out=0, heelL=0, heelR=0)
        for k, v in body(b).items():
            st[k] += v
        st['L'], st['R'] = hands_at(b)
        for n in 'LR':
            ball, yaw, heel = foot[n](b)
            st['foot' + n] = (ball, yaw, heel + max(0, st['heel' + n]))
        return st

    action = bpy.data.actions.new(name)
    action.use_fake_user = True
    rig.animation_data.action = action
    before, wrists, short, rolls, legs, tips = {}, {'L': [], 'R': []}, {'L': 0, 'R': 0}, {'L': [], 'R': []}, 0, []
    for i in range(round(beats * per_beat) + 1):
        b = i / per_beat
        st = state(b)
        D, P = pose(st)
        for n in 'LR':
            wrists[n].append(st['wrist'][n])
            rolls[n].append(st['roll'][n])
            short[n] = max(short[n], st['short'][n])
        legs = max(legs, st['leg'])
        for t, f, s in touches:
            if abs(t - b) < 1e-4:
                _, tip = finger('L', f, st['L'][f])
                p = st['L']['wrist'] + LEAN['L'] @ st['L'].get('turn', Q()).to_matrix() @ tip
                tips.append((p - string(s, p.z / SC) * SC - basis(0, 0, cfg.PAD)).length)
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
    print(f"{name}: {len(touches)} notes, fingertip off the string {max(tips) * 1000:.1f} mm, wrist L {np.median(wrists['L']):.0f}/{max(wrists['L']):.0f} R {np.median(wrists['R']):.0f}/{max(wrists['R']):.0f} deg,"
          f" arm roll L {max(rolls['L']):.0f} R {max(rolls['R']):.0f}, arm short L {short['L'] * 100:.1f} R {short['R'] * 100:.1f} cm, leg stretch {legs:.3f}")
    report[name] = dict(bpm=bpm, beats=beats)
    return action


w = 2 * math.pi
sin, cos = math.sin, math.cos


def bump(x, wide=.18):
    """1 on the beat, softly falling around it."""
    x = (x + .5) % 1 - .5
    return math.exp(-(x / wide) ** 2)


def during(b, a, c, ease=1.1):
    """0..1: one part of a clip, with a soft start and end."""
    return smooth((b - a) / ease) * smooth((c - b) / ease)


def shift(b, period, hold=.62):
    """-1..1: weight on one leg, a calm move to the other one."""
    x = sin(w * b / period)
    return math.tanh(x / (1 - hold) * .8) / math.tanh(1 / (1 - hold) * .8)


# ---------------------------------------------------------------- strap, joins and export
bass_rest = M.Translation(START) @ X0.to_4x4() @ M.Scale(SC, 4)
tree = BVHTree.FromPolygons(points, [tuple(p.vertices) for p in girl.data.polygons])


def skin(origin, way, over_=False):
    """Innermost surface seen from inside the body, so that the strap runs under the hair. over_: on top of the clothes."""
    way = V(way).normalized()
    hit = tree.ray_cast(V(origin), way)[0]
    while over_:
        more = tree.ray_cast(hit + way * .001, way, .12)[0]
        if more is None:
            break
        hit = more
    return hit + way * (.013 if over_ else .009)


def pin(x, y, z):
    return bass_rest @ V((x, y, z))


def curve(p, count):
    q = [p[0] * 2 - p[1], *p, p[-1] * 2 - p[-2]]
    out = []
    for i in range(count + 1):
        u = i / count * (len(p) - 1)
        k = min(int(u), len(p) - 2)
        t, (a, b, c, d) = u - k, q[k:k + 4]
        out.append(((b * 2) + (c - a) * t + (a * 2 - b * 5 + c * 4 - d) * t ** 2 + (b * 3 - a - c * 3 + d) * t ** 3) * .5)
    return out


def finish(actions, route, extra=()):
    """Strap along the route, skin of the instrument, export. extra: (object, bone) to carry along."""
    rig.animation_data.action = None
    for b in rig.pose.bones:
        b.matrix_basis = M()
    bpy.context.view_layer.update()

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
    mesh.polygons.foreach_set('use_smooth', [True] * len(faces))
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
    for o, bone_ in extra:
        EW = np.zeros((len(o.data.vertices), len(names)))
        EW[:, col[bone_]] = 1
        bind(o, EW)
    girl.name, bass.name = cfg.NAME, cfg.INSTRUMENT_NAME

    # Feet at zero, so that the game only has to put her on the stage.
    rig.matrix_world = M.Translation((0, 0, -co[:, 2].min()))
    if len(ARGS) > 1:
        bpy.ops.wm.save_as_mainfile(filepath=str(Path(ARGS[1]).resolve()))
    for a in actions:
        t = rig.animation_data.nla_tracks.new()
        t.name = a.name
        t.strips.new(a.name, 0, a)
    activate(girl, bass, strap, *(o for o, _ in extra), rig)
    OUT.parent.mkdir(parents=True, exist_ok=True)
    bpy.ops.export_scene.gltf(filepath=str(OUT), use_selection=True, export_image_format='AUTO',
                              export_animation_mode='NLA_TRACKS', export_force_sampling=True, export_optimize_animation_size=True, export_extras=False)
    print('CLIPS', json.dumps(report))
