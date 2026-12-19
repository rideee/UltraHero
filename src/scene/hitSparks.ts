import * as THREE from 'three';
import { drawSpark, SPARK_DEFAULT, type SparkLook, type SparkShape } from '../game/shopLook';
import { Particles } from './particles';

const white = new THREE.Color(0xffffff);
const textures = new Map<SparkShape, THREE.Texture>();

function texture(shape: SparkShape): THREE.Texture | null {
  if (shape === 'dot' || shape === 'square') return null;
  let tex = textures.get(shape);
  if (!tex) {
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 32;
    const g = canvas.getContext('2d')!;
    g.fillStyle = '#fff';
    drawSpark(g, shape, 16, 16, 30);
    tex = new THREE.CanvasTexture(canvas);
    textures.set(shape, tex);
  }
  return tex;
}

/** Wspólny efekt trafienia dla toru gry i podglądu modeli. */
export class HitSparks extends Particles {
  private color = new THREE.Color();
  private style = SPARK_DEFAULT;
  private scale = 1;

  constructor() {
    super({ capacity: 600, size: 2, additive: true, gravity: -9, drag: 1.5, fade: true });
  }

  setPixelScale(scale: number): void {
    this.scale = scale;
    (this.points.material as THREE.PointsMaterial).size = 2 * scale * this.style.size;
  }

  setStyle(style: SparkLook): void {
    this.style = style;
    const pts = this.points.material as THREE.PointsMaterial;
    const map = texture(style.shape);
    if (pts.map !== map) {
      pts.map = map;
      pts.needsUpdate = true;
    }
    this.setPixelScale(this.scale);
  }

  burst(x: number, laneColor: number, perfect: boolean, ultra?: THREE.Color): void {
    const n = (perfect ? 14 : 7) * (ultra ? 2 : 1);
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI;
      const v = 1.5 + Math.random() * 2.5;
      const own = this.style.colors;
      if (own) this.color.setHex(own[Math.floor(Math.random() * own.length)]);
      else {
        if (ultra) this.color.copy(ultra);
        else this.color.setHex(laneColor);
        this.color.lerp(white, Math.random() * 0.6);
      }
      this.emit({
        x: x + (Math.random() - 0.5) * 0.2,
        y: 0.08,
        z: (Math.random() - 0.5) * 0.15,
        vx: Math.cos(a) * v * 0.6,
        vy: Math.sin(a) * v,
        vz: -Math.random() * 0.8,
        life: 0.25 + Math.random() * 0.25,
        color: this.color,
      });
    }
  }
}
