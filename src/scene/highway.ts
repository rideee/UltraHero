import * as THREE from 'three';
import { verticalFovFor } from '../render/viewport';
import { lowerBound, type Chart } from '../game/chart';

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
/** Jak długo nuta jest widoczna za linią trafień (s), zanim zniknie. */
const PAST_VISIBLE = 0.06;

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

  setChart(chart: Chart): void {
    this.chart = chart;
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
    const flash = new Array<number>(LANES).fill(0);
    for (let i = lowerBound(notes, t - 0.15); i < notes.length && notes[i].time <= until; i++) {
      const n = notes[i];
      const since = t - n.time;
      if (since >= 0 && since < 0.12) flash[n.lane] = Math.max(flash[n.lane], 1 - since / 0.12);
      if (since > PAST_VISIBLE || used >= NOTE_POOL) continue;
      const mesh = this.notePool[used++];
      const z = zFor(n.time);
      mesh.visible = true;
      mesh.position.set(laneX(n.lane), 0.05, z);
      const mat = mesh.material as THREE.MeshBasicMaterial;
      mat.color.setHex(LANE_COLORS[n.lane]);
      mat.opacity = fadeFor(z);
    }
    for (let i = used; i < NOTE_POOL; i++) this.notePool[i].visible = false;

    // Krążki rozbłyskują, gdy nuta przecina linię: to wizualny znacznik do porównania z klikiem.
    this.strikers.forEach((s, lane) => {
      const mat = s.material as THREE.MeshBasicMaterial;
      mat.color.setHex(LANE_COLORS[lane]).multiplyScalar(0.8 + flash[lane] * 1.2);
      s.scale.setScalar(1 + flash[lane] * 0.25);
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
    for (let lane = 0; lane < LANES; lane++) strip(laneX(lane), 0.02, 0x6e6a88, 0.45);
    strip(-HALF - 0.08, 0.06, 0x9a7aff, 0.9);
    strip(HALF + 0.08, 0.06, 0x9a7aff, 0.9);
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
