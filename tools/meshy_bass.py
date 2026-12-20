# Blender --background --factory-startup --python tools/meshy_bass.py -- <folder> [--lead]
from pathlib import Path
import sys
import bpy as b

src = Path(sys.argv[sys.argv.index('--')+1])
lead = '--lead' in sys.argv
out = Path('local/meshy').resolve()
out.mkdir(exist_ok=True, parents=True)

def export(name, objects, animated):
    b.ops.object.select_all(action='DESELECT')
    for obj in objects:
        obj.select_set(True)
    for img in b.data.images:
        if img.size[0] > 2048:
            img.scale(2048,2048)
    b.ops.export_scene.gltf(filepath=str(out/(name+'.glb')), use_selection=True,
        export_animations=animated, export_animation_mode='ACTIONS',
        export_frame_range=False, export_image_format='JPEG', export_jpeg_quality=90)

b.ops.wm.read_factory_settings(use_empty=True)
from zipfile import ZipFile
from tempfile import TemporaryDirectory
with TemporaryDirectory() as tmp:
    with ZipFile(next(src.glob('*Red_Explorer*.zip' if lead else '*Bass*.zip'))) as archive:
        archive.extractall(tmp)
    if lead:
        b.ops.wm.obj_import(filepath=str(next(Path(tmp).rglob('*.obj'))))
        # The Explorer's neck is offset from the bounding box centre.
        for obj in b.context.selected_objects:
            obj.location.x -= .045
    else:
        b.ops.import_scene.fbx(filepath=str(next(Path(tmp).rglob('*.fbx'))))
    for image in b.data.images:
        if image.source=='FILE' and image.size[0]:
            image.pack()
export('explorer' if lead else 'instrument',list(b.context.scene.objects),False)
b.ops.wm.read_factory_settings(use_empty=True)
for i,f in enumerate(sorted(src.glob('Guitar Playing*.fbx' if lead else '*.fbx'))):
    b.ops.import_scene.fbx(filepath=str(f))
    objects=list(b.context.selected_objects)
    rig=next(o for o in objects if o.type=='ARMATURE')
    action=rig.animation_data.action
    action.name='play%02d'%i
    action.use_fake_user=True
    if not i:
        band=objects
        base=rig
        mesh=next(o for o in objects if o.type=='MESH')
        mat=b.data.materials.new('Rocker' if lead else 'Gothic')
        mat.use_nodes=True
        nodes=mat.node_tree.nodes
        tex=nodes.new('ShaderNodeTexImage')
        with TemporaryDirectory() as tmp:
            path=Path(tmp)/'skin.png'
            with ZipFile(next(src.glob('*Male_Rocker*.zip' if lead else '*Rockstar*fbx.zip'))) as archive:
                path.write_bytes(archive.read(next(n for n in archive.namelist() if n.endswith('tri.png'))))
            tex.image=b.data.images.load(str(path))
            tex.image.pack()
        mat.node_tree.links.new(tex.outputs[0],nodes.get('Principled BSDF').inputs['Base Color'])
        mesh.data.materials.clear()
        mesh.data.materials.append(mat)
    else:
        for obj in objects:
            b.data.objects.remove(obj,do_unlink=True)
b.context.view_layer.objects.active=base
export('guitarist' if lead else 'rockstar',band,True)
