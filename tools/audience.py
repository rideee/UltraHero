# SPDX-License-Identifier: GPL-3.0-or-later
"""People in the hall from the author's Meshy models without a skeleton: the audience and the dancers on the podiums.

blender --background --factory-startup --disable-autoexec --python-exit-code 1 --python tools/audience.py \
        -- <man|woman|dancer> <model.obj> <texture.png> <out.glb> <preview.blend>

A skeleton of 19 bones gets its joints from the table below, the weights are Blender's own (the arms stand well away from
the body). The movements of the audience are made here, in beats of 120 a minute; dances and talking come from the clips
of the singers (assets/band/live/hall-motion.npz, tools/clip_motion.py). Feet at zero, face to -Y, height 1.9.
Compression with fewer triangles: docs/grafiki.md. The game draws them all at once (src/scene/crowd.ts).
"""
import math
import pathlib
import sys

import bpy
import numpy as np
from mathutils import Quaternion as Q, Vector as V

WHO, SOURCE, TEXTURE, OUT, PREVIEW = sys.argv[sys.argv.index('--') + 1:]
MOTION = pathlib.Path(__file__).parent.parent / 'assets/band/live/hall-motion.npz'
FPS, BEAT = 30, 15      # frames of one beat
up, front = V((0, 0, 1)), V((0, -1, 0))

# Half of the body, read off a front and a side view: x, y, z. The model is 1.9 high with its middle at zero.
JOINTS = dict(
    man=dict(hip=(.085, .02, -.06), knee=(.13, .02, -.456), ankle=(.155, .07, -.863), shoulder=(.195, .035, .546), elbow=(.387, .035, .324), wrist=(.55, -.03, .12), tip=(.61, -.05, -.025), neck=.60, head=.70),
    woman=dict(hip=(.09, .02, -.06), knee=(.11, .02, -.456), ankle=(.145, .055, -.84), shoulder=(.185, .02, .546), elbow=(.342, .03, .336), wrist=(.48, -.03, .126), tip=(.563, -.05, -.06), neck=.60, head=.69),
    dancer=dict(hip=(.09, .01, .02), knee=(.165, .01, -.374), ankle=(.22, .035, -.84), shoulder=(.168, .019, .57), elbow=(.361, .02, .336), wrist=(.524, -.04, .16), tip=(.63, -.05, .026), neck=.61, head=.70),
)[WHO]
LOW = .952

bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.wm.obj_import(filepath=SOURCE)
body = next(o for o in bpy.data.objects if o.type == 'MESH')
bpy.context.view_layer.objects.active = body
body.select_set(True)
bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
for v in body.data.vertices:
    v.co.z += LOW
body.name = body.data.name = WHO.capitalize()
bpy.ops.object.shade_smooth()
image = bpy.data.images.load(TEXTURE)
image.scale(1024, 1024)
image.pack()
mat = bpy.data.materials.new(WHO.capitalize())
mat.use_nodes = True
tex = mat.node_tree.nodes.new('ShaderNodeTexImage')
tex.image = image
shade = next(n for n in mat.node_tree.nodes if n.type == 'BSDF_PRINCIPLED')
shade.inputs['Roughness'].default_value = .8
mat.node_tree.links.new(tex.outputs['Color'], shade.inputs['Base Color'])
body.data.materials.clear()
body.data.materials.append(mat)

# ---------------------------------------------------------------- skeleton
J = {k: V((v[0], v[1], v[2] + LOW)) for k, v in JOINTS.items() if isinstance(v, tuple)}
side = lambda p, s: V((p.x * s, p.y, p.z))
back = J['hip'].y + .01
hips, neck, head = V((0, back, J['hip'].z + .05)), V((0, J['shoulder'].y + .01, JOINTS['neck'] + LOW)), V((0, J['shoulder'].y - .005, JOINTS['head'] + LOW))
spine, chest = hips.lerp(neck, .28), hips.lerp(neck, .58)
bones = {'Hips': (hips, spine, None), 'Spine': (spine, chest, 'Hips'), 'Chest': (chest, neck, 'Spine'), 'Neck': (neck, head, 'Chest'), 'Head': (head, head + V((0, 0, .22)), 'Neck')}
for s, n in ((-1, 'R'), (1, 'L')):
    a, b, c, d = (side(J[k], s) for k in ('shoulder', 'elbow', 'wrist', 'tip'))
    bones['Clavicle' + n] = (V((.03 * s, a.y, a.z - .005)), a, 'Chest')
    bones['UpperArm' + n], bones['Forearm' + n], bones['Hand' + n] = (a, b, 'Clavicle' + n), (b, c, 'UpperArm' + n), (c, d, 'Forearm' + n)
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
bpy.ops.object.mode_set(mode='OBJECT')
body.select_set(True)
rig.select_set(True)
bpy.ops.object.parent_set(type='ARMATURE_AUTO')
free = [v.index for v in body.data.vertices if not v.groups]
print(WHO, 'triangles', len(body.data.polygons), 'vertices without a bone', len(free))
assert not free
bpy.context.view_layer.objects.active = body
bpy.ops.object.vertex_group_limit_total(limit=4)
bpy.ops.object.vertex_group_normalize_all(lock_active=False)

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

    def arm(self, n, wrist, pole, lift=0., hand=None):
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
            self.R['Hand' + n] = Q().slerp(straight, .7) @ self.R['Hand' + n]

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


def arm(p, n, x, y, z, pole=(.6, .5, -.8), lift=0., hand=None):
    """Wrist from the shoulder, in the space of the chest: x outwards, -y to the stage, z up."""
    s = 1 if n == 'L' else -1
    c = p.R['Chest']
    p.arm(n, p.P['Chest'] + c @ (side(sh, s) - bones['Chest'][0] + V((x * s, y, z))), c @ V((pole[0] * s, pole[1], pole[2])), lift, c @ V((hand[0] * s, hand[1], hand[2])) if hand else None)


def cheer(t):       # fist to the beat, the other arm loose
    k = pulse(t)
    p = stand(t, .025 + .035 * k, .03 * wave(t, 4), 3 + 4 * k, 4 * wave(t, 4), 8 * wave(t, 4, .1), 7 * k - 8, 0)
    arm(p, 'R', .03 + .02 * wave(t, 4), -.17 - .10 * k, .40 - .16 * k, (.9, .3, -.5), .35, (0, -.2, 1))
    arm(p, 'L', .10, -.13 - .03 * k, -.36 + .03 * k, (.7, .8, -.2))
    return p


def clap(t):        # over the head, together on the beat
    k = pulse(t) ** 2
    p = stand(t, .02 + .03 * k, .035 * wave(t, 4), 2 + 2 * k, 5 * wave(t, 4), 0, 3 * k - 10, 6 * wave(t, 4))
    for n in 'LR':
        arm(p, n, -.135 + .20 * (1 - k), -.15, .41 - .02 * k, (1, .1, -.2), .4, (.12, -.1, 1))
    return p


def bang(t):        # head down on the beat, horns up
    k = pulse(t - .06)
    p = stand(t, .05 + .03 * k, .02 * wave(t, 8), 10 + 14 * k, 0, 5 * wave(t, 8), 26 * k - 12, 0, feet=.05)
    arm(p, 'R', .10, -.20 - .04 * k, .30 - .06 * k, (1, .3, -.4), .3, (0, -.3, 1))
    arm(p, 'L', .05, -.20, -.30 + .04 * k, (.8, .7, -.2))
    return p


def sway(t):        # weight from one foot to the other, hands low
    w = wave(t, 4)
    p = stand(t, .015 + .02 * pulse(t), .065 * w, 2, 7 * wave(t, 4, -.05), 9 * wave(t, 8), 5 * pulse(t) - 5, 8 * wave(t, 8, .2))
    for s, n in ((-1, 'R'), (1, 'L')):
        arm(p, n, .07 + .02 * s * w, -.15 - .05 * wave(t, 4, .1 * s), -.33 + .04 * wave(t, 4, .25 * s), (.7, .8, -.2), 0, (-.2, -.7, -.4))
    return p


def jump(t):        # off the ground between the beats, both arms up
    u = t % 1
    high = max(0, 4 * (u - .18) * (.92 - u) / .5476) * .15 if .18 < u < .92 else 0
    k = pulse(t)
    p = stand(t, .07 * k * (high == 0) + .02, .01 * wave(t, 4), 3 + 3 * k, 0, 6 * wave(t, 4), 4 * k - 12, 0, jump=high)
    for s, n in ((-1, 'R'), (1, 'L')):
        arm(p, n, .07 + .03 * wave(t, 4, .25 * s), -.12, .40 - .12 * k, (1, .2, -.4), .4, (0, -.1, 1))
    return p


def arms(t):        # both arms from side to side, for slow songs
    w = wave(t, 4)
    p = stand(t, .015 + .012 * pulse(t), .05 * w, 0, 6 * w, 0, -9, 5 * w)
    for s, n in ((-1, 'R'), (1, 'L')):
        arm(p, n, -.02 + .13 * w * s, -.08, .41, (1, .2, -.3), .4, (.35 * w * s, -.1, 1))
    return p


def wait(t):        # before the music: looks around, shifts the weight, folds the hands
    w = math.tanh(2.2 * wave(t, 16)) / math.tanh(2.2)
    look = 26 * wave(t, 16, .13) * abs(wave(t, 16, .13)) + 9 * wave(t, 8)
    p = stand(t, .012 + .006 * wave(t, 4), .055 * w, 1, 4 * w, 7 * wave(t, 16, .1), 2 * wave(t, 8, .3), look)
    lift = max(0, wave(t, 16, -.2)) ** 2
    arm(p, 'R', .06, -.10 - .12 * lift, -.40 + .22 * lift, (.6, .8, -.3), 0, (-.3 * lift, -.5, -.8 + lift))
    arm(p, 'L', .07, -.08 + .02 * wave(t, 8), -.41 + .01 * wave(t, 4), (.6, .8, -.3))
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
            if n[:-1] in ('Thigh', 'Shin', 'Foot'):
                continue
            src = SAME.get(n, n)
            fit = along[n].rotation_difference(V(map(float, base[col[src]]))) if n[-1] in 'LR' and n[:-1] in ('UpperArm', 'Forearm', 'Hand') else Q()
            p.put(n, turn(src) @ fit)
        for k, n in ((1, 'L'), (2, 'R')):
            foot = turn('Foot' + n)
            ankle = bones['Foot' + n][0] + at[k] * LEG
            ankle.z = max(ankle.z, J['ankle'].z - .01)
            p.leg(n, ankle, foot)
        return p
    bake(name, count, pose_at)


if WHO == 'dancer':
    dance('danceNight', 'v_danceNight', 16 * BEAT)
    dance('danceArms', 'v_danceArms', 24 * BEAT)
    dance('danceTurn', 'v_danceTurn', 12 * BEAT)
    dance('danceCherish', 'v_danceCherish', 32 * BEAT)
    bake('wait', 16 * BEAT, lambda f: wait(f / BEAT))
else:
    for name, beats, move in (('wait', 16, wait), ('sway', 8, sway), ('arms', 4, arms), ('cheer', 4, cheer), ('clap', 4, clap), ('bang', 8, bang), ('jump', 4, jump)):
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
                          export_optimize_animation_size=False, export_materials='EXPORT', export_image_format='AUTO')
print('clips', {n: round(a.frame_range[1] / FPS, 2) for n, a in clips.items()})
