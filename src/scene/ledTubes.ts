import * as T from 'three';

type Box = (color: number, x: number, y: number, z: number, w: number, h: number, d: number) => void;

/** Tubes on each side of the screen: from its frame to the amplifiers, under the clock. */
export const TUBES = { count: 16, from: 2.8, step: .188, width: .142, bottom: 1.94, top: 3.94 };
const WALL = -4.9, DEPTH = .09, FRONT = WALL + .06 + DEPTH;

/** Height of the light in tube `k` (0 = next to the screen), 0–1 of the tube, growing from its middle. */
export function tubeLevel(k: number, beat: number, energy: number, hit: number): number {
  const wave = .62 + .3 * Math.sin(k * .7 + beat * 2) + .18 * Math.cos(beat + k * .35);
  return Math.min(1, Math.max(.05, wave * (.42 + .4 * energy + .16 * hit)));
}

/** Black LED tubes on the wall beside the stage screen: a row of diodes in a housing of its own, jumping to the beat. */
export class LedTubes {
  private light: T.InstancedMesh<T.PlaneGeometry, T.ShaderMaterial>;
  private level: T.InstancedBufferAttribute;
  private tint: T.InstancedBufferAttribute;
  private wash: T.Mesh<T.PlaneGeometry, T.MeshBasicMaterial>[] = [];

  constructor(scene: T.Scene, box: Box, halo: T.Texture) {
    const { count, from, step, width, bottom, top } = TUBES;
    const tall = top - bottom, y = (top + bottom) / 2, last = from + step * (count - 1);
    const face = new T.PlaneGeometry(width - .042, tall - .07);
    this.level = new T.InstancedBufferAttribute(new Float32Array(count * 2), 1).setUsage(T.DynamicDrawUsage);
    this.tint = new T.InstancedBufferAttribute(new Float32Array(count * 6), 3).setUsage(T.DynamicDrawUsage);
    face.setAttribute('level', this.level);
    face.setAttribute('tint', this.tint);
    this.light = new T.InstancedMesh(face, new T.ShaderMaterial({
      vertexShader: `attribute float level; attribute vec3 tint; varying vec2 v; varying float l; varying vec3 c;
        void main() { v = uv; l = level; c = tint; gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.); }`,
      fragmentShader: `varying vec2 v; varying float l; varying vec3 c;
        const float ROWS = 24.;
        void main() {
          float row = v.y * ROWS, id = floor(row), blur = fwidth(row);
          // Dark gaps between the diodes; from far away they melt into one light.
          vec2 cell = abs(vec2(v.x - .5, fract(row) - .5)) * 2.;
          float dot_ = smoothstep(1., .72 - blur, cell.y) * smoothstep(1., .7, cell.x);
          dot_ = mix(dot_, .8, smoothstep(.35, .9, blur));
          float away = abs(id + .5 - ROWS / 2.) / (ROWS / 2.);
          float on = 1. - smoothstep(l - .04, l + .04, away);
          vec3 lit = mix(c, vec3(1.), .3 * (1. - away) * (1. - cell.x)) * (.72 + .5 * (1. - away));
          gl_FragColor = vec4(vec3(.006, .007, .011) + dot_ * mix(vec3(.007, .008, .012) + c * .006, lit, on), 1.);
          #include <colorspace_fragment>
        }`,
    }), count * 2);
    this.light.frustumCulled = false;
    const at = new T.Matrix4();
    for (const side of [-1, 1]) {
      for (let k = 0; k < count; k++) {
        const x = side * (from + k * step);
        box(0x0c0e14, x, y, FRONT - DEPTH / 2, width, tall, DEPTH);
        for (const end of [bottom, top]) box(0x4a5160, x, end, FRONT - DEPTH / 2, width + .008, .035, DEPTH + .012);
        this.light.setMatrixAt((side < 0 ? 0 : count) + k, at.makeTranslation(x, y, FRONT + .004));
      }
      // Two rails hold them on the bricks.
      for (const rail of [bottom + .34, top - .34]) box(0x252a36, side * (from + last) / 2, rail, WALL + .03, last - from + .34, .07, .06);
      const wash = new T.Mesh(new T.PlaneGeometry(last - from + 3.4, tall + 2.6), new T.MeshBasicMaterial({ map: halo, transparent: true, depthWrite: false, blending: T.AdditiveBlending }));
      wash.position.set(side * (from + last) / 2, y, WALL + .015);
      this.wash.push(wash);
      scene.add(wash);
    }
    scene.add(this.light);
  }

  update(beat: number, energy: number, hit: number, color: (k: number) => T.Color) {
    const { count } = TUBES;
    let sum = 0;
    for (let k = 0; k < count; k++) {
      const level = tubeLevel(k, beat, energy, hit), c = color(k);
      sum += level / count;
      for (const i of [k, count + k]) {
        this.level.setX(i, level);
        this.tint.setXYZ(i, c.r, c.g, c.b);
      }
    }
    this.level.needsUpdate = this.tint.needsUpdate = true;
    for (const w of this.wash) {
      w.material.color.copy(color(0)).lerp(color(3), .5);
      w.material.opacity = .1 + .3 * sum;
    }
  }
}
