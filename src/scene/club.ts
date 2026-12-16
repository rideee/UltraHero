import * as THREE from 'three';
import bassUrl from '../../assets/stage/club/bass.webp';
import crowdBackUrl from '../../assets/stage/club/crowd-back.webp';
import crowdFrontUrl from '../../assets/stage/club/crowd-front.webp';
import crowdMidUrl from '../../assets/stage/club/crowd-mid.webp';
import drumsUrl from '../../assets/stage/club/drums.webp';
import guitarUrl from '../../assets/stage/club/guitar.webp';
import stageUrl from '../../assets/stage/club/stage.webp';
import vocalRigMeta from '../../assets/stage/club/vocal-rig.json';
import vocalRigUrl from '../../assets/stage/club/vocal-rig.webp';
import { LANE_COLORS } from './highway';
import type { StageState } from './stage';

/**
 * Scena KLUB (0.4, test): grafiki autora (Gemini + Upscayl) rysowane gładko w rozdzielczości ekranu,
 * pod torem gry. Układ w jednostkach sztuki: środek obszaru 16:9 to (0, 0), obszar 16:9 ma 640×360,
 * tło 32:9 ma 1280×360. Ludzie są osobnymi warstwami i ruszają się w bitach utworu; światło
 * (snopy z reflektorów na kratownicy, ekran LED) rysuje kod, w kolorach nut, w Ultra niebieskie.
 */

/** Kolor snopów w Ultra (autor: reflektory na niebiesko) i lekkie zabarwienie całej sceny. */
const ULTRA = new THREE.Color(0x4a9cff);
const ULTRA_TINT = new THREE.Color(0.8, 0.9, 1.12);
const ULTRA_WASH = 0x1f5cff;
const WHITE = new THREE.Color(1, 1, 1);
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

/**
 * Muzycy: arkusze z Gemini (od 0.3.44 na przezroczystym tle, 24–32 klatki), środek i stopy w ułamkach 16:9,
 * `h` = wysokość komórki w jednostkach. Animacja liczy się w bitach utworu: cała pętla trwa `LOOP_BEATS`
 * bitów, więc w szybkim utworze muzycy ruszają się szybciej, w wolnym wolniej (prośba autora).
 */
const LOOP_BEATS = 8;
const BAND = [
  { url: guitarUrl, cols: 8, rows: 4, h: 94, fx: 0.09, feet: 0.745, sway: 0.03, solo: true },
  { url: vocalRigUrl, cols: 6, rows: 4, h: 97, fx: 0.212, feet: 0.745, sway: 0, rig: true },
  { url: bassUrl, cols: 6, rows: 4, h: 94, fx: 0.819, feet: 0.745, sway: -0.025 },
  { url: drumsUrl, cols: 6, rows: 4, h: 86, fx: 0.905, feet: 0.735, sway: 0 },
];

/**
 * Pusta scena (autor 2026-12-16, 0.3.52, domyślne tło PUSTA SCENA): bez publiczności, z zespołu zostaje tylko
 * gitarzysta z czarną gitarą (`solo`, autor: wygląda najlepiej; od 0.3.53, w 0.3.52 omyłkowo basista), przestawiony na miejsce wokalisty; lampy i ekran LED bez zmian.
 */
const SOLO_FX = 0.212;

/** Rzędy publiczności (od tyłu): wysokość i dolna krawędź w jednostkach (y od góry 16:9), jasność. */
const ROWS = [
  { url: crowdBackUrl, h: 76, bottom: 332, shade: 0.5, phase: 0 },
  { url: crowdMidUrl, h: 88, bottom: 360, shade: 0.62, phase: 1 },
  { url: crowdFrontUrl, h: 112, bottom: 402, shade: 0.74, phase: 0 },
  // Tylko na ekranach wyższych niż 16:9 (4:3), żeby pod publicznością nie było pustej podłogi.
  { url: crowdFrontUrl, h: 128, bottom: 456, shade: 0.82, phase: 1 },
];
/** Publiczność: 5 klatek (spokój, część rąk, ręce w górze, skok, powrót), proporcje klatki arkusza. */
const CROWD_FRAMES = 5;
const CROWD_ASPECT = 2957 / 333;

const loader = new THREE.TextureLoader();
function texture(url: string): THREE.Texture {
  const t = loader.load(url);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

/**
 * Przezroczysty margines wokół każdej klatki w arkuszach (px, `GUTTER` w `tools/club_assets.py`; publiczność
 * tylko w pionie). Autor 2026-12-16: bez niego dół klatki powyżej przenikał na górną krawędź następnej
 * (cienka ciemna linia nad sprite'ami).
 */
const GUTTER = 8;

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
    private gutterX = true,
  ) {
    const g = new THREE.PlaneGeometry(w, h);
    this.uv = g.getAttribute('uv') as THREE.BufferAttribute;
    this.mesh = new THREE.Mesh(g, mat);
    this.frame(0);
  }
  frame(i: number): void {
    // Margines liczony z rozmiaru obrazu: póki tekstura się nie wczytała, klatka nie jest zapamiętana.
    const img = this.mat.map?.image as { width: number; height: number } | undefined;
    if (i === this.shown && img?.width) return;
    this.shown = img?.width ? i : -1;
    const cw = img?.width ? img.width / this.cols : 0;
    const ch = img?.height ? img.height / this.rows : 0;
    const gu = this.gutterX && cw ? GUTTER / cw : 0;
    const gv = ch ? GUTTER / ch : 0;
    const c = i % this.cols;
    const r = Math.floor(i / this.cols);
    let u0 = (c + gu) / this.cols;
    let u1 = u0 + (this.uSpan - 2 * gu * this.uSpan) / this.cols;
    if (this.flip) [u0, u1] = [u1, u0];
    const v1 = 1 - (r + gv) / this.rows;
    const v0 = v1 - (1 - 2 * gv) / this.rows;
    // PlaneGeometry: wierzchołki lewo-góra, prawo-góra, lewo-dół, prawo-dół.
    this.uv.setXY(0, u0, v1);
    this.uv.setXY(1, u1, v1);
    this.uv.setXY(2, u0, v0);
    this.uv.setXY(3, u1, v0);
    this.uv.needsUpdate = true;
  }
}

/**
 * Płynne przejście między klatkami: dwie warstwy, na dolnej klatka bieżąca, na górnej następna.
 * W pierwszej połowie przejścia następna pojawia się na wierzchu, w drugiej znika bieżąca pod nią,
 * więc postać nie prześwituje, a ręce i głowa przechodzą między pozami bez przeskoku.
 */
class FadeSheet {
  readonly group = new THREE.Group();
  readonly a: SheetQuad;
  readonly b: SheetQuad;
  constructor(
    readonly matA: THREE.MeshBasicMaterial,
    readonly matB: THREE.MeshBasicMaterial,
    w: number,
    h: number,
    cols: number,
    rows: number,
    uSpan = 1,
    flip = false,
    gutterX = true,
  ) {
    this.a = new SheetQuad(matA, w, h, cols, rows, uSpan, flip, gutterX);
    this.b = new SheetQuad(matB, w, h, cols, rows, uSpan, flip, gutterX);
    this.group.add(this.a.mesh, this.b.mesh);
  }
  show(from: number, to: number): void {
    this.a.frame(from);
    this.b.frame(to);
  }
}

type RigPart = { cell: number[]; atlas: number[] };
const RIG = vocalRigMeta as { body: RigPart; head: RigPart; upper: RigPart; fore: RigPart; size: number[]; cellSize: number[]; neck: number[]; shoulder: number[]; elbow: number[]; hip: number; knee: number };

/**
 * Wokalista na szkielecie (autor 2026-12-16, 0.3.51): jedna klatka pocięta na części w `tools/club_assets.py`
 * (`vocal-rig.webp` + `vocal-rig.json`, współrzędne w pikselach komórki, y w dół). Ciało to siatka z pasami
 * w poziomie: nad biodrami opada na bit (ugięte kolana, przejście do kolan) i lekko się przechyla (ścinanie, bez
 * szwów); głowa kiwa się wokół szyi; wolna ręka (ramię + przedramię z dłonią) buja się i w drugiej połowie
 * pętli 8 bitów gestykuluje do publiczności. Grupa ma odwróconą oś y, więc materiał jest dwustronny.
 */
class VocalRig {
  readonly group = new THREE.Group();
  readonly mat: THREE.MeshBasicMaterial;
  private body: THREE.BufferAttribute;
  private bodyBase: Float32Array;
  private head = new THREE.Group();
  private shoulder = new THREE.Group();
  private elbow = new THREE.Group();

  constructor(tex: THREE.Texture) {
    this.mat = basic(tex, 0.88);
    this.mat.side = THREE.DoubleSide;
    const body = this.part(RIG.body, 0, 0, 40);
    this.group.add(body);
    this.body = body.geometry.getAttribute('position') as THREE.BufferAttribute;
    this.bodyBase = Float32Array.from(this.body.array as Float32Array);
    // Kolejność dodawania = kolejność rysowania: ciało, głowa, przedramię, ramię.
    this.head.add(this.part(RIG.head, RIG.neck[0], RIG.neck[1]));
    this.elbow.add(this.part(RIG.fore, RIG.elbow[0], RIG.elbow[1]));
    this.shoulder.add(this.part(RIG.upper, RIG.shoulder[0], RIG.shoulder[1]));
    this.elbow.position.set(RIG.elbow[0] - RIG.shoulder[0], RIG.elbow[1] - RIG.shoulder[1], 0);
    this.shoulder.add(this.elbow);
    this.group.add(this.head, this.shoulder);
  }

  /** Prostokąt części z UV z atlasu; (px, py) = punkt obrotu w komórce, siatka liczona względem niego. */
  private part(p: RigPart, px: number, py: number, rows = 1): THREE.Mesh {
    const [cx, cy, w, h] = p.cell;
    const [ax, ay] = p.atlas;
    const g = new THREE.PlaneGeometry(w, h, 1, rows);
    const pos = g.getAttribute('position') as THREE.BufferAttribute;
    const uv = g.getAttribute('uv') as THREE.BufferAttribute;
    for (let i = 0; i < pos.count; i++) {
      // Oś y grupy rośnie w dół (jak w obrazku): lokalne y = y obrazka.
      const lx = pos.getX(i) + w / 2;
      const ly = h / 2 - pos.getY(i);
      pos.setXY(i, cx + lx - px, cy + ly - py);
      uv.setXY(i, (ax + lx) / RIG.size[0], 1 - (ay + ly) / RIG.size[1]);
    }
    return new THREE.Mesh(g, this.mat);
  }

  /** Odkształcenie ciała: punkt komórki → położenie (opadanie nad biodrami, przechył). */
  private warp(x: number, y: number, bounce: number, lean: number): [number, number] {
    const t = THREE.MathUtils.clamp((RIG.knee - y) / (RIG.knee - RIG.hip), 0, 1);
    return [x + Math.tan(lean) * Math.max(0, RIG.hip - y), y + bounce * t];
  }

  update(beat: number, hype: number): void {
    const p = beat - Math.floor(beat);
    const loop = ((beat % 8) + 8) % 8;
    const amp = 0.5 + hype * 0.7;
    const down = (0.5 + 0.5 * Math.cos(2 * Math.PI * p)) ** 2;
    const bounce = 3.3 * down * amp;
    const lean = THREE.MathUtils.degToRad(1.6 * Math.sin((2 * Math.PI * beat) / 4));
    const arr = this.body.array as Float32Array;
    for (let i = 0; i < arr.length; i += 3) {
      const [x, y] = this.warp(this.bodyBase[i], this.bodyBase[i + 1], bounce, lean);
      arr[i] = x;
      arr[i + 1] = y;
    }
    this.body.needsUpdate = true;
    // Głowa: przechył co 2 bity i kiwnięcie na bit, z lekkim opóźnieniem.
    const nod = (0.5 + 0.5 * Math.cos(2 * Math.PI * (p - 0.1))) ** 2;
    const [nx, ny] = this.warp(RIG.neck[0], RIG.neck[1], bounce, lean);
    this.head.position.set(nx, ny + 1.6 * nod * amp, 0);
    this.head.rotation.z = THREE.MathUtils.degToRad(2.2 * Math.sin(Math.PI * beat + 0.6) + 1.2 * nod * amp) + lean * 0.6;
    // Ręka: wahanie, w bitach 4–7 pętli gest (ramię na bok, przedramię w górę) z pompowaniem na bit.
    const g = THREE.MathUtils.smoothstep(loop, 3.6, 4.2) * (1 - THREE.MathUtils.smoothstep(loop, 7.2, 7.8));
    const pump = g * (0.5 + 0.5 * Math.cos(2 * Math.PI * p)) ** 1.5;
    const [sx, sy] = this.warp(RIG.shoulder[0], RIG.shoulder[1], bounce, lean);
    this.shoulder.position.set(sx, sy, 0);
    this.shoulder.rotation.z = THREE.MathUtils.degToRad(3 * Math.sin(Math.PI * beat) + g * 17 + pump * 5 * amp) + lean;
    this.elbow.rotation.z = THREE.MathUtils.degToRad(2 * Math.sin(Math.PI * beat - 0.5) + g * 30 + pump * 16 * amp);
  }
}

/** Krycie warstw przejścia dla postępu `p` (0–1) jednego kroku animacji: [bieżąca, następna]. */
function fadeMix(p: number): [number, number] {
  const f = THREE.MathUtils.smoothstep(p, 0.5, 1);
  return [Math.min(1, 2 * (1 - f)), Math.min(1, 2 * f)];
}

function basic(map: THREE.Texture | null, shade = 1): THREE.MeshBasicMaterial {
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
  private band: { fade: FadeSheet | null; rig: VocalRig | null; pivot: THREE.Group; count: number; sway: number; feet: number; fx: number; solo: boolean }[] = [];
  private tinted: { mat: THREE.MeshBasicMaterial; shade: number }[] = [];
  private wash!: THREE.MeshBasicMaterial;
  private ultraMix = 0;
  private rows: { tiles: FadeSheet[]; tileW: number; baseY: number; phase: number; matA: THREE.MeshBasicMaterial; matB: THREE.MeshBasicMaterial; shade: number }[] = [];
  private lamps: Lamp[] = [];
  private led!: THREE.ShaderMaterial;
  private screen!: THREE.Mesh;
  private screenMat!: THREE.MeshBasicMaterial;
  private ledAspect = 2;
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
    const add = <T extends THREE.Object3D>(m: T): T => {
      m.renderOrder = order++;
      m.traverse((c) => (c.renderOrder = order++));
      s.add(m);
      return m;
    };

    // Tło 32:9; nad i pod nim (ekrany 4:3) kolory jego brzegów.
    const bg = texture(stageUrl);
    const bgMat = basic(bg);
    this.tinted.push({ mat: bgMat, shade: 1 });
    add(new THREE.Mesh(new THREE.PlaneGeometry(1280, 360), bgMat));
    const bottomFill = add(new THREE.Mesh(new THREE.PlaneGeometry(1400, 80), new THREE.MeshBasicMaterial({ color: 0x1e1e23, depthTest: false })));
    bottomFill.position.y = -180 - 40;
    // Nad tłem (ekrany 4:3): górny skraj grafiki rozciągnięty w górę, żeby dach nie kończył się kreską.
    const topGeo = new THREE.PlaneGeometry(1280, 70);
    const topUv = topGeo.getAttribute('uv') as THREE.BufferAttribute;
    for (let i = 0; i < topUv.count; i++) topUv.setY(i, topUv.getY(i) > 0.5 ? 0.999 : 0.975);
    const topMat = new THREE.MeshBasicMaterial({ map: bg, depthTest: false });
    this.tinted.push({ mat: topMat, shade: 0.6 });
    const topFill = add(new THREE.Mesh(topGeo, topMat));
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
    // Teledysk utworu na ekranie LED (0.3.48), przykrywa wizualizację, gdy jest.
    this.ledAspect = (lx1 - lx0) / (ly0 - ly1);
    this.screenMat = basic(null, 0.9);
    this.tinted.push({ mat: this.screenMat, shade: 0.9 });
    this.screen = add(new THREE.Mesh(new THREE.PlaneGeometry(lx1 - lx0, ly0 - ly1), this.screenMat));
    this.screen.position.copy(led.position);
    this.screen.visible = false;

    // Muzycy: punkt obrotu przy stopach (kołysanie), w środku dwie warstwy przejścia.
    for (const m of BAND) {
      const tex = texture(m.url);
      const [x, y] = safe(m.fx, m.feet);
      if ('rig' in m) {
        // Wokalista na szkielecie: komórka (y w dół) ustawiona tak jak klatka arkusza, stopy w punkcie obrotu.
        const rig = new VocalRig(tex);
        this.tinted.push({ mat: rig.mat, shade: 0.88 });
        const pivot = new THREE.Group();
        const s = m.h / RIG.cellSize[1];
        rig.group.scale.set(s, -s, 1);
        rig.group.position.set((-RIG.cellSize[0] * s) / 2, m.h, 0);
        pivot.add(rig.group);
        pivot.position.set(x, y, 0);
        add(pivot);
        this.band.push({ fade: null, rig, pivot, count: 1, sway: 0, feet: y, fx: m.fx, solo: false });
        continue;
      }
      const fade = new FadeSheet(basic(tex, 0.88), basic(tex, 0.88), 1, 1, m.cols, m.rows);
      this.tinted.push({ mat: fade.matA, shade: 0.88 }, { mat: fade.matB, shade: 0.88 });
      const pivot = new THREE.Group();
      pivot.add(fade.group);
      pivot.position.set(x, y, 0);
      fade.group.scale.set(0.001, 0.001, 1);
      tex.onUpdate = () => {
        const img = tex.image as HTMLImageElement;
        const h = m.h;
        const w = (h * (img.width / m.cols - 2 * GUTTER)) / (img.height / m.rows - 2 * GUTTER);
        fade.group.scale.set(w, h, 1);
        fade.group.position.y = h / 2;
        tex.onUpdate = null;
      };
      add(pivot);
      this.band.push({ fade, rig: null, pivot, count: m.cols * m.rows, sway: m.sway, feet: y, fx: m.fx, solo: 'solo' in m });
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
      const matA = basic(tex, r.shade);
      const matB = basic(tex, r.shade);
      const tileW = r.h * CROWD_ASPECT;
      const tiles: FadeSheet[] = [];
      for (let i = 0; i < 4; i++) {
        const q = new FadeSheet(matA, matB, tileW, r.h, 1, CROWD_FRAMES, 1, i % 2 === 1, false);
        add(q.group);
        tiles.push(q);
      }
      this.rows.push({ tiles, tileW, baseY: 180 - r.bottom + r.h / 2, phase: r.phase, matA, matB, shade: r.shade });
    }

    // Ultra: lekko niebieska poświata na całej scenie (prośba autora), na wierzchu, addytywnie.
    this.wash = new THREE.MeshBasicMaterial({
      color: ULTRA_WASH,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthTest: false,
      depthWrite: false,
    });
    add(new THREE.Mesh(new THREE.PlaneGeometry(1400, 520), this.wash));
  }

  /** Kolor materiału: jasność `v`, w Ultra przesunięta w stronę niebieskiego. */
  private tint(mat: THREE.MeshBasicMaterial, v: number): void {
    const u = this.ultraMix;
    mat.color.setRGB(v * (1 + (ULTRA_TINT.r - 1) * u), v * (1 + (ULTRA_TINT.g - 1) * u), v * (1 + (ULTRA_TINT.b - 1) * u));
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
      r.tiles.forEach((q, i) => {
        q.group.position.x = start + i * r.tileW;
      });
    }
    this.applyEmpty();
  }

  /** Teledysk na ekranie LED (null = wizualizacja); obraz przycięty do proporcji ekranu. */
  setVideo(tex: THREE.Texture | null, aspect: number): void {
    if (!this.built) return;
    this.screen.visible = !!tex;
    if (!tex) return;
    if (this.screenMat.map !== tex) {
      this.screenMat.map = tex;
      this.screenMat.needsUpdate = true;
    }
    const sx = Math.min(1, this.ledAspect / aspect);
    const sy = Math.min(1, aspect / this.ledAspect);
    tex.repeat.set(sx, sy);
    tex.offset.set((1 - sx) / 2, (1 - sy) / 2);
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

  /** Pusta scena: chowa publiczność i muzyków poza basistą, basistę stawia na miejscu wokalisty. */
  setEmpty(empty: boolean): void {
    if (empty === this.empty) return;
    this.empty = empty;
    this.applyEmpty();
  }
  /** Scena buduje się leniwie (pierwsza klatka), a `resize` przestawia kafle: oba wołają to ponownie. */
  private applyEmpty(): void {
    const empty = this.empty;
    for (const m of this.band) {
      m.pivot.visible = !empty || m.solo;
      m.pivot.position.x = safe(empty && m.solo ? SOLO_FX : m.fx, 0)[0];
    }
    for (const r of this.rows) {
      const n = Math.ceil(this.w / r.tileW) + 1;
      r.tiles.forEach((q, i) => (q.group.visible = !empty && i < n));
    }
  }
  private empty = false;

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

    // Ultra: płynne przejście kolorów (ok. 0,3 s).
    this.ultraMix += ((st.ultra ? 1 : 0) - this.ultraMix) * Math.min(1, dt * 6);
    for (const x of this.tinted) this.tint(x.mat, x.shade);
    this.wash.opacity = this.ultraMix * (0.06 + pulse * 0.04);

    // Muzycy: cała pętla klatek trwa LOOP_BEATS bitów utworu, z przejściami; kiwanie w dół na bit, kołysanie co 2 bity.
    const nod = (0.5 + 0.5 * Math.cos(frac * Math.PI * 2)) * (0.5 + hype * 0.7);
    for (const m of this.band) {
      if (m.rig) {
        m.rig.update(beat, hype);
        continue;
      }
      if (!m.fade) continue;
      const step = (beat * m.count) / LOOP_BEATS;
      const k = Math.floor(step);
      const [ma, mb] = fadeMix(step - k);
      const n = m.count;
      m.fade.show(((k % n) + n) % n, (((k + 1) % n) + n) % n);
      m.fade.matA.opacity = ma;
      m.fade.matB.opacity = mb;
      m.pivot.position.y = m.feet - nod;
      m.pivot.rotation.z = Math.sin(beat * Math.PI) * m.sway;
    }

    // Publiczność: co bit następna klatka z pary zależnej od zapału (spokój ↔ część rąk, ręce ↔ wszystkie w górze,
    // wszystkie w górze ↔ skok), z przejściem; podskok między bitami.
    const pair = hype < 0.35 ? [0, 1] : hype < 0.7 ? [1, 2] : [2, 3];
    const [ca, cb] = fadeMix(frac);
    const hop = Math.sin(frac * Math.PI) ** 2 * hype * hype * 4;
    for (const r of this.rows) {
      r.tiles.forEach((q, i) => {
        const k = whole + i + r.phase;
        q.show(pair[k & 1], pair[(k + 1) & 1]);
        q.group.position.y = r.baseY + ((i + r.phase) & 1 ? hop : hop * 0.6);
      });
      const light = r.shade * (0.9 + pulse * 0.25 + this.strobe * 0.6);
      this.tint(r.matA, light);
      this.tint(r.matB, light);
      r.matA.opacity = ca;
      r.matB.opacity = cb;
    }

    // Światła: wahają się w rytm (pełne wahnięcie co 8 bitów), błyskają na zmianę na bity; w Ultra niebieskie i szybsze.
    const sweep = st.ultra ? 2 : 1;
    for (const l of this.lamps) {
      const i = l.base;
      l.beam.rotation.z = Math.sin((beat * Math.PI * sweep) / 4 + i * 1.3) * (st.ultra ? 0.5 : 0.38);
      const c = (l.beamMat.uniforms.color.value as THREE.Color).setHex(LANE_COLORS[i % LANE_COLORS.length]).lerp(ULTRA, this.ultraMix);
      (l.glowMat.uniforms.color.value as THREE.Color).copy(c).lerp(WHITE, 0.35);
      const own = (whole + i) % 2 === 0 ? pulse : pulse * 0.35;
      l.beamMat.uniforms.opacity.value = 0.1 + own * 0.22 + this.strobe * 0.35 + this.ultraMix * 0.06;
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
