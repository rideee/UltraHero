# Ultra Hero · The Underground

The ten static glTF models, binary geometry and texture files in this directory are licensed under [Creative Commons Attribution 4.0 International](https://creativecommons.org/licenses/by/4.0/). [Legal code](https://creativecommons.org/licenses/by/4.0/legalcode).

Please use the following attribution when sharing these models or adaptations and indicate any changes you make.

> Ultra Hero — Michał Kątnik (rideee), created with Meshy. [Source](https://github.com/rideee/UltraHero/tree/master/assets/band) · [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)

Keep each .gltf file beside its matching .bin and numbered images. Open the .gltf in a viewer or import it into Blender.

| Performer | Equipment |
| --- | --- |
| rockstar (bassist) | instrument (bass) |
| guitarist | explorer (electric guitar) |
| drummer | kit, stick |
| singer, singer2 (Bustier) | mic |

`live/drummer.glb` is the drummer with a rig, animation clips and sticks, all made by [tools/drummer.py](../../tools/drummer.py) without any Mixamo data. It has the same licence and attribution.

`live/rockstar.glb` is the bassist with her bass, strap and clips, made by [tools/bassist.py](../../tools/bassist.py). `live/bassist-rig.npz` holds the joints and skin weights of the author's Meshy rig. No Mixamo data, same licence and attribution.

`live/guitarist.glb` and `live/guitarist-rig.npz` are the same for the guitarist with his Explorer, strap and pick, made by [tools/guitarist.py](../../tools/guitarist.py).

`live/singer2.glb` (female) and `live/singer.glb` (male) are the vocalists with their microphones, made by [tools/vocalist.py](../../tools/vocalist.py) and [tools/frontman.py](../../tools/frontman.py) on top of [tools/singer.py](../../tools/singer.py). The `-rig.npz` files hold the joints and skin weights of the author's Meshy rigs. The `-motion.npz` files hold the movement of the author's own Meshy animations (one of them made from the author's film), taken out by [tools/meshy_motion.py](../../tools/meshy_motion.py).

`live/kit.glb` is the compressed drum kit. `live/amp.glb` is the author's Meshy amplifier stack, reduced by [tools/amp.py](../../tools/amp.py). `live/clock.glb` (clock), `live/monitor.glb` (floor monitor), `live/barrier.glb` (crowd barrier) and `live/sconce.glb` (wall lamp) are the author's Meshy models, made the same way. `live/movinghead.glb` is the author's Meshy stage lamp, cut into its three moving parts by [tools/moving_head.py](../../tools/moving_head.py).

`live/crowd-*.glb` are the audience and the two dancers: the author's Meshy figures, put together and lightened by [tools/people.py](../../tools/people.py), with a skeleton and movements from [tools/audience.py](../../tools/audience.py). Four of them also use parts of two characters made with MakeHuman, under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/): [Human Model](https://sketchfab.com/3d-models/human-model-0ed1e0e984af44deb198033db1a2afbd) by jdvallejo (clothes and hands in `shirt` and `plaid`) and [walking and dancing woman](https://sketchfab.com/3d-models/walking-and-dancing-woman-87fcc917c1c049acac1e449fcad4dc9e) by Jamesaalam (body and clothes in `tank` and `wavy`, none of its animations). Changes: only parts of it are used, scaled, simplified, with new textures, skeleton and movements. `live/hall-motion.npz` holds dances taken from the finished clips of the two vocalists by [tools/clip_motion.py](../../tools/clip_motion.py). Same licence and attribution.

The game loads only the files in `live/`. The other exports are the sources of these scripts and reference assets for reuse, with game-specific mesh, pose and material adjustments. Nothing in this directory contains Mixamo data. The licence here covers the models, textures, rigs and clips in this directory. It grants no trademark rights.
