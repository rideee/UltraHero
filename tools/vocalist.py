# SPDX-License-Identifier: GPL-3.0-or-later
"""Vocalist rig, microphone and clips (no Mixamo data).

blender --background --factory-startup --disable-autoexec --python-exit-code 1 \
        --python tools/vocalist.py -- <out.glb> [preview.blend]

Input from assets/band: the static models singer2 and mic, and live/singer2-rig.npz with the joints and skin weights of
the author's own Meshy rig. Skeleton and helpers are in tools/performer.py. Clips are written in beats: waiting (idle*),
singing (sing*), dancing (dance*) and the goodbye (wave). The microphone stays in the right hand all the time.

Directions of the arms are (out, forward, up): out = away from the body on that side.
"""
import json
import math
import sys
import types
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
sys.modules['player'] = types.SimpleNamespace(
    NAME='Vocalist', BODY='singer2', RIG='singer2-rig.npz', EXTRA=(('Mic', 'HandR'),),
    # Back view of the right hand, joints in its pixels.
    VIEW=(-.97716, -.20243, .06475), MID={'R': (-.4672, -.0579, .0047), 'L': (.4665, -.0578, .0041)},
    JOINTS={'Index': ((587, 274), (600, 644)), 'Middle': ((504, 268), (513, 670)), 'Ring': ((427, 274), (421, 650)), 'Pinky': ((364, 300), (344, 587))},
    THUMB=((640, 160), (676, 268), (676, 370), (673, 478)))
from performer import *  # noqa: E402,F403
from performer import cfg  # noqa: E402

MIC = .145                       # size of the microphone model against her
MOUTH = V((0, -.100, .697))      # lips in the rest pose
LIPS = .050                      # from the lips to the middle of the grille
GRILLE, HOLD = .80 * MIC, .02 * MIC   # along the microphone, from its middle: grille and the grip
HANDLE = .0165                   # radius of the handle

mic = load('mic')


# ---------------------------------------------------------------- hands
def settle(residual, x):
    """Damped least squares."""
    x = np.array(x, float)
    lam, r = 1e-2, residual(x)
    for _ in range(60):
        jac = np.stack([(residual(x + d) - r) / 1e-4 for d in np.eye(len(x)) * 1e-4], 1)
        step = np.linalg.solve(jac.T @ jac + lam * np.diag((jac * jac).sum(0) + 1e-6), -jac.T @ r)
        new = residual(x + step)
        if new @ new < r @ r:
            x, r, lam = x + step, new, lam * .4
        else:
            lam *= 4
        if lam > 1e6:
            break
    return x


def thumb_at(n, goal, soft=.4):
    a = settle(lambda x: np.array([*((finger(n, 'Thumb', x)[1] - goal) / .002), *(x / soft), min(0, x[3]) / .03]), (0, 0, 0, .2))
    return a, (finger(n, 'Thumb', a)[1] - goal).length


INWARD = {n: math.copysign(1, hand[n]['loc']['Thumb'][1].z) for n in 'LR'}   # hand axis z towards the thumb


def grip():
    """Fingers of the right hand closed around the handle, the thumb along it. Returns bends, a point and the direction of the axis."""
    n, h = 'R', hand['R']
    slant = .16
    axis = V((-math.sin(slant), 0, INWARD[n] * math.cos(slant)))   # towards the grille
    mid = h['loc']['Middle'][0]
    c0 = V((mid.x + .004, .012 + HANDLE, (h['loc']['Middle'][0].z + h['loc']['Ring'][0].z) / 2))
    out = {}
    for f in FINGERS:
        p = h['loc'][f][0].copy()
        c = c0 + axis * ((p.z - c0.z) / axis.z)
        total, bends = 0, []
        for i in range(3):
            off, r = V((c.x - p.x, c.y - p.y)), HANDLE + .0075
            d = max(off.length, r * 1.001)
            # The end of every phalanx lies on the handle, so that the finger goes round it.
            size = h['size'][f][i]
            want = math.atan2(off.y, off.x) % (2 * math.pi) - math.acos(max(-1, min(1, (size ** 2 + d * d - r * r) / (2 * size * d))))
            bend = max(.05, min((1.35, 1.75, 1.15)[i], want - total))
            total += bend
            bends.append(bend)
            p = p + V((math.cos(total), math.sin(total), 0)) * h['size'][f][i]
        out[f] = np.array((0, *bends))
    goal = c0 + axis * .040 + V((-.006, HANDLE + .006, 0))
    out['Thumb'], miss = thumb_at(n, goal)
    print('grip', {f: [round(math.degrees(v)) for v in a] for f, a in out.items()}, 'thumb', round(miss * 1000, 1), 'mm')
    return out, c0, axis


GRIP, AXIS_AT, AXIS = grip()

CURLS = {
    'loose': ((.22, .30, .16), (.28, .36, .20), (.34, .42, .24), (.38, .46, .26)), 'open': ((.02, .08, .05), (.0, .08, .05), (.02, .10, .06), (.05, .14, .08)),
    'soft': ((.05, .16, .10), (.18, .24, .14), (.28, .32, .18), (.32, .36, .2)), 'fist': ((1.35, 1.6, .9), (1.4, 1.6, .9), (1.42, 1.6, .9), (1.45, 1.55, .9)),
    'point': ((.02, .06, .04), (1.35, 1.6, .9), (1.42, 1.6, .9), (1.45, 1.55, .9)), 'horns': ((.02, .06, .04), (1.4, 1.6, .9), (1.42, 1.6, .9), (.04, .08, .05))}
FAN = {'open': (.16, .03, -.10, -.24), 'loose': (.03, 0, -.02, -.05), 'soft': (.06, .01, -.04, -.10), 'horns': (.10, 0, 0, -.20)}
SHAPES = {'L': {}, 'R': {'mic': GRIP}}
for n in 'LR':
    for k, rows in CURLS.items():
        shape = {f: np.array((INWARD[n] * FAN.get(k, (0, 0, 0, 0))[i], *rows[i])) for i, f in enumerate(FINGERS)}
        if k in ('fist', 'point', 'horns'):
            over = 'Index' if k == 'fist' else 'Middle'
            dirs, tip = finger(n, over, shape[over])
            base = tip - dirs[2] * hand[n]['size'][over][2]
            shape['Thumb'], miss = thumb_at(n, base + V((.004, .013, 0)))
            if miss > .012:
                print('thumb', n, k, round(miss * 1000, 1), 'mm')
        else:
            shape['Thumb'] = np.array((0, 0, 0, .18 if k == 'open' else .3))
        SHAPES[n][k] = shape

# ---------------------------------------------------------------- arms
# wrist from the shoulder, where the elbow points, how the hand bends away from the forearm, where the palm looks
ARMS = {
    'hang': ((.115, .06, -.435), (.2, -1, .1), (0, .12, 0), (-1, .15, 0)),
    'ease': ((.11, .15, -.39), (.3, -1, .1), (-.05, .1, 0), (-.9, -.2, -.2)),
    'hip': ((.096, .060, -.350), (1, -.55, .15), (-.42, .50, -.40), (-1, -.25, -.10)),
    'side': ((.22, .16, -.28), (.3, -1, -.1), (.2, .1, .15), (-.2, .2, -1)),
    'wide': ((.35, .20, .06), (.1, -.5, -1), (.1, .05, .12), (-.1, .75, .55)),
    'offer': ((.16, .36, -.05), (.7, -.2, -1), (.05, .1, .15), (-.25, -.15, 1)),
    'reach': ((.10, .43, .10), (.8, 0, -1), (0, .1, .05), (-.2, .1, -1)),
    'aim': ((.07, .43, .09), (.9, 0, -.8), (0, .05, .0), (-.45, 0, -1)),
    'heart': ((-.085, .222, -.085), (1, .1, -.7), (-.30, -.12, .06), (.1, -1, -.05)),
    # Fingers at the side of the hair, the elbow in front of the body: never behind the head.
    'hair': ((.050, .135, .185), (.9, .35, -.75), (-.22, -.10, .55), (-.95, -.25, .05)),
    'back': ((-.06, -.03, .20), (1, .35, .45), (-.4, -.35, -.35), (-.35, .6, -.1)),
    'up': ((.09, .07, .455), (1, .1, -.1), (0, 0, .1), (-.15, 1, 0)),
    'high': ((.21, .09, .40), (.8, -.2, -.5), (.05, .05, .1), (-.2, 1, 0)),
    'pump': ((.13, .16, .24), (1, 0, -.6), (0, 0, .1), (-.5, .6, 0)),
    'punch': ((.07, .08, .45), (1, .1, -.2), (0, 0, .1), (-.5, .8, 0)),
    'cross': ((-.10, .02, .46), (1, .25, 0), (-.1, 0, .2), (-.1, .8, .3)),
    'waveO': ((.24, .13, .30), (.8, -.3, -.8), (.32, 0, .1), (0, 1, 0)),
    'waveI': ((.10, .13, .34), (.9, -.2, -.7), (-.30, 0, .1), (0, 1, 0)),
    'sweep': ((.27, .32, -.02), (.3, -.2, -1), (.15, .1, .05), (-.05, -.1, -1)),
    'over': ((-.16, .30, .02), (.9, .1, -.6), (-.35, .1, .05), (-.1, -.35, -1)),
    'crown': ((.09, .14, .34), (1, .15, -.35), (-.35, 0, .35), (-.5, .7, .1)),
    'front': ((-.03, .24, -.10), (1, -.15, -.40), (-.32, .05, .05), (-.1, -.6, -.9)),
    'out': ((.19, .20, -.15), (1, -.5, -.3), (.08, .1, -.12), (-.1, -.1, -1)),
    'guard': ((.03, .25, -.15), (.6, -.8, -.5), (-.1, .2, .28), (-.9, -.2, 0)),
    'toss': ((.10, .06, .445), (1, .1, -.1), (-.05, .05, .1), (-.3, .7, .2)),
    'drop': ((.13, .28, -.36), (.6, -.7, .1), (0, .1, 0), (-.7, -.5, 0)),
    'waist': ((.10, .24, -.20), (.9, -.7, -.5), (-.30, .2, .05), (-.4, -.5, -.6)),
    'chest': ((.02, .22, -.20), (.8, -.6, -.5), (-.35, .2, .1), (-.3, -.9, 0)),
    'low': ((.10, .28, -.26), (.6, -.9, -.4), (0, .1, .05), (-.6, -.1, -.6)),
    'kiss': ((-.030, .205, .035), (1, .1, -.9), (-.30, -.05, .30), (.1, -1, -.05)),
}
FIELDS = ('wrist', 'elbow', 'bend', 'palm')


def line(n, keys, beats):
    """keys: (beat, arm pose, hand shape). Arm pose 'mic' = the microphone at the lips."""
    fields, sung, rests, curls = {k: [] for k in FIELDS}, [], [], {f: [] for f in (*FINGERS, 'Thumb')}
    keys = sorted(keys, key=lambda k: k[0])
    for t, name, *shape in keys:
        if name != 'mic':
            for k, v in zip(FIELDS, ARMS[name]):
                fields[k].append((t, np.array(v, float)))
        sung.append((t, np.array((float(name == 'mic'),))))
        rests.append((t, np.array((RESTS.get(name, 0.),))))
        for f in curls:
            curls[f].append((t, SHAPES[n][shape[0] if shape else ('mic' if n == 'R' else 'loose')][f]))

    def at(b):
        st = {k: keys_at(v, b, beats) if v else np.array(ARMS['ease'][FIELDS.index(k)], float) for k, v in fields.items()}
        st['mic'] = float(keys_at(sung, b, beats)[0])
        st['rests'] = float(keys_at(rests, b, beats)[0])
        for f in curls:
            st[f] = keys_at(curls[f], b, beats)
        return st
    return at


# How much a hand follows the hips instead of the chest: lowered hands must clear the moving thighs.
RESTS = {'hip': 1., 'hang': .7}


# ---------------------------------------------------------------- body
def wrap(a):
    return (a + math.pi) % (2 * math.pi) - math.pi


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

    st['short'], st['bent'], st['roll'] = {'L': 0, 'R': 0}, {}, {}
    ahead = V((0, -1, 0))
    for s, n in SIDES:
        h, arm = hand[n], st[n]
        chest = D['Spine2']
        # A hand on the hip moves with the hips, every other pose with the chest.
        held_by = chest.slerp(hips, arm['rests'])
        way = lambda v: held_by @ V((s * v[0], -v[1], v[2]))
        r0 = (bones['UpperArm' + n][1] - bones['UpperArm' + n][0]).normalized()
        r1 = (bones['Forearm' + n][1] - bones['Forearm' + n][0]).normalized()
        A, B = length('UpperArm' + n), length('Forearm' + n)
        at_shoulder = P['Spine2'] + chest @ (bones['UpperArm' + n][0] - bones['Spine2'][0])
        at_hips = P['Hips'] + hips @ (bones['UpperArm' + n][0] - bones['Hips'][0])
        wr, hint, sung = at_shoulder.lerp(at_hips, arm['rests']) + way(arm['wrist']), way(arm['elbow']), arm['mic']
        if sung > 0:
            # The microphone in front of the lips, its tail down, forward and to the side.
            lips = P['Head'] + D['Head'] @ (MOUTH - bones['Head'][0])
            tail = (D['Head'].slerp(chest, .35) @ V((-.30 - st['tail'] * .5, -.80, -.62 + st['tail']))).normalized()
            front = D['Head'] @ V((-.10, -.98, -.12))
            at_mouth = lips + front * LIPS + tail * (GRILLE - HOLD)
            # Around the handle the hand turns so that the wrist stays as straight as it can.
            arm_way = (at_mouth - (at_shoulder + chest @ V((-.10, -.10, -.26)))).normalized()
            x = arm_way - tail * arm_way.dot(tail)
            Fm = frame(AXIS, V((1, 0, 0)))
            hold = (frame(-tail, x) @ Fm.transposed())
            held = (hold @ h['F'].transposed()).to_quaternion()
            wr = wr.lerp(at_mouth - hold @ AXIS_AT, sung)
            hint = hint.lerp(chest @ V((-.75, -.10, -1)), sung)
        girdle = Q()
        for _ in range(3):
            put('Clavicle' + n, girdle @ chest)
            sh = P['Clavicle' + n] + D['Clavicle' + n] @ (bones['UpperArm' + n][0] - bones['Clavicle' + n][0])
            d = wr - sh
            size, most = d.length, (A + B) * .992
            if size > most:
                st['short'][n] = max(st['short'][n], size - most)
                size = most
            u, c = d.normalized(), limb(A, B, size)
            e = (hint - u * hint.dot(u)).normalized()
            el = sh + u * A * c + e * A * math.sqrt(1 - c * c)
            up = (el - sh).normalized()
            rise = max(0., (chest.inverted() @ up).z)
            girdle = Q().slerp((chest @ r0).rotation_difference(up), .16 + .10 * rise)
        wr = sh + u * size
        fo = (wr - el).normalized()
        x = fo + way(arm['bend'])
        free = (frame(x, way(arm['palm'])) @ h['F'].transposed()).to_quaternion()
        hd = free.slerp(held, sung) if sung > 0 else free
        hinge = up.cross(fo)
        full = turn(r0, r0.cross(ahead), up, hinge)
        swing = (D['Clavicle' + n] @ r0).rotation_difference(up) @ D['Clavicle' + n]
        st['roll'][n] = math.degrees(abs(wrap(swing.rotation_difference(full).angle)))
        put('UpperArm' + n, swing.slerp(full, .3))
        put('UpperTwist' + n, full)
        bend = turn(r1, r1.cross(ahead), fo, hinge)
        rest_palm = h['F'].col[1]
        palm = turn(r1, rest_palm, fo, hd @ rest_palm)
        put('Forearm' + n, bend.slerp(palm, .2))
        put('ForeTwist' + n, bend.slerp(palm, .8))
        put('Hand' + n, hd)
        st['bent'][n] = math.degrees((hd @ h['F'].col[0]).angle(fo))
        for f in (*FINGERS, 'Thumb'):
            dirs, _ = finger(n, f, arm[f])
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
        knee = euler(0, 0, yaw + .3 * wrap(st['hip_z'] - yaw))
        e = knee @ V((s * .06, -1, .1))
        e = (e - u * e.dot(u)).normalized()
        kn = hp + u * A * c + e * A * math.sqrt(max(0, 1 - c * c))
        up, lo = (kn - hp).normalized(), (ankle - kn).normalized()
        r0 = (bones['Thigh' + n][1] - bones['Thigh' + n][0]).normalized()
        r1 = (bones['Shin' + n][1] - bones['Shin' + n][0]).normalized()
        back, axis = V((0, 1, 0)), knee @ V((1, 0, 0))
        put('Thigh' + n, turn(r0, r0.cross(back), up, axis))
        put('Shin' + n, turn(r1, r1.cross(back), lo, axis))
        put('Foot' + n, foot)
        put('Toe' + n, foot.slerp(flat, .8))
    put('Mic', D['HandR'])
    return D, P


def walk(moves, beats, n, quick=.62):
    """moves: (beat of the landing, x, y, yaw). As steps() in performer.py, but turns take the short way round."""
    moves = sorted(moves)

    def at(b):
        b %= beats
        i = max((k for k in range(len(moves)) if moves[k][0] <= b), default=-1)
        a, c = moves[i], moves[(i + 1) % len(moves)]
        land = (c[0] - b) % beats
        moved = math.hypot(c[1] - a[1], c[2] - a[2]) + .1 * abs(wrap(c[3] - a[3])) > .004
        u = 1 - land / quick if land < quick and moved else 0
        k = smooth(u)
        x, y = (a[j] + (c[j] - a[j]) * k for j in (1, 2))
        return V((x, y, FEET[n].z + .05 * math.sin(math.pi * u) ** 1.3)), a[3] + wrap(c[3] - a[3]) * k, .32 * math.sin(math.pi * min(1, u * 1.35)) if u < .74 else 0
    return at


report = {}


def clip(name, bpm, beats, per_beat, body, left, right, feet, quick=.62):
    arms = {'L': line('L', left, beats), 'R': line('R', right, beats)}
    foot = {n: walk(feet[n], beats, n, quick) for n in 'LR'}
    action = bpy.data.actions.new(name)
    action.use_fake_user = True
    rig.animation_data.action = action
    before, bent, short, rolls, legs = {}, {'L': [], 'R': []}, {'L': 0, 'R': 0}, {'L': 0, 'R': 0}, 0
    for i in range(round(beats * per_beat) + 1):
        b = i / per_beat
        st = dict(hip_x=0, hip_y=0, hip_z=0, x=0, y=0, z=-.012, lean=0, side=0, twist=0, nod=0, tilt=0, look=0, heelL=0, heelR=0, tail=0, hop=0)
        for k, v in body(b % beats).items():
            st[k] += v
        for n in 'LR':
            st[n] = arms[n](b)
            ball, yaw, heel = foot[n](b)
            st['foot' + n] = (ball + V((0, 0, st['hop'])), yaw, heel + max(0, st['heel' + n]))
        D, P = pose(st)
        for n in 'LR':
            bent[n].append(st['bent'][n])
            rolls[n] = max(rolls[n], st['roll'][n])
            short[n] = max(short[n], st['short'][n])
        legs = max(legs, st['leg'])
        at = b * 60 / bpm * FPS
        for n in bones:
            key = local_key(n, D, P)
            q = key.to_quaternion()
            if n in before and before[n].dot(q) < 0:
                q.negate()
            before[n] = q
            pb = rig.pose.bones[n]
            pb.rotation_quaternion = q
            pb.keyframe_insert('rotation_quaternion', frame=at)
            if n == 'Hips':
                pb.location = key.to_translation()
                pb.keyframe_insert('location', frame=at)
    print(f"{name}: wrist L {np.median(bent['L']):.0f}/{max(bent['L']):.0f} R {np.median(bent['R']):.0f}/{max(bent['R']):.0f} deg, arm roll L {rolls['L']:.0f} R {rolls['R']:.0f},"
          f" arm short L {short['L'] * 100:.1f} R {short['R'] * 100:.1f} cm, leg stretch {legs:.3f}")
    report[name] = dict(bpm=bpm, beats=beats)
    return action


# ---------------------------------------------------------------- waiting (60 bpm, a beat is a second)
def idle1_body(b):
    """Stretching: arms over the head, a long side bend each way, a roll of the neck."""
    breath, side = sin(w * b / 4), shift(b - 3, 16, .45)
    tall, bend, neck = during(b, 5, 13.5, 1.6), during(b, 7, 9.8, 1.2) - during(b, 9.8, 12.8, 1.2), during(b, 19, 25)
    roll = w * (b - 19) / 5
    calm = 1 - tall
    return dict(x=.055 * side * calm - .05 * bend, z=-.012 + .008 * tall - .003 * breath, hip_y=-.075 * side * calm + .07 * bend, hip_z=.10 * sin(w * b / 16), side=.09 * shift(b - 3.4, 16, .4) * calm - .30 * bend,
                twist=.06 * sin(w * b / 16 + 1), lean=.015 * breath - .10 * tall, nod=.03 - .16 * tall + .20 * neck * cos(roll), tilt=-.10 * bend + .24 * neck * sin(roll) + .04 * side,
                look=.24 * sin(w * b / 16 + 2) * calm, heelL=.5 * during(b, 6, 12.5) * .3, heelR=.5 * during(b, 6, 12.5) * .3)


def idle2_body(b):
    """Hand on the hip: looking over the hall, at the band and tapping a foot."""
    breath, side = sin(w * b / 4), shift(b - 2, 32 / 3, .4)
    far, band, tap = during(b, 3, 9), during(b, 12, 17.5), during(b, 20, 29)
    return dict(x=.075 * side, y=.01 * sin(w * b / 8), z=-.016 - .003 * breath, hip_y=-.115 * side, hip_z=.10 * side + .30 * band, side=.13 * shift(b - 2.4, 32 / 3, .4), twist=.24 * band - .10 * side,
                lean=.02 * breath - .03, nod=.02 - .05 * far + .07 * tap * cos(w * b), look=.55 * band + .45 * far * sin(w * (b - 3) / 6), tilt=.07 * shift(b - 3, 32 / 3, .4), heelR=.22 * tap * bump(b, .2))


def idle3_body(b):
    """Waving to the people in front, a point at someone and a laugh."""
    breath, side = sin(w * b / 4), shift(b - 4, 16, .4)
    left, someone = during(b, 2, 9.5), during(b, 14, 20)
    return dict(x=.065 * side, y=-.03 * left - .02 * someone, z=-.016 - .003 * breath - .012 * someone, hip_y=-.09 * side, hip_z=-.16 * left + .20 * someone, side=.10 * shift(b - 4.4, 16, .4), twist=-.12 * left + .15 * someone,
                lean=.04 * left + .07 * someone + .01 * breath, nod=.03 + .06 * someone * cos(w * b), look=-.20 * left + .22 * someone + .28 * sin(w * b / 16 + 1) * during(b, 21, 31), tilt=.09 * left * sin(w * b / 3) - .10 * someone)


def waving(a, c, pace=.8):
    n = round((c - a) / pace)
    return [(a + i * pace, 'waveI' if i % 2 else 'waveO', 'open') for i in range(n + 1)]


# ---------------------------------------------------------------- singing
def verse_body(b):
    """Calm verse: a slow sway, eyes over the crowd."""
    side, down = shift(b - .5, 8, .35), cos(w * b)
    return dict(x=.060 * side, y=.012 * sin(w * b / 8), z=-.018 - .006 * down, hip_y=-.085 * side, hip_z=.08 * side, side=.10 * shift(b - .9, 8, .35), twist=-.09 * side, lean=.02 + .02 * cos(w * (b - .1)),
                nod=.01 + .035 * cos(w * (b - .15)), look=.26 * sin(w * b / 16), tilt=.07 * shift(b - 1.1, 8, .35), heelR=.20 * bump(b, .2) * smooth(side * 2), heelL=.20 * bump(b, .2) * smooth(-side * 2))


def drive_body(b):
    """Fast part: knees in the beat, wide stance, the free fist in the air."""
    down, side = cos(w * b), shift(b - .3, 8, .3)
    return dict(x=.050 * side, y=.015 * sin(w * b / 4), z=-.055 - .024 * down, hip_x=.03 * down, hip_y=-.06 * side, hip_z=.14 * sin(w * b / 8), side=.08 * shift(b - .6, 8, .3), twist=-.14 * sin(w * (b - .3) / 8),
                lean=.10 + .05 * cos(w * (b - .08)), nod=-.04 + .09 * cos(w * (b - .13)), look=.18 * sin(w * b / 16 + 1), tilt=.05 * side, heelL=.30 * bump(b + .5, .16) * smooth(-side + .3), heelR=.30 * bump(b + .5, .16) * smooth(side - .3))


def power_body(b):
    """Long notes: leaning back with the arm wide, then down to the front row."""
    back, front = during(b, 1, 8, 1.6) + during(b, 17, 23, 1.6), during(b, 9, 15.5, 1.5) + .7 * during(b, 25, 31, 1.5)
    down = cos(w * b)
    return dict(x=.04 * sin(w * b / 16), y=.03 * back - .05 * front, z=-.030 - .008 * down - .055 * front, hip_x=-.05 * back + .06 * front, hip_z=.12 * sin(w * b / 16), hip_y=-.05 * sin(w * b / 16), lean=-.20 * back + .27 * front + .015 * down,
                nod=-.13 * back - .20 * front, look=.16 * sin(w * b / 16 + 1), twist=.10 * back * sin(w * b / 8) - .12 * front, tilt=.09 * sin(w * b / 8), tail=.22 * back, heelL=.25 * front)


def story_body(b):
    """Talking to people: small steps, a hand on the heart, a finger at someone."""
    side, down = shift(b - 1, 16, .4), cos(w * b)
    return dict(x=.075 * side, y=.02 * sin(w * b / 8) - .02 * during(b, 8, 13), z=-.024 - .010 * down, hip_y=-.08 * side, hip_z=.20 * sin(w * b / 16), side=.09 * shift(b - 1.4, 16, .4), twist=.10 * sin(w * b / 16 + .5),
                lean=.04 + .06 * during(b, 8, 13) + .02 * down, nod=.02 + .05 * cos(w * (b - .14)), look=.24 * sin(w * b / 16 + .4), tilt=.08 * sin(w * b / 8), heelL=.22 * bump(b + .5, .18) * smooth(-side * 2), heelR=.22 * bump(b + .5, .18) * smooth(side * 2))


# ---------------------------------------------------------------- dancing
def groove_body(b):
    """Step and touch from side to side, hips and shoulders against each other."""
    side = shift(b - .1, 4, .38)
    down = cos(w * b)
    return dict(x=.105 * side, y=.012 * sin(w * b / 2), z=-.045 - .018 * down, hip_y=-.13 * shift(b + .1, 4, .4), hip_z=.16 * side, side=.15 * shift(b - .3, 4, .4), twist=-.20 * shift(b - .15, 4, .4), lean=.04 + .03 * down,
                nod=.03 + .07 * cos(w * (b - .12)), look=.14 * side, tilt=.10 * shift(b - .5, 4, .4))


def rumba_body(b):
    """Side steps of the rumba: out, back and close, the hips roll over the standing leg without a stop."""
    a = w * b / 4
    roll, late = sin(a), sin(a - .55)
    return dict(x=.145 * roll, z=-.058 - .016 * cos(2 * a), hip_y=-.17 * late, hip_z=.20 * sin(a + .5), side=.17 * sin(a - .8), twist=-.24 * sin(a + .2), lean=.02 + .02 * cos(2 * a),
                nod=.02 * cos(w * b), look=.10 * roll, tilt=.09 * sin(a - 1.2))


def flow_body(b):
    """One arm at a time leads, the rest of the body follows: knees soft, hips from side to side."""
    a = w * b / 4
    to = during(b, .4, 3.4, 1) - during(b, 4.4, 7.4, 1)
    up = during(b, 8, 12, .8)
    return dict(x=.095 * sin(a) + .02 * to, z=-.060 - .020 * cos(w * b), hip_x=.03, hip_y=-.15 * sin(a - .4), hip_z=.20 * sin(a + .3) + .12 * to, side=.14 * sin(a - .7) * (1 + .3 * up), twist=.26 * to - .12 * sin(a), lean=.05,
                nod=.04 * cos(w * (b - .15)), look=.40 * to, tilt=.10 * sin(a - 1.1))


def turned(b):
    """Once round in four parts: side, back, other side, front."""
    return -math.pi / 2 * sum(smooth((b - t) / 1.5) for t in (2.4, 6.4, 9.4, 13.4))


def profile_body(b):
    """Round in quarters, low in the knees when she stands sideways, the arms lead."""
    a = turned(b)
    low = abs(sin(a))
    bounce = .5 + .5 * cos(w * (b - .05))
    sway = sin(w * b / 4)
    return dict(x=.06 * sway * (1 - low), y=.05 * low, z=-.045 - .085 * low - .022 * bounce, hip_x=.10 * low, hip_y=-.12 * sin(w * b / 4 - .4) * (1 - low), hip_z=a + .10 * sway, side=.10 * sin(w * b / 4 - .7), twist=-.14 * sin(w * b / 4), lean=.05 + .13 * low + .05 * low * bounce,
                nod=.02 + .06 * cos(w * (b - .15)) - .08 * low, look=-.35 * sin(a), tilt=.06 * sway)


def crowd_body(b):
    """Wide stance, bent forward to the front row, arms thrown one after the other, once up to the crowd."""
    rise = during(b, 11.6, 14.4, .9)
    beat, sway = cos(w * b / 1), sin(w * b / 2)
    hunch = 1 - rise
    return dict(x=.05 * sin(w * b / 4), y=.13 * hunch, z=-.105 - .028 * beat * hunch + .010 * rise, hip_x=.32 * hunch, hip_y=-.06 * sway, hip_z=.10 * sway, lean=.52 * hunch + .07 * beat * hunch, side=.10 * sway, twist=.28 * sway,
                nod=-.42 * hunch + .05 * beat, look=-.14 * sway, tilt=.07 * sin(w * b / 4))


def loose_body(b):
    """Easy groove with the fists at the chest: the weight drops into one hip, the shoulder answers."""
    a = w * b / 4
    drop = .5 + .5 * cos(w * b)
    return dict(x=.080 * sin(a), z=-.050 - .026 * drop, hip_y=-.15 * sin(a - .3), hip_z=.22 * sin(a + .4), side=.20 * sin(a - .6), twist=-.26 * sin(a + .1) + .05 * sin(w * b / 2), lean=.05 + .05 * drop,
                nod=.02 + .07 * cos(w * (b - .15)), look=.18 * sin(w * b / 8), tilt=.17 * sin(a - .9))


def spin_body(b):
    """Four steps in place, a full turn on the spot in bars three and four, and a stop with the hand on the hip."""
    go = smooth((b - 7.4) / 4.4)
    side, down = shift(b - .1, 4, .36), cos(w * b)
    calm = 1 - during(b, 7.2, 12.2, .6)
    pose_ = during(b, 12, 15.8, .5)
    return dict(x=.075 * side * calm - .05 * pose_, z=-.040 - .016 * down * calm + .012 * (1 - calm), hip_z=2 * math.pi * go + .12 * side * calm, hip_y=-.11 * side * calm + .12 * pose_, side=.12 * shift(b - .3, 4, .4) * calm - .13 * pose_,
                twist=-.14 * side * calm + .28 * during(b, 7, 9.4, .7) - .22 * during(b, 10.4, 12.4, .7), look=.55 * during(b, 6.9, 9, .6) - .35 * during(b, 10.2, 12, .6), lean=.03 + .02 * down, nod=.05 * cos(w * (b - .12)) * calm - .05 * pose_, tilt=.08 * side - .08 * pose_)


def jump_body(b):
    """Bouncing with the crowd: up on every beat, arms in the air in the second half."""
    air = max(0, sin(w * (b - .12) / 1)) ** .8
    land = bump(b, .2)
    return dict(hop=.050 * air, x=.03 * sin(w * b / 8), z=-.035 - .060 * land + .050 * air, hip_z=.18 * sin(w * b / 8), hip_x=.05 * land, lean=.08 + .08 * land, nod=.02 + .13 * bump(b - .1, .2), twist=-.12 * sin(w * b / 4), side=.04 * sin(w * b / 4),
                look=.12 * sin(w * b / 8), tilt=.05 * sin(w * b / 4), heelL=.30 * air, heelR=.30 * air)


def strut_body(b):
    """Two steps to the crowd and two back with a swing of the hips, shoulders loose, hair over the shoulder."""
    go = (during(b, .6, 8.4, 2.2))
    swing_ = sin(w * (b + .5) / 2)
    down = cos(w * b)
    return dict(x=.045 * swing_, y=.02 - .22 * go, z=-.038 - .014 * down, hip_y=-.12 * swing_, hip_z=.15 * sin(w * b / 2) + .10 * sin(w * b / 16), side=.11 * sin(w * (b + .3) / 2), twist=-.17 * sin(w * (b - .05) / 2), lean=-.02 + .02 * down,
                nod=.02 + .05 * cos(w * (b - .12)), look=.22 * sin(w * b / 16 + 1), tilt=.08 * sin(w * (b + .1) / 2))


# ---------------------------------------------------------------- goodbye
def wave_body(b):
    """Waving over the head, a kiss to the crowd, a bow and more waving."""
    bow, kiss = during(b, 9.4, 12.4, 1.1), during(b, 5.6, 8.8)
    side = shift(b, 4, .4) * (1 - bow)
    return dict(x=.05 * side, y=.05 * bow, z=-.016 - .03 * bow, hip_x=.32 * bow, hip_y=-.07 * side, lean=.50 * bow + .06 * kiss - .03, side=.07 * side, nod=.25 * bow - .04 * during(b, 0, 5), look=.26 * sin(w * b / 8) * (1 - bow), tilt=.06 * side, twist=.08 * sin(w * b / 8))


def stand(xl=.150, yl=-.075, al=.14, xr=-.150, yr=-.060, ar=-.14):
    return {'L': [(0, xl, yl, al)], 'R': [(0, xr, yr, ar)]}


def pumps(a, c, up='punch', low='pump', shape='fist'):
    return [k for t in range(a, c) for k in ((t, up, shape), (t + .5, low, shape))]


def touches(beats, wide=.215, near=.085, y=-.07):
    """Step out on one foot, bring the other one next to it, and back."""
    out = {'L': [], 'R': []}
    for t in range(0, beats, 4):
        out['L'] += [(t + .1, wide, y, .22), (t + 3.0, wide - .16, y + .01, .10)]
        out['R'] += [(t + 1.0, -near + .02, y + .01, -.10), (t + 2.1, -wide, y, -.22)]
    return out


def around():
    """Feet of the full turn: short steps around the middle while the hips turn."""
    out = {'L': [(0.1, .20, -.07, .20), (3.0, .12, -.06, .12), (4.1, .20, -.07, .20), (7.0, .11, -.06, .14)], 'R': [(1.0, -.12, -.06, -.12), (2.1, -.20, -.07, -.20), (5.0, -.12, -.06, -.12), (6.1, -.20, -.07, -.20)]}
    for n, x, times in (('R', -.10, (8.2, 9.4, 10.6)), ('L', .10, (8.8, 10.0, 11.2))):
        for t in times:
            a = 2 * math.pi * smooth((t + .35 - 7.4) / 4.4)
            out[n].append((t, x * cos(a) + .06 * sin(a), x * sin(a) - .06 * cos(a), a + (.12 if n == 'L' else -.12)))
    out['R'].append((12.0, -.17, -.05, -.18))
    out['L'].append((12.5, .16, -.10, .30))
    return out


def strides():
    out = {'L': [], 'R': []}
    for t, y in ((1, -.13), (3, -.27), (5, -.27), (7, -.20), (9, -.08), (11, -.05), (13, -.05), (15, -.05)):
        out['L'].append((t, .085, y, .10))
    for t, y in ((2, -.21), (4, -.27), (6, -.25), (8, -.13), (10, -.04), (12, -.04), (14, -.04), (16, -.04)):
        out['R'].append((t % 16, -.085, y, -.10))
    return out


def rumba_steps():
    """Left out and close, right out and close, wide, on the ball of the foot."""
    out = {'L': [], 'R': []}
    for t in range(0, 16, 4):
        out['L'] += [(t + .8, .390, -.080, .28), (t + 2.0, .060, -.075, .08)]
        out['R'] += [(t + 2.8, -.390, -.070, -.28), ((t + 4.0) % 16, -.060, -.045, -.08)]
    return out


def quarters():
    """Feet of the turn in quarters: the one on the inside goes first."""
    out = {'L': [], 'R': []}
    for k, t in enumerate((3.0, 7.0, 10.0, 14.0)):
        a = -math.pi / 2 * (k + 1)
        for n, x, late in (('R', -.115, 0), ('L', .115, .7)):
            out[n].append((t + late, x * cos(a) + .06 * sin(a), x * sin(a) - .06 * cos(a), a + (.14 if n == 'L' else -.14)))
    return out


def taps(beats, x=.185):
    """The free foot steps out and comes back under the hip."""
    out = {'L': [], 'R': []}
    for t in range(0, beats, 4):
        out['L'] += [(t + .7, x + .05, -.10, .26), (t + 2.6, x - .05, -.06, .16)]
        out['R'] += [(t + 2.7, -x - .05, -.09, -.26), ((t + 4.6) % beats, -x + .05, -.05, -.16)]
    return out


M_ = lambda *t: [(x, 'mic') for x in t]
actions = [
    clip('idle1', 60, 32, 12, idle1_body,
         [(0, 'hang'), (4, 'hang'), (6.6, 'cross', 'soft'), (12, 'cross', 'open'), (14.6, 'ease', 'soft'), (18, 'hip', 'soft'), (26, 'hip', 'soft'), (28.5, 'hang'), (31, 'hang')],
         [(0, 'hang'), (4.3, 'hang'), (6.8, 'up'), (12, 'up'), (14.8, 'ease'), (20, 'ease'), (24, 'hang'), (31, 'hang')],
         {'L': [(0, .145, -.075, .14), (4.4, .17, -.08, .16), (16, .145, -.075, .14)], 'R': [(0, -.140, -.055, -.14), (4.9, -.165, -.07, -.16), (17, -.140, -.055, -.14)]}),
    clip('idle2', 60, 32, 12, idle2_body,
         [(0, 'hip', 'soft'), (8.8, 'hip', 'soft'), (10.3, 'pump', 'soft'), (11.8, 'hair', 'soft'), (13.4, 'hair', 'loose'), (14.7, 'pump', 'soft'), (16.6, 'hang'), (18, 'hang'), (20.5, 'hip', 'soft'), (30, 'hip', 'soft')],
         [(0, 'hang'), (8, 'hang'), (11, 'ease'), (18, 'low'), (27, 'low'), (30, 'hang')],
         {'L': [(0, .155, -.085, .20), (11, .135, -.03, .34), (18.4, .155, -.085, .20)], 'R': [(0, -.135, -.055, -.14), (12, -.145, -.10, .02), (19, -.135, -.055, -.14)]}),
    clip('idle3', 60, 32, 12, idle3_body,
         [(0, 'hang'), (1.4, 'hang'), *waving(2.8, 8.4), (10.2, 'ease'), (13, 'ease'), (14.8, 'aim', 'point'), (17, 'aim', 'point'), (18.6, 'offer', 'open'), (21, 'hip', 'soft'), (29, 'hip', 'soft'), (31, 'hang')],
         [(0, 'hang'), (10, 'ease'), (20, 'hang'), (22.5, 'low'), (28, 'low'), (31, 'hang')],
         {'L': [(0, .150, -.080, .16), (1.8, .16, -.14, .08), (11, .150, -.080, .16)], 'R': [(0, -.140, -.055, -.14), (13.4, -.15, -.12, -.02), (22, -.140, -.055, -.14)]}),
    clip('sing1', 96, 32, 12, verse_body,
         [(0, 'ease', 'soft'), (3, 'low', 'soft'), (6, 'offer', 'open'), (9, 'offer', 'open'), (11.5, 'heart', 'soft'), (15, 'heart', 'soft'), (18, 'ease', 'soft'), (21, 'side', 'open'), (24, 'side', 'open'), (27, 'hip', 'soft'), (30.5, 'hip', 'soft')],
         M_(0), {'L': [(0, .150, -.080, .16), (16, .165, -.12, .12), (30, .150, -.080, .16)], 'R': [(0, -.140, -.055, -.14), (13, -.155, -.03, -.20), (28, -.140, -.055, -.14)]}),
    clip('sing2', 132, 32, 12, drive_body,
         [(0, 'pump', 'fist'), *pumps(1, 8), (8.6, 'side', 'open'), (11, 'side', 'open'), (12.4, 'aim', 'point'), (15, 'aim', 'point'), *pumps(16, 23), (23.8, 'high', 'horns'), (27.5, 'high', 'horns'), (29.2, 'low', 'fist'), (31, 'low', 'fist')],
         M_(0), {'L': [(0, .235, -.10, .24), (12, .215, -.16, .16), (22, .235, -.10, .24)], 'R': [(0, -.215, -.04, -.22), (9, -.235, .00, -.30), (24, -.215, -.04, -.22)]}),
    clip('sing3', 108, 32, 12, power_body,
         [(0, 'side', 'soft'), (2.6, 'wide', 'open'), (7, 'wide', 'open'), (9.5, 'reach', 'open'), (13, 'reach', 'open'), (15.5, 'chest', 'fist'), (17, 'chest', 'fist'), (19, 'high', 'open'), (23, 'high', 'open'), (25.5, 'offer', 'open'), (29, 'offer', 'open')],
         M_(0), {'L': [(0, .205, -.10, .20), (9.4, .19, -.20, .10), (16.4, .205, -.10, .20), (25.4, .19, -.18, .10), (31.4, .205, -.10, .20)], 'R': [(0, -.185, -.03, -.22)]}),
    clip('sing4', 116, 32, 12, story_body,
         [(0, 'low', 'soft'), (2.6, 'offer', 'open'), (5, 'low', 'soft'), (8.2, 'aim', 'point'), (12.4, 'aim', 'point'), (15, 'heart', 'soft'), (18.5, 'heart', 'soft'), (21, 'hair', 'soft'), (23, 'hair', 'loose'), (25.4, 'wide', 'open'), (28.5, 'wide', 'open')],
         M_(0), {'L': [(0, .165, -.09, .18), (6, .185, -.13, .20), (15, .165, -.09, .18), (22, .195, -.07, .22)], 'R': [(0, -.150, -.05, -.16), (8.6, -.150, -.12, -.06), (17, -.190, -.05, -.20), (30, -.150, -.05, -.16)]}),
    clip('dance1', 120, 16, 14, groove_body,
         [(0, 'chest', 'fist'), (1, 'low', 'fist'), (2, 'side', 'soft'), (3, 'low', 'fist'), (4, 'chest', 'fist'), (5, 'low', 'fist'), (6, 'side', 'soft'), (7.4, 'pump', 'soft'), (8.6, 'high', 'open'), (11, 'high', 'open'), (12.4, 'hair', 'soft'), (13.6, 'hair', 'loose'), (15, 'low', 'fist')],
         [(0, 'side'), (1, 'low'), (2, 'chest'), (3, 'low'), (4, 'side'), (5, 'low'), (6, 'chest'), (7, 'low'), (8, 'side'), (10, 'chest'), (12, 'side'), (14, 'chest'), (15, 'low')], touches(16), .55),
    clip('dance2', 100, 16, 14, rumba_body,
         [(t + d, p, 'soft') for t in range(0, 16, 4) for d, p in ((.2, 'front'), (2.2, 'out'))],
         [(t + d, p) for t in range(0, 16, 4) for d, p in ((.2, 'out'), (2.2, 'front'))], rumba_steps(), .75),
    clip('dance3', 118, 16, 14, spin_body,
         [(0, 'chest', 'soft'), (2, 'side', 'soft'), (4, 'chest', 'soft'), (6, 'side', 'open'), (8, 'wide', 'open'), (9.6, 'chest', 'soft'), (11.2, 'chest', 'soft'), (12.6, 'hip', 'soft'), (15, 'hip', 'soft')],
         [(0, 'side'), (2, 'chest'), (4, 'side'), (6, 'chest'), (8, 'side'), (9.6, 'chest'), (11.4, 'low'), (12.8, 'up'), (14.6, 'up'), (15.5, 'pump')], around(), .55),
    clip('dance4', 138, 16, 14, jump_body, [(0, 'pump', 'fist'), *pumps(1, 8), (8.6, 'high', 'open'), (15, 'high', 'open')], [(0, 'low'), (7, 'low'), (8.6, 'high'), (15, 'high')], stand(.165, -.075, .16, -.160, -.055, -.16)),
    clip('dance5', 112, 16, 14, strut_body,
         [(0, 'hip', 'soft'), (6.2, 'hip', 'soft'), (7.3, 'pump', 'soft'), (8.4, 'hair', 'soft'), (9.6, 'hair', 'loose'), (11, 'side', 'soft'), (12, 'low', 'soft'), (13, 'side', 'soft'), (14.4, 'hip', 'soft')],
         [(0, 'low'), (1, 'side'), (2, 'low'), (3, 'side'), (4, 'low'), (5, 'side'), (6, 'low'), (7, 'side'), (8, 'low'), (10, 'side'), (11, 'low'), (12, 'side'), (13, 'low'), (14, 'side'), (15, 'low')], strides(), .7),
    clip('dance6', 104, 16, 14, flow_body,
         [(0, 'hang'), (1.3, 'sweep', 'open'), (2.6, 'front', 'soft'), (4, 'hang'), (7.2, 'hang'), (8.8, 'crown', 'soft'), (11.4, 'crown', 'soft'), (12.8, 'front', 'soft'), (14.6, 'hang')],
         [(0, 'hang'), (4, 'hang'), (5.3, 'sweep'), (6.6, 'front'), (8, 'low'), (9.4, 'crown'), (11.4, 'crown'), (12.8, 'low'), (14.6, 'hang')], taps(16, .15), .7),
    clip('dance7', 112, 16, 14, profile_body,
         [(0, 'hang'), (2, 'front', 'soft'), (3.8, 'reach', 'soft'), (6, 'reach', 'soft'), (7.8, 'crown', 'open'), (9.4, 'crown', 'open'), (11, 'reach', 'soft'), (13, 'reach', 'soft'), (14.6, 'front', 'soft')],
         [(0, 'guard'), (2, 'hang'), (3.8, 'low'), (6, 'low'), (7.8, 'crown'), (9.4, 'crown'), (11, 'low'), (13, 'low'), (14.6, 'hang')], quarters(), .6),
    clip('dance8', 92, 16, 14, crowd_body,
         [(t + d, p, 'loose') for t in range(0, 12, 2) for d, p in ((0, 'toss'), (1, 'drop'))] + [(12.2, 'sweep', 'open'), (13.8, 'sweep', 'open'), (15, 'drop', 'loose')],
         [(t + d, p) for t in range(0, 12, 2) for d, p in ((0, 'drop'), (1, 'toss'))] + [(12.6, 'toss'), (13.8, 'toss'), (15.1, 'low')], stand(.375, -.07, .42, -.365, -.05, -.42)),
    clip('dance9', 108, 16, 14, loose_body,
         [(0, 'hang', 'fist'), (1.4, 'guard', 'fist'), (3, 'hang', 'fist'), (5, 'guard', 'fist'), (7, 'guard', 'fist'), (8.4, 'hang', 'fist'), (10, 'guard', 'fist'), (11.4, 'hip', 'soft'), (14, 'hip', 'soft'), (15.2, 'hang', 'loose')],
         [(0, 'guard'), (1.8, 'low'), (3, 'guard'), (4.6, 'low'), (6, 'guard'), (8, 'low'), (9, 'guard'), (11, 'hang'), (13, 'hang'), (14.6, 'guard')], taps(16), .7),
    clip('wave', 60, 16, 14, wave_body,
         [(0, 'ease', 'open'), *waving(1.0, 4.9, .55), (6.2, 'kiss', 'open'), (6.9, 'kiss', 'open'), (7.9, 'reach', 'open'), (8.6, 'wide', 'open'), (10, 'heart', 'soft'), (11.6, 'heart', 'soft'), *waving(13, 15.3, .55)],
         [(0, 'hang'), (3, 'hang'), (8.6, 'side'), (10.4, 'hang'), (12, 'hang'), (13.4, 'high'), (15.2, 'high')], stand()),
]

# ---------------------------------------------------------------- microphone and export
rig.animation_data.action = None
for b in rig.pose.bones:
    b.matrix_basis = M()
bpy.context.view_layer.update()
R = hand['R']['F']
to = R @ AXIS
mic.data.transform(M.Translation(bones['HandR'][0] + R @ AXIS_AT - to * HOLD) @ V((0, 0, 1)).rotation_difference(to).to_matrix().to_4x4() @ M.Scale(MIC, 4))
MW = np.zeros((len(mic.data.vertices), len(names)))
MW[:, col['Mic']] = 1
bind(mic, MW)
girl.name, mic.name = cfg.NAME, 'Mic'

# Feet at zero, so that the game only has to put her on the stage.
rig.matrix_world = M.Translation((0, 0, -co[:, 2].min()))
if len(ARGS) > 1:
    bpy.ops.wm.save_as_mainfile(filepath=str(Path(ARGS[1]).resolve()))
for a in actions:
    t = rig.animation_data.nla_tracks.new()
    t.name = a.name
    t.strips.new(a.name, 0, a)
activate(girl, mic, rig)
OUT.parent.mkdir(parents=True, exist_ok=True)
bpy.ops.export_scene.gltf(filepath=str(OUT), use_selection=True, export_image_format='AUTO', export_animation_mode='NLA_TRACKS',
                          export_force_sampling=True, export_optimize_animation_size=True, export_extras=False)
print('CLIPS', json.dumps(report))
