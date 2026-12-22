# SPDX-License-Identifier: GPL-3.0-or-later
"""Drummer rig and clips, computed from scratch (no Mixamo data).

blender --background --factory-startup --disable-autoexec --python-exit-code 1 \
        --python tools/drummer.py -- <out.glb> [preview.blend]

Input: static models in assets/band (drummer, kit, stick). The script builds a skeleton, computes the weights,
closes each finger round the stick and plays drum patterns written in beats (GROOVES). Every clip has a whole
number of beats, so the game can lock it to the song. Preview of the frames: tools/drummer_preview.py.
"""
import heapq
import json
import math
import random
import sys
from pathlib import Path

import bpy
import numpy as np
from mathutils import Matrix as M, Quaternion as Q, Vector as V
from mathutils.geometry import intersect_point_line

ARGS = sys.argv[sys.argv.index('--') + 1:]
OUT = Path(ARGS[0]).resolve()
BAND = Path(__file__).resolve().parent.parent / 'assets/band'
SIDES = ((-1, 'R'), (1, 'L'))
FINGERS = ('Index', 'Middle', 'Ring', 'Pinky')

bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene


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


man, kit, stick = load('drummer'), load('kit'), load('stick')

# ---------------------------------------------------------------- skeleton
# The model faces -Y in an A pose, its right hand is on -X.
points = [v.co.copy() for v in man.data.vertices]


def centre(p, d, r=.13, t=.02):
    """Middle of the limb cut across `d` near `p`."""
    p, d = V(p), V(d).normalized()
    cut = [q for q in points if abs((q - p).dot(d)) < t and (q - p).length < r]
    lo = V([min(q[i] for q in cut) for i in range(3)])
    hi = V([max(q[i] for q in cut) for i in range(3)])
    return (lo + hi) / 2


J = {'hips': V((0, .02, 0)), 'spine': V((0, .03, .12)), 'chest': V((0, .03, .33)),
     'neck': V((0, .05, .66)), 'head': V((0, .03, .745)), 'top': V((0, .03, .95))}
for s, n in SIDES:
    arm = (s * .6, 0, -1)
    J['sh' + n] = V((s * .215, .06, .565))
    J['el' + n] = centre((s * .335, .06, .31), arm)
    J['wr' + n] = centre((s * .462, .02, .095), arm, .09)
    J['hip' + n] = V((s * .105, .02, -.03))
    J['kn' + n] = centre((s * .19, 0, -.42), (0, 0, 1))
    J['an' + n] = centre((s * .255, .03, -.83), (0, 0, 1), .09)
    J['toe' + n] = V((J['an' + n].x + s * .03, -.14, -.93))

# Finger joints read off a back view of the right hand (pixels, .5 mm each), then projected to the bone depth.
VIEW = V((-.933, -.143, .329)).normalized()
LOOK = VIEW.to_track_quat('Z', 'Y')
MID = V((-.5334, -.0730, .0170))
JOINTS = {'Index': ((362, 292), (445, 470)), 'Middle': ((322, 288), (385, 512)), 'Ring': ((282, 296), (335, 508)),
          'Pinky': ((232, 312), (265, 478))}
THUMB = ((345, 165), (396, 203), (433, 246), (462, 286))


def pick(px, py, depth):
    p = MID + LOOK @ V(((px - 300) * .0005, (300 - py) * .0005, 0))
    ok, hit, _, _ = man.ray_cast(p + VIEW * .15, -VIEW, distance=.28)
    if not ok:
        raise ValueError(f'No hand surface at {px}, {py}')
    return hit - VIEW * depth


hand_joints = {}
for f, (k, t) in JOINTS.items():
    at = lambda u: (k[0] + (t[0] - k[0]) * u, k[1] + (t[1] - k[1]) * u)
    hand_joints[f] = [pick(*at(0), .013), pick(*at(.44), .0095), pick(*at(.74), .0085), pick(*at(.97), .007)]
hand_joints['Thumb'] = [pick(*p, d) for p, d in zip(THUMB, (.016, .012, .010, .008))]

bones, parent = {}, {}
rig = bpy.data.objects.new('DrummerRig', bpy.data.armatures.new('DrummerRig'))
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


bone('Hips', J['hips'], J['spine'])
bone('Spine', J['spine'], J['chest'], 'Hips')
bone('Chest', J['chest'], J['neck'], 'Spine')
bone('Neck', J['neck'], J['head'], 'Chest')
bone('Head', J['head'], J['top'], 'Neck')
chain = {}
for s, n in SIDES:
    flip = lambda p: V((p.x * -s, p.y, p.z))
    chain[n] = {f: [flip(p) for p in js] for f, js in hand_joints.items()}
    bone('Clavicle' + n, (s * .04, .04, .6), J['sh' + n], 'Chest')
    bone('UpperArm' + n, J['sh' + n], J['el' + n], 'Clavicle' + n)
    bone('Forearm' + n, J['el' + n], J['wr' + n], 'UpperArm' + n)
    # The lower halves carry the twist, so that neither the shoulder nor the elbow is wrung.
    bone('UpperTwist' + n, J['sh' + n].lerp(J['el' + n], .5), J['el' + n], 'UpperArm' + n)
    bone('ForeTwist' + n, J['el' + n].lerp(J['wr' + n], .5), J['wr' + n], 'Forearm' + n)
    bone('Hand' + n, J['wr' + n], (chain[n]['Middle'][0] + chain[n]['Ring'][0]) / 2, 'ForeTwist' + n)
    for f, js in chain[n].items():
        for i in range(3):
            bone(f'{f}{i + 1}{n}', js[i], js[i + 1], f'{f}{i}{n}' if i else 'Hand' + n)
    bone('Thigh' + n, J['hip' + n], J['kn' + n], 'Hips')
    bone('Shin' + n, J['kn' + n], J['an' + n], 'Thigh' + n)
    bone('Foot' + n, J['an' + n], J['toe' + n], 'Shin' + n)
bpy.ops.object.mode_set(mode='OBJECT')

# ---------------------------------------------------------------- weights
# Body: heat weights of a closed voxel copy, moved back to the original mesh.
digits = [b for b in bones if b[:-2] in (*FINGERS, 'Thumb')]
late = digits + [b + n for b in ('UpperTwist', 'ForeTwist') for n in 'RL']
for b in late:
    rig.data.bones[b].use_deform = False
proxy = man.copy()
proxy.data = man.data.copy()
scene.collection.objects.link(proxy)
mod = proxy.modifiers.new('voxel', 'REMESH')
mod.mode, mod.voxel_size = 'VOXEL', .011
activate(proxy)
bpy.ops.object.modifier_apply(modifier='voxel')
activate(proxy, rig)
bpy.ops.object.parent_set(type='ARMATURE_AUTO')
for b in bones:
    man.vertex_groups.new(name=b)
mod = man.modifiers.new('move', 'DATA_TRANSFER')
mod.object, mod.use_vert_data, mod.data_types_verts = proxy, True, {'VGROUP_WEIGHTS'}
mod.vert_mapping, mod.layers_vgroup_select_src, mod.layers_vgroup_select_dst = 'POLYINTERP_NEAREST', 'ALL', 'NAME'
activate(man)
bpy.ops.object.modifier_apply(modifier='move')
bpy.data.objects.remove(proxy)
for b in late:
    rig.data.bones[b].use_deform = True

names = list(bones)
col = {b: i for i, b in enumerate(names)}
W = np.zeros((len(points), len(names)))
for v in man.data.vertices:
    for g in v.groups:
        W[v.index, col[man.vertex_groups[g.group].name]] = g.weight


def smooth(x):
    x = max(0., min(1., x))
    return x * x * (3 - 2 * x)


def along(p, js):
    """Distance to a chain of joints and the arc length of the nearest point (negative before the first joint)."""
    best, start = (9., 0.), 0.
    for a, b in zip(js, js[1:]):
        q, u = intersect_point_line(p, a, b)
        size = (b - a).length
        if u < 0:
            q, pos = a, start + (u * size if a is js[0] else 0)
        elif u > 1:
            q, pos = b, start + size
        else:
            pos = start + u * size
        best = min(best, ((p - q).length, pos))
        start += size
    return best


# Texture seams split the mesh. Vertices in one place share their neighbours and weights, or the skin would crack.
where = {}
for i, p in enumerate(points):
    where.setdefault(tuple(round(c * 2e4) for c in p), []).append(i)
near = [set() for _ in points]
same = {i: g for g in where.values() for i in g}
for e in man.data.edges:
    a, b = e.vertices
    for i in same[a]:
        near[i].add(b)
    for i in same[b]:
        near[i].add(a)


def surface_distance(seeds, most):
    """Distance along the skin from a set of vertices. The arm touches the side of the belly only through the air."""
    d = np.full(len(points), 9.)
    d[seeds] = 0
    heap = [(0., int(i)) for i in seeds]
    while heap:
        x, i = heapq.heappop(heap)
        if x > d[i]:
            continue
        for j in near[i]:
            y = x + (points[i] - points[j]).length
            if y < d[j] and y < most:
                d[j] = y
                heapq.heappush(heap, (y, j))
    return d


# Heat weights let the arms pull the sides of the belly and the thighs pull the ribs. Torso, shoulders and hips are
# therefore divided by shape: arms by the way along the skin, the back by height, legs at the groin.
heat = W.copy()
W[:] = 0
co = np.array(points)
ramp = lambda x: np.clip(x, 0, 1) ** 2 * (3 - 2 * np.clip(x, 0, 1))
rest = np.ones(len(points))          # what is left for the torso
for s, n in SIDES:
    low = [col[b + n] for b in ('Forearm', 'Hand')]
    way = surface_distance(np.nonzero(heat[:, low].sum(1) > .5)[0], .7)
    el, sh = np.array(J['el' + n]), np.array(J['sh' + n])
    size = np.linalg.norm(sh - el)
    up = (co - el) @ (sh - el) / size
    arm = ramp((co[:, 0] * s - .225) / .17 + .5) * (1 - ramp((way - np.maximum(up, 0) - .02) / .14))
    arm[way == 0] = 1
    part = heat[:, [col['UpperArm' + n], *low]]
    part[part.sum(1) < .05] = (1, 0, 0)
    part /= part.sum(1, keepdims=True)
    twist = ramp((.8 - up / size) / .8)
    W[:, col['UpperArm' + n]] = arm * part[:, 0] * (1 - twist)
    W[:, col['UpperTwist' + n]] = arm * part[:, 0] * twist
    wr = np.array(J['wr' + n])
    twist = ramp((co - el) @ (wr - el) / ((wr - el) @ (wr - el)))
    W[:, col['Forearm' + n]] = arm * part[:, 1] * (1 - twist)
    W[:, col['ForeTwist' + n]] = arm * part[:, 1] * twist
    W[:, col['Hand' + n]] = arm * part[:, 2]
    rest -= arm
rest = np.clip(rest, 0, 1)
skull = heat[:, col['Neck']] + heat[:, col['Head']]
skull *= ramp((co[:, 2] - .58) / .08)
for b in ('Neck', 'Head'):
    W[:, col[b]] = rest * skull * heat[:, col[b]] / np.maximum(heat[:, col['Neck']] + heat[:, col['Head']], 1e-6)
rest *= 1 - skull
for s, n in SIDES:
    c = ramp((co[:, 0] * s - .05) / .15) * ramp((co[:, 2] - .40) / .16) * .85
    W[:, col['Clavicle' + n]] = rest * c
rest -= W[:, col['ClavicleR']] + W[:, col['ClavicleL']]
legs = 1 - ramp((co[:, 2] + .21) / .25)
for s, n in SIDES:
    side = ramp(co[:, 0] * s / .06 + .5)
    knee = heat[:, [col[b + n] for b in ('Thigh', 'Shin', 'Foot')]]
    knee[knee.sum(1) < .05] = (1, 0, 0)
    knee /= knee.sum(1, keepdims=True)
    for k, b in enumerate(('Thigh', 'Shin', 'Foot')):
        W[:, col[b + n]] = rest * legs * side * knee[:, k]
rest *= 1 - legs
waist, ribs = ramp((co[:, 2] - .07) / .24 + .5), ramp((co[:, 2] - .24) / .22 + .5)
W[:, col['Hips']] = rest * (1 - waist)
W[:, col['Spine']] = rest * waist * (1 - ribs)
W[:, col['Chest']] = rest * waist * ribs
W /= W.sum(1, keepdims=True)
# Soften every border of the body. The hands are divided below.
a, b = np.array([(i, j) for i, g in enumerate(near) for j in g]).T
count = np.bincount(a, minlength=len(points))[:, None]
soft = W[:, [col['HandR'], col['HandL']]].sum(1) < .02
for _ in range(24):
    mean = np.stack([np.bincount(a, W[b, k], len(points)) for k in range(len(names))], 1) / count
    W[soft] = .4 * W[soft] + .6 * mean[soft]

# Hands: the nearest finger takes the vertex, joints blend over a few millimetres.
hand_verts = []
for s, n in SIDES:
    h = col['Hand' + n]
    for i in np.nonzero(W[:, h] > .02)[0]:
        p, share = points[i], W[i, h]
        close = min((along(p, chain[n][f]), f) for f in FINGERS)
        palm = min(along(p, [J['wr' + n], chain[n][f][0]])[0] for f in FINGERS)
        thumb = along(p, chain[n]['Thumb'])
        w = {}

        def spread(f, pos, amount):
            js = chain[n][f]
            a = (js[1] - js[0]).length
            b = a + (js[2] - js[1]).length
            r = (.010, .006, .005)
            k = [smooth((pos - at) / (2 * e) + .5) for at, e in zip((0, a, b), r)]
            for name, part in (('Hand' + n, 1 - k[0]), (f + '1' + n, k[0] - k[1] * k[0]),
                               (f + '2' + n, k[0] * k[1] * (1 - k[2])), (f + '3' + n, k[0] * k[1] * k[2])):
                w[name] = w.get(name, 0) + part * amount

        other = min(close[0][0], palm)
        t = smooth((other - thumb[0]) / .016 + .5)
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
for g in man.vertex_groups:
    g.remove(range(len(points)))
for b, c in col.items():
    g = man.vertex_groups[b]
    for i in np.nonzero(W[:, c] > .002)[0]:
        g.add([int(i)], float(W[i, c]), 'REPLACE')
man.modifiers.new('rig', 'ARMATURE').object = rig
man.parent = rig

# ---------------------------------------------------------------- kit
SCALE = .98          # model size against the kit
STOOL = V((-.16, -.44))
TURN = math.radians(-172)
BACK = .075          # how far behind the middle of the stool he sits
FLOOR = (-.952, -.656)  # soles of the model, feet of the kit


def to_model(p):
    q = V((p[0] - STOOL.x, p[1] - STOOL.y, 0))
    q.rotate(Q((0, 0, 1), TURN))
    q /= SCALE
    q.z = FLOOR[0] + (p[2] - FLOOR[1]) / SCALE
    return q


def surface(x, y):
    ok, hit, _, _ = kit.ray_cast(V((x, y, 2)), V((0, 0, -1)))
    if not ok:
        raise ValueError(f'No drum at {x}, {y}')
    return hit


HEADS = {'hat': (-.70, .10), 'snareR': (-.33, .07), 'snareL': (-.45, .05), 'floor': (.45, .05), 'tom1': (-.06, .36), 'tom2': (.19, .34),
         'crash': (-.36, .27), 'ride': (.50, .24)}
heads = {k: to_model(surface(*p)) for k, p in HEADS.items()}
seat = to_model(surface(*STOOL))
kick, hat_pedal = to_model((.03, .03, -.62)), to_model((-.61, -.12, -.62))
# Where the stick points on each drum, degrees to the drummer's left from straight ahead.
REACH = {'R': dict(hat=58, snareR=36, tom1=22, tom2=6, floor=-22, ride=-18, crash=40),
         'L': dict(hat=12, snareL=-30, tom1=-24, tom2=-38, floor=-55, crash=8, ride=-45)}

# ---------------------------------------------------------------- grip
LENGTH = .43
THICK = .0082
HOLD = .72           # from the tip to the hand
ANGLE = math.radians(52)  # stick against the hand, towards the thumb


def frame(x, y):
    x = x.normalized()
    y = (y - x * y.dot(x)).normalized()
    return M((x, y, x.cross(y))).transposed()


def turn(x0, y0, x1, y1):
    return (frame(x1, y1) @ frame(x0, y0).transposed()).to_quaternion()


grip = {}
for s, n in SIDES:
    js = chain[n]
    wrist = J['wr' + n]
    hd = (js['Middle'][0] + js['Ring'][0]) / 2 - wrist
    palm = V((-s * .933, .143, -.329))
    F = frame(hd, palm)               # x along the hand, y out of the palm, z = curl axis
    Fi = F.transposed()
    thumbwards = 1 if s < 0 else -1   # local z that points to the thumb
    loc = {f: [Fi @ (p - wrist) for p in q] for f, q in js.items()}
    base = (loc['Middle'][0] + loc['Ring'][0]) / 2
    through = V((base.x - .006, base.y + .013 + THICK + .002, base.z))
    axis = V((math.cos(ANGLE), .05, math.sin(ANGLE) * thumbwards)).normalized()
    g = grip[n] = dict(F=F, hd=F.col[0].copy(), palm=F.col[1].copy(), point=through, axis=axis, turn={})
    for f in FINGERS:
        q = loc[f]
        c = through + axis * ((q[0].z - through.z) / axis.z)
        size = [(q[i + 1] - q[i]).length for i in range(3)]
        thick = (.0095, .009, .008)

        def cost(a):
            p, ang, out = q[0].xy, 0, 0
            for i in range(3):
                ang += a[i]
                e = p + V((math.cos(ang), math.sin(ang))) * size[i]
                m, u = intersect_point_line(c.xy, p, e)
                d = (c.xy - (p if u < 0 else e if u > 1 else m)).length - thick[i] - THICK
                out += (d * d if d > 0 else 30 * d * d) * (.4, 1, 1)[i]
                p = e
            # Fingertip returns to the palm, not through it.
            low = base.y + .012 - p.y
            return out + (20 * low * low if low > 0 and p.x < base.x else 0) + 2e-6 * sum((a[i] - (1.1, 1.3, .8)[i]) ** 2 for i in range(3))

        best = min((cost((a, b, d)), (a, b, d)) for a in np.arange(.2, 1.6, .07) for b in np.arange(.3, 1.95, .07) for d in np.arange(.1, 1.35, .1))
        ang = 0
        for i in range(3):
            ang += best[1][i]
            want = F @ V((math.cos(ang), math.sin(ang), 0))
            g['turn'][f'{f}{i + 1}{n}'] = (js[f][i + 1] - js[f][i]).rotation_difference(want)
        print('finger', n, f, 'curl', [round(math.degrees(x)) for x in best[1]], 'cost mm2', round(best[0] * 1e6, 1))
    # Thumb: lies along the near side of the stick, across from the index finger.
    q = loc['Thumb']
    size = [(q[i + 1] - q[i]).length for i in range(3)]
    rest = [(q[i + 1] - q[i]).normalized() for i in range(3)]
    cross = through + axis * ((loc['Index'][0].z - through.z) / axis.z)
    away = V((-.55, .75, 0))
    away = (away - axis * away.dot(axis)).normalized()
    aim = cross + axis * .016 + away * (THICK + .0085)
    rnd = random.Random(4)

    def thumb_cost(a):
        p, out, dirs = q[0].copy(), 0, []
        rot = Q((0, 0, 1), a[0]) @ Q((0, 1, 0), a[1]) @ Q((1, 0, 0), a[2])
        for i in range(3):
            d = rest[i].copy()
            d.rotate(rot)
            if i:
                hinge = d.cross(V((-.2, 1, 0))).normalized()
                d.rotate(Q(hinge, a[2 + i]))
            e = p + d * size[i]
            for k in (.35, .7, 1):
                x = p.lerp(e, k)
                m, _ = intersect_point_line(x, through, through + axis)
                gap = (x - m).length - THICK - .0085
                out += 25 * gap * gap if gap < 0 else 0
            p = e
            dirs.append(d)
        return out + (p - aim).length_squared + 6e-5 * sum(x * x for x in a), dirs

    best = (9, [0] * 5)
    for step in range(5000):
        w = .5 * .999 ** step + .01
        a = [x + rnd.gauss(0, w) for x in best[1]]
        a[3], a[4] = max(-.2, min(.9, a[3])), max(0, min(1.1, a[4]))
        best = min(best, (thumb_cost(a)[0], a))
    print('thumb', n, 'cost mm2', round(best[0] * 1e6, 1), [round(math.degrees(x)) for x in best[1]])
    for i, d in enumerate(thumb_cost(best[1])[1]):
        g['turn'][f'Thumb{i + 1}{n}'] = (js['Thumb'][i + 1] - js['Thumb'][i]).rotation_difference(F @ d)

# ---------------------------------------------------------------- motion
def euler(x=0, y=0, z=0):
    return Q((0, 0, 1), z) @ Q((0, 1, 0), y) @ Q((1, 0, 0), x)


def limb(a, b, size):
    """Cosine of the first angle of a two-bone limb."""
    return max(-1., min(1., (a * a + size * size - b * b) / (2 * a * size)))


def length(b):
    return (bones[b][1] - bones[b][0]).length


def solve_arm(s, n, sh, tip, way):
    """Hand, wrist and elbow for a stick tip. way = stick yaw, roll of the palm, elbow swing, stick rise (degrees)."""
    g = grip[n]
    yaw, roll, swing, rise = (math.radians(x) for x in way)
    flat = V((0, 1, 0))
    flat.rotate(Q((0, 0, 1), yaw + TURN))
    sd = flat * math.cos(rise) + V((0, 0, math.sin(rise)))
    pn = V((0, 0, -1))
    pn = (pn - sd * pn.dot(sd)).normalized()
    pn.rotate(Q(sd, roll * s))
    R = frame(sd, pn) @ frame(g['axis'], V((0, 1, 0))).transposed()
    wr = tip - sd * (LENGTH * HOLD) - R @ g['point']
    A, B = length('UpperArm' + n), length('Forearm' + n)
    d = wr - sh
    size, most, short = d.length, (A + B) * .985, 0
    if size > most:
        short, d = size - most, d * (most / size)
        wr, size = sh + d, most
    u, c = d / size, limb(A, B, size)
    low = V((0, 0, -1))
    low = (low - u * low.dot(u)).normalized()
    out = V((s, .35, 0))
    out = out - u * out.dot(u)
    out = (out - low * out.dot(low)).normalized()
    hint = low * math.cos(swing) + out * math.sin(swing)
    el = sh + u * A * c + hint * A * math.sqrt(1 - c * c)
    fo = (wr - el).normalized()
    hand = (R @ g['F'].transposed()).to_quaternion()
    return dict(sd=sd, R=R, wr=wr, el=el, fo=fo, hand=hand, short=short, wrist=math.degrees((hand @ g['hd']).angle(fo)))


def torso(st, put):
    lean, twist, side = st['lean'], st['twist'], st['side']
    hips = put('Hips', euler(.06, 0, twist * .15), seat + V((0, BACK, .125 + st['bob'])))
    spine = put('Spine', hips @ euler(lean * .45, side * .5, twist * .35))
    return put('Chest', spine @ euler(lean * .55, side * .5, twist * .5))


# The most natural arm for every drum: straight wrist first, then the usual direction of the stick and a relaxed elbow.
ways = {}
for s, n in SIDES:
    ways[n] = {}
    for drum, pref in REACH[n].items():
        P = {}
        D = {}

        def put(b, d, pos=None):
            p = parent[b]
            D[b] = d
            P[b] = pos if pos is not None else P[p] + D[p] @ (bones[b][0] - bones[p][0])
            return d
        face = math.atan2(heads[drum].x, -heads[drum].y)
        torso(dict(lean=.06, twist=face * .4, side=0, bob=0), put)
        put('Clavicle' + n, D['Chest'])
        sh = P['Clavicle' + n] + D['Clavicle' + n] @ (bones['UpperArm' + n][0] - bones['Clavicle' + n][0])
        found = []
        for lift, rise in ((0, -4), (1, 48)):
            start = found[0][1] if found else [pref, 0, 45, rise]
            start = [*start[:3], rise]
            rnd = random.Random(7)

            def cost(w):
                a = solve_arm(s, n, sh, heads[drum] + V((0, 0, THICK + lift * .36)), w)
                belly = max(0, .27 - (a['wr'] - seat).xy.length) if a['wr'].z < .35 else 0
                return ((a['wrist'] / 22) ** 2 + ((w[0] - pref) / 30) ** 2 + (w[1] / 35) ** 2 + ((w[2] - 40) / 28) ** 2
                        + ((w[3] - rise) / (5 if not lift else 16)) ** 2 + (a['short'] * 40) ** 2 + (belly * 40) ** 2
                        + (.6 * sum(((x - y) / 25) ** 2 for x, y in zip(w[:3], start)) if lift else 0)), a

            best = (cost(start)[0], start)
            for k in range(900):
                spread = 22 * .995 ** k + 1
                w = [x + rnd.gauss(0, spread) for x in best[1]]
                best = min(best, (cost(w)[0], w))
            found.append(best)
        ways[n][drum] = [f[1] for f in found]
        print(n, drum, ' / '.join(f"{[round(x) for x in f[1]]} wrist {cost(f[1])[1]['wrist']:.0f} short {cost(f[1])[1]['short'] * 100:.0f}" for f in found))


def track(n, hits, beats):
    """hits: (beat, drum, strength). Returns beat -> point on the drum, arm way for low and high stick, lift 0..1."""
    hits = sorted((b, d + n if d == 'snare' else d, v) for b, d, v in hits)
    first, last = hits[0], hits[-1]

    def at(b):
        b %= beats
        i = max((k for k in range(len(hits)) if hits[k][0] <= b + 1e-6), default=-1)
        a = hits[i] if i >= 0 else (last[0] - beats, *last[1:])
        c = hits[i + 1] if i + 1 < len(hits) else (first[0] + beats, *first[1:])
        gap, u = c[0] - a[0], (b - a[0]) / (c[0] - a[0])
        p, q = heads[a[1]], heads[c[1]]
        move = smooth(u * 1.2 - .06)
        travel = .28 * (p - q).length * math.sin(math.pi * u)
        if gap > 1.05:
            # Rebound, hover, then wind up during the last beat.
            r, e = b - a[0], c[0] - b
            hover = .24 * math.sin(min(r / .4, 1) * math.pi / 2)
            wind = c[2] * math.sin(math.pi * ((1 - e) ** 1.45)) if e < 1 else 0
            lift = max(hover * smooth(e / .45), wind) if e < 1 else hover
        else:
            lift = (.22 + .78 * min(1, gap)) * c[2] * math.sin(math.pi * u ** 1.35)
        lift = max(0, lift + travel)
        k = min(1, lift)
        way = [(x0 * (1 - move) + x1 * move) * (1 - k) + (y0 * (1 - move) + y1 * move) * k
               for x0, x1, y0, y1 in zip(ways[n][a[1]][0], ways[n][c[1]][0], ways[n][a[1]][1], ways[n][c[1]][1])]
        return p.lerp(q, move), way, lift
    return at


def pose(st):
    D, P = {}, {}

    def put(n, d, pos=None):
        p = parent[n]
        D[n] = d
        P[n] = pos if pos is not None else P[p] + D[p] @ (bones[n][0] - bones[p][0])
        return d

    torso(st, put)
    put('Neck', D['Chest'] @ euler(st['nod'] * .45, 0, st['look'] * .4))
    put('Head', D['Neck'] @ euler(st['nod'] * .55, st['tilt'], st['look'] * .6))
    st['short'], st['tip'] = 0, {}
    ahead, back = V((0, -1, 0)), V((0, 1, 0))
    for s, n in SIDES:
        g = grip[n]
        target, way, lift = st[n]
        way = [*way[:3], way[3] + st['rest']]
        r0 = (bones['UpperArm' + n][1] - bones['UpperArm' + n][0]).normalized()
        r1 = (bones['Forearm' + n][1] - bones['Forearm' + n][0]).normalized()
        girdle = Q()
        for _ in range(3):
            # The shoulder follows a part of the arm's swing.
            put('Clavicle' + n, girdle @ D['Chest'])
            sh = P['Clavicle' + n] + D['Clavicle' + n] @ (bones['UpperArm' + n][0] - bones['Clavicle' + n][0])
            a = solve_arm(s, n, sh, target + V((0, 0, THICK + lift * .36)), way)
            up = (a['el'] - sh).normalized()
            girdle = Q().slerp((D['Chest'] @ r0).rotation_difference(up), .28)
        el, wr, fo, hand, sd = a['el'], a['wr'], a['fo'], a['hand'], a['sd']
        st['short'] = max(st['short'], a['short'])
        hinge = up.cross(fo)
        full = turn(r0, r0.cross(ahead), up, hinge)
        swing = (D['Clavicle' + n] @ r0).rotation_difference(up) @ D['Clavicle' + n]
        put('UpperArm' + n, swing.slerp(full, .3))
        put('UpperTwist' + n, full)
        st['roll' + n] = math.degrees(swing.rotation_difference(full).angle)
        bend = turn(r1, r1.cross(ahead), fo, hinge)
        palm = turn(r1, g['palm'], fo, hand @ g['palm'])
        put('Forearm' + n, bend.slerp(palm, .15))
        put('ForeTwist' + n, bend.slerp(palm, .75))
        put('Hand' + n, hand)
        for b, q in g['turn'].items():
            put(b, hand @ q)
        st['wrist' + n] = a['wrist']
        st['tip'][n] = wr + a['R'] @ g['point'] + sd * (LENGTH * HOLD)
        st['arm' + n] = (el, wr)
        st['stick' + n] = (st['tip'][n], st['tip'][n] - sd * LENGTH)
        ankle, pitch, out = st['foot' + n]
        hp = P['Hips'] + D['Hips'] @ (bones['Thigh' + n][0] - bones['Hips'][0])
        A, B = length('Thigh' + n), length('Shin' + n)
        d = ankle - hp
        size = min(d.length, (A + B) * .99)
        u, c = d.normalized(), limb(A, B, size)
        hint = V((s * .25, -.7, .7))
        hint = (hint - u * hint.dot(u)).normalized()
        kn = hp + u * A * c + hint * A * math.sqrt(1 - c * c)
        up, lo = (kn - hp).normalized(), (ankle - kn).normalized()
        r0 = (bones['Thigh' + n][1] - bones['Thigh' + n][0]).normalized()
        r1 = (bones['Shin' + n][1] - bones['Shin' + n][0]).normalized()
        put('Thigh' + n, turn(r0, r0.cross(back), up, up.cross(lo)))
        put('Shin' + n, turn(r1, r1.cross(back), lo, up.cross(lo)))
        put('Foot' + n, euler(pitch, 0, out))
    return D, P


def pedal(hits, beats):
    def at(b):
        b %= beats
        to = min((h - b) % beats for h in hits)
        since = min((b - h) % beats for h in hits)
        rise = math.exp(-((to - .17) / .11) ** 2) if to < .6 else 0
        return rise * min(1, since / .05)
    return at


def fk_key(name, D, P):
    def world(b):
        return M.Translation(P[b]) @ D[b].to_matrix().to_4x4() @ REST[b].to_3x3().to_4x4()
    p = parent[name]
    if not p:
        return REST[name].inverted() @ world(name)
    return (REST[p].inverted() @ REST[name]).inverted() @ world(p).inverted() @ world(name)


REST = {b: rig.data.bones[b].matrix_local.copy() for b in bones}
for b in rig.pose.bones:
    b.rotation_mode = 'QUATERNION'
rig.animation_data_create()
report = {}


def seg(a, b, c, d):
    """Rough distance of two segments."""
    return min((a.lerp(b, i / 8) - c.lerp(d, k / 8)).length for i in range(9) for k in range(9))


def clip(name, bpm, beats, per_beat, R, L, kicks, hats, nod=.1, bang=0, lean=0, gaze=0, rest=0):
    frames = beats * per_beat
    fps = scene.render.fps
    hand = {'R': track('R', R, beats), 'L': track('L', L, beats)}
    foot_r, foot_l = pedal(kicks, beats), pedal(hats, beats)

    def state(b, extra=0):
        w, ph = 2 * math.pi, b % 1
        r, l = hand['R'](b), hand['L'](b)
        mid = (r[0] + l[0]) / 2
        face = math.atan2(mid.x, -mid.y)
        beat = .5 + .5 * math.cos(w * (ph - .06))
        hit = (.5 + .5 * math.cos(w * (b - .08))) ** 1.25
        breath = math.sin(w * b * 4 / beats) if name == 'idle' else 0
        k, h = foot_r(b), foot_l(b)
        return dict(
            R=r, L=l, rest=rest, bob=-.007 * math.cos(w * ph) * (nod > .05 or bang > 0) + .002 * breath,
            lean=.03 + lean + extra + .12 * nod * math.cos(w * ph) + bang * .42 * hit + .012 * breath,
            side=.05 * math.sin(w * b / 8), twist=face * .5 + .06 * (r[2] - l[2]),
            nod=.10 + nod * beat + bang * (hit - .18) - .6 * extra, look=face * .3 + gaze * math.sin(w * b / beats),
            tilt=.05 * math.sin(w * b / 4) * (1 if nod > .05 else .4),
            footR=(kick + V((0, .13, .135 + .05 * k)), .16 - .32 * k, -.12),
            footL=(hat_pedal + V((0, .10, .135 + .035 * h)), .16 - .24 * h, .25))

    # Lean in just far enough for both hands, spread smoothly over time.
    need = []
    for i in range(frames):
        extra = 0
        while extra < .55:
            st = state(i / per_beat, extra)
            pose(st)
            if st['short'] < .002:
                break
            extra += .02
        need.append(extra)
    wide = round(per_beat * .5)
    need = [max(need[(i + k) % frames] for k in range(-wide, wide + 1)) for i in range(frames)]
    kernel = [math.exp(-(k / (wide * .6)) ** 2) for k in range(-wide, wide + 1)]
    need = [sum(need[(i + k - wide) % frames] * w for k, w in enumerate(kernel)) / sum(kernel) for i in range(frames)]

    action = bpy.data.actions.new(name)
    action.use_fake_user = True
    rig.animation_data.action = action
    before, errors, wrists, rolls, gaps, speed, last = {}, [], [], [], [], [], {}
    for i in range(frames + 1):
        b = i / per_beat
        st = state(b, need[i % frames])
        D, P = pose(st)
        for n, hits in (('R', R), ('L', L)):
            errors += [((st['tip'][n] - heads[d + n if d == 'snare' else d]).length - THICK, n + ' ' + d) for h, d, _ in hits if abs(h - b) < 1e-4]
            wrists.append(st['wrist' + n])
            rolls.append(min(st['roll' + n], 360 - st['roll' + n]))
            if n in last:
                speed.append((st['armR' if n == 'R' else 'armL'][1] - last[n]).length)
            last[n] = st['arm' + n][1]
        gaps.append(min(seg(*st['stickR'], *st['stickL']), seg(*st['armR'], *st['stickL']), seg(*st['stickR'], *st['armL'])))
        at = i / per_beat * 60 / bpm * fps
        for n in bones:
            still = n in digits
            if still and i:
                continue
            local = fk_key(n, D, P)
            q = local.to_quaternion()
            if n in before and before[n].dot(q) < 0:
                q.negate()
            before[n] = q
            pb = rig.pose.bones[n]
            pb.rotation_quaternion = q
            pb.keyframe_insert('rotation_quaternion', frame=at)
            if not parent[n]:
                pb.location = local.to_translation()
                pb.keyframe_insert('location', frame=at)
    print(f'{name}: hits {len(errors)}, worst miss {max(errors)[0] * 100:.1f} cm ({max(errors)[1]}), wrist {np.median(wrists):.0f} / {max(wrists):.0f} deg, arm roll {max(rolls):.0f} deg,'
          f' sticks and arms {min(gaps) * 100:.1f} cm, lean {max(need):.2f} at beat {need.index(max(need)) / per_beat:.1f}, hand {max(speed) * per_beat * bpm / 60:.1f} m/s')
    report[name] = dict(bpm=bpm, beats=beats)
    return action


def run(drum, start, stop, step=1., loud=.7, soft=None):
    out, b, i = [], start, 0
    while b < stop - 1e-6:
        out.append((b, drum, loud if i % 2 == 0 or soft is None else soft))
        b += step
        i += 1
    return out


GROOVES = [
    dict(name='idle', bpm=60, beats=12, per_beat=20, R=[(0, 'snare', .05), (6, 'snare', .08)], L=[(3, 'snare', .06), (9, 'snare', .05)],
         kicks=[0], hats=[0, 6], nod=.02, gaze=.3, lean=-.05, rest=8),
    dict(name='slow', bpm=92, beats=16, per_beat=20,
         R=run('hat', 0, 7) + [(7, 'tom2', .6), (7.5, 'tom1', .5)] + run('hat', 8.5, 13, .5, .6, .42) + [(13, 'tom1', .6), (14, 'tom2', .7), (15, 'floor', .7)],
         L=[(1, 'snare', .85), (3, 'snare', .85), (5, 'snare', .85), (6.5, 'snare', .4), (8, 'crash', .8), (9, 'snare', .85), (11, 'snare', .85), (13.5, 'snare', .5), (14.5, 'tom1', .6)],
         kicks=[0, 2, 2.5, 4, 6, 8, 10, 10.5, 12], hats=[1, 3, 5, 7, 9, 11, 13, 15], nod=.14),
    dict(name='fast', bpm=150, beats=16, per_beat=12,
         R=run('hat', .5, 6, .5, .62, .42) + [(6, 'snare', .5), (6.5, 'tom1', .5), (7, 'tom2', .5), (7.5, 'tom1', .5)] + run('ride', 8.5, 15, .5, .62, .42),
         L=[(0, 'crash', .9), (1, 'snare', .85), (3, 'snare', .85), (5, 'snare', .85), (6.25, 'snare', .45), (6.75, 'tom1', .45), (7.25, 'snare', .5),
            (8, 'crash', .9), (9, 'snare', .85), (11, 'snare', .85), (13, 'snare', .85), (14.5, 'snare', .6), (15, 'snare', .7)],
         kicks=[0, .5, 1.5, 2, 2.5, 3.5, 4, 4.5, 5.5, 6, 7, 8, 8.5, 10, 10.5, 12, 12.5, 14], hats=[1, 3, 5, 7, 9, 11, 13, 15], nod=.1, lean=.04),
    dict(name='headbang', bpm=126, beats=16, per_beat=16,
         R=run('hat', 0, 7) + [(7, 'snare', .7), (7.5, 'tom2', .6)] + run('ride', 8, 15) + [(15, 'tom2', .7)],
         L=[(1, 'snare', 1), (3, 'snare', 1), (5, 'snare', 1), (7.25, 'tom1', .6), (8, 'crash', .9), (9, 'snare', 1), (11, 'snare', 1), (13, 'snare', 1), (14.5, 'snare', .7)],
         kicks=[0, .5, 2, 2.5, 4, 4.5, 6, 6.5, 8, 8.5, 10, 10.5, 12, 12.5, 14, 14.5], hats=[1, 3, 5, 7, 9, 11, 13, 15], nod=0, bang=.62, lean=.02),
]
scene.render.fps = 60
actions = [clip(**g) for g in GROOVES]

# ---------------------------------------------------------------- sticks and export
ends = {e: max((v.co.yz.length for v in stick.data.vertices if v.co.x * e > .85), default=0) for e in (-1, 1)}
nose = 1 if ends[1] < ends[-1] else -1
activate(stick)
stick.data.transform(M.Scale(LENGTH / 1.9, 4))
rig.animation_data.action = None
for b in rig.pose.bones:
    b.matrix_basis = M()
bpy.context.view_layer.update()
sticks = []
for s, n in SIDES:
    g = grip[n]
    o = stick.copy()
    o.name = 'Stick' + n
    scene.collection.objects.link(o)
    way = g['F'] @ g['axis']
    middle = J['wr' + n] + g['F'] @ g['point'] + way * (LENGTH * (HOLD - .5))
    o.parent, o.parent_type, o.parent_bone = rig, 'BONE', 'Hand' + n
    o.matrix_world = M.Translation(middle) @ V((nose, 0, 0)).rotation_difference(way).to_matrix().to_4x4()
    sticks.append(o)
bpy.data.objects.remove(stick)

# The drummer is saved in the kit's own space: the game gives both the same transform.
place = M.Translation((STOOL.x, STOOL.y, FLOOR[1])) @ M.Rotation(-TURN, 4, 'Z') @ M.Scale(SCALE, 4) @ M.Translation((0, 0, -FLOOR[0]))
rig.matrix_world = place
if len(ARGS) > 1:
    bpy.ops.wm.save_as_mainfile(filepath=str(Path(ARGS[1]).resolve()))
for a in actions:
    t = rig.animation_data.nla_tracks.new()
    t.name = a.name
    t.strips.new(a.name, 0, a)
activate(man, *sticks, rig)
OUT.parent.mkdir(parents=True, exist_ok=True)
bpy.ops.export_scene.gltf(filepath=str(OUT), use_selection=True, export_image_format='JPEG', export_jpeg_quality=90,
                          export_animation_mode='NLA_TRACKS', export_force_sampling=True, export_optimize_animation_size=True,
                          export_extras=False)
print('CLIPS', json.dumps(report))
