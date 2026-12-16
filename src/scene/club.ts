import * as THREE from 'three';
import bassUrl from '../../assets/stage/club/bass.webp';
import crowdBackUrl from '../../assets/stage/club/crowd-back.webp';
import crowdBalconyUrl from '../../assets/stage/club/crowd-balcony.webp';
import crowdFrontUrl from '../../assets/stage/club/crowd-front.webp';
import crowdMidUrl from '../../assets/stage/club/crowd-mid.webp';
import drumsUrl from '../../assets/stage/club/drums.webp';
import guitarUrl from '../../assets/stage/club/guitar.webp';
import stageUrl from '../../assets/stage/club/stage.webp';
import vocalUrl from '../../assets/stage/club/vocal.webp';
import { LANE_COLORS } from './highway';
import type { StageState } from './stage';

/**
 * Scena KLUB (0.4, test): grafiki autora (Gemini + Upscayl) rysowane gładko w rozdzielczości ekranu,
 * pod torem gry. Układ w jednostkach sztuki: środek obszaru 16:9 to (0, 0), obszar 16:9 ma 640×360,
 * tło 32:9 ma 1280×360. Ludzie są osobnymi warstwami i ruszają się w bitach utworu; światło
 * (snopy z reflektorów na kratownicy, ekran LED) rysuje kod, w kolorach nut, w Ultra niebieskie.
 */

const ULTRA = new THREE.Color(0x8ff0ff);
/** Szerokie tło: 1820×512 pikseli grafiki źródłowej = 1280×360 jednostek. */
const SRC_W = 1820;
const SRC_H = 512;
const K = 1280 / SRC_W;
/** Punkt z szerokiej grafiki (piksele źródła) → jednostki sceny. */
const wide = (px: number, py: number): [number, number] => [(px - SRC_W / 2) * K, (SRC_H / 2 - py) * K];
/** Punkt w ułamkach obszaru 16:9 (y od góry) → jednostki sceny. */
const safe = (fx: number, fy: number): [number, number] => [(fx - 0.5) * 640, (0.5 - fy) * 360];

/** Reflektory na kratownicy: soczewki w ułamkach 16:9 (zmierzone na grafice). */
const LAMPS: [number, number][] = [
  [380 / 1344, 128 / 756],
  [557 / 1344, 128 / 756],
  [785 / 1344, 128 / 756],
  [962 / 1344, 128 / 756],
  [330 / 1344, 190 / 756],
  [590 / 1344, 190 / 756],
  [755 / 1344, 190 / 756],
  [1015 / 1344, 190 / 756],
];
/** Ekran LED w ułamkach 16:9. */
const LED = { x0: 455 / 1344, x1: 890 / 1344, y0: 185 / 756, y1: 408 / 756 };

/** Muzycy: arkusz 4×2 klatek, środek i stopy w ułamkach 16:9, jednostki na piksel arkusza. */
const PX = 0.185;
const BAND = [
  { url: guitarUrl, fx: 0.09, feet: 0.745, frames: [0, 1, 2, 3, 4, 5, 6, 7] },
  { url: vocalUrl, fx: 0.205, feet: 0.745, frames: [0, 1, 2, 3, 4, 5, 2, 1] },
  { url: bassUrl, fx: 0.79, feet: 0.745, frames: [0, 1, 2, 3, 4, 5, 6, 7] },
  { url: drumsUrl, fx: 0.905, feet: 0.735, frames: [0, 1, 2, 3, 4, 5, 6, 7] },
];

/** Rzędy publiczności (od tyłu): wysokość i dolna krawędź w jednostkach (y od góry 16:9), jasność. */
const ROWS = [
  { url: crowdBackUrl, h: 62, bottom: 330, shade: 0.5, phase: 0 },
  { url: crowdMidUrl, h: 72, bottom: 353, shade: 0.62, phase: 1 },
  { url: crowdFrontUrl, h: 86, bottom: 386, shade: 0.74, phase: 0 },
  // Tylko na ekranach wyższych niż 16:9 (4:3), żeby pod publicznością nie było pustej podłogi.
  { url: crowdFrontUrl, h: 104, bottom: 436, shade: 0.82, phase: 1 },
];

/** Balkon lewy w pikselach szerokiej grafiki (prawy to odbicie): górna poręcz y = a + b·x, podłoga, słupy. */
const BALCONY = { x1: 415, railA: 98, railB: 0.16, floor: 214, posts: [[78, 104], [270, 294]] as [number, number][] };

const loader = new THREE.TextureLoader();
function texture(url: string): THREE.Texture {
  const t = loader.load(url);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

/** Prostokąt z wycinkiem arkusza; `frame` przestawia UV na klatkę (kolumny × wiersze), `flip` odbija w poziomie. */
class SheetQuad {
  readonly mesh: THREE.Mesh;
  private uv: THREE.BufferAttribute;
  private shown = -1;
  constructor(
    readonly mat: THREE.MeshBasicMaterial,
    w: number,
    h: number,
    private cols: number,
    private rows: number,
    private uSpan = 1,
    private flip = false,
  ) {
    const g = new THREE.PlaneGeometry(w, h);
    this.uv = g.getAttribute('uv') as THREE.BufferAttribute;
    this.mesh = new THREE.Mesh(g, mat);
    this.frame(0);
  }
  frame(i: number): void {
    if (i === this.shown) return;
    this.shown = i;
    const c = i % this.cols;
    const r = Math.floor(i / this.cols);
    let u0 = c / this.cols;
    let u1 = u0 + this.uSpan / this.cols;
    if (this.flip) [u0, u1] = [u1, u0];
    const v1 = 1 - r / this.rows;
    const v0 = v1 - 1 / this.rows;
    // PlaneGeometry: wierzchołki lewo-góra, prawo-góra, lewo-dół, prawo-dół.
    this.uv.setXY(0, u0, v1);
    this.uv.setXY(1, u1, v1);
    this.uv.setXY(2, u0, v0);
    this.uv.setXY(3, u1, v0);
    this.uv.needsUpdate = true;
  }
}

function basic(map: THREE.Texture, shade = 1): THREE.MeshBasicMaterial {
  const m = new THREE.MeshBasicMaterial({ map, transparent: true, depthTest: false, depthWrite: false });
  m.color.setScalar(shade);
  return m;
}

const GLOW_VERTEX = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }`;

function additive(fragment: string, uniforms: Record<string, THREE.IUniform>): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms,
    vertexShader: GLOW_VERTEX,
    fragmentShader: fragment,
    transparent: true,
    depthTest: false,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
}

/** Snop światła: trapez od soczewki w dół; jasność gaśnie z odległością i ku brzegom. */
const BEAM_FRAG = /* glsl */ `
  uniform vec3 color;
  uniform float opacity;
  varying vec2 vUv;
  void main() {
    float across = 1.0 - abs(vUv.x * 2.0 - 1.0);
    float a = pow(across, 1.6) * pow(1.0 - vUv.y, 1.4) * opacity;
    gl_FragColor = vec4(color * a, 1.0);
    #include <colorspace_fragment>
  }`;

/** Poświata soczewki: miękkie koło. */
const GLOW_FRAG = /* glsl */ `
  uniform vec3 color;
  uniform float opacity;
  varying vec2 vUv;
  void main() {
    float d = length(vUv - 0.5) * 2.0;
    float a = (pow(max(0.0, 1.0 - d), 2.2) + 0.6 * pow(max(0.0, 1.0 - d * 3.0), 2.0)) * opacity;
    gl_FragColor = vec4(color * a, 1.0);
    #include <colorspace_fragment>
  }`;

/** Ekran LED: słupki jak korektor w rytm muzyki, przez siatkę diod. */
const LED_FRAG = /* glsl */ `
  uniform float time;
  uniform float pulse;
  uniform float energy;
  uniform vec3 colA;
  uniform vec3 colB;
  varying vec2 vUv;
  void main() {
    vec2 grid = vec2(110.0, 56.0);
    vec2 cell = fract(vUv * grid) - 0.5;
    float dotMask = smoothstep(0.5, 0.25, length(cell));
    float col = floor(vUv.x * 22.0);
    float h = 0.15 + (0.35 + 0.45 * energy) * (0.5 + 0.5 * sin(col * 1.7 + time * 2.1)) * (0.75 + 0.35 * pulse);
    float lit = step(vUv.y, h);
    float edge = smoothstep(0.0, 0.04, vUv.x) * smoothstep(1.0, 0.96, vUv.x);
    vec3 c = mix(colA, colB, vUv.y / max(h, 0.01)) * lit + colA * 0.06;
    gl_FragColor = vec4(c * dotMask * edge * (0.45 + 0.4 * pulse), 1.0);
    #include <colorspace_fragment>
  }`;

interface Lamp {
  beam: THREE.Mesh;
  glow: THREE.Mesh;
  beamMat: THREE.ShaderMaterial;
  glowMat: THREE.ShaderMaterial;
  base: number;
}

export class ClubStage {
  readonly scene = new THREE.Scene();
  readonly camera = new THREE.OrthographicCamera(-320, 320, 180, -180, -10, 10);
  private built = false;
  private w = 0;
  private h = 0;
  private band: { quad: SheetQuad; frames: number[]; baseY: number }[] = [];
  private rows: { quads: SheetQuad[]; tileW: number; baseY: number; phase: number; mat: THREE.MeshBasicMaterial; shade: number }[] = [];
  private balcony: SheetQuad[] = [];
  private lamps: Lamp[] = [];
  private led!: THREE.ShaderMaterial;
  private strobe = 0;
  private jump = 0;
  private celebrateUntil = 0;
  private time = 0;

  /** Grafiki ładujemy dopiero przy pierwszym użyciu (kilka MB), żeby nie obciążać innych teł. */
  private build(): void {
    this.built = true;
    const s = this.scene;
    s.background = new THREE.Color(0x0e0f13);
    let order = 0;
    const add = (m: THREE.Mesh): THREE.Mesh => {
      m.renderOrder = order++;
      s.add(m);
      return m;
    };

    // Tło 32:9; nad i pod nim (ekrany 4:3) kolory jego brzegów.
    const bg = texture(stageUrl);
    add(new THREE.Mesh(new THREE.PlaneGeometry(1280, 360), basic(bg)));
    const bottomFill = add(new THREE.Mesh(new THREE.PlaneGeometry(1400, 80), new THREE.MeshBasicMaterial({ color: 0x1e1e23, depthTest: false })));
    bottomFill.position.y = -180 - 40;
    // Nad tłem (ekrany 4:3): górny skraj grafiki rozciągnięty w górę, żeby dach nie kończył się kreską.
    const topGeo = new THREE.PlaneGeometry(1280, 70);
    const topUv = topGeo.getAttribute('uv') as THREE.BufferAttribute;
    for (let i = 0; i < topUv.count; i++) topUv.setY(i, topUv.getY(i) > 0.5 ? 0.999 : 0.975);
    const topFill = add(new THREE.Mesh(topGeo, new THREE.MeshBasicMaterial({ map: bg, depthTest: false, color: 0x9a9a9a })));
    topFill.position.y = 180 + 35;

    // Ekran LED.
    this.led = additive(LED_FRAG, {
      time: { value: 0 },
      pulse: { value: 0 },
      energy: { value: 0.5 },
      colA: { value: new THREE.Color(0x6b3cff) },
      colB: { value: new THREE.Color(0xff7a2e) },
    });
    const [lx0, ly0] = safe(LED.x0, LED.y0);
    const [lx1, ly1] = safe(LED.x1, LED.y1);
    const led = add(new THREE.Mesh(new THREE.PlaneGeometry(lx1 - lx0, ly0 - ly1), this.led));
    led.position.set((lx0 + lx1) / 2, (ly0 + ly1) / 2, 0);

    // Publiczność na balkonach (tylko szerokie ekrany): za poręczą, którą dorysowujemy z tła na wierzchu.
    const balTex = texture(crowdBalconyUrl);
    const balMat = basic(balTex, 0.42);
    const stripAspect = 3285 / 284;
    for (const side of [-1, 1]) {
      const h = 30;
      const w = BALCONY.x1 * K;
      const q = new SheetQuad(balMat, w, h, 1, 4, w / (h * stripAspect), side > 0);
      // Pochylenie wzdłuż poręczy (perspektywa balkonu).
      const pos = q.mesh.geometry.getAttribute('position') as THREE.BufferAttribute;
      const midX = BALCONY.x1 / 2;
      const railMid = BALCONY.railA + BALCONY.railB * midX;
      for (let i = 0; i < pos.count; i++) pos.setY(i, pos.getY(i) + side * BALCONY.railB * pos.getX(i));
      pos.needsUpdate = true;
      const [cx, cy] = wide(side < 0 ? midX : SRC_W - midX, railMid + 12);
      q.mesh.position.set(cx, cy + h / 2, 0);
      add(q.mesh);
      this.balcony.push(q);
    }
    // Poręcz i słupy balkonów z tła na wierzchu publiczności.
    const railMat = new THREE.MeshBasicMaterial({ map: bg, depthTest: false, depthWrite: false });
    const railGeo = new THREE.BufferGeometry();
    const verts: number[] = [];
    const uvs: number[] = [];
    const quad = (pts: [number, number][]) => {
      for (const i of [0, 1, 2, 0, 2, 3]) {
        const [px, py] = pts[i];
        const [x, y] = wide(px, py);
        verts.push(x, y, 0);
        uvs.push(px / SRC_W, 1 - py / SRC_H);
      }
    };
    for (const mirror of [false, true]) {
      const X = (px: number) => (mirror ? SRC_W - px : px);
      const rail = (px: number) => BALCONY.railA + BALCONY.railB * px;
      const pts: [number, number][] = [
        [X(0), rail(0)],
        [X(BALCONY.x1), rail(BALCONY.x1)],
        [X(BALCONY.x1), BALCONY.floor],
        [X(0), BALCONY.floor],
      ];
      quad(mirror ? [pts[1], pts[0], pts[3], pts[2]] : pts);
      for (const [a, b] of BALCONY.posts) {
        const p: [number, number][] = [
          [X(a), 0],
          [X(b), 0],
          [X(b), BALCONY.floor],
          [X(a), BALCONY.floor],
        ];
        quad(mirror ? [p[1], p[0], p[3], p[2]] : p);
      }
    }
    railGeo.setAttribute('position', new THREE.Float32BufferAttribute(verts, 3));
    railGeo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    add(new THREE.Mesh(railGeo, railMat));

    // Muzycy.
    for (const m of BAND) {
      const tex = texture(m.url);
      const mat = basic(tex, 0.88);
      const q = new SheetQuad(mat, 1, 1, 4, 2);
      tex.onUpdate = () => {
        const img = tex.image as HTMLImageElement;
        const w = (img.width / 4) * PX;
        const h = (img.height / 2) * PX;
        q.mesh.scale.set(w, h, 1);
        const [x, y] = safe(m.fx, m.feet);
        q.mesh.position.set(x, y + h / 2, 0);
        tex.onUpdate = null;
      };
      q.mesh.scale.set(0.001, 0.001, 1);
      add(q.mesh);
      this.band.push({ quad: q, frames: m.frames, baseY: 0 });
    }

    // Snopy z reflektorów (przed sceną i muzykami, za publicznością).
    LAMPS.forEach(([fx, fy], i) => {
      const color = new THREE.Color(LANE_COLORS[i % LANE_COLORS.length]);
      const beamMat = additive(BEAM_FRAG, { color: { value: color.clone() }, opacity: { value: 0.2 } });
      const len = 300;
      const g = new THREE.BufferGeometry();
      const top = 4;
      const bot = 70;
      g.setAttribute('position', new THREE.Float32BufferAttribute([-top, 0, 0, top, 0, 0, bot, -len, 0, -bot, -len, 0], 3));
      g.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 1, 0, 1, 1, 0, 1], 2));
      g.setIndex([0, 2, 1, 0, 3, 2]);
      const beam = add(new THREE.Mesh(g, beamMat));
      const [x, y] = safe(fx, fy);
      beam.position.set(x, y, 0);
      this.lamps.push({ beam, glow: beam, beamMat, glowMat: beamMat, base: i });
    });
    this.lamps.forEach((l, i) => {
      const glowMat = additive(GLOW_FRAG, { color: { value: new THREE.Color() }, opacity: { value: 0.6 } });
      const glow = add(new THREE.Mesh(new THREE.PlaneGeometry(26, 26), glowMat));
      glow.position.copy(l.beam.position);
      l.glow = glow;
      l.glowMat = glowMat;
      l.base = i;
    });

    // Publiczność w rzędach, kafle naprzemiennie odbite (bez widocznego szwu).
    for (const r of ROWS) {
      const tex = texture(r.url);
      const mat = basic(tex, r.shade);
      const aspect = r.url === crowdBackUrl ? 3285 / 279 : r.url === crowdMidUrl ? 3285 / 295 : 3285 / 311;
      const tileW = r.h * aspect;
      const quads: SheetQuad[] = [];
      for (let i = 0; i < 4; i++) {
        const q = new SheetQuad(mat, tileW, r.h, 1, 4, 1, i % 2 === 1);
        add(q.mesh);
        quads.push(q);
      }
      this.rows.push({ quads, tileW, baseY: 180 - r.bottom + r.h / 2, phase: r.phase, mat, shade: r.shade });
    }
  }

  /** Rozmiar obrazu w jednostkach sztuki (jak bufor pikselowy: 640–1280 × 360–480). */
  resize(renderW: number, renderH: number): void {
    if (renderW === this.w && renderH === this.h) return;
    this.w = renderW;
    this.h = renderH;
    Object.assign(this.camera, { left: -renderW / 2, right: renderW / 2, top: renderH / 2, bottom: -renderH / 2 });
    this.camera.updateProjectionMatrix();
    for (const r of this.rows) {
      const n = Math.ceil(renderW / r.tileW) + 1;
      const start = -(n * r.tileW) / 2 + r.tileW / 2;
      r.quads.forEach((q, i) => {
        q.mesh.visible = i < n;
        q.mesh.position.x = start + i * r.tileW;
      });
    }
  }

  ultraBurst(): void {
    this.strobe = 1;
    this.jump = 1;
  }

  cheer(): void {
    this.jump = Math.max(this.jump, 0.7);
  }

  celebrate(seconds: number): void {
    this.celebrateUntil = this.time + seconds;
  }

  update(t: number, dt: number, st: StageState, renderW: number, renderH: number): void {
    if (!this.built) this.build();
    this.resize(renderW, renderH);
    this.time = t;
    const beat = st.beat;
    const whole = Math.floor(beat);
    const frac = beat - whole;
    const pulse = Math.exp(-frac * 5) * (0.35 + st.energy * 0.65);
    this.strobe = Math.max(0, this.strobe - dt * 2.2);
    this.jump = Math.max(0, this.jump - dt * 0.5);
    const hype = Math.min(1, st.energy + this.jump + (t < this.celebrateUntil ? 0.6 : 0));

    // Muzycy: 2 klatki na bit, pętla 4 bity.
    const step = Math.floor(beat * 2);
    for (const m of this.band) m.quad.frame(m.frames[((step % 8) + 8) % 8]);

    // Publiczność: para klatek zależna od zapału, zmiana co bit; sąsiednie kafle w przeciwnej fazie.
    const pair = hype < 0.35 ? [0, 1] : hype < 0.7 ? [1, 2] : [2, 3];
    const hop = Math.max(0, 1 - frac * 3) * hype * 3;
    for (const r of this.rows) {
      r.quads.forEach((q, i) => {
        q.frame(pair[(whole + i + r.phase) & 1]);
        q.mesh.position.y = r.baseY + ((i + r.phase + whole) & 1 ? hop : hop * 0.4);
      });
      r.mat.color.setScalar(r.shade * (0.9 + pulse * 0.25 + this.strobe * 0.6));
    }
    this.balcony.forEach((q, i) => q.frame(pair[(whole + i) & 1]));

    // Światła: wahają się wolno, błyskają na zmianę na bity; w Ultra niebieskie i szybsze.
    const sweep = st.ultra ? 1.7 : 1;
    for (const l of this.lamps) {
      const i = l.base;
      l.beam.rotation.z = Math.sin(t * 0.55 * sweep + i * 1.3) * (st.ultra ? 0.55 : 0.38);
      const c = (l.beamMat.uniforms.color.value as THREE.Color).setHex(LANE_COLORS[i % LANE_COLORS.length]).lerp(ULTRA, st.ultra ? 0.8 : 0);
      (l.glowMat.uniforms.color.value as THREE.Color).copy(c).lerp(new THREE.Color(1, 1, 1), 0.35);
      const own = (whole + i) % 2 === 0 ? pulse : pulse * 0.35;
      l.beamMat.uniforms.opacity.value = 0.1 + own * 0.22 + this.strobe * 0.35;
      l.glowMat.uniforms.opacity.value = 0.35 + own * 0.6 + this.strobe * 0.5;
    }

    const u = this.led.uniforms;
    u.time.value = t;
    u.pulse.value = pulse + this.strobe;
    u.energy.value = hype;
    (u.colA.value as THREE.Color).setHex(st.ultra ? 0x2a7dff : 0x6b3cff);
    (u.colB.value as THREE.Color).setHex(st.ultra ? 0x8ff0ff : 0xff7a2e);
  }
}
