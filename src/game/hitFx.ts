/**
 * Efekty trafień ze sklepu (0.5.77), każdy rysowany tak jak domyślny ogień (`blaze.ts`): mała animacja na canvasie
 * nad przyciskiem, wspólna dla gry (`hitSparks.ts`) i podglądu w sklepie. Kształty są cieniowane raz i trzymane
 * w pamięci, więc klatka to tylko kilkanaście `drawImage`.
 */
import { drawSpark, type SparkShape } from './shopLook';
import { drawBlaze } from './blaze';

export type HitFx = 'stars' | 'notes' | 'pixels' | 'bubbles' | 'hearts' | 'picks' | 'snow' | 'inferno' | 'gems' | 'bolts'
  | 'skull' | 'confetti' | 'coins' | 'rainbow' | 'water' | 'petals' | 'firework' | 'plasma' | 'phoenix';

export const FX_W = 192;
export const FX_H = 224;
/** Środek przycisku na canvasie. */
export const FX_X = 96;
export const FX_Y = 176;
export const FX_LIFE = 0.38;

type G = CanvasRenderingContext2D;
const sprites = new Map<string, HTMLCanvasElement>();
const hex = (n: number): string => `#${n.toString(16).padStart(6, '0')}`;
/** Kolor zmieszany z bielą (k > 0) albo czernią (k < 0). */
function shade(color: number, k: number): string {
  const to = k > 0 ? 255 : 0;
  const m = Math.abs(k);
  return `rgb(${[16, 8, 0].map((s) => Math.round(((color >> s) & 255) * (1 - m) + to * m)).join(' ')})`;
}
/** Ultra płynnie zmienia kolor, więc odcienie zaokrąglamy, żeby kształtów nie przybywało bez końca. */
const step = (color: number): number => {
  const f = (s: number): number => Math.min(255, Math.round(((color >> s) & 255) / 36) * 36);
  return (f(16) << 16) | (f(8) << 8) | f(0);
};

function cached(key: string, size: number, draw: (g: G) => void): HTMLCanvasElement {
  let c = sprites.get(key);
  if (!c) {
    if (sprites.size > 300) sprites.clear();
    c = document.createElement('canvas');
    c.width = c.height = size;
    draw(c.getContext('2d', { willReadFrequently: true })!);
    sprites.set(key, c);
  }
  return c;
}

type Piece = SparkShape | 'petal' | 'drop' | 'paper' | 'bubble';
function piece(shape: Piece, color: number): HTMLCanvasElement {
  return cached(`${shape}${color}`, 64, (g) => {
    const metal = g.createLinearGradient(14, 8, 48, 56);
    metal.addColorStop(0, shade(color, 0.75));
    metal.addColorStop(0.45, hex(color));
    metal.addColorStop(1, shade(color, -0.45));
    if (shape === 'bubble') {
      const film = g.createRadialGradient(32, 32, 12, 32, 32, 25);
      film.addColorStop(0, 'rgba(255,255,255,.04)');
      film.addColorStop(0.72, shade(color, 0.2).replace(')', ' / .22)'));
      film.addColorStop(0.92, shade(color, 0.55).replace(')', ' / .95)'));
      film.addColorStop(1, 'rgba(255,255,255,0)');
      g.fillStyle = film;
      g.fillRect(0, 0, 64, 64);
      g.fillStyle = 'rgba(255,255,255,.95)';
      g.beginPath();
      g.ellipse(23, 21, 6, 3.4, -0.7, 0, 7);
      g.ellipse(42, 45, 3, 1.6, -0.7, 0, 7);
      g.fill();
      return;
    }
    // Poświata pod kształtem, sam kształt z połyskiem i jasną krawędzią.
    g.shadowColor = hex(color);
    g.shadowBlur = 9;
    g.fillStyle = metal;
    const path = (): void => {
      if (shape === 'petal') {
        g.beginPath();
        g.moveTo(32, 55);
        g.bezierCurveTo(6, 40, 12, 12, 27, 10);
        g.lineTo(32, 17);
        g.lineTo(37, 10);
        g.bezierCurveTo(52, 12, 58, 40, 32, 55);
        g.fill();
      } else if (shape === 'drop') {
        g.beginPath();
        g.moveTo(32, 8);
        g.bezierCurveTo(37, 24, 48, 31, 48, 41);
        g.arc(32, 41, 16, 0, Math.PI);
        g.bezierCurveTo(16, 31, 27, 24, 32, 8);
        g.fill();
      } else if (shape === 'snow') {
        g.strokeStyle = metal;
        g.lineWidth = 3.4;
        g.lineCap = 'round';
        g.save();
        g.translate(32, 32);
        for (let i = 0; i < 6; i++) {
          g.stroke(new Path2D('M0 0V-25 M-8 -24L0 -16L8 -24 M-6 -14L0 -8L6 -14'));
          g.rotate(Math.PI / 3);
        }
        g.restore();
      } else if (shape === 'dot' || shape === 'coin') {
        g.beginPath();
        g.arc(32, 32, shape === 'dot' ? 18 : 24, 0, 7);
        g.fill();
      } else if (shape === 'paper') g.fillRect(16, 21, 32, 22);
      else drawSpark(g, shape, 32, 32, 46);
    };
    path();
    g.shadowBlur = 0;
    g.globalCompositeOperation = 'source-atop';
    const gloss = g.createLinearGradient(0, 8, 0, 34);
    gloss.addColorStop(0, 'rgba(255,255,255,.75)');
    gloss.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = gloss;
    g.beginPath();
    g.ellipse(27, 16, 21, 15, -0.4, 0, 7);
    g.fill();
    if (shape === 'coin') {
      g.strokeStyle = shade(color, -0.5);
      g.lineWidth = 3;
      g.beginPath();
      g.arc(32, 32, 16, 0, 7);
      g.stroke();
      g.fillStyle = shade(color, -0.55);
      g.font = '900 23px "Exo 2", sans-serif';
      g.textAlign = 'center';
      g.fillText('U', 32, 40);
    }
    if (shape === 'diamond') {
      g.strokeStyle = 'rgba(255,255,255,.8)';
      g.lineWidth = 1.6;
      g.stroke(new Path2D('M10 26H54 M24 26L32 54L40 26 M24 26L28 12 M40 26L36 12'));
    }
  });
}
const glow = (color: number): HTMLCanvasElement =>
  cached(`glow${color}`, 96, (g) => {
    const r = g.createRadialGradient(48, 48, 0, 48, 48, 48);
    r.addColorStop(0, 'rgba(255,255,255,1)');
    r.addColorStop(0.16, shade(color, 0.7));
    r.addColorStop(0.42, shade(color, 0).replace(')', ' / .55)'));
    r.addColorStop(1, shade(color, 0).replace(')', ' / 0)'));
    g.fillStyle = r;
    g.fillRect(0, 0, 96, 96);
  });
const rays = (color: number): HTMLCanvasElement =>
  cached(`rays${color}`, 160, (g) => {
    g.translate(80, 80);
    for (let i = 0; i < 14; i++) {
      const len = i % 2 ? 46 : 76;
      const f = g.createLinearGradient(0, 0, 0, -len);
      f.addColorStop(0, '#fff');
      f.addColorStop(0.4, shade(color, 0.35));
      f.addColorStop(1, shade(color, 0).replace(')', ' / 0)'));
      g.fillStyle = f;
      g.beginPath();
      g.moveTo(-3.4, 0);
      g.lineTo(0, -len);
      g.lineTo(3.4, 0);
      g.fill();
      g.rotate(Math.PI / 7);
    }
  });

/** Stała liczba „losowa” 0–1 dla cząstki `i` tego trafienia. */
const rnd = (seed: number, i: number, k: number): number => {
  const v = Math.sin(seed * 12.9898 + i * 78.233 + k * 37.719) * 43758.5453;
  return v - Math.floor(v);
};

function put(g: G, img: HTMLCanvasElement, x: number, y: number, size: number, turn = 0, alpha = 1, flip = 1): void {
  if (alpha <= 0.01 || size < 0.5) return;
  g.save();
  g.globalAlpha *= Math.min(1, alpha);
  g.translate(x, y);
  g.rotate(turn);
  g.scale(flip, 1);
  g.drawImage(img, -size / 2, -size / 2, size, size);
  g.restore();
}

interface Fountain {
  n: number;
  size: number;
  /** Rozrzut na boki i wysokość wyrzutu (px / życie efektu). */
  wide: number;
  high: number;
  fall: number;
  spin?: number;
  /** Obrót wokół własnej osi (monety, papierki): ile razy w czasie efektu. */
  tumble?: number;
  trail?: number;
  float?: number;
}
function fountain(g: G, t: number, seed: number, shape: Piece, colors: number[], o: Fountain): void {
  for (let i = 0; i < o.n; i++) {
    const side = (i + 0.5) / o.n - 0.5 + (rnd(seed, i, 1) - 0.5) * 0.25;
    const vx = side * 2 * o.wide;
    const vy = -o.high * (0.62 + 0.5 * rnd(seed, i, 2)) * (1 - 0.35 * Math.abs(side));
    const at = (q: number): [number, number] => [
      vx * (1 - (1 - q) ** 1.6) + (o.float ? Math.sin(q * 9 + i * 2.1) * o.float * q : 0),
      vy * (1 - (1 - q) ** 1.8) + o.fall * q * q,
    ];
    const color = colors[Math.floor(rnd(seed, i, 3) * colors.length)]!;
    const [x, y] = at(t);
    const alpha = Math.min(1, (1 - t) * 2.6);
    if (o.trail) {
      const [a, b] = at(Math.max(0, t - 0.16));
      const line = g.createLinearGradient(a, b, x, y);
      line.addColorStop(0, shade(color, 0).replace(')', ' / 0)'));
      line.addColorStop(1, shade(color, 0.45));
      g.globalAlpha = alpha * 0.85;
      g.strokeStyle = line;
      g.lineWidth = o.trail * (1 - t * 0.6);
      g.lineCap = 'round';
      g.beginPath();
      g.moveTo(a, b);
      g.lineTo(x, y);
      g.stroke();
      g.globalAlpha = 1;
    }
    const size = o.size * (0.65 + 0.6 * rnd(seed, i, 4)) * Math.min(1, 0.35 + t * 5) * (1 - 0.45 * t * t);
    const flip = o.tumble ? Math.cos((t * o.tumble + rnd(seed, i, 5)) * Math.PI * 2) : 1;
    put(g, piece(shape, color), x, y, size, (rnd(seed, i, 6) - 0.5) * 1.4 + (o.spin ?? 0) * t * Math.sign(side), alpha, Math.abs(flip) < 0.12 ? 0.12 : flip);
  }
}

/** Błysk w chwili trafienia: poświata i promienie. */
function burst(g: G, t: number, color: number, seed: number, size = 1, beams = 1): void {
  const k = 1 - t;
  put(g, glow(color), 0, -6, (70 + 70 * Math.sqrt(t)) * size, 0, k ** 3 * 1.2);
  if (beams) put(g, rays(color), 0, -6, (64 + 120 * Math.sqrt(t)) * size, seed + t * 0.5, k ** 3 * beams);
}

function lightning(g: G, t: number, seed: number, x: number, y: number, color: number, width: number): void {
  const draw = (): void => {
    g.beginPath();
    g.moveTo(0, 0);
    const n = 8;
    for (let i = 1; i <= n; i++) {
      const q = i / n;
      const jag = i === n ? 0 : (rnd(seed, i, 7) - 0.5) * 30;
      g.lineTo(x * q + jag, y * q + (rnd(seed, i, 8) - 0.5) * 9);
      if (i === 4 || i === 6) {
        const bx = x * q + jag;
        g.lineTo(bx + (rnd(seed, i, 9) - 0.5) * 60, y * q - 14 - 16 * rnd(seed, i, 10));
        g.moveTo(bx, y * q);
      }
    }
    g.stroke();
  };
  g.lineJoin = 'round';
  g.lineCap = 'round';
  const a = Math.min(1, (1 - t) * 2);
  for (const [w, ink, alpha] of [[width * 3.4, shade(color, 0), 0.22], [width * 1.6, shade(color, 0.25), 0.6], [width * 0.6, '#ffffff', 1]] as const) {
    g.globalAlpha = a * alpha;
    g.lineWidth = w;
    g.strokeStyle = ink;
    draw();
  }
  g.globalAlpha = 1;
}

const RAINBOW = [0xff5a6b, 0xffa63a, 0xffe14a, 0x5ae87a, 0x4ab8ff, 0xb07aff];

/**
 * Klatka efektu w wieku `age` sekund; środek przycisku w (0, 0) bieżącego układu, góra to ujemne y.
 * `lane` = kolor progu albo Ultra, `seed` stałe dla jednego trafienia.
 */
export function drawHitFx(g: G, fx: HitFx, age: number, lane: number, seed: number): void {
  const t = age / FX_LIFE;
  if (t < 0 || t >= 1) return;
  const color = step(lane);
  g.save();
  switch (fx) {
    case 'stars':
      burst(g, t, color, seed);
      fountain(g, t, seed, 'star', [color, color, 0xffffff], { n: 9, size: 38, wide: 84, high: 146, fall: 46, spin: 4, trail: 7 });
      break;
    case 'rainbow':
      burst(g, t, 0xffffff, seed, 1.05);
      // Sześć barwnych smug rozchodzi się łukiem, a na końcu każdej leci gwiazda.
      RAINBOW.forEach((c, i) => {
        const a = -Math.PI / 2 + (i - 2.5) * 0.2;
        const head = 136 * (1 - (1 - t) ** 2.2);
        const tail = head * Math.min(1, t * 1.35);
        const px = (r: number): number => Math.cos(a + r * 0.0006 * (i - 2.5)) * r;
        const py = (r: number): number => Math.sin(a + r * 0.0006 * (i - 2.5)) * r;
        const line = g.createLinearGradient(px(tail), py(tail), px(head), py(head));
        line.addColorStop(0, shade(c, 0).replace(')', ' / 0)'));
        line.addColorStop(1, shade(c, 0.2));
        g.globalAlpha = Math.min(1, (1 - t) * 2.4);
        g.strokeStyle = line;
        g.lineWidth = 11 * (1 - t * 0.5);
        g.lineCap = 'round';
        g.beginPath();
        g.moveTo(px(tail), py(tail));
        g.lineTo(px(head), py(head));
        g.stroke();
        put(g, piece('star', c), px(head), py(head), 36, t * 5 + i, 1);
      });
      g.globalAlpha = 1;
      break;
    case 'notes': {
      burst(g, t, color, seed, 0.9, 0.6);
      // Drgająca struna, z której ulatują nuty.
      g.globalAlpha = (1 - t) ** 1.4;
      for (const [w, ink] of [[7, shade(color, 0)], [2.4, '#ffffff']] as const) {
        g.strokeStyle = ink;
        g.lineWidth = w;
        g.beginPath();
        for (let x = -84; x <= 84; x += 6) g.lineTo(x, -8 + Math.cos((x / 84) * Math.PI * 1.5) * Math.sin(t * 34) * 15 * (1 - t) * (1 - (x / 84) ** 2));
        g.stroke();
      }
      g.globalAlpha = 1;
      fountain(g, t, seed, 'note', [color, 0xffffff, step(0xffd45c)], { n: 6, size: 48, wide: 66, high: 150, fall: 0, float: 13, spin: 0.5 });
      break;
    }
    case 'pixels': {
      // Ogień z klocków: kolumny rosną i kruszą się od góry.
      const B = 9;
      const ramp = [0xffffff, 0xfff3a0, 0xffb52e, color, step(((color >> 1) & 0x7f7f7f))];
      const power = Math.min(1, t * 5) * (1 - t) ** 0.7;
      const frame = Math.floor(t * 14);
      for (let c = -5; c <= 5; c++) {
        const h = Math.round((15 - Math.abs(c) * 2.1) * power * (0.65 + 0.6 * rnd(seed + frame, c, 1)));
        for (let r = 0; r < h; r++) {
          const heat = (r + Math.abs(c) * 0.9) / 14 + rnd(seed + frame, c * 31 + r, 2) * 0.16;
          if (r > h - 3 && rnd(seed + frame, c * 17 + r, 3) < 0.4) continue;
          g.fillStyle = hex(ramp[Math.min(4, Math.floor(heat * 5))]!);
          g.fillRect(c * B - B / 2, -r * B - B, B - 1, B - 1);
        }
      }
      for (let i = 0; i < 9; i++) {
        const x = (rnd(seed, i, 4) - 0.5) * 170 * t;
        const y = -150 * rnd(seed, i, 5) * (1 - (1 - t) ** 2) - 20 + 40 * t * t;
        g.globalAlpha = 1 - t;
        g.fillStyle = i % 2 ? hex(color) : '#fff3a0';
        g.fillRect(Math.round(x / B) * B, Math.round(y / B) * B, B - 2, B - 2);
      }
      break;
    }
    case 'bubbles':
      burst(g, t, color, seed, 0.8, 0);
      fountain(g, t, seed, 'bubble', [color, 0xffffff, 0xc77dff, 0x7de8ff], { n: 10, size: 46, wide: 70, high: 150, fall: -6, float: 9 });
      for (let i = 0; i < 3; i++) {
        // Bańki pękają drobnymi kropelkami.
        const p = (t - 0.45 - i * 0.13) / 0.3;
        if (p <= 0 || p >= 1) continue;
        g.fillStyle = `rgba(255,255,255,${(1 - p).toFixed(2)})`;
        for (let k = 0; k < 7; k++) g.fillRect((i - 1) * 44 + Math.cos(k * 0.9) * 22 * p, -92 - i * 14 + Math.sin(k * 0.9) * 22 * p, 3, 3);
      }
      break;
    case 'hearts': {
      burst(g, t, 0xff4a7a, seed, 0.9, 0);
      const beat = 1 + 0.28 * Math.sin(Math.min(1, t * 2.2) * Math.PI);
      put(g, piece('heart', 0xff3a62), 0, -34 - 30 * t, 88 * Math.min(1, 0.3 + t * 6) * beat * (1 - 0.3 * t), 0, (1 - t) * 1.9);
      fountain(g, t, seed, 'heart', [0xff4a6a, 0xff7ab0, 0xffb0d0], { n: 7, size: 34, wide: 82, high: 140, fall: 0, float: 10 });
      break;
    }
    case 'picks':
      burst(g, t, color, seed);
      fountain(g, t, seed, 'pick', [color, 0xf4ead2, 0x8a5a36], { n: 8, size: 46, wide: 84, high: 150, fall: 64, spin: 5, tumble: 1.6 });
      break;
    case 'snow':
      for (let i = 0; i < 5; i++) put(g, glow(0xa8e0ff), (i - 2) * 30 * (0.5 + t), -14 - 12 * rnd(seed, i, 1), 60 + 60 * t, 0, (1 - t) * 0.5);
      put(g, piece('snow', 0xc8f0ff), 0, -52 * (0.4 + 0.6 * t), 104 * Math.min(1, 0.3 + t * 4), t * 1.4 + seed, (1 - t) * 1.7);
      fountain(g, t, seed, 'snow', [0xffffff, 0xc8f0ff, 0x9bd8ff], { n: 9, size: 30, wide: 86, high: 130, fall: 26, spin: 3, float: 9 });
      break;
    case 'inferno':
      g.save();
      g.scale(1.22, 1.18);
      g.translate(-64, -144);
      drawBlaze(g, age * 0.67, undefined, seed);
      g.restore();
      fountain(g, t, seed, 'dot', [0xfff0a0, 0xffb52e, 0xff6a1f, 0xff3010], { n: 14, size: 12, wide: 66, high: 178, fall: 0, float: 12, trail: 4 });
      break;
    case 'gems':
      burst(g, t, 0x9be7ff, seed, 1.05);
      fountain(g, t, seed, 'diamond', [0xd8fbff, 0x8fe8ff, 0xb8a8ff, 0xffb8ec], { n: 8, size: 44, wide: 82, high: 146, fall: 60, spin: 2, tumble: 1 });
      for (let i = 0; i < 5; i++) {
        const p = (t * 1.6 + rnd(seed, i, 2)) % 1;
        put(g, rays(0xffffff), (rnd(seed, i, 3) - 0.5) * 130, -24 - 100 * rnd(seed, i, 4), 44 * Math.sin(p * Math.PI), 0, (1 - t) * 1.2);
      }
      break;
    case 'bolts': {
      burst(g, t, 0x7ab8ff, seed, 1, 0.5);
      const flicker = seed * 7 + Math.floor(t * 11);
      for (let i = 0; i < 4; i++) lightning(g, t, flicker + i * 5.3, (i - 1.5) * 46, -(150 - Math.abs(i - 1.5) * 26), i % 2 ? 0x8fd0ff : 0xffe98a, 4);
      break;
    }
    case 'plasma': {
      const r = 22 + 46 * Math.sqrt(t);
      put(g, glow(color), 0, -40, r * 3.2, 0, (1 - t) * 1.5);
      const flicker = seed * 5 + Math.floor(t * 13);
      g.save();
      g.translate(0, -40);
      for (let i = 0; i < 7; i++) {
        const a = (i / 7) * Math.PI * 2 + seed;
        lightning(g, t, flicker + i * 3.1, Math.cos(a) * r, Math.sin(a) * r, i % 2 ? color : 0xff7af0, 3.2);
      }
      g.globalAlpha = (1 - t) ** 1.3;
      for (const [w, ink] of [[9, shade(color, 0)], [3, '#ffffff']] as const) {
        g.strokeStyle = ink;
        g.lineWidth = w * (1 - t * 0.6);
        g.beginPath();
        for (let i = 0; i <= 40; i++) {
          const a = (i / 40) * Math.PI * 2;
          const q = r + Math.sin(a * 7 + t * 30) * 4;
          g.lineTo(Math.cos(a) * q, Math.sin(a) * q);
        }
        g.stroke();
      }
      g.restore();
      break;
    }
    case 'skull': {
      g.save();
      g.scale(1.1, 1.12);
      g.translate(-64, -144);
      drawBlaze(g, age * 0.67, '#7dffb0', seed);
      g.restore();
      const rise = 1 - (1 - t) ** 2;
      put(g, piece('skull', 0xe8f4e0), 0, -30 - 58 * rise, 92 * Math.min(1, 0.35 + t * 4) * (1 + t * 0.2), Math.sin(t * 9 + seed) * 0.1, (1 - t) * 2.2);
      break;
    }
    case 'confetti':
      burst(g, t, 0xffffff, seed, 0.9, 0.7);
      for (let i = 0; i < 4; i++) {
        // Serpentyny.
        const c = [0xff4a6a, 0xffd23f, 0x3fa9ff, 0x3ddc5a][i]!;
        const a = -Math.PI / 2 + (i - 1.5) * 0.46;
        const reach = 150 * (1 - (1 - t) ** 2);
        g.globalAlpha = Math.min(1, (1 - t) * 2.2);
        g.strokeStyle = hex(c);
        g.lineWidth = 5;
        g.beginPath();
        for (let q = 0; q <= 1; q += 0.05) {
          const r = reach * (0.35 + 0.65 * q);
          const w = Math.sin(q * 15 + t * 12 + i) * 8;
          g.lineTo(Math.cos(a) * r - Math.sin(a) * w, Math.sin(a) * r + Math.cos(a) * w + 30 * t * t);
        }
        g.stroke();
      }
      g.globalAlpha = 1;
      fountain(g, t, seed, 'paper', [0xff4a6a, 0xffd23f, 0x3ddc5a, 0x3fa9ff, 0xc77dff, 0xffffff], { n: 18, size: 26, wide: 92, high: 160, fall: 62, spin: 5, tumble: 2.4, float: 7 });
      break;
    case 'coins':
      burst(g, t, 0xffc93a, seed);
      fountain(g, t, seed, 'coin', [0xffd23f, 0xffc02e, 0xffe06a], { n: 9, size: 42, wide: 80, high: 168, fall: 84, tumble: 2.2 });
      for (let i = 0; i < 4; i++) put(g, rays(0xfff0b0), (rnd(seed, i, 3) - 0.5) * 120, -30 - 90 * rnd(seed, i, 4), 40 * Math.sin(((t * 1.5 + i * 0.27) % 1) * Math.PI), 0, 1 - t);
      break;
    case 'water': {
      // Korona wody: ścianka, która wyrasta z przycisku, i krople na jej szczycie.
      const h = 86 * Math.sin(Math.min(1, t * 1.25) * Math.PI);
      const w = 34 + 32 * Math.sqrt(t);
      g.globalAlpha = Math.min(1, (1 - t) * 2.2);
      const wall = g.createLinearGradient(0, 8, 0, -h);
      wall.addColorStop(0, 'rgba(70,170,255,.75)');
      wall.addColorStop(0.7, 'rgba(150,225,255,.6)');
      wall.addColorStop(1, 'rgba(255,255,255,.95)');
      g.fillStyle = wall;
      g.beginPath();
      g.moveTo(-w * 0.72, 6);
      for (let i = 0; i <= 8; i++) {
        const q = i / 4 - 1;
        g.quadraticCurveTo(w * (q - 0.125) * 1.1, -h * 0.34, w * q * 1.12, -h * (i % 2 ? 1 : 0.62) * (1 - 0.22 * q * q));
      }
      g.lineTo(w * 0.72, 6);
      g.quadraticCurveTo(0, 26, -w * 0.72, 6);
      g.fill();
      g.strokeStyle = `rgba(220,248,255,${(1 - t).toFixed(2)})`;
      for (const k of [1, 1.5]) {
        g.lineWidth = 4 * (1 - t);
        g.beginPath();
        g.ellipse(0, 4, w * k, w * k * 0.3, 0, 0, 7);
        g.stroke();
      }
      fountain(g, t, seed, 'drop', [0x6ac8ff, 0xb8ecff, 0xffffff], { n: 12, size: 25, wide: 88, high: 160, fall: 104 });
      break;
    }
    case 'petals':
      burst(g, t, 0xff9ac8, seed, 0.95, 0.4);
      fountain(g, t, seed, 'petal', [0xffb8d8, 0xff8ab8, 0xffe4f0], { n: 14, size: 34, wide: 90, high: 142, fall: 34, spin: 3, tumble: 0.9, float: 14 });
      break;
    case 'firework': {
      // Raca wzlatuje i wybucha kulą iskier.
      const up = Math.min(1, t / 0.24);
      const cy = -92 * (1 - (1 - up) ** 2);
      if (t < 0.24) {
        g.strokeStyle = '#fff0c0';
        g.lineWidth = 5;
        g.lineCap = 'round';
        g.beginPath();
        g.moveTo(0, cy * 0.45);
        g.lineTo(0, cy);
        g.stroke();
        put(g, glow(color), 0, cy, 56);
        break;
      }
      const q = (t - 0.24) / 0.76;
      put(g, glow(color), 0, cy, 90 + 90 * q, 0, (1 - q) ** 2 * 1.2);
      g.lineCap = 'round';
      for (let ring = 0; ring < 2; ring++)
        for (let i = 0; i < 16; i++) {
          const a = (i / 16) * Math.PI * 2 + ring * 0.2 + seed;
          const r = (ring ? 50 : 84) * (1 - (1 - q) ** 2.4);
          const b = r * (0.5 + 0.35 * q);
          const c = ring ? 0xffe08a : color;
          g.globalAlpha = (1 - q) ** 0.8;
          g.strokeStyle = shade(c, 0.35);
          g.lineWidth = 3.4 * (1 - q * 0.5);
          g.beginPath();
          g.moveTo(Math.cos(a) * b, cy + Math.sin(a) * b + 20 * q * q);
          g.lineTo(Math.cos(a) * r, cy + Math.sin(a) * r + 26 * q * q);
          g.stroke();
          put(g, glow(c), Math.cos(a) * r, cy + Math.sin(a) * r + 26 * q * q, 17);
        }
      break;
    }
    case 'phoenix': {
      // Ognisty ptak: skrzydła rozkładają się z płomienia.
      g.save();
      g.scale(0.72, 0.86);
      g.translate(-64, -144);
      drawBlaze(g, age * 0.67, undefined, seed);
      g.restore();
      const open = 1 - (1 - Math.min(1, t * 2.2)) ** 2;
      const lift = -40 - 42 * t;
      const a = Math.min(1, (1 - t) * 2.4);
      for (const side of [-1, 1]) {
        for (let i = 0; i < 8; i++) {
          const q = i / 7;
          const turn = (0.25 + q * 1.15 * open + Math.sin(t * 10) * 0.08);
          const len = (92 - 34 * q) * (0.35 + 0.65 * open);
          g.save();
          g.translate(side * 5, lift + q * 13);
          g.scale(side, 1);
          g.rotate(turn);
          const f = g.createLinearGradient(0, 0, 0, -len);
          f.addColorStop(0, '#fffbe0');
          f.addColorStop(0.4, '#ffc93a');
          f.addColorStop(0.8, '#ff6a1f');
          f.addColorStop(1, 'rgba(255,40,16,0)');
          g.globalAlpha = a;
          g.fillStyle = f;
          g.beginPath();
          g.moveTo(-5, 0);
          g.quadraticCurveTo(-15, -len * 0.6, 8, -len);
          g.quadraticCurveTo(16, -len * 0.45, 5, 0);
          g.fill();
          g.restore();
        }
      }
      g.globalAlpha = a;
      g.fillStyle = '#fff6d0';
      g.beginPath();
      g.moveTo(0, lift + 34);
      g.bezierCurveTo(-13, lift + 10, -10, lift - 12, -5, lift - 24);
      g.bezierCurveTo(-4, lift - 38, 8, lift - 38, 8, lift - 28);
      g.lineTo(19, lift - 24);
      g.lineTo(8, lift - 20);
      g.bezierCurveTo(11, lift - 4, 12, lift + 12, 0, lift + 34);
      g.fill();
      g.globalAlpha = 1;
      fountain(g, t, seed, 'dot', [0xfff0a0, 0xffb52e, 0xff5a1f], { n: 10, size: 11, wide: 84, high: 170, fall: 10, float: 10, trail: 4 });
      break;
    }
  }
  g.restore();
}

/** Kształty dla kolorów progów, zanim utwór się zacznie: cała animacja raz na boku. */
export function warmHitFx(fx: HitFx, colors: number[]): void {
  const c = document.createElement('canvas');
  c.width = FX_W;
  c.height = FX_H;
  const g = c.getContext('2d', { willReadFrequently: true })!;
  g.translate(FX_X, FX_Y);
  for (const color of colors) for (const t of [0.15, 0.35, 0.6]) drawHitFx(g, fx, t * FX_LIFE, color, color % 7);
}
