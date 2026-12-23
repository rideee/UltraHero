# SPDX-License-Identifier: GPL-3.0-or-later
"""Male vocalist: rig, microphone and clips (no Mixamo data).

blender --background --factory-startup --disable-autoexec --python-exit-code 1 \
        --python tools/frontman.py -- <out.glb> [preview.blend]

Input from assets/band: the static models singer and mic, live/singer-rig.npz with the joints and skin weights of the
author's own Meshy rig, live/singer-motion.npz with the author's Meshy animations (the bow is in singer2-motion.npz).
Everything both singers share is in tools/singer.py, skeleton and helpers in tools/performer.py.
"""
import sys
import types
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
sys.modules['player'] = types.SimpleNamespace(
    NAME='Frontman', BODY='singer', RIG='singer-rig.npz', EXTRA=(('Mic', 'HandR'),),
    ARM_LINE=((.205, .051, .535), (.225, .054, .490), (.246, .056, .440), (.268, .058, .385), (.283, .060, .345), (.300, .061, .310)),
    NOTCH=.205, ARM_WIDE=.080, ARM_LOW=-.20,
    ARMPIT_CUT=(.2060, .456, .36),   # crease between the arm and the chest: x, up to z, from z
    HIP_UP=.050, GROIN=(-.085, .030, .050),
    TRUNK=((.140, .320), (.300, .450), (.480, .570)),
    MOUTH=(.003, -.107, .722), MOTION=('singer-motion.npz', 'singer2-motion.npz'), MIC=.135,
    JAW=(-.080, .668, .30, .050),
    # Back view of the right hand, joints in its pixels.
    VIEW=(-.93996, -.19223, .28198), MID={'R': (-.5001, -.0553, -.0492), 'L': (.4986, -.0555, -.0473)},
    JOINTS={'Index': ((600, 405), (690, 768)), 'Middle': ((497, 415), (541, 818)), 'Ring': ((396, 425), (420, 768)), 'Pinky': ((288, 440), (322, 655))},
    THUMB=((590, 165), (676, 270), (718, 380), (745, 495)))
from singer import *  # noqa: E402,F403

# A man on stage: the shoulders lead, the hips follow less. Hands lower and heavier.
ARMS.update({
    'belt': ((.085, .075, -.385), (1, -.55, .15), (-.40, .42, -.35), (-1, -.25, -.05)),
    'neck': ((.040, .060, .160), (1, .35, -.2), (-.45, -.25, .30), (-.6, -1, .1)),
})
RESTS['belt'] = 1.


def manly(body, hips=.55, side=.75):
    """The same movement with quieter hips."""
    def at(b):
        st = dict(body(b))
        for k, f in (('hip_y', hips), ('side', side), ('tilt', .7)):
            st[k] = st.get(k, 0) * f
        return st
    return at


def rest_body(b):
    """Thumb at the belt: weight from leg to leg, a look at the band, a roll of the shoulders and the neck."""
    band, hall, neck = during(b, 3, 10), during(b, 12, 19), during(b, 22, 29)
    return added(manly(idle_sway)(b), hip_z=-.24 * band, twist=-.24 * band, look=-.50 * band + .42 * hall * sin(w * (b - 12) / 7), nod=.05 * hall + .16 * neck * cos(w * (b - 22) / 4),
                 tilt=.20 * neck * sin(w * (b - 22) / 4), lean=.05 * neck * sin(w * (b - 22) / 4))


def crowd_body(b):
    """Points at someone, asks for noise with the arm, nods along."""
    aim, noise = during(b, 2, 8), during(b, 12, 21)
    return added(manly(idle_sway)(b), y=-.05 * aim - .03 * noise, z=-.02 * noise, hip_z=.16 * aim - .12 * noise, twist=.16 * aim - .16 * noise, lean=.10 * aim + .10 * noise, nod=.09 * noise * cos(w * b),
                 look=.18 * aim + .30 * sin(w * b / 8) * during(b, 21, 31) - .10 * noise, heelL=.2 * noise * bump(b + .5, .18))


def stomp_body(b):
    """Wide stance, half-time drop of the whole body and the head."""
    drop, side = bump(b / 2, .16), shift(b - .4, 8, .35)
    return dict(x=.055 * side, y=.02 * sin(w * b / 8), z=-.060 - .050 * drop, hip_z=.14 * side, hip_x=.05 * drop, side=.07 * side, twist=-.12 * sin(w * (b - .3) / 8), lean=.10 + .13 * drop, nod=-.02 + .15 * bump(b / 2 - .06, .16),
                look=.16 * sin(w * b / 16), tilt=.05 * side, heelL=.25 * bump(b + .5, .16) * smooth(-side), heelR=.25 * bump(b + .5, .16) * smooth(side))


M_ = lambda *t: [(x, 'mic') for x in t]
WIDE = {'L': [(0, .255, -.10, .24), (12, .235, -.16, .16), (22, .255, -.10, .24)], 'R': [(0, -.235, -.05, -.22), (9, -.255, -.01, -.30), (24, -.235, -.05, -.22)]}
finish([
    clip('idle1', 84, 32, 12, rest_body,
         [(0, 'belt', 'soft'), (9.5, 'belt', 'soft'), (12, 'low', 'soft'), (15, 'offer', 'open'), (17.5, 'offer', 'open'), (20, 'ease'), (22.5, 'neck', 'soft'), (26.5, 'neck', 'soft'), (29.5, 'belt', 'soft')],
         [(0, 'hang'), (9, 'ease'), (14, 'low'), (19, 'low'), (23, 'hang')],
         {'L': [(0, .180, -.085, .20), (4, .200, -.03, .06), (11, .180, -.085, .20), (20, .200, -.11, .22)], 'R': [(0, -.170, -.060, -.16), (3.4, -.180, -.11, -.30), (11.6, -.170, -.060, -.16), (21, -.190, -.03, -.20)]}),
    clip('idle2', 84, 32, 12, crowd_body,
         [(0, 'ease'), (2.6, 'aim', 'point'), (6.6, 'aim', 'point'), (9.6, 'ease'), *[(12 + i, 'high' if i % 2 else 'pump', 'open') for i in range(9)], (22.5, 'belt', 'soft'), (30, 'belt', 'soft')],
         [(0, 'hang'), (10, 'ease'), (21, 'low'), (28, 'hang')],
         {'L': [(0, .180, -.085, .18), (2.4, .190, -.16, .10), (10, .180, -.085, .18), (23, .205, -.06, .22)], 'R': [(0, -.170, -.060, -.16), (11.4, -.190, -.12, -.10), (22, -.170, -.060, -.16)]}),
    clip('sing1', 96, 32, 12, manly(verse_body),
         [(0, 'belt', 'soft'), (4, 'belt', 'soft'), (6.5, 'offer', 'open'), (9.5, 'offer', 'open'), (12, 'low', 'soft'), (15, 'heart', 'soft'), (19, 'heart', 'soft'), (22, 'side', 'open'), (25, 'side', 'open'), (28, 'ease', 'soft')],
         M_(0), {'L': [(0, .180, -.080, .18), (16, .195, -.13, .14), (30, .180, -.080, .18)], 'R': [(0, -.170, -.055, -.16), (13, -.185, -.03, -.20), (28, -.170, -.055, -.16)]}),
    clip('sing2', 132, 32, 12, manly(drive_body),
         [(0, 'pump', 'fist'), *pumps(1, 8), (8.6, 'low', 'fist'), (11, 'low', 'fist'), (12.4, 'aim', 'point'), (15, 'aim', 'point'), (16.6, 'high', 'horns'), (21, 'high', 'horns'), *pumps(23, 30)], M_(0), WIDE),
    clip('sing3', 108, 32, 12, power_body,
         [(0, 'side', 'fist'), (2.6, 'wide', 'open'), (7, 'wide', 'open'), (9.5, 'chest', 'fist'), (13, 'chest', 'fist'), (15.5, 'reach', 'open'), (17, 'side', 'open'), (19, 'high', 'fist'), (23, 'high', 'fist'), (25.5, 'reach', 'open'), (29, 'reach', 'open')],
         M_(0), {'L': [(0, .235, -.10, .20), (9.4, .22, -.20, .10), (16.4, .235, -.10, .20), (25.4, .22, -.18, .10), (31.4, .235, -.10, .20)], 'R': [(0, -.215, -.03, -.22)]}),
    clip('sing4', 116, 32, 12, manly(story_body),
         [(0, 'low', 'soft'), (2.6, 'offer', 'open'), (5, 'low', 'soft'), (8.2, 'aim', 'point'), (12.4, 'aim', 'point'), (15, 'heart', 'fist'), (18.5, 'heart', 'fist'), (21.5, 'belt', 'soft'), (24, 'belt', 'soft'), (26, 'wide', 'open'), (29, 'wide', 'open')],
         M_(0), {'L': [(0, .195, -.09, .18), (6, .215, -.13, .20), (15, .195, -.09, .18), (22, .225, -.07, .22)], 'R': [(0, -.180, -.05, -.16), (8.6, -.180, -.12, -.06), (17, -.220, -.05, -.20), (30, -.180, -.05, -.16)]}),
    clip('dance1', 120, 16, 14, stomp_body,
         [(0, 'pump', 'fist'), (1, 'loose', 'fist'), (2, 'pump', 'fist'), (3, 'loose', 'fist'), (4, 'pump', 'fist'), (5, 'loose', 'fist'), (6.6, 'high', 'horns'), (11, 'high', 'horns'), (12.4, 'loose', 'fist'), (14, 'pump', 'fist'), (15, 'loose', 'fist')],
         [(0, 'loose'), (2, 'tuck'), (4, 'loose'), (6, 'tuck'), (8, 'loose'), (10, 'tuck'), (12, 'loose'), (14, 'tuck')], stand(.250, -.10, .24, -.235, -.05, -.24)),
    clip('dance4', 138, 16, 14, jump_body, [(0, 'pump', 'fist'), *pumps(1, 8), (8.6, 'high', 'open'), (15, 'high', 'open')], [(0, 'loose'), (7, 'loose'), (8.6, 'high'), (15, 'high')], stand(.195, -.075, .18, -.185, -.055, -.18)),
    clip('wave', 60, 16, 14, manly(wave_body),
         [(0, 'ease', 'open'), *waving(1.0, 4.9, .55), (6.2, 'heart', 'fist'), (7.4, 'heart', 'fist'), (8.6, 'wide', 'open'), (10, 'heart', 'soft'), (11.6, 'heart', 'soft'), *waving(13, 15.3, .55)],
         [(0, 'hang'), (3, 'hang'), (8.6, 'side'), (10.4, 'hang'), (12, 'hang'), (13.4, 'high'), (15.2, 'high')], stand(.185, -.075, .18, -.175, -.060, -.18)),
    # The author's own Meshy animations.
    recorded_clip('danceNight', ['All_Night_Dance'], (16,), reach_x=.40),
    recorded_clip('danceShuffle', ['Arm_Circle_Shuffle'], (12, 16, 20, 24), reach_x=.40, calm=7),
    recorded_clip('danceDisco', ['Fast_Lightning'], (16, 20, 24), yaw=75),
    recorded_clip('danceHip', ['Hip_Hop_Dance_2'], (8,), mix=26, reach_x=.40, calm=7),
    recorded_clip('idle4', ['Talk_Passionately'], None),
    recorded_clip('waveBow', ['Gentlemans_Bow', 'Big_Wave_Hello'], None, mix=8),
])
