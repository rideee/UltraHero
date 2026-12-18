/**
 * Wygląd toru ze sklepu (0.4.70): kolory i wzór deski, kolor Ultra, kształt i kolory iskier. Tych samych danych
 * używa tor (`highway.ts`) i podgląd w sklepie (`shopPreview.ts`). Bez założonej rzeczy = dotychczasowy wygląd.
 */
import { ownedOf, RANDOM, RANDOM_KINDS, type ShopState } from '../../server/shop.mjs';

export type Worn = ShopState['worn'];

export type TrackPattern = 'scan' | 'check' | 'hazard' | 'stars' | 'grid' | 'wood' | 'cracks' | 'waves';

export interface TrackLook {
  board: number;
  edge: number;
  /** Mnożnik koloru strun (biały = bez zmian). */
  lines: number;
  /** Wzór deski (mnoży jej kolor, więc kolor jest wtedy jaśniejszy). */
  pattern?: TrackPattern;
  /** Wzór stoi w miejscu; inaczej jedzie razem z nutami. */
  still?: boolean;
}
export const TRACK_DEFAULT: TrackLook = { board: 0x15121f, edge: 0x9a7aff, lines: 0xffffff };
export const TRACK_LOOKS: Record<string, TrackLook> = {
  trackChrome: { board: 0x1f242b, edge: 0xe4edf6, lines: 0xffffff },
  trackForest: { board: 0x0c1f14, edge: 0x7ed957, lines: 0xa8ffb0 },
  trackOcean: { board: 0x071d33, edge: 0x36d6e7, lines: 0x9be7ff },
  trackBlood: { board: 0x28060c, edge: 0xff2a3f, lines: 0xff9aa6 },
  trackCandy: { board: 0x2c1030, edge: 0xff9ad5, lines: 0xa6ecff },
  trackNeon: { board: 0x140626, edge: 0xff3df0, lines: 0x7dfaff },
  trackWood: { board: 0x4a2c16, edge: 0xd79a5a, lines: 0xffe0b8, pattern: 'wood' },
  trackCheck: { board: 0x34343f, edge: 0xffffff, lines: 0xffffff, pattern: 'check' },
  trackHazard: { board: 0x4a3a08, edge: 0xffd21f, lines: 0xffffff, pattern: 'hazard' },
  trackCrt: { board: 0x0c2a1a, edge: 0x3dff8c, lines: 0x7dffb0, pattern: 'scan', still: true },
  trackGrid: { board: 0x5a1a78, edge: 0x2ee6ff, lines: 0xff8af0, pattern: 'grid' },
  trackWaves: { board: 0x0d4258, edge: 0x7df0ff, lines: 0xb8f8ff, pattern: 'waves' },
  trackIce: { board: 0x2c5878, edge: 0xc8f4ff, lines: 0xffffff, pattern: 'cracks' },
  trackLava: { board: 0x8a2a08, edge: 0xff6a1f, lines: 0xffb08a, pattern: 'cracks' },
  trackGold: { board: 0x4a360a, edge: 0xffd75a, lines: 0xfff0b0, pattern: 'waves', still: true },
  trackSpace: { board: 0x6a5ab8, edge: 0xb49aff, lines: 0xc8c0ff, pattern: 'stars' },
};

export interface UltraLook {
  /** Jasny kolor (krawędzie, nuty fraz, pasek gotowy), ciemny (deska) i środkowy (wypełnienie paska). */
  light: number;
  board: number;
  fill: number;
  /** Kolory, między którymi jasny kolor płynnie przechodzi w kółko. */
  cycle?: number[];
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
  ultraRainbow: { light: 0xffffff, board: 0x2a1840, fill: 0xff6ad5, cycle: [0xff7070, 0xffd166, 0x7dff8a, 0x5ad8ff, 0xb08aff, 0xff7ad8] },
};

export type SparkShape = 'dot' | 'square' | 'star' | 'note' | 'heart' | 'bolt' | 'skull' | 'diamond' | 'pick' | 'snow' | 'ring' | 'coin';
export interface SparkLook {
  shape: SparkShape;
  /** Rozmiar względem zwykłej iskry. */
  size: number;
  /** Kolory losowane na iskrę; brak = kolor progu. */
  colors?: number[];
}
export const SPARK_DEFAULT: SparkLook = { shape: 'dot', size: 1 };
const RAINBOW = [0xff6b6b, 0xffd166, 0x7dff8a, 0x5ad8ff, 0xc08aff, 0xff7ad8];
export const SPARK_LOOKS: Record<string, SparkLook> = {
  sparksStars: { shape: 'star', size: 4.5 },
  sparksNotes: { shape: 'note', size: 5 },
  sparksPixels: { shape: 'square', size: 2.5 },
  sparksRings: { shape: 'ring', size: 4.5 },
  sparksHearts: { shape: 'heart', size: 4.5, colors: [0xff4a6a, 0xff7ab0, 0xffb0d0] },
  sparksPicks: { shape: 'pick', size: 4.5 },
  sparksSnow: { shape: 'snow', size: 4.5, colors: [0xffffff, 0xc8f0ff, 0x9bd8ff] },
  sparksFire: { shape: 'dot', size: 2, colors: [0xfff0a0, 0xffb52e, 0xff6a1f, 0xff3010] },
  sparksDiamonds: { shape: 'diamond', size: 4.5, colors: [0xd8fbff, 0x8fe8ff, 0xffffff] },
  sparksBolts: { shape: 'bolt', size: 5.5, colors: [0xffff8a, 0xfff0c0, 0x9be7ff] },
  sparksSkulls: { shape: 'skull', size: 5.5, colors: [0xffffff, 0xe8e0d0] },
  sparksConfetti: { shape: 'square', size: 2, colors: [0xff4a6a, 0xffd23f, 0x3ddc5a, 0x3fa9ff, 0xc77dff, 0xffffff] },
  sparksCoins: { shape: 'coin', size: 5, colors: [0xffd23f, 0xffb52e, 0xffe98a] },
  sparksRainbow: { shape: 'star', size: 5, colors: RAINBOW },
};

/** Zamienia `RANDOM` na wylosowaną kupioną rzecz, inną niż ostatnio (`last`). */
export function rollWorn(worn: Worn, owned: string[], last: Worn = {}): Worn {
  const out = { ...worn };
  for (const k of RANDOM_KINDS) {
    if (out[k] !== RANDOM) continue;
    const all = ownedOf(owned, k);
    const rest = all.filter((id) => id !== last[k]);
    const from = rest.length ? rest : all;
    out[k] = from[Math.floor(Math.random() * from.length)];
  }
  return out;
}

/** Podgląd „losowego” w sklepie: kupione po kolei, co 1,5 s następna. */
export function cycleWorn(worn: Worn, owned: string[], ms: number): Worn {
  const out = { ...worn };
  for (const k of RANDOM_KINDS) {
    if (out[k] !== RANDOM) continue;
    const all = ownedOf(owned, k);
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
  const p = (ms / 900) % n;
  const i = Math.floor(p);
  const a = rgb(u.cycle[i]!);
  const b = rgb(u.cycle[(i + 1) % n]!);
  const f = p - i;
  return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, a[2] + (b[2] - a[2]) * f];
}

/** Kolor świateł sceny w Ultra: nasycony `fill` albo płynący `cycle`. */
export const ultraBeam = (u: UltraLook, ms: number): [number, number, number] => (u.cycle ? ultraAt(u, ms) : rgb(u.fill));

const TILE = 128;
const tiles = new Map<TrackPattern, HTMLCanvasElement>();

/** Kafel wzoru deski (kwadrat o boku deski, w pionie bez szwu): szarości mnożące kolor deski. */
export function trackTile(p: TrackPattern): HTMLCanvasElement {
  const known = tiles.get(p);
  if (known) return known;
  const c = document.createElement('canvas');
  c.width = c.height = TILE;
  const g = c.getContext('2d')!;
  let seed = 7;
  const rnd = (): number => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const fill = (v: number): void => {
    g.fillStyle = `rgb(${v} ${v} ${v})`;
    g.fillRect(0, 0, TILE, TILE);
    g.fillStyle = g.strokeStyle = '#fff';
  };
  if (p === 'scan') {
    fill(90);
    for (let y = 0; y < TILE; y += 4) g.fillRect(0, y, TILE, 2);
  } else if (p === 'check') {
    fill(80);
    const s = TILE / 8;
    for (let y = 0; y < 8; y++) for (let x = y % 2; x < 8; x += 2) g.fillRect(x * s, y * s, s, s);
  } else if (p === 'hazard') {
    fill(70);
    const s = TILE / 4;
    for (let i = -4; i < 4; i++) {
      g.beginPath();
      g.moveTo(i * s, TILE);
      g.lineTo(i * s + s / 2, TILE);
      g.lineTo(i * s + s / 2 + TILE, 0);
      g.lineTo(i * s + TILE, 0);
      g.fill();
    }
  } else if (p === 'stars') {
    fill(38);
    for (let i = 0; i < 70; i++) {
      const s = rnd() < 0.2 ? 2 : 1;
      g.globalAlpha = 0.4 + rnd() * 0.6;
      g.fillRect(Math.floor(rnd() * TILE), Math.floor(rnd() * (TILE - 2)), s, s);
    }
  } else if (p === 'grid') {
    fill(55);
    for (let i = 0; i < 5; i++) {
      g.fillRect(i * (TILE / 5) + TILE / 10 - 1, 0, 2, TILE);
      g.fillRect(0, i * (TILE / 5), TILE, 2);
    }
  } else if (p === 'wood') {
    fill(150);
    const w = TILE / 5;
    for (let i = 0; i < 5; i++) {
      const v = 120 + Math.floor(rnd() * 60);
      g.fillStyle = `rgb(${v} ${v} ${v})`;
      g.fillRect(i * w, 0, w, TILE);
      g.fillStyle = 'rgb(0 0 0 / 0.16)';
      for (let k = 0; k < 4; k++) g.fillRect(Math.floor(i * w + 3 + rnd() * (w - 5)), 0, 1, TILE);
      g.fillStyle = 'rgb(0 0 0 / 0.6)';
      g.fillRect(Math.round(i * w), 0, 1, TILE);
      g.fillRect(Math.round(i * w), Math.floor(rnd() * (TILE - 2)), Math.ceil(w), 2);
    }
  } else if (p === 'cracks') {
    fill(75);
    g.lineJoin = 'round';
    for (let i = 0; i < 9; i++) {
      let x = rnd() * TILE;
      let y = rnd() * TILE;
      const pts: [number, number][] = [[x, y]];
      for (let k = 0; k < 5; k++) pts.push([(x += (rnd() - 0.5) * 46), (y += 8 + rnd() * 16)]);
      g.lineWidth = 1 + rnd() * 1.5;
      for (const dy of [-TILE, 0, TILE]) {
        g.beginPath();
        for (const [px, py] of pts) g.lineTo(px, py + dy);
        g.stroke();
      }
    }
  } else {
    // Fale: jasność z sinusa w poprzek kafla, pełne okresy w pionie.
    for (let y = 0; y < TILE; y++)
      for (let x = 0; x < TILE; x += 2) {
        const v = Math.round(150 + 80 * Math.sin((y / TILE) * Math.PI * 8 + Math.sin((x / TILE) * Math.PI * 4) * 1.6));
        g.fillStyle = `rgb(${v} ${v} ${v})`;
        g.fillRect(x, y, 2, 1);
      }
  }
  tiles.set(p, c);
  return c;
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
