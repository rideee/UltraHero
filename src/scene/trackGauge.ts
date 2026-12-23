import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import gaugeUrl from '../../tools/gems/gauge.glb?url';
import { gaugeFill } from '../game/scoring';
import { HALF } from './trackSurface';

/**
 * Instruments on the left edge of the highway (author 2026-12-23): the crowd meter as a rail with lamps and
 * the multiplier dial beside it. They belong to the scene of the highway, so they follow it in every layout.
 */

/** Colour of the dial for the multipliers ×1–×4; in Ultra it takes the player's Ultra colour. */
const STEP_COLORS = [0x8fa6cc, 0xffb62e, 0x46e36c, 0xb873ff].map((c) => new THREE.Color(c));
const DULL = new THREE.Color(0x4b3f58);
const WARN = new THREE.Color(0xff3a4c);

const RAIL_X = -(HALF + 0.215);
const RAIL_LEN = 2.5;
const RAIL_WIDE = 0.17;
/** Both ends are half circles, drawn longer than they are wide: the board is seen from a low angle. */
const RAIL_CAP = 0.2;
/** The sign covers the near end of the rail, exactly on its axis as the player sees it. */
const BADGE_AT = new THREE.Vector3(RAIL_X, 0.045, 0.03);
const DIAL = { x: -(HALF + 0.56), y: 0.13, z: -1.1, r: 0.225 };

const vertexShader = `varying vec2 at; void main() { at = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`;

let model: Promise<THREE.Mesh> | undefined;
export const loadDial = () => (model ??= new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).loadAsync(gaugeUrl).then((file) => {
  let mesh: THREE.Mesh | undefined;
  file.scene.updateMatrixWorld(true);
  file.scene.traverse((o) => { if ((o as THREE.Mesh).isMesh) mesh = o as THREE.Mesh; });
  if (!mesh) throw new Error('Missing model: gauge');
  // Smooth black material (author 2026-12-23): the picture of the model has silver, scratched edges.
  mesh.material = new THREE.MeshStandardMaterial({ color: 0x0b0c11, metalness: 0.1, roughness: 0.42, envMapIntensity: 0.6, emissive: 0x0a0b10 });
  return mesh;
}));

// Segments of a digit: top, upper right, lower right, bottom, lower left, upper left, middle.
const DIGITS = [0x3f, 0x06, 0x5b, 0x4f, 0x66, 0x6d, 0x7d, 0x07, 0x7f, 0x6f];

/** `4×` in lamps; red channel = lit, green = dark segments. */
function drawNumber(g: CanvasRenderingContext2D, n: number): void {
  const size = g.canvas.width;
  g.globalCompositeOperation = 'source-over';
  g.fillStyle = '#000';
  g.fillRect(0, 0, size, size);
  g.globalCompositeOperation = 'lighter';
  g.lineCap = 'round';
  const text = String(n);
  const tall = size * (text.length > 1 ? 0.54 : 0.7), wide = tall * 0.56, gap = size * 0.1, cross = tall * 0.26;
  let x = (size - (wide * text.length + gap * text.length + cross)) / 2;
  const top = (size - tall) / 2;
  g.lineWidth = tall * 0.135;
  const cut = g.lineWidth * 0.62;
  const line = (on: boolean, x1: number, y1: number, x2: number, y2: number) => {
    g.strokeStyle = on ? '#f00' : '#0f0';
    g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.stroke();
  };
  for (const c of text) {
    const a = x, b = x + wide, m = top + tall / 2, e = top + tall;
    const parts = [[a + cut, top, b - cut, top], [b, top + cut, b, m - cut], [b, m + cut, b, e - cut], [a + cut, e, b - cut, e], [a, m + cut, a, e - cut], [a, top + cut, a, m - cut], [a + cut, m, b - cut, m]];
    parts.forEach(([x1, y1, x2, y2], i) => line(Boolean((DIGITS[Number(c)]! >> i) & 1), x1!, y1!, x2!, y2!));
    x += wide + gap;
  }
  g.lineWidth *= 0.8;
  const y = top + tall - cross;
  line(true, x + cut / 2, y, x + cross, y + cross);
  line(true, x + cross, y, x + cut / 2, y + cross);
}

/** Three people with their hands up: the sign of the crowd meter. */
function crowdSign(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const g = c.getContext('2d')!;
  g.fillStyle = '#000';
  g.fillRect(0, 0, 128, 128);
  const person = (x: number, y: number, s: number, ink: string) => {
    g.fillStyle = g.strokeStyle = ink;
    g.lineCap = g.lineJoin = 'round';
    g.lineWidth = 8 * s;
    g.beginPath(); g.arc(x, y, 10.5 * s, 0, 7); g.fill();
    g.beginPath(); g.moveTo(x - 13 * s, y + 50 * s); g.lineTo(x - 13 * s, y + 24 * s); g.quadraticCurveTo(x, y + 13 * s, x + 13 * s, y + 24 * s); g.lineTo(x + 13 * s, y + 50 * s); g.fill();
    for (const k of [-1, 1]) { g.beginPath(); g.moveTo(x + 12 * k * s, y + 24 * s); g.lineTo(x + 22 * k * s, y + 8 * s); g.lineTo(x + 19 * k * s, y - 16 * s); g.stroke(); }
  };
  person(36, 52, 0.8, '#8c8c8c');
  person(92, 52, 0.8, '#8c8c8c');
  g.save();
  g.shadowColor = '#000';
  g.shadowBlur = 9;
  person(64, 46, 1.08, '#fff');
  person(64, 46, 1.08, '#fff');
  g.restore();
  const map = new THREE.CanvasTexture(c);
  map.anisotropy = 4;
  return map;
}
let sign: THREE.CanvasTexture | undefined;

export class TrackGauge {
  readonly root = new THREE.Group();
  private readonly rail = new THREE.Group();
  private readonly dial = new THREE.Group();
  private readonly badge: THREE.Mesh;
  private readonly glow = { value: new THREE.Color() };
  private readonly joy = { value: 0 };
  private readonly seconds = { value: 0 };
  private readonly level = { value: 0.7 };
  private readonly ring = { fill: { value: 0 }, ink: { value: new THREE.Color() }, ultra: { value: 0 }, bare: { value: 1 }, digits: { value: null as THREE.Texture | null } };
  private readonly number: CanvasRenderingContext2D;
  private readonly numberMap: THREE.CanvasTexture;
  private shown = 0;
  private pop = 0;
  private last = 0;

  constructor() {
    const { glow, joy, seconds, level } = this;
    const strip = new THREE.Mesh(new THREE.PlaneGeometry(RAIL_WIDE, RAIL_LEN), new THREE.ShaderMaterial({
      transparent: true, side: THREE.DoubleSide, uniforms: { glow, joy, seconds, level }, vertexShader,
      fragmentShader: `
        varying vec2 at; uniform vec3 glow; uniform float joy, seconds, level;
        const float LAMPS = 20.;
        void main() {
          float x = at.x * 2. - 1., side = length(vec2(x, max(0., 1. - min(at.y, 1. - at.y) * ${(RAIL_LEN / RAIL_CAP).toFixed(2)})));
          float soft = fwidth(side);
          // Metal frame with a chamfer: light from the upper left.
          vec3 metal = mix(vec3(.018,.022,.04), vec3(.17,.2,.3), smoothstep(-.6, -1., x)) + vec3(.05,.055,.08) * smoothstep(.7, .98, x);
          metal += vec3(.2,.24,.34) * smoothstep(.06, 0., abs(x + .74));
          // A tube of lamps: round in cross-section, with a sharp reflection along it.
          float round = sqrt(max(0., 1. - side * side / .46));
          float cell = fract(at.y * LAMPS), n = floor(at.y * LAMPS) / LAMPS;
          float edge = fwidth(at.y * LAMPS);
          float lamp = smoothstep(.06, .06 + edge, cell) * smoothstep(1., 1. - edge, cell + .06);
          float on = clamp((level - n) * LAMPS, 0., 1.);
          float wave = pow(.5 + .5 * cos(at.y * 9. - seconds * 5.), 6.) * joy;
          vec3 lit = glow * (.22 + .95 * round) * (.62 + .5 * joy + .7 * wave) + vec3(1.) * pow(round, 6.) * (.05 + .16 * joy);
          vec3 off = vec3(.012,.016,.03) + vec3(.03,.036,.06) * round;
          vec3 tube = mix(off, lit, on) * mix(.16, 1., lamp);
          tube += vec3(.55,.62,.75) * smoothstep(.13, .02, abs(x + .3)) * (.1 + .3 * on) * lamp;
          vec3 c = mix(tube, metal, smoothstep(.66 - soft, .66 + soft, side));
          c += glow * joy * .3 * smoothstep(.95, .66, side) * smoothstep(.6, .7, side) * step(n, level);
          gl_FragColor = vec4(c, smoothstep(1., 1. - soft * 1.5, side));
          #include <colorspace_fragment>
        }`,
    }));
    strip.geometry.translate(0, RAIL_LEN / 2, 0);
    strip.rotation.x = -Math.PI / 2;
    strip.renderOrder = 1.3;
    // The outer edge stands higher: the rail leans towards the player like the frame of the board.
    const lean = new THREE.Group();
    lean.rotation.z = -0.45;
    lean.position.set(RAIL_X, 0.045, 0.1);
    lean.add(strip);
    // Light the happy crowd throws on the floor beside the rail.
    const halo = new THREE.Mesh(new THREE.PlaneGeometry(0.62, RAIL_LEN + 0.3), new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { glow, joy, seconds, level }, vertexShader,
      fragmentShader: `
        varying vec2 at; uniform vec3 glow; uniform float joy, seconds, level;
        void main() {
          float x = abs(at.x * 2. - 1.);
          float a = pow(1. - x, 2.2) * smoothstep(0., .08, at.y) * smoothstep(level + .12, level - .1, at.y) * smoothstep(1., .8, at.y);
          gl_FragColor = vec4(glow, a * joy * (.42 + .1 * sin(seconds * 4.)));
          #include <colorspace_fragment>
        }`,
    }));
    halo.rotation.x = -Math.PI / 2;
    halo.position.set(RAIL_X, 0.003, 0.1 - RAIL_LEN / 2);
    halo.renderOrder = 1.1;
    const badge = new THREE.Mesh(new THREE.PlaneGeometry(0.2, 0.2), new THREE.ShaderMaterial({
      transparent: true, uniforms: { glow, joy, picture: { value: (sign ??= crowdSign()) } }, vertexShader,
      fragmentShader: `
        varying vec2 at; uniform vec3 glow; uniform float joy; uniform sampler2D picture;
        void main() {
          vec2 p = at * 2. - 1.; float r = length(p), soft = fwidth(r);
          float light = dot(normalize(p + 1e-4), normalize(vec2(-.6, .8)));
          vec3 rim = vec3(.1,.115,.17) + vec3(.22,.26,.36) * max(0., light) * smoothstep(.76, .96, r);
          vec3 face = vec3(.012,.016,.03) + vec3(.03,.036,.06) * (p.y * .5 + .5) + glow * joy * .12 * (1. - r);
          float ink = texture2D(picture, p * .56 + .5).r;
          face = mix(face, mix(glow * 1.5 + .05, glow + .22, joy), ink);
          vec3 c = mix(face, rim, smoothstep(.8 - soft, .8 + soft, r));
          c += glow * (.25 + joy) * smoothstep(.05, 0., abs(r - .78));
          gl_FragColor = vec4(c, smoothstep(1., 1. - soft * 1.5, r));
          #include <colorspace_fragment>
        }`,
    }));
    badge.renderOrder = 1.5;
    this.badge = badge;
    this.rail.add(halo, lean, badge);

    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 256;
    this.number = canvas.getContext('2d')!;
    this.numberMap = new THREE.CanvasTexture(canvas);
    this.numberMap.anisotropy = 4;
    this.ring.digits.value = this.numberMap;
    const lights = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 2.6), new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, uniforms: { ...this.ring, seconds }, vertexShader,
      fragmentShader: `
        varying vec2 at; uniform vec3 ink; uniform float fill, ultra, bare, seconds; uniform sampler2D digits;
        void main() {
          vec2 p = (at * 2. - 1.) * 1.3; float r = length(p), soft = fwidth(r);
          float turn = fract(atan(p.x, p.y) / 6.2831853 + 1.) * 12., i = floor(turn), f = abs(fract(turn) - .5) * 2.;
          float gap = (1. - f) * r * .2618;
          float seg = smoothstep(.022, .022 + soft, gap) * smoothstep(.665, .665 + soft, r) * smoothstep(.868, .868 - soft, r);
          float on = clamp(fill * 12. - i, 0., 1.);
          float chase = pow(.5 + .5 * cos((turn / 12. - seconds * .7) * 6.2831853), 5.) * ultra;
          float dome = 1. - pow(abs(r - .766) / .11, 2.);
          vec3 c = vec3(.006,.009,.016); float a = max(bare * smoothstep(1., 1. - soft, r), smoothstep(.58, .55, r));
          vec3 lamp = ink * (.42 + .75 * dome + .8 * chase) + vec3(.22) * dome * dome * (.6 + ultra);
          c = mix(c, mix(ink * .05 + vec3(.01,.012,.02), lamp, on), seg); a = max(a, seg);
          float line = smoothstep(.013 + soft, .013, abs(r - .615));
          c = mix(c, ink * .8 + .12, line); a = max(a, line);
          vec2 d = p / 1.06 + .5;
          vec4 n = texture2D(digits, d) * step(abs(d.x - .5), .5) * step(abs(d.y - .5), .5);
          vec4 blur = texture2D(digits, d, 4.) * step(r, .56);
          c += ink * n.g * .045 * (1. - n.r) + ink * blur.r * .45;
          c = mix(c, ink * .75 + .42, n.r);
          // Glow round the dial while Ultra is on.
          float out_ = smoothstep(1.3, .98, r) * smoothstep(.97, 1., r) * ultra;
          c = mix(c, ink, out_); a = max(a, out_ * out_ * (.5 + .2 * sin(seconds * 6.)));
          gl_FragColor = vec4(c, a);
          #include <colorspace_fragment>
        }`,
    }));
    lights.position.z = 0.079;
    lights.renderOrder = 1.6;
    this.dial.position.set(DIAL.x, DIAL.y, DIAL.z);
    this.dial.add(lights);
    this.rail.visible = this.dial.visible = false;
    this.root.add(this.rail, this.dial);
    loadDial().then((mesh) => {
      const disc = mesh.clone();
      mesh.matrixWorld.decompose(disc.position, disc.quaternion, disc.scale);
      disc.renderOrder = 1.55;
      this.dial.add(disc);
      this.ring.bare.value = 0;
    }).catch((error) => console.warn('Ultra Hero: the dial has no 3D frame', error));
  }

  /**
   * @param crowd 0–1, null hides the rail
   * @param multiplier shown number, null hides the dial
   * @param ultra the player's Ultra colour now; `ultraOn` paints the dial with it
   */
  update(crowd: number | null, warn: boolean, multiplier: number | null, combo: number, ultra: THREE.Color, ultraOn: boolean, eye: THREE.Vector3): void {
    const now = performance.now() / 1000;
    const dt = Math.min(0.1, now - this.last);
    this.last = now;
    this.seconds.value = now % 1000;
    this.rail.visible = crowd !== null;
    if (crowd !== null) {
      // Moved only along the line of sight, so it never leaves the bar in any layout or track angle.
      this.badge.position.copy(BADGE_AT).lerp(eye, 0.05);
      this.badge.lookAt(eye);
      const v = Math.min(1, Math.max(0, crowd));
      this.level.value += (v - this.level.value) * Math.min(1, dt * 9);
      const happy = warn ? 0 : THREE.MathUtils.smoothstep(v, 0.45, 0.85);
      this.joy.value += (happy - this.joy.value) * Math.min(1, dt * 4);
      if (warn) this.glow.value.copy(WARN).multiplyScalar(0.55 + 0.45 * Math.sin(now * 11));
      else this.glow.value.copy(DULL).lerp(ultra, 0.12 + 0.88 * this.joy.value);
    }
    this.dial.visible = multiplier !== null;
    if (multiplier === null) return;
    if (multiplier !== this.shown) {
      if (multiplier > this.shown && this.shown) this.pop = 1;
      this.shown = multiplier;
      drawNumber(this.number, multiplier);
      this.numberMap.needsUpdate = true;
    }
    this.pop = Math.max(0, this.pop - dt * 3.2);
    this.dial.scale.setScalar(DIAL.r * (1 + 0.22 * this.pop * this.pop));
    this.dial.lookAt(DIAL.x * 0.55, eye.y, eye.z);
    const { step, fill } = gaugeFill(combo);
    this.ring.fill.value = fill;
    this.ring.ultra.value = ultraOn ? 1 : 0;
    this.ring.ink.value.copy(ultraOn ? ultra : STEP_COLORS[step - 1]!);
  }
}
