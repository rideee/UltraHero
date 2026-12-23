import * as T from 'three';
import type { GLTF } from 'three/addons/loaders/GLTFLoader.js';
import { BeatPhase, type Mood } from './beatPerformer';
import { AUDIENCE, BARMAN, DANCERS, loopBeats, moment, movesFor, type Moment, type Person } from './crowdPlan';

/**
 * People in the hall. Every movement is baked once into a small texture of bone matrices, the graphics card then
 * draws all people of one model in one call and mixes the movements itself. The processor only decides, every few
 * bars, who does what next.
 */
const PER_BEAT = 7.5;       // baked frames of one beat, the clips are written at 120 beats a minute

interface Clip { row: number; frames: number; beats: number }
interface Baked { bones: T.DataTexture; clips: Map<string, Clip>; geometry: T.BufferGeometry; map: T.Texture; rest: T.Matrix4 }

function bake(gltf: GLTF): Baked {
  const model = gltf.scene;
  const mesh = model.getObjectByProperty('isSkinnedMesh', true) as T.SkinnedMesh;
  const { bones, boneInverses } = mesh.skeleton;
  model.updateMatrixWorld(true);
  const rest = bones[0].matrixWorld.clone().multiply(boneInverses[0]);
  const clips = new Map<string, Clip>();
  let rows = 0;
  for (const a of gltf.animations) {
    const beats = Math.round(a.duration * 2), frames = Math.round(beats * PER_BEAT);
    clips.set(a.name, { row: rows, frames, beats });
    rows += frames + 1;
  }
  const wide = bones.length * 3, data = new Float32Array(wide * rows * 4), m = new T.Matrix4();
  const mixer = new T.AnimationMixer(model);
  for (const a of gltf.animations) {
    const { row, frames } = clips.get(a.name)!;
    const action = mixer.clipAction(a);
    action.play();
    for (let f = 0; f <= frames; f++) {
      // The last frame equals the first one.
      action.time = f === frames ? 0 : f / frames * a.duration;
      mixer.update(0);
      model.updateMatrixWorld(true);
      bones.forEach((bone, b) => {
        const e = m.multiplyMatrices(bone.matrixWorld, boneInverses[b]).elements;
        for (let r = 0; r < 3; r++) for (let c = 0; c < 4; c++) data[((row + f) * wide + b * 3 + r) * 4 + c] = e[c * 4 + r];
      });
    }
    action.stop();
  }
  mixer.uncacheRoot(model);
  const texture = new T.DataTexture(data, wide, rows, T.RGBAFormat, T.FloatType);
  texture.needsUpdate = true;
  return { bones: texture, clips, geometry: mesh.geometry, map: (mesh.material as T.MeshStandardMaterial).map!, rest };
}

const vertex = `
#include <common>
#include <fog_pars_vertex>
uniform sampler2D bones;
uniform mat4 rest;
uniform float beat, clock;
attribute vec4 skinIndex, skinWeight;
attribute vec4 now, before;      // row, frames, beats of a loop (negative: on the clock), start
attribute float since;
attribute vec4 shirt;             // its colour and how much print is on it
attribute vec3 hair;
varying vec2 vUv;
varying vec3 vRest, vNormal, vWorld;
flat varying vec4 vShirt;
flat varying vec3 vHair;

mat4 frameAt(float bone, float row) {
  int x = int(bone) * 3, y = int(row);
  vec4 a = texelFetch(bones, ivec2(x, y), 0), b = texelFetch(bones, ivec2(x + 1, y), 0), c = texelFetch(bones, ivec2(x + 2, y), 0);
  return transpose(mat4(a, b, c, vec4(0., 0., 0., 1.)));
}
mat4 skinAt(float row) {
  mat4 m = frameAt(skinIndex.x, row) * skinWeight.x + frameAt(skinIndex.y, row) * skinWeight.y;
  if (skinWeight.z > .001) m += frameAt(skinIndex.z, row) * skinWeight.z + frameAt(skinIndex.w, row) * skinWeight.w;
  return m / (skinWeight.x + skinWeight.y + (skinWeight.z > .001 ? skinWeight.z + skinWeight.w : 0.));
}
mat4 pose(vec4 clip) {
  float at = fract(((clip.z < 0. ? clock * 2. : beat) + clip.w) / abs(clip.z)) * clip.y;
  float f = floor(at);
  mat4 a = skinAt(clip.x + f), b = skinAt(clip.x + f + 1.);
  return a + (b - a) * (at - f);
}
void main() {
  vUv = uv;
  mat4 m = pose(now);
  float u = clamp((clock - since) / .8, 0., 1.);
  if (u < 1.) { mat4 old = pose(before); m = old + (m - old) * (u * u * (3. - 2. * u)); }
  m = modelMatrix * instanceMatrix * m;
  vec4 world = m * vec4(position, 1.);
  vWorld = world.xyz;
  vNormal = mat3(m) * normal;
  vRest = (rest * vec4(position, 1.)).xyz;
  vShirt = shirt; vHair = hair;
  vec4 mvPosition = viewMatrix * world;
  gl_Position = projectionMatrix * mvPosition;
  #include <fog_vertex>
}`;

const fragment = `
#include <common>
#include <fog_pars_fragment>
uniform sampler2D map;
uniform vec3 stage;
uniform float hit, podium, barman;
varying vec2 vUv;
varying vec3 vRest, vNormal, vWorld;
flat varying vec4 vShirt;
flat varying vec3 vHair;
void main() {
  vec3 c = texture2D(map, vUv).rgb;
  float lum = dot(c, vec3(.3, .55, .15));
  float skin = smoothstep(.05, .13, c.r - c.b) * smoothstep(.12, .22, c.r);
  float black = 1. - smoothstep(.025, .09, lum);
  float torso = smoothstep(.98, 1.02, vRest.y) * (1. - smoothstep(1.54, 1.58, vRest.y));
  float plain = torso * (1. - smoothstep(.19, .22, abs(vRest.x))) * (1. - smoothstep(1.46, 1.5, vRest.y));
  // Every person has another shirt and another hair, the same model or not.
  c = mix(c, vShirt.rgb * .8, plain * (1. - vShirt.a) * (1. - black));
  c = mix(c, vShirt.rgb * (.35 + 14. * min(lum, .09)), torso * black * (1. - skin));
  c = mix(c, vHair * (.25 + 11. * lum), smoothstep(1.53, 1.62, vRest.y) * black * (1. - skin));
  if (barman > 0.) {
    c = mix(c, vec3(.02, .022, .03), plain);
    float apron = (1. - smoothstep(.135, .145, abs(vRest.x) - .1 * smoothstep(1.32, 1.05, vRest.y))) * step(.02, vRest.z) * step(vRest.y, 1.36) * step(.55, vRest.y);
    float strap = step(abs(abs(vRest.x) - .1), .013) * step(1.36, vRest.y) * step(vRest.y, 1.53);
    c = mix(c, vec3(.16, .018, .03), max(apron, strap));
  }
  vec3 n = normalize(vNormal) * (gl_FrontFacing ? 1. : -1.);
  // Light of the stage from the front, warm light of the bar from behind, a little from the ceiling.
  vec3 to = vec3(clamp(vWorld.x, -8., 8.) * .8, 3.6, -1.) - vWorld;
  float far = length(to);
  vec3 light = stage * (.6 + .5 * hit) * max(dot(n, to / far) * .8 + .2, 0.) * 7. / (5. + far);
  vec3 bar = vec3(0., 2.4, 16.9) - vWorld;
  far = length(bar);
  light += vec3(1., .62, .32) * max(dot(n, bar / far) * .8 + .2, 0.) * 2.6 / (1.5 + far * far);
  light += vec3(.05, .055, .085) * (.45 + .55 * n.y);
  light += podium * (vec3(1., .86, .76) * .7 + stage * .28) * (.3 + .7 * max(dot(n, normalize(vec3(0., 1., -1.1))), 0.));
  light += barman * vec3(1., .74, .5) * .42 * (.55 + .45 * n.y);
  gl_FragColor = vec4(c * light, 1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  #include <fog_fragment>
}`;

/** All people of one model in one part of the hall. */
class Group {
  private readonly mesh: T.InstancedMesh;
  private readonly box = new T.Box3();
  private readonly now: T.InstancedBufferAttribute;
  private readonly before: T.InstancedBufferAttribute;
  private readonly since: T.InstancedBufferAttribute;
  private readonly next: number[];
  private readonly turnOf: number[];
  private last?: Moment;

  constructor(scene: T.Scene, private baked: Baked, private people: Person[], material: T.ShaderMaterial) {
    const n = people.length;
    const geometry = new T.BufferGeometry();
    geometry.index = baked.geometry.index;
    for (const name of ['position', 'normal', 'uv', 'skinIndex', 'skinWeight']) geometry.setAttribute(name, baked.geometry.getAttribute(name));
    const per = (size: number) => new T.InstancedBufferAttribute(new Float32Array(n * size), size);
    this.now = per(4); this.before = per(4); this.since = per(1);
    const shirt = per(4), hair = per(3);
    geometry.setAttribute('now', this.now);
    geometry.setAttribute('before', this.before);
    geometry.setAttribute('since', this.since);
    geometry.setAttribute('shirt', shirt);
    geometry.setAttribute('hair', hair);
    this.mesh = new T.InstancedMesh(geometry, material, n);
    // Bounds of the geometry know nothing about the people, the box of the group does.
    this.mesh.frustumCulled = false;
    const color = new T.Color(), turn = new T.Quaternion(), up = new T.Vector3(0, 1, 0);
    people.forEach((p, i) => {
      this.mesh.setMatrixAt(i, new T.Matrix4().compose(new T.Vector3(p.x, p.y, p.z), turn.setFromAxisAngle(up, p.turn), new T.Vector3(p.size * p.wide, p.size, p.size * p.wide)));
      color.set(p.shirt).toArray(shirt.array, i * 4);
      shirt.setW(i, p.print);
      color.set(p.hair).toArray(hair.array, i * 3);
      this.box.expandByPoint(new T.Vector3(p.x - 1, p.y, p.z - 1)).expandByPoint(new T.Vector3(p.x + 1, p.y + 2.7, p.z + 1));
      this.set(i, 'wait', 0, 0, 1);
      this.before.copyAt(i, this.now, i);
      this.since.setX(i, -10);
    });
    this.next = people.map(() => 0);
    this.turnOf = people.map((p) => p.seed);
    scene.add(this.mesh);
  }

  private set(i: number, name: string, clock: number, pos: number, rate: number) {
    const clip = this.baked.clips.get(name) ?? [...this.baked.clips.values()][0], p = this.people[i];
    const still = name === 'wait' || name === 'talk';
    // Dances begin at their first step, short movements only have to meet the beat, nearly.
    const from = still ? p.seed * 7.3 : clip.beats > 8 ? -Math.floor(pos * rate) / rate : p.late;
    this.before.copyAt(i, this.now, i);
    this.now.setXYZW(i, clip.row, clip.frames, still ? -clip.beats : clip.beats / rate, from);
    this.since.setX(i, clock);
    this.now.needsUpdate = this.before.needsUpdate = this.since.needsUpdate = true;
  }

  update(view: T.Frustum, clock: number, phase: BeatPhase, state: Moment) {
    if (state !== this.last) {
      // Not all at once: the change goes through the hall within a second or two.
      const slow = state === 'still' ? 2.2 : 1.1;
      this.people.forEach((p, i) => { this.next[i] = Math.min(this.next[i], clock + p.seed % 1 * slow); });
      this.last = state;
    }
    this.mesh.visible = view.intersectsBox(this.box);
    this.people.forEach((p, i) => {
      if (clock < this.next[i]) return;
      const moves = movesFor(p.kind, state);
      const name = moves[Math.floor(this.turnOf[i]++) % moves.length];
      const { beats, rate } = loopBeats(this.baked.clips.get(name)?.beats ?? 8, phase.bpm);
      this.set(i, name, clock, phase.pos, rate);
      this.next[i] = clock + (state === 'still' || name === 'talk' ? 14 + p.seed % 1 * 12 : Math.max(beats, 16 + Math.floor(p.seed % 1 * 3) * 8) * 60 / phase.bpm);
    });
  }
}

export class Crowd {
  private groups: Group[] = [];
  private materials: T.ShaderMaterial[] = [];
  private phase = new BeatPhase();
  private view = new T.Frustum();
  private matrix = new T.Matrix4();
  private last = 0;

  constructor(scene: T.Scene, models: { fans: GLTF[]; dancer?: GLTF }) {
    const add = (gltf: GLTF, sets: Person[][], extra: { podium?: number; barman?: number } = {}, from?: Baked) => {
      const baked = from ?? bake(gltf);
      const material = new T.ShaderMaterial({
        fog: true, side: T.FrontSide, vertexShader: vertex, fragmentShader: fragment,
        uniforms: T.UniformsUtils.merge([T.UniformsLib.fog, {
          rest: { value: baked.rest }, beat: { value: 0 }, clock: { value: 0 }, hit: { value: 0 },
          stage: { value: new T.Color() }, podium: { value: extra.podium ?? 0 }, barman: { value: extra.barman ?? 0 },
          bones: { value: null }, map: { value: null },
        }]),
      });
      // Textures are set after the merge, which would copy them.
      material.uniforms.bones.value = baked.bones;
      material.uniforms.map.value = baked.map;
      this.materials.push(material);
      for (const people of sets) if (people.length) this.groups.push(new Group(scene, baked, people, material));
      return baked;
    };
    models.fans.forEach((fan, model) => {
      const mine = AUDIENCE.filter((p) => p.model === model);
      // Near the stage, in the middle and at the back: what the camera does not see is not drawn.
      const baked = add(fan, [mine.filter((p) => p.z < 8), mine.filter((p) => p.z >= 8 && p.z < 13), mine.filter((p) => p.z >= 13)]);
      if (model === 0) add(fan, [[BARMAN]], { barman: 1 }, baked);
    });
    if (models.dancer) add(models.dancer, DANCERS.map((d) => [d]), { podium: 1 });
  }

  update(time: number, beat: number, waiting: boolean, mood: Mood, color: T.Color, camera: T.Camera) {
    const dt = this.last ? T.MathUtils.clamp(time - this.last, 0, .1) : 0;
    this.last = time;
    this.phase.update(dt, beat, waiting);
    const state = moment(waiting, mood, this.phase.bpm);
    camera.updateMatrixWorld();
    this.view.setFromProjectionMatrix(this.matrix.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse));
    const { pos } = this.phase, hit = Math.exp(-5 * (pos - Math.floor(pos)));
    for (const { uniforms: u } of this.materials) {
      u.beat.value = pos;
      u.clock.value = time;
      u.hit.value = hit;
      u.stage.value.copy(color);
    }
    for (const g of this.groups) g.update(this.view, time, this.phase, state);
  }
}
