// Typy do `campaignRules.mjs` (gra importuje wspólny moduł z serwera).
export type Difficulty = 'easy' | 'medium' | 'hard' | 'expert';
export type RulesetId = 'classic' | 'simple';
export const PAY_RULES: Record<RulesetId, number>;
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
export function songPay(stars: number, difficulty: Difficulty, stage: number, lengthMs?: number, rules?: RulesetId): number;
export function payImprovement(oldStars: number, newStars: number, difficulty: Difficulty, stage: number, lengthMs?: number, rules?: RulesetId): number;
export type TourRule = 'noswap' | 'blue';
export const TOUR_RULES: Record<TourRule, number>;
export const FEST_PAY: number;
export function isBlue(r: { stars: number; accuracy: number }): boolean;
export function roadAt(events: readonly { type: string; stage?: number; choice?: string }[], stage: number): 'fest' | 'calm' | undefined;
export function tourMult(rule: TourRule | undefined, events: readonly { type: string; stage?: number; choice?: string }[], stage: number): number;
export function roundPay(n: number): number;
export function stageStars(songs: StageSong[]): number;
export function stagePassed(songs: StageSong[]): boolean;
export function stageGrade(songs: StageSong[]): StageGrade;
export function sponsorAdvance(stage: number, grade: StageGrade, fame?: number): number;
export function rivalPay(stars: number, difficulty: Difficulty, stage: number, lengthMs?: number, rules?: RulesetId): number;
export type EventKind = 'crowd' | 'sponsor' | 'radio' | 'bet' | 'sound' | 'charity' | 'tv' | 'critic' | 'street';
export type GigKind = EventKind | 'finale';
export const EVENT_KINDS: EventKind[];
export const MORE_KINDS: EventKind[];
export const TV_WIN: number;
export const TV_MISS: number;
export const CRITIC_STEPS: [number, number][];
export const CRITIC_LOW: number;
export const STREET_BASE: number;
export const STREET_CROWD: number;
export const CROWD_BONUS: number;
export const RADIO_BONUS: number;
export const SOUND_STARS: number;
export const BET_WIN: number;
export const BET_LOSS: number;
export const CHARITY_FAME: number;
export function eventKind(seed: number, stage: number, stages: number, used?: string[] | null): EventKind;
export function sponsorMult(seed: number, stage: number): number;
export function gigStage(after: number, stages: number): number;
export function betStake(difficulty: Difficulty, stage: number, lengthMs?: number, rules?: RulesetId): number;
export function harderLevel(difficulty: Difficulty): Difficulty;
export function gigPay(
  gig: { kind: GigKind; difficulty: Difficulty; mult?: number; stake?: number; rules?: RulesetId },
  r: { stars: number; accuracy?: number; crowd?: number; won?: boolean },
  stage: number,
  lengthMs?: number,
): number;
export const QUICK_PAY: Record<Difficulty, number>;
export const BLUE_ACCURACY: number;
export const GOAL_PAY: Record<Difficulty, number>;
export function goalPay(goals: number | undefined, difficulty: Difficulty, repeat?: boolean, rules?: RulesetId): number;
export function quickPay(r: { stars: number; accuracy: number }, difficulty: Difficulty, repeat?: boolean, rules?: RulesetId): number;
export function guestPay(
  r: { stars: number; accuracy?: number; crowd?: number },
  difficulty: Difficulty,
  stage: number,
  lengthMs?: number,
  gig?: { kind: GigKind; mult?: number } | null,
  rules?: RulesetId,
): number;
export const LONG_SONG_MS: number;
export const USUAL_SONG_MS: number;
export const LENGTH_MULT_MAX: number;
export function lengthMult(lengthMs: number | undefined): number;
