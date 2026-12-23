import type { BeatLine } from './chart';

/**
 * Punktacja i oceny końcowe. Zasady jak w grach tego gatunku (wartości zbliżone do Clone Hero):
 * nuta 50 pkt, sustain 25 pkt za każdy trzymany bit (za każdą nutę akordu), mnożnik rośnie co 10 combo
 * do ×4, Ultra podwaja mnożnik.
 */

export const NOTE_POINTS = 50;
/** Bonus za solówkę: tyle punktów za każdą trafioną nutę solówki (bez mnożnika, jak w Clone Hero). */
export const SOLO_BONUS_PER_NOTE = 100;
export const SUSTAIN_POINTS_PER_BEAT = 25;
export const MAX_MULTIPLIER = 4;
export const COMBO_PER_STEP = 10;

/** Ultra: ile daje ukończona fraza, od ilu można włączyć, ile bitów trwa pełny wskaźnik. */
export const ULTRA_PHRASE_GAIN = 0.25;
export const ULTRA_MIN_TO_ACTIVATE = 0.5;
export const ULTRA_FULL_BEATS = 32;
/** Whammy na sustainie z frazy Ultra: przyrost wskaźnika na bit. */
export const ULTRA_WHAMMY_PER_BEAT = 1 / 32;

/** Progi gwiazdek: wynik ÷ wynik bazowy (bez mnożnika). Pięć gwiazdek wymaga grania z mnożnikiem i Ultra. */
export const STAR_THRESHOLDS = [0.21, 0.46, 0.77, 2.2, 3.5];

/** Ultra mnoży mnożnik ×2 (solo i rywalizacja). */
export const ULTRA_FACTOR = 2;

/**
 * Wspólne Ultra w kooperacji (autor 2026-12-10): im więcej graczy ma Ultra włączone naraz, tym większy
 * współczynnik dla każdego z nich: 1 gracz ×2, 2 graczy ×3, 3 i 4 graczy ×4.
 */
export function teamUltraFactor(activePlayers: number): number {
  return Math.min(4, Math.max(ULTRA_FACTOR, activePlayers + 1));
}

export function baseMultiplier(combo: number): number {
  return Math.min(MAX_MULTIPLIER, 1 + Math.floor(combo / COMBO_PER_STEP));
}

/** Licznik mnożnika przy torze: który stopień i jaka część drogi do następnego (najwyższy = pełny krąg). */
export function gaugeFill(combo: number): { step: number; fill: number } {
  const step = baseMultiplier(combo);
  return { step, fill: step === MAX_MULTIPLIER ? 1 : (combo % COMBO_PER_STEP) / COMBO_PER_STEP };
}

/** Pozycja w bitach (ułamkowo) dla czasu w sekundach, z linii taktu chartu. */
export class BeatClock {
  private times: number[];

  constructor(beats: BeatLine[]) {
    this.times = beats.map((b) => b.time);
  }

  pos(t: number): number {
    const b = this.times;
    if (b.length < 2) return t * 2; // brak linii: 120 BPM
    if (t <= b[0]) return (t - b[0]) / (b[1] - b[0]);
    let lo = 0;
    let hi = b.length - 1;
    if (t >= b[hi]) return hi + (t - b[hi]) / (b[hi] - b[hi - 1]);
    while (hi - lo > 1) {
      const mid = (lo + hi) >> 1;
      if (b[mid] <= t) lo = mid;
      else hi = mid;
    }
    return lo + (t - b[lo]) / (b[lo + 1] - b[lo]);
  }

  beatsBetween(a: number, b: number): number {
    return Math.max(0, this.pos(b) - this.pos(a));
  }
}

/** Ile gwiazdek (0–5) za wynik przy danym wyniku bazowym. */
export function starsFor(score: number, base: number): number {
  if (base <= 0) return 0;
  const ratio = score / base;
  return STAR_THRESHOLDS.filter((t) => ratio >= t).length;
}

export type Rank = 'S' | 'A' | 'B' | 'C' | 'D';

/** Ranga z celności (trafione grupy ÷ wszystkie). S to prawie bezbłędne granie. */
export function rankFor(accuracy: number): Rank {
  if (accuracy >= 0.98) return 'S';
  if (accuracy >= 0.9) return 'A';
  if (accuracy >= 0.8) return 'B';
  if (accuracy >= 0.65) return 'C';
  return 'D';
}
