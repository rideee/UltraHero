# SPDX-License-Identifier: GPL-3.0-or-later
"""Shared part of every performer with the author's Meshy rig (run tools/bassist.py, guitarist.py or vocalist.py).

A performer script registers its settings as the module `player`. Here: loading the static model, skeleton and weights
from the rig, fingers and twist bones, bends of a finger, looped lines of keys, steps and small helpers for movement.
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


girl = load(cfg.BODY)


def open_armpits(o, at, top, floor, front=-1, back=1):
    """Meshy joined the arm with the side of the chest a few centimetres below the real armpit, so a raised arm pulled a
    web out of the body. Here the two are cut apart along the crease (the plane x = at, up to `top`) and both sides of
    the cut are closed with skin of their own, its texture taken from the surface just below."""
    import bmesh
    from mathutils.geometry import delaunay_2d_cdt
    tree = BVHTree.FromObject(o, bpy.context.evaluated_depsgraph_get())
    old_uv = o.data.uv_layers.active.data
    old_faces = [(list(p_.vertices), [old_uv[i].uv.copy() for i in p_.loop_indices]) for p_ in o.data.polygons]
    old_co = [v.co.copy() for v in o.data.vertices]
    bm = bmesh.new()
    bm.from_mesh(o.data)
    lay = bm.loops.layers.uv.active
    round_ = []
    for s in (-1, 1):
        mine = [f for f in bm.faces if all(abs(v.co.x * s - at) < .06 and floor < v.co.z < top + .03 and front < v.co.y < back for v in f.verts)]
        cut_ = bmesh.ops.bisect_plane(bm, geom=mine + list({e for f in mine for e in f.edges}) + list({v for f in mine for v in f.verts}),
                                      dist=1e-5, plane_co=(at * s, 0, 0), plane_no=(1, 0, 0))['geom_cut']
        seam = [e for e in cut_ if isinstance(e, bmesh.types.BMEdge) and all(abs(v.co.x * s - at) < 1e-4 for v in e.verts) and min(v.co.z for v in e.verts) < top]
        # The outline of the joint in the plane of the cut: down the front, up the back. UV seams double its points.
        spot = lambda v: (round(v.co.y, 5), round(v.co.z, 5))
        joined = {}
        for e in seam:
            a, b = map(spot, e.verts)
            if a != b:
                joined.setdefault(a, set()).add(b)
                joined.setdefault(b, set()).add(a)
        # Besides the main line there may be small bridges under it: every one is cut and closed on its own.
        parts, left = [], set(joined)
        while left:
            group, stack = set(), [left.pop()]
            while stack:
                k = stack.pop()
                group.add(k)
                stack += [m for m in joined[k] if m in left]
                left -= joined[k]
            parts.append(group)
        bmesh.ops.split_edges(bm, edges=seam)
        rims = {}
        for v in bm.verts:
            if abs(v.co.x * s - at) < 1e-4 and spot(v) in joined and v.link_faces:
                rims.setdefault(spot(v), []).append(v)
        for joint in sorted(parts, key=len, reverse=True):
            ends = [k for k in joint if len(joined[k]) == 1]
            low = min(joint, key=lambda k: k[1])
            outline, seen = [low], {low}
            for grow in (lambda k: outline.append(k), lambda k: outline.insert(0, k)):
                here = low
                while True:
                    ahead = [k for k in joined[here] if k not in seen]
                    if not ahead:
                        break
                    here = max(ahead, key=lambda k: k[1])
                    seen.add(here)
                    grow(here)
            open_ = set(ends)
            for v in [v for k in joint - open_ for v in rims.get(k, ())]:
                out = sum(f.calc_center_median().x * s for f in v.link_faces) / len(v.link_faces) > at
                v.co.x += s * (.0004 if out else -.0004)
            if len(outline) < 4:
                continue
            ys, zs = [k[0] for k in outline], [k[1] for k in outline]
            inner = [V((y, z)) for y in np.arange(min(ys), max(ys), .006) for z in np.arange(min(zs), max(zs), .006)]
            n = len(outline)
            flat = [V(k) for k in outline]
            verts2, _, tris, *_ = delaunay_2d_cdt(flat + inner, [(i, (i + 1) % n) for i in range(n)], [list(range(n))], 1, 1e-6)
            for way in (1, -1):
                # way 1 closes the arm (it looks at the body), -1 closes the side of the chest.
                made = [bm.verts.new((s * (at + (0 if (round(y, 5), round(z, 5)) in open_ else way * .0004)), y, z)) for y, z in verts2]
                # Slightly domed: a flat lid would shine all at once.
                deep = [min((V((y, z)) - k).length for k in flat) for y, z in verts2]
                round_ += [(v, -way * s * .011 * (1 - math.exp(-d / .012))) for v, d in zip(made, deep)]

                def texture(t, down, slim):
                    """Texture of the same side a little lower, None where it has a seam."""
                    marks = []
                    for i in t:
                        y, z = verts2[i]
                        hit = tree.ray_cast(V((s * (at + (.003 if way > 0 else .02)), (y - .045) * slim + .045, z - down)), V((s * way, 0, 0)), .12)
                        if hit[0] is None:
                            return None
                        ids, uvs = old_faces[hit[2]]
                        a, b, c = (old_co[i_] for i_ in ids[:3])
                        n_ = (b - a).cross(c - a)
                        wa, wb = (c - b).cross(hit[0] - b).dot(n_) / n_.length_squared, (a - c).cross(hit[0] - c).dot(n_) / n_.length_squared
                        marks.append(uvs[0] * wa + uvs[1] * wb + uvs[2] * (1 - wa - wb))
                    return marks if max((m - marks[0]).length for m in marks) < .03 else None
                options = [[texture(t, down, slim) for t in tris] for down in (.06, .075, .09, .105, .12, .135) for slim in (.8, .6, .4, .25)]
                best = min(options, key=lambda o_: sum(m is None for m in o_))
                holes = sum(m is None for m in best)
                middle_ = [sum((verts2[i] for i in t), V((0, 0))) / 3 for t in tris]
                for k, t in enumerate(tris):
                    marks = best[k]
                    if marks is None:
                        near_ = min((j for j in range(len(tris)) if best[j]), key=lambda j: (middle_[j] - middle_[k]).length)
                        marks = [best[near_][0]] * 3
                    turn_ = (verts2[t[1]] - verts2[t[0]]).cross(verts2[t[2]] - verts2[t[0]]) * way * s
                    order = (0, 1, 2) if turn_ < 0 else (2, 1, 0)
                    f = bm.faces.new([made[t[i]] for i in order])
                    f.smooth = True
                    for l, i in zip(f.loops, order):
                        l[lay].uv = marks[i]
                print('  side', way, 'faces', len(tris), 'at a texture seam', holes)
            print('armpit opened', s, 'from', round(low[1], 3), 'to', [round(k[1], 3) for k in (outline[0], outline[-1])], len(outline), 'of', len(joint), 'points', len(ends), 'ends')
    bmesh.ops.delete(bm, geom=[v for v in bm.verts if not v.link_faces], context='VERTS')
    bm.verts.index_update()
    round_ = [(v.index, dx) for v, dx in round_ if v.is_valid]
    bm.to_mesh(o.data)
    bm.free()
    o.data.update()
    # Where every vertex took its weights from: the nearest old one on its own side of the cut.
    from mathutils.kdtree import KDTree
    trees = {}
    for k in (False, True):
        ids = [i for i, p_ in enumerate(old_co) if (abs(p_.x) > at) == k]
        trees[k] = KDTree(len(ids))
        for i in ids:
            trees[k].insert(old_co[i], i)
        trees[k].balance()
    taken = np.array([trees[abs(v.co.x) > at].find(v.co)[1] for v in o.data.vertices])
    for i, dx in round_:
        o.data.vertices[i].co.x += dx
    return taken


taken = open_armpits(girl, *cfg.ARMPIT_CUT) if getattr(cfg, 'ARMPIT_CUT', None) else np.arange(len(girl.data.vertices))
points = [v.co.copy() for v in girl.data.vertices]
co = np.array(points)

# ---------------------------------------------------------------- skeleton
# The model faces -Y in an A pose, its right hand is on -X. Joints come from the Meshy rig.
data = dict(np.load(BAND / 'live' / cfg.RIG))
data['index'], data['weight'] = data['index'][taken], data['weight'][taken]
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
    j['UpLeg'] = j['UpLeg'] + V((0, 0, getattr(cfg, 'HIP_UP', 0)))
    bone('Thigh' + n, j['UpLeg'], j['Leg'], 'Hips')
    bone('Shin' + n, j['Leg'], j['Foot'], 'Thigh' + n)
    bone('Foot' + n, j['Foot'], j['ToeBase'], 'Shin' + n)
    bone('Toe' + n, j['ToeBase'], j['ToeBase'] + V((s * .02, -.1, 0)), 'Foot' + n)
    source.update({side + 'Shoulder': 'Clavicle' + n, side + 'Arm': 'UpperArm' + n, side + 'ForeArm': 'Forearm' + n, side + 'Hand': 'Hand' + n,
                   side + 'UpLeg': 'Thigh' + n, side + 'Leg': 'Shin' + n, side + 'Foot': 'Foot' + n, side + 'ToeBase': 'Toe' + n})
for name, up in cfg.EXTRA:
    bone(name, (0, -.2, .1), (.2, -.2, .1), up)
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

if getattr(cfg, 'ARM_LINE', None):
    # The rig hangs the side of the chest and the locks of hair beside it partly on the arms, so a raised arm pulled
    # them like a web. The arm is divided from the rest by shape: below the armpit by the mesh itself, above it at the
    # notch, with a soft passage across the shoulder.
    links = np.array([(i, k) for i, group in enumerate(near) for k in group])
    for s, n in SIDES:
        line = [V((x * s, y, z)) for x, y, z in cfg.ARM_LINE]
        arm = [col[b + n] for b in ('UpperArm', 'UpperTwist', 'Forearm', 'ForeTwist', 'Hand')]
        elbow = int(np.argmin(np.linalg.norm(co - np.array(line[-1]) - (s * .04, 0, 0), axis=1)))
        inner, armpit = cfg.NOTCH, .50
        while True:
            # The highest cut under which the arm is no longer joined to the chest.
            below = co[:, 2] < armpit
            limb, stack = {elbow}, [elbow]
            while stack:
                for k in near[stack.pop()]:
                    if below[k] and k not in limb:
                        limb.add(k)
                        stack.append(k)
            limb = np.array(sorted(limb))
            if (co[limb, 0] * s).min() > inner - .02:
                break
            armpit -= .002
        mine = np.zeros(len(points), bool)
        mine[limb] = True
        print('armpit', n, round(armpit, 3), len(limb), 'vertices of the arm')
        x, z = co[:, 0] * s, co[:, 2]
        off = x - inner - .12 * np.maximum(z - armpit, 0)
        way = np.where(below, np.where(mine, 1, -1) * (np.abs(off) + armpit - z), off)
        far = np.array([along(q, line)[0] if .3 < q.z < .66 and q.x * s > .1 else 9 for q in points])
        share = ramp(way / (.055 + .35 * np.clip(z - armpit, 0, .1)) + .5)
        share *= np.where(mine, 1, 1 - ramp((far - getattr(cfg, 'ARM_WIDE', .062) - .6 * np.maximum(z - .51, 0)) / (.014 + .4 * np.maximum(z - .51, 0))))       # hair in front of and behind the arm
        old = W[:, arm].sum(1)
        zone = (x > .05) & (z > getattr(cfg, 'ARM_LOW', .25))
        share = np.where(zone, share, old)
        # What the body gets back is shared like its neighbours.
        body = W.copy()
        body[:, arm] = 0
        sure = body.sum(1)
        sure[mine & (sure < .3)] = 0
        body[sure < .2] = 0
        known = sure >= .2
        body[known] /= body[known].sum(1, keepdims=True)
        count = np.maximum(np.bincount(links[:, 0], minlength=len(points)), 1)[:, None]
        fill = zone & ~known
        for _ in range(60):
            total = np.zeros_like(body)
            np.add.at(total, links[:, 0], body[links[:, 1]])
            body[fill] = (total / count)[fill]
        size = body.sum(1, keepdims=True)
        body = np.where(size > 1e-6, body / np.maximum(size, 1e-6), np.eye(len(names))[col['Clavicle' + n]])
        part = W[:, arm]
        p, q = map(np.array, bones['UpperArm' + n])
        t = ramp((co - p) @ (q - p) / ((q - p) @ (q - p)))
        part = np.where(old[:, None] > .3, part / np.maximum(old, 1e-6)[:, None], np.stack([1 - t, t, 0 * t, 0 * t, 0 * t], 1))
        fresh = body * (1 - share)[:, None]
        fresh[:, arm] += part * share[:, None]
        W[zone] = fresh[zone]
        soft_ = zone & (z > armpit - .05) & (np.abs(off) < .05 + .8 * np.maximum(z - armpit, 0)) & (far < .10)
        for _ in range(14):
            total = np.zeros_like(W)
            np.add.at(total, links[:, 0], W[links[:, 1]])
            W[soft_] = .5 * W[soft_] + .5 * (total / count)[soft_]

    # Loose locks of hair beside the body are not a part of the arm that hangs next to them.
    left, loose = set(range(len(points))), 0
    while left:
        lock, stack = [], [left.pop()]
        while stack:
            k = stack.pop()
            lock.append(k)
            fresh_ = near[k] & left
            left -= fresh_
            stack += fresh_
        if len(lock) < 4000 and abs(co[lock, 0]).mean() < .23 and co[lock, 2].mean() < .60:
            limbs = [col[b + n] for b in ('UpperArm', 'UpperTwist', 'Forearm', 'ForeTwist', 'Hand') for n in 'LR']
            gone_ = W[np.ix_(lock, limbs)].sum(1)
            W[np.ix_(lock, limbs)] = 0
            W[lock, col['Spine1']] += gone_
            loose += int((gone_ > .1).sum())
    print('loose hair taken off the arms', loose)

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


if getattr(cfg, 'TRUNK', None):
    # The trunk bends by height only: shorts stay on the hips, the bodice on the ribs, the belly between them. The
    # Meshy rig hangs the chest partly on the collar bones and leaves single points of the belly behind.
    hips_, ribs_, neck_ = cfg.TRUNK
    x_, z = np.abs(co[:, 0]), co[:, 2]
    legs = [col[b + s] for b in ('Thigh', 'Shin') for s in 'LR']
    girdle_ = [col['Clavicle' + s] for s in 'LR']
    spine_ = [col[b] for b in ('Hips', 'Spine', 'Spine1', 'Spine2')]
    zone = z > hips_[0] - .10
    before_ = W.copy()
    if getattr(cfg, 'GROIN', None):
        # The leg bends along the groin: low between the legs, high at the side. The waistband stays on the pelvis.
        low_, side_, soft_ = cfg.GROIN
        zone = z > low_ - .16
        crease = low_ + (side_ - low_) * np.clip(x_ / .17, 0, 1)
        leg_ = ramp((crease + soft_ - z) / (2 * soft_))
        mass = W[:, legs + spine_].sum(1)
        left, right = (W[:, [col[b + s] for b in ('Thigh', 'Shin')]].sum(1) for s in 'LR')
        part = np.where(left + right > .05, left / np.maximum(left + right, 1e-6), ramp(co[:, 0] / .06 + .5))
        W[np.ix_(zone, legs + spine_)] = 0
        for s, k_ in (('L', part), ('R', 1 - part)):
            W[zone, col['Thigh' + s]] = (mass * leg_ * k_)[zone]
    else:
        W[np.ix_(zone, legs)] *= 1 - ramp((z[zone] - hips_[0] + .07) / .06)[:, None]
    W[np.ix_(zone, girdle_)] *= (ramp((z[zone] - getattr(cfg, 'GIRDLE', ribs_[1])) / .07) * ramp((x_[zone] - .04) / .06))[:, None]
    other = np.ones(len(names), bool)
    other[spine_] = False
    rest_ = np.clip(1 - W[:, other].sum(1), 0, 1)
    up1, up2, up3 = (ramp((z - a_) / (b_ - a_)) for a_, b_ in (hips_, ribs_, neck_))
    by_height = np.stack([1 - up1, up1 * (1 - up2), up1 * up2 * (1 - up3), up1 * up2 * up3], 1) * rest_[:, None]
    W[np.ix_(zone, spine_)] = by_height[zone]
    W /= np.maximum(W.sum(1, keepdims=True), 1e-6)
    start = ramp((z - z[zone].min()) / .06)[:, None]
    W = W * start + before_ * (1 - start)

def colours(o):
    """Colour of the texture under every vertex."""
    link = next(l for m in o.data.materials for l in m.node_tree.links if l.to_socket.name == 'Base Color')
    wide, high = link.from_node.image.size
    px = np.empty(wide * high * 4, np.float32)
    link.from_node.image.pixels.foreach_get(px)
    uv = np.empty(len(o.data.loops) * 2)
    o.data.uv_layers.active.data.foreach_get('uv', uv)
    at = (uv.reshape(-1, 2) * (wide, high)).astype(int) % (wide, high)
    verts = np.empty(len(o.data.loops), int)
    o.data.loops.foreach_get('vertex_index', verts)
    out = np.zeros((len(o.data.vertices), 3))
    out[verts] = px.reshape(high, wide, 4)[at[:, 1], at[:, 0], :3]
    return out


if getattr(cfg, 'JAW', None):
    # The whole face belongs to the head: the rig hung the chin and the lips partly on the neck, so they were pulled.
    chin_y, chin_z, slope, soft_ = cfg.JAW
    # Long hair beside the neck passes from the head to the shoulders over a longer way than the skin.
    away = np.hypot(co[:, 0], co[:, 1] - bones['Neck'][0].y)
    # The body does not: followed from the belly up to the shoulders it stays off the head. The hair grows together with
    # it in the mesh, so above the bust only what has the colour of skin belongs to the body.
    if getattr(cfg, 'BUST', None):
        tone_ = colours(girl)
        bare = (tone_[:, 0] > .45) & (tone_[:, 0] - tone_[:, 2] > .08)
        strap = (tone_.max(1) < .24) & (np.ptp(tone_, axis=1) < .035) & (co[:, 1] < 0)      # black without the red of the hair
        low_ = (co[:, 2] < .60) & (bare | strap | ((co[:, 2] < cfg.BUST) & (co[:, 1] < .04)))
    else:
        low_ = co[:, 2] < .60
    first = int(np.argmin(np.linalg.norm(co - (0, co[(abs(co[:, 0]) < .03) & (abs(co[:, 2] - .25) < .03), 1].min(), .25), axis=1)))
    skin, stack = np.zeros(len(points)), [first]
    skin[first] = 1
    while stack:
        for k in near[stack.pop()]:
            if low_[k] and not skin[k]:
                skin[k] = 1
                stack.append(k)
    pairs = np.array([(i, k) for i, group in enumerate(near) for k in group])
    many = np.maximum(np.bincount(pairs[:, 0], minlength=len(points)), 1)
    for _ in range(18):
        skin = .5 * skin + .5 * np.bincount(pairs[:, 0], skin[pairs[:, 1]], len(points)) / many
    if getattr(cfg, 'BUST', None):
        skin *= np.maximum(1 - ramp((np.abs(co[:, 0]) - .095) / .04), 1 - ramp((co[:, 2] - cfg.BUST + .03) / .03))      # the shoulders keep their hair
    print('skin of the body', int((skin > .5).sum()), 'of', len(points))
    soft_ = soft_ + .20 * ramp((away - .060) / .045) * (1 - skin)
    face = ramp((co[:, 2] - chin_z - slope * (co[:, 1] - chin_y)) / soft_ + 1)[:, None]
    W[:] = W * (1 - face) + np.eye(len(names))[col['Head']] * face


def clean_armpits(o):
    """The texture has the shadow of the hair baked under the arms. With an arm up it looked like a tear."""
    mesh = o.data
    links_ = [l for m in mesh.materials for l in m.node_tree.links if l.to_socket.name == 'Base Color']
    image = links_[0].from_node.image
    wide, high = image.size
    px = np.empty(wide * high * 4, np.float32)
    image.pixels.foreach_get(px)
    px = px.reshape(high, wide, 4)
    uv = np.empty(len(mesh.loops) * 2)
    mesh.uv_layers.active.data.foreach_get('uv', uv)
    uv = uv.reshape(-1, 2) * (wide, high) - .5
    mesh.calc_loop_triangles()
    tris = np.array([(t.loops[:], t.vertices[:]) for t in mesh.loop_triangles])
    x, y, z = np.abs(co[:, 0]), co[:, 1], co[:, 2]
    low, top, front, back = cfg.ARMPIT_SKIN
    mask = ramp((z - low) / .02) * ramp((top - z) / .02) * ramp((y - front) / .012) * ramp((back - y) / .012) * ramp((x - .115) / .015)
    mid = co[tris[:, 1]].mean(1)
    outer = (np.abs(mid[:, 0]) > .25) & (mid[:, 2] > .36) & (mid[:, 2] < .46)
    at = uv[tris[outer, 0]].mean(1).astype(int)
    tone = np.median(px[at[:, 1] % high, at[:, 0] % wide, :3], 0)
    share = np.full((high, wide), -1, np.float32)      # painted once per texel, the padding never over a neighbour
    for loops_, verts_ in tris[mask[tris[:, 1]].max(1) > 0]:
        p = uv[loops_]
        x0, y0 = np.floor(p.min(0)).astype(int) - 2
        x1, y1 = np.ceil(p.max(0)).astype(int) + 3
        gx, gy = np.meshgrid(np.arange(x0, x1), np.arange(y0, y1))
        e1, e2 = p[1] - p[0], p[2] - p[0]
        area = e1[0] * e2[1] - e1[1] * e2[0]
        if abs(area) < 1e-6:
            continue
        dx, dy = gx - p[0, 0], gy - p[0, 1]
        b, c = (dx * e2[1] - dy * e2[0]) / area, (e1[0] * dy - e1[1] * dx) / area
        m = np.clip((1 - b - c) * mask[verts_[0]] + b * mask[verts_[1]] + c * mask[verts_[2]], 0, 1)
        inside = (b >= 0) & (c >= 0) & (b + c <= 1)
        gx, gy = gx % wide, gy % high
        put_ = inside | (share[gy, gx] < 0)
        share[gy[put_], gx[put_]] = m[put_]
    iy, ix = np.nonzero(share > 0)
    now = px[iy, ix, :3]
    dark = ramp((tone.mean() - .03 - now.mean(1)) / .10)
    px[iy, ix, :3] = now + (tone * .95 - now) * (share[iy, ix] * dark)[:, None]
    done = len(ix)
    image.pixels.foreach_set(px.ravel())
    image.update()
    image.pack()
    print('armpits', done, 'texels, skin', tone.round(2))


if getattr(cfg, 'ARMPIT_SKIN', None):
    clean_armpits(girl)


def bind(o, weights):
    for b in names:
        o.vertex_groups.new(name=b)
    for b, c in col.items():
        for i in np.nonzero(weights[:, c] > .002)[0]:
            o.vertex_groups[b].add([int(i)], float(weights[i, c]), 'REPLACE')
    o.modifiers.new('rig', 'ARMATURE').object = rig
    o.parent = rig


bind(girl, W)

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


# ---------------------------------------------------------------- lines and steps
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


FEET = {n: bones['Toe' + n][0].copy() for n in 'LR'}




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
