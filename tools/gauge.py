# SPDX-License-Identifier: GPL-3.0-or-later
"""Multiplier gauge beside the highway: the author's Meshy model made light.

blender --background --factory-startup --disable-autoexec --python-exit-code 1 --python tools/gauge.py -- <model.fbx> <out.glb>
npx @gltf-transform/cli optimize <out.glb> tools/gems/gauge.glb --compress meshopt --texture-compress webp --texture-size 512

The disc gets radius 1 and looks along +z of the game; its lamps and digits are drawn by src/scene/trackGauge.ts.
"""
import sys

import bpy
import numpy as np
from mathutils import Matrix

MODEL, OUT = sys.argv[sys.argv.index('--') + 1:]
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.fbx(filepath=MODEL)
o = next(x for x in bpy.data.objects if x.type == 'MESH')
bpy.context.view_layer.objects.active = o
o.select_set(True)
bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
P = np.array([v.co for v in o.data.vertices])
lo, hi = P.min(0), P.max(0)
o.data.transform(Matrix.Scale(2 / (hi[0] - lo[0]), 4) @ Matrix.Translation(-(lo + hi) / 2))
d = o.modifiers.new('d', 'DECIMATE')
d.ratio = 4000 / len(o.data.polygons)
bpy.ops.object.modifier_apply(modifier='d')
o.name = 'Gauge'
bpy.ops.export_scene.gltf(filepath=OUT, export_format='GLB', use_selection=True, export_yup=True, export_animations=False)
print('GAUGE', len(o.data.polygons), 'triangles')
