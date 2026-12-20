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

def bind_singer(o):
    b.ops.object.select_all(action='DESELECT')
    o.select_set(True)
    b.context.view_layer.objects.active = o
    mat = o.matrix_world.copy()
    o.parent = None
    o.matrix_world = mat
    o.scale *= 1.76 / vertices(o)[:, 2].max()
    b.ops.object.transform_apply(location=True, rotation=True, scale=True)
    mod = o.modifiers.new('Stage budget', 'DECIMATE')
    mod.ratio = 0.034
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
    # Normalized landmarks for 38 Singing WSE Girl. Each wrist drives a
    # closed hand, including the microphone baked into the right fist.
    joint('pelvis', None, (0,0,.81),(0,0,1.02),.19)
    joint('stomach_lower','pelvis',(0,0,1.02),(0,0,1.16),.15)
    joint('stomach_upper','stomach_lower',(0,0,1.16),(.03,0,1.29),.14)
    joint('chest','stomach_upper',(.03,0,1.29),(.04,.04,1.46),.17)
    joint('head','chest',(.04,.04,1.46),(.01,.01,1.71),.145)
    for k, side in [(1,'l'),(-1,'r')]:
        left = k == 1
        shoulder = (.19,.07,1.45) if left else (-.126,0,1.39)
        elbow = (.37,.126,1.233) if left else (-.30,-.084,1.17)
        wrist = (.49,.02,1.34) if left else (-.30,-.174,1.398)
        tip = (.52,0,1.48) if left else (-.181,-.25,1.548)
        joint('bicep_'+side,'chest',shoulder,elbow,.067)
        joint('forearm_'+side,'bicep_'+side,elbow,wrist,.067)
        joint('palm_'+side,'forearm_'+side,wrist,tip,.075)
        joint('thigh_'+side,None,(k*.118,0,.85),(k*.27,0,.04),.145)
    b.ops.object.mode_set(mode='OBJECT')
    scores = np.stack(list(weights.values()), axis=1)
    x,y,z = p.T
    mic = ((x < -.12) & (y < -.065) & (z > 1.47)) | ((x < -.15) & (y < -.14) & (z > 1.32))
    scores[mic, list(weights).index('bone_palm_r')] = -10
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
    d = base / {'singer':'wse38','rhythm':'claire'}.get(arg,arg)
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
    if arg == 'singer':
        bind_singer(o)
        material(o, next(im for im in d.rglob('texture_pbr_*.png') if im.stem.count('_') == 2))
    if arg == 'rhythm':
        # Rebuild the FBX materials from the accompanying diffuse/opacity maps.
        # Avoid exporting the entire CC facial animation library for a bass part.
        for ob in s.objects:
            ob.animation_data_clear()
        for ob in meshes:
            if ob.name in ('cc_base_eyeocclusion','cc_base_tearline','underwear_bottoms'):
                ob.hide_render=True
                continue
            if ob.data.shape_keys:
                ob.shape_key_clear()
            for mat in ob.data.materials:
                mat.use_nodes=True
                nodes=mat.node_tree.nodes
                nodes.clear()
                bs=nodes.new('ShaderNodeBsdfPrincipled')
                bs.inputs['Roughness'].default_value=.68
                link=mat.node_tree.links.new
                link(bs.outputs[0],nodes.new('ShaderNodeOutputMaterial').inputs[0])
                for suffix,target in [('Diffuse','Base Color'),('Opacity','Alpha')]:
                    path=next(d.rglob(mat.name+'_'+suffix+'.*'),None)
                    if path:
                        tex=nodes.new('ShaderNodeTexImage')
                        tex.image=b.data.images.load(str(path),check_existing=True)
                        link(tex.outputs[0],bs.inputs[target])
                if 'Cornea' in mat.name:
                    bs.inputs['Alpha'].default_value=0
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
    b.ops.export_scene.gltf(filepath=str(out / (arg + '.glb')), export_animations=False, use_renderable=True, export_image_format='AUTO' if arg=='rhythm' else 'JPEG', export_jpeg_quality=90)
credits = Path('ASSETS.md').read_text(encoding='utf-8').split('## The Underground')[1].split('Opcjonalna paczka')[0]
(out / 'credits.md').write_text('# The Underground\n' + credits, encoding='utf-8')
