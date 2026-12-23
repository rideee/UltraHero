# SPDX-License-Identifier: GPL-3.0-or-later
"""Vocalist rig, microphone and clips (no Mixamo data).

blender --background --factory-startup --disable-autoexec --python-exit-code 1 \
        --python tools/vocalist.py -- <out.glb> [preview.blend]

Input from assets/band: the static models singer2 and mic, and live/singer2-rig.npz with the joints and skin weights of
the author's own Meshy rig. Skeleton and helpers are in tools/performer.py. Clips are written in beats: waiting (idle*),
singing (sing*), dancing (dance*) and the goodbye (wave). The microphone stays in the right hand all the time.

Directions of the arms are (out, forward, up): out = away from the body on that side.
"""
import sys
import types
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
sys.modules['player'] = types.SimpleNamespace(
    NAME='Vocalist', BODY='singer2', RIG='singer2-rig.npz', EXTRA=(('Mic', 'HandR'),),
    # Middle of the left arm from the shoulder to the elbow, and how far out the notch of the armpit lies.
    ARM_LINE=((.178, .049, .556), (.2006, .0475, .48), (.2125, .0475, .44), (.230, .041, .40), (.250, .040, .37), (.281, .035, .335)),
    NOTCH=.155,
    HIP_UP=.036, GROIN=(.015, .125, .045),     # hip joint higher than in the Meshy rig; the groin in the middle, at the side, softness
    TRUNK=((.190, .340), (.280, .400), (.515, .590)), GIRDLE=.485, BUST=.505,  # heights where hips, ribs and shoulders take over: nothing bends across the bust
    ARMPIT_SKIN=(.415, .54, -.006, .100),  # bottom, top, front and back of the bare skin under the arm
    MOUTH=(0, -.100, .697), MOTION=('singer2-motion.npz',),
    JAW=(-.070, .683, .35, .060),  # chin (y, z), rise of the jaw towards the ears, width of the transition on the neck
    # Back view of the right hand, joints in its pixels.
    VIEW=(-.97716, -.20243, .06475), MID={'R': (-.4672, -.0579, .0047), 'L': (.4665, -.0578, .0041)},
    JOINTS={'Index': ((587, 274), (600, 644)), 'Middle': ((504, 268), (513, 670)), 'Ring': ((427, 274), (421, 650)), 'Pinky': ((364, 300), (344, 587))},
    THUMB=((640, 160), (676, 268), (676, 370), (673, 478)))
from singer import *  # noqa: E402,F403

M_ = lambda *t: [(x, 'mic') for x in t]
finish([
    clip('idle2', 84, 32, 12, idle2_body,
         [(0, 'hip', 'soft'), (8.8, 'hip', 'soft'), (10.3, 'pump', 'soft'), (11.8, 'hair', 'soft'), (13.4, 'hair', 'loose'), (14.7, 'pump', 'soft'), (16.6, 'hang'), (18, 'hang'), (20.5, 'hip', 'soft'), (30, 'hip', 'soft')],
         [(0, 'hang'), (8, 'hang'), (11, 'ease'), (18, 'low'), (27, 'low'), (30, 'hang')],
         {'L': [(0, .155, -.085, .20), (7, .185, -.10, .24), (11, .135, -.03, .34), (18.4, .155, -.085, .20), (25, .175, -.05, .18)], 'R': [(0, -.135, -.055, -.14), (5, -.165, -.03, -.20), (12, -.145, -.10, .02), (19, -.135, -.055, -.14), (27, -.155, -.09, -.12)]}),
    clip('idle3', 84, 32, 12, idle3_body,
         [(0, 'hang'), (1.4, 'hang'), *waving(2.8, 8.4), (10.2, 'ease'), (13, 'ease'), (14.8, 'aim', 'point'), (17, 'aim', 'point'), (18.6, 'offer', 'open'), (21, 'hip', 'soft'), (29, 'hip', 'soft'), (31, 'hang')],
         [(0, 'hang'), (10, 'ease'), (20, 'hang'), (22.5, 'low'), (28, 'low'), (31, 'hang')],
         {'L': [(0, .150, -.080, .16), (1.8, .16, -.14, .08), (11, .150, -.080, .16), (17, .175, -.06, .20), (25, .16, -.10, .14)], 'R': [(0, -.140, -.055, -.14), (7, -.165, -.03, -.18), (13.4, -.15, -.13, -.02), (22, -.140, -.055, -.14), (29, -.155, -.08, -.14)]}),
    clip('sing1', 96, 32, 12, verse_body,
         [(0, 'ease', 'soft'), (3, 'low', 'soft'), (6, 'offer', 'open'), (9, 'offer', 'open'), (11.5, 'heart', 'soft'), (15, 'heart', 'soft'), (18, 'ease', 'soft'), (21, 'side', 'open'), (24, 'side', 'open'), (27, 'hip', 'soft'), (30.5, 'hip', 'soft')],
         M_(0), {'L': [(0, .150, -.080, .16), (16, .165, -.12, .12), (30, .150, -.080, .16)], 'R': [(0, -.140, -.055, -.14), (13, -.155, -.03, -.20), (28, -.140, -.055, -.14)]}),
    clip('sing2', 132, 32, 12, drive_body,
         [(0, 'pump', 'fist'), *pumps(1, 8), (8.6, 'side', 'open'), (11, 'side', 'open'), (12.4, 'aim', 'point'), (15, 'aim', 'point'), *pumps(16, 23), (23.8, 'high', 'horns'), (27.5, 'high', 'horns'), (29.2, 'low', 'fist'), (31, 'low', 'fist')],
         M_(0), {'L': [(0, .235, -.10, .24), (12, .215, -.16, .16), (22, .235, -.10, .24)], 'R': [(0, -.215, -.04, -.22), (9, -.235, .00, -.30), (24, -.215, -.04, -.22)]}),
    clip('sing3', 108, 32, 12, power_body,
         [(0, 'side', 'soft'), (2.6, 'wide', 'open'), (7, 'wide', 'open'), (9.5, 'reach', 'open'), (13, 'reach', 'open'), (15.5, 'chest', 'fist'), (17, 'chest', 'fist'), (19, 'high', 'open'), (23, 'high', 'open'), (25.5, 'offer', 'open'), (29, 'offer', 'open')],
         M_(0), {'L': [(0, .205, -.10, .20), (9.4, .19, -.20, .10), (16.4, .205, -.10, .20), (25.4, .19, -.18, .10), (31.4, .205, -.10, .20)], 'R': [(0, -.185, -.03, -.22)]}),
    clip('sing4', 116, 32, 12, story_body,
         [(0, 'low', 'soft'), (2.6, 'offer', 'open'), (5, 'low', 'soft'), (8.2, 'aim', 'point'), (12.4, 'aim', 'point'), (15, 'heart', 'soft'), (18.5, 'heart', 'soft'), (21, 'hair', 'soft'), (23, 'hair', 'loose'), (25.4, 'wide', 'open'), (28.5, 'wide', 'open')],
         M_(0), {'L': [(0, .165, -.09, .18), (6, .185, -.13, .20), (15, .165, -.09, .18), (22, .195, -.07, .22)], 'R': [(0, -.150, -.05, -.16), (8.6, -.150, -.12, -.06), (17, -.190, -.05, -.20), (30, -.150, -.05, -.16)]}),
    clip('dance1', 120, 16, 14, groove_body,
         [(0, 'tuck', 'fist'), (1, 'loose', 'fist'), (2, 'swing', 'soft'), (3, 'loose', 'fist'), (4, 'tuck', 'fist'), (5, 'loose', 'fist'), (6, 'swing', 'soft'), (7.4, 'pump', 'soft'), (8.6, 'high', 'open'), (11, 'high', 'open'), (12.4, 'hair', 'soft'), (13.6, 'hair', 'loose'), (15, 'loose', 'fist')],
         [(0, 'swing'), (1, 'loose'), (2, 'tuck'), (3, 'loose'), (4, 'swing'), (5, 'loose'), (6, 'tuck'), (7, 'loose'), (8, 'swing'), (10, 'tuck'), (12, 'swing'), (14, 'tuck'), (15, 'loose')], touches(16), .55),
    clip('dance4', 138, 16, 14, jump_body, [(0, 'pump', 'fist'), *pumps(1, 8), (8.6, 'high', 'open'), (15, 'high', 'open')], [(0, 'loose'), (7, 'loose'), (8.6, 'high'), (15, 'high')], stand(.165, -.075, .16, -.160, -.055, -.16)),
    clip('wave', 60, 16, 14, wave_body,
         [(0, 'ease', 'open'), *waving(1.0, 4.9, .55), (6.2, 'kiss', 'open'), (6.9, 'kiss', 'open'), (7.9, 'reach', 'open'), (8.6, 'wide', 'open'), (10, 'heart', 'soft'), (11.6, 'heart', 'soft'), *waving(13, 15.3, .55)],
         [(0, 'hang'), (3, 'hang'), (8.6, 'side'), (10.4, 'hang'), (12, 'hang'), (13.4, 'high'), (15.2, 'high')], stand()),
    # The author's own Meshy animations (danceStage comes from the author's film).
    recorded_clip('danceStage', ['Sensual_Stage_Dance_Motion'], (36, 40, 44, 48), sigma=1.7, least=780, mix=20, apart=.04, tall=.5, reach_x=.15, calm=8),
    recorded_clip('danceNight', ['All_Night_Dance'], (12, 16), reach_x=.40),
    recorded_clip('danceTurn', ['Not_Your_Mom'], (12, 16), reach_x=.24, calm=7),
    recorded_clip('danceArms', ['Pop_Dance_LSA2'], (16, 20, 24)),
    recorded_clip('danceDisco', ['Fast_Lightning'], (16, 20, 24), yaw=75),
    recorded_clip('danceCherish', ['Cherish_Pop_Dance'], (16, 24, 32), reach_x=.40, calm=7),
    recorded_clip('idle4', ['Talk_Passionately'], None),
    recorded_clip('waveBow', ['Gentlemans_Bow', 'Big_Wave_Hello'], None, mix=8),
])
