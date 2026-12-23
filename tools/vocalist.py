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
import os
import sys
import types
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
sys.modules['player'] = types.SimpleNamespace(
    NAME='Vocalist', BODY='singer2', RIG='singer2-rig.npz', EXTRA=(('Mic', 'HandR'),),
    # Middle of the left arm from the shoulder to the elbow, and how far out the notch of the armpit lies.
    ARM_LINE=((.178, .049, .556), (.2006, .0475, .48), (.2125, .0475, .44), (.230, .041, .40), (.250, .040, .37), (.281, .035, .335)),
    NOTCH=.155,
    HIP_UP=.036, GROIN=(.015, .125, .045),     # hip joint higher than in the Meshy rig; the groin in the middle, at the side, softness
    TRUNK=((.205, .390), (.330, .470), (.490, .570)),  # heights where hips, ribs and shoulders take over
    ARMPIT_SKIN=(.415, .54, -.006, .100),  # bottom, top, front and back of the bare skin under the arm
    JAW=(-.070, .683, .35, .060),  # chin (y, z), rise of the jaw towards the ears, width of the transition on the neck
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
    'up': ((.09, .07, .455), (1, .1, -.1), (0, 0, .1), (-.15, 1, 0)),
    'high': ((.21, .09, .40), (.8, -.2, -.5), (.05, .05, .1), (-.2, 1, 0)),
    'pump': ((.13, .16, .24), (1, 0, -.6), (0, 0, .1), (-.5, .6, 0)),
    'punch': ((.07, .08, .45), (1, .1, -.2), (0, 0, .1), (-.5, .8, 0)),
    'cross': ((-.10, .02, .46), (1, .25, 0), (-.1, 0, .2), (-.1, .8, .3)),
    'waveO': ((.24, .13, .30), (.8, -.3, -.8), (.32, 0, .1), (0, 1, 0)),
    'waveI': ((.10, .13, .34), (.9, -.2, -.7), (-.30, 0, .1), (0, 1, 0)),
    'chest': ((.02, .22, -.20), (.8, -.6, -.5), (-.35, .2, .1), (-.3, -.9, 0)),
    'low': ((.10, .28, -.26), (.6, -.9, -.4), (0, .1, .05), (-.6, -.1, -.6)),
    # Dancing arms: the elbow hangs beside the ribs, only the forearm goes out.
    'tuck': ((.015, .215, -.200), (.22, -.55, -1), (-.32, .2, .15), (-.4, -.9, 0)),
    'loose': ((.070, .235, -.290), (.18, -1, -.6), (-.08, .1, 0), (-.8, -.3, -.4)),
    'swing': ((.125, .100, -.380), (.22, -1, -.2), (.05, .1, .1), (-.9, .1, -.3)),
    'kiss': ((-.030, .205, .035), (1, .1, -.9), (-.30, -.05, .30), (.1, -1, -.05)),
}
FIELDS = ('wrist', 'elbow', 'bend', 'palm')


def glide(keys, b, beats):
    """Like keys_at, but the arm swings through the keys on its way and stops only where it turns back."""
    b %= beats
    N = len(keys)
    i = max((k for k in range(N) if keys[k][0] <= b), default=-1)
    at = lambda k: (keys[k % N][0] + beats * (k // N), keys[k % N][1])
    slope = lambda k: (at(k + 1)[1] - at(k)[1]) / max(1e-6, at(k + 1)[0] - at(k)[0])

    def speed(k):
        p, q = slope(k - 1), slope(k)
        return np.where(p * q > 0, 2 * p * q / np.where(p * q > 0, p + q, 1), 0)
    (t0, a), (t1, c) = at(i), at(i + 1)
    h = max(1e-6, t1 - t0)
    u = (b - t0) / h
    return (2 * u ** 3 - 3 * u * u + 1) * a + (u ** 3 - 2 * u * u + u) * h * speed(i) + (3 * u * u - 2 * u ** 3) * c + (u ** 3 - u * u) * h * speed(i + 1)


# In a dance the elbow leads, the wrist and the fingers trail behind it (beats).
TRAIL = {'wrist': 0., 'elbow': -.10, 'bend': .22, 'palm': .16}


def line(n, keys, beats, dance=False):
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
        at_ = glide if dance and len(keys) > 2 else keys_at
        st = {k: at_(v, b - (TRAIL[k] if dance else 0), beats) if v else np.array(ARMS['ease'][FIELDS.index(k)], float) for k, v in fields.items()}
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
    dance = name.startswith('dance')
    arms = {'L': line('L', left, beats, dance), 'R': line('R', right, beats, dance)}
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
def idle_sway(b, most=1):
    """What the body never stops doing while waiting: weight from leg to leg, soft knees, a small nod."""
    side, late, down = shift(b, 4, .45), shift(b - .35, 4, .45), cos(w * b)
    return dict(x=.075 * side * most, y=.018 * sin(w * b / 8), z=-.030 - .012 * down, hip_y=-.125 * side * most, hip_z=.12 * side * most, side=.14 * late * most, twist=-.13 * late * most,
                lean=.02 + .025 * cos(w * (b - .1)), nod=.02 + .05 * cos(w * (b - .15)), look=.12 * sin(w * b / 16), tilt=.09 * shift(b - .6, 4, .45), heelL=.26 * bump(b, .2) * smooth(-side * 2), heelR=.26 * bump(b, .2) * smooth(side * 2))


def added(base, **more):
    return {k: base.get(k, 0) + more.get(k, 0) for k in {*base, *more}}


def idle2_body(b):
    """Hand on the hip: swaying, looking over the hall and at the band, a roll of the neck."""
    far, band, neck = during(b, 2, 8), during(b, 12, 17.5), during(b, 22, 28)
    roll = w * (b - 22) / 4
    return added(idle_sway(b), hip_z=.26 * band, twist=.26 * band, look=.55 * band + .45 * far * sin(w * (b - 2) / 6), nod=-.05 * far + .15 * neck * cos(roll), tilt=.20 * neck * sin(roll))


def idle3_body(b):
    """Waving to the people in front, a point at someone and a laugh."""
    left, someone = during(b, 2, 9.5), during(b, 14, 20)
    return added(idle_sway(b, 1 - .3 * someone), y=-.04 * left - .04 * someone, z=-.012 * someone, hip_z=-.16 * left + .20 * someone, twist=-.14 * left + .16 * someone, lean=.06 * left + .13 * someone,
                 nod=.07 * someone * cos(w * b), look=-.20 * left + .22 * someone + .34 * sin(w * b / 8) * during(b, 21, 31), tilt=.10 * left * sin(w * b / 3) - .10 * someone)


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


def jump_body(b):
    """Bouncing with the crowd: up on every beat, arms in the air in the second half."""
    air = max(0, sin(w * (b - .12) / 1)) ** .8
    land = bump(b, .2)
    return dict(hop=.050 * air, x=.03 * sin(w * b / 8), z=-.035 - .060 * land + .050 * air, hip_z=.18 * sin(w * b / 8), hip_x=.05 * land, lean=.08 + .08 * land, nod=.02 + .13 * bump(b - .1, .2), twist=-.12 * sin(w * b / 4), side=.04 * sin(w * b / 4),
                look=.12 * sin(w * b / 8), tilt=.05 * sin(w * b / 4), heelL=.30 * air, heelR=.30 * air)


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


# ---------------------------------------------------------------- recorded movement
SRC = {'Hips': 'Hips', 'Spine': 'Spine', 'Spine1': 'Spine1', 'Spine2': 'Spine2', 'Neck': 'Neck', 'Head': 'Head'}


def recorded(path):
    z = np.load(path)
    names_, joints = [str(n) for n in z['names']], {str(n): V(map(float, p)) for n, p in zip(z['names'], z['joints'])}
    return dict(z=z, col={n: i for i, n in enumerate(names_)}, joints=joints, leg=float(z['leg']))


def limit(angle, most):
    """Degrees: nearly untouched when small, never over `most`."""
    return most * math.tanh(angle / most) if abs(angle) > most * .5 else angle * math.tanh(.5) / .5


def held(q, most):
    """The same turn, but never over `most` degrees."""
    q = q if q.w >= 0 else -q
    angle = math.degrees(q.angle)
    return Q().slerp(q, limit(angle, most) / angle) if angle > .01 else q


def held_twist(a, b, axis):
    """How far b is turned from a around the bone (rest direction `axis`), in degrees."""
    q = a.inverted() @ b
    t = math.degrees(2 * math.atan2(V((q.x, q.y, q.z)).dot(axis), q.w))
    return (t + 180) % 360 - 180


def spin(q, axis, degrees):
    return q @ Q(axis, math.radians(degrees))


def replay(rec, turned, hips, k, free='soft'):
    """Directions and places of all bones in frame k of a recorded clip."""
    j = rec['joints']
    src = lambda n: Q(turned[k, rec['col'][n]])
    h = V(hips[k])
    leg = length('ThighL') + length('ShinL')
    D, P = {}, {}

    def put(n, d):
        p = parent[n]
        D[n] = d
        P[n] = P[p] + D[p] @ (bones[n][0] - bones[p][0]) if p else bones['Hips'][0] + V((h.x, h.y, h.z - j['Hips'].z / rec['leg'])) * leg
        return d
    turns = {n: src(s) for n, s in SRC.items()}
    # A short waist folds when all of the bend is in it: the pelvis and the chest share what is too much.
    bend = turns['Hips'].inverted() @ turns['Spine2']
    less = held(bend, 14)
    over = bend @ less.inverted()
    turns['Hips'] = turns['Hips'] @ Q().slerp(over if over.w >= 0 else -over, .5)
    turns['Spine2'] = turns['Hips'] @ less
    for n, a, b, u in (('Spine', 'Hips', 'Spine2', .33), ('Spine1', 'Hips', 'Spine2', .67), ('Neck', 'Spine2', 'Head', .5)):
        # The recording bends some joints one way and the next ones back: an even curve instead.
        turns[n] = turns[n].slerp(turns[a].slerp(turns[b], u), .8)
    for n in SRC:
        put(n, turns[n])
    for s, n in SIDES:
        side = 'Right' if s < 0 else 'Left'
        # Our bind pose holds the arms a little further out than the recorded one.
        fit = lambda mine, a, b: (bones[mine][1] - bones[mine][0]).rotation_difference(j[side + b] - j[side + a])
        put('Clavicle' + n, D['Spine2'] @ held(D['Spine2'].inverted() @ src(side + 'Shoulder'), 14))
        ra = (bones['UpperArm' + n][1] - bones['UpperArm' + n][0]).normalized()
        rf = (bones['Forearm' + n][1] - bones['Forearm' + n][0]).normalized()
        upper = src(side + 'Arm') @ fit('UpperArm' + n, 'Arm', 'ForeArm')
        near = fit('Forearm' + n, 'ForeArm', 'Hand')
        fore, hd = src(side + 'ForeArm') @ near, src(side + 'Hand') @ near
        put('UpperArm' + n, spin(upper, ra, -.6 * held_twist(D['Clavicle' + n], upper, ra)))
        put('UpperTwist' + n, upper)
        # The wrist bends and turns only as far as a wrist can.
        bent_ = (fore @ rf).rotation_difference(hd @ rf)
        level = bent_.inverted() @ hd
        roll = limit(held_twist(fore, level, rf), 60)
        angle = min(bent_.angle, 2 * math.pi - bent_.angle)
        less = Q().slerp(bent_, math.radians(abs(limit(math.degrees(angle), 66))) / angle) if angle > 1e-4 else Q()
        put('Forearm' + n, spin(fore, rf, roll * .2))
        put('ForeTwist' + n, spin(fore, rf, roll * .8))
        hd = less @ spin(fore, rf, roll)
        put('Hand' + n, hd)
        for f_ in (*FINGERS, 'Thumb'):
            dirs, _ = finger(n, f_, SHAPES[n]['mic' if n == 'R' else free][f_])
            for i_, d in enumerate(dirs):
                put(f'{f_}{i_ + 1}{n}', hd @ (hand[n]['F'] @ hand[n]['rest'][f_][i_]).rotation_difference(hand[n]['F'] @ d))
        for mine, a, b in (('Thigh', 'UpLeg', 'Leg'), ('Shin', 'Leg', 'Foot'), ('Foot', 'Foot', 'ToeBase')):
            put(mine + n, src(side + a) @ fit(mine + n, a, b))
        put('Toe' + n, src(side + 'ToeBase'))
    put('Mic', D['HandR'])
    return D, P


def keep(action, D, P, at, before):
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


def blur(x, sigma):
    """Smoothing along the frames, the ends held."""
    if not sigma:
        return x
    r = math.ceil(sigma * 3)
    g = np.exp(-.5 * (np.arange(-r, r + 1) / sigma) ** 2)
    padded = np.concatenate([x[:1].repeat(r, 0), x, x[-1:].repeat(r, 0)])
    return sum(w_ * padded[i:i + len(x)] for i, w_ in enumerate(g / g.sum()))


def unit(q):
    return q / np.linalg.norm(q, axis=-1, keepdims=True)


def cut(rec, name, sigma, least, mix, yaw, calm=0):
    """One recorded clip as a loop: smoothed, turned to the crowd, cut where its two ends are alike and joined."""
    q, h = rec['z'][name + '.turned'].astype(float) / 32767, rec['z'][name + '.hips'].astype(float)
    for i in range(1, len(q)):
        q[i] *= np.where((q[i] * q[i - 1]).sum(-1, keepdims=True) < 0, -1, 1)
    q, h = unit(blur(q, sigma)), blur(h, sigma)
    if yaw:
        turn_ = euler(0, 0, math.radians(yaw))
        q = np.array([[turn_ @ Q(b) for b in f] for f in q])
        h = np.array([turn_ @ V(p) for p in h])
    body = [rec['col'][n] for n in ('Hips', 'Spine2', 'Head', 'LeftArm', 'RightArm', 'LeftForeArm', 'RightForeArm', 'LeftUpLeg', 'RightUpLeg', 'LeftLeg', 'RightLeg')]
    best = (9e9, 0, len(q) - 1)
    for a in range(0, len(q) - least, 2):
        far = 1 - np.abs((q[a + least:, body] * q[a, body]).sum(-1))
        cost = far.sum(1) + .6 * np.linalg.norm(h[a + least:] - h[a], axis=1)
        b = int(cost.argmin())
        best = min(best, (cost[b], a, a + least + b))
    _, a, b = best
    q, h, joint = q[a:b + 1], h[a:b + 1].copy(), best[0]
    k = min(mix, len(q) // 4)
    n = len(q) - k
    # The dancer ends in another place than they began: walked back along the whole clip, not at the joint.
    away = (h[n:] - h[:k]).mean(0) * [1, 1, 0]
    h -= away * (np.arange(len(h)) / n)[:, None]
    u = np.array([smooth((i + .5) / k) for i in range(k)])[:, None]
    tail, head_ = q[n:], q[:k].copy()
    head_ *= np.where((head_ * tail).sum(-1, keepdims=True) < 0, -1, 1)
    q[:k], h[:k] = unit(tail * (1 - u[:, None]) + head_ * u[:, None]), h[n:] * (1 - u) + h[:k] * u
    q, h = q[:n], h[:n]
    if calm:       # a quick slide of the whole body gets more time
        h[:, :2] = blur(np.concatenate([h] * 3), calm)[n:2 * n, :2]
    return q, h, (a, b, joint)


def on_beat(D, P, choices):
    """Number of beats in the loop and the frame of the first one: the body stops for a moment on the beat."""
    x = np.array([[*p['HandL'], *p['HandR'], *(p['Hips'] * 2), *p['FootL'], *p['FootR'], *p['Head']] for p in P])
    v = np.linalg.norm(np.roll(x, -1, 0) - np.roll(x, 1, 0), axis=1)
    v = v / v.mean()
    n, t = len(v), np.arange(len(v))
    wave_ = {b: (v * np.exp(-2j * math.pi * b * t / n)).mean() for b in choices}
    b = max(wave_, key=lambda k: abs(wave_[k]))
    # The slowest moment is half a turn from the peak. Of the bars, the one that begins nearest to the middle and to the
    # crowd: clips follow each other there, and she does not have to turn or cross the stage between them.
    first = ((-np.angle(wave_[b]) + math.pi) / (2 * math.pi) % 1) * n / b
    hips = np.array([p['Hips'][:2] for p in P])
    away = [math.degrees((d['Hips'] @ V((0, -1, 0))).angle(V((0, -1, 0)))) / 45 + np.linalg.norm(h - hips.mean(0)) / .15 for d, h in zip(D, hips)]
    return b, min((round(first + m * n / b) % n for m in range(0, b, 4)), key=lambda i: away[i]), {k: round(abs(v_), 3) for k, v_ in wave_.items()}


def hold_feet(D, P, reach_x, apart=0, tall=0, one_by_one=False):
    """Feet stand where they are put down: every stay gets one place on the floor, the legs follow."""
    n = len(P)
    ring = lambda i: i % n
    middle = (np.array([p['Hips'] for p in P]).min(0) + np.array([p['Hips'] for p in P]).max(0)) / 2
    wide = max(abs(p['Hips'][0] - middle[0]) for p in P)
    keep_ = min(1, reach_x / wide)
    toes = {s: np.array([p['Toe' + s] for p in P]) for s in 'LR'}
    low = np.minimum(toes['L'][:, 2] - FEET['L'].z, toes['R'][:, 2] - FEET['R'].z)
    # The floor of the recording may drift: the lowest foot in the last second or so is on it.
    floor = np.array([min(low[ring(i + j)] for j in range(-14, 15)) for i in range(n)])
    three = np.concatenate([floor] * 3)
    floor = blur(three[:, None], 7)[n:2 * n, 0]
    moved = np.array([[(middle[0] - p['Hips'][0]) * (1 - keep_) - middle[0], (middle[1] - p['Hips'][1]) * (1 - keep_) - middle[1], -f] for p, f in zip(P, floor)])
    slide = 0
    goal, stay, went = {}, {}, []
    for s in 'LR':
        t = toes[s] + moved
        # Film shows the legs closer together than they were.
        t += np.array([D[i]['Hips'] @ V(((1 if s == 'L' else -1) * apart, 0, 0)) for i in range(n)]) * [1, 1, 0]
        t[:, 2] = np.maximum(t[:, 2], FEET[s].z)
        speed = np.linalg.norm(np.roll(t, -1, 0) - np.roll(t, 1, 0), axis=1) * FPS / 2
        down = (t[:, 2] < FEET[s].z + .045) & (speed < .62)
        # Runs of frames on the floor, cut when the foot has wandered too far from where the run began.
        runs, run = [], []
        begin = next((i for i in range(n) if not down[i]), 0)
        for i in range(begin, begin + n):
            i = ring(i)
            if down[i] and (not run or np.linalg.norm(t[i, :2] - t[run, :2].mean(0)) < .075):
                run.append(i)
            else:
                if len(run) > 3:
                    runs.append(run)
                run = [i] if down[i] else []
        if len(run) > 3:
            runs.append(run)
        fix, weight = np.full((n, 3), np.nan), np.zeros(n)
        for r in runs:
            r = r[1:-1] if len(r) > 6 else r
            place = np.median(t[r], 0)
            for i in r:
                fix[i] = [place[0] - t[i, 0], place[1] - t[i, 1], FEET[s].z - t[i, 2]]
                weight[i] = 1
        known = [i for i in range(n) if weight[i]]
        for i in range(n) if known else ():
            if not weight[i]:
                a = next(j for j in range(1, n + 1) if weight[ring(i - j)])
                b = next(j for j in range(1, n + 1) if weight[ring(i + j)])
                u = smooth(a / (a + b))
                fix[i] = fix[ring(i - a)] * (1 - u) + fix[ring(i + b)] * u
        g = t + np.nan_to_num(fix)
        # A foot goes to its next place in a step: up, and not faster than a foot can.
        gone = []
        runs_ = [i for i in range(n) if weight[i] and not weight[ring(i + 1)]] if known else []
        for a in runs_:
            b = a + next(j for j in range(1, n + 1) if weight[ring(a + j)])
            far = float(np.linalg.norm(g[ring(b), :2] - g[ring(a), :2]))
            need, quick = math.ceil(5 + 24 * far), False
            while far > .02 and b - a - 1 < need:
                back = weight[[ring(a - j) for j in range(4)]].all()
                ahead = weight[[ring(b + j) for j in range(4)]].all()
                if not back and not ahead:
                    break
                quick = True
                if ahead:
                    b += 1
                if back and b - a - 1 < need:
                    a -= 1
            pa, pb = g[ring(a)].copy(), g[ring(b)].copy()
            # One foot after the other: both at once is a slide of the whole body.
            for a_, b_ in went if one_by_one and far > .04 else ():
                move = next((m for m in (-n, 0, n) if min(b, b_ + m) - max(a, a_ + m) > .3 * (b - a)), None)
                if move is None:
                    continue
                late, soon = b_ + move - 1, a_ + move + 1
                # Time enough inside the step itself: it only ends sooner or starts later.
                if soon - a > need:
                    new = a, soon
                elif b - late > need:
                    new = late, b
                elif late + need + 1 >= b and all(weight[ring(i)] for i in range(b, late + need + 4)):
                    new = late, late + need + 1
                elif soon - need - 1 <= a and all(weight[ring(i)] for i in range(soon - need - 3, a + 1)):
                    new = soon - need - 1, soon
                else:
                    continue
                for i in range(min(a, new[0]), max(b, new[1]) + 1):
                    weight[ring(i)] = 1
                    g[ring(i)] = pa if i <= new[0] else pb
                (a, b), quick = new, True
                break
            if far > .04:
                gone.append((a, b))
            up = min(.055, .012 + .25 * far) if far > .02 else 0
            for i in range(a + 1, b):
                u = (i - a) / (b - a)
                weight[ring(i)] = 0
                if quick:
                    g[ring(i), :2] = (pa + (pb - pa) * smooth(u))[:2]
                g[ring(i), 2] = max(g[ring(i), 2], FEET[s].z + up * math.sin(math.pi * u))
        went = gone
        goal[s] = blur(np.concatenate([g] * 3), 1.0)[n:2 * n]
        goal[s][:, 2] = np.maximum(goal[s][:, 2], FEET[s].z)
        stay[s] = blur(np.concatenate([weight[:, None]] * 3), 1.5)[n:2 * n, 0]
        v = np.linalg.norm(np.diff(goal[s][:, :2], axis=0), axis=1) * FPS
        slide = max(slide, float(np.percentile(v[weight[1:] > 0], 90)) if known else 9)
    if tall:
        # Film also shows the knees more bent than they were.
        full = length('ThighL') + length('ShinL')
        up_ = []
        for i in range(n):
            far = max((V(goal[s][i]) + D[i]['Foot' + s] @ (bones['Foot' + s][0] - FEET[s]) - V(moved[i]) - P[i]['Hips'] - D[i]['Hips'] @ (bones['Thigh' + s][0] - bones['Hips'][0])).length for s in 'LR')
            up_.append(max(0, .985 * full - far) * tall)
        moved[:, 2] += blur(np.concatenate([np.array(up_)[:, None]] * 3), 4)[n:2 * n, 0]
    # The hips come down where a leg would not reach.
    drop = np.zeros(n)
    for _ in range(4):
        for i in range(n):
            hips = P[i]['Hips'] + V(moved[i]) - V((0, 0, drop[i]))
            for s in 'LR':
                foot = D[i]['Foot' + s]
                ankle = V(goal[s][i]) + foot @ (bones['Foot' + s][0] - FEET[s])
                hp = hips + D[i]['Hips'] @ (bones['Thigh' + s][0] - bones['Hips'][0])
                over = (ankle - hp).length - (length('Thigh' + s) + length('Shin' + s)) * .992
                if over > 0:
                    drop[i] += over * 1.05
        drop = np.maximum(drop, 0)
    top = np.array([max(drop[ring(i + j)] for j in range(-3, 4)) for i in range(n)])
    drop = blur(np.concatenate([top] * 3)[:, None], 2)[n:2 * n, 0]
    for i in range(n):
        d, p = D[i], P[i]
        shift_ = V(moved[i]) - V((0, 0, drop[i]))
        old = {s: {k: p[k + s].copy() for k in ('Thigh', 'Shin', 'Foot')} for s in 'LR'}
        for k in p:
            p[k] = p[k] + shift_
        for s in 'LR':
            w_, foot = float(stay[s][i]), d['Foot' + s]
            rest = (FEET[s] - bones['Foot' + s][0])
            # Where the sole points, not the bone: that one is steep and turns over when the heel goes up.
            now = foot @ V((0, -1, 0))
            flat = euler(0, 0, math.atan2(now.x, -now.y))
            heel = max(0, math.asin(min(1, max(-1, -now.z))))
            foot = foot.slerp(flat @ euler(-heel, 0, 0).inverted(), max(w_, smooth(1 - (goal[s][i][2] - FEET[s].z) / .06)))
            ankle = V(goal[s][i]) - foot @ rest
            hp = p['Thigh' + s]
            A_, B_ = length('Thigh' + s), length('Shin' + s)
            way = ankle - hp
            size = min(way.length, (A_ + B_) * .9985)
            u, c = way.normalized(), limb(A_, B_, size)
            pole = old[s]['Shin'] - (old[s]['Thigh'] + old[s]['Foot']) / 2 + d['Hips'] @ V((0, -.06, 0))
            e = (pole - u * pole.dot(u)).normalized()
            knee = hp + u * A_ * c + e * A_ * math.sqrt(max(0, 1 - c * c))
            for name, a_, b_, was in (('Thigh', hp, knee, old[s]['Shin'] - old[s]['Thigh']), ('Shin', knee, ankle, old[s]['Foot'] - old[s]['Shin'])):
                d[name + s] = was.rotation_difference(b_ - a_) @ d[name + s]
                p[name + s] = a_
            # The hip turns only as far as a hip can, the knee and the ankle share the rest.
            rt, rs = ((bones[k + s][1] - bones[k + s][0]).normalized() for k in ('Thigh', 'Shin'))
            t_ = held_twist(d['Hips'], d['Thigh' + s], rt)
            d['Thigh' + s] = spin(d['Thigh' + s], rt, limit(t_, 38) - t_)
            t_ = held_twist(d['Thigh' + s], d['Shin' + s], rs)
            d['Shin' + s] = spin(d['Shin' + s], rs, limit(t_, 14) - t_)
            d['Foot' + s], p['Foot' + s] = foot, ankle
            p['Toe' + s] = V(goal[s][i])
            d['Toe' + s] = foot.slerp(flat, .8 * max(w_, .4))
    return slide, float(drop.max()), keep_


def girth(name, others, u0, u1):
    """Radius of her body around a bone, between two places along it (0 to 1)."""
    a, b = map(np.array, bones[name])
    u = (co - a) @ (b - a) / ((b - a) @ (b - a))
    on = (W[:, [col[n] for n in (name, *others)]].sum(1) > .6) & (u > u0) & (u < u1)
    return float(np.percentile(np.linalg.norm(co[on] - a - np.outer(u[on], b - a), axis=1), 80))


BLOCKS = [('Thigh' + s, 'Shin' + s, girth('Thigh' + s, ('Hips',), .05, .35), girth('Thigh' + s, (), .7, .95)) for s in 'LR']
BLOCKS += [('Hips', 'Spine1', girth('Hips', ('Spine',), 0, 1), girth('Spine', ('Hips', 'Spine1'), 0, 1)), ('Spine1', 'Neck', .105, .095), ('Head', 'Head', .105, .105)]
print('BLOCKS', [(b[0], round(b[2], 3), round(b[3], 3)) for b in BLOCKS])


def clear_hands(D, P):
    """Hands and the microphone stay outside the hips and thighs: the wrist is moved out, the arm follows."""
    n, most = len(P), 0
    for s in 'LR':
        push = np.zeros((n, 3))
        middle = (bones['Middle1' + s][0] - bones['Hand' + s][0]) * .9
        spots = [(middle, .030), (middle * 1.75, .018)]
        if s == 'R':
            F_ = hand['R']['F']
            spots += [(F_ @ AXIS_AT + F_ @ AXIS * (k * MIC), .017) for k in (-.5, -.2, .3, .65)]
        for i in range(n):
            d, p = D[i], P[i]
            for _ in range(20):
                worst, way = 0, None
                for spot, r in spots:
                    at = p['Hand' + s] + V(push[i]) + d['Hand' + s] @ spot
                    for a, b, ra, rb in BLOCKS:
                        line_ = d['Head'] @ V((0, 0, .10)) if a == b else p[b] - p[a]
                        # The side of the hip goes on above the joint.
                        u = max(-.32 if a[:5] == 'Thigh' else 0, min(1, (at - p[a]).dot(line_) / line_.length_squared))
                        if u < 0:
                            line_ = d['Hips'] @ V((0, 0, -line_.length))
                            u = max(-.32, min(0, (at - p[a]).dot(line_) / line_.length_squared))
                        off = at - p[a] - line_ * u
                        deep = ra + (rb - ra) * max(0, u) + r - off.length
                        if deep > worst:
                            worst, way = deep, off.normalized()
                if worst < .002:
                    break
                push[i] += np.array(way * worst)
        three = np.concatenate([push] * 3)
        push = np.maximum(np.abs(blur(three, 2.5)), np.abs(blur(three, 1))) * np.sign(blur(three, 2.5))
        push = blur(push, 1)[n:2 * n]
        most = max(most, float(np.linalg.norm(push, axis=1).max()))
        for i in range(n):
            if np.linalg.norm(push[i]) < 1e-4:
                continue
            d, p = D[i], P[i]
            sh, el, wr = p['UpperArm' + s], p['Forearm' + s], p['Hand' + s]
            goal = wr + V(push[i])
            A_, B_ = length('UpperArm' + s), length('Forearm' + s)
            size = min((goal - sh).length, (A_ + B_) * .995)
            u = (goal - sh).normalized()
            c = limb(A_, B_, size)
            pole = el - (sh + wr) / 2 + d['Spine2'] @ V((.02 if s == 'L' else -.02, .03, 0))
            e = (pole - u * pole.dot(u)).normalized()
            new = sh + u * A_ * c + e * A_ * math.sqrt(max(0, 1 - c * c))
            goal = sh + u * size
            up, lo = (el - sh).rotation_difference(new - sh), (wr - el).rotation_difference(goal - new)
            for name, q in (('UpperArm', up), ('UpperTwist', up), ('Forearm', lo), ('ForeTwist', lo)):
                d[name + s] = q @ d[name + s]
            for k in p:
                if k.endswith(s) and (k == 'Hand' + s or k[:-2] in (*FINGERS, 'Thumb')):
                    p[k] = p[k] + goal - wr
            p['Forearm' + s] = new
            p['UpperTwist' + s], p['ForeTwist' + s] = sh.lerp(new, .5), new.lerp(goal, .5)
            if s == 'R':
                p['Mic'] = p['Mic'] + goal - wr
    return most


def recorded_clip(name, parts, beats, sigma=.8, least=0, mix=14, yaw=0, reach_x=.42, apart=0, tall=0, free='soft', calm=0):
    """A clip from the recordings. beats: possible lengths (a loop on the beat) or None (runs on the clock)."""
    if ONLY and name not in ONLY:
        return None
    D, P, note = [], [], []
    for part in parts:
        q, h, cut_ = cut(REC, part, sigma, least or max(30, len(REC['z'][part + '.hips']) - 8), mix, yaw, calm)
        pairs = [replay(REC, q, h, k, free) for k in range(len(h))]
        d, p = [x[0] for x in pairs], [x[1] for x in pairs]
        note += [(part, *cut_[:2], round(float(cut_[2]), 2)), *(round(float(x), 3) for x in hold_feet(d, p, reach_x, apart, tall, bool(calm))), round(max(clear_hands(d, p), clear_hands(d, p)), 3)]
        D += d
        P += p
    if beats:
        count, first, all_ = on_beat(D, P, beats)
        D, P = D[first:] + D[:first], P[first:] + P[:first]
        note.append(all_)
    action = bpy.data.actions.new(name)
    action.use_fake_user = True
    rig.animation_data.action = action
    before = {}
    for i in range(len(P) + 1):
        keep(action, D[i % len(P)], P[i % len(P)], i, before)
    seconds = len(P) / FPS
    print(f"{name}: {seconds:.2f} s" + (f", {count} beats = {count * 60 / seconds:.0f} bpm" if beats else ''), note)
    report[name] = dict(seconds=round(seconds, 2), beats=count if beats else None)
    return action


# For a quick look: UH_CLIPS=danceStage,waveBow makes only these recorded clips.
ONLY = [c for c in os.environ.get('UH_CLIPS', '').split(',') if c]
REC = recorded(BAND / 'live/singer2-motion.npz')


M_ = lambda *t: [(x, 'mic') for x in t]
actions = [
    clip('idle2', 84, 32, 12, idle2_body,
         [(0, 'hip', 'soft'), (8.8, 'hip', 'soft'), (10.3, 'pump', 'soft'), (11.8, 'hair', 'soft'), (13.4, 'hair', 'loose'), (14.7, 'pump', 'soft'), (16.6, 'hang'), (18, 'hang'), (20.5, 'hip', 'soft'), (30, 'hip', 'soft')],
         [(0, 'hang'), (8, 'hang'), (11, 'ease'), (18, 'low'), (27, 'low'), (30, 'hang')],
         {'L': [(0, .155, -.085, .20), (7, .185, -.10, .24), (11, .135, -.03, .34), (18.4, .155, -.085, .20), (25, .175, -.05, .18)], 'R': [(0, -.135, -.055, -.14), (5, -.165, -.03, -.20), (12, -.145, -.10, .02), (19, -.135, -.055, -.14), (27, -.155, -.09, -.12)]}),
    clip('idle3', 84, 32, 12, idle3_body,
         [(0, 'hang'), (1.4, 'hang'), *waving(2.8, 8.4), (10.2, 'ease'), (13, 'ease'), (14.8, 'aim', 'point'), (17, 'aim', 'point'), (18.6, 'offer', 'open'), (21, 'hip', 'soft'), (29, 'hip', 'soft'), (31, 'hang')],
         [(0, 'hang'), (10, 'ease'), (20, 'hang'), (22.5, 'low'), (28, 'low'), (31, 'hang')],
         {'L': [(0, .150, -.080, .16), (1.8, .16, -.14, .08), (11, .150, -.080, .16), (17, .175, -.06, .20), (25, .16, -.10, .14)], 'R': [(0, -.140, -.055, -.14), (7, -.165, -.03, -.18), (13.4, -.15, -.13, -.02), (22, -.140, -.055, -.14), (29, -.155, -.08, -.14)]}),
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
         [(0, 'tuck', 'fist'), (1, 'loose', 'fist'), (2, 'swing', 'soft'), (3, 'loose', 'fist'), (4, 'tuck', 'fist'), (5, 'loose', 'fist'), (6, 'swing', 'soft'), (7.4, 'pump', 'soft'), (8.6, 'high', 'open'), (11, 'high', 'open'), (12.4, 'hair', 'soft'), (13.6, 'hair', 'loose'), (15, 'loose', 'fist')],
         [(0, 'swing'), (1, 'loose'), (2, 'tuck'), (3, 'loose'), (4, 'swing'), (5, 'loose'), (6, 'tuck'), (7, 'loose'), (8, 'swing'), (10, 'tuck'), (12, 'swing'), (14, 'tuck'), (15, 'loose')], touches(16), .55),
    clip('dance4', 138, 16, 14, jump_body, [(0, 'pump', 'fist'), *pumps(1, 8), (8.6, 'high', 'open'), (15, 'high', 'open')], [(0, 'loose'), (7, 'loose'), (8.6, 'high'), (15, 'high')], stand(.165, -.075, .16, -.160, -.055, -.16)),
    clip('wave', 60, 16, 14, wave_body,
         [(0, 'ease', 'open'), *waving(1.0, 4.9, .55), (6.2, 'kiss', 'open'), (6.9, 'kiss', 'open'), (7.9, 'reach', 'open'), (8.6, 'wide', 'open'), (10, 'heart', 'soft'), (11.6, 'heart', 'soft'), *waving(13, 15.3, .55)],
         [(0, 'hang'), (3, 'hang'), (8.6, 'side'), (10.4, 'hang'), (12, 'hang'), (13.4, 'high'), (15.2, 'high')], stand()),
    # The author's own Meshy animations (danceStage comes from the author's film).
    recorded_clip('danceStage', ['Sensual_Stage_Dance_Motion'], (36, 40, 44, 48), sigma=1.7, least=780, mix=20, apart=.04, tall=.5, reach_x=.15, calm=8),
    recorded_clip('danceNight', ['All_Night_Dance'], (12, 16), reach_x=.40),
    recorded_clip('danceTurn', ['Not_Your_Mom'], (12, 16), reach_x=.24, calm=7),
    recorded_clip('danceArms', ['Pop_Dance_LSA2'], (16, 20, 24)),
    recorded_clip('danceDisco', ['Fast_Lightning'], (16, 20, 24), yaw=75),
    recorded_clip('idle4', ['Talk_Passionately'], None),
    recorded_clip('waveBow', ['Gentlemans_Bow', 'Big_Wave_Hello'], None, mix=8),
]
actions = [a for a in actions if a]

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
