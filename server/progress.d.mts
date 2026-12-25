// Typy do `progress.mjs` (gra importuje wspólny moduł z serwera).

export interface ScoreFeats {
  /** Wykonane cele utworu (1–3, od 0.6.21). */
  goals?: number;
  /** Pełne combo (bez pudła i overstrumu). */
  fc?: boolean;
  /** Wszystkie frazy Ultra w utworze. */
  ultra?: boolean;
  /** Bezbłędna solówka (co najmniej 10 nut). */
  solo?: boolean;
  /** Pokonany duch. */
  ghost?: boolean;
  /** Długość gry w sekundach (z tempem). */
  sec?: number;
  /** Średni pasek publiczności 0–1 (kampania, od 0.4.66). */
  crowd?: number;
}

export interface ProgressScore {
  key?: string;
  score: number;
  stars?: number;
  accuracy?: number;
  date?: number;
  mods?: string;
  feats?: ScoreFeats | null;
  timeline?: unknown;
  maxCombo?: number;
  /** Wynik ma podejście ze zmierzonym czasem (0.4.55). */
  tracked?: boolean;
}

/** Podejście ze zmierzonym czasem grania (0.4.55). */
export interface PlaySession {
  sec: number;
  date?: number;
  kind: string;
  outcome: string;
}

export interface ProgressRun {
  done: number;
  total: number;
  date?: number;
}

export interface Achievement {
  id: string;
  group: string;
  n?: number;
}

export interface Progress {
  xp: number;
  level: number;
  into: number;
  need: number;
  plays: number;
  seconds: number;
  /** Podział czasu gry w sekundach (0.4.55); `older` = wyniki sprzed pomiaru. */
  time?: { finished: number; failed: number; quit: number; practice: number; older: number };
  /** Liczniki do pasków postępu osiągnięć (0.5.80; starszy serwer ich nie poda). */
  counts?: { songs: number; stars: number; blue: number; fcs: number; combo: number; again: number; day: number; levels: number; parts: number };
  /** Id osiągnięcia → data zdobycia (ms). */
  achievements: Record<string, number>;
}

export const DIFF_XP: Record<string, number>;
export const MAX_LEVEL: number;
export const GUESS_SECONDS: number;
export const ACHIEVEMENTS: Achievement[];
export const CAMPAIGNS_DONE: number[];
export const ULTCOINS_K: number[];
export const SPENT_K: number[];
export const SHOP_N: number[];
export const TOUR_ULTCOINS: number;
export function goalOf(a: Achievement, pr: Progress, wallet?: { earned?: number; spent?: number; tours?: number; items?: number }): [number, number] | null;
export function xpForScore(s: ProgressScore): number;
export function xpToNext(n: number): number;
export function levelOf(xp: number): { level: number; into: number; need: number };
export function progressOf(scores: ProgressScore[], runs?: ProgressRun[], sessions?: PlaySession[], awards?: Record<string, number>): Progress;
export function timePart(x: { kind: string; outcome: string }): 'finished' | 'failed' | 'quit' | 'practice';
export function progressDiff(before: Progress | null | undefined, after: Progress | null | undefined): { achievements: string[]; level: number | null };
