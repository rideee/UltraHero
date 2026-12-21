# Blender --background --factory-startup --disable-autoexec --python tools/meshy_vocals.py -- <folder>
from pathlib import Path
from tempfile import TemporaryDirectory
from zipfile import ZipFile
import sys
import bpy as b
from mathutils import Quaternion


def match_rest_pose(action, source, target):
    # Mixamo may export T-pose channels for an A-pose skin. Preserve the
    # animated parent-relative rotations, keeping the target bone lengths.
    curves = action.layers[0].strips[0].channelbags[0].fcurves
    channels = {(c.data_path, c.array_index): c for c in curves}
    for bone in source.pose.bones:
        dst = target.pose.bones.get(bone.name)
        if not dst:
            continue
        path = bone.path_from_id('rotation_quaternion')
        if (path, 0) not in channels:
            continue
        correction = dst.bone.matrix.to_quaternion().inverted() @ bone.bone.matrix.to_quaternion()
        tracks = [channels[path, i] for i in range(4)]
        for keys in zip(*(c.keyframe_points for c in tracks), strict=True):
            q = correction @ Quaternion(tuple(k.co.y for k in keys))
            for key, value in zip(keys, q):
                key.co.y = value
                key.interpolation = 'LINEAR'


src = Path(sys.argv[sys.argv.index('--') + 1])
out = Path('local/meshy').resolve()
out.mkdir(exist_ok=True, parents=True)


def soften_shoulders(mesh, rig):
    # Work in armature space on the Meshy singer. Blend the arm/torso
    # boundary along the surface so a raised arm cannot pull the ribs up.
    import numpy as np
    mat = rig.matrix_world.inverted() @ mesh.matrix_world
    xyz = np.array([mat @ v.co for v in mesh.data.vertices])
    x, y, z = xyz.T
    weights = np.zeros((len(x), len(mesh.vertex_groups)))
    for v in mesh.data.vertices:
        for g in v.groups:
            weights[v.index, g.group] = g.weight
    chest = mesh.vertex_groups['mixamorig:Spine2'].index
    for side, sign in [('Left', 1), ('Right', -1)]:
        u = sign*x
        mask = (u > .045) & (u < .245) & (y > .34) & (y < .665)
        # Keep the underside of the arm mobile but taper its influence
        # towards the armpit and the torso.
        arm = mesh.vertex_groups['mixamorig:'+side+'Arm'].index
        keep = np.clip((u - .126 + (y-.48)*.29)/.052, 0, 1)
        keep = np.where(mask, keep*keep*(3-2*keep), 1)
        weights[:, chest] += weights[:, arm]*(1-keep)
        weights[:, arm] *= keep
    edges = np.array([tuple(e.vertices) for e in mesh.data.edges])
    a, b = np.concatenate((edges, edges[:, ::-1])).T
    region = (abs(x) > .05) & (abs(x) < .24) & (y > .35) & (y < .63)
    a, b = a[region[a]], b[region[a]]
    ids, inv, degree = np.unique(a, return_inverse=True, return_counts=True)
    for _ in range(10):
        avg = np.zeros_like(weights[ids])
        np.add.at(avg, inv, weights[b])
        weights[ids] = .45*weights[ids]+.55*avg/degree[:, None]
    for i in np.flatnonzero((abs(x) > .045) & (abs(x) < .245) & (y > .34) & (y < .665)):
        groups = mesh.vertex_groups
        for j in [g.group for g in mesh.data.vertices[i].groups]:
            groups[j].remove([int(i)])
        for j in np.flatnonzero(weights[i] > .0001):
            groups[int(j)].add([int(i)], float(weights[i,j]), 'REPLACE')


def export(name):
    for image in b.data.images:
        if image.size[0] > 2048:
            image.scale(2048, 2048)
    b.ops.export_scene.gltf(filepath=str(out / (name + '.glb')), export_image_format='JPEG',
                            export_jpeg_quality=88, export_animations=name != 'mic',
                            export_animation_mode='NLA_TRACKS')


b.ops.wm.read_factory_settings(use_empty=True)
with TemporaryDirectory() as tmp, ZipFile(next(src.glob('Wokalista/*Wireless_Mic*.zip'))) as archive:
    for path in archive.namelist():
        if path.endswith(('tri.fbx', 'tri.png')):
            archive.extract(path, tmp)
    b.ops.import_scene.fbx(filepath=str(next(Path(tmp).rglob('*.fbx'))), use_image_search=False)
    export('mic')

for folder, role, dances in [
    ('Wokalista', 'singer', ['Dancing', 'Hip Hop Dancing', 'Jazz Dancing', 'Swing Dancing']),
    ('Wokalistka', 'singer2', ['Dancing', 'House Dancing', 'Rumba Dancing', 'Hip Hop Dancing']),
]:
    b.ops.wm.read_factory_settings(use_empty=True)
    b.context.scene.render.fps = 30
    directory = src / folder
    takes = sorted(directory.glob('Singing*.fbx')) + [directory / (d + '.fbx') for d in dances]
    # Keep the original indices for the resting poses. Intro-only clips are
    # transitions into a specific dance, not standalone loops.
    extras = sorted(path for path in directory.glob('*.fbx') if path not in takes
                    and 'Start' not in path.stem
                    and any(word in path.stem for word in ('Danc', 'Uprock')))
    signatures = set()
    greeting = src / 'Perkusita' / 'Standing Greeting.fbx'
    takes += extras + sorted(directory.glob('*Idle*.fbx'))
    if greeting.exists():
        takes.append(greeting)
    for index, path in enumerate(takes):
        b.ops.import_scene.fbx(filepath=str(path), use_image_search=False)
        objects = list(b.context.selected_objects)
        rig = next(obj for obj in objects if obj.type == 'ARMATURE')
        if not index:
            main = rig
        action = rig.animation_data.action
        rig.animation_data.action = None
        if path in extras or path.stem in dances:
            # Numbered downloads may contain exactly the same motion.
            curves = action.layers[0].strips[0].channelbags[0].fcurves
            signature = tuple((c.data_path, c.array_index, len(c.keyframe_points),
                               tuple(round(c.evaluate(t), 5) for t in (1, 8, 17, 26, 35))) for c in curves)
            if signature in signatures:
                print('Duplicate dance:', path.name, flush=True)
                for obj in objects:
                    b.data.objects.remove(obj, do_unlink=True)
                continue
            signatures.add(signature)
            print('Dance:', path.name, action.frame_range, flush=True)
        if 'Idle' in path.stem or path == greeting:
            match_rest_pose(action, rig, main)
        track = main.animation_data.nla_tracks.new()
        track.name = action.name = ('sing' if path.stem.startswith('Singing') else 'idle' if 'Idle' in path.stem else 'dance') + str(index)
        if path == greeting:
            track.name = action.name = 'wave'
        track.strips.new(action.name, 0, action)
        if index:
            for obj in objects:
                b.data.objects.remove(obj, do_unlink=True)
    # Mixamo drops the surface maps and exports a metallic material.
    if role == 'singer2':
        soften_shoulders(next(o for o in b.context.scene.objects if o.type == 'MESH'), main)
        original = next(directory.glob('*Vocalist*fbx.zip'), None)
        if original:
            mesh = next(obj for obj in b.context.scene.objects if obj.type == 'MESH')
            mat = b.data.materials.new('Vocalist')
            mat.use_nodes = True
            nodes, links = mat.node_tree.nodes, mat.node_tree.links
            shader = nodes.get('Principled BSDF')
            with TemporaryDirectory() as tmp, ZipFile(original) as archive:
                for suffix, socket in [('tri.png', 'Base Color'), ('_metallic.png', 'Metallic'),
                                       ('_roughness.png', 'Roughness'), ('_normal.png', 'Normal')]:
                    path = archive.extract(next(n for n in archive.namelist() if n.endswith(suffix)), tmp)
                    tex = nodes.new('ShaderNodeTexImage')
                    tex.image = b.data.images.load(path)
                    if socket != 'Base Color':
                        tex.image.colorspace_settings.name = 'Non-Color'
                        tex.image.scale(1024, 1024)
                    tex.image.pack()
                    output = tex.outputs['Color']
                    if socket == 'Normal':
                        normal = nodes.new('ShaderNodeNormalMap')
                        normal.inputs['Strength'].default_value = .55
                        links.new(output, normal.inputs['Color'])
                        output = normal.outputs['Normal']
                    links.new(output, shader.inputs[socket])
            mesh.data.materials.clear()
            mesh.data.materials.append(mat)
    export(role)
