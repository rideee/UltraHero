/**
 * Wygląd toru ze sklepu (0.4.70): kolory deski i krawędzi, kolor Ultra, kształt i kolory iskier. Tych samych danych
 * używa tor (`highway.ts`) i podgląd w sklepie (`shopPreview.ts`). Bez założonej rzeczy = dotychczasowy wygląd.
 */
import type { ShopState } from '../../server/shop.mjs';

export type Worn = ShopState['worn'];

export interface TrackLook {
  board: number;
  edge: number;
  /** Mnożnik koloru strun (biały = bez zmian). */
  lines: number;
  /** Linie skanowania jak na starym monitorze. */
  scan?: boolean;
}
export const TRACK_DEFAULT: TrackLook = { board: 0x15121f, edge: 0x9a7aff, lines: 0xffffff };
export const TRACK_LOOKS: Record<string, TrackLook> = {
  trackChrome: { board: 0x1f242b, edge: 0xe4edf6, lines: 0xffffff },
  trackForest: { board: 0x0c1f14, edge: 0x7ed957, lines: 0xa8ffb0 },
  trackNeon: { board: 0x140626, edge: 0xff3df0, lines: 0x7dfaff },
  trackLava: { board: 0x260a08, edge: 0xff6a1f, lines: 0xffb08a },
  trackCrt: { board: 0x0c2a1a, edge: 0x3dff8c, lines: 0x7dffb0, scan: true },
};

export interface UltraLook {
  /** Jasny kolor (krawędzie, nuty fraz, pasek gotowy), ciemny (deska) i środkowy (wypełnienie paska). */
  light: number;
  board: number;
  fill: number;
  rainbow?: boolean;
}
export const ULTRA_DEFAULT: UltraLook = { light: 0x8ff0ff, board: 0x0b2a48, fill: 0x3fa9ff };
export const ULTRA_LOOKS: Record<string, UltraLook> = {
  ultraGold: { light: 0xffe58a, board: 0x3d2c08, fill: 0xf0a91f },
  ultraViolet: { light: 0xe0b0ff, board: 0x2c0f4a, fill: 0xa855f7 },
  ultraToxic: { light: 0xd2ff6a, board: 0x1c3a08, fill: 0x7ddc1f },
  ultraRainbow: { light: 0xffffff, board: 0x2a1840, fill: 0xff6ad5, rainbow: true },
};

export type SparkShape = 'dot' | 'star' | 'note' | 'square';
export interface SparkLook {
  shape: SparkShape;
  /** Rozmiar względem zwykłej iskry. */
  size: number;
  /** Kolory losowane na iskrę; brak = kolor progu. */
  colors?: number[];
}
export const SPARK_DEFAULT: SparkLook = { shape: 'dot', size: 1 };
export const SPARK_LOOKS: Record<string, SparkLook> = {
  sparksStars: { shape: 'star', size: 4.5 },
  sparksNotes: { shape: 'note', size: 5 },
  sparksFire: { shape: 'dot', size: 2, colors: [0xfff0a0, 0xffb52e, 0xff6a1f, 0xff3010] },
  sparksConfetti: { shape: 'square', size: 2, colors: [0xff4a6a, 0xffd23f, 0x3ddc5a, 0x3fa9ff, 0xc77dff, 0xffffff] },
};

export const trackLook = (w: Worn): TrackLook => TRACK_LOOKS[w.track ?? ''] ?? TRACK_DEFAULT;
export const ultraLook = (w: Worn): UltraLook => ULTRA_LOOKS[w.ultra ?? ''] ?? ULTRA_DEFAULT;
export const sparkLook = (w: Worn): SparkLook => SPARK_LOOKS[w.sparks ?? ''] ?? SPARK_DEFAULT;

export const cssHex = (n: number): string => `#${n.toString(16).padStart(6, '0')}`;

/** Barwa tęczy (0–1) w chwili `ms`: pełny obrót co 4 s. */
export const rainbowHue = (ms: number): number => (ms / 4000) % 1;

/** Kształt iskry w kwadracie o boku `s` (biały, kolor nakłada cząstka albo podgląd). */
export function drawSpark(g: CanvasRenderingContext2D, shape: SparkShape, x: number, y: number, s: number): void {
  const r = s / 2;
  g.beginPath();
  if (shape === 'star') {
    for (let i = 0; i < 10; i++) {
      const a = (Math.PI * i) / 5 - Math.PI / 2;
      const q = i % 2 ? r * 0.42 : r;
      g.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q);
    }
  } else if (shape === 'note') {
    g.ellipse(x - r * 0.25, y + r * 0.55, r * 0.48, r * 0.36, -0.3, 0, Math.PI * 2);
    g.rect(x + r * 0.05, y - r * 0.9, r * 0.2, r * 1.45);
    g.rect(x + r * 0.05, y - r * 0.9, r * 0.75, r * 0.35);
  } else g.rect(x - r, y - r, s, s);
  g.fill();
}
