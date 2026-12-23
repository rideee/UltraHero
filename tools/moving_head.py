# SPDX-License-Identifier: GPL-3.0-or-later
"""Moving head lamp of the stage: the author's Meshy model, cut into the three parts that turn against each other.

blender --background --factory-startup --disable-autoexec --python-exit-code 1 --python tools/moving_head.py \
        -- <model.fbx> <out.glb> [texture size]
npx @gltf-transform/cli optimize <out.glb> assets/band/live/movinghead.glb --join false --flatten false --compress meshopt \
        --texture-compress webp --texture-size 512 --simplify true --simplify-ratio .6 --simplify-error .003

Meshes Base (hangs still), Yoke (turns around the vertical axis) and Head (tilts between the arms). All of them have the
pivot of the head at zero, and the head looks straight down, whatever way it looked in the source. The scale is that of
the source; src/scene/movingHeads.ts knows where the clamp and the lens are (printed here).
"""
import sys

import bmesh
import bpy
import numpy as np
from mathutils import Matrix, Vector

source, out, *more = sys.argv[sys.argv.index('--') + 1:]
size = int(more[0]) if more else 1024
# Where the parts meet, in the space of the source: under the base, over the head, inside the arms.
BASE, OVER, ARM = .335, .2, .372
PIVOT = Vector((0, 0, -.33))

bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.fbx(filepath=source)
ob = next(o for o in bpy.data.objects if o.type == 'MESH')
bpy.context.view_layer.objects.active = ob
ob.select_set(True)
bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
mesh = ob.data
C = np.array([f.center for f in mesh.polygons])
N = np.array([f.normal for f in mesh.polygons])
A = np.array([f.area for f in mesh.polygons])

# The arms lean inwards towards the base: their inner side as a function of the height.
inner = np.interp(C[:, 2], [-.33, .05, .3], [ARM, .33, .24])
part = np.where(C[:, 2] > BASE, 0, np.where((C[:, 2] > OVER) | (abs(C[:, 0]) > inner), 1, 2))

# The lens: the flat disc at the bottom. It says which way the head looks.
low = (part == 2) & (N[:, 2] < -.7) & (C[:, 2] < -.65)
way = Vector((N[low] * A[low, None]).sum(0)).normalized()
for _ in range(6):
    low &= N @ np.array(way) > .985
    way = Vector((N[low] * A[low, None]).sum(0)).normalized()
turn = way.rotation_difference(Vector((0, 0, -1))).to_matrix().to_4x4()
print('WAY', [round(v, 3) for v in way], 'faces', int(low.sum()))

for i, m in enumerate(('Base', 'Yoke', 'Head')):
    copy = ob.copy()
    copy.data = mesh.copy()
    copy.name = copy.data.name = m
    bpy.context.collection.objects.link(copy)
    bm = bmesh.new()
    bm.from_mesh(copy.data)
    bm.faces.ensure_lookup_table()
    bmesh.ops.delete(bm, geom=[bm.faces[k] for k in np.where(part != i)[0]], context='FACES')
    bm.to_mesh(copy.data)
    bm.free()
    copy.data.transform(Matrix.Translation(-PIVOT))
    if m == 'Head':
        copy.data.transform(turn)
    P = np.array([v.co for v in copy.data.vertices])
    print(m, len(copy.data.polygons), P.min(0).round(3), P.max(0).round(3))
    if m == 'Head':
        L = P[P[:, 2] < P[:, 2].min() + .045]
        lo, hi = L.min(0), L.max(0)
        print('LENS middle', ((lo + hi) / 2).round(3), 'radius', ((hi - lo)[:2] / 2).round(3))
bpy.data.objects.remove(ob)
for image in bpy.data.images:
    if image.size[0] > size:
        image.scale(size, size)
        image.pack()
bpy.ops.export_scene.gltf(filepath=out, export_format='GLB', export_yup=True)
