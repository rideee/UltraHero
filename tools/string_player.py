# SPDX-License-Identifier: GPL-3.0-or-later
"""Shared part of tools/bassist.py and tools/guitarist.py (run those, not this file).

On top of tools/performer.py: the instrument, the finger solver, arms and legs, clips written in beats, strap and export.
"""
from performer import *  # noqa: F401,F403
from performer import cfg

bass = load(cfg.INSTRUMENT)
bass.data.transform(M.Rotation(cfg.LAID, 4, 'X'))  # neck up, strings to the front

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
REST['Bass'] = rig.data.bones['Bass'].matrix_local.copy()


# ---------------------------------------------------------------- hands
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


# ---------------------------------------------------------------- body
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
