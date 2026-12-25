/**
 * Wygląd toru ze sklepu (0.4.70): kolory i wzór deski, kolor Ultra, kształt i kolory iskier. Tych samych danych
 * używa tor (`highway.ts`) i podgląd w sklepie (`shopPreview.ts`). Bez założonej rzeczy = dotychczasowy wygląd.
 */
import { isRandom, ownedOf, poolOf, RANDOM_KINDS, type ShopState } from '../../server/shop.mjs';
import { ornament, type Ornament } from './ornament';
import { mineralTile } from './mineralTile';
import type { HitFx } from './hitFx';
import { spiderTile, type SpiderTheme } from './spiderTile';

export type Worn = ShopState['worn'];

export type TrackPattern = Ornament | SpiderTheme | 'ice' | 'lava';

export interface TrackLook {
  board: number;
  edge: number;
  /** Drugi kolor wzoru (0.5.77); brak = jak `edge`. */
  second?: number;
  /** Mnożnik koloru strun (biały = bez zmian). */
  lines: number;
  /** Maska graweru. */
  pattern: TrackPattern;
  /** Wzór stoi w miejscu; inaczej jedzie razem z nutami. */
  still?: boolean;
}
export const TRACK_DEFAULT: TrackLook = { board: 0x15121f, edge: 0x9a7aff, lines: 0xffffff, pattern: 'scroll' };
export const TRACK_LOOKS: Record<string, TrackLook> = {
  trackChrome: { board: 0x1f242b, edge: 0xe4edf6, second: 0x9fd4ff, lines: 0xffffff, pattern: 'wing' },
  trackForest: { board: 0x0c1f14, edge: 0x7ed957, second: 0xffd257, lines: 0xa8ffb0, pattern: 'leaf' },
  trackOcean: { board: 0x071d33, edge: 0x36d6e7, second: 0xe6fbff, lines: 0x9be7ff, pattern: 'tide' },
  trackBlood: { board: 0x28060c, edge: 0xff2a3f, second: 0x5fae5a, lines: 0xff9aa6, pattern: 'rose' },
  trackCandy: { board: 0x2c1030, edge: 0xff9ad5, second: 0x9fe8ff, lines: 0xa6ecff, pattern: 'bloom' },
  trackNeon: { board: 0x140626, edge: 0xff3df0, second: 0x2ee6ff, lines: 0x7dfaff, pattern: 'prism' },
  trackWood: { board: 0x4a2c16, edge: 0xd79a5a, second: 0xff9d5c, lines: 0xffe0b8, pattern: 'cathedral' },
  trackCheck: { board: 0x34343f, edge: 0xffffff, second: 0xff6a5c, lines: 0xffffff, pattern: 'knot' },
  trackHazard: { board: 0x4a3a08, edge: 0xffd21f, second: 0x7fd0ff, lines: 0xffffff, pattern: 'rune' },
  trackCrt: { board: 0x0c2a1a, edge: 0x3dff8c, second: 0xd8ff6a, lines: 0x7dffb0, pattern: 'scan' },
  trackGrid: { board: 0x5a1a78, edge: 0x2ee6ff, second: 0xff4fb8, lines: 0xff8af0, pattern: 'grid' },
  trackWaves: { board: 0x0d4258, edge: 0x7df0ff, second: 0x8f9bff, lines: 0xb8f8ff, pattern: 'waves' },
  trackIce: { board: 0x12304d, edge: 0xc8f4ff, second: 0xffffff, lines: 0xffffff, pattern: 'ice' },
  trackLava: { board: 0x401510, edge: 0xff6a1f, second: 0xffd84a, lines: 0xffb08a, pattern: 'lava' },
  trackWeaver: { board: 0x777e8d, edge: 0xb9c6d6, second: 0x8fe8ff, lines: 0xd0d5df, pattern: 'weaver' },
  trackWidow: { board: 0x962939, edge: 0xdf4655, second: 0xff2438, lines: 0xffbeb8, pattern: 'widow' },
  trackVenom: { board: 0x24765f, edge: 0x60dcac, second: 0xe2ff5a, lines: 0xcaffea, pattern: 'venom' },
  trackGold: { board: 0x4a360a, edge: 0xffd75a, second: 0xfff3c4, lines: 0xfff0b0, pattern: 'sun' },
  trackSpace: { board: 0x6a5ab8, edge: 0xb49aff, second: 0xff8ad8, lines: 0xc8c0ff, pattern: 'stars' },
  trackMusic: { board: 0x10223c, edge: 0x5cc8ff, second: 0xffd45c, lines: 0xcfe8ff, pattern: 'music' },
  trackInferno: { board: 0x2c0a06, edge: 0xff5a1f, second: 0xffc93a, lines: 0xffc0a0, pattern: 'inferno' },
  trackSkulls: { board: 0x1c1a22, edge: 0xd8d2c4, second: 0xff3b4f, lines: 0xe8e0ff, pattern: 'skulls' },
  trackPeacock: { board: 0x06282c, edge: 0x22d8a8, second: 0x5a8cff, lines: 0xa8ffe8, pattern: 'peacock' },
  trackDragon: { board: 0x0e2414, edge: 0x4fd07a, second: 0xffb63a, lines: 0xc8ffd0, pattern: 'dragon' },
};

export interface UltraLook {
  /** Jasny kolor (krawędzie, nuty fraz, pasek gotowy), ciemny (deska) i środkowy (wypełnienie paska). */
  light: number;
  board: number;
  fill: number;
  /** Kolory, między którymi jasny kolor płynnie przechodzi w kółko. */
  cycle?: number[];
  /** Czas jednego koloru w ms (zwykle 900). */
  pace?: number;
  /** Kolor stoi i przeskakuje pod koniec, jak światła w dyskotece. */
  snap?: boolean;
}
export const ULTRA_DEFAULT: UltraLook = { light: 0x8ff0ff, board: 0x0b2a48, fill: 0x3fa9ff };
export const ULTRA_LOOKS: Record<string, UltraLook> = {
  ultraGold: { light: 0xffe58a, board: 0x3d2c08, fill: 0xf0a91f },
  ultraViolet: { light: 0xe0b0ff, board: 0x2c0f4a, fill: 0xa855f7 },
  ultraToxic: { light: 0xd2ff6a, board: 0x1c3a08, fill: 0x7ddc1f },
  ultraRed: { light: 0xff6a6a, board: 0x3a0710, fill: 0xe01f35 },
  ultraPink: { light: 0xffa8e4, board: 0x3c0f30, fill: 0xf04fb8 },
  ultraOrange: { light: 0xffb066, board: 0x3f1a06, fill: 0xff7a1f },
  ultraWhite: { light: 0xffffff, board: 0x2c2f3a, fill: 0xc4ccdc },
  ultraSunset: { light: 0xffa27a, board: 0x3a1430, fill: 0xff6a8a, cycle: [0xffd166, 0xff7b54, 0xff5fa2] },
  ultraOcean: { light: 0x6af0e0, board: 0x06303c, fill: 0x2fb8d8, cycle: [0x5affd2, 0x4ab8ff, 0x8fa0ff] },
  ultraGalaxy: { light: 0xd5a0ff, board: 0x1c1048, fill: 0x8a6aff, cycle: [0x8f9bff, 0xd58aff, 0xff8ac0] },
  ultraSiren: { light: 0xff7a8a, board: 0x1c1030, fill: 0x5a7aff, cycle: [0xff3b4f, 0x4f7bff] },
  ultraMint: { light: 0xa8ffdc, board: 0x0a3a30, fill: 0x36e0a8 },
  ultraDark: { light: 0xc0a0ff, board: 0x120820, fill: 0x6a2fc0 },
  ultraFlag: { light: 0xffffff, board: 0x3a0a14, fill: 0xf0304a, cycle: [0xffffff, 0xff2a48], pace: 1300 },
  ultraFrost: { light: 0xd8f6ff, board: 0x0a2c4a, fill: 0x6ac8ff, cycle: [0xffffff, 0x9be7ff, 0x3f8cff], pace: 1100 },
  ultraSakura: { light: 0xffd0e4, board: 0x3a1430, fill: 0xff8ab8, cycle: [0xffe8f2, 0xff9ac8, 0xff5f9a], pace: 1200 },
  ultraVenom: { light: 0xd8ff5a, board: 0x142c08, fill: 0x6ae01f, cycle: [0xeaff5a, 0x5aff4a, 0x12c878] },
  ultraFire: { light: 0xffd05a, board: 0x3a1004, fill: 0xff7a1f, cycle: [0xffe98a, 0xff9a1f, 0xff3a1a, 0xff8a1f], pace: 420 },
  ultraCandy: { light: 0xffc0e8, board: 0x34123a, fill: 0xff8ad8, cycle: [0xff8ad8, 0xfff0fa, 0x8fd8ff] },
  ultraRoyal: { light: 0xffd97a, board: 0x26103c, fill: 0xb860ff, cycle: [0xffd24a, 0xa84aff], pace: 1300 },
  ultraVapor: { light: 0xff9af0, board: 0x1c1048, fill: 0xb86aff, cycle: [0xff5fd2, 0x8a6aff, 0x3df0ff] },
  ultraXmas: { light: 0xffe08a, board: 0x0c2c18, fill: 0xff4a4a, cycle: [0xff3a3a, 0xffe08a, 0x2fe06a], pace: 1100 },
  ultraLava: { light: 0xff8a4a, board: 0x2c0806, fill: 0xff4a1a, cycle: [0xffc02e, 0xff4a1a, 0x9a1a2a], pace: 1100 },
  ultraStorm: { light: 0xc8e8ff, board: 0x101a3a, fill: 0x4a7aff, cycle: [0x3a5aff, 0x7ab8ff, 0xffffff, 0x7a6aff], pace: 620 },
  ultraAurora: { light: 0x8affc8, board: 0x08283a, fill: 0x3ae0a8, cycle: [0x4affa0, 0x3ad8ff, 0x9a7aff, 0x5affd8], pace: 1500 },
  ultraCyber: { light: 0xfff04a, board: 0x1c0c34, fill: 0xff3ad0, cycle: [0xfff04a, 0xff3ad0, 0x2ef0ff], pace: 700 },
  ultraPhoenix: { light: 0xffd06a, board: 0x34102c, fill: 0xff6a3a, cycle: [0xfff0a0, 0xffa62e, 0xff4a4a, 0xc83aff], pace: 800 },
  ultraDisco: { light: 0xffffff, board: 0x24143c, fill: 0xff6ad5, cycle: [0xff4a6a, 0xffd23f, 0x3ddc8a, 0x3fa9ff, 0xc77dff], pace: 850, snap: true },
  ultraPrism: { light: 0xffffff, board: 0x1c1c40, fill: 0x9ad0ff, cycle: [0xff8a8a, 0xffe08a, 0xa0ffb0, 0x8ae8ff, 0xb8a0ff, 0xff9ae8, 0xffffff], pace: 480 },
  ultraRainbow: { light: 0xffffff, board: 0x2a1840, fill: 0xff6ad5, cycle: [0xff7070, 0xffd166, 0x7dff8a, 0x5ad8ff, 0xb08aff, 0xff7ad8] },
};

export type SparkShape = 'dot' | 'square' | 'star' | 'note' | 'heart' | 'bolt' | 'skull' | 'diamond' | 'pick' | 'snow' | 'ring' | 'coin';
export interface SparkLook {
  /** Darmowy ogień Ultra (`blaze.ts`). */
  flame?: boolean;
  /** Animowany efekt ze sklepu (`hitFx.ts`); bez niego i bez `flame` zwykłe iskry. */
  fx?: HitFx;
  shape: SparkShape;
  /** Rozmiar względem zwykłej iskry. */
  size: number;
  /** Kolory losowane na iskrę; brak = kolor progu. */
  colors?: number[];
}
export const SPARK_DEFAULT: SparkLook = { shape: 'dot', size: 1.25, flame: true };
const RAINBOW = [0xff6b6b, 0xffd166, 0x7dff8a, 0x5ad8ff, 0xc08aff, 0xff7ad8];
export const SPARK_LOOKS: Record<string, SparkLook> = {
  sparksStars: { fx: 'stars', shape: 'dot', size: 1.25 },
  sparksNotes: { fx: 'notes', shape: 'dot', size: 1.25 },
  sparksPixels: { fx: 'pixels', shape: 'dot', size: 1.25 },
  sparksRings: { fx: 'bubbles', shape: 'dot', size: 1.25 },
  sparksHearts: { fx: 'hearts', shape: 'dot', size: 1.25, colors: [0xff4a6a, 0xff7ab0, 0xffb0d0] },
  sparksPicks: { fx: 'picks', shape: 'dot', size: 1.25 },
  sparksSnow: { fx: 'snow', shape: 'dot', size: 1.25, colors: [0xffffff, 0xc8f0ff, 0x9bd8ff] },
  sparksFire: { fx: 'inferno', shape: 'dot', size: 1.25, colors: [0xfff0a0, 0xffb52e, 0xff6a1f, 0xff3010] },
  sparksClassic: { shape: 'dot', size: 1 },
  sparksDiamonds: { fx: 'gems', shape: 'dot', size: 1.25, colors: [0xd8fbff, 0x8fe8ff, 0xffffff] },
  sparksBolts: { fx: 'bolts', shape: 'dot', size: 1.25, colors: [0xffff8a, 0xfff0c0, 0x9be7ff] },
  sparksSkulls: { fx: 'skull', shape: 'dot', size: 1.25, colors: [0xffffff, 0xe8e0d0] },
  sparksConfetti: { fx: 'confetti', shape: 'dot', size: 1.25, colors: [0xff4a6a, 0xffd23f, 0x3ddc5a, 0x3fa9ff, 0xc77dff, 0xffffff] },
  sparksCoins: { fx: 'coins', shape: 'dot', size: 1.25, colors: [0xffd23f, 0xffb52e, 0xffe98a] },
  sparksRainbow: { fx: 'rainbow', shape: 'dot', size: 1.25, colors: RAINBOW },
  sparksWater: { fx: 'water', shape: 'dot', size: 1.25, colors: [0x6ac8ff, 0xb8ecff, 0xffffff] },
  sparksPetals: { fx: 'petals', shape: 'dot', size: 1.25, colors: [0xffb8d8, 0xff8ab8, 0xffe4f0] },
  sparksFirework: { fx: 'firework', shape: 'dot', size: 1.25 },
  sparksPlasma: { fx: 'plasma', shape: 'dot', size: 1.25 },
  sparksPhoenix: { fx: 'phoenix', shape: 'dot', size: 1.25, colors: [0xfff0a0, 0xffb52e, 0xff5a1f] },
};

/** Rzeczy do losowania; gdy ulubionych już nie ma (zdjęte serduszka), wszystkie kupione. */
const drawFrom = (id: string, shop: Pick<ShopState, 'owned' | 'fav'>, k: (typeof RANDOM_KINDS)[number]): string[] => {
  const pool = poolOf(id, shop, k);
  return pool.length ? pool : ownedOf(shop.owned, k);
};

/** Zamienia losowy wygląd na wylosowaną kupioną rzecz, inną niż ostatnio (`last`). */
export function rollWorn(worn: Worn, shop: Pick<ShopState, 'owned' | 'fav'>, last: Worn = {}): Worn {
  const out = { ...worn };
  for (const k of RANDOM_KINDS) {
    if (!isRandom(out[k])) continue;
    const all = drawFrom(out[k]!, shop, k);
    const rest = all.filter((id) => id !== last[k]);
    const from = rest.length ? rest : all;
    out[k] = from[Math.floor(Math.random() * from.length)];
  }
  return out;
}

/** Podgląd „losowego” w sklepie: kupione po kolei, co 1,5 s następna. */
export function cycleWorn(worn: Worn, shop: Pick<ShopState, 'owned' | 'fav'>, ms: number): Worn {
  const out = { ...worn };
  for (const k of RANDOM_KINDS) {
    if (!isRandom(out[k])) continue;
    const all = drawFrom(out[k]!, shop, k);
    out[k] = all[Math.floor(ms / 1500) % all.length];
  }
  return out;
}

export const trackLook = (w: Worn): TrackLook => TRACK_LOOKS[w.track ?? ''] ?? TRACK_DEFAULT;
export const ultraLook = (w: Worn): UltraLook => ULTRA_LOOKS[w.ultra ?? ''] ?? ULTRA_DEFAULT;
export const sparkLook = (w: Worn): SparkLook => SPARK_LOOKS[w.sparks ?? ''] ?? SPARK_DEFAULT;

export const cssHex = (n: number): string => `#${n.toString(16).padStart(6, '0')}`;
const rgb = (n: number): [number, number, number] => [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];

/** Jasny kolor Ultra w chwili `ms` (sRGB 0–1): stały albo płynnie po `cycle`, 0,9 s na kolor. */
export function ultraAt(u: UltraLook, ms: number): [number, number, number] {
  if (!u.cycle) return rgb(u.light);
  const n = u.cycle.length;
  const p = (ms / (u.pace ?? 900)) % n;
  const i = Math.floor(p);
  const a = rgb(u.cycle[i]!);
  const b = rgb(u.cycle[(i + 1) % n]!);
  const f = u.snap ? Math.max(0, (p - i - 0.72) / 0.28) : p - i;
  return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, a[2] + (b[2] - a[2]) * f];
}

/** Drugi kolor płynącego Ultra: ten, który nadejdzie za pół obiegu; razem dają przejście wzdłuż toru. */
export const ultraNext = (u: UltraLook, ms: number): [number, number, number] => ultraAt(u, ms + ((u.cycle?.length ?? 0) * (u.pace ?? 900)) / 2);

/** Kolor świateł sceny w Ultra: nasycony `fill` albo płynący `cycle`. */
export const ultraBeam = (u: UltraLook, ms: number): [number, number, number] => (u.cycle ? ultraAt(u, ms) : rgb(u.fill));

const tiles = new Map<TrackPattern, HTMLCanvasElement>();

/**
 * Kanały kafla dla materiału deski: R = wzór w pierwszym kolorze, B = w drugim (niebieski ponad czerwony),
 * G = wypukłość (128 = płasko), światło z lewej od góry. Liczone raz na wzór, przed utworem.
 */
function relief(tile: HTMLCanvasElement, bevel: boolean): void {
  const n = tile.width;
  const g = tile.getContext('2d')!;
  const image = g.getImageData(0, 0, n, n);
  const px = image.data;
  const height = new Uint8Array(n * n);
  for (let i = 0, k = 0; i < height.length; i++, k += 4) {
    const second = Math.max(0, px[k + 2]! - px[k]!);
    px[k + 2] = second;
    height[i] = Math.max(px[k]!, second);
  }
  for (let y = 0, k = 1; y < n; y++) {
    const up = ((y + n - 2) % n) * n;
    const down = ((y + 2) % n) * n;
    for (let x = 0; x < n; x++, k += 4)
      px[k] = bevel ? Math.max(0, Math.min(255, 128 + (height[down + ((x + 2) % n)]! - height[up + ((x + n - 2) % n)]!) * 0.5)) : 128;
  }
  g.putImageData(image, 0, 0);
}

export function trackTile(p: TrackPattern): HTMLCanvasElement {
  let tile = tiles.get(p);
  if (!tile) {
    if (p === 'weaver' || p === 'widow' || p === 'venom') tile = spiderTile(p);
    else if (p === 'ice' || p === 'lava') tile = mineralTile(p === 'lava');
    else tile = ornament(p);
    relief(tile, p !== 'scroll');
    tiles.set(p, tile);
  }
  return tile;
}

/** Kształt iskry w kwadracie o boku `s` (biały, kolor nakłada cząstka albo podgląd). */
export function drawSpark(g: CanvasRenderingContext2D, shape: SparkShape, x: number, y: number, s: number): void {
  const r = s / 2;
  const poly = (pts: [number, number][]): void => {
    pts.forEach(([px, py], i) => (i ? g.lineTo(x + px * r, y + py * r) : g.moveTo(x + px * r, y + py * r)));
    g.closePath();
  };
  g.beginPath();
  switch (shape) {
    case 'star':
      for (let i = 0; i < 10; i++) {
        const a = (Math.PI * i) / 5 - Math.PI / 2;
        const q = i % 2 ? r * 0.42 : r;
        g.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q);
      }
      break;
    case 'note':
      g.ellipse(x - r * 0.25, y + r * 0.55, r * 0.48, r * 0.36, -0.3, 0, Math.PI * 2);
      g.rect(x + r * 0.05, y - r * 0.9, r * 0.2, r * 1.45);
      g.rect(x + r * 0.05, y - r * 0.9, r * 0.75, r * 0.35);
      break;
    case 'heart':
      g.moveTo(x, y + r * 0.9);
      g.bezierCurveTo(x - r * 1.6, y - r * 0.2, x - r * 0.7, y - r * 1.3, x, y - r * 0.35);
      g.bezierCurveTo(x + r * 0.7, y - r * 1.3, x + r * 1.6, y - r * 0.2, x, y + r * 0.9);
      break;
    case 'bolt':
      poly([[0.25, -1], [-0.6, 0.15], [-0.05, 0.15], [-0.25, 1], [0.6, -0.25], [0.05, -0.25]]);
      break;
    case 'diamond':
      poly([[-0.5, -0.7], [0.5, -0.7], [0.95, -0.2], [0, 0.95], [-0.95, -0.2]]);
      break;
    case 'pick':
      g.moveTo(x, y + r * 0.95);
      g.bezierCurveTo(x - r * 0.5, y + r * 0.6, x - r * 1.2, y - r * 0.6, x - r * 0.6, y - r * 0.8);
      g.quadraticCurveTo(x, y - r, x + r * 0.6, y - r * 0.8);
      g.bezierCurveTo(x + r * 1.2, y - r * 0.6, x + r * 0.5, y + r * 0.6, x, y + r * 0.95);
      break;
    case 'snow':
      for (let i = 0; i < 6; i++) {
        const a = (Math.PI * i) / 3;
        const [cx, cy] = [Math.cos(a), Math.sin(a)];
        const w = 0.13;
        poly([[-cy * w, cx * w], [cx - cy * w, cy + cx * w], [cx + cy * w, cy - cx * w], [cy * w, -cx * w]]);
      }
      break;
    case 'ring':
      g.arc(x, y, r * 0.9, 0, Math.PI * 2);
      g.arc(x, y, r * 0.6, 0, Math.PI * 2, true);
      break;
    case 'coin':
      // Moneta z wyciętą literą U.
      g.arc(x, y, r * 0.95, 0, Math.PI * 2);
      poly([[-0.45, -0.5], [-0.45, 0.5], [0.45, 0.5], [0.45, -0.5], [0.15, -0.5], [0.15, 0.2], [-0.15, 0.2], [-0.15, -0.5]]);
      g.fill('evenodd');
      return;
    case 'skull':
      g.arc(x, y - r * 0.2, r * 0.75, 0, Math.PI * 2);
      g.rect(x - r * 0.4, y + r * 0.35, r * 0.8, r * 0.55);
      g.fill();
      g.save();
      g.globalCompositeOperation = 'destination-out';
      g.beginPath();
      g.arc(x - r * 0.3, y - r * 0.15, r * 0.2, 0, Math.PI * 2);
      g.arc(x + r * 0.3, y - r * 0.15, r * 0.2, 0, Math.PI * 2);
      g.rect(x - r * 0.05, y + r * 0.6, r * 0.1, r * 0.3);
      g.fill();
      g.restore();
      return;
    default:
      g.rect(x - r, y - r, s, s);
  }
  g.fill();
}
