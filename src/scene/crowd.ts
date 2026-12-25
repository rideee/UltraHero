import * as T from 'three';
import type { GLTF } from 'three/addons/loaders/GLTFLoader.js';
import { BeatPhase, type Mood } from './beatPerformer';
import { AUDIENCE, CHECKERED, DANCERS, DetailGuard, loopBeats, MODELS, moment, movesFor, shapeAt, tired, TONES, type Moment, type Person, present } from './crowdPlan';
import type { CrowdSize } from '../render/quality';

/**
 * People in the hall. Every movement is baked once into a picture of turns of the joints. The graphics card poses all
 * people in one small draw before the scene (`Poses`) and then draws all of one model in one call. The processor only
 * decides, every few bars, who does what next.
 */
const PER_BEAT = 7.5;       // baked frames of one beat, the clips are written at 120 beats a minute

/** Most joints of a model. */
const JOINTS = 25;

interface Clip { row: number; frames: number; beats: number }
interface Baked { frames: Float32Array; rows: number; joints: Float32Array; clips: Map<string, Clip>; shapes: T.BufferGeometry[]; map: T.Texture; folds: T.Texture; rest: T.Matrix4 }

function bake(gltf: GLTF): Baked {
  const model = gltf.scene;
  const [mesh, ...lighter] = ['Near', 'Mid', 'Far', 'Last'].map((name) => model.getObjectByName(name) as T.SkinnedMesh).filter(Boolean);
  const { bones, boneInverses } = mesh.skeleton;
  model.updateMatrixWorld(true);
  const rest = bones[0].matrixWorld.clone().multiply(boneInverses[0]);
  // The shapes were packed one by one: the lighter ones move into the space of the first and share its movements.
  const shapes = [mesh.geometry, ...lighter.map((light) => {
    const shape = light.geometry.clone(), from = shape.getAttribute('position');
    const at = new T.Float32BufferAttribute(from.count * 3, 3), fix = boneInverses[0].clone().invert().multiply(light.skeleton.boneInverses[0]), v = new T.Vector3();
    for (let i = 0; i < from.count; i++) { v.fromBufferAttribute(from, i).applyMatrix4(fix); at.setXYZ(i, v.x, v.y, v.z); }
    shape.setAttribute('position', at);
    return shape;
  })];
  const clips = new Map<string, Clip>();
  let rows = 0;
  for (const a of gltf.animations) {
    const beats = Math.round(a.duration * 2), frames = Math.round(beats * PER_BEAT);
    clips.set(a.name, { row: rows, frames, beats });
    rows += frames + 1;
  }
  if (bones.length > JOINTS) throw new Error(`Too many joints: ${bones.length}`);
  // Places of the joints at rest and who hangs on whom.
  const joints = new Float32Array(JOINTS * 4), v = new T.Vector3();
  const parents = bones.map((bone) => bones.indexOf(bone.parent as T.Bone));
  bones.forEach((_, b) => { v.setFromMatrixPosition(boneInverses[b].clone().invert()).applyMatrix4(rest).toArray(joints, b * 4); joints[b * 4 + 3] = parents[b]; });
  // One frame: the turn of every joint against the one above it, and at the end the place of the hips.
  const wide = JOINTS + 1, data = new Float32Array(wide * rows * 4), m = new T.Matrix4(), back = rest.clone().invert();
  const world = bones.map(() => new T.Quaternion()), own = new T.Quaternion(), size = new T.Vector3(), back4 = new T.Quaternion();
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
      bones.forEach((bone, b) => m.multiplyMatrices(bone.matrixWorld, boneInverses[b]).multiply(back).decompose(v, world[b], size));
      bones.forEach((_, b) => {
        own.copy(world[b]);
        if (parents[b] >= 0) own.premultiply(back4.copy(world[parents[b]]).invert());
        own.toArray(data, ((row + f) * wide + b) * 4);
      });
      v.setFromMatrixPosition(bones[0].matrixWorld).toArray(data, ((row + f) * wide + JOINTS) * 4);
    }
    action.stop();
  }
  mixer.uncacheRoot(model);
  const { map, normalMap } = mesh.material as T.MeshStandardMaterial;
  map!.anisotropy = 4;
  return { frames: data, rows, joints, clips, shapes, map: map!, folds: normalMap!, rest };
}

/**
 * Poses of all people of this picture: a row for each, two points for each joint (a dual quaternion: turn and place).
 * Joints are turned one after another from the hips outwards, also between two movements. A plain mix of two finished
 * bodies, as before 0.6.12, squeezed an arm flat on its way up.
 */
class Poses {
  readonly target: T.WebGLRenderTarget;
  private readonly scene = new T.Scene();
  private readonly camera = new T.Camera();
  private readonly material: T.ShaderMaterial;
  private readonly orders: T.DataTexture;
  /** Of every person: now, before (row, frames, beats of a loop, negative: on the clock, start), start of the change and model. */
  readonly order: Float32Array;

  constructor(models: (Baked | undefined)[], people: number) {
    const wide = JOINTS + 1, rows = Math.max(1, ...models.map((m) => m?.rows ?? 0));
    const frames = new Float32Array(models.length * wide * rows * 4), joints = new Float32Array(models.length * JOINTS * 4);
    models.forEach((m, i) => {
      if (!m) return;
      joints.set(m.joints, i * JOINTS * 4);
      for (let r = 0; r < m.rows; r++) frames.set(m.frames.subarray(r * wide * 4, (r + 1) * wide * 4), (r * models.length + i) * wide * 4);
    });
    const picture = (data: Float32Array, w: number, h: number) => {
      const t = new T.DataTexture(data, w, h, T.RGBAFormat, T.FloatType);
      t.needsUpdate = true;
      return t;
    };
    this.order = new Float32Array(3 * people * 4);
    this.orders = picture(this.order, 3, people);
    this.target = new T.WebGLRenderTarget(JOINTS * 2, people, { type: T.FloatType, minFilter: T.NearestFilter, magFilter: T.NearestFilter, depthBuffer: false, generateMipmaps: false });
    this.material = new T.ShaderMaterial({
      depthTest: false, depthWrite: false, defines: { JOINTS, CHANGE: '1.1' },
      uniforms: { frames: { value: picture(frames, models.length * wide, rows) }, joints: { value: picture(joints, JOINTS, models.length) }, orders: { value: this.orders }, beat: { value: 0 }, clock: { value: 0 } },
      vertexShader: 'void main() { gl_Position = vec4(position.xy, 0., 1.); }',
      fragmentShader: `
precision highp float;
precision highp sampler2D;
uniform sampler2D frames, joints, orders;
uniform float beat, clock;
vec4 times(vec4 a, vec4 b) { return vec4(a.w * b.xyz + b.w * a.xyz + cross(a.xyz, b.xyz), a.w * b.w - dot(a.xyz, b.xyz)); }
vec3 turn(vec4 q, vec3 v) { return v + 2. * cross(q.xyz, cross(q.xyz, v) + q.w * v); }
// The shorter way from one turn to the other.
vec4 between(vec4 a, vec4 b, float u) { return normalize(mix(a, dot(a, b) < 0. ? -b : b, u)); }
float frameOf(vec4 clip) { return clip.x + fract(((clip.z < 0. ? clock * 2. : beat) + clip.w) / abs(clip.z)) * clip.y; }
void main() {
  int joint = int(gl_FragCoord.x) / 2, person = int(gl_FragCoord.y);
  vec4 start = texelFetch(orders, ivec2(2, person), 0);
  int model = int(start.y + .5), left = model * (JOINTS + 1);
  float now = frameOf(texelFetch(orders, ivec2(0, person), 0)), was = frameOf(texelFetch(orders, ivec2(1, person), 0));
  float u = clamp((clock - start.x) / CHANGE, 0., 1.);
  u = u * u * (3. - 2. * u);
  int n = int(now), w = int(was);
  vec4 q = vec4(0., 0., 0., 1.);
  vec3 t = vec3(0.);
  for (int i = 0; i < 12 && joint >= 0; i++) {
    vec4 at = texelFetch(joints, ivec2(joint, model), 0), a = between(texelFetch(frames, ivec2(left + joint, n), 0), texelFetch(frames, ivec2(left + joint, n + 1), 0), now - float(n));
    if (u < 1.) a = between(between(texelFetch(frames, ivec2(left + joint, w), 0), texelFetch(frames, ivec2(left + joint, w + 1), 0), was - float(w)), a, u);
    vec3 place = at.xyz;
    int up = int(floor(at.w + .5));
    if (up < 0) {
      place = mix(texelFetch(frames, ivec2(left + JOINTS, n), 0).xyz, texelFetch(frames, ivec2(left + JOINTS, n + 1), 0).xyz, now - float(n));
      if (u < 1.) place = mix(mix(texelFetch(frames, ivec2(left + JOINTS, w), 0).xyz, texelFetch(frames, ivec2(left + JOINTS, w + 1), 0).xyz, was - float(w)), place, u);
    }
    t = turn(a, t - at.xyz) + place;
    q = times(a, q);
    joint = up;
  }
  gl_FragColor = int(gl_FragCoord.x) % 2 == 0 ? q : .5 * times(vec4(t, 0.), q);
}`,
    });
    const all = new T.Mesh(new T.BufferGeometry().setAttribute('position', new T.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3)), this.material);
    all.frustumCulled = false;
    this.scene.add(all);
  }

  /** Somebody begins another movement. */
  changed() { this.orders.needsUpdate = true; }

  update(beat: number, clock: number) {
    this.material.uniforms.beat.value = beat;
    this.material.uniforms.clock.value = clock;
  }

  draw(gl: T.WebGLRenderer) {
    const back = gl.getRenderTarget(), clears = gl.autoClear;
    gl.autoClear = false;
    gl.setRenderTarget(this.target);
    gl.render(this.scene, this.camera);
    gl.setRenderTarget(back);
    gl.autoClear = clears;
  }
}

const vertex = `
#include <common>
#include <fog_pars_vertex>
uniform sampler2D poses;
uniform mat4 rest;
attribute vec4 skinIndex, skinWeight;
attribute vec2 who;               // row in the poses, tone of the skin
uniform vec3 tones[TONES];
attribute vec3 color;             // hair, top, trousers; the last two together: a hat
attribute vec4 shirt, trousers;   // colour, how much print is left / how much of the old colour goes
attribute vec3 hair;
varying vec2 vUv;
varying vec3 vRest, vWorld, vPart;
varying mat3 vTurn;
flat varying vec4 vShirt, vTrousers;
flat varying vec3 vHair, vTone;
void main() {
  vUv = uv;
  int row = int(who.x + .5);
  // The joints that move this point, mixed as turns with places, so that a bent or twisted limb keeps its thickness.
  int joint = int(skinIndex.x) * 2;
  vec4 first = texelFetch(poses, ivec2(joint, row), 0), q = first * skinWeight.x, d = texelFetch(poses, ivec2(joint + 1, row), 0) * skinWeight.x;
  for (int i = 1; i < 4; i++) {
    float w = skinWeight[i];
    if (w < .001) continue;
    joint = int(skinIndex[i]) * 2;
    vec4 a = texelFetch(poses, ivec2(joint, row), 0);
    if (dot(a, first) < 0.) w = -w;
    q += a * w;
    d += texelFetch(poses, ivec2(joint + 1, row), 0) * w;
  }
  float size = length(q);
  q /= size; d /= size;
  vRest = (rest * vec4(position, 1.)).xyz;
  vec3 p = vRest + 2. * cross(q.xyz, cross(q.xyz, vRest) + q.w * vRest) + 2. * (q.w * d.xyz - d.w * q.xyz + cross(q.xyz, d.xyz));
  mat4 place = modelMatrix * instanceMatrix;
  vec4 world = place * vec4(p, 1.);
  vWorld = world.xyz;
  vec3 s = q.xyz * 2.;
  mat3 turned = mat3(
    1. - s.y * q.y - s.z * q.z, s.x * q.y + s.z * q.w, s.x * q.z - s.y * q.w,
    s.x * q.y - s.z * q.w, 1. - s.x * q.x - s.z * q.z, s.y * q.z + s.x * q.w,
    s.x * q.z + s.y * q.w, s.y * q.z - s.x * q.w, 1. - s.x * q.x - s.y * q.y);
  vTurn = mat3(place) * turned * mat3(rest);
  vPart = color; vShirt = shirt; vTrousers = trousers; vHair = hair; vTone = tones[int(who.y + .5)];
  vec4 mvPosition = viewMatrix * world;
  gl_Position = projectionMatrix * mvPosition;
  #include <fog_vertex>
}`;

const fragment = `
#include <common>
#include <fog_pars_fragment>
uniform sampler2D map, folds;
uniform vec3 stage, shades, lamps;
uniform vec4 pools[POOLS];        // x, z, radius, strength
uniform float hit, podium, checked;
varying vec2 vUv;
varying vec3 vRest, vWorld, vPart;
varying mat3 vTurn;
flat varying vec4 vShirt, vTrousers;
flat varying vec3 vHair, vTone;
void main() {
  vec3 c = texture2D(map, vUv).rgb;
  float lum = dot(c, vec3(.3, .55, .15));
  float skin = smoothstep(.05, .13, c.r - c.b) * smoothstep(.12, .22, c.r);
  // Every person has another skin, hair, shirt and other trousers, the same model or not. The folds stay.
  vec3 fold = (lum + .01) / (shades + .01);
  vec3 old = c;
  c *= mix(vec3(1.), vTone, skin * (1. - max(vPart.x, max(vPart.y, vPart.z))));
  float hat = smoothstep(.3, .6, min(vPart.y, vPart.z));
  float print = checked > 0. ? 0. : vShirt.a * smoothstep(.025, .09, lum);
  vec3 cloth = vShirt.rgb * clamp(fold.y, .45, 1.25);
  if (checked > 0.) {
    vec2 line = step(.5, fract(vRest.xy * vec2(8.5, 8.5) + .1));
    cloth *= mix(1., .28 + .5 * (line.x + line.y), vShirt.a);
  }
  c = mix(c, cloth, smoothstep(.25, .6, vPart.y) * (1. - podium) * (1. - print) * (1. - .9 * skin * (1. - checked)));
  c = mix(c, vTrousers.rgb * clamp(fold.z, .4, 1.8), smoothstep(.35, .65, vPart.z) * (1. - smoothstep(.4, .7, vPart.y)) * vTrousers.a * (1. - .9 * skin));
  c = mix(c, vShirt.brg * clamp(old.r * 40., .25, .5), hat);
  if (vHair.r >= 0.) c = mix(c, vHair * clamp(fold.x, .25, 2.2), smoothstep(.1, .9, vPart.x));
  // The picture of the folds holds normals of the body at rest, the bones turn them.
  vec3 n = normalize(vTurn * (texture2D(folds, vUv).xyz * 2. - 1.)) * (gl_FrontFacing ? 1. : -1.);
  // Light of the stage from the front, of the neon sign from behind, a little from the ceiling.
  vec3 to = vec3(clamp(vWorld.x, -8., 8.) * .8, 3.6, -1.) - vWorld;
  float far = length(to);
  vec3 light = mix(stage, vec3(1., .8, .68) * .62, .45) * (.6 + .5 * hit) * max(dot(n, to / far) * .8 + .2, 0.) * 7. / (5. + far);
  vec3 sign = vec3(0., 4., 18.4) - vWorld;
  far = length(sign);
  light += vec3(.8, .5, 1.) * max(dot(n, sign / far) * .8 + .2, 0.) * 3.4 / (3. + far * far);
  light += vec3(.085, .07, .085) * (.45 + .55 * n.y);
  // Lamps of the hall shine over the heads towards the stage: edges glow, faces stay in the shade.
  vec3 lamp = vec3(vWorld.x * .85, 5.7, max(11.4, vWorld.z + 1.5)) - vWorld, eye = normalize(cameraPosition - vWorld);
  far = length(lamp); lamp /= far;
  float edge = pow(1. - abs(dot(n, eye)), 2.5) * (.4 + .6 * max(-dot(lamp, eye), 0.));
  light += lamps * (1. - podium) * (max(dot(n, lamp), 0.) * .7 + edge * 1.8) * 9. / (5. + far * far);
  // Coloured spots that wander over the crowd.
  for (int i = 0; i < POOLS; i++) {
    float in_ = 1. - smoothstep(.35, 1., distance(vWorld.xz, pools[i].xy) / pools[i].z);
    light += (i % 2 == 0 ? stage : stage.brg) * in_ * pools[i].w * (.25 + .75 * max(dot(n, normalize(vec3(0., 1., -.55))), 0.));
  }
  // The audience stands in the dark, cloth and skin give little of the light back (author 2026-12-23).
  light *= mix(.58, .7, podium);
  // The dancers are the first thing to look at in the hall: a warm lamp in front, a cold edge behind.
  // Matt skin: no bright rim around the body, it looked like plastic.
  light += podium * ((vec3(1., .88, .78) * .56 + stage * .16) * (.42 + .58 * max(dot(n, normalize(vec3(0., .75, -1.1))), 0.)) + vec3(.6, .5, 1.) * edge * .08);
  gl_FragColor = vec4(c * light, 1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  #include <fog_fragment>
}`;

/** One value of every person: how many numbers it takes. */
const SIZES = { matrix: 16, who: 2, shirt: 4, trousers: 4, hair: 3 } as const;
type Field = keyof typeof SIZES;
const FIELDS = Object.keys(SIZES) as Field[];

/** One shape of a model and the people it is drawn for in this picture, packed at the front. */
class Shape {
  readonly mesh: T.InstancedMesh;
  private readonly own: Record<Field, T.InstancedBufferAttribute>;
  private shown: number[] = [];

  constructor(scene: T.Scene, from: T.BufferGeometry, material: T.Material, people: number) {
    const geometry = new T.BufferGeometry();
    geometry.index = from.index;
    for (const name of ['position', 'normal', 'uv', 'color', 'skinIndex', 'skinWeight']) geometry.setAttribute(name, from.getAttribute(name));
    this.mesh = new T.InstancedMesh(geometry, material, people);
    this.own = Object.fromEntries(FIELDS.map((f) => [f, f === 'matrix' ? this.mesh.instanceMatrix : new T.InstancedBufferAttribute(new Float32Array(people * SIZES[f]), SIZES[f])])) as Record<Field, T.InstancedBufferAttribute>;
    for (const f of FIELDS) {
      this.own[f].setUsage(T.DynamicDrawUsage);
      if (f !== 'matrix') geometry.setAttribute(f, this.own[f]);
    }
    // Bounds of the geometry know nothing about the people, `Group` picks them one by one.
    this.mesh.frustumCulled = false;
    this.mesh.count = 0;
    scene.add(this.mesh);
  }

  show(who: number[], all: Record<Field, Float32Array>, changed: boolean) {
    if (!changed && who.length === this.shown.length && who.every((p, i) => p === this.shown[i])) return;
    this.shown = who;
    this.mesh.count = who.length;
    this.mesh.visible = who.length > 0;
    for (const f of FIELDS) {
      const size = SIZES[f], to = this.own[f];
      who.forEach((p, i) => (to.array as Float32Array).set(all[f].subarray(p * size, (p + 1) * size), i * size));
      to.needsUpdate = true;
    }
  }
}

/** All people of one model. Each is drawn only when in the picture, and as finely as the distance asks for (0.5.70). */
class Group {
  private readonly shapes: Shape[];
  private readonly all: Record<Field, Float32Array>;
  private readonly around: T.Sphere[];
  private readonly next: number[];
  private readonly turnOf: number[];
  private changed = true;
  private here: boolean[];
  private last?: Moment;
  private slow = false;

  constructor(scene: T.Scene, private baked: Baked, private people: Person[], material: T.ShaderMaterial, private poses: Poses, private first: number) {
    const n = people.length;
    this.all = Object.fromEntries(FIELDS.map((f) => [f, new Float32Array(n * SIZES[f])])) as Record<Field, Float32Array>;
    this.shapes = baked.shapes.map((from) => new Shape(scene, from, material, n));
    const { matrix, shirt, trousers, hair, who } = this.all, { order } = poses;
    const color = new T.Color(), turn = new T.Quaternion(), up = new T.Vector3(0, 1, 0);
    people.forEach((p, i) => {
      new T.Matrix4().compose(new T.Vector3(p.x, p.y, p.z), turn.setFromAxisAngle(up, p.turn), new T.Vector3(p.size * p.wide, p.size, p.size * p.wide)).toArray(matrix, i * 16);
      color.set(p.shirt).toArray(shirt, i * 4);
      shirt[i * 4 + 3] = p.print;
      color.set(p.trousers).toArray(trousers, i * 4);
      trousers[i * 4 + 3] = p.dye;
      if (p.hair === undefined) hair.fill(-1, i * 3, i * 3 + 3);
      else color.set(p.hair).toArray(hair, i * 3);
      who.set([first + i, p.tone], i * 2);
      const at = (first + i) * 12;
      order[at + 9] = p.model;
      this.set(i, 'wait', 0, 0, 1);
      order.copyWithin(at + 4, at, at + 4);
      order[at + 8] = -10;
    });
    // Arms above the head, a jump and a step aside fit in.
    this.around = people.map((p) => new T.Sphere(new T.Vector3(p.x, p.y + 1.2 * p.size, p.z), 1.6 * p.size));
    this.next = people.map(() => 0);
    this.turnOf = people.map((p) => p.seed);
    this.here = people.map(() => true);
  }

  private set(i: number, name: string, clock: number, pos: number, rate: number) {
    const clip = this.baked.clips.get(name) ?? [...this.baked.clips.values()][0], p = this.people[i];
    const still = name === 'wait' || name === 'talk';
    // Dances begin at their first step, short movements only have to meet the beat, nearly.
    const from = still ? p.seed * 7.3 : clip.beats > 8 ? -Math.floor(pos * rate) / rate : p.late;
    const { order } = this.poses, at = (this.first + i) * 12;
    order.copyWithin(at + 4, at, at + 4);
    order.set([clip.row, clip.frames, still ? -clip.beats : clip.beats / rate, from], at);
    order[at + 8] = clock;
    this.poses.changed();
  }

  invite(crowd: CrowdSize, dancers: boolean) {
    this.here = this.people.map((p) => present(p, crowd, dancers));
  }

  update(view: T.Frustum, eye: T.Vector3, detail: number, clock: number, phase: BeatPhase, mood: Moment, waiting: boolean) {
    const slow = tired(this.people[0].kind, mood, waiting), state = slow ? 'calm' : mood;
    if (state !== this.last || slow !== this.slow) {
      // Not all at once: the change goes through the hall within a second or two.
      const spread = state === 'still' ? 2.2 : 1.1;
      this.people.forEach((p, i) => { this.next[i] = Math.min(this.next[i], clock + p.seed % 1 * spread); });
      this.last = state;
      this.slow = slow;
    }
    this.people.forEach((p, i) => {
      if (clock < this.next[i]) return;
      const moves = movesFor(p.kind, state);
      const name = moves[Math.floor(this.turnOf[i]++) % moves.length];
      const { beats, rate } = loopBeats(this.baked.clips.get(name)?.beats ?? 8, phase.bpm, slow);
      this.set(i, name, clock, phase.pos, rate);
      this.next[i] = clock + (state === 'still' || name === 'talk' ? 14 + p.seed % 1 * 12 : Math.max(beats, 16 + Math.floor(p.seed % 1 * 3) * 8) * 60 / phase.bpm);
    });
    const who: number[][] = this.shapes.map(() => []);
    this.people.forEach((p, i) => {
      if (this.here[i] && view.intersectsSphere(this.around[i])) who[Math.min(who.length - 1, shapeAt(this.around[i].center.distanceTo(eye), detail, p.kind === 'dancer'))].push(i);
    });
    this.shapes.forEach((s, i) => s.show(who[i], this.all, this.changed));
    this.changed = false;
  }
}

/** Spots that wander over the crowd. */
const POOLS = 4;

export class Crowd {
  private poses: Poses;
  private groups: Group[] = [];
  private materials: T.ShaderMaterial[] = [];
  private phase = new BeatPhase();
  private view = new T.Frustum();
  private matrix = new T.Matrix4();
  private eye = new T.Vector3();
  private last = 0;
  private guard = new DetailGuard();
  private pools = Array.from({ length: POOLS }, () => new T.Vector4(0, 0, 2.6, 0));

  /** `models` in the order of MODELS, a missing one leaves its people out. */
  constructor(scene: T.Scene, models: (GLTF | undefined)[]) {
    const all = models.map((gltf) => gltf && bake(gltf)), everybody = [...AUDIENCE, ...DANCERS];
    const poses = this.poses = new Poses(all, everybody.length);
    scene.onBeforeRender = (gl) => poses.draw(gl);
    let first = 0;
    all.forEach((baked, model) => {
      if (!baked) return;
      const { name, shades } = MODELS[model];
      const material = new T.ShaderMaterial({
        fog: true, side: T.DoubleSide, defines: { TONES: TONES.length, POOLS }, vertexShader: vertex, fragmentShader: fragment,
        uniforms: T.UniformsUtils.merge([T.UniformsLib.fog, {
          rest: { value: baked.rest }, hit: { value: 0 }, stage: { value: new T.Color() },
          shades: { value: new T.Vector3(...shades) }, podium: { value: Number(name.startsWith('dancer')) }, checked: { value: Number(CHECKERED.has(name)) }, tones: { value: TONES.map((c) => new T.Vector3(...c)) },
          poses: { value: null }, map: { value: null }, folds: { value: null }, lamps: { value: new T.Color() }, pools: { value: null },
        }]),
      });
      // Textures are set after the merge, which would copy them.
      material.uniforms.poses.value = poses.target.texture;
      material.uniforms.map.value = baked.map;
      material.uniforms.folds.value = baked.folds;
      material.uniforms.pools.value = this.pools;
      this.materials.push(material);
      const parts = new Map<string, Person[]>();
      for (const p of everybody) if (p.model === model) parts.set(p.kind, [...parts.get(p.kind) ?? [], p]);
      for (const people of parts.values()) {
        this.groups.push(new Group(scene, baked, people, material, poses, first));
        first += people.length;
      }
    });
  }

  /** Who came tonight: the options of the picture on this computer. */
  invite(crowd: CrowdSize, dancers: boolean) {
    for (const g of this.groups) g.invite(crowd, dancers);
  }

  /** `lamps`: light of the hall lamps behind the crowd. `camera`: the one the picture is taken with, in the free view it is not the camera of the concert. */
  update(time: number, beat: number, waiting: boolean, mood: Mood, color: T.Color, lamps: T.Color, camera: T.Camera) {
    this.guard.frame(time - this.last);
    const dt = this.last ? T.MathUtils.clamp(time - this.last, 0, .1) : 0;
    this.last = time;
    this.phase.update(dt, beat, waiting);
    const state = moment(waiting, mood, this.phase.bpm);
    camera.updateMatrixWorld();
    this.view.setFromProjectionMatrix(this.matrix.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse));
    const { pos } = this.phase, hit = Math.exp(-5 * (pos - Math.floor(pos)));
    const strong = state === 'still' ? .1 : state === 'calm' ? .3 : state === 'lively' ? .45 : .7;
    this.pools.forEach((p, i) => {
      const s = i % 2 ? 1 : -1;
      p.x = s * (5 + 4.6 * Math.sin(time * .31 + i * 1.7));
      p.y = 9.5 + 4.6 * Math.sin(time * .23 + i * 2.3);
      p.w += (strong * (.75 + .25 * hit) - p.w) * Math.min(1, dt * 3);
    });
    this.poses.update(pos, time);
    for (const { uniforms: u } of this.materials) {
      u.lamps.value.copy(lamps);
      u.hit.value = hit;
      u.stage.value.copy(color);
    }
    for (const g of this.groups) g.update(this.view, this.eye.setFromMatrixPosition(camera.matrixWorld), this.guard.value, time, this.phase, state, waiting);
  }
}
