/** Podgląd toru w sklepie (0.4.70): mały tor rysowany na canvasie z nutami, trafieniami i przełączaniem Ultra. */
import { cssHex, drawSpark, rainbowHue, sparkLook, trackLook, ultraLook, type Worn } from '../game/shopLook';

const LANES = ['#3ddc5a', '#ff4a4a', '#ffd23f', '#3fa9ff', '#ff9a2e'];
/** Nuty w pętli: [chwila w s, próg, fraza Ultra]. */
const NOTES: [number, number, boolean][] = [
  [0, 0, false], [0.4, 1, false], [0.8, 2, true], [1.2, 3, true], [1.6, 4, true], [2, 2, false], [2.4, 1, false], [2.8, 3, false],
];
const LOOP = 3.2;
const AHEAD = 1.6;

interface Spark {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  color: string;
}

export class ShopPreview {
  readonly canvas = document.createElement('canvas');
  private raf = 0;
  private last = 0;
  private time = 0;
  private sparks: Spark[] = [];
  private worn: Worn = {};
  private ultraOnly = false;

  constructor() {
    this.canvas.className = 'shop-cv';
    this.canvas.width = 480;
    this.canvas.height = 360;
  }

  /** `ultra` = zawsze pokazuj tryb Ultra (zakładka Ultra). */
  show(worn: Worn, ultra: boolean): void {
    this.worn = worn;
    this.ultraOnly = ultra;
    if (!this.raf) {
      this.last = performance.now();
      this.raf = requestAnimationFrame(this.frame);
    }
  }

  stop(): void {
    cancelAnimationFrame(this.raf);
    this.raf = 0;
    this.sparks = [];
  }

  private frame = (now: number): void => {
    this.raf = requestAnimationFrame(this.frame);
    const dt = Math.min(0.05, (now - this.last) / 1000);
    this.last = now;
    const from = this.time;
    this.time += dt;
    this.draw(now, dt, from);
  };

  private draw(now: number, dt: number, from: number): void {
    const g = this.canvas.getContext('2d')!;
    const { width: W, height: H } = this.canvas;
    const tr = trackLook(this.worn);
    const ul = ultraLook(this.worn);
    const sp = sparkLook(this.worn);
    const rainbow = `hsl(${Math.round(rainbowHue(now) * 360)} 100% 72%)`;
    const light = ul.rainbow ? rainbow : cssHex(ul.light);
    const hitY = H - 46;
    const topY = 16;
    // `d` = 0 na linii trafień, 1 na końcu toru; zbieżność jak w perspektywie.
    const at = (d: number): { y: number; k: number } => {
      const k = 1 / (1 + 2.2 * d);
      return { y: topY + (hitY - topY) * ((k - 0.3125) / 0.6875), k };
    };
    const laneX = (lane: number, k: number): number => W / 2 + (lane - 2) * 74 * k;
    const half = 205;
    g.clearRect(0, 0, W, H);
    const near = at(-0.12);
    const far = at(1);
    g.beginPath();
    g.moveTo(W / 2 - half * far.k, far.y);
    g.lineTo(W / 2 + half * far.k, far.y);
    g.lineTo(W / 2 + half * near.k, near.y);
    g.lineTo(W / 2 - half * near.k, near.y);
    g.closePath();
    g.fillStyle = this.ultraOnly ? cssHex(ul.board) : cssHex(tr.board);
    g.fill();
    if (tr.scan) {
      g.save();
      g.clip();
      g.fillStyle = 'rgba(0,0,0,0.35)';
      for (let y = topY; y < H; y += 8) g.fillRect(0, y, W, 4);
      g.restore();
    }
    for (let lane = 0; lane < 5; lane++) {
      g.strokeStyle = cssHex(tr.lines);
      g.globalAlpha = 0.3;
      g.lineWidth = 2;
      g.beginPath();
      g.moveTo(laneX(lane, far.k), far.y);
      g.lineTo(laneX(lane, near.k), near.y);
      g.stroke();
      g.globalAlpha = 1;
    }
    g.strokeStyle = this.ultraOnly ? light : cssHex(tr.edge);
    g.lineWidth = 5;
    for (const side of [-1, 1]) {
      g.beginPath();
      g.moveTo(W / 2 + side * half * far.k, far.y);
      g.lineTo(W / 2 + side * half * near.k, near.y);
      g.stroke();
    }
    LANES.forEach((c, lane) => {
      g.strokeStyle = c;
      g.lineWidth = 5;
      g.beginPath();
      g.ellipse(laneX(lane, 1), hitY, 28, 13, 0, 0, Math.PI * 2);
      g.stroke();
    });
    for (const [t0, lane, phrase] of [...NOTES].reverse()) {
      const wait = (((t0 - this.time) % LOOP) + LOOP) % LOOP;
      if (wait < AHEAD) {
        const { y, k } = at(wait / AHEAD);
        g.globalAlpha = Math.min(1, (AHEAD - wait) * 4);
        g.fillStyle = phrase || this.ultraOnly ? light : LANES[lane]!;
        g.beginPath();
        g.ellipse(laneX(lane, k), y, 26 * k, 11 * k, 0, 0, Math.PI * 2);
        g.fill();
        g.fillStyle = '#fff';
        g.beginPath();
        g.ellipse(laneX(lane, k), y - 2 * k, 11 * k, 5 * k, 0, 0, Math.PI * 2);
        g.fill();
        g.globalAlpha = 1;
      }
      if (Math.floor((from - t0) / LOOP) !== Math.floor((this.time - t0) / LOOP)) {
        for (let i = 0; i < 14; i++) {
          const a = Math.random() * Math.PI;
          const v = 110 + Math.random() * 170;
          const color = sp.colors ? cssHex(sp.colors[Math.floor(Math.random() * sp.colors.length)]!) : this.ultraOnly ? light : LANES[lane]!;
          this.sparks.push({ x: laneX(lane, 1), y: hitY, vx: Math.cos(a) * v * 0.7, vy: -Math.sin(a) * v, life: 0.35 + Math.random() * 0.35, color });
        }
      }
    }
    this.sparks = this.sparks.filter((s) => (s.life -= dt) > 0);
    for (const s of this.sparks) {
      s.vy += 420 * dt;
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      g.globalAlpha = Math.min(1, s.life * 4);
      g.fillStyle = s.color;
      drawSpark(g, sp.shape, s.x, s.y, 5 * sp.size);
    }
    g.globalAlpha = 1;
  }
}
