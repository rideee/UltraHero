/** Podgląd toru w sklepie (0.4.70): mały tor rysowany na canvasie z nutami, trafieniami i przełączaniem Ultra. */
import type { ShopState } from '../../server/shop.mjs';
import { cssHex, cycleWorn, drawSpark, sparkLook, trackLook, trackTile, ultraAt, ultraBeam, ultraLook, ultraNext, type Worn } from '../game/shopLook';
import { BLAZE_LIFE, drawBlaze } from '../game/blaze';
import { drawHitFx, FX_LIFE } from '../game/hitFx';

const LANES = ['#3ddc5a', '#ff4a4a', '#ffd23f', '#3fa9ff', '#ff9a2e'];
/** Nuty w pętli: [chwila w s, próg, fraza Ultra]. */
const NOTES: [number, number, boolean][] = [
  [0, 0, false], [0.4, 1, false], [0.8, 2, true], [1.2, 3, true], [1.6, 4, true], [2, 2, false], [2.4, 1, false], [2.8, 3, false],
];
const LOOP = 3.2;
const AHEAD = 1.6;
const PREVIEW_TILES = 3;
const rgbOf = (n: number): number[] => [16, 8, 0].map((s) => ((n >> s) & 255) / 255);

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
  private tile = document.createElement('canvas');
  private tileKey = '';
  private last = 0;
  private time = 0;
  private sparks: Spark[] = [];
  private worn: Worn = {};
  private shop: Pick<ShopState, 'owned' | 'fav'> = { owned: [] };
  private ultraOnly = false;
  private showFlameColors = false;

  constructor() {
    this.canvas.className = 'shop-cv';
    this.canvas.width = 480;
    this.canvas.height = 360;
  }

  /** `ultra` = zawsze pokazuj tryb Ultra (zakładka Ultra). */
  show(worn: Worn, ultra: boolean, shop: Pick<ShopState, 'owned' | 'fav'> = { owned: [] }, showFlameColors = false): void {
    this.showFlameColors = showFlameColors;
    this.worn = worn;
    this.shop = shop;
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
    const worn = cycleWorn(this.worn, this.shop, now);
    const tr = trackLook(worn);
    const ul = ultraLook(worn);
    const sp = sparkLook(worn);
    const power = this.ultraOnly || (this.showFlameColors && (sp.flame || sp.fx) && this.time % 4 >= 2);
    const beam = 'rgb(' + ultraBeam(ul, now).map(v => Math.round(v*255)).join(' ') + ')';
    const light = `rgb(${ultraAt(ul, now).map((v) => Math.round(v * 255)).join(' ')})`;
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
    g.fillStyle = '#0c0b12';
    g.fill();
    {
      // Kafel kładziony wiersz po wierszu: szerokość i miejsce na kaflu z tej samej perspektywy co nuty.
      const tile = this.tile;
      const tint = power ? beam : cssHex(tr.edge);
      if (this.tileKey !== tr.pattern+tint) {
        this.tileKey = tr.pattern+tint;
        // Dwa kolory i wypukłość z kanałów kafla, jak w materiale deski (`trackSurface.ts`).
        const mask = trackTile(tr.pattern);
        const half = mask.width / 2;
        tile.width = tile.height = half;
        const ctx = tile.getContext('2d', { willReadFrequently: true })!;
        ctx.drawImage(mask,0,0,half,half);
        const image = ctx.getImageData(0,0,half,half);
        const px = image.data;
        const first = power ? ultraBeam(ul, now) : rgbOf(tr.edge);
        const second = power ? (ul.cycle ? ultraNext(ul, now) : first.map((v) => v + (1 - v) * 0.3)) : rgbOf(tr.second ?? tr.edge);
        for (let i = 0; i < px.length; i += 4) {
          const [r, bevel, b] = [px[i]!, (px[i + 1]! - 128) / 128, px[i + 2]!];
          const lit = 1 + 0.8 * bevel;
          for (let k = 0; k < 3; k++) px[i + k] = (r * first[k]! + b * second[k]!) * lit + Math.max(0, bevel) * 90;
        }
        ctx.putImageData(image,0,0);
      }
      const S = tile.width;
      g.globalCompositeOperation = 'screen';
      for (let y = Math.ceil(far.y); y < near.y; y += 2) {
        const k = 0.3125 + (0.6875 * (y - topY)) / (hitY - topY);
        const d = (1 / k - 1) / 2.2;
        const v = d * PREVIEW_TILES + (tr.still ? 0 : (this.time * PREVIEW_TILES) / AHEAD);
        const row = Math.floor((1 - (v - Math.floor(v))) * S) % S;
        g.globalAlpha = .11 + Math.min(1,k*k)*(power ? .64 : .30);
        g.drawImage(tile, 0, row, S, 1, W / 2 - half * k, y, half * 2 * k, 2);
      }
      g.globalAlpha = 1;
      g.globalCompositeOperation = 'source-over';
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
    g.strokeStyle = power ? light : cssHex(tr.edge);
    g.lineWidth = 5;
    for (const side of [-1, 1]) {
      g.beginPath();
      g.moveTo(W / 2 + side * half * far.k, far.y);
      g.lineTo(W / 2 + side * half * near.k, near.y);
      g.stroke();
      if (power) {
        g.save();
        g.strokeStyle = beam;
        g.shadowColor = beam;
        g.shadowBlur = 9;
        g.lineWidth = 2;
        g.beginPath();
        for (let i=0; i<10; i++) {
          const d = (i/10 + 1 - this.time*.6 % 1) % 1;
          const a = at(d), b = at(d+.045);
          g.moveTo(W/2 + side*half*a.k,a.y);
          g.lineTo(W/2 + side*(half+15)*b.k,b.y);
        }
        g.stroke();
        g.restore();
      }
    }
    LANES.forEach((c, lane) => {
      g.strokeStyle = c;
      g.lineWidth = 5;
      g.beginPath();
      g.ellipse(laneX(lane, 1), hitY, 28, 13, 0, 0, Math.PI * 2);
      g.stroke();
    });
    const hits: [number, number, number][] = [];
    for (const [t0, lane, phrase] of [...NOTES].reverse()) {
      const wait = (((t0 - this.time) % LOOP) + LOOP) % LOOP;
      if (wait < AHEAD) {
        const { y, k } = at(wait / AHEAD);
        g.globalAlpha = Math.min(1, (AHEAD - wait) * 4);
        g.fillStyle = phrase || power ? light : LANES[lane]!;
        g.beginPath();
        g.ellipse(laneX(lane, k), y, 26 * k, 11 * k, 0, 0, Math.PI * 2);
        g.fill();
        g.fillStyle = '#fff';
        g.beginPath();
        g.ellipse(laneX(lane, k), y - 2 * k, 11 * k, 5 * k, 0, 0, Math.PI * 2);
        g.fill();
        g.globalAlpha = 1;
      }
      const flash = (this.time-t0+LOOP)%LOOP;
      if (!sp.flame && !sp.fx && flash < .21) {
        g.save();
        g.translate(laneX(lane,1),hitY);
        g.scale(1,.66);
        const halo = g.createRadialGradient(0,0,0,0,0,32+flash*130);
        halo.addColorStop(0,'white');
        halo.addColorStop(.42,power ? light : sp.colors ? cssHex(sp.colors[0]) : LANES[lane]!);
        halo.addColorStop(1,'transparent');
        g.fillStyle = halo;
        g.globalAlpha = 1-flash/.21;
        g.fillRect(-62,-62,124,124);
        g.restore();
      }
      if (sp.fx) {
        if (flash < FX_LIFE) hits.push([lane, flash, t0 + Math.floor((this.time - t0) / LOOP) * 1.7]);
      } else if (sp.flame) {
        const age = (this.time - t0 + LOOP) % LOOP;
        if (age < BLAZE_LIFE) {
          g.save();
          g.translate(laneX(lane,1),hitY);
          g.scale(.64,.64);
          g.translate(-64,-144);
          drawBlaze(g,age,power ? beam : undefined, lane*3.5);
          g.restore();
        }
      } else if (Math.floor((from - t0) / LOOP) !== Math.floor((this.time - t0) / LOOP)) {
        for (let i = 0; i < 22; i++) {
          const a = Math.random() * Math.PI;
          const v = 110 + Math.random() * 170;
          const color = sp.colors ? cssHex(sp.colors[Math.floor(Math.random() * sp.colors.length)]!) : this.ultraOnly ? light : LANES[lane]!;
          this.sparks.push({ x: laneX(lane, 1), y: hitY, vx: Math.cos(a) * v * 0.7, vy: -Math.sin(a) * v, life: 0.35 + Math.random() * 0.35, color });
        }
      }
    }
    // Efekty na wierzchu nut, w kolejności trafień.
    for (const [lane, age, seed] of hits.sort((a, b) => b[1] - a[1])) {
      const [r, gr, b] = ultraAt(ul, now);
      g.save();
      g.translate(laneX(lane, 1), hitY);
      g.scale(0.86, 0.86);
      const color = power ? (Math.round(r * 255) << 16) | (Math.round(gr * 255) << 8) | Math.round(b * 255) : parseInt(LANES[lane]!.slice(1), 16);
      drawHitFx(g, sp.fx!, age, color, seed);
      g.restore();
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
