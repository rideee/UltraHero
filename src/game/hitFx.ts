/**
 * Efekty trafień ze sklepu (0.5.77, od nowa w 0.6.25: autor chciał ich na wzór płomieni i mniejszych, bo zasłaniały nuty).
 * Każdy ma ciało ze świecących języków, jak domyślny ogień, a w nim drobne kształty. Każdy rysowany tak jak domyślny ogień (`blaze.ts`): mała animacja na canvasie
 * nad przyciskiem, wspólna dla gry (`hitSparks.ts`) i podglądu w sklepie. Kształty są cieniowane raz i trzymane
 * w pamięci, więc klatka to tylko kilkanaście `drawImage`.
 */
import { drawSpark, type SparkShape } from './shopLook';

export type HitFx = 'stars' | 'notes' | 'pixels' | 'bubbles' | 'hearts' | 'picks' | 'snow' | 'inferno' | 'gems' | 'bolts'
  | 'skull' | 'confetti' | 'coins' | 'rainbow' | 'water' | 'petals' | 'firework' | 'plasma' | 'phoenix';

export const FX_W = 192;
export const FX_H = 224;
/** Środek przycisku na canvasie. */
export const FX_X = 96;
export const FX_Y = 176;
export const FX_LIFE = 0.36;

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
/** Mały błysk: krzyżyk światła, jak odblask na krysztale. */
const glint = (color: number): HTMLCanvasElement =>
  cached(`glint${color}`, 64, (g) => {
    g.translate(32, 32);
    for (const [len, wide] of [[30, 2.6], [17, 2]] as const) {
      for (let i = 0; i < 4; i++) {
        const f = g.createLinearGradient(0, 0, 0, -len);
        f.addColorStop(0, '#fff');
        f.addColorStop(0.35, shade(color, 0.5));
        f.addColorStop(1, shade(color, 0).replace(')', ' / 0)'));
        g.fillStyle = f;
        g.beginPath();
        g.moveTo(-wide, 0);
        g.lineTo(0, -len);
        g.lineTo(wide, 0);
        g.fill();
        g.rotate(Math.PI / 2);
      }
      g.rotate(Math.PI / 4);
    }
  });

/** Stała liczba „losowa” 0–1 dla cząstki `i` tego trafienia. */
const rnd = (seed: number, i: number, k: number): number => {
  const v = Math.sin(seed * 12.9898 + i * 78.233 + k * 37.719) * 43758.5453;
  return v - Math.floor(v);
};
const clear = (color: number, k = 0): string => shade(color, k).replace(')', ' / 0)');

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

/** Jak szybko efekt się rozpala i gaśnie: tak samo jak płomień. */
const power = (t: number): number => Math.min(1, 0.3 + 5 * t) * (1 - t) ** 0.55;
const fade = (t: number, k = 2.6): number => Math.min(1, (1 - t) * k);

interface Plume {
  /** Kolory od przycisku w górę. */
  ramp: number[];
  n?: number;
  /** Połowa szerokości przy przycisku, wysokość środkowego języka i jego grubość. */
  wide?: number;
  high?: number;
  thick?: number;
  sway?: number;
  speed?: number;
  alpha?: number;
  /** Każdy język w swoim kolorze (tęcza). */
  each?: boolean;
}
/** Języki światła z przycisku: to, co w płomieniach wygląda dobrze, w dowolnych kolorach. */
function plume(g: G, t: number, seed: number, o: Plume): void {
  const { ramp, n = 7, wide = 30, high = 112, thick = 11, sway = 10, speed = 15, alpha = 1 } = o;
  const p = power(t), a = fade(t) * alpha, mid = (n - 1) / 2;
  g.globalAlpha = a * 0.5;
  g.drawImage(glow(ramp[Math.min(1, ramp.length - 1)]!), -46, -62, 92, 92);
  const paint = (colors: number[], top: number): CanvasGradient => {
    const f = g.createLinearGradient(0, 6, 0, -top);
    f.addColorStop(0, 'rgba(255,255,255,0)');
    f.addColorStop(0.13, 'rgba(255,255,255,.5)');
    colors.forEach((c, i) => f.addColorStop(0.2 + (0.62 * i) / Math.max(1, colors.length - 1), shade(c, i ? 0 : 0.25)));
    f.addColorStop(1, clear(colors[colors.length - 1]!));
    return f;
  };
  const all = o.each ? null : paint(ramp, high * 1.12 * p);
  for (let i = 0; i < n; i++) {
    const side = mid ? (i - mid) / mid : 0;
    const phase = i * 3.8 + t * speed + seed;
    const h = high * (1 - 0.46 * Math.abs(side) + 0.2 * Math.cos(phase)) * p;
    const r = thick * (1 - 0.35 * Math.abs(side)) * (1 - t * 0.35);
    const x = side * wide;
    g.fillStyle = all ?? paint([ramp[i % ramp.length]!], h * 1.1);
    g.globalAlpha = a * (o.each ? 0.9 : 0.58 + 0.22 * Math.cos(phase));
    g.beginPath();
    for (const s of [-1, 1]) {
      for (let j = 0; j <= 18; j++) {
        const u = s < 0 ? j / 18 : 1 - j / 18;
        const drift = Math.sin(phase - u * 7) * sway + Math.sin(phase * 1.7 - u * 15) * sway * 0.35;
        g.lineTo(x * (1 + 0.25 * u) + drift * u + s * r * (1 - u) * (1 + 0.3 * Math.sin(phase - u * 13)), -u * h + 4 * (1 - side * side) * (1 - u));
      }
    }
    g.fill();
  }
  g.globalAlpha = 1;
}

interface Rise {
  n: number;
  size: number;
  /** Rozrzut na boki i wysokość (px pod koniec efektu). */
  wide: number;
  high: number;
  fall?: number;
  spin?: number;
  tumble?: number;
  float?: number;
  trail?: number;
}
/** Drobiny niesione przez ciepłe powietrze nad przyciskiem; każda rusza w innej chwili. */
function rise(g: G, t: number, seed: number, img: (i: number) => HTMLCanvasElement, tint: (i: number) => number, o: Rise): void {
  for (let i = 0; i < o.n; i++) {
    const late = 0.16 * rnd(seed, i, 7), q = (t - late) / (1 - late);
    if (q <= 0 || q >= 1) continue;
    const side = ((i + 0.5) / o.n - 0.5) * 2 * (0.7 + 0.5 * rnd(seed, i, 1));
    const top = o.high * (0.55 + 0.5 * rnd(seed, i, 2)) * (1 - 0.3 * Math.abs(side));
    const at = (k: number): [number, number] => [
      side * o.wide * (0.25 + 0.75 * (1 - (1 - k) ** 1.7)) + Math.sin(k * 8 + i * 2.1 + seed) * (o.float ?? 5) * k,
      -10 - top * (1 - (1 - k) ** 1.9) + (o.fall ?? 0) * k * k,
    ];
    const [x, y] = at(q), a = Math.min(1, q * 8) * fade(q, 2.4);
    if (o.trail) {
      const [bx, by] = at(Math.max(0, q - 0.2)), c = tint(i), f = g.createLinearGradient(bx, by, x, y);
      f.addColorStop(0, clear(c));
      f.addColorStop(1, shade(c, 0.5));
      g.globalAlpha = a * 0.8;
      g.strokeStyle = f;
      g.lineWidth = o.trail * (1 - 0.5 * q);
      g.lineCap = 'round';
      g.beginPath();
      g.moveTo(bx, by);
      g.lineTo(x, y);
      g.stroke();
      g.globalAlpha = 1;
    }
    const flip = o.tumble ? Math.cos((q * o.tumble + rnd(seed, i, 5)) * Math.PI * 2) : 1;
    put(g, img(i), x, y, o.size * (0.75 + 0.5 * rnd(seed, i, 4)) * (1 - 0.35 * q * q), (rnd(seed, i, 6) - 0.5) * 1.2 + (o.spin ?? 0) * q * Math.sign(side), a, Math.abs(flip) < 0.15 ? 0.15 : flip);
  }
}
const of = (shape: Piece, colors: number[]) => (i: number) => piece(shape, colors[i % colors.length]!);
const from = (colors: number[]) => (i: number) => colors[i % colors.length]!;
/** Iskierki bez kształtu, jak w ogniu. */
const embers = (g: G, t: number, seed: number, colors: number[], n = 9, wide = 44, high = 128): void =>
  rise(g, t, seed + 3, (i) => glow(colors[i % colors.length]!), from(colors), { n, size: 9, wide, high, float: 9, trail: 1.8 });
function glints(g: G, t: number, seed: number, color: number, n: number, wide: number, high: number, size = 26): void {
  for (let i = 0; i < n; i++) {
    const q = (t * 1.5 + rnd(seed, i, 11)) % 1;
    put(g, glint(color), (rnd(seed, i, 12) - 0.5) * 2 * wide, -16 - high * rnd(seed, i, 13), size * Math.sin(q * Math.PI), 0, fade(t, 1.8));
  }
}

/** Zygzak pioruna z odnogami: poświata, kolor i biały rdzeń. */
function lightning(g: G, a: number, seed: number, x0: number, y0: number, x: number, y: number, color: number, width: number, jag = 18): void {
  const line = new Path2D();
  line.moveTo(x0, y0);
  const n = 7, dx = x - x0, dy = y - y0, far = Math.hypot(dx, dy) || 1;
  for (let i = 1; i <= n; i++) {
    const q = i / n, off = i === n ? 0 : (rnd(seed, i, 7) - 0.5) * jag;
    const px = x0 + dx * q - (dy / far) * off, py = y0 + dy * q + (dx / far) * off;
    line.lineTo(px, py);
    if (i === 3 || i === 5) {
      const s = rnd(seed, i, 9) - 0.5;
      line.lineTo(px + (dx / far) * 12 - (dy / far) * s * 38, py + (dy / far) * 12 + (dx / far) * s * 38);
      line.moveTo(px, py);
    }
  }
  g.lineJoin = g.lineCap = 'round';
  for (const [w, ink, k] of [[width * 4, shade(color, 0), 0.2], [width * 1.9, shade(color, 0.2), 0.6], [width * 0.75, '#ffffff', 1]] as const) {
    g.globalAlpha = a * k;
    g.lineWidth = w;
    g.strokeStyle = ink;
    g.stroke(line);
  }
  g.globalAlpha = 1;
}

/** Pierścień rozchodzący się po przycisku. */
function ripple(g: G, t: number, color: number, r: number, width = 3): void {
  g.globalAlpha = (1 - t) ** 1.5;
  g.strokeStyle = shade(color, 0.45);
  g.lineWidth = width * (1 - t);
  g.beginPath();
  g.ellipse(0, 2, r * (0.5 + 0.7 * Math.sqrt(t)), r * (0.5 + 0.7 * Math.sqrt(t)) * 0.36, 0, 0, 7);
  g.stroke();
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
      plume(g, t, seed, { ramp: [0xffffff, color, color], n: 5, wide: 24, high: 96, sway: 7 });
      rise(g, t, seed, of('star', [color, 0xfff0a8, 0xffffff]), from([color, 0xfff0a8]), { n: 7, size: 25, wide: 50, high: 124, spin: 3, trail: 3 });
      glints(g, t, seed, color, 3, 40, 90);
      break;
    case 'rainbow':
      plume(g, t, seed, { ramp: RAINBOW, n: 6, wide: 38, high: 122, thick: 12, sway: 8, each: true });
      rise(g, t, seed, of('star', RAINBOW), from(RAINBOW), { n: 6, size: 23, wide: 52, high: 132, spin: 4, trail: 3.4 });
      glints(g, t, seed, 0xffffff, 3, 44, 100, 24);
      break;
    case 'notes':
      plume(g, t, seed, { ramp: [0xffffff, color, color], n: 5, wide: 22, high: 78, sway: 6 });
      // Struny, które jeszcze drgają po uderzeniu.
      for (let k = 0; k < 3; k++) {
        g.globalAlpha = fade(t, 1.6) * (1 - k * 0.22);
        g.strokeStyle = k ? shade(color, 0.35) : '#ffffff';
        g.lineWidth = 1.8;
        g.beginPath();
        for (let x = -36; x <= 36; x += 3) g.lineTo(x, -4 - k * 8 + Math.cos((x / 36) * Math.PI * (1.5 + k)) * Math.sin(t * 40 + k * 1.9) * 7 * (1 - t) * (1 - (x / 36) ** 2));
        g.stroke();
      }
      g.globalAlpha = 1;
      rise(g, t, seed, of('note', [color, 0xffffff, 0xffd878]), from([color]), { n: 5, size: 30, wide: 42, high: 134, float: 11, spin: 0.4 });
      break;
    case 'pixels': {
      // Ogień z klocków: kolumny migoczą i kruszą się od góry.
      const B = 6, p = power(t), frame = Math.floor(t * 12);
      const ramp = [0xffffff, 0xfff3a0, 0xffb52e, color, step((color >> 1) & 0x7f7f7f)];
      put(g, glow(color), 0, -22, 96, 0, 0.5 * fade(t));
      for (let c = -5; c <= 5; c++) {
        const h = Math.round((18 - Math.abs(c) * 2.7) * p * (0.62 + 0.6 * rnd(seed + frame, c, 1)));
        for (let r = 0; r < h; r++) {
          if (r > h - 4 && rnd(seed + frame, c * 17 + r, 3) < 0.38) continue;
          const heat = (r + Math.abs(c) * 1.3) / 17 + rnd(seed + frame, c * 31 + r, 2) * 0.16;
          g.fillStyle = hex(ramp[Math.min(4, Math.floor(heat * 5))]!);
          g.globalAlpha = 0.92 * fade(t, 3.4);
          g.fillRect(c * B - B / 2, -r * B - B + 4, B - 0.8, B - 0.8);
        }
      }
      for (let i = 0; i < 8; i++) {
        const q = 1 - (1 - t) ** 2;
        g.globalAlpha = fade(t, 1.6);
        g.fillStyle = i % 2 ? hex(color) : '#fff3a0';
        g.fillRect(Math.round(((rnd(seed, i, 4) - 0.5) * 100 * q) / B) * B, Math.round((-24 - 112 * rnd(seed, i, 5) * q) / B) * B, B - 1.5, B - 1.5);
      }
      break;
    }
    case 'bubbles': {
      const film = [color, 0x9fe8ff, 0xe0c0ff];
      plume(g, t, seed, { ramp: [0xeafcff, 0x8fe6ff, color], n: 5, wide: 26, high: 66, thick: 13, sway: 5, speed: 9, alpha: 0.7 });
      rise(g, t, seed, of('bubble', film), from(film), { n: 10, size: 25, wide: 48, high: 138, float: 9 });
      for (let i = 0; i < 4; i++) {
        // Bańki pękają drobnymi kropelkami.
        const p = (t - 0.4 - i * 0.11) / 0.24;
        if (p <= 0 || p >= 1) continue;
        g.fillStyle = `rgba(235,252,255,${(1 - p).toFixed(2)})`;
        for (let k = 0; k < 7; k++) {
          g.beginPath();
          g.arc((rnd(seed, i, 14) - 0.5) * 80 + Math.cos(k * 0.9) * 13 * p, -56 - 64 * rnd(seed, i, 15) + Math.sin(k * 0.9) * 13 * p, 1.5, 0, 7);
          g.fill();
        }
      }
      break;
    }
    case 'hearts': {
      const pink = [0xff3f6e, 0xff86b4, 0xffc4da];
      plume(g, t, seed, { ramp: [0xffe6ee, 0xff7aa8, 0xff2f66], n: 7, wide: 28, high: 104, sway: 11, speed: 12 });
      rise(g, t, seed, of('heart', pink), from(pink), { n: 7, size: 25, wide: 48, high: 132, float: 10, spin: 0.5 });
      break;
    }
    case 'picks':
      plume(g, t, seed, { ramp: [0xfff4d8, color, 0xb8702a], n: 5, wide: 26, high: 92, sway: 8 });
      rise(g, t, seed, of('pick', [color, 0xf6ecd6, 0xa8662e]), from([color, 0xffe0a8]), { n: 7, size: 27, wide: 52, high: 134, fall: 22, spin: 3, tumble: 1.3, trail: 2.4 });
      break;
    case 'snow':
      // Mroźna mgła i lodowe igły wyrastające z przycisku.
      plume(g, t, seed, { ramp: [0xffffff, 0xc4ecff, 0x7cc4ff], n: 7, wide: 32, high: 84, thick: 14, sway: 6, speed: 8, alpha: 0.72 });
      spikes(g, t, seed, 7, 62, 34, [0xffffff, 0xbfeaff, 0x5fb4f4], 5);
      rise(g, t, seed, of('snow', [0xffffff, 0xc8f0ff]), from([0xffffff]), { n: 8, size: 22, wide: 50, high: 122, float: 11, spin: 1.6 });
      break;
    case 'inferno':
      // Dwa ognie jeden w drugim: ciemny z tyłu, jasny z przodu.
      plume(g, t, seed + 5, { ramp: [0xffa03a, 0xff4a12, 0xb8120a], n: 9, wide: 40, high: 138, thick: 14, sway: 13 });
      plume(g, t, seed, { ramp: [0xfff6c0, 0xffcf3a, 0xff6a14], n: 7, wide: 28, high: 104, thick: 11, sway: 10, speed: 18 });
      embers(g, t, seed, [0xffe08a, 0xff8a2a], 12, 52, 150);
      break;
    case 'gems':
      plume(g, t, seed, { ramp: [0xffffff, 0xb8f0ff, 0x9a90ff], n: 5, wide: 24, high: 70, sway: 5, speed: 9, alpha: 0.75 });
      spikes(g, t, seed, 5, 74, 30, [0xf2fdff, 0x9adfff, 0x7a6cf0], 9);
      rise(g, t, seed, of('diamond', [0xd8fbff, 0x9fe4ff, 0xd0b8ff]), from([0xbfefff]), { n: 6, size: 23, wide: 50, high: 128, fall: 16, spin: 1.4, tumble: 0.8 });
      glints(g, t, seed, 0xbfefff, 5, 44, 96, 30);
      break;
    case 'bolts': {
      put(g, glow(0x6aa8ff), 0, -18, 104, 0, 0.75 * fade(t));
      const flicker = seed * 7 + Math.floor(t * 9), a = fade(t, 2);
      for (let i = 0; i < 4; i++) {
        const side = i - 1.5, high = (128 - Math.abs(side) * 24) * (0.75 + 0.3 * rnd(flicker, i, 3));
        lightning(g, a * (0.55 + 0.45 * rnd(flicker, i, 4)), flicker + i * 5.3, side * 9, 0, side * 27, -high, i % 2 ? 0x7cc0ff : 0xffe27a, 2.5);
      }
      ripple(g, t, 0x9fd0ff, 46);
      embers(g, t, seed, [0xbfe0ff, 0xfff0a8], 6, 48, 104);
      break;
    }
    case 'plasma': {
      // Kula plazmy na przycisku: szklana powłoka i wyładowania ze środka.
      const r = 17 + 21 * (1 - (1 - t) ** 2.4), y = -26, flicker = seed * 5 + Math.floor(t * 11), a = fade(t, 1.9);
      put(g, glow(color), 0, y, r * 3.3, 0, 0.8 * a);
      for (let i = 0; i < 7; i++) {
        const turn = (i / 7) * Math.PI * 2 + seed + (rnd(flicker, i, 2) - 0.5) * 0.7;
        lightning(g, a, flicker + i * 3.1, 0, y, Math.cos(turn) * r, y + Math.sin(turn) * r, i % 2 ? color : 0xff8af4, 1.5, 9);
      }
      const shell = g.createRadialGradient(0, y, r * 0.6, 0, y, r * 1.08);
      shell.addColorStop(0, clear(color));
      shell.addColorStop(0.82, shade(color, 0.35).replace(')', ' / .5)'));
      shell.addColorStop(0.93, 'rgba(255,255,255,.95)');
      shell.addColorStop(1, clear(color));
      g.globalAlpha = a;
      g.fillStyle = shell;
      g.fillRect(-r * 1.2, y - r * 1.2, r * 2.4, r * 2.4);
      g.globalAlpha = 1;
      put(g, glow(0xffffff), 0, y, 24, 0, a);
      embers(g, t, seed, [color, 0xff9af6], 7, 46, 104);
      break;
    }
    case 'skull': {
      // Czaszka z zielonego ognia: wyłania się z płomienia i razem z nim gaśnie.
      plume(g, t, seed, { ramp: [0xe8ffd0, 0x74f59a, 0x0f9a58], n: 9, wide: 34, high: 126, thick: 13, sway: 12 });
      const q = Math.min(1, t * 3.2);
      put(g, glow(0x3dff9a), 0, -42 - 24 * t, 78, 0, 0.6 * fade(t, 1.8));
      put(g, piece('skull', 0xe6ffe0), 0, -40 - 26 * t, 34 + 14 * q, Math.sin(t * 8 + seed) * 0.08, q * fade(t, 1.8) * 0.95);
      embers(g, t, seed, [0xb8ffcf, 0x3dff9a], 7, 44, 128);
      break;
    }
    case 'confetti': {
      const bright = [0xff4a6a, 0xffd23f, 0x3ddc5a, 0x3fa9ff, 0xc77dff, 0xffffff];
      put(g, glow(0xfff0c8), 0, -10, 84, 0, (1 - t) ** 2);
      for (let i = 0; i < 4; i++) {
        // Serpentyny.
        const turn = -Math.PI / 2 + (i - 1.5) * 0.36, reach = 118 * (1 - (1 - t) ** 2.2);
        g.globalAlpha = fade(t, 2);
        g.strokeStyle = hex(bright[i]!);
        g.lineWidth = 2.6;
        g.lineCap = 'round';
        g.beginPath();
        for (let k = 0; k <= 1.001; k += 0.05) {
          const r = reach * (0.3 + 0.7 * k), w = Math.sin(k * 14 + t * 11 + i) * 4.5;
          g.lineTo(Math.cos(turn) * r - Math.sin(turn) * w, Math.sin(turn) * r + Math.cos(turn) * w + 16 * t * t);
        }
        g.stroke();
      }
      g.globalAlpha = 1;
      rise(g, t, seed, of('paper', bright), from(bright), { n: 18, size: 17, wide: 58, high: 144, fall: 34, spin: 4, tumble: 2, float: 7 });
      break;
    }
    case 'coins':
      plume(g, t, seed, { ramp: [0xfffbe0, 0xffd84a, 0xe08a12], n: 7, wide: 28, high: 88, sway: 7 });
      rise(g, t, seed, of('coin', [0xffd23f, 0xffc02e, 0xffe06a]), from([0xffd86a]), { n: 7, size: 24, wide: 48, high: 148, fall: 40, tumble: 1.8 });
      glints(g, t, seed, 0xffe9a0, 4, 42, 90);
      break;
    case 'water': {
      // Korona z kropli wokół przycisku, w środku słup wody.
      ripple(g, t, 0x9fe0ff, 50, 4);
      ripple(g, Math.min(0.99, t * 1.4), 0xffffff, 34, 3);
      plume(g, t, seed, { ramp: [0xffffff, 0x9adcff, 0x2f8ff0], n: 5, wide: 13, high: 96, thick: 10, sway: 4, speed: 8, alpha: 0.9 });
      const up = Math.sin(Math.min(1, t * 1.35) * Math.PI);
      for (let i = 0; i < 9; i++) {
        const side = (i - 4) / 4, x = side * (30 + 18 * t), h = (54 - 18 * Math.abs(side)) * up * (i % 2 ? 1 : 0.72);
        const f = g.createLinearGradient(0, 4, 0, -h);
        f.addColorStop(0, 'rgba(60,150,255,.25)');
        f.addColorStop(1, 'rgba(225,247,255,.95)');
        g.fillStyle = f;
        g.globalAlpha = fade(t, 2.2);
        const root = 10 * (1 - side * side);
        g.beginPath();
        g.moveTo(x * 0.62 - 7, root);
        g.quadraticCurveTo(x * 0.85 - 3, -h * 0.4, x * 1.15, -h);
        g.quadraticCurveTo(x * 0.85 + 4, -h * 0.4, x * 0.62 + 7, root);
        g.fill();
        put(g, piece('drop', 0xbfeaff), x * 1.2, -h - 5 - 9 * t, 11 * up, side * 0.5);
      }
      g.globalAlpha = 1;
      rise(g, t, seed, of('drop', [0x8fd4ff, 0xd8f4ff]), from([0xbfeaff]), { n: 9, size: 14, wide: 54, high: 134, fall: 58, float: 2 });
      break;
    }
    case 'petals': {
      const pink = [0xffc4de, 0xff94c0, 0xfff0f6];
      plume(g, t, seed, { ramp: [0xffffff, 0xffb4d4, 0xf070a8], n: 5, wide: 24, high: 76, sway: 8, speed: 9, alpha: 0.65 });
      // Podmuch wiatru, który unosi płatki.
      for (let k = 0; k < 2; k++) {
        g.globalAlpha = fade(t, 1.6) * 0.75;
        g.strokeStyle = k ? '#ffd8e8' : '#ffffff';
        g.lineWidth = 2 * (1 - t * 0.6);
        g.lineCap = 'round';
        g.beginPath();
        for (let i = 0; i <= 22; i++) {
          const q = Math.min(1, t * 1.7) * (0.35 + (0.65 * i) / 22), turn = q * 9 + k * Math.PI + seed;
          g.lineTo(Math.cos(turn) * (14 + 26 * q), -8 - 104 * q + Math.sin(turn) * 7);
        }
        g.stroke();
      }
      g.globalAlpha = 1;
      rise(g, t, seed, of('petal', pink), from(pink), { n: 11, size: 21, wide: 52, high: 132, fall: 10, spin: 2.4, tumble: 0.9, float: 13 });
      break;
    }
    case 'firework': {
      // Raca wzlatuje i wybucha kulą cienkich iskier, które opadają i migoczą.
      const up = Math.min(1, t / 0.2), cy = -74 * (1 - (1 - up) ** 2);
      put(g, glow(color), 0, -6, 70, 0, (1 - t) ** 3);
      if (t < 0.2) {
        const f = g.createLinearGradient(0, cy * 0.2, 0, cy);
        f.addColorStop(0, clear(0xffd890));
        f.addColorStop(1, '#fffbe8');
        g.strokeStyle = f;
        g.lineWidth = 3;
        g.lineCap = 'round';
        g.beginPath();
        g.moveTo(0, cy * 0.2);
        g.lineTo(0, cy);
        g.stroke();
        put(g, glow(color), 0, cy, 26);
        break;
      }
      const q = (t - 0.2) / 0.8;
      put(g, glow(color), 0, cy, 70 + 50 * q, 0, (1 - q) ** 2);
      g.lineCap = 'round';
      for (let i = 0; i < 34; i++) {
        const outer = i < 20, turn = (i / (outer ? 20 : 14)) * Math.PI * 2 + seed, c = outer ? color : 0xffe08a;
        const reach = (outer ? 54 : 31) * (0.86 + 0.26 * rnd(seed, i, 1));
        const at = (k: number): [number, number] => {
          const r = reach * (1 - (1 - k) ** 2.6);
          return [Math.cos(turn) * r, cy + Math.sin(turn) * r + 24 * k * k];
        };
        const [x, y] = at(q), [bx, by] = at(Math.max(0, q - 0.22));
        const f = g.createLinearGradient(bx, by, x, y);
        f.addColorStop(0, clear(c));
        f.addColorStop(1, shade(c, 0.4));
        g.globalAlpha = fade(q, 1.7);
        g.strokeStyle = f;
        g.lineWidth = 2.2 * (1 - q * 0.5);
        g.beginPath();
        g.moveTo(bx, by);
        g.lineTo(x, y);
        g.stroke();
        put(g, glow(c), x, y, 9, 0, 0.5 + 0.5 * Math.sin(q * 40 + i * 2));
      }
      g.globalAlpha = 1;
      break;
    }
    case 'phoenix': {
      // Ognisty ptak: skrzydła to języki ognia rozchylone na boki.
      const open = 1 - (1 - Math.min(1, t * 2.4)) ** 2, lift = -30 - 34 * t, a = fade(t, 2.2);
      plume(g, t, seed, { ramp: [0xfff6c0, 0xffb52e, 0xff4a12], n: 5, wide: 17, high: 70, thick: 10, sway: 7 });
      for (const side of [-1, 1]) {
        for (let i = 8; i >= 0; i--) {
          const q = i / 8, turn = 0.12 + (0.3 + q * 1.05) * open + Math.sin(t * 13 + q * 2) * 0.09, len = (74 - 30 * q) * (0.3 + 0.7 * open);
          g.save();
          g.translate(side * 4, lift + q * 9);
          g.scale(side, 1);
          g.rotate(turn);
          const f = g.createLinearGradient(0, 0, 0, -len);
          f.addColorStop(0, '#fff8d0');
          f.addColorStop(0.35, '#ffc93a');
          f.addColorStop(0.75, '#ff6418');
          f.addColorStop(1, 'rgba(255,40,16,0)');
          g.globalAlpha = a * 0.86;
          g.fillStyle = f;
          const bend = Math.sin(t * 16 + i) * 4;
          g.beginPath();
          g.moveTo(-3.4, 0);
          g.bezierCurveTo(-9, -len * 0.45, -2 + bend, -len * 0.75, 7 + bend, -len);
          g.bezierCurveTo(9, -len * 0.6, 7, -len * 0.3, 3.4, 0);
          g.fill();
          g.restore();
        }
      }
      put(g, glow(0xffc040), 0, lift, 46, 0, a * 0.8);
      g.globalAlpha = a;
      g.fillStyle = '#fff8dc';
      g.beginPath();
      g.moveTo(0, lift + 26);
      g.bezierCurveTo(-8, lift + 8, -7, lift - 8, -3.5, lift - 17);
      g.bezierCurveTo(-3, lift - 27, 6, lift - 27, 6, lift - 20);
      g.lineTo(13, lift - 17);
      g.lineTo(6, lift - 14);
      g.bezierCurveTo(8, lift - 3, 8, lift + 8, 0, lift + 26);
      g.fill();
      g.globalAlpha = 1;
      embers(g, t, seed, [0xffe08a, 0xff8a2a], 10, 54, 134);
      break;
    }
  }
  g.restore();
}

/** Kryształy wyrastające wachlarzem z przycisku: jasna i ciemna ścianka. */
function spikes(g: G, t: number, seed: number, n: number, high: number, wide: number, [light, mid, dark]: [number, number, number], thick: number): void {
  const grow = 1 - (1 - Math.min(1, t * 4)) ** 3;
  for (let i = 0; i < n; i++) {
    const side = (i - (n - 1) / 2) / ((n - 1) / 2), len = high * (1 - 0.45 * Math.abs(side)) * (0.8 + 0.35 * rnd(seed, i, 21)) * grow;
    g.save();
    g.translate(side * wide * 0.7, 4);
    g.rotate(side * 0.55);
    g.globalAlpha = fade(t, 2) * 0.88;
    for (const [s, a, b] of [[-1, light, mid], [1, mid, dark]] as const) {
      const f = g.createLinearGradient(0, 0, 0, -len);
      f.addColorStop(0, clear(b));
      f.addColorStop(0.35, shade(b, 0));
      f.addColorStop(1, shade(a, 0.2));
      g.fillStyle = f;
      g.beginPath();
      g.moveTo(0, 2);
      g.lineTo(s * thick, -len * 0.45);
      g.lineTo(s * thick * 0.7, -len * 0.78);
      g.lineTo(0, -len);
      g.fill();
    }
    g.restore();
  }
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
