import * as THREE from 'three';
import { verticalFovFor } from '../render/viewport';
import { lowerBound, OPEN_LANE, type Chart } from '../game/chart';
import { NoteState } from '../game/judge';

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
const FLASH_TIME = 0.15;

/** Prędkości nut z ustawień (jak na makiecie). 1× = 5 jednostek toru na sekundę, czyli 2 s widoczności. */
export const NOTE_SPEEDS = [1, 1.5, 2, 2.5];
const UNITS_PER_SECOND = 5;

const NOTE_POOL = 96;
const BEAT_POOL = 32;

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
  private beatPool: THREE.Mesh[] = [];
  private strikers: THREE.Mesh[] = [];
  private strikeLine!: THREE.Mesh;
  private pressDiscs: THREE.Mesh[] = [];
  /** Stan nut z oceniania (trafiona nuta znika, chybiona szarzeje). */
  private noteState: Uint8Array | null = null;
  /** Maska wciśniętych progów. */
  held = 0;
  /** Czas utworu ostatniego trafienia w każdym torze (do rozbłysku krążka). */
  private lastHit = new Array<number>(LANES).fill(-Infinity);

  constructor() {
    this.camera.position.set(0, 1.8, 3);
    this.camera.lookAt(0, 0, -3.5);

    this.buildBoard();
    this.buildStrikers();
    this.buildPools();
  }

  /** Ile sekund nuta jedzie od końca toru do linii trafień przy bieżącej prędkości. */
  get lookahead(): number {
    return -FAR_Z / (UNITS_PER_SECOND * this.speed);
  }

  setChart(chart: Chart, noteState: Uint8Array | null = null): void {
    this.chart = chart;
    this.noteState = noteState;
    this.lastHit.fill(-Infinity);
  }

  /** Rozbłysk krążków trafionych progów. */
  flashHit(mask: number, t: number): void {
    for (let lane = 0; lane < LANES; lane++) if (mask & (1 << lane)) this.lastHit[lane] = t;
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
      mat.color.setHex(state === NoteState.Missed ? MISSED_COLOR : open ? OPEN_COLOR : LANE_COLORS[n.lane]);
      mat.opacity = fadeFor(z);
    }
    for (let i = used; i < NOTE_POOL; i++) this.notePool[i].visible = false;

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
      new THREE.MeshBasicMaterial({ color: 0x15121f, transparent: true, alphaMap: alpha, opacity: 0.94 }),
    );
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
    };
    // Linie torów neutralne: kolor mają tylko nuty i krążki trafień, żeby nie mieszać sygnałów.
    // Linie (nie paski): GPU rysuje je zawsze na 1 piksel, więc nie znikają w oddali. Cienki pasek
    // przy środkowym progu wypadał między środkami pikseli (x = 0 to granica pikseli) i był „krótszy”.
    this.scene.add(this.laneLines());
    strip(-HALF - 0.08, 0.06, 0x9a7aff, 0.9);
    strip(HALF + 0.08, 0.06, 0x9a7aff, 0.9);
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

  private buildStrikers(): void {
    this.strikeLine = new THREE.Mesh(
      new THREE.PlaneGeometry(HALF * 2 + 0.1, 0.05),
      new THREE.MeshBasicMaterial({ color: 0xffffff }),
    );
    this.strikeLine.rotation.x = -Math.PI / 2;
    this.strikeLine.position.set(0, 0.004, 0);
    this.scene.add(this.strikeLine);

    for (let lane = 0; lane < LANES; lane++) {
      const ring = new THREE.Mesh(
        new THREE.RingGeometry(0.15, 0.22, 20),
        new THREE.MeshBasicMaterial({ color: LANE_COLORS[lane] }),
      );
      ring.rotation.x = -Math.PI / 2;
      ring.position.set(laneX(lane), 0.006, 0);
      this.scene.add(ring);
      this.strikers.push(ring);

      const disc = new THREE.Mesh(
        new THREE.CircleGeometry(0.15, 20),
        new THREE.MeshBasicMaterial({ color: LANE_COLORS[lane] }),
      );
      disc.rotation.x = -Math.PI / 2;
      disc.position.set(laneX(lane), 0.005, 0);
      disc.visible = false;
      this.scene.add(disc);
      this.pressDiscs.push(disc);
    }
  }

  private buildPools(): void {
    const noteGeo = new THREE.BoxGeometry(0.36, 0.08, 0.16);
    for (let i = 0; i < NOTE_POOL; i++) {
      const mesh = new THREE.Mesh(noteGeo, new THREE.MeshBasicMaterial({ transparent: true }));
      mesh.visible = false;
      mesh.renderOrder = 2;
      this.scene.add(mesh);
      this.notePool.push(mesh);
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
