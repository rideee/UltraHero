import * as THREE from 'three';
import bassUrl from '../../assets/stage/club/bass.webp';
import crowdMeta from '../../assets/stage/club/crowd/crowd.json';
import drumsUrl from '../../assets/stage/club/drums.webp';
import guitarUrl from '../../assets/stage/club/guitar.webp';
import stageUrl from '../../assets/stage/club/stage.webp';
import vocalUrl from '../../assets/stage/club/vocal.webp';
import { ULTRA_DEFAULT, ultraAt, ultraBeam } from '../game/shopLook';
import { LANE_COLORS } from './highway';
import type { StageState } from './stage';

/**
 * Scena KLUB (0.4, test): grafiki autora (Gemini + Upscayl) rysowane gładko w rozdzielczości ekranu,
 * pod torem gry. Układ w jednostkach sztuki: środek obszaru 16:9 to (0, 0), obszar 16:9 ma 640×360,
 * tło 32:9 ma 1280×360. Ludzie są osobnymi warstwami i ruszają się w bitach utworu; światło
 * (snopy z reflektorów na kratownicy, ekran LED) rysuje kod, w kolorach nut, w Ultra w kolorze Ultra gracza
 * (sklep, 0.4.71; bez zakupu niebieskie).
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
 * Muzycy: od 0.3.54 animacje z Wan 2.2 (klatka startowa z Gemini = pierwsza i ostatnia klatka, 40 z 80 klatek, arkusz 8×5), środek i stopy w ułamkach 16:9,
 * `h` = wysokość komórki w jednostkach. Animacja liczy się w bitach utworu: cała pętla trwa `LOOP_BEATS`
 * bitów, więc w szybkim utworze muzycy ruszają się szybciej, w wolnym wolniej (prośba autora).
 */
const LOOP_BEATS = 8;
const BAND = [
  { url: guitarUrl, cols: 8, rows: 5, h: 94, fx: 0.09, feet: 0.745, sway: 0.03, nod: 1, solo: true },
  // Wokalista i perkusja bez kiwania całości (0.3.59, autor: statyw i cały zestaw skakały); ruch jest w animacji.
  { url: vocalUrl, cols: 8, rows: 5, h: 97, fx: 0.212, feet: 0.745, sway: 0, nod: 0 },
  // Perkusja przed basistą w kolejności rysowania: basista stoi przed talerzami (autor 2026-12-16, 0.3.55).
  { url: drumsUrl, cols: 8, rows: 5, h: 86, fx: 0.905, feet: 0.735, sway: 0, nod: 0 },
  { url: bassUrl, cols: 8, rows: 5, h: 94, fx: 0.79, feet: 0.745, sway: -0.025, nod: 1 },
];

/**
 * Pusta scena (autor 2026-12-16, 0.3.52, domyślne tło PUSTY KLUB): bez publiczności, z zespołu zostaje tylko
 * gitarzysta z czarną gitarą (`solo`, autor: wygląda najlepiej; od 0.3.53, w 0.3.52 omyłkowo basista), przestawiony na miejsce wokalisty; lampy i ekran LED bez zmian.
 */
const SOLO_FX = 0.212;

/**
 * Publiczność (autor 2026-12-16, 0.3.56): pojedyncze osoby od tyłu (Gemini), każda z własną pętlą z Wan 2.2
 * (`tools/wan_band.py crowd-*`, arkusz 10×8 na osobę (wszystkie 80 klatek filmu od 0.4.56; 32 wybrane nierówno rwały ruch), `crowd.json`: proporcje komórki i tułów z pierwszej klatki).
 * Dawne pasy publiczności patrzyły częściowo w bok („jakby gapili się w ścianę”).
 * Rzędy od tyłu: `torso` = wysokość tułowia (pas–czubek głowy) w jednostkach, `waist` = linia pasa (y od góry 16:9),
 * `shade` = jasność; czwarty rząd widać tylko na ekranach wyższych niż 16:9.
 */
const CROWD_URLS = Object.values(
  import.meta.glob('../../assets/stage/club/crowd/p*.webp', { query: '?url', import: 'default', eager: true }) as Record<string, string>,
);
const CROWD = crowdMeta as { aspect: number; torso: number; width: number; cx: number }[];
const CROWD_COLS = 10;
const CROWD_FRAMES = 80;
const CROWD_ROWS = [
  { torso: 54, waist: 348, shade: 0.5 },
  { torso: 66, waist: 376, shade: 0.62 },
  { torso: 80, waist: 410, shade: 0.74 },
  { torso: 96, waist: 462, shade: 0.82 },
];
/** Odstęp między osobami w rzędzie jako ułamek szerokości tułowia (trochę na siebie nachodzą). */
const CROWD_GAP = 0.95;

/** Osoba w tłumie: `phase` = przesunięcie w pętli, `wake` = zapał, od którego gra pełną animację (inaczej stoi). */
type Fan = { fade: FadeSheet; p: number; row: number; x: number; y: number; phase: number; wake: number; active: boolean; live: number; last: number; bob: number };

/** Prosty generator liczb pseudolosowych (ten sam tłum przy każdym uruchomieniu). */
function rng(seed: number): () => number {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let r = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    r = (r + Math.imul(r ^ (r >>> 7), 61 | r)) ^ r;
    return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
  };
}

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

/** Wspólny materiał klatek: dwie klatki arkusza zmieszane w shaderze (`mix`), `color` = jasność i odcień. */
const SHEET_VERTEX = /* glsl */ `
  attribute vec2 uvNext;
  varying vec2 vUv;
  varying vec2 vNext;
  void main() {
    vUv = uv;
    vNext = uvNext;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }`;
const SHEET_FRAG = /* glsl */ `
  uniform sampler2D map;
  uniform float blend;
  uniform vec3 color;
  varying vec2 vUv;
  varying vec2 vNext;
  void main() {
    vec4 a = texture2D(map, vUv);
    vec4 b = texture2D(map, vNext);
    float alpha = mix(a.a, b.a, blend);
    if (alpha < 0.004) discard;
    gl_FragColor = vec4(mix(a.rgb * a.a, b.rgb * b.a, blend) / alpha * color, alpha);
    #include <colorspace_fragment>
  }`;

function sheetMaterial(map: THREE.Texture, shade: number): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: { map: { value: map }, blend: { value: 0 }, color: { value: new THREE.Color(shade, shade, shade) } },
    vertexShader: SHEET_VERTEX,
    fragmentShader: SHEET_FRAG,
    transparent: true,
    depthTest: false,
    depthWrite: false,
  });
}

/**
 * Prostokąt z klatką arkusza (kolumny × wiersze), `flip` odbija w poziomie. Bieżącą i następną klatkę miesza shader
 * (0.4.56; wcześniej dwie warstwy z kryciem): postać nie prześwituje i przejście może trwać cały krok animacji.
 */
class FadeSheet {
  readonly group = new THREE.Group();
  private uv: THREE.BufferAttribute;
  private next: THREE.BufferAttribute;
  private shown = '';
  constructor(
    readonly mat: THREE.ShaderMaterial,
    w: number,
    h: number,
    private cols: number,
    private rows: number,
    private flip = false,
  ) {
    const g = new THREE.PlaneGeometry(w, h);
    this.uv = g.getAttribute('uv') as THREE.BufferAttribute;
    this.next = this.uv.clone();
    g.setAttribute('uvNext', this.next);
    this.group.add(new THREE.Mesh(g, mat));
    this.show(0, 0);
  }

  show(from: number, to: number): void {
    // Margines liczony z rozmiaru obrazu: póki tekstura się nie wczytała, klatka nie jest zapamiętana.
    const img = (this.mat.uniforms.map.value as THREE.Texture).image as { width: number; height: number } | undefined;
    const key = `${from}|${to}`;
    if (key === this.shown && img?.width) return;
    this.shown = img?.width ? key : '';
    this.place(this.uv, from, img);
    this.place(this.next, to, img);
  }

  private place(uv: THREE.BufferAttribute, i: number, img: { width: number; height: number } | undefined): void {
    const gu = img?.width ? (GUTTER * this.cols) / img.width : 0;
    const gv = img?.height ? (GUTTER * this.rows) / img.height : 0;
    const c = i % this.cols;
    const r = Math.floor(i / this.cols);
    let u0 = (c + gu) / this.cols;
    let u1 = (c + 1 - gu) / this.cols;
    if (this.flip) [u0, u1] = [u1, u0];
    const v1 = 1 - (r + gv) / this.rows;
    const v0 = 1 - (r + 1 - gv) / this.rows;
    // PlaneGeometry: wierzchołki lewo-góra, prawo-góra, lewo-dół, prawo-dół.
    uv.setXY(0, u0, v1);
    uv.setXY(1, u1, v1);
    uv.setXY(2, u0, v0);
    uv.setXY(3, u1, v0);
    uv.needsUpdate = true;
  }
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
  private band: { fade: FadeSheet | null; pivot: THREE.Group; count: number; sway: number; nod: number; feet: number; fx: number; solo: boolean }[] = [];
  private tinted: { mat: { color: THREE.Color }; shade: number }[] = [];
  private wash!: THREE.MeshBasicMaterial;
  private ultraMix = 0;
  private ultraStyle = ULTRA_DEFAULT;
  private ultraTint = ULTRA_TINT.clone();
  private beam = new THREE.Color();

  /** Kolor snopu `i` w Ultra; kolory z `cycle` płyną od lampy do lampy. */
  private ultraLight(i: number): THREE.Color {
    if (this.ultraStyle === ULTRA_DEFAULT) return ULTRA;
    const [r, g, b] = ultraBeam(this.ultraStyle, performance.now() + i * 450);
    return this.beam.setRGB(r, g, b, THREE.SRGBColorSpace);
  }
  private fans: Fan[] = [];
  private fanMats: { mat: THREE.ShaderMaterial; shade: number }[] = [];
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
      const fade = new FadeSheet(sheetMaterial(tex, 0.88), 1, 1, m.cols, m.rows);
      this.tinted.push({ mat: { color: fade.mat.uniforms.color.value as THREE.Color }, shade: 0.88 });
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
      this.band.push({ fade, pivot, count: m.cols * m.rows, sway: m.sway, nod: m.nod, feet: y, fx: m.fx, solo: 'solo' in m });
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

    // Publiczność: osoby w rzędach od tyłu, losowo odbite, z własnym miejscem w pętli; dość osób na 32:9.
    const textures = CROWD_URLS.map(() => {
      const t = new THREE.Texture();
      t.colorSpace = THREE.SRGBColorSpace;
      // Osoby rysują się w skali ~1:1 albo większej: bez mipmap arkusze 80 klatek zajmują o 1/4 mniej pamięci karty.
      t.generateMipmaps = false;
      t.minFilter = THREE.LinearFilter;
      return t;
    });
    void this.loadCrowd(textures);
    const rand = rng(7);
    // Kto gdzie stoi (0.3.58, autor: obok siebie stali identyczni ludzie): dla każdego miejsca osoba, której
    // najbliższy sobowtór (w tym rzędzie i w sąsiednich, odległość w poziomie liczona w szerokościach tułowia,
    // sąsiedni rząd liczy się jak bliżej) jest najdalej; remisy losowo.
    const placed: { p: number; x: number; row: number }[] = [];
    const pick = (x: number, row: number, unit: number): number => {
      let best = -1;
      let bestD = -1;
      for (let p = 0; p < CROWD.length; p++) {
        let d = Infinity;
        for (const q of placed) {
          if (q.p !== p || Math.abs(q.row - row) > 1) continue;
          d = Math.min(d, Math.abs(q.x - x) / unit + (q.row === row ? 0 : 1.5));
        }
        d += rand() * 0.5;
        if (d > bestD) {
          bestD = d;
          best = p;
        }
      }
      return best;
    };
    CROWD_ROWS.forEach((r, ri) => {
      const mats = new Map<number, THREE.ShaderMaterial>();
      const matsOf = (p: number) => {
        let m = mats.get(p);
        if (!m) {
          m = sheetMaterial(textures[p], r.shade);
          this.fanMats.push({ mat: m, shade: r.shade });
          mats.set(p, m);
        }
        return m;
      };
      let x = -700 + (ri % 2) * r.torso * 0.3;
      while (x < 700) {
        const p = pick(x, ri, r.torso * 0.5);
        placed.push({ p, x, row: ri });
        const c = CROWD[p];
        const scale = 0.9 + rand() * 0.2;
        const h = (r.torso * scale) / c.torso;
        const w = h * c.aspect;
        const flip = rand() < 0.5;
        const fade = new FadeSheet(matsOf(p), w, h, CROWD_COLS, CROWD_FRAMES / CROWD_COLS, flip);
        // Środek tułowia na pozycji osoby (komórka nie jest wyśrodkowana na tułowiu).
        const off = (0.5 - (flip ? 1 - c.cx : c.cx)) * w;
        const y = 180 - r.waist + h / 2;
        fade.group.position.set(x + off, y, 0);
        // Widocznością steruje `applyEmpty`; bez odcinania, żeby `warm` (skala ~0) na pewno wgrał arkusz na kartę.
        fade.group.children[0].frustumCulled = false;
        add(fade.group);
        this.fans.push({ fade, p, row: ri, x: x + off, y, phase: Math.floor(rand() * CROWD_FRAMES), wake: 0.15 + rand() * 0.75, active: false, live: 0, last: 0, bob: rand() * Math.PI * 2 });
        x += c.width * w * CROWD_GAP * (0.9 + rand() * 0.25);
      }
    });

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

  /** Arkusze publiczności, które są już zdekodowane i czekają na wgranie, i te, które wolno rysować. */
  private loaded: number[] = [];
  private ready = new Set<number>();
  private warm: Fan | null = null;

  /**
   * Publiczność wczytuje się w tle (0.4.56): obrazy dekoduje osobny wątek, po kolei, a `warmCrowd` wgrywa na kartę
   * najwyżej jeden arkusz na klatkę. Wszystkie naraz zatrzymywały obraz na ponad sekundę na początku utworu.
   */
  private async loadCrowd(textures: THREE.Texture[]): Promise<void> {
    for (const [p, t] of textures.entries()) {
      try {
        const blob = await (await fetch(CROWD_URLS[p])).blob();
        t.image = await createImageBitmap(blob, { imageOrientation: 'flipY', premultiplyAlpha: 'none' });
        t.flipY = false;
        t.needsUpdate = true;
        this.loaded.push(p);
      } catch {
        // Bez tej osoby; reszta tłumu działa.
      }
    }
  }

  /** Wgranie jednego arkusza: przy pustej sali rysujemy osobę w skali ~0, żeby w grze nie było przycięcia. */
  private warmCrowd(): void {
    if (this.warm) {
      this.warm.fade.group.scale.setScalar(1);
      this.warm = null;
      this.applyEmpty();
    }
    const p = this.loaded.shift();
    if (p === undefined) return;
    this.ready.add(p);
    this.applyEmpty();
    const own = this.fans.filter((f) => f.p === p);
    if (!own.length || own.some((f) => f.fade.group.visible)) return;
    this.warm = own[0]!;
    this.warm.fade.group.visible = true;
    this.warm.fade.group.scale.setScalar(1e-4);
  }

  /** Kolor materiału: jasność `v`, w Ultra przesunięta w stronę koloru Ultra. */
  private tint(mat: { color: THREE.Color }, v: number): void {
    const u = this.ultraMix;
    const c = this.ultraTint;
    mat.color.setRGB(v * (1 + (c.r - 1) * u), v * (1 + (c.g - 1) * u), v * (1 + (c.b - 1) * u));
  }

  /** Rozmiar obrazu w jednostkach sztuki (jak bufor pikselowy: 640–1280 × 360–480). */
  resize(renderW: number, renderH: number): void {
    if (renderW === this.w && renderH === this.h) return;
    this.w = renderW;
    this.h = renderH;
    Object.assign(this.camera, { left: -renderW / 2, right: renderW / 2, top: renderH / 2, bottom: -renderH / 2 });
    this.camera.updateProjectionMatrix();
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
    for (const f of this.fans) f.fade.group.visible = !empty && this.ready.has(f.p) && Math.abs(f.x) < this.w / 2 + 60;
  }
  private empty = false;

  update(t: number, dt: number, st: StageState, renderW: number, renderH: number): void {
    if (!this.built) this.build();
    this.resize(renderW, renderH);
    this.warmCrowd();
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
    // Kolory zostają z ostatniego Ultra, więc gasną w swoim kolorze.
    if (st.ultra) this.ultraStyle = st.ultraLook;
    const own = this.ultraStyle !== ULTRA_DEFAULT;
    if (own) {
      const [r, g, b] = ultraBeam(this.ultraStyle, performance.now());
      this.ultraTint.setRGB(0.8 + 0.32 * r, 0.8 + 0.32 * g, 0.8 + 0.32 * b);
      this.wash.color.setRGB(r, g, b, THREE.SRGBColorSpace);
    } else {
      this.ultraTint.copy(ULTRA_TINT);
      this.wash.color.setHex(ULTRA_WASH);
    }
    for (const x of this.tinted) this.tint(x.mat, x.shade);
    // Włączenie Ultra w kolorze ze sklepu rozświetla na chwilę całą scenę.
    this.wash.opacity = this.ultraMix * (0.06 + pulse * 0.04 + (own ? this.strobe * 0.14 : 0));

    // Muzycy: cała pętla klatek trwa LOOP_BEATS bitów utworu, z przejściami; kiwanie w dół na bit, kołysanie co 2 bity.
    const nod = (0.5 + 0.5 * Math.cos(frac * Math.PI * 2)) * (0.5 + hype * 0.7);
    for (const m of this.band) {
      if (!m.fade) continue;
      const step = (beat * m.count) / LOOP_BEATS;
      const k = Math.floor(step);
      const n = m.count;
      m.fade.show(((k % n) + n) % n, (((k + 1) % n) + n) % n);
      m.fade.mat.uniforms.blend.value = THREE.MathUtils.smoothstep(step - k, 0.5, 1);
      m.pivot.position.y = m.feet - nod * m.nod;
      m.pivot.rotation.z = Math.sin(beat * Math.PI) * m.sway;
    }

    // Publiczność: pełna pętla (80 klatek) trwa LOOP_BEATS bitów, każda osoba od innego miejsca. Kto ma zapał niższy
    // niż swój próg, stoi w pierwszej klatce (ręce w dole) i tylko się kołysze; włącza się i wyłącza zawsze na początku
    // swojej pętli, bo pierwsza i ostatnia klatka filmu są takie same (bez przeskoku).
    const cstep = (beat * CROWD_FRAMES) / LOOP_BEATS;
    const ck = Math.floor(cstep);
    const hop = Math.sin(frac * Math.PI) ** 2 * hype * hype * 3;
    const light = 0.9 + pulse * 0.25 + this.strobe * 0.6;
    for (const m of this.fanMats) {
      this.tint({ color: m.mat.uniforms.color.value as THREE.Color }, m.shade * light);
      // Klatek jest dużo, więc przejście trwa cały krok: ruch bez postojów na klatce (0.4.56).
      m.mat.uniforms.blend.value = cstep - ck;
    }
    for (const f of this.fans) {
      const k = (((ck + f.phase) % CROWD_FRAMES) + CROWD_FRAMES) % CROWD_FRAMES;
      // Początek pętli po zawinięciu numeru klatki: przy wielu klatkach klatka 0 może wypaść między klatkami obrazu.
      if (k < f.last) f.active = hype > f.wake;
      f.last = k;
      if (f.active) f.fade.show(k, (k + 1) % CROWD_FRAMES);
      else f.fade.show(0, 0);
      // Podskok i kołysanie przechodzą w siebie płynnie (ok. 0,4 s).
      f.live += ((f.active ? 1 : 0) - f.live) * Math.min(1, dt * 5);
      const sway = Math.sin(beat * Math.PI + f.bob) * 0.8;
      f.fade.group.position.y = f.y + sway + (hop - sway) * f.live;
    }

    // Światła: wahają się w rytm (pełne wahnięcie co 8 bitów), błyskają na zmianę na bity; w Ultra w jego kolorze i szybsze.
    const sweep = st.ultra ? 2 : 1;
    for (const l of this.lamps) {
      const i = l.base;
      l.beam.rotation.z = Math.sin((beat * Math.PI * sweep) / 4 + i * 1.3) * (st.ultra ? 0.5 : 0.38);
      const c = (l.beamMat.uniforms.color.value as THREE.Color).setHex(LANE_COLORS[i % LANE_COLORS.length]).lerp(this.ultraLight(i), this.ultraMix);
      (l.glowMat.uniforms.color.value as THREE.Color).copy(c).lerp(WHITE, 0.35);
      const own = (whole + i) % 2 === 0 ? pulse : pulse * 0.35;
      l.beamMat.uniforms.opacity.value = 0.1 + own * 0.22 + this.strobe * 0.35 + this.ultraMix * 0.06;
      l.glowMat.uniforms.opacity.value = 0.35 + own * 0.6 + this.strobe * 0.5;
    }

    const u = this.led.uniforms;
    u.time.value = t;
    u.pulse.value = pulse + this.strobe;
    u.energy.value = hype;
    const [colA, colB] = [u.colA.value as THREE.Color, u.colB.value as THREE.Color];
    if (st.ultra && own) {
      colA.copy(this.ultraLight(0));
      colB.setRGB(...ultraAt(this.ultraStyle, performance.now() + 900), THREE.SRGBColorSpace);
    } else {
      colA.setHex(st.ultra ? 0x2a7dff : 0x6b3cff);
      colB.setHex(st.ultra ? 0x8ff0ff : 0xff7a2e);
    }
  }
}
