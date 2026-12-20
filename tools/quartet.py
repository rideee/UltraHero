"""Build the optional six-model pack from extracted sources in local/quartet-source.
Run Blender --background --factory-startup --disable-autoexec --python-exit-code 1 --python tools/quartet.py
from the repository root. See docs/grafiki.md for filenames and credits.
"""
import bpy as b
from pathlib import Path
from mathutils import Vector
import numpy as np
from mathutils import Matrix
base = Path('local/quartet-source').resolve()
out = base.parent / 'quartet'
out.mkdir(exist_ok=True)

def material(o, path):
    mat = b.data.materials.new('finish')
    mat.use_nodes = True
    node = mat.node_tree.nodes.new('ShaderNodeTexImage')
    node.image = b.data.images.load(str(path))
    mat.node_tree.links.new(node.outputs[0], mat.node_tree.nodes.get('Principled BSDF').inputs['Base Color'])
    o.data.materials.clear()
    o.data.materials.append(mat)

def vertices(o):
    p = np.empty(len(o.data.vertices) * 3, np.float32)
    o.data.vertices.foreach_get('co', p)
    return p.reshape(-1, 3) @ np.array(o.matrix_world)[:3, :3].T + np.array(o.matrix_world)[:3, 3]

def bind(o, vocal):
    b.ops.object.select_all(action='DESELECT')
    o.select_set(True)
    b.context.view_layer.objects.active = o
    mat = o.matrix_world.copy()
    o.parent = None
    o.matrix_world = mat
    o.scale *= 1.76 / vertices(o)[:, 2].max()
    b.ops.object.transform_apply(location=True, rotation=True, scale=True)
    mod = o.modifiers.new('Stage budget', 'DECIMATE')
    mod.ratio = 0.045
    b.ops.object.modifier_apply(modifier=mod.name)
    for p in o.data.polygons:
        p.use_smooth = True
    p = vertices(o)
    arm = b.data.armatures.new('Quartet')
    rig = b.data.objects.new('StageRig', arm)
    b.context.collection.objects.link(rig)
    b.context.view_layer.objects.active = rig
    b.ops.object.mode_set(mode='EDIT')
    weights = {}

    def joint(name, parent, h, t, rad=0.08):
        bone = arm.edit_bones.new('bone_' + name)
        bone.head = h
        bone.tail = t
        if parent:
            bone.parent = arm.edit_bones['bone_' + parent]
        if rad:
            a = p - np.array(h)
            v = np.array(t) - h
            r = a - np.clip(a @ v / (v @ v), 0, 1)[:, None] * v
            weights[bone.name] = (r * r).sum(1) / rad ** 2
    if vocal:
        joint('pelvis', None, (0.02, 0.04, 0.89), (0, 0, 1.04), 0.16)
        joint('stomach_lower', 'pelvis', (0, 0, 1.04), (0, 0, 1.21), 0.14)
        joint('stomach_upper', 'stomach_lower', (0, 0, 1.21), (0, 0.01, 1.39), 0.15)
        joint('chest', 'stomach_upper', (0, 0.01, 1.39), (0.02, 0.01, 1.5), 0.17)
        joint('head', 'chest', (0.02, 0.01, 1.5), (0.02, 0.01, 1.72), 0.16)
        joint('stand', None, (0, -0.23, 0), (0, -0.23, 1.5), 0.024)
        for k, suf in [(1, 'l'), (-1, 'r')]:
            joint('thigh_' + suf, None, (k * 0.09, 0.05, 0.92), (k * 0.27, 0.13, 0.04), 0.12)
        # Keep the microphone pole stationary as the torso sways.
        weights['bone_stand'] = np.where((p[:, 1] < -0.166) & (abs(p[:, 0]) < 0.046) & (p[:, 2] < 1.46), -15, 100)
    else:
        joint('pelvis', None, (-0.11, -0.03, 0.86), (-0.115, 0, 1.02), 0.145)
        joint('stomach_lower', 'pelvis', (-0.115, 0, 1.02), (-0.11, 0.02, 1.15), 0.13)
        joint('stomach_upper', 'stomach_lower', (-0.11, 0.02, 1.15), (-0.075, 0.04, 1.3), 0.14)
        joint('chest', 'stomach_upper', (-0.075, 0.04, 1.3), (-0.06, 0.04, 1.44), 0.15)
        joint('neck', 'chest', (-0.06, 0.04, 1.44), (-0.09, 0.05, 1.51), 0.085)
        joint('head', 'neck', (-0.09, 0.05, 1.51), (-0.12, 0.06, 1.71), 0.15)
        for k, suf in [(1, 'l'), (-1, 'r')]:
            l = k == 1
            hip = (0, -0.04, 0.89) if l else (-0.22, 0, 0.91)
            knee = (0.156, -0.065, 0.51) if l else (-0.262, 0.055, 0.5)
            ankle = (0.32, 0.05, 0.1) if l else (-0.32, 0.11, 0.1)
            shoulder = (0.12, 0.055, 1.42) if l else (-0.24, 0.045, 1.37)
            elbow = (0.215, 0.005, 1.17) if l else (-0.29, 0.04, 1.12)
            wrist = (0.203, -0.137, 1.34) if l else (-0.307, -0.106, 1.29)
            tip = (0.176, -0.165, 1.48) if l else (-0.303, -0.11, 1.41)

            def add(n, parent, h, t, r):
                joint(n + '_' + suf, parent if parent in ['pelvis', 'chest'] else parent + '_' + suf, h, t, r)
            add('thigh', 'pelvis', hip, knee, 0.114)
            add('knee', 'thigh', knee, ankle, 0.079)
            add('ankle', 'knee', ankle, (ankle[0], ankle[1] - 0.14, 0.03), 0.06)
            add('bicep', 'chest', shoulder, elbow, 0.073)
            add('forearm', 'bicep', elbow, wrist, 0.067)
            add('palm', 'forearm', wrist, tip, 0.065)
            add('hand_middle_base', 'palm', tip, (tip[0], tip[1], tip[2] + 0.03), 0)
    b.ops.object.mode_set(mode='OBJECT')
    # Blend the four closest bone segments, normalized by limb radius.
    scores = np.stack(list(weights.values()), axis=1)
    if not vocal:
        # In the source pose the raised fingers overlap the upper arm in
        # projection. Follow the surface from each hand down to the wrist.
        edges = [set() for _ in p]
        for edge in o.data.edges:
            a, other = edge.vertices
            edges[a].add(other)
            edges[other].add(a)
        # UV islands have duplicate vertices. Join coincident points for the
        # weight solve only, leaving texture coordinates and geometry intact.
        seen = {}
        for i, coord in enumerate(p.round(4)):
            twin = seen.setdefault(tuple(coord), i)
            if twin != i:
                edges[twin].add(i)
                edges[i].add(twin)
        x, y, z = p.T
        above = z > 1.24
        for side in ['r', 'l']:
            region = (x < -.221) & (y < -.012) if side == 'r' else (x > .112) & (y < -.058)
            mask = above & region
            # The right elbow rests against the waist but belongs to a separate
            # surface below the armpit. Seed a flood fill at the outside elbow.
            if side == 'r':
                allowed = (z < 1.275) & (z > .99)
                queue = [np.linalg.norm(p - (-.32, .03, 1.12), axis=1).argmin()]
                elbow = set(queue)
                while queue:
                    for n in edges[queue.pop()] - elbow:
                        if allowed[n]:
                            elbow.add(n)
                            queue.append(n)
                outer = np.zeros(len(p), dtype=bool)
                outer[list(elbow)] = True
                arm = [list(weights).index('bone_' + name + '_r') for name in ('forearm','bicep','palm')]
                scores[outer, :] += 30
                for index in arm:
                    scores[outer, index] -= 30
                    scores[allowed & ~outer, index] += 30
            palm = list(weights).index('bone_palm_' + side)
            forearm = list(weights).index('bone_forearm_' + side)
            scores[(z>1.28) & ~mask, palm] += 20
            scores[(z > 1.30) & ~mask, forearm] += 20
            scores[mask, :] += 20
            scores[mask, palm] -= 20
            scores[mask, forearm] -= 20
        # Diffuse weights only along real edges to smooth the elbow transition.
        values = np.exp(-3 * (scores - scores.min(axis=1, keepdims=True)))
        values /= values.sum(axis=1, keepdims=True)
        a, other = np.array([(i, j) for i, adj in enumerate(edges) for j in adj]).T
        counts = np.maximum(1, np.bincount(a, minlength=len(p)))[:, None]
        for _ in range(20):
            sums = np.zeros_like(values)
            np.add.at(sums, a, values[other])
            values = .45 * values + .55 * sums / counts
        scores = -np.log(values + 1e-12) / 5
    ix = np.argsort(scores, axis=1)[:, :4]
    values = np.take_along_axis(scores, ix, axis=1)
    w = np.exp(-5 * (values - values[:, :1]))
    w /= w.sum(axis=1)[:, None]
    groups = [o.vertex_groups.new(name=n) for n in weights]
    for i, row in enumerate(ix):
        for j, idx in enumerate(row):
            if w[i, j] > 0.001:
                groups[idx].add([i], float(w[i, j]), 'REPLACE')
    o.modifiers.new('Quartet', 'ARMATURE').object = rig
    o.parent = rig
for arg in ['lead', 'drums', 'prs', 'bass', 'singer', 'rhythm']:
    d = base / arg
    f = next((p for p in d.rglob('*') if p.suffix.lower() in ['.glb', '.fbx', '.obj', '.gltf']))
    b.ops.wm.read_factory_settings(use_empty=True)
    kw = dict(filepath=str(f))
    if f.suffix.lower() == '.obj':
        b.ops.wm.obj_import(**kw)
    elif f.suffix.lower() == '.fbx':
        b.ops.import_scene.fbx(**kw)
    else:
        b.ops.import_scene.gltf(**kw)
    s = b.context.scene
    for im in b.data.images:
        if im.packed_file:
            continue
        p = next(d.rglob(Path(im.filepath).name), None) if im.filepath else None
        if p:
            im.filepath = str(p)
            im.reload()
    meshes = [o for o in s.objects if o.type == 'MESH']
    print('Preparing', arg)
    o = meshes[0]
    if arg in ('singer', 'rhythm'):
        bind(o, arg == 'singer')
    if arg in ('prs', 'bass'):
        material(o, next(d.rglob('base_color_opacity.tga.png' if arg == 'prs' else '*BaseColor.png')))
        pts = vertices(o)
        axis = 2 if arg == 'prs' else 1
        left = pts[:, axis].min()
        length = np.ptp(pts[:, axis])
        neck = pts[(pts[:, axis] > left + 0.5 * length) & (pts[:, axis] < left + 0.76 * length)]
        center = (neck.min(0) + neck.max(0)) / 2
        center[axis] = left + 0.18 * length
        # Input models have different longitudinal axes. Align the bridge to the hand targets.
        basis = ((0, 0, 1), (-1, 0, 0), (0, -1, 0)) if arg == 'prs' else ((0, 1, 0), (-1, 0, 0), (0, 0, 1))
        mx = Matrix(basis).to_4x4()
        mx = Matrix.Rotation(1.57079633, 4, 'X') @ mx
        o.matrix_world = Matrix.Scale((1.04 if arg == 'prs' else 1.17) / length, 4) @ mx @ Matrix.Translation(-Vector(center)) @ o.matrix_world
    if arg in ('lead', 'drums'):
        for ob in s.objects:
            ob.animation_data_clear()
        rig = next((ob for ob in s.objects if ob.type == 'ARMATURE'))
        for pb in rig.pose.bones:
            pb.matrix_basis.identity()
        for ob in meshes:
            if ob.name in ['Tops', 'clothing']:
                ob.data.materials[0].name = 'StageShirt'
            if ob.name == 'Body':
                ob.data.materials[0].name = 'StageSkin'
            for m in ob.data.materials:
                if not m.use_nodes:
                    continue
                bs = m.node_tree.nodes.get('Principled BSDF')
                if not bs:
                    continue
                for a in ('Metallic', 'Roughness', 'Normal', 'Alpha'):
                    for link in list(bs.inputs[a].links):
                        m.node_tree.links.remove(link)
                bs.inputs['Metallic'].default_value = 0
                bs.inputs['Roughness'].default_value = 0.72
                bs.inputs['Alpha'].default_value = 1
                if ob.name in ['Eyelashes', 'RightCornea', 'LeftCornea', 'Eyewear', 'default']:
                    ob.hide_render = True
                if ob.name == 'Tops':
                    for link in list(bs.inputs['Base Color'].links):
                        m.node_tree.links.remove(link)
                    bs.inputs['Base Color'].default_value = (0.012, 0.014, 0.024, 1)
    for im in b.data.images:
        if im.size[0] > 1536:
            im.scale(1536, 1536)
    b.ops.export_scene.gltf(filepath=str(out / (arg + '.glb')), export_animations=False, use_renderable=True, export_image_format='JPEG', export_jpeg_quality=90)
credits = Path('ASSETS.md').read_text(encoding='utf-8').split('## The Underground')[1].split('Opcjonalna paczka')[0]
(out / 'credits.md').write_text('# The Underground\n' + credits, encoding='utf-8')
