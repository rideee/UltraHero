# SPDX-License-Identifier: GPL-3.0-or-later
"""Finished clips of the singers as numbers, so that the people in the hall can dance them too (tools/audience.py).

blender --background --factory-startup --disable-autoexec --python-exit-code 1 <preview.blend of a singer> \
        --python tools/clip_motion.py -- <out.npz> <clip names>

Saved for every clip, 30 frames a second: how each joint is turned from the rest pose (world space), where the hips and
the ankles are, in lengths of the leg. The file is added to, so both singers can go into one.
"""
import os
import sys

import bpy
import numpy as np

OUT, *CLIPS = sys.argv[sys.argv.index('--') + 1:]
BONES = ['Hips', 'Spine', 'Spine1', 'Spine2', 'Neck', 'Head'] + [n + s for s in 'LR' for n in ('Clavicle', 'UpperArm', 'Forearm', 'Hand', 'Thigh', 'Shin', 'Foot')]
rig = next(o for o in bpy.data.objects if o.type == 'ARMATURE')
rest = {n: rig.data.bones[n] for n in BONES}
leg = (rest['ThighL'].head_local - rest['ShinL'].head_local).length + (rest['ShinL'].head_local - rest['FootL'].head_local).length
out = dict(np.load(OUT)) if os.path.exists(OUT) else {}
out['names'] = np.array(BONES)
for clip in CLIPS:
    name = f'{rig.name[0].lower()}_{clip}'
    action = bpy.data.actions[clip]
    rig.animation_data.action = action
    if action.slots:
        rig.animation_data.action_slot = action.slots[0]
    count = int(round(action.frame_range[1])) + 1
    turned, place = np.empty((count, len(BONES), 4)), np.empty((count, 3, 3))
    for i in range(count):
        bpy.context.scene.frame_set(i)
        for j, n in enumerate(BONES):
            q = rig.pose.bones[n].matrix.to_quaternion() @ rest[n].matrix_local.to_quaternion().inverted()
            turned[i, j] = q
        for j, n in enumerate(('Hips', 'FootL', 'FootR')):
            place[i, j] = (rig.pose.bones[n].head - rest[n].head_local) / leg
    for i in range(1, count):
        turned[i][(turned[i] * turned[i - 1]).sum(1) < 0] *= -1
    out[name + '.turned'] = np.round(turned * 32767).astype(np.int16)
    out[name + '.place'] = place.astype(np.float32)
    # Directions of the limbs at rest, to find the same pose on another body.
    out[rig.name[0].lower() + '.rest'] = np.array([(rest[n].tail_local - rest[n].head_local).normalized() for n in BONES], np.float32)
    print(name, count)
np.savez_compressed(OUT, **out)
