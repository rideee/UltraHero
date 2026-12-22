# SPDX-License-Identifier: GPL-3.0-or-later
"""Frames of the bassist, the guitarist or a vocalist: blender --background preview.blend --python tools/bassist_preview.py -- <folder> <name:clip:beat:x,y,z:x,y,z:lens> ...

Camera and target are in the model's space (Blender axes, feet at zero).
"""
import sys
from pathlib import Path

import bpy
from mathutils import Vector as V

folder, *shots = sys.argv[sys.argv.index('--') + 1:]
scene = bpy.context.scene
rig = next(o for o in bpy.data.objects if o.type == 'ARMATURE')
scene.render.engine = 'BLENDER_WORKBENCH'
scene.display.shading.color_type = 'TEXTURE'
scene.display.shading.light = 'STUDIO'
scene.view_settings.view_transform = 'Standard'
scene.world = scene.world or bpy.data.worlds.new('w')
scene.display.shading.background_type = 'VIEWPORT'
scene.display.shading.background_color = (.3, .3, .34)
scene.render.resolution_x = scene.render.resolution_y = 480
cam = bpy.data.objects.new('cam', bpy.data.cameras.new('cam'))
scene.collection.objects.link(cam)
scene.camera = cam
cam.data.clip_start = .01
for shot in shots:
    name, clip, beat, at, to, lens = shot.split(':')
    action = bpy.data.actions[clip]
    rig.animation_data.action = action
    beats = 32 if clip.startswith(('idle', 'slow', 'fast', 'solo', 'sing')) else 16
    frame = float(beat) / beats * action.frame_range[1]
    scene.frame_set(int(frame), subframe=frame % 1)
    at, to = V(map(float, at.split(','))), V(map(float, to.split(',')))
    if name.startswith('h'):  # relative to a hand: hR..., hL...
        bpy.context.view_layer.update()
        to = rig.matrix_world @ rig.pose.bones['Middle1' + name[1]].head
        at = to + at
    cam.location, cam.data.lens = at, float(lens)
    cam.rotation_euler = (to - at).to_track_quat('-Z', 'Y').to_euler()
    scene.render.filepath = str(Path(folder) / (name + '.png'))
    bpy.ops.render.render(write_still=True)
