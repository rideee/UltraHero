# Blender --background --factory-startup --disable-autoexec --python tools/meshy_drums.py -- <folder>
from pathlib import Path
from tempfile import TemporaryDirectory
from zipfile import ZipFile
import sys
import bpy as b

src = Path(sys.argv[sys.argv.index('--') + 1])
out = Path('local/meshy').resolve()
out.mkdir(exist_ok=True, parents=True)
takes = sorted(src.glob('Playing Drums*.fbx'))
if not takes:
    raise ValueError('Missing Playing Drums FBX files')


def export(name):
    for material in b.data.materials:
        if not material.node_tree:
            continue
        for node in material.node_tree.nodes:
            if node.type != 'BSDF_PRINCIPLED':
                continue
            for key, value in [('Metallic', .25 if name == 'kit' else .02), ('Roughness', .48), ('Alpha', 1)]:
                for link in list(node.inputs[key].links):
                    material.node_tree.links.remove(link)
                node.inputs[key].default_value = value
    limit = 512 if name == 'stick' else 2048
    for image in b.data.images:
        if image.size[0] > limit:
            image.scale(limit, limit)
    b.ops.export_scene.gltf(filepath=str(out / (name + '.glb')), export_image_format='JPEG',
                            export_jpeg_quality=90, export_animations=name == 'drummer',
                            export_animation_mode='NLA_TRACKS')


for pattern, name in [('Rock_Drum_Kit', 'kit'), ('Wooden_Drumstick', 'stick')]:
    b.ops.wm.read_factory_settings(use_empty=True)
    with TemporaryDirectory() as tmp, ZipFile(next(src.glob('*' + pattern + '*.zip'))) as archive:
        for path in archive.namelist():
            if path.endswith(('tri.fbx', 'tri.png')):
                archive.extract(path, tmp)
        b.ops.import_scene.fbx(filepath=str(next(Path(tmp).rglob('*.fbx'))), use_image_search=False)
        export(name)

# Use one skinned mesh and one named NLA track per take.
b.ops.wm.read_factory_settings(use_empty=True)
b.context.scene.render.fps = 30
for index, path in enumerate(takes):
    b.ops.import_scene.fbx(filepath=str(path), use_image_search=False)
    objects = list(b.context.selected_objects)
    rig = next(obj for obj in objects if obj.type == 'ARMATURE')
    if not index:
        main = rig
    action = rig.animation_data.action
    rig.animation_data.action = None
    track = main.animation_data.nla_tracks.new()
    track.name = action.name = 'drum' + str(index)
    track.strips.new(action.name, 0, action)
    if index:
        for obj in objects:
            b.data.objects.remove(obj, do_unlink=True)
export('drummer')
