import * as THREE from 'three';
import { verticalFovFor } from '../render/viewport';

/**
 * Tor z nutami (zastępczy). Rysowany własną kamerą na wierzchu sceny.
 * Kamera ma stałe pionowe pole widzenia, więc na każdym ekranie tor wygląda tak samo
 * i zawsze mieści się w środkowym obszarze 16:9: szerszy monitor nie widzi nut wcześniej.
 */

const BASE_FOV = 45;
export const LANE_COLORS = [0x3ddc5a, 0xff4a4a, 0xffd23f, 0x3fa9ff, 0xff9a2e];
const LANE_W = 0.5;
const LANES = 5;
const HALF = (LANE_W * LANES) / 2;
const NEAR_Z = 0.9;
const FAR_Z = -10;
/** Prędkość przewijania w jednostkach toru na sekundę (później z ustawień i tempa utworu). */
const SPEED = 7;
const FADE_FROM = -6;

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

  private frets: THREE.Mesh[] = [];
  private notes: { mesh: THREE.Mesh; lane: number; offset: number }[] = [];
  private strikers: THREE.Mesh[] = [];

  constructor() {
    this.camera.position.set(0, 1.8, 3);
    this.camera.lookAt(0, 0, -3.5);

    this.buildBoard();
    this.buildStrikers();
    this.buildTestNotes();
  }

  setAspect(renderW: number, renderH: number): void {
    this.camera.aspect = renderW / renderH;
    this.camera.fov = verticalFovFor(BASE_FOV, renderW, renderH);
    this.camera.updateProjectionMatrix();
  }

  update(t: number): void {
    const travel = t * SPEED;
    const length = NEAR_Z - FAR_Z;

    for (const fret of this.frets) {
      const base = fret.userData.base as number;
      // Wszystko na torze jedzie z oddali (FAR_Z) w stronę gracza (linia trafień w z = 0).
      const z = FAR_Z + ((((base + travel) % length) + length) % length);
      fret.position.z = z;
      (fret.material as THREE.MeshBasicMaterial).opacity = 0.55 * fadeFor(z);
    }

    for (const n of this.notes) {
      const z = FAR_Z + ((((n.offset + travel) % length) + length) % length);
      n.mesh.position.z = z;
      n.mesh.visible = z < 0.35;
      (n.mesh.material as THREE.MeshBasicMaterial).opacity = fadeFor(z);
    }

    // Krążki trafień pulsują, gdy nuta przechodzi przez linię.
    this.strikers.forEach((s, lane) => {
      const near = this.notes.some((n) => n.lane === lane && Math.abs(n.mesh.position.z) < 0.25);
      const mat = s.material as THREE.MeshBasicMaterial;
      mat.color.setHex(LANE_COLORS[lane]).multiplyScalar(near ? 1.6 : 0.85);
      s.scale.setScalar(near ? 1.12 : 1);
    });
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

    const fretCount = 14;
    for (let i = 0; i < fretCount; i++) {
      const fret = new THREE.Mesh(
        new THREE.PlaneGeometry(HALF * 2 + 0.1, 0.04),
        new THREE.MeshBasicMaterial({ color: 0x8a86a8, transparent: true }),
      );
      fret.rotation.x = -Math.PI / 2;
      fret.position.y = 0.003;
      fret.userData.base = (i * (NEAR_Z - FAR_Z)) / fretCount;
      this.scene.add(fret);
      this.frets.push(fret);
    }
  }

  private buildStrikers(): void {
    const line = new THREE.Mesh(
      new THREE.PlaneGeometry(HALF * 2 + 0.1, 0.05),
      new THREE.MeshBasicMaterial({ color: 0xeae6ff }),
    );
    line.rotation.x = -Math.PI / 2;
    line.position.set(0, 0.004, 0);
    this.scene.add(line);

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

  private buildTestNotes(): void {
    // Stały wzór testowy: pokazuje ruch i perspektywę; prawdziwe nuty przyjdą z chartu (etap 4).
    const pattern = [0, 1, 2, 3, 4, 2, 0, 4, 1, 3, 2, 2, 0, 1, 3, 4];
    const gap = (NEAR_Z - FAR_Z) / pattern.length;
    pattern.forEach((lane, i) => {
      const mesh = new THREE.Mesh(
        new THREE.BoxGeometry(0.36, 0.08, 0.16),
        new THREE.MeshBasicMaterial({ color: LANE_COLORS[lane], transparent: true }),
      );
      mesh.position.set(laneX(lane), 0.05, 0);
      this.scene.add(mesh);
      this.notes.push({ mesh, lane, offset: i * gap });
    });
  }
}
