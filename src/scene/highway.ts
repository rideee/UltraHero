import * as THREE from 'three';
import { verticalFovFor } from '../render/viewport';
import { lowerBound, OPEN_LANE, type Chart } from '../game/chart';
import { NoteState, TailState } from '../game/judge';
import { Particles } from './particles';
import fretsUrl from '../../assets/ui/frets.webp';

/**
 * Tor z nutami. Rysowany własną kamerą na wierzchu sceny.
 * Kamera ma stałe pionowe pole widzenia, więc na każdym ekranie tor wygląda tak samo
 * i zawsze mieści się w środkowym obszarze 16:9: szerszy monitor nie widzi nut wcześniej.
 *
 * Pozycja każdej nuty wynika wyłącznie z czasu utworu: z = -(czas nuty − czas utworu) × prędkość.
 * Nuta przecina linię trafień (z = 0) dokładnie w chwili, w której powinna zabrzmieć.
 */

const BASE_FOV = 45;
export const LANE_COLORS = [0x3ddc5a, 0xff4a4a, 0xffd23f, 0x3fa9ff, 0xff9a2e];
const NORMAL_COLORS = [...LANE_COLORS];
/** Paleta dla daltonistów (Okabe–Ito): różni się też jasnością, nie tylko odcieniem. */
const COLORBLIND_COLORS = [0x00c49a, 0xe8590c, 0xf5e663, 0x2f7fd8, 0xcc79a7];

/** Przełącza kolory progów (tablica `LANE_COLORS` jest czytana co klatkę). */
export function setColorblind(on: boolean): void {
  LANE_COLORS.splice(0, LANE_COLORS.length, ...(on ? COLORBLIND_COLORS : NORMAL_COLORS));
  colorblindOn = on;
}
/** Grafiki krążków są w kolorach zwykłej palety; dla daltonistów zostają krążki rysowane w kodzie. */
let colorblindOn = false;

/** Arkusz krążków (assets/ui/frets.webp): 3 kolumny (spoczynek, wciśnięty, trafienie) × 5 progów, komórka 256×128. */
const FRET_SHEET = { cols: 3, rows: 5 };
/** Szerokość obręczy w komórce (px z 256) → rozmiar płaszczyzny w świecie, żeby obręcz miała ~0,42 szerokości (tor 0,5). */
const FRET_SPRITE_W = 0.42 * (256 / 168);
/** Jak długo widać efekt trafienia (s). */
const HIT_FX_TIME = 0.28;
const LANE_W = 0.5;
const LANES = 5;
const HALF = (LANE_W * LANES) / 2;
const NEAR_Z = 0.9;
/** Koniec toru. Wyznacza, jak daleko widać nuty, niezależnie od ekranu. */
const FAR_Z = -10;
const FADE_FROM = -6;
/** Jak długo nieoceniona nuta jest widoczna za linią trafień (s): do końca okna trafienia. */
const PAST_VISIBLE = 0.12;
const MISSED_COLOR = 0x4a4658;
const OPEN_COLOR = 0xb45aff;
/** Nuty z fraz Ultra (do zebrania) i kolor toru w trakcie Ultra. */
const ULTRA_COLOR = 0x8ff0ff;
const BOARD_COLOR = 0x15121f;
const BOARD_ULTRA_COLOR = 0x0b2a48;
const EDGE_COLOR = 0x9a7aff;
const FLASH_TIME = 0.15;

/** Prędkości nut z ustawień (jak na makiecie). 1× = 5 jednostek toru na sekundę, czyli 2 s widoczności. */
export const NOTE_SPEEDS = [1, 1.5, 2, 2.5];
const UNITS_PER_SECOND = 5;

const NOTE_POOL = 96;
const BEAT_POOL = 32;
const TAIL_POOL = 48;
const TAIL_W = 0.14;

const WHITE = new THREE.Color(0xffffff);

function laneX(lane: number): number {
  return -HALF + LANE_W * (lane + 0.5);
}

function fadeFor(z: number): number {
  if (z > FADE_FROM) return 1;
  return Math.max(0, 1 - (FADE_FROM - z) / (FADE_FROM - FAR_Z));
}

export class Highway {
  readonly scene = new THREE.Scene();
  readonly camera = new THREE.PerspectiveCamera(BASE_FOV, 16 / 9, 0.1, 100);
  /** Mnożnik prędkości nut (jeden z NOTE_SPEEDS). */
  speed = 1.5;

  private chart: Chart = { notes: [], beats: [] };
  private notePool: THREE.Mesh[] = [];
  private noteShadows: THREE.Mesh[] = [];
  private beatPool: THREE.Mesh[] = [];
  private strikers: THREE.Mesh[] = [];
  private strikeLine!: THREE.Mesh;
  private pressDiscs: THREE.Mesh[] = [];
  /** Stan nut z oceniania (trafiona nuta znika, chybiona szarzeje). */
  private noteState: Uint8Array | null = null;
  /** Stan ogonów sustainów z oceniania (trzymany jasny, puszczony szary). */
  private tailState: Uint8Array | null = null;
  /** 1 = nuta należy do frazy Ultra. */
  private inPhrase = new Uint8Array(0);
  private tailPool: THREE.Mesh[] = [];
  private board!: THREE.Mesh;
  private edges: THREE.Mesh[] = [];
  /** Tryb Ultra włączony (tor zmienia kolor). */
  ultraActive = false;
  /** Wychylenie whammy 0–1 (drganie trzymanego ogona). */
  whammy = 0;
  /** Maska wciśniętych progów. */
  held = 0;
  /** Czas utworu ostatniego trafienia w każdym torze (do rozbłysku krążka). */
  private lastHit = new Array<number>(LANES).fill(-Infinity);

  constructor() {
    this.camera.position.set(0, 1.8, 3);
    this.camera.lookAt(0, 0, -3.5);

    this.buildBoard();
    this.buildStrikers();
    this.buildFretSprites();
    this.buildPools();
  }

  /** Ile sekund nuta jedzie od końca toru do linii trafień przy bieżącej prędkości. */
  get lookahead(): number {
    return -FAR_Z / (UNITS_PER_SECOND * this.speed);
  }

  setChart(chart: Chart, noteState: Uint8Array | null = null, tailState: Uint8Array | null = null): void {
    this.chart = chart;
    this.noteState = noteState;
    this.tailState = tailState;
    this.inPhrase = new Uint8Array(chart.notes.length);
    const phrases = chart.ultra ?? [];
    chart.notes.forEach((n, i) => {
      if (phrases.some((p) => n.time >= p.time - 0.002 && n.time < p.end)) this.inPhrase[i] = 1;
    });
    this.lastHit.fill(-Infinity);
  }

  /** Iskry przy krążkach (efekt trafienia); stały rozmiar w pikselach. */
  /** Tor rysuje się w buforze `k` razy gęstszym niż piksele sztuki: iskry zachowują rozmiar w pikselach sztuki. */
  setPixelScale(k: number): void {
    (this.sparks.points.material as THREE.PointsMaterial).size = 2 * k;
  }

  private sparks = new Particles({ capacity: 600, size: 2, additive: true, gravity: -9, drag: 1.5, fade: true });
  private sparkColor = new THREE.Color();

  /** Rozbłysk krążków trafionych progów i iskry (więcej przy Perfect i w Ultra). */
  flashHit(mask: number, t: number, perfect = false): void {
    if (!this.sparks.points.parent) this.scene.add(this.sparks.points);
    for (let lane = 0; lane < LANES; lane++) {
      if (!(mask & (1 << lane))) continue;
      if (t - this.lastHit[lane] > 0.05) this.hitSpin[lane]++;
      this.lastHit[lane] = t;
      const n = (perfect ? 14 : 7) * (this.ultraActive ? 2 : 1);
      for (let i = 0; i < n; i++) {
        const a = Math.random() * Math.PI;
        const v = 1.5 + Math.random() * 2.5;
        this.sparkColor.setHex(this.ultraActive ? ULTRA_COLOR : LANE_COLORS[lane]).lerp(WHITE, Math.random() * 0.6);
        this.sparks.emit({
          x: laneX(lane) + (Math.random() - 0.5) * 0.2,
          y: 0.08,
          z: (Math.random() - 0.5) * 0.15,
          vx: Math.cos(a) * v * 0.6,
          vy: Math.sin(a) * v,
          vz: -Math.random() * 0.8,
          life: 0.25 + Math.random() * 0.25,
          color: this.sparkColor,
        });
      }
    }
  }

  /** Efekty w czasie rzeczywistym (iskry), niezależnie od czasu utworu. */
  tick(dt: number, t: number): void {
    this.sparks.update(dt, t);
  }

  setAspect(renderW: number, renderH: number): void {
    this.camera.aspect = renderW / renderH;
    this.camera.fov = verticalFovFor(BASE_FOV, renderW, renderH);
    this.camera.updateProjectionMatrix();
  }

  /** Ustawia tor dla czasu utworu `t` (sekundy). */
  update(t: number): void {
    const ups = UNITS_PER_SECOND * this.speed;
    const zFor = (time: number) => -(time - t) * ups;
    const until = t + this.lookahead;

    // Linie taktu.
    const beats = this.chart.beats;
    let used = 0;
    for (let i = lowerBound(beats, t - 0.2); i < beats.length && beats[i].time <= until && used < BEAT_POOL; i++) {
      const z = zFor(beats[i].time);
      if (z > NEAR_Z) continue;
      const line = this.beatPool[used++];
      line.visible = true;
      line.position.z = z;
      line.scale.y = beats[i].downbeat ? 2.2 : 1;
      (line.material as THREE.MeshBasicMaterial).opacity = (beats[i].downbeat ? 0.8 : 0.4) * fadeFor(z);
    }
    for (let i = used; i < BEAT_POOL; i++) this.beatPool[i].visible = false;

    // Nuty.
    const notes = this.chart.notes;
    used = 0;
    const missedSpan = NEAR_Z / ups;
    for (let i = lowerBound(notes, t - missedSpan); i < notes.length && notes[i].time <= until; i++) {
      const n = notes[i];
      const state = this.noteState?.[i] ?? NoteState.Pending;
      if (state === NoteState.Hit || used >= NOTE_POOL) continue;
      const since = t - n.time;
      if (state === NoteState.Pending && since > PAST_VISIBLE) continue;
      const mesh = this.notePool[used++];
      const z = zFor(n.time);
      mesh.visible = true;
      const open = n.lane === OPEN_LANE;
      // Open (bez progów) to belka przez cały tor.
      mesh.position.set(open ? 0 : laneX(n.lane), open ? 0.03 : 0.05, z);
      mesh.scale.set(open ? 6.6 : 1, open ? 0.5 : 1, 1);
      const mat = mesh.material as THREE.MeshBasicMaterial;
      mat.color.setHex(state === NoteState.Missed ? MISSED_COLOR : this.inPhrase[i] ? ULTRA_COLOR : open ? OPEN_COLOR : LANE_COLORS[n.lane]);
      // HOPO: jaśniejsza i niższa; tap: ciemna i niska. Strum: pełna.
      if (state !== NoteState.Missed && n.kind === 'hopo') mat.color.lerp(WHITE, 0.45);
      if (state !== NoteState.Missed && n.kind === 'tap') mat.color.multiplyScalar(0.35);
      if (n.kind === 'hopo' || n.kind === 'tap') mesh.scale.y *= 0.55;
      mat.opacity = fadeFor(z);
      const sh = this.noteShadows[used - 1];
      sh.visible = true;
      sh.position.set(mesh.position.x, 0.0042, z + 0.035);
      sh.scale.set(open ? 6.2 : 1, 1, 1);
      (sh.material as THREE.MeshBasicMaterial).opacity = 0.5 * mat.opacity;
    }
    for (let i = used; i < NOTE_POOL; i++) {
      this.notePool[i].visible = false;
      this.noteShadows[i].visible = false;
    }

    // Ogony sustainów: od nuty (albo od linii trafień, gdy trzymany) do końca.
    used = 0;
    const longest = 30;
    for (let i = lowerBound(notes, t - longest); i < notes.length && notes[i].time <= until; i++) {
      const n = notes[i];
      const len = n.length ?? 0;
      if (len <= 0 || used >= TAIL_POOL) continue;
      const state = this.noteState?.[i] ?? NoteState.Pending;
      const tail = this.tailState?.[i] ?? TailState.None;
      const end = n.time + len;
      if (state === NoteState.Hit && tail === TailState.None) continue; // dograny do końca
      const start = state === NoteState.Hit && tail === TailState.Holding ? Math.max(t, n.time) : n.time;
      const zStart = Math.min(zFor(start), NEAR_Z);
      const zEnd = Math.max(zFor(Math.min(end, until)), FAR_Z);
      if (zStart - zEnd <= 0.01) continue;
      const open = n.lane === OPEN_LANE;
      const holding = state === NoteState.Hit && tail === TailState.Holding;
      const grey = state === NoteState.Missed || tail === TailState.Dropped;
      const mesh = this.tailPool[used++];
      mesh.visible = true;
      const wobble = holding ? 1 + 0.5 * this.whammy * Math.sin(t * 40) : 1;
      mesh.scale.set((open ? LANE_W * LANES * 0.9 : TAIL_W) * wobble, 1, zStart - zEnd);
      mesh.position.set(open ? 0 : laneX(n.lane), 0.01, (zStart + zEnd) / 2);
      const mat = mesh.material as THREE.MeshBasicMaterial;
      mat.color.setHex(grey ? MISSED_COLOR : this.inPhrase[i] ? ULTRA_COLOR : open ? OPEN_COLOR : LANE_COLORS[n.lane]);
      if (!grey) mat.color.multiplyScalar(holding ? 1.3 : 0.95);
      // Przezroczystość jak u nuty (od początku ogona): ogon widać od razu razem z nutą.
      mat.opacity = (open ? 0.35 : 0.95) * fadeFor(zStart);
    }
    for (let i = used; i < TAIL_POOL; i++) this.tailPool[i].visible = false;

    // Tryb Ultra: tor i krawędzie w kolorze Ultra.
    (this.board.material as THREE.MeshBasicMaterial).color.setHex(this.ultraActive ? BOARD_ULTRA_COLOR : BOARD_COLOR);
    for (const e of this.edges) (e.material as THREE.MeshBasicMaterial).color.setHex(this.ultraActive ? ULTRA_COLOR : EDGE_COLOR);

    // Krążki: wypełnione, gdy próg jest wciśnięty; rozbłysk przy trafieniu.
    this.strikers.forEach((s, lane) => {
      const since = t - this.lastHit[lane];
      const flash = since >= 0 && since < FLASH_TIME ? 1 - since / FLASH_TIME : 0;
      const mat = s.material as THREE.MeshBasicMaterial;
      mat.color.setHex(LANE_COLORS[lane]).multiplyScalar(0.8 + flash * 1.2);
      s.scale.setScalar(1 + flash * 0.3);
      const disc = this.pressDiscs[lane];
      const pressed = (this.held & (1 << lane)) !== 0;
      disc.visible = pressed || flash > 0;
      (disc.material as THREE.MeshBasicMaterial).color.setHex(LANE_COLORS[lane]).multiplyScalar(pressed ? 0.7 : 0.4 + flash);
    });
    this.updateFretSprites(t);

    // Linia trafień błyska na każdy bit.
    const lastBeat = lowerBound(beats, t + 1e-6) - 1;
    const beatFlash = lastBeat >= 0 ? Math.max(0, 1 - (t - beats[lastBeat].time) / 0.12) : 0;
    (this.strikeLine.material as THREE.MeshBasicMaterial).color.setScalar(0.55 + beatFlash * 0.45);
    this.strikeLine.scale.y = 1 + beatFlash * 1.5;
  }

  private buildBoard(): void {
    // Gradient przezroczystości: tor zanika w oddali, bez mgły (scena za nim ma inny kolor).
    const c = document.createElement('canvas');
    c.width = 1;
    c.height = 64;
    const ctx = c.getContext('2d')!;
    const grad = ctx.createLinearGradient(0, 0, 0, 64);
    grad.addColorStop(0, 'rgba(255,255,255,0)');
    grad.addColorStop(0.45, 'rgba(255,255,255,1)');
    grad.addColorStop(1, 'rgba(255,255,255,1)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 1, 64);
    const alpha = new THREE.CanvasTexture(c);

    const board = new THREE.Mesh(
      new THREE.PlaneGeometry(HALF * 2 + 0.2, NEAR_Z - FAR_Z),
      new THREE.MeshBasicMaterial({ color: BOARD_COLOR, transparent: true, alphaMap: alpha, opacity: 0.94 }),
    );
    this.board = board;
    board.rotation.x = -Math.PI / 2;
    board.position.z = (NEAR_Z + FAR_Z) / 2;
    this.scene.add(board);

    const strip = (x: number, width: number, color: number, opacity: number) => {
      const m = new THREE.Mesh(
        new THREE.PlaneGeometry(width, NEAR_Z - FAR_Z),
        new THREE.MeshBasicMaterial({ color, transparent: true, alphaMap: alpha, opacity }),
      );
      m.rotation.x = -Math.PI / 2;
      m.position.set(x, 0.002, (NEAR_Z + FAR_Z) / 2);
      this.scene.add(m);
      return m;
    };
    // Linie torów neutralne: kolor mają tylko nuty i krążki trafień, żeby nie mieszać sygnałów.
    // Linie (nie paski): GPU rysuje je zawsze na 1 piksel, więc nie znikają w oddali. Cienki pasek
    // przy środkowym progu wypadał między środkami pikseli (x = 0 to granica pikseli) i był „krótszy”.
    this.scene.add(this.laneLines());
    this.edges = [strip(-HALF - 0.08, 0.06, EDGE_COLOR, 0.9), strip(HALF + 0.08, 0.06, EDGE_COLOR, 0.9)];
  }

  /** Struny torów jako linie z zanikiem w oddali (jak gradient deski). */
  private laneLines(): THREE.LineSegments {
    const SEGMENTS = 24;
    const color = new THREE.Color(0x6e6a88);
    const pos: number[] = [];
    const col: number[] = [];
    const alphaAt = (z: number) => {
      const t = (NEAR_Z - z) / (NEAR_Z - FAR_Z); // 0 przy graczu, 1 na końcu toru
      return 0.55 * (t <= 0.55 ? 1 : (1 - t) / 0.45);
    };
    for (let lane = 0; lane < LANES; lane++) {
      const x = laneX(lane);
      for (let i = 0; i < SEGMENTS; i++) {
        for (const k of [i, i + 1]) {
          const z = NEAR_Z + ((FAR_Z - NEAR_Z) * k) / SEGMENTS;
          pos.push(x, 0.002, z);
          col.push(color.r, color.g, color.b, alphaAt(z));
        }
      }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 4));
    return new THREE.LineSegments(geo, new THREE.LineBasicMaterial({ vertexColors: true, transparent: true }));
  }

  /** Miękki cień (czarna plama z rozmytym brzegiem) jako tekstura. */
  private static shadowTexture(): THREE.Texture {
    const c = document.createElement('canvas');
    c.width = c.height = 64;
    const g = c.getContext('2d')!;
    const grad = g.createRadialGradient(32, 32, 4, 32, 32, 32);
    grad.addColorStop(0, 'rgba(0,0,0,1)');
    grad.addColorStop(0.55, 'rgba(0,0,0,0.6)');
    grad.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = grad;
    g.fillRect(0, 0, 64, 64);
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  private shadowTex = Highway.shadowTexture();

  private shadowMesh(w: number, d: number, opacity: number): THREE.Mesh {
    const m = new THREE.Mesh(
      new THREE.PlaneGeometry(w, d),
      new THREE.MeshBasicMaterial({ map: this.shadowTex, color: 0x000000, transparent: true, opacity, depthWrite: false }),
    );
    m.rotation.x = -Math.PI / 2;
    return m;
  }

  /** Krążki z grafik: podstawa (spoczynek / wciśnięty) i nakładka efektu trafienia, zwrócone do kamery. */
  private fretBase: THREE.Mesh[] = [];
  private fretHit: THREE.Mesh[] = [];
  private fretTex: THREE.Texture[][] = [];
  /** Kolejne trafienia przesuwają efekt (żeby nie wyglądał identycznie za każdym razem). */
  private hitSpin: number[] = [0, 0, 0, 0, 0];
  /** Elementy krążków rysowanych w kodzie (dla daltonistów). */
  private procFrets: THREE.Object3D[] = [];

  private buildFretSprites(): void {
    const sheet = new THREE.TextureLoader().load(fretsUrl);
    sheet.colorSpace = THREE.SRGBColorSpace;
    sheet.minFilter = THREE.LinearMipmapLinearFilter;
    sheet.magFilter = THREE.LinearFilter;
    sheet.anisotropy = 4;
    const cell = (col: number, row: number) => {
      const t = sheet.clone();
      t.repeat.set(1 / FRET_SHEET.cols, 1 / FRET_SHEET.rows);
      t.offset.set(col / FRET_SHEET.cols, 1 - (row + 1) / FRET_SHEET.rows);
      return t;
    };
    const geo = new THREE.PlaneGeometry(FRET_SPRITE_W, FRET_SPRITE_W / 2);
    for (let lane = 0; lane < LANES; lane++) {
      this.fretTex.push([cell(0, lane), cell(1, lane), cell(2, lane)]);
      const mat = (map: THREE.Texture) => new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false });
      const base = new THREE.Mesh(geo, mat(this.fretTex[lane][0]));
      base.position.set(laneX(lane), 0.04, 0);
      // Zwrócony do kamery (bez skrętu w bok): grafika jest już narysowana w perspektywie z góry.
      base.lookAt(laneX(lane), this.camera.position.y, this.camera.position.z);
      base.renderOrder = 1.8;
      this.scene.add(base);
      this.fretBase.push(base);
      const hit = new THREE.Mesh(geo, mat(this.fretTex[lane][2]));
      hit.position.copy(base.position);
      hit.quaternion.copy(base.quaternion);
      hit.renderOrder = 1.9;
      hit.visible = false;
      this.scene.add(hit);
      this.fretHit.push(hit);
    }
  }

  /** Krążki z grafik: wciśnięcie wciska krążek w tor, trafienie pokazuje rozbłysk z grafiki (rośnie i gaśnie). */
  private updateFretSprites(t: number): void {
    const sprites = !colorblindOn;
    for (const o of this.procFrets) o.visible = !sprites;
    if (sprites) for (const d of this.pressDiscs) d.visible = false;
    for (let lane = 0; lane < LANES; lane++) {
      const base = this.fretBase[lane];
      const hit = this.fretHit[lane];
      base.visible = sprites;
      if (!sprites) {
        hit.visible = false;
        continue;
      }
      const since = t - this.lastHit[lane];
      const fx = since >= 0 && since < HIT_FX_TIME ? 1 - since / HIT_FX_TIME : 0;
      const pressed = (this.held & (1 << lane)) !== 0;
      const bm = base.material as THREE.MeshBasicMaterial;
      bm.map = this.fretTex[lane][pressed || fx > 0 ? 1 : 0];
      // Wciśnięty krążek „siada” w tor, przy trafieniu podskakuje.
      const dip = pressed ? -0.012 : 0;
      const bounce = fx > 0 ? Math.sin((1 - fx) * Math.PI) * 0.02 : 0;
      base.position.y = 0.04 + dip + bounce;
      base.scale.setScalar(pressed ? 0.96 : 1);
      bm.color.set(this.ultraActive ? 0xd8f8ff : 0xffffff);
      hit.visible = fx > 0;
      if (fx > 0) {
        const hm = hit.material as THREE.MeshBasicMaterial;
        hm.opacity = Math.min(1, fx * 1.6);
        const grow = 1 + (1 - fx) * 0.25;
        hit.scale.set(grow * (this.hitSpin[lane] % 2 ? -1 : 1), grow, 1);
        hit.position.y = base.position.y + 0.01;
      }
    }
  }

  private buildStrikers(): void {
    this.strikeLine = new THREE.Mesh(
      new THREE.PlaneGeometry(HALF * 2 + 0.1, 0.05),
      new THREE.MeshBasicMaterial({ color: 0xffffff }),
    );
    this.strikeLine.rotation.x = -Math.PI / 2;
    this.strikeLine.position.set(0, 0.004, 0);
    this.scene.add(this.strikeLine);

    for (let lane = 0; lane < LANES; lane++) {
      // Cień pod krążkiem (lekko w stronę kamery) i ciemne „gniazdo” w środku: krążek odstaje od toru.
      const shadow = this.shadowMesh(0.62, 0.62, 0.55);
      shadow.position.set(laneX(lane), 0.0045, 0.03);
      this.scene.add(shadow);
      const socket = new THREE.Mesh(new THREE.CircleGeometry(0.155, 40), new THREE.MeshBasicMaterial({ color: 0x05030c, transparent: true, opacity: 0.55 }));
      socket.rotation.x = -Math.PI / 2;
      socket.position.set(laneX(lane), 0.0048, 0);
      this.scene.add(socket);
      this.procFrets.push(socket);

      // Obręcz wypukła: jasna w połowie szerokości, ciemniejsza przy brzegach, jaśniejsza od strony światła (dalszej).
      const ringGeo = new THREE.RingGeometry(0.15, 0.22, 48, 6);
      shadeRing(ringGeo, 0.15, 0.22);
      const ring = new THREE.Mesh(ringGeo, new THREE.MeshBasicMaterial({ color: LANE_COLORS[lane], vertexColors: true }));
      ring.rotation.x = -Math.PI / 2;
      ring.position.set(laneX(lane), 0.006, 0);
      this.scene.add(ring);
      this.strikers.push(ring);
      this.procFrets.push(ring);

      const discGeo = new THREE.CircleGeometry(0.15, 40, 0, Math.PI * 2);
      shadeDisc(discGeo, 0.15);
      const disc = new THREE.Mesh(
        discGeo,
        new THREE.MeshBasicMaterial({ color: LANE_COLORS[lane] }),
      );
      disc.rotation.x = -Math.PI / 2;
      disc.position.set(laneX(lane), 0.005, 0);
      (disc.material as THREE.MeshBasicMaterial).vertexColors = true;
      disc.visible = false;
      this.scene.add(disc);
      this.pressDiscs.push(disc);
    }
  }

  private buildPools(): void {
    const noteGeo = new THREE.BoxGeometry(0.36, 0.08, 0.16, 6, 1, 3);
    shadeBox(noteGeo, 0.36, 0.16);
    for (let i = 0; i < NOTE_POOL; i++) {
      const mesh = new THREE.Mesh(noteGeo, new THREE.MeshBasicMaterial({ transparent: true, vertexColors: true }));
      mesh.visible = false;
      mesh.renderOrder = 2;
      this.scene.add(mesh);
      this.notePool.push(mesh);
      // Miękki cień nuty na torze.
      const sh = this.shadowMesh(0.56, 0.34, 0.5);
      sh.visible = false;
      sh.renderOrder = 1.5;
      this.scene.add(sh);
      this.noteShadows.push(sh);
    }
    // Ogony: płaski prostokąt 1×1 skalowany do szerokości i długości.
    const tailGeo = new THREE.PlaneGeometry(1, 1, 8, 1);
    tailGeo.rotateX(-Math.PI / 2);
    // Ogon zaokrąglony w przekroju: jasny środek, ciemniejsze brzegi.
    shadeAcross(tailGeo);
    for (let i = 0; i < TAIL_POOL; i++) {
      const mesh = new THREE.Mesh(tailGeo, new THREE.MeshBasicMaterial({ transparent: true, vertexColors: true }));
      mesh.visible = false;
      mesh.renderOrder = 1;
      this.scene.add(mesh);
      this.tailPool.push(mesh);
    }
    const beatGeo = new THREE.PlaneGeometry(HALF * 2 + 0.1, 0.03);
    for (let i = 0; i < BEAT_POOL; i++) {
      const line = new THREE.Mesh(beatGeo, new THREE.MeshBasicMaterial({ color: 0x9a96b8, transparent: true }));
      line.rotation.x = -Math.PI / 2;
      line.position.y = 0.003;
      line.visible = false;
      this.scene.add(line);
      this.beatPool.push(line);
    }
  }
}

// --- Cieniowanie w kolorach wierzchołków (styl gładki: wypukłość bez oświetlenia sceny) ---

function setColors(geo: THREE.BufferGeometry, shade: (x: number, y: number, z: number, i: number) => number): void {
  const pos = geo.getAttribute('position');
  const colors = new Float32Array(pos.count * 3);
  for (let i = 0; i < pos.count; i++) {
    const v = shade(pos.getX(i), pos.getY(i), pos.getZ(i), i);
    colors[i * 3] = colors[i * 3 + 1] = colors[i * 3 + 2] = v;
  }
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
}

/** Obręcz krążka (geometria w płaszczyźnie XY, potem obrócona): wypukła, światło od strony toru (y+). */
function shadeRing(geo: THREE.BufferGeometry, inner: number, outer: number): void {
  setColors(geo, (x, y) => {
    const r = Math.hypot(x, y);
    const t = (r - inner) / (outer - inner);
    const bulge = Math.sin(Math.PI * Math.min(1, Math.max(0, t)));
    const light = 0.5 + 0.5 * (y / r);
    return 0.5 + 0.45 * bulge + 0.12 * light * bulge;
  });
}

/** Wypełnienie krążka: jaśniejszy środek. */
function shadeDisc(geo: THREE.BufferGeometry, radius: number): void {
  setColors(geo, (x, y) => 1.15 - 0.45 * (Math.hypot(x, y) / radius));
}

/** Nuta (prostopadłościan): jasna góra z łagodnym spadkiem ku brzegom, ciemniejszy przód i boki. */
function shadeBox(geo: THREE.BufferGeometry, w: number, d: number): void {
  const normal = geo.getAttribute('normal');
  setColors(geo, (x, _y, z, i) => {
    const ny = normal.getY(i);
    const nz = normal.getZ(i);
    if (ny > 0.5) {
      const edge = Math.max(Math.abs(x) / (w / 2), Math.abs(z) / (d / 2));
      return 1.1 - 0.35 * edge * edge;
    }
    if (ny < -0.5) return 0.35;
    if (nz > 0.5) return 0.62;
    return 0.72;
  });
}

/** Ogon: jasny środek, ciemniejsze brzegi w poprzek (x od −0,5 do 0,5). */
function shadeAcross(geo: THREE.BufferGeometry): void {
  setColors(geo, (x) => 1.1 - 0.5 * (2 * Math.abs(x)) ** 2);
}
