# SPDX-License-Identifier: GPL-3.0-or-later
"""Things of the club from the author's Meshy models (amplifiers, clock, floor monitor, barrier, wall lamp): smaller textures, feet at zero, front to the
audience.

blender --background --factory-startup --disable-autoexec --python-exit-code 1 --python tools/amp.py \
        -- <model.fbx> <out.glb> [name] [texture size]
Triangles are taken away by gltf-transform, which keeps the seams of the texture: --simplify true --simplify-ratio .35
--simplify-error .002 for the bar, .25 / .002 for the clock and .7 / .002 for the barrier. Wedge and wall lamp keep all of theirs;
texture size 1024 here (512 for the wall lamp), 512 (256) in the finished file.
Then compress it like the band (assets/band/README.md).
"""
import sys

import bpy

source, out, *more = sys.argv[sys.argv.index('--') + 1:]
name, size = more[0] if more else 'Amp', int(more[1]) if len(more) > 1 else 1024
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.fbx(filepath=source)
ob = next(o for o in bpy.data.objects if o.type == 'MESH')
bpy.context.view_layer.objects.active = ob
ob.select_set(True)
bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
low = min(v.co.z for v in ob.data.vertices)
for v in ob.data.vertices:
    v.co.z -= low
ob.name = ob.data.name = ob.data.materials[0].name = name
for image in bpy.data.images:
    if image.size[0] > size:
        image.scale(size, size)
        image.pack()
for other in [o for o in bpy.data.objects if o is not ob]:
    bpy.data.objects.remove(other)
bpy.ops.export_scene.gltf(filepath=out, export_format='GLB', export_yup=True, export_apply=True)
print('triangles', len(ob.data.polygons), 'size', [round(v, 3) for v in ob.dimensions])
