import * as T from 'three';
import { HALL } from './clubHall';
import { LENS, inFront, type MovingHeads } from './movingHeads';

/** Lamps under the ceiling of the hall that shine at the stage: x and z. The lower row hangs on the middle bar, the other at the back. */
const PLACES = [[-9.4, 11.1], [-5.6, 11.1], [-1.9, 11.1], [1.9, 11.1], [5.6, 11.1], [9.4, 11.1], [-7.4, 14.5], [7.4, 14.5]];
const LONG = 9.5;

/**
 * How strongly a lamp dazzles: only somebody who stands in its light and looks at it. Haze shows a beam in the same
 * way, so the usual picture, taken from behind the lamps, stays clear.
 */
export function dazzle(toEye: number, facing: number): number {
  const s = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  return s(.15, .95, toEye) * s(.05, .6, facing);
}

/** Point lights from the side of the audience. The people in front of them turn into silhouettes. */
export class HallLamps {
  /** Their light on the crowd. */
  readonly light = new T.Color();
  private lamps: { head: number; at: T.Vector3; way: T.Vector3; core: T.Sprite; halo: T.Sprite; haze: T.ShaderMaterial }[] = [];
  private look = new T.Vector3();
  private eye = new T.Vector3();
  private to = new T.Vector3();
  private tint = new T.Color();

  constructor(scene: T.Scene, glow: T.Texture, private heads: MovingHeads) {
    const cone = new T.CylinderGeometry(.09, 1.5, LONG, 28, 1, true).translate(0, -LONG / 2, 0);
    const down = new T.Vector3(0, -1, 0);
    for (const [x, z] of PLACES) {
      const head = heads.add(x, HALL.top - .5, z), at = heads.pivot(head).clone(), way = new T.Vector3(x * .55, 1.7, -.8).sub(at).normalize();
      // From here on the light starts at the glass.
      at.addScaledVector(way, LENS);
      const turn = new T.Quaternion().setFromUnitVectors(down, way);
      const sprite = (size: number) => {
        const s = new T.Sprite(new T.SpriteMaterial({ map: glow, transparent: true, depthWrite: false, fog: false, blending: T.AdditiveBlending }));
        s.position.copy(at).addScaledVector(way, .05);
        s.scale.setScalar(size);
        inFront(s.material);
        scene.add(s);
        return s;
      };
      const haze = new T.ShaderMaterial({
        transparent: true, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide,
        uniforms: { tint: { value: new T.Color() }, level: { value: 0 } },
        vertexShader: `varying vec2 v; varying vec3 n, e;
          void main() { v = uv; vec4 p = modelViewMatrix * vec4(position, 1.); n = normalMatrix * normal; e = -p.xyz; gl_Position = projectionMatrix * p; }`,
        fragmentShader: `uniform vec3 tint; uniform float level; varying vec2 v; varying vec3 n, e;
          void main() {
            float soft = smoothstep(.0, .9, abs(dot(normalize(e), normalize(n))));
            gl_FragColor = vec4(tint, level * pow(v.y, 2.2) * soft);
            #include <colorspace_fragment>
          }`,
      });
      const beam = new T.Mesh(cone, haze);
      beam.position.copy(at).addScaledVector(way, .01);
      beam.quaternion.copy(turn);
      scene.add(beam);
      this.lamps.push({ head, at, way, core: sprite(.95), halo: sprite(4.6), haze });
    }
  }

  /** `power` 0–1: how much is going on. `colors`: one lamp after the other. */
  update(time: number, power: number, hit: number, colors: (i: number) => T.Color, view: T.Camera) {
    view.getWorldDirection(this.look);
    this.eye.setFromMatrixPosition(view.matrixWorld);
    this.light.setRGB(0, 0, 0);
    this.lamps.forEach((l, i) => {
      // They swell slowly one after the other and only lean on the beat: nothing flashes.
      const on = power * (.62 + .3 * Math.sin(time * .55 + i * 1.9) + .16 * hit);
      this.tint.copy(colors(i)).lerp(WHITE, .35);
      this.light.add(this.tint.clone().multiplyScalar(on / this.lamps.length));
      const seen = dazzle(this.to.copy(this.eye).sub(l.at).normalize().dot(l.way), -this.look.dot(l.way));
      this.heads.aim(l.head, l.way, this.tint, on);
      l.core.material.color.copy(this.tint).lerp(WHITE, .6);
      l.core.material.opacity = .25 + 1.1 * seen * on;
      l.halo.material.color.copy(this.tint);
      l.halo.material.opacity = .95 * seen * on;
      l.haze.uniforms.tint.value.copy(this.tint);
      l.haze.uniforms.level.value = .34 * seen * on;
      l.haze.visible = seen * on > .01;
    });
  }
}
const WHITE = new T.Color(0xfff2e2);
