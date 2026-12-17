// Typy do `progress.mjs` (gra importuje wspólny moduł z serwera).

export interface ScoreFeats {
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
  /** Id osiągnięcia → data zdobycia (ms). */
  achievements: Record<string, number>;
}

export const DIFF_XP: Record<string, number>;
export const MAX_LEVEL: number;
export const GUESS_SECONDS: number;
export const ACHIEVEMENTS: Achievement[];
export function xpForScore(s: ProgressScore): number;
export function xpToNext(n: number): number;
export function levelOf(xp: number): { level: number; into: number; need: number };
export function progressOf(scores: ProgressScore[], runs?: ProgressRun[]): Progress;
export function progressDiff(before: Progress | null | undefined, after: Progress | null | undefined): { achievements: string[]; level: number | null };
