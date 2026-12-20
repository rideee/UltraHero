"""Blender --background --factory-startup --python tools/venue.py -- <Standard glTF directory>.
Bake the CC0 Quaternius Superhero pair to two dressed, vertex-coloured rigs.
"""
import bpy
import sys
from pathlib import Path

source = Path(sys.argv[-1]).resolve()
dest = Path(__file__).resolve().parents[1] / "assets" / "stage"
for gender in ("Female", "Male"):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=str(source / f"Superhero_{gender}_FullBody.gltf"))
    rig = next(o for o in bpy.context.scene.objects if o.type == "ARMATURE")
    female = gender == "Female"
    meshes = [o for o in bpy.context.scene.objects if o.type == "MESH" and o.parent == rig]
    body = max(meshes, key=lambda o: len(o.data.vertices))
    for obj in meshes:
        mesh = obj.data
        mesh.materials.clear()
        while mesh.color_attributes:
            mesh.color_attributes.remove(mesh.color_attributes[0])
        attr = mesh.color_attributes.new(name="Color", type="BYTE_COLOR", domain="CORNER")
        for face in mesh.polygons:
            x, y, z = obj.matrix_world @ face.center
            a = abs(x)
            color = 0xc48163 if female else 0x96543a
            if obj != body:
                color = 0x1b1119 if "brow" in obj.name or a < .039 else 0xeee1d4
            elif z < .17:
                color = 0x151219
            elif z < 1.005:
                color = 0x242944 if female else 0x10121f
            elif z < 1.059:
                color = 0xababaf if a < .047 and y < 0 else 0x141019
            elif a < (.286 if female else .343) and z < (1.51 if female else 1.555):
                # Continuous crew neck, short sleeve cuffs and a dark fitted tee.
                # A single fabric across the chest avoids triangle-shaped stripes.
                collar = 1.455 if female else 1.505
                if a > .082 or z < collar:
                    color = 0x29233f if female else 0x871c37
                    if a > (.258 if female else .308) or (a < .09 and z > collar - .018):
                        color = 0x161122
            elif (.53 if female else .59) < a < (.622 if female else .681):
                color = 0x15131f
            elif z > (1.7 if female else 1.742) or (y > .037 and z > (1.61 if female else 1.65)):
                color = 0x531b14 if female else 0x180f1d
            for i in face.loop_indices:
                attr.data[i].color_srgb = (*[(color >> shift & 255) / 255 for shift in (16, 8, 0)], 1)
        # Thicken denim and sleeves without changing the bind pose.
        if obj == body:
            for v in mesh.vertices:
                x, y, z = obj.matrix_world @ v.co
                if z < 1.05 or (abs(x) < .24 and z < 1.415):
                    v.co += v.normal * (.013 if z < 1.05 else .008)
    bpy.ops.object.select_all(action="DESELECT")
    for obj in meshes:
        obj.select_set(True)
    bpy.context.view_layer.objects.active = body
    bpy.ops.object.join()
    rig.select_set(True)
    bpy.ops.export_scene.gltf(filepath=str(dest / f"{gender.lower()}.glb"), use_selection=True,
                              export_format="GLB", export_animations=False, export_texcoords=False,
                              export_materials="NONE", export_vertex_color="ACTIVE",
                              export_active_vertex_color_when_no_material=True)
