# SPDX-License-Identifier: GPL-3.0-or-later
"""Bodies of the people in the hall: parts of several models put together, one mesh in three shapes with a texture of its own.

blender --background --factory-startup --disable-autoexec --python-exit-code 1 --python tools/people.py \
        -- <folder of the sources> <name> <out.blend>

<folder>/<source>/ holds one unpacked model each: the author's Meshy exports (fanm, fanw, male2, blonde, barman, goth, voc2,
club, stage, drummer, rocker) and two characters made of MakeHuman's own assets (makehuman, dancingw; links in ASSETS.md). The recipe of
every person is in PEOPLE. The new texture gives the head nearly half of the space, so a face stays a face with few triangles.
A second picture holds the normals of the sources in the space of the body (not of the surface): folds of the clothes and
strands of hair that the lighter mesh has lost.
Vertex colours say what the game may colour anew: red hair, green top, blue trousers, green and
blue together a hat. Next step: tools/audience.py.
"""
import glob
import math
import os
import sys

import bpy
import numpy as np
from mathutils import kdtree

ROOT, WHO, OUT = sys.argv[sys.argv.index('--') + 1:]
STAR = WHO.startswith('dancer')
SIZE = 2048 if STAR else 1536
COUNTS = (40000, 20000, 9000) if STAR else (24000, 10000, 4500)     # triangles of the three shapes
POINTS = 4000000
IMAGES = {'Male_casualsuit01': 'male_casualsuit01_diffuse.png', 'old_caucasian_female': 'old_lightskinned_female_diffuse.png', 'Shoes05': 'shoes05_diffuse.png',
          'eyebrow008': 'eyebrow008.png', 'Eye_brown': 'brown_eye.png', 'high-poly': 'brown_eye.png', 'Material.003': 'brown_eye.png',
          'female_muscle_13442': 'young_lightskinned_female_diffuse3.png', 'ponytail01': 'ponytail01_diffuse.png', 'shoes05': 'shoes05_diffuse.png',
          'Jogging_Pants_2': 'jogging_pants_2_diffuse.jpg', 'sport_bra01': 'sport_bra01.png'}
LEAVE = ('eyelash', 'tongue', 'teeth')


def read(name):
    """Triangles with corners, colour and normal of points all over them (more on the head) and the part each belongs to."""
    bpy.ops.wm.read_factory_settings(use_empty=True)
    files = glob.glob(f'{ROOT}/{name}/**/*.*', recursive=True)
    model = next(f for f in files if f.lower().endswith(('.fbx', '.obj')))
    (bpy.ops.import_scene.fbx if model.endswith('fbx') else bpy.ops.wm.obj_import)(filepath=model)
    pictures = {os.path.basename(f).lower(): f for f in files if f.lower().endswith(('.png', '.jpg', '.jpeg'))}
    for o in bpy.data.objects:
        if o.type == 'ARMATURE':
            o.data.pose_position = 'REST'
    bpy.context.view_layer.update()
    deps = bpy.context.evaluated_depsgraph_get()
    pos, uv, tag, used, nor = [], [], [], [], []
    plain = next((f for f in pictures.values() if not f.lower().endswith(('_normal.png', '_metallic.png', '_roughness.png'))), None)
    for o in bpy.data.objects:
        if o.type != 'MESH' or any(s in o.name for s in LEAVE):
            continue
        e = o.evaluated_get(deps)
        m, M = e.data, np.array(e.matrix_world)
        m.calc_loop_triangles()
        get = lambda what, key, n, kind: (lambda a: (what.foreach_get(key, a), a)[1])(np.empty(n, kind))
        v = get(m.vertices, 'co', len(m.vertices) * 3, float).reshape(-1, 3) @ M[:3, :3].T + M[:3, 3]
        t = get(m.loop_triangles, 'vertices', len(m.loop_triangles) * 3, int)
        l = get(m.loop_triangles, 'loops', len(t), int)
        u = get(m.uv_layers.active.data, 'uv', len(m.loops) * 2, float).reshape(-1, 2)
        ids = []
        for mat in o.data.materials:
            p = next((pictures[f] for k, f in IMAGES.items() if mat.name.startswith(k)), plain) if model.endswith('fbx') else plain
            assert p, mat.name
            if p not in used:
                used.append(p)
            ids.append(used.index(p))
        c = get(m.corner_normals, 'vector', len(m.loops) * 3, float).reshape(-1, 3) @ np.linalg.inv(M[:3, :3])
        nor.append((c / np.linalg.norm(c, axis=1, keepdims=True).clip(1e-9))[l].reshape(-1, 3, 3))
        pos.append(v[t].reshape(-1, 3, 3)), uv.append(u[l].reshape(-1, 3, 2))
        tag.append(np.array(ids)[get(m.loop_triangles, 'material_index', len(m.loop_triangles), int)])
    pos, uv, tag, nor = map(np.concatenate, (pos, uv, tag, nor))
    # The ponytail stands above the head, the height is that of the skull.
    solid = np.array([not used[t].endswith('ponytail01_diffuse.png') for t in range(len(used))])[tag]
    lo, hi = pos[solid].min((0, 1)), pos[solid].max((0, 1))
    pos = (pos - [(lo[0] + hi[0]) / 2, 0, lo[2]]) * (1.9 / (hi[2] - lo[2]))
    area = np.linalg.norm(np.cross(pos[:, 1] - pos[:, 0], pos[:, 2] - pos[:, 0]), axis=1) * np.where(pos[:, :, 2].mean(1) > 1.5, 5, 1)
    dice = np.random.default_rng(1)
    i = np.concatenate([np.arange(len(pos)), dice.choice(len(pos), POINTS, p=area / area.sum())])
    b = dice.random((len(i), 2))
    b[b.sum(1) > 1] = 1 - b[b.sum(1) > 1]
    w = np.c_[1 - b.sum(1), b][:, :, None]
    P, U, N, C = (pos[i] * w).sum(1), (uv[i] * w).sum(1), (nor[i] * w).sum(1), np.zeros((len(i), 4), 'f4')

    def pick(path, s, raw=False):
        im = bpy.data.images.load(os.path.abspath(path))
        if raw:
            im.colorspace_settings.name = 'Non-Color'
        W, H = im.size
        t = np.empty(W * H * 4, 'f4')
        im.pixels.foreach_get(t)
        return t.reshape(H, W, 4)[(U[s, 1] % 1 * (H - 1)).astype(int), (U[s, 0] % 1 * (W - 1)).astype(int)]
    for k, p in enumerate(used):
        s = tag[i] == k
        C[s] = pick(p, s)
        relief = pictures.get(os.path.basename(p).lower().replace('.png', '_normal.png'))
        if relief:
            # Normals of the picture lie along the texture: turn them into the space of the body.
            a, b = pos[i[s], 1] - pos[i[s], 0], pos[i[s], 2] - pos[i[s], 0]
            (u1, v1), (u2, v2) = (uv[i[s], 1] - uv[i[s], 0]).T, (uv[i[s], 2] - uv[i[s], 0]).T
            det = u1 * v2 - u2 * v1
            tx = (a * v2[:, None] - b * v1[:, None]) * np.sign(det)[:, None]
            n = N[s] / np.linalg.norm(N[s], axis=1, keepdims=True).clip(1e-9)
            tx -= n * (tx * n).sum(1, keepdims=True)
            tx /= np.linalg.norm(tx, axis=1, keepdims=True).clip(1e-9)
            d = pick(relief, s, True)[:, :3] * 2 - 1
            N[s] = tx * d[:, :1] + np.cross(n, tx) * np.sign(det)[:, None] * d[:, 1:2] + n * d[:, 2:3]
    N /= np.linalg.norm(N, axis=1, keepdims=True).clip(1e-9)
    # Transparent parts (cornea, edges of the eyebrows) have no colour; a triangle goes when its first point is transparent.
    names = np.array([os.path.basename(p) for p in used])
    seen = C[:, 3] > .4
    keep = seen[:len(pos)] | (names[tag] == 'ponytail01_diffuse.png')
    brows = names[tag] == 'eyebrow008.png'
    return dict(tri=pos[keep & ~brows], part=names[tag][keep & ~brows], first=C[:len(pos), :3][keep & ~brows], P=P[seen], N=N[seen], C=C[seen, :3].astype(float), T=names[tag[i]][seen])


def cut(src, rule):
    """Keeps what `rule(position, colour, part)` says yes to."""
    a = rule(src['tri'].mean(1), src['first'], src['part'])
    b = rule(src['P'], src['C'], src['T'])
    return dict(tri=src['tri'][a], part=src['part'][a], first=src['first'][a], P=src['P'][b], N=src['N'][b], C=src['C'][b], T=src['T'][b])


def move(src, scale, by, about):
    for k in ('tri', 'P'):
        src[k] = (src[k] - about) * scale + about + by
    return src


smooth = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))
lum = lambda c: c @ [.3, .55, .15]
blond = lambda c: (c[:, 0] - c[:, 2] > .07) & (c[:, 0] - c[:, 1] < .165) & (c[:, 0] - c[:, 1] < .62 * (c[:, 0] - c[:, 2]))
skin = lambda c: smooth(.05, .13, c[:, 0] - c[:, 2]) * smooth(.3, .42, c[:, 0])
none = lambda p, c, t: np.zeros(len(p))

# ---------------------------------------------------------------- what is hair, top and trousers on every source
# Short hair of the MakeHuman heads: high on the forehead, low on the neck, not on the ears.
hairline = lambda p: smooth(1.822, 1.866, p[:, 2] + np.clip(p[:, 1] + .075, 0, .095) * 2. + abs(p[:, 0]) * .12) * (1 - (abs(p[:, 0]) > .081) * (p[:, 2] < 1.81) * (p[:, 1] < .012))
fan_hair = lambda p, c, t: (p[:, 2] > 1.5) * (1 - skin(c)) * ((c[:, 0] - c[:, 2] > .012) | (p[:, 2] > 1.6))
MASKS = dict(
    fanm=(fan_hair, lambda p, c, t: (p[:, 2] > 1.0) * (p[:, 2] < 1.6) * (abs(p[:, 0]) < .37) * (1 - skin(c)), lambda p, c, t: (p[:, 2] < 1.0) * (p[:, 2] > .13) * (abs(p[:, 0]) < .3) * (1 - skin(c))),
    fanw=(fan_hair, lambda p, c, t: (p[:, 2] > 1.02) * (p[:, 2] < 1.6) * (abs(p[:, 0]) < .34) * (1 - skin(c)), lambda p, c, t: (p[:, 2] < 1.02) * (p[:, 2] > .84) * (abs(p[:, 0]) < .3) * (1 - skin(c))),
    male2=(lambda p, c, t: (p[:, 2] > 1.57) * (lum(c) < .3) * (1 - skin(c)), lambda p, c, t: (p[:, 2] > .97) * (p[:, 2] < 1.6) * (abs(p[:, 0]) < .37) * (1 - skin(c)) * ((p[:, 2] > 1.2) | (abs(p[:, 0]) < .26)),
           lambda p, c, t: (p[:, 2] < .97) * (p[:, 2] > .13) * (abs(p[:, 0]) < .31) * (1 - skin(c))),
    blonde=(lambda p, c, t: (p[:, 2] > 1.27) * np.where(p[:, 2] > 1.62, (abs(p[:, 0]) > .07) | (p[:, 1] > -.03) | (p[:, 2] > 1.835), (abs(p[:, 0]) > .07) | (p[:, 1] > .06)) * blond(c),
            lambda p, c, t: (p[:, 2] > 1.2) * (p[:, 2] < 1.56) * (abs(p[:, 0]) < .19) * (1 - skin(c)) * (1 - blond(c)), lambda p, c, t: (p[:, 2] < 1.19) * (p[:, 2] > .9) * (abs(p[:, 0]) < .29) * (1 - skin(c))),
    barman=(lambda p, c, t: (p[:, 2] > 1.62) * (lum(c) < .3) * (1 - skin(c)), none, none),
    goth=(lambda p, c, t: (p[:, 2] > 1.27) * (lum(c) > .25) * np.where(p[:, 2] > 1.62, (abs(p[:, 0]) > .066) | (p[:, 1] > -.045) | (p[:, 2] > 1.835), (abs(p[:, 0]) > .075) * (abs(p[:, 0]) < .185) * (c[:, 0] - c[:, 2] < .32) * ((c[:, 0] - c[:, 1]) < .13)),
          lambda p, c, t: (p[:, 2] > 1.15) * (p[:, 2] < 1.6) * (abs(p[:, 0]) < .2) * (lum(c) < .2), lambda p, c, t: (p[:, 2] < 1.15) * (p[:, 2] > .92) * (abs(p[:, 0]) < .25) * (lum(c) < .2)),
    voc2=(lambda p, c, t: (p[:, 2] > 1.2) * (1 - skin(c)) * ((p[:, 2] > 1.52) | (p[:, 1] > .07) | (c[:, 0] - c[:, 1] > .05) | (abs(p[:, 0]) > .13)),
          lambda p, c, t: (p[:, 2] > 1.2) * (p[:, 2] < 1.52) * (p[:, 1] < .07) * (abs(p[:, 0]) < .13) * (1 - skin(c)) * (c[:, 0] - c[:, 1] < .05), lambda p, c, t: (p[:, 2] < 1.17) * (p[:, 2] > .9) * (abs(p[:, 0]) < .25) * (lum(c) > .6) * (c[:, 0] - c[:, 2] < .12)),
    oldvoc=(lambda p, c, t: (p[:, 2] > 1.3) * (lum(c) < .3) * ((p[:, 2] > 1.52) | (p[:, 1] > .06) | (abs(p[:, 0]) > .12)), none, lambda p, c, t: (p[:, 2] < 1.14) * (p[:, 2] > .88) * (abs(p[:, 0]) < .27) * (lum(c) > .62)),
    club=(lambda p, c, t: (p[:, 2] > 1.3) * (lum(c) < .25) * ((p[:, 2] > 1.6) | (p[:, 1] > .1)) * ((p[:, 2] > 1.7) | (p[:, 1] > -.02)), none, none),
    stage=(lambda p, c, t: (lum(c) < .32) * (1 - skin(c)) * ((p[:, 2] > 1.6) | (p[:, 2] > 1.53) * (abs(p[:, 0]) > .09) | (p[:, 2] > 1.34) * (p[:, 1] > .09)),
           lambda p, c, t: (p[:, 2] > 1.19) * (p[:, 2] < 1.56) * (abs(p[:, 0]) < .2) * (p[:, 1] < .1) * (1 - skin(c)), lambda p, c, t: (p[:, 2] < 1.19) * (p[:, 2] > .77) * (abs(p[:, 0]) < .25) * (1 - skin(c))),
    drummer=(lambda p, c, t: (p[:, 2] > 1.66) * (1 - skin(c)), lambda p, c, t: (p[:, 2] > .97) * (p[:, 2] < 1.67) * (abs(p[:, 0]) < .39) * (1 - skin(c)) * ((p[:, 2] > 1.36) | (abs(p[:, 0]) < .27)), lambda p, c, t: (p[:, 2] < .97) * (p[:, 2] > .12) * (abs(p[:, 0]) < .35) * (1 - skin(c))),
    rocker=(none, lambda p, c, t: (p[:, 2] > 1.13) * (p[:, 2] < 1.63) * (abs(p[:, 0]) < .45) * (1 - skin(c)), lambda p, c, t: (p[:, 2] < 1.1) * (p[:, 2] > .5) * (abs(p[:, 0]) < .26) * (1 - skin(c))),
    dancingw=(none, lambda p, c, t: (t == 'sport_bra01.png') * 1., lambda p, c, t: (t == 'Jogging_Pants_2_diffuse.jpg') * 1.),
    makehuman=(lambda p, c, t: hairline(p) * (t == 'old_lightskinned_female_diffuse.png'), lambda p, c, t: (t == 'male_casualsuit01_diffuse.png') * (p[:, 2] > 1.1), lambda p, c, t: (t == 'male_casualsuit01_diffuse.png') * (p[:, 2] < 1.07)),
)


WHOLE = []


def source(name, rule=None, scale=1., by=(0, 0, 0), about=(0, 0, 1.6)):
    src = read(name)
    if not WHOLE:
        WHOLE.append(src['tri'])     # the body with its own head: closed, so the skeleton can be fitted to it
    if rule:
        src = cut(src, rule)
    src['mask'] = np.stack([np.clip(f(src['P'], src['C'], src['T']), 0, 1) for f in MASKS[name]], 1)
    if name == 'blonde':
        # Her face came out paler than the rest of her.
        k = (skin(src['C']) * (src['mask'].max(1) < .1) * smooth(1.5, 1.6, src['P'][:, 2]))[:, None]
        src['C'] = src['C'] * (1 - k) + np.clip(src['C'] * [1.06, .96, .89], 0, 1) * k
    if name not in ('makehuman', 'dancingw'):
        # Dark eyes, brows and lips are no hair.
        x, y, z = src['P'].T
        src['mask'][(abs(x) < .058) & (y < -.02) & (z > 1.6) & (z < 1.785), 0] = 0
    return move(src, scale, np.array(by), np.array(about))


def headless(name, top=1.6, warm=lambda c: c[:, 0] - c[:, 2] > .012, wide=.2):
    """A body without its head, neck and long hair; the shoulders under them come with the new head (`dressed`)."""
    return source(name, lambda p, c, t: ~((p[:, 2] > top) | ((p[:, 2] > 1.45) & (abs(p[:, 0]) < wide) & warm(c)) | ((p[:, 2] > 1.5) & (abs(p[:, 0]) < .1))))


def made(tri, colour, mask=(0, 0, 0)):
    """A part built here in one colour."""
    tri = np.asarray(tri, float)
    dice = np.random.default_rng(2)
    a = np.linalg.norm(np.cross(tri[:, 1] - tri[:, 0], tri[:, 2] - tri[:, 0]), axis=1)
    i = dice.choice(len(tri), 60000, p=a / a.sum())
    b = dice.random((len(i), 2))
    b[b.sum(1) > 1] = 1 - b[b.sum(1) > 1]
    P = (tri[i] * np.c_[1 - b.sum(1), b][:, :, None]).sum(1)
    n = np.cross(tri[i, 1] - tri[i, 0], tri[i, 2] - tri[i, 0])
    return dict(tri=tri, P=P, N=n / np.linalg.norm(n, axis=1, keepdims=True).clip(1e-9), C=np.tile(np.array(colour, float), (len(P), 1)), mask=np.tile(np.array(mask, float), (len(P), 1)))


def shell(at, turns=28, rings=9, close=False):
    """Surface over a grid: at(angle 0..1, height 0..1)."""
    g = [[at(i / turns, j / rings) for i in range(turns)] for j in range(rings + 1)]
    out = []
    for j in range(rings):
        for i in range(turns):
            a, b, c, d = g[j][i], g[j][(i + 1) % turns], g[j + 1][(i + 1) % turns], g[j + 1][i]
            out += [(a, b, c), (a, c, d)]
    return out


def tone(src, by):
    """Skin of a head in the tone of the arms it gets."""
    k = (1 - src['mask'].max(1))[:, None]
    src['C'] = src['C'] * (1 - k) + np.clip(src['C'] * by, 0, 1) * k
    return src


def dressed(src, low, colour, wide=.078, y=.02, deep=.085):
    """Shoulders that came with a head belong to the shirt, up to a round neckline that is lower in front."""
    p = src['P']
    s = (p[:, 2] < 1.62) & (((p[:, 0] / wide) ** 2 + ((p[:, 1] - y) / deep) ** 2 > 1) | (p[:, 2] < low)) & (p[:, 2] < low + .045 + np.clip(p[:, 1] + .02, 0, .06) * 1.2 + np.clip(abs(p[:, 0]) - .07, 0, .1)) & (src['mask'][:, 0] < .5)
    src['C'][s], src['mask'][s] = colour, (0, 1, 0)
    return src


SHIRT = (.035, .035, .042)


def face_of(name, by, scale=1., low=1.5):
    """Head and bare neck of a dressed source, without its collar."""
    bare_neck = lambda p, c, t: (p[:, 2] > low) & (abs(p[:, 0]) < .074) & (c[:, 0] - c[:, 2] > .05)
    rule = dict(
        barman=lambda p, c, t: (p[:, 2] > 1.665) | ((p[:, 2] > 1.6) & (abs(p[:, 0]) < .07) & (p[:, 1] < .0)) | bare_neck(p, c, t),
        male2=lambda p, c, t: (p[:, 2] > 1.61) | bare_neck(p, c, t),
        fanm=lambda p, c, t: (p[:, 2] > 1.6) | (MASKS['fanm'][0](p, c, t) > .5) | bare_neck(p, c, t),
        club=lambda p, c, t: (p[:, 2] > 1.63) | (MASKS['club'][0](p, c, t) > .5),
        blonde=lambda p, c, t: (p[:, 2] > 1.63) | ((MASKS['blonde'][0](p, c, t) > .5) & ((p[:, 2] > 1.5) | (abs(p[:, 0]) < .15))))[name]
    return source(name, rule, scale, by)


def yoke(scale=1.07, by=(0, .035, -.035), colour=SHIRT, under=.9, back=None):
    """Closes the shirt around a new neck: a layer just under the cloth, so that only the holes show it."""
    s = source('makehuman', lambda p, c, t: (p[:, 2] > np.where(p[:, 1] < 0, 1.505, 1.42)) & (p[:, 2] < 1.6) & (abs(p[:, 0]) < .19) & (t == 'old_lightskinned_female_diffuse.png'), scale, by)
    for k in ('tri', 'P'):
        s[k][..., 1] = by[1] + (s[k][..., 1] - by[1]) * under
    s['C'][:], s['mask'][:] = colour, (0, 1, 0)
    if back:
        s['C'][s['P'][:, 1] > .03] = back
    return s


def collar(z, y=.012, rx=.08, ry=.084, drop=.035, colour=SHIRT):
    """Ribbed neck of a shirt, lower in front; it hides where the new neck goes into the cloth."""
    def at(u, v):
        a, t, r = u * 2 * math.pi, v * 2 * math.pi, .0085 + .0007 * math.cos(u * 60 * math.pi)
        out = 1 + (r * math.cos(t) * .7) / rx
        return (rx * out * math.sin(a), y - ry * out * math.cos(a), z - drop * (1 + math.cos(a)) / 2 + r * 1.9 * math.sin(t))
    return made(shell(at, 60, 8), colour, (0, 1, 0))


def sporty(by=(.95, .91, .97)):
    """Body in a top and leggings, up to the chin. The body goes on under the clothes and only takes their colour there,
    so nothing opens at the edges."""
    s = tone(source('dancingw', lambda p, c, t: (p[:, 2] < 1.655) & (t != 'ponytail01_diffuse.png')), by)
    # The white top gets a colour in the game: grey leaves no white line along its edge.
    s['C'] = np.where(s['mask'][:, 1:2] > .5, s['C'] * .32, s['C'])
    # Cells of 6 mm around the cloth: quicker than asking for the nearest point four million times.
    cell = lambda pts: tuple(np.floor((pts + [1.5, 1.5, .5]) / .006).astype(int).T)
    filled = np.zeros((500, 500, 450), bool)
    filled[cell(s['P'][s['mask'].max(1) > .5])] = True
    for axis in range(3):
        filled = filled | np.roll(filled, 1, axis) | np.roll(filled, -1, axis)
    seen = ~((s['T'] == 'young_lightskinned_female_diffuse3.png') & filled[cell(s['P'])])
    for k in ('P', 'N', 'C', 'T', 'mask'):
        s[k] = s[k][seen]
    return s


def suit():
    """Clothes, shoes and hands; any head fits into the open collar."""
    return source('makehuman', lambda p, c, t: (t == 'male_casualsuit01_diffuse.png') | (t == 'shoes05_diffuse.png') | (abs(p[:, 0]) > .46))


# Whole models, or a head on a body that is complete under it: nothing has to be patched.
PEOPLE = dict(
    long=lambda: [source('fanm')],
    rock=lambda: [source('male2')],
    shirt=lambda: [suit(), face_of('fanm', (0, -.045, .015), 1.)],
    plaid=lambda: [suit(), face_of('barman', (0, -.05, -.02), 1.04)],
    jacket=lambda: [headless('rocker', 1.62, lambda c: (c[:, 0] > .3) & (c[:, 0] - c[:, 2] > .08), .13), yoke(1.1, (0, .045, -.022), (.05, .05, .056), .97, (.125, .125, .135)), collar(1.578, .012, .077, .08, colour=(.05, .05, .056)), face_of('fanm', (0, .01, .0), 1.02)],
    curly=lambda: [source('fanw')],
    goth=lambda: [source('goth')],
    crop=lambda: [source('voc2')],
    blonde=lambda: [source('blonde')],
    tank=lambda: [sporty(), face_of('club', (0, .02, .0), 1.02)],
    wavy=lambda: [sporty(), face_of('blonde', (0, .02, .0), 1.02)],
    dancer=lambda: [source('stage')],
    dancer2=lambda: [source('blonde')],
)

parts = PEOPLE[WHO]()
tri, P, C, K, N = (np.concatenate([p[k] for p in parts]) for k in ('tri', 'P', 'C', 'mask', 'N'))
print('PERSON', WHO, 'triangles of the sources', len(tri))

# ---------------------------------------------------------------- the light mesh
bpy.ops.wm.read_factory_settings(use_empty=True)
corners, index = np.unique(np.round(tri.reshape(-1, 3), 5), axis=0, return_inverse=True)
faces = index.reshape(-1, 3)
faces = faces[(faces[:, 0] != faces[:, 1]) & (faces[:, 1] != faces[:, 2]) & (faces[:, 0] != faces[:, 2])]
mesh = bpy.data.meshes.new(WHO)
mesh.from_pydata(corners.tolist(), [], faces.tolist())
mesh.validate()
body = bpy.data.objects.new('Near', mesh)
bpy.context.collection.objects.link(body)
bpy.context.view_layer.objects.active = body
body.select_set(True)


def lighter(o, count, face_share):
    """Fewer triangles, more of them left on the face."""
    g = o.vertex_groups.new(name='spare')
    for v in o.data.vertices:
        x, y, z = v.co
        face = z > 1.62 and abs(x) < .1 and y < 0
        g.add([v.index], 1 - face_share if face else .75 if z > 1.55 or abs(x) > .36 else 1., 'REPLACE')
    for _ in range(4):
        n = len(o.data.polygons)
        if n <= count * 1.04:
            break
        d = o.modifiers.new('d', 'DECIMATE')
        d.ratio, d.vertex_group, d.vertex_group_factor = count / n, 'spare', 1.
        bpy.ops.object.modifier_apply(modifier='d')
    o.vertex_groups.clear()


if len(body.data.polygons) > COUNTS[0]:
    lighter(body, COUNTS[0], .75)
bpy.ops.object.shade_smooth()
mesh = body.data

# A map of its own: head and body apart, the head 2.3 times larger.
bpy.ops.object.mode_set(mode='EDIT')
bpy.ops.mesh.select_mode(type='FACE')
top = [max(mesh.vertices[v].co.z for v in f.vertices) > 1.6 and abs(f.center.x) < .2 for f in mesh.polygons]
for which in (True, False):
    bpy.ops.mesh.select_all(action='DESELECT')
    bpy.ops.object.mode_set(mode='OBJECT')
    mesh.polygons.foreach_set('select', [t == which for t in top])
    bpy.ops.object.mode_set(mode='EDIT')
    bpy.ops.uv.smart_project(angle_limit=math.radians(75), island_margin=.0, area_weight=.6, scale_to_bounds=False, correct_aspect=False)


def arrange():
    """All pieces at one scale (the head larger), side by side."""
    bpy.ops.mesh.select_all(action='SELECT')
    bpy.ops.uv.select_all(action='SELECT')
    bpy.ops.uv.average_islands_scale()
    bpy.ops.object.mode_set(mode='OBJECT')
    uv = mesh.uv_layers.active.data
    for f, t in zip(mesh.polygons, top):
        if t:
            for l in f.loop_indices:
                uv[l].uv *= 2.3
    bpy.ops.object.mode_set(mode='EDIT')
    bpy.ops.uv.pack_islands(rotate=True, scale=True, margin=.004)
    bpy.ops.object.mode_set(mode='OBJECT')


def corners_on_map():
    uv = np.empty(len(mesh.loops) * 2)
    mesh.uv_layers.active.data.foreach_get('uv', uv)
    return uv.reshape(-1, 2)[np.array([f.loop_indices[:] for f in mesh.polygons])] * SIZE - .5


def covered():
    """Triangles that lie on others on the map: a strand of hair folded over itself would take the colour of the neck."""
    owner, bad = np.full((SIZE, SIZE), -1), np.zeros(len(mesh.polygons), bool)
    for t, ((ax, ay), (bx, by), (cx, cy)) in enumerate(corners_on_map()):
        det = (by - cy) * (ax - cx) + (cx - bx) * (ay - cy)
        if abs(det) < 1e-9:
            continue
        X, Y = np.meshgrid(np.arange(max(int(min(ax, bx, cx)), 0), min(int(max(ax, bx, cx)) + 2, SIZE)), np.arange(max(int(min(ay, by, cy)), 0), min(int(max(ay, by, cy)) + 2, SIZE)))
        a = ((by - cy) * (X - cx) + (cx - bx) * (Y - cy)) / det
        b = ((cy - ay) * (X - cx) + (ax - cx) * (Y - cy)) / det
        ok = (a > .03) & (b > .03) & (a + b < .97)
        x, y = X[ok], Y[ok]
        bad[t] = (owner[y, x] >= 0).any()
        if not bad[t]:
            owner[y, x] = t
    return bad


arrange()
for turn in range(6):
    bad = covered()
    print('FOLDED', WHO, int(bad.sum()))
    if not bad.any():
        break
    mesh.polygons.foreach_set('select', bad)
    bpy.ops.object.mode_set(mode='EDIT')
    bpy.ops.uv.smart_project(angle_limit=math.radians(max(20, 60 - 10 * turn)), island_margin=.0, area_weight=.6, scale_to_bounds=False, correct_aspect=False)
    arrange()

# ---------------------------------------------------------------- its texture: every pixel takes the nearest colours of the sources
tree = kdtree.KDTree(len(P))
for i, p in enumerate(P.tolist()):
    tree.insert(p, i)
tree.balance()
n = len(mesh.polygons)
loops = np.array([f.loop_indices[:] for f in mesh.polygons])
at = np.array([mesh.vertices[l.vertex_index].co for l in mesh.loops])[loops]
UV = corners_on_map()
picture, done = np.zeros((SIZE, SIZE, 6)), np.zeros((SIZE, SIZE), bool)
flat = [f.normal.copy() for f in mesh.polygons]
for t in range(n):
    (ax, ay), (bx, by), (cx, cy) = UV[t]
    x0, x1, y0, y1 = max(int(min(ax, bx, cx)), 0), min(int(max(ax, bx, cx)) + 1, SIZE - 1), max(int(min(ay, by, cy)), 0), min(int(max(ay, by, cy)) + 1, SIZE - 1)
    det = (by - cy) * (ax - cx) + (cx - bx) * (ay - cy)
    if abs(det) < 1e-9:
        continue
    X, Y = np.meshgrid(np.arange(x0, x1 + 1), np.arange(y0, y1 + 1))
    a = ((by - cy) * (X - cx) + (cx - bx) * (Y - cy)) / det
    b = ((cy - ay) * (X - cx) + (ax - cx) * (Y - cy)) / det
    c = 1 - a - b
    ok = (a > -.02) & (b > -.02) & (c > -.02)
    for x, y, p in zip(X[ok], Y[ok], (np.stack([a[ok], b[ok], c[ok]], 1) @ at[t]).tolist()):
        # Only points that look the same way: the inner side of an arm must not take the colour of the shirt it touches,
        # nor the hair that of the neck behind it.
        near = np.array([q[1] for q in tree.find_n(p, 16)])
        same = near[N[near] @ flat[t] > .1]
        near = same[:4] if len(same) else near[:4]
        picture[y, x, :3] = C[near[:3]].mean(0)
        # Points of the other side of a thin strand look the other way.
        n = N[near]
        n = n[n @ flat[t] > 0]
        picture[y, x, 3:] = n.mean(0) if len(n) else flat[t]
        done[y, x] = True
for _ in range(10):     # colours run over the edges, so that nothing shines through at the seams
    total, count = np.zeros_like(picture), np.zeros((SIZE, SIZE))
    for dy, dx in ((0, 1), (1, 0), (0, -1), (-1, 0)):
        s = np.roll(done, (dy, dx), (0, 1))
        total += np.roll(picture, (dy, dx), (0, 1)) * s[..., None]
        count += s
    new = ~done & (count > 0)
    picture[new] = total[new] / count[new][:, None]
    done |= new


def painted(name, rgb, raw=False):
    im = bpy.data.images.new(name, rgb.shape[1], rgb.shape[0], is_data=raw)
    im.pixels.foreach_set(np.concatenate([rgb, np.ones((*rgb.shape[:2], 1))], 2).astype('f4').ravel())
    im.pack()
    return im


image = painted(WHO, picture[..., :3])
# Normals as glTF sees them: x, z, -y. Two thirds of the size are enough for a fan.
turned = picture[..., [3, 5, 4]] * [1, 1, -1]
if not STAR:
    at = (np.arange(1024) + .5) * SIZE / 1024 - .5
    lo = at.astype(int).clip(0, SIZE - 2)
    f = at - lo
    turned = turned[lo] * (1 - f)[:, None, None] + turned[lo + 1] * f[:, None, None]
    turned = turned[:, lo] * (1 - f)[None, :, None] + turned[:, lo + 1] * f[None, :, None]
turned /= np.linalg.norm(turned, axis=2, keepdims=True).clip(1e-6)
relief = painted(WHO + '-normals', turned * .5 + .5, True)
mat = bpy.data.materials.new(WHO)
mat.use_nodes = True
tex = mat.node_tree.nodes.new('ShaderNodeTexImage')
tex.image = image
shade = next(q for q in mat.node_tree.nodes if q.type == 'BSDF_PRINCIPLED')
shade.inputs['Roughness'].default_value = .8
mat.node_tree.links.new(tex.outputs['Color'], shade.inputs['Base Color'])
# glTF calls it a normal map of the surface; the shader of the hall knows better.
bump, turn = mat.node_tree.nodes.new('ShaderNodeTexImage'), mat.node_tree.nodes.new('ShaderNodeNormalMap')
bump.image = relief
mat.node_tree.links.new(bump.outputs['Color'], turn.inputs['Color'])
mat.node_tree.links.new(turn.outputs['Normal'], shade.inputs['Normal'])
mesh.materials.append(mat)

colour = mesh.color_attributes.new('Color', 'BYTE_COLOR', 'POINT')
for v in mesh.vertices:
    near = np.array([q[1] for q in tree.find_n(v.co, 90)])
    same = near[N[near] @ np.array(v.normal) > 0]
    near = same[:60] if len(same) > 5 else near[:60]
    colour.data[v.index].color = (*K[near].mean(0), 1)
mesh.color_attributes.active_color = colour
# Usual brightness of hair, top and trousers (linear, as the shader sees them) for the table in src/scene/crowdPlan.ts.
linear = np.where(C > .04045, ((C + .055) / 1.055) ** 2.4, C / 12.92)
print('SHADES', WHO, [round(float(np.median(lum(linear[K[:, i] > .6]))), 4) if (K[:, i] > .6).any() else 0 for i in range(3)], 'covered', round(float(done.mean()), 2))

counts = [len(mesh.polygons)]
for name, count in (('Mid', COUNTS[1]), ('Far', COUNTS[2])):
    o = body.copy()
    o.data = mesh.copy()
    o.name = name
    bpy.context.collection.objects.link(o)
    bpy.ops.object.select_all(action='DESELECT')
    o.select_set(True)
    bpy.context.view_layer.objects.active = o
    lighter(o, count, .8)
    counts.append(len(o.data.polygons))
print('TRIANGLES', WHO, counts)
shape = bpy.data.meshes.new('Shape')
corners, index = np.unique(np.round(WHOLE[0].reshape(-1, 3), 5), axis=0, return_inverse=True)
shape.from_pydata(corners.tolist(), [], index.reshape(-1, 3).tolist())
shape.validate()
o = bpy.data.objects.new('Shape', shape)
bpy.context.collection.objects.link(o)
o.hide_render = True
bpy.ops.wm.save_as_mainfile(filepath=OUT)
