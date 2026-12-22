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

`live/singer2.glb` and `live/singer2-rig.npz` are the same for the female vocalist with her microphone, made by [tools/vocalist.py](../../tools/vocalist.py). `live/singer2-motion.npz` holds the movement of the author's own Meshy animations (one of them made from the author's film), taken out by [tools/meshy_motion.py](../../tools/meshy_motion.py).

The other exports include game-specific mesh, pose and material adjustments. They contain no rigs or Mixamo animation clips. They are reference assets for reuse, separate from the optional animated stage build. The licence here covers only the models and textures in this directory. It grants no trademark rights.
