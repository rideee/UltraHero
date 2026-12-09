import * as THREE from 'three';

/**
 * Prosty system cząstek na `THREE.Points` ze stałą pulą. Bez tłumienia rozmiaru odległością
 * cząstka ma stały rozmiar w pikselach renderu, więc wygląda jak ostry piksel (konfetti, iskry).
 * Z tłumieniem (dym) rośnie z bliskością jak zwykły obiekt.
 */

export interface ParticleOptions {
  capacity: number;
  /** Rozmiar w pikselach renderu (bez tłumienia) albo w jednostkach świata (z tłumieniem). */
  size: number;
  sizeAttenuation?: boolean;
  additive?: boolean;
  /** Przyspieszenie w osi Y (ujemne = spadanie). */
  gravity?: number;
  /** Opór powietrza na sekundę (0 = brak, 1 = zatrzymanie w sekundę). */
  drag?: number;
  /** Okrągła, miękka tekstura (dym) zamiast kwadratu. */
  soft?: boolean;
  opacity?: number;
  /** Cząstki gasną (ciemnieją do zera) pod koniec życia; przy mieszaniu addytywnym to znikanie. */
  fade?: boolean;
  /** Kołysanie w bok (konfetti), amplituda prędkości. */
  flutter?: number;
}

export interface Emit {
  x: number;
  y: number;
  z: number;
  vx?: number;
  vy?: number;
  vz?: number;
  life: number;
  color: THREE.Color | number;
}

let softTexture: THREE.Texture | null = null;
function soft(): THREE.Texture {
  if (softTexture) return softTexture;
  const c = document.createElement('canvas');
  c.width = c.height = 32;
  const g = c.getContext('2d')!;
  const grad = g.createRadialGradient(16, 16, 0, 16, 16, 16);
  grad.addColorStop(0, 'rgba(255,255,255,1)');
  grad.addColorStop(0.5, 'rgba(255,255,255,0.45)');
  grad.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = grad;
  g.fillRect(0, 0, 32, 32);
  softTexture = new THREE.CanvasTexture(c);
  return softTexture;
}

export class Particles {
  readonly points: THREE.Points;
  private pos: Float32Array;
  private col: Float32Array;
  private vel: Float32Array;
  private base: Float32Array;
  private life: Float32Array;
  private maxLife: Float32Array;
  private seed: Float32Array;
  private next = 0;
  private alive = 0;
  private tmp = new THREE.Color();

  constructor(private o: ParticleOptions) {
    const n = o.capacity;
    this.pos = new Float32Array(n * 3);
    this.col = new Float32Array(n * 3);
    this.vel = new Float32Array(n * 3);
    this.base = new Float32Array(n * 3);
    this.life = new Float32Array(n);
    this.maxLife = new Float32Array(n);
    this.seed = new Float32Array(n).map(() => Math.random() * Math.PI * 2);
    // Martwe cząstki trzymamy daleko poza kadrem.
    for (let i = 0; i < n; i++) this.pos[i * 3 + 1] = -1000;
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(this.pos, 3).setUsage(THREE.DynamicDrawUsage));
    geo.setAttribute('color', new THREE.BufferAttribute(this.col, 3).setUsage(THREE.DynamicDrawUsage));
    geo.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e5);
    const mat = new THREE.PointsMaterial({
      size: o.size,
      sizeAttenuation: o.sizeAttenuation ?? false,
      vertexColors: true,
      transparent: true,
      opacity: o.opacity ?? 1,
      depthWrite: false,
      blending: o.additive ? THREE.AdditiveBlending : THREE.NormalBlending,
      map: o.soft ? soft() : null,
      fog: false,
    });
    this.points = new THREE.Points(geo, mat);
    this.points.frustumCulled = false;
  }

  emit(p: Emit): void {
    const i = this.next;
    this.next = (this.next + 1) % this.o.capacity;
    const k = i * 3;
    this.pos[k] = p.x;
    this.pos[k + 1] = p.y;
    this.pos[k + 2] = p.z;
    this.vel[k] = p.vx ?? 0;
    this.vel[k + 1] = p.vy ?? 0;
    this.vel[k + 2] = p.vz ?? 0;
    const c = typeof p.color === 'number' ? this.tmp.setHex(p.color) : p.color;
    this.base[k] = c.r;
    this.base[k + 1] = c.g;
    this.base[k + 2] = c.b;
    this.col[k] = c.r;
    this.col[k + 1] = c.g;
    this.col[k + 2] = c.b;
    if (this.life[i] <= 0) this.alive++;
    this.life[i] = p.life;
    this.maxLife[i] = p.life;
  }

  get count(): number {
    return this.alive;
  }

  update(dt: number, t: number): void {
    if (this.alive === 0 || dt <= 0) return;
    const { gravity = 0, drag = 0, fade = false, flutter = 0 } = this.o;
    const damp = Math.max(0, 1 - drag * dt);
    for (let i = 0; i < this.o.capacity; i++) {
      if (this.life[i] <= 0) continue;
      const k = i * 3;
      this.life[i] -= dt;
      if (this.life[i] <= 0) {
        this.alive--;
        this.pos[k + 1] = -1000;
        continue;
      }
      this.vel[k + 1] += gravity * dt;
      this.vel[k] *= damp;
      this.vel[k + 1] *= damp;
      this.vel[k + 2] *= damp;
      const sway = flutter ? Math.sin(t * 6 + this.seed[i]) * flutter : 0;
      this.pos[k] += (this.vel[k] + sway) * dt;
      this.pos[k + 1] += this.vel[k + 1] * dt;
      this.pos[k + 2] += this.vel[k + 2] * dt;
      if (fade) {
        const f = Math.min(1, this.life[i] / (this.maxLife[i] * 0.5));
        this.col[k] = this.base[k] * f;
        this.col[k + 1] = this.base[k + 1] * f;
        this.col[k + 2] = this.base[k + 2] * f;
      } else if (flutter) {
        // Konfetti „mruga”, obracając się w locie.
        const f = 0.55 + 0.45 * Math.abs(Math.sin(t * 9 + this.seed[i] * 3));
        this.col[k] = this.base[k] * f;
        this.col[k + 1] = this.base[k + 1] * f;
        this.col[k + 2] = this.base[k + 2] * f;
      }
    }
    const geo = this.points.geometry;
    geo.attributes.position.needsUpdate = true;
    geo.attributes.color.needsUpdate = true;
  }
}
