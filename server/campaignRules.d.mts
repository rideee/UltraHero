// Typy do `campaignRules.mjs` (gra importuje wspólny moduł z serwera).
export type Difficulty = 'easy' | 'medium' | 'hard' | 'expert';
export type StageGrade = 'great' | 'good' | 'barely';
/** Stan utworu w etapie: najlepsze gwiazdki z przejść bez przegranej; `passed` = przeszedł choć raz. */
export interface StageSong {
  stars: number;
  passed: boolean;
}
export const STAGES: number;
export const PER_STAGE: number;
export const STAGE_STARS: number;
export const GREAT_STARS: number;
export const PAY_STARS: number[];
export const PAY_DIFFICULTY: Record<Difficulty, number>;
export const PAY_STAGE_STEP: number;
export const SPONSOR_BASE: number;
export const SPONSOR_GRADE: Record<StageGrade, number>;
export const RIVAL_BONUS: number;
export const FINALE_MULT: number;
export const REROLL_COST: number;
export function songPay(stars: number, difficulty: Difficulty, stage: number, lengthMs?: number): number;
export function payImprovement(oldStars: number, newStars: number, difficulty: Difficulty, stage: number, lengthMs?: number): number;
export function stageStars(songs: StageSong[]): number;
export function stagePassed(songs: StageSong[]): boolean;
export function stageGrade(songs: StageSong[]): StageGrade;
export function sponsorAdvance(stage: number, grade: StageGrade): number;
export function rivalPay(stars: number, difficulty: Difficulty, stage: number, lengthMs?: number): number;
export const LONG_SONG_MS: number;
export const USUAL_SONG_MS: number;
export const LENGTH_MULT_MAX: number;
export function lengthMult(lengthMs: number | undefined): number;
