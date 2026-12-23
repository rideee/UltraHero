# SPDX-License-Identifier: GPL-3.0-or-later
"""Amplifier stack from the author's Meshy model: smaller textures, feet at zero, front to the audience.

blender --background --factory-startup --disable-autoexec --python-exit-code 1 --python tools/amp.py -- <model.fbx> <out.glb>
Then compress it like the band (assets/band/README.md).
"""
import sys

import bpy

source, out = sys.argv[sys.argv.index('--') + 1:]
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.fbx(filepath=source)
ob = next(o for o in bpy.data.objects if o.type == 'MESH')
bpy.context.view_layer.objects.active = ob
ob.select_set(True)
bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
low = min(v.co.z for v in ob.data.vertices)
for v in ob.data.vertices:
    v.co.z -= low
ob.name = ob.data.name = ob.data.materials[0].name = 'Amp'
for image in bpy.data.images:
    if image.size[0] > 1024:
        image.scale(1024, 1024)
        image.pack()
for other in [o for o in bpy.data.objects if o is not ob]:
    bpy.data.objects.remove(other)
bpy.ops.export_scene.gltf(filepath=out, export_format='GLB', export_yup=True, export_apply=True)
