# SPDX-License-Identifier: GPL-3.0-or-later
"""Skeleton and movements for the people in the hall: the audience and the dancers on the podiums.

blender --background --factory-startup --disable-autoexec --python-exit-code 1 --python tools/audience.py \
        -- <name> <body.blend from tools/people.py> <out.glb> <preview.blend>

A skeleton of 19 bones, for the audience 6 more in the hands, gets its joints from the table below, the weights are Blender's own (the arms stand well away from
the body). The movements of the audience are made here, in beats of 120 a minute; dances and talking come from the clips
of the singers (assets/band/live/hall-motion.npz, tools/clip_motion.py). Feet at zero, face to -Y, height 1.9.
Compression: docs/grafiki.md. The game draws them all at once (src/scene/crowd.ts).
"""
import math
import pathlib
import sys

import bpy
import numpy as np
from mathutils import Quaternion as Q, Vector as V, kdtree

WHO, SOURCE, OUT, PREVIEW = sys.argv[sys.argv.index('--') + 1:]
MOTION = pathlib.Path(__file__).parent.parent / 'assets/band/live/hall-motion.npz'
FPS, BEAT = 30, 15      # frames of one beat
up, front = V((0, 0, 1)), V((0, -1, 0))

# Half of the body, read off a front and a side view: x, y, z. Every body is 1.9 high.
BODIES = dict(
    man=dict(hip=(.085, .02, .892), knee=(.13, .02, .496), ankle=(.155, .07, .089), shoulder=(.195, .035, 1.498), elbow=(.387, .035, 1.276), wrist=(.55, -.03, 1.072), tip=(.61, -.05, .927), neck=1.552, head=1.652),
    woman=dict(hip=(.09, .02, .892), knee=(.11, .02, .496), ankle=(.145, .055, .112), shoulder=(.185, .02, 1.498), elbow=(.342, .03, 1.288), wrist=(.48, -.03, 1.078), tip=(.563, -.05, .892), neck=1.552, head=1.642),
    dancer=dict(hip=(.095, -.005, .95), knee=(.154, -.03, .552), ankle=(.209, .028, .13), shoulder=(.178, .01, 1.495), elbow=(.262, .02, 1.232), wrist=(.375, -.057, 1.001), tip=(.43, -.09, .83), neck=1.55, head=1.654),
    goth=dict(hip=(.085, .02, .98), knee=(.15, .03, .55), ankle=(.178, .05, .11), shoulder=(.165, .03, 1.51), elbow=(.29, .03, 1.31), wrist=(.40, 0, 1.09), tip=(.46, -.02, .95), neck=1.56, head=1.65),
    crop=dict(hip=(.085, .01, .97), knee=(.145, .03, .53), ankle=(.175, .06, .11), shoulder=(.165, .02, 1.50), elbow=(.285, .02, 1.27), wrist=(.375, -.01, 1.05), tip=(.435, -.02, .91), neck=1.56, head=1.65),
    rock=dict(hip=(.10, .02, .90), knee=(.175, .0, .52), ankle=(.24, .01, .13), shoulder=(.20, .05, 1.49), elbow=(.303, .058, 1.235), wrist=(.41, -.01, 1.0), tip=(.475, -.03, .85), neck=1.55, head=1.65),
    blonde=dict(hip=(.095, .02, .95), knee=(.165, .0, .56), ankle=(.255, .0, .13), shoulder=(.175, .02, 1.515), elbow=(.262, .03, 1.265), wrist=(.37, -.005, 1.04), tip=(.44, -.03, .88), neck=1.565, head=1.67),
    shirt=dict(hip=(.109, -.032, .998), knee=(.181, -.008, .53), ankle=(.22, -.011, .116), shoulder=(.198, -.019, 1.51), elbow=(.353, -.034, 1.349), wrist=(.49, -.168, 1.21), tip=(.60, -.24, 1.06), neck=1.592, head=1.67),
    tank=dict(hip=(.10, -.045, .97), knee=(.146, -.035, .53), ankle=(.182, -.012, .10), shoulder=(.19, -.02, 1.53), elbow=(.375, -.045, 1.315), wrist=(.475, -.205, 1.19), tip=(.585, -.30, 1.055), neck=1.58, head=1.665),
    jacket=dict(hip=(.09, .02, .96), knee=(.155, .02, .53), ankle=(.185, .05, .11), shoulder=(.19, .03, 1.53), elbow=(.31, .02, 1.31), wrist=(.44, -.02, 1.10), tip=(.54, -.04, .93), neck=1.56, head=1.66),
)
BODIES['dancer2'] = BODIES['blonde']     # the same model
JOINTS = BODIES.get(WHO) or BODIES[dict(long='man', short='rock', plaid='shirt', curly='woman', wavy='tank')[WHO]]
DANCES = WHO.startswith('dancer')
BARE = DANCES or WHO in ('goth', 'crop', 'blonde', 'tank', 'wavy')       # no sleeves
ARM = .06 if BARE else .095                                              # thickness of an arm with its sleeve

bpy.ops.wm.open_mainfile(filepath=SOURCE)
bodies = [bpy.data.objects[n] for n in ('Near', 'Mid', 'Far')]

# ---------------------------------------------------------------- skeleton
J = {k: V(v) for k, v in JOINTS.items() if isinstance(v, tuple)}
side = lambda p, s: V((p.x * s, p.y, p.z))
back = J['hip'].y + .01


def measure(s):
    """The hand as it is in the mesh: the table is a few centimetres off and says nothing about fingers. Everything on the left side."""
    P = np.array([v.co for v in bodies[0].data.vertices]) * (s, 1, 1)
    wrist, tip, hip, knee = (np.array(J[k]) for k in ('wrist', 'tip', 'hip', 'knee'))
    leg = knee - hip
    u = np.clip((P - hip) @ leg / (leg @ leg), 0, 1)
    apart = np.linalg.norm(P - hip - u[:, None] * leg, axis=1)
    size, a = (.178 if WOMAN else .192), (tip - wrist) / np.linalg.norm(tip - wrist)
    q = P - wrist
    near = np.linalg.norm(q - (q @ a)[:, None] * a, axis=1)
    H = P[(q @ a > -.12) & (near < .11) & (near < apart - .015)]
    for _ in range(4):
        t = H @ a
        end = H[t > np.quantile(t, .96)].mean(0)
        cut = H[abs((H - end) @ a + size) < .014]
        start = np.median(cut, 0)
        a = (end - start) / np.linalg.norm(end - start)
        # The table points past the hand: look again around the line that was found.
        q = P - start
        near = np.linalg.norm(q - (q @ a)[:, None] * a, axis=1)
        H = P[(q @ a > -.05) & (q @ a < size * 1.3) & (near < .10) & (near < apart - .015)]
    t = (H - start) @ a / size
    palm = H[(t > .64) & (t < 1.02)]                    # fingers without the thumb
    n = np.linalg.eigh(np.cov((palm - palm.mean(0)).T))[1][:, 0]
    n = n - a * (n @ a)
    n *= np.sign(n[0]) / np.linalg.norm(n)              # out of the back of the hand
    w = np.cross(n, a)
    w *= -np.sign(w[1])                                 # towards the thumb
    x = (H - start) @ w
    low, high = np.quantile(x[(t > .76) & (t < 1.1)], (.02, .98))
    thumb = H[(t > .3) & (t < .75) & (x > high * .97 + .004)]
    top = thumb[np.argsort(-((thumb - start) @ (w + a * .6)))[:max(3, len(thumb) // 8)]].mean(0)
    # The elbow halves the arm, a little below its middle, wherever the table has it.
    shoulder, elbow = (np.array(J[k]) for k in ('shoulder', 'elbow'))
    one, two_ = np.linalg.norm(elbow - shoulder), np.linalg.norm(start - elbow)
    far = .545 * (one + two_)
    at, way = (shoulder + (elbow - shoulder) * far / one, elbow - shoulder) if far < one else (elbow + (start - elbow) * (far - one) / two_, start - elbow)
    way = way / np.linalg.norm(way)
    ring = P[(abs((P - at) @ way) < .02) & (np.linalg.norm(P - at, axis=1) < ARM * 1.1)]
    elbow = at * .4 + ring.mean(0) * .6 if len(ring) > 5 else at
    print(WHO, 'elbow moved', round(float(np.linalg.norm(elbow - J['elbow'])), 3), 'arm', round(float(np.linalg.norm(elbow - shoulder)), 3), round(float(np.linalg.norm(start - elbow)), 3))
    print(WHO, 'hand', s, 'wrist moved', round(float(np.linalg.norm(start - wrist)), 3), 'fingers', round(float(high - low), 3), 'thumb', len(thumb))
    return dict(size=size, elbow=elbow, start=start, end=end, a=a, n=n, w=w, low=low, high=high, thumb=top)


WOMAN = WHO in ('goth', 'crop', 'blonde', 'tank', 'wavy', 'curly')
HANDS = {} if DANCES else {s: measure(s) for s in (-1, 1)}
FINGERS = ('Fingers', 'Tips', 'Thumb')


def joint(k, s):
    if HANDS and k in ('elbow', 'wrist', 'tip'):
        return side(V(HANDS[s][{'elbow': 'elbow', 'wrist': 'start', 'tip': 'end'}[k]]), s)
    return side(J[k], s)


def in_hand(P, s):
    """Along the hand (0 at the wrist, 1 at the tips), across it, and how much of a point is thumb."""
    h = HANDS[s]
    q = P * (s, 1, 1) - h['start']
    t, x = q @ h['a'] / h['size'], q @ h['w']
    thumb = np.clip((x - h['high'] * (.80 + .17 * np.clip((t - .4) / .6, 0, 1))) / .010, 0, 1) * np.clip((t - .12) / .16, 0, 1) * (t < .78)
    return t, x, thumb


def together(body):
    """Fingers lie next to each other instead of standing apart like a star."""
    P = np.array([v.co for v in body.data.vertices])
    for s, h in HANDS.items():
        t, x, thumb = in_hand(P, s)
        wish = (.060 if WOMAN else .068) / max(h['high'] - h['low'], .01)
        mid = (h['high'] + h['low']) / 2
        part = np.clip((t - .45) / .3, 0, 1) * (1 - thumb) * (t < 1.2) * (abs(x - mid) < .09) * (np.linalg.norm(P * (s, 1, 1) - h['start'], axis=1) < h['size'] * 1.25)
        P += ((mid - x) * (1 - min(wish, 1)) * part)[:, None] * h['w'] * (s, 1, 1)
    body.data.vertices.foreach_set('co', P.astype(np.float32).ravel())
    body.data.update()


hips, neck, head = V((0, back, J['hip'].z + .05)), V((0, J['shoulder'].y + .01, JOINTS['neck'])), V((0, J['shoulder'].y - .005, JOINTS['head']))
spine, chest = hips.lerp(neck, .28), hips.lerp(neck, .58)
bones = {'Hips': (hips, spine, None), 'Spine': (spine, chest, 'Hips'), 'Chest': (chest, neck, 'Spine'), 'Neck': (neck, head, 'Chest'), 'Head': (head, head + V((0, 0, .22)), 'Neck')}
for s, n in ((-1, 'R'), (1, 'L')):
    a, b, c, d = (joint(k, s) for k in ('shoulder', 'elbow', 'wrist', 'tip'))
    bones['Clavicle' + n] = (V((.03 * s, a.y, a.z - .005)), a, 'Chest')
    bones['UpperArm' + n], bones['Forearm' + n], bones['Hand' + n] = (a, b, 'Clavicle' + n), (b, c, 'UpperArm' + n), (c, d, 'Forearm' + n)
    if HANDS:
        knuckle, middle = c.lerp(d, .47), c.lerp(d, .74)
        h = HANDS[s]
        bones['Hand' + n] = (c, knuckle, 'Forearm' + n)
        bones['Fingers' + n], bones['Tips' + n] = (knuckle, middle, 'Hand' + n), (middle, d, 'Fingers' + n)
        bones['Thumb' + n] = (side(V(h['start'] + h['a'] * h['size'] * .2 + h['w'] * h['high'] * .55), s), side(V(h['thumb']), s), 'Hand' + n)
    a, b, c = (side(J[k], s) for k in ('hip', 'knee', 'ankle'))
    bones['Thigh' + n], bones['Shin' + n] = (a, b, 'Hips'), (b, c, 'Thigh' + n)
    bones['Foot' + n] = (c, V((c.x + .02 * s, c.y - .15, .02)), 'Shin' + n)
rig = bpy.data.objects.new(WHO.capitalize() + 'Rig', bpy.data.armatures.new(WHO))
bpy.context.collection.objects.link(rig)
bpy.context.view_layer.objects.active = rig
bpy.ops.object.mode_set(mode='EDIT')
for n, (a, b, p) in bones.items():
    e = rig.data.edit_bones.new(n)
    e.head, e.tail = a, b
    e.parent = rig.data.edit_bones[p] if p else None
    e.use_deform = n[:-1] not in FINGERS        # these get their share of the hand by shape
bpy.ops.object.mode_set(mode='OBJECT')


def heat(size):
    """Blender's own weights, on a closed shape around the whole body: the light mesh has too many loose parts for them."""
    o = bpy.data.objects['Shape'].copy()
    o.data = o.data.copy()
    bpy.context.collection.objects.link(o)
    bpy.ops.object.select_all(action='DESELECT')
    o.select_set(True)
    bpy.context.view_layer.objects.active = o
    m = o.modifiers.new('closed', 'REMESH')
    m.mode, m.voxel_size = 'VOXEL', size
    bpy.ops.object.modifier_apply(modifier='closed')
    rig.select_set(True)
    bpy.context.view_layer.objects.active = rig
    bpy.ops.object.parent_set(type='ARMATURE_AUTO')
    names = [g.name for g in o.vertex_groups]
    W = np.zeros((len(o.data.vertices), len(names)))
    for v in o.data.vertices:
        for g in v.groups:
            W[v.index, g.group] = g.weight
    P = np.array([v.co for v in o.data.vertices])
    have = np.flatnonzero(W.sum(1) > .01)
    print(WHO, 'weights on', len(have), 'of', len(P))
    if len(have) < .9 * len(P):
        bpy.data.objects.remove(o)
        return None
    assert set(names) == {n for n in bones if n[:-1] not in FINGERS}
    tree = kdtree.KDTree(len(have))
    for i in have:
        tree.insert(P[i], i)
    tree.balance()
    bpy.data.objects.remove(o)
    return names, W, tree


# The solver gives up on some shapes; a little finer or coarser one works.
names, warm, tree = next(h for h in map(heat, (.013, .0115, .015, .01, .018)) if h)
bpy.data.objects.remove(bpy.data.objects['Shape'])
col = {n: i for i, n in enumerate(names)}


def bind(body):
    P = np.array([v.co for v in body.data.vertices])
    C = np.array([c.color[:3] for c in body.data.color_attributes['Color'].data])
    W = np.array([warm[[q[1] for q in tree.find_n(p, 4)]].mean(0) for p in P])
    body.parent = rig
    body.modifiers.new('rig', 'ARMATURE').object = rig
    # Hair hangs from the head and lies on the chest, it never follows an arm. Hats and faces belong to the head.
    down = np.clip((P[:, 2] - neck.z + .16) / .2, 0, 1)[:, None]
    hang = np.zeros_like(W)
    hang[:, col['Head']], hang[:, col['Chest']] = down[:, 0], 1 - down[:, 0]
    hair = np.clip(C[:, :1] * 1.6 - .3, 0, 1)
    W = W * (1 - hair) + hang * hair
    # An arm moves only what belongs to it: no strands of hair, no edge of a vest, no side of a shirt.
    for s, n in ((-1, 'R'), (1, 'L')):
        mine = [col[k + n] for k in ('UpperArm', 'Forearm', 'Hand')]
        path = [np.array(joint(k, s)) for k in ('shoulder', 'elbow', 'wrist', 'tip')]
        far, past = np.full(len(P), 9.), np.zeros(len(P))
        for k in range(3):
            d = path[k + 1] - path[k]
            u = np.clip((P - path[k]) @ d / (d @ d), 0, 1 if k < 2 else 2)
            q = np.linalg.norm(P - path[k] - u[:, None] * d, axis=1)
            past, far = np.where(q < far, k + u, past), np.minimum(far, q)
        belongs = 1 - np.clip((far / ARM - 1) / .3, 0, 1)
        if BARE:
            belongs = belongs * (1 - np.clip(C[:, 1] * 2 - .4, 0, 1) * (past < 1.4))
        # Fingers spread far from the line and bare elbows bend away from it: there the skeleton already knows.
        held = W[:, mine].sum(1) > .5
        belongs = np.where((past > 1.4) & held, 1, belongs)
        if BARE:
            belongs = np.where((past > .3) & held & (C.max(1) < .3), 1, belongs)
        low = np.clip((J['shoulder'].z - .02 - P[:, 2]) / .06, 0, 1)       # the top of the shoulder is left as it is
        take = W[:, mine].sum(1) * (1 - belongs) * low
        W[:, mine] *= (1 - (1 - belongs) * low)[:, None]
        u = np.clip((P[:, 2] - spine.z) / (neck.z - .12 - spine.z), 0, 1)
        W[:, col['Chest']] += take * u
        W[:, col['Spine']] += take * (1 - u)
        # And what is clearly arm hangs on nothing else.
        sure = belongs * np.clip((past - .35) / .25, 0, 1)
        others = [i for i in range(W.shape[1]) if i not in mine]
        lost = (W[:, others] * sure[:, None]).sum(1)
        W[:, others] *= (1 - sure)[:, None]
        W[:, col['UpperArm' + n]] += lost * (past < 1)
        W[:, col['Forearm' + n]] += lost * (past >= 1) * (past < 2)
        W[:, col['Hand' + n]] += lost * (past >= 2)
    # Hair and clothes that are one piece with the shoulder: the change from one bone to the other is spread out there.
    edges = np.array([e.vertices[:] for e in body.data.edges])
    a, b = np.r_[edges[:, 0], edges[:, 1]], np.r_[edges[:, 1], edges[:, 0]]
    count = np.bincount(a, minlength=len(P)).clip(1)[:, None]
    near = np.min([np.linalg.norm(P - np.array(side(J['shoulder'], s)) + [0, 0, .04], axis=1) for s in (-1, 1)], 0)
    share = np.clip((.21 - near) / .06, 0, 1)[:, None] * .5
    for _ in range(14):
        total = np.zeros_like(W)
        np.add.at(total, a, W[b])
        W = W * (1 - share) + total / count * share
    top = np.clip((P[:, 2:] - head.z + .02) / .05, 0, 1) * (abs(P[:, :1]) < .22)
    only = np.zeros_like(W)
    only[:, col['Head']] = 1
    W = W * (1 - top) + only * top
    # Fingers and the thumb take their part of the hand.
    more = [n for n in bones if n[:-1] in FINGERS]
    W = np.c_[W, np.zeros((len(W), len(more)))]
    at = {n: len(names) + i for i, n in enumerate(more)}
    for s, n in ((-1, 'R'), (1, 'L')) if HANDS else ():
        t, x, thumb = in_hand(P, s)
        hand = W[:, col['Hand' + n]].copy()
        bend, last = np.clip((t - .41) / .12, 0, 1), np.clip((t - .69) / .10, 0, 1)
        W[:, at['Thumb' + n]] = hand * thumb
        W[:, at['Tips' + n]] = hand * (1 - thumb) * last
        W[:, at['Fingers' + n]] = hand * (1 - thumb) * bend * (1 - last)
        W[:, col['Hand' + n]] = hand * (1 - thumb) * (1 - bend)
    # Four bones each.
    W[W < np.sort(W, 1)[:, -4:-3]] = 0
    W /= W.sum(1, keepdims=True)
    for i_, n in enumerate([*names, *more]):
        g = body.vertex_groups.new(name=n)
        w = W[:, i_]
        for i in np.flatnonzero(w > .002):
            g.add([int(i)], float(w[i]), 'REPLACE')


for body in bodies:
    if HANDS:
        together(body)
    bind(body)
for n in bones:
    rig.data.bones[n].use_deform = True

rest = {n: rig.data.bones[n].matrix_local.to_quaternion() for n in bones}
along = {n: (b - a).normalized() for n, (a, b, p) in bones.items()}
long = {n: (b - a).length for n, (a, b, p) in bones.items()}
order = list(bones)
LEG = long['ThighL'] + long['ShinL']


def two(a, target, l1, l2, pole):
    """Middle joint of an arm or a leg that ends at `target`, bent towards `pole`; also the end it can reach."""
    d = target - a
    far = min(d.length, (l1 + l2) * .995)
    d.normalize()
    x = (l1 * l1 - l2 * l2 + far * far) / (2 * far)
    out = (pole - d * pole.dot(d)).normalized()
    return a + d * x + out * math.sqrt(max(l1 * l1 - x * x, 0)), a + d * far


class Pose:
    """World turns and places of all bones, from the hips outwards."""
    def __init__(self, hips_at=V(), hips_turn=Q()):
        self.R, self.P = {'Hips': hips_turn}, {'Hips': bones['Hips'][0] + hips_at}

    def put(self, n, turn):
        p = bones[n][2]
        self.R[n] = turn
        self.P[n] = self.P[p] + self.R[p] @ (bones[n][0] - bones[p][0])

    def aim(self, n, to):
        """Points a bone somewhere with as little twist as possible."""
        self.put(n, Q())
        p = self.R[bones[n][2]]
        self.R[n] = (p @ along[n]).rotation_difference((to - self.P[n]).normalized()) @ p

    def trunk(self, bend, head_turn):
        """Even curve from the hips to the chest; the head on its own."""
        h = self.R['Hips']
        self.put('Spine', h.slerp(bend, .5))
        self.put('Chest', bend)
        self.put('Neck', bend.slerp(head_turn, .45))
        self.put('Head', head_turn)

    def curl(self, n, k):
        """0: a flat hand, 1: a fist."""
        if not HANDS:
            return
        s = 1 if n == 'L' else -1
        h, R = HANDS[s], self.R['Hand' + n]
        a, w, into = (side(V(v), s) for v in (h['a'], h['w'], -h['n']))
        bend, roll = a.cross(into), w.cross(into)
        self.put('Fingers' + n, R @ Q(bend, math.radians(84 * k)))
        self.put('Tips' + n, R @ Q(bend, math.radians(84 * k + 112 * k ** 1.2)))
        self.put('Thumb' + n, R @ Q(bend, math.radians(30 * k)) @ Q(roll, math.radians(62 * k)))

    def arm(self, n, wrist, pole, lift=0., hand=None, palm=None, curl=.38):
        s = 1 if n == 'L' else -1
        c = 'Clavicle' + n
        self.put(c, self.R['Chest'] @ Q((0, 1, 0), -s * lift))
        self.put('UpperArm' + n, self.R[c])
        mid, end = two(self.P['UpperArm' + n], wrist, long['UpperArm' + n], long['Forearm' + n], pole)
        self.aim('UpperArm' + n, mid)
        self.aim('Forearm' + n, end)
        self.put('Hand' + n, self.R['Forearm' + n])
        if hand:
            straight = (self.R['Hand' + n] @ along['Hand' + n]).rotation_difference(hand.normalized())
            # A wrist gives way by some thirty degrees, a hand never stands across its arm.
            share = min(.95 if palm else .7, math.radians(34) / max(straight.angle, 1e-3))
            self.R['Hand' + n] = Q().slerp(straight, share) @ self.R['Hand' + n]
        if palm:
            # The forearm carries a part of the turn, as it does in a real arm.
            d = self.R['Hand' + n] @ along['Hand' + n]
            flat = lambda v: (v - d * v.dot(d)).normalized()
            a, b = flat(self.R['Hand' + n] @ (side(V(-HANDS[s]['n']), s) if HANDS else V((-s, 0, 0)))), flat(palm)
            turn = max(-1.5, min(1.5, math.atan2(a.cross(b).dot(d), a.dot(b))))
            self.R['Hand' + n] = Q(d, turn) @ self.R['Hand' + n]
            self.R['Forearm' + n] = Q(self.R['Forearm' + n] @ along['Forearm' + n], turn * .5) @ self.R['Forearm' + n]
        self.curl(n, curl)

    def leg(self, n, ankle, foot=Q()):
        s = 1 if n == 'L' else -1
        self.put('Thigh' + n, self.R['Hips'])
        mid, end = two(self.P['Thigh' + n], ankle, long['Thigh' + n], long['Shin' + n], foot @ V((s * .22, -1, 0)))
        self.aim('Thigh' + n, mid)
        self.aim('Shin' + n, end)
        self.put('Foot' + n, foot)


clips = {}


def bake(name, count, pose_at):
    """`count` frames that close a loop: the last one equals the first."""
    action = clips[name] = bpy.data.actions.new(name)
    rig.animation_data_create()
    rig.animation_data.action = action
    last = {}
    for f in range(count + 1):
        p = pose_at(f)
        for n in order:
            b = rig.pose.bones[n]
            b.rotation_mode = 'QUATERNION'
            up_ = bones[n][2]
            local = (p.R[up_].inverted() @ p.R[n]) if up_ else p.R[n]
            q = rest[n].inverted() @ local @ rest[n]
            if n in last and q.dot(last[n]) < 0:
                q = -q
            b.rotation_quaternion = last[n] = q
            b.keyframe_insert('rotation_quaternion', frame=f)
        b = rig.pose.bones['Hips']
        b.location = rest['Hips'].inverted() @ (p.P['Hips'] - bones['Hips'][0])
        b.keyframe_insert('location', frame=f)


# ---------------------------------------------------------------- movements of the audience, in beats
wave = lambda t, beats=1., at=0.: math.sin(2 * math.pi * (t / beats + at))
pulse = lambda t: .5 + .5 * math.cos(2 * math.pi * t)       # 1 on the beat
tilt = lambda fwd=0., aside=0., turn=0.: Q(up, math.radians(turn)) @ Q((0, 1, 0), math.radians(aside)) @ Q((1, 0, 0), math.radians(fwd))
sh, wide = J['shoulder'], .13


def stand(t, drop=0., aside=0., fwd=0., lean=0., turn=0., nod=0., look=0., jump=0., feet=.0):
    """Trunk and legs: knees give by `drop`, the weight goes to the side, the chest follows a little later."""
    p = Pose(V((aside, .02 * fwd / 10, jump - drop)), tilt(fwd * .3, lean * .4, turn * .5))
    p.trunk(tilt(fwd, -lean, turn), tilt(fwd * .5 + nod, -lean * .3, turn * .6 + look))
    for s, n in ((-1, 'R'), (1, 'L')):
        a = side(J['ankle'], s)
        point = min(jump / .10, 1)
        p.leg(n, V((s * (wide + feet), a.y + s * -.03, a.z + jump * 1.0)), tilt(38 * point, 0, s * 9))
    return p


REACH = long['UpperArmL'] + long['ForearmL']


def arm(p, n, x, y, z, pole=(.35, 1, -.2), lift=0., hand=None, palm=None, curl=.38):
    """Wrist from the shoulder in lengths of the arm, in the space of the chest: x outwards, -y to the stage, z up."""
    s = 1 if n == 'L' else -1
    c = p.R['Chest']
    at = lambda v: c @ V((v[0] * s, v[1], v[2])) if v else None
    p.arm(n, p.P['Chest'] + c @ (side(sh, s) - bones['Chest'][0] + V((x * s, y, z)) * REACH), at(pole), lift, at(hand), at(palm), curl)


def uneven(t, beats, at=0.):
    """Nobody does the same thing twice: every beat of a loop is a little weaker or stronger than the last one."""
    return .86 + .14 * math.sin(2 * math.pi * (t / beats * 3 + at)) * math.cos(2 * math.pi * (t / beats + at * 2))


ELBOWS = (1, -.25, -.1)            # elbows of raised arms point to the side. Forward they look like the paws of a begging dog.
MID = sh.x / REACH              # from the shoulder to the middle of the body


def low(p, n, t, x=.11, y=-.17, z=-.90, curl=.24):
    """A loose arm at the side, it only swings a little."""
    s = 1 if n == 'L' else -1
    arm(p, n, x, y + .05 * wave(t, 4, .25 * s), z + .02 * wave(t, 2, .2 * s), (.5, 1, 0), 0, None, (-1, .1, 0), curl)


def cheer(t):       # fist to the beat: the arm swings from the shoulder and is nearly straight all the time
    k = pulse(t) * uneven(t, 8)
    p = stand(t, .012 + .022 * k, .03 * wave(t, 4), 1 + 3 * k, 3 * wave(t, 4), -8 + 6 * wave(t, 8, .1), 6 * k - 9, 3 * wave(t, 8))
    arm(p, 'R', .13 + .04 * wave(t, 4), -.16 - .30 * (1 - k), .93 - .13 * (1 - k), ELBOWS, .34, None, (-.5, -1, 0), 1)
    low(p, 'L', t)
    return p


def reach(t):       # one open hand high towards the stage, in one line with the arm
    k = pulse(t) * uneven(t, 8)
    p = stand(t, .01 + .016 * k, .035 * wave(t, 8), 2 + 2 * k, -4 + 2 * wave(t, 8), 12 + 4 * wave(t, 8, .1), 4 * k - 9, -7 + 3 * wave(t, 8))
    e = math.radians(56 + 14 * k + 4 * wave(t, 8, .3))
    arm(p, 'L', .10 + .08 * wave(t, 8, .1), -.95 * math.cos(e), .95 * math.sin(e), ELBOWS, .30, None, (0, -math.sin(e), -math.cos(e)), .14 + .10 * k)
    low(p, 'R', t)
    return p


u2 = lambda t: (t % 1) ** .8


def clapping(t, z, y, lift, wide, nod, pole, hand, near=.085, curl=.1):
    """Hands come together fast and open slowly, the body only follows."""
    # Zero on the beat; the way back is quicker than the way out.
    open_ = math.sin(math.pi * u2(t)) ** 1.3
    k, a = (1 - open_) ** 2, uneven(t, 8)
    p = stand(t, .012 + .018 * k, .035 * wave(t, 8), 2 + 1.5 * k, 3 * wave(t, 8, -.05), 4 * wave(t, 8, .2), nod + 3 * k, 7 * wave(t, 8, .3))
    for s, n in ((-1, 'R'), (1, 'L')):
        arm(p, n, -MID + near + wide * open_ * a, y + .015 * s, z + .03 * wave(t, 8, .1) - .03 * open_ + .012 * s, pole, lift, hand, (-1, -.15, 0), curl)
    return p


def clap(t):        # in front of the chest
    return clapping(t, -.18, -.62, .05, .20, -3, (.55, .55, -1), (-.1, -.75, .8))


def applaud(t):     # above the head, for the big moments
    return clapping(t, .86, -.16, .38, .17, -10, (1, .1, 0), None, .10)


def bang(t):        # head down on the beat, horns up
    k = pulse(t - .06) * uneven(t, 8)
    p = stand(t, .025 + .02 * k, .02 * wave(t, 8), 8 + 13 * k, 0, 5 * wave(t, 8), 24 * k - 12, 0, feet=.03)
    for n in 'RL':
        arm(p, n, .10, -.30 - .05 * k, -.84 + .05 * k, (.8, 1, 0), 0, None, (-1, .2, 0), 1)
    return p


def sway(t):        # weight from one foot to the other, hands low
    w = wave(t, 4)
    p = stand(t, .015 + .02 * pulse(t), .06 * w, 2, 6 * wave(t, 4, -.05), 9 * wave(t, 8), 4 * pulse(t) - 4, 8 * wave(t, 8, .2))
    for s, n in ((-1, 'R'), (1, 'L')):
        arm(p, n, .13 + .04 * s * w, -.20 - .12 * wave(t, 4, .1 * s), -.86 + .04 * abs(wave(t, 4, .25 * s)), (.6, 1, 0), 0, None, (-1, .1, 0), .26)
    return p


def jump(t):        # off the ground between the beats, both arms up
    u = t % 1
    high = max(0, 4 * (u - .18) * (.92 - u) / .5476) * .13 * uneven(math.floor(t), 4) if .18 < u < .92 else 0
    k = pulse(t)
    p = stand(t, .035 * k * (high == 0) + .012, .01 * wave(t, 4), 2 + 3 * k, 0, 5 * wave(t, 4), 4 * k - 11, 0, jump=high)
    arm(p, 'R', .12 + .04 * wave(t, 4), -.16 - .12 * k, .94 - .05 * k, ELBOWS, .36, None, (-.5, -1, 0), 1)
    arm(p, 'L', .16 + .05 * wave(t, 4, .25), -.22 - .12 * k, .90 - .06 * pulse(t - .08), ELBOWS, .34, None, (-.3, -1, 0), .25)
    return p


def arms(t):        # both arms from side to side, for slow songs
    w = wave(t, 4)
    p = stand(t, .015 + .012 * pulse(t), .045 * w, 0, 5 * w, 0, -9, 5 * w)
    for s, n in ((-1, 'R'), (1, 'L')):
        arm(p, n, .08 + .22 * w * s, -.16 + .04 * s, .92 - .04 * abs(w) + .02 * s, ELBOWS, .36, None, (-.2, -1, 0), .16 + .05 * s)
    return p


def wait(t):        # before the music: looks around, shifts the weight, one hand comes up now and then
    w = math.tanh(2.2 * wave(t, 16)) / math.tanh(2.2)
    look = 26 * wave(t, 16, .13) * abs(wave(t, 16, .13)) + 9 * wave(t, 8)
    p = stand(t, .012 + .006 * wave(t, 4), .05 * w, 1, 4 * w, 7 * wave(t, 16, .1), 2 * wave(t, 8, .3), look)
    lift = max(0, wave(t, 16, -.2)) ** 2
    arm(p, 'R', .10 - .14 * lift, -.20 - .34 * lift, -.86 + .42 * lift, (.35, 1, -.2), 0, (-.3 * lift, -.4, -.9 + lift))
    arm(p, 'L', .12, -.17 + .03 * wave(t, 8), -.88 + .015 * wave(t, 4))
    return p


# ---------------------------------------------------------------- clips of the singers
SAME = {'Spine': 'Spine1', 'Chest': 'Spine2'}
store = np.load(MOTION)
col = {str(n): i for i, n in enumerate(store['names'])}


def dance(name, clip, count):
    """The clip on this body: the trunk turns the same, the limbs point the same way, the feet stand where they stood."""
    turned, place, base = store[clip + '.turned'], store[clip + '.place'], store[clip[0] + '.rest']
    total = len(turned) - 1

    def pose_at(f):
        # Whole beats of this file, whatever tempo the dance was made in.
        x = f / count * total
        i = min(int(x), total - 1)
        u = x - i
        turn = lambda n: Q(turned[i, col[n]] / 32767).normalized().slerp(Q(turned[i + 1, col[n]] / 32767).normalized(), u)
        at = [V(map(float, place[i, k] * (1 - u) + place[i + 1, k] * u)) for k in range(3)]
        p = Pose(at[0] * LEG, turn('Hips'))
        for n in order[1:]:
            if n[:-1] in ('Thigh', 'Shin', 'Foot') + FINGERS:
                continue
            src = SAME.get(n, n)
            fit = along[n].rotation_difference(V(map(float, base[col[src]]))) if n[-1] in 'LR' and n[:-1] in ('UpperArm', 'Forearm', 'Hand') else Q()
            p.put(n, turn(src) @ fit)
            if n[:-1] == 'Hand':
                p.curl(n[-1], .4)
        for k, n in ((1, 'L'), (2, 'R')):
            foot = turn('Foot' + n)
            ankle = bones['Foot' + n][0] + at[k] * LEG
            ankle.z = max(ankle.z, J['ankle'].z - .01)
            p.leg(n, ankle, foot)
        return p
    bake(name, count, pose_at)


if DANCES:
    dance('danceNight', 'v_danceNight', 16 * BEAT)
    dance('danceArms', 'v_danceArms', 24 * BEAT)
    dance('danceTurn', 'v_danceTurn', 12 * BEAT)
    dance('danceCherish', 'v_danceCherish', 32 * BEAT)
    bake('wait', 16 * BEAT, lambda f: wait(f / BEAT))
else:
    for name, beats, move in (('wait', 16, wait), ('sway', 8, sway), ('arms', 4, arms), ('cheer', 8, cheer), ('reach', 8, reach), ('clap', 8, clap), ('applaud', 8, applaud), ('bang', 8, bang), ('jump', 4, jump)):
        bake(name, beats * BEAT, lambda f, move=move: move(f / BEAT))
    dance('shuffle', 'f_danceShuffle', 20 * BEAT)
    dance('talk', 'f_idle4', 20 * BEAT)

scene = bpy.context.scene
scene.render.fps = FPS
rig.animation_data.action = None
for name, action in clips.items():
    track = rig.animation_data.nla_tracks.new()
    track.name = name
    track.strips.new(name, 0, action)
bpy.ops.wm.save_as_mainfile(filepath=PREVIEW)
bpy.ops.export_scene.gltf(filepath=OUT, export_format='GLB', export_yup=True, export_animation_mode='NLA_TRACKS', export_force_sampling=True,
                          export_optimize_animation_size=False, export_materials='EXPORT', export_image_format='AUTO', export_vertex_color='ACTIVE', export_all_vertex_colors=False)
print('clips', {n: round(a.frame_range[1] / FPS, 2) for n, a in clips.items()})
