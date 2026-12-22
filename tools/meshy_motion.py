# SPDX-License-Identifier: GPL-3.0-or-later
"""Movement of the author's own Meshy animations as numbers, for tools/vocalist.py.

blender --background --factory-startup --disable-autoexec --python-exit-code 1 --python tools/meshy_motion.py \
        -- <animations.fbx> <file with the skin.fbx> <out.npz> [clip names]

The file with the skin gives the bind pose. Saved for every clip: how each joint is turned from the bind pose (world
space, 30 frames a second) and where the hips are, in lengths of the leg.
"""
import sys

import bpy
import numpy as np

ANIM, SKIN, OUT, *ONLY = sys.argv[sys.argv.index('--') + 1:]
FPS = 30


def load(path):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.context.scene.render.fps = 60
    bpy.ops.import_scene.fbx(filepath=path)
    return next(o for o in bpy.data.objects if o.type == 'ARMATURE')


def short(name, bones):
    """One set of names: some exports call the spine Spine02, Spine01, Spine and the neck neck."""
    n = name.split(':')[-1]
    if any(b.name.split(':')[-1] == 'Spine02' for b in bones):
        return {'Spine02': 'Spine', 'Spine01': 'Spine1', 'Spine': 'Spine2', 'neck': 'Neck', 'head_end': 'HeadTop_End'}.get(n, n)
    return n


rig = load(SKIN)

bind = {short(b.name, rig.data.bones): (rig.matrix_world @ b.matrix_local).to_quaternion() for b in rig.data.bones}
at = {short(b.name, rig.data.bones): rig.matrix_world @ b.head_local for b in rig.data.bones}
names = [n for n in bind if n not in ('HeadTop_End', 'headfront')]
leg = (at['LeftUpLeg'] - at['LeftLeg']).length + (at['LeftLeg'] - at['LeftFoot']).length
out = {'names': np.array(names), 'joints': np.array([at[n] for n in names], np.float32), 'leg': np.float32(leg)}

rig = load(ANIM)
scene = bpy.context.scene
bone = {short(b.name, rig.data.bones): b for b in rig.pose.bones}
for action in bpy.data.actions:
    clip = action.name.split('|')[-2] if '|' in action.name else action.name
    if ONLY and clip not in ONLY:
        continue
    rig.animation_data.action = action
    if action.slots:
        rig.animation_data.action_slot = action.slots[0]
    a, b = action.frame_range
    count = int((b - a) / 60 * FPS) + 1
    turned, hips = np.empty((count, len(names), 4)), np.empty((count, 3))
    for i in range(count):
        t = a + i * 60 / FPS
        scene.frame_set(int(t), subframe=t % 1)
        for j, n in enumerate(names):
            q = (rig.matrix_world @ bone[n].matrix).to_quaternion() @ bind[n].inverted()
            turned[i, j] = q
        hips[i] = (rig.matrix_world @ bone['Hips'].head) / leg
    out[clip + '.turned'] = np.round(turned * 32767).astype(np.int16)
    out[clip + '.hips'] = hips.astype(np.float32)
    print('CLIP', clip, count, 'hips', hips.min(0).round(2), hips.max(0).round(2))
np.savez_compressed(OUT, **out)
