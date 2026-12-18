// Kampania (autor 2026-12-17, docs/kampania.md, krok 1): trasa koncertowa z biblioteki, wypłaty w Ultcoinach,
// próg etapu. Same czyste funkcje (bez gry i serwera), żeby dało się je sprawdzić testami i użyć po obu stronach.
// SPDX-License-Identifier: GPL-3.0-or-later
import type { Difficulty } from '../formats/model';

/** Utwór, który może trafić na trasę: id z biblioteki i trudność wybranej partii (`chartRating`). */
export interface TourCandidate {
  id: string;
  title: string;
  artist: string;
  rating: number;
}

export interface Tour {
  /** Id utworów w etapach, w etapie od najłatwiejszego. */
  stages: string[][];
  seed: number;
}

export const STAGES = 8;
export const PER_STAGE = 5;
/** Poniżej tylu utworów kampanii nie da się zacząć. */
export const MIN_SONGS = 15;
/** Najmniej etapów przy małej bibliotece. */
const MIN_STAGES = 3;

/** Etap zaliczony od tylu gwiazdek (3 × 4★ albo 4 × 3★), niezależnie od tego przejście wszystkich utworów etapu. */
export const STAGE_STARS = 12;
/** Wynik etapu do historyjki i przedpłaty sponsora. */
export type StageGrade = 'great' | 'good' | 'barely';
export const GREAT_STARS = 20;

/** Wypłata za gwiazdki (UC), poziom trudności, etap (propozycja z planu, do strojenia). */
export const PAY_STARS = [0, 25, 60, 120, 300, 600];
export const PAY_DIFFICULTY: Record<Difficulty, number> = { easy: 0.5, medium: 0.75, hard: 1, expert: 1.5 };
export const PAY_STAGE_STEP = 0.25;
export const SPONSOR_BASE = 200;
export const SPONSOR_GRADE: Record<StageGrade, number> = { great: 1.5, good: 1, barely: 0.6 };
/** Premia za pokonanie rywala-ducha (część wypłaty utworu, raz na utwór). */
export const RIVAL_BONUS = 0.5;
/** Mnożnik propozycji na koniec trasy. */
export const FINALE_MULT = 3;

/** Prosty generator liczb z ziarnem (mulberry32): ta sama kampania = ta sama trasa. */
export function rng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const newSeed = (): number => Math.floor(Math.random() * 2 ** 32);

function shuffled<T>(list: T[], rand: () => number): T[] {
  const out = [...list];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

const byRating = (a: TourCandidate, b: TourCandidate): number => a.rating - b.rating || a.id.localeCompare(b.id);

/** Kształt trasy dla biblioteki tej wielkości: 8 × 5, przy mniejszej mniej etapów; null = za mało utworów. */
export function tourShape(count: number): { stages: number; perStage: number } | null {
  if (count < MIN_SONGS) return null;
  if (count >= STAGES * PER_STAGE) return { stages: STAGES, perStage: PER_STAGE };
  return { stages: Math.max(MIN_STAGES, Math.min(STAGES, Math.floor(count / PER_STAGE))), perStage: PER_STAGE };
}

/**
 * Trasa: pula od najłatwiejszej, podzielona na równe części (po jednej na etap), z każdej losowo `perStage`
 * utworów bez powtórzeń. Ten sam `seed` i ta sama pula = ta sama trasa. null = za mało utworów.
 */
export function buildTour(pool: TourCandidate[], seed: number): Tour | null {
  const uniq = [...new Map(pool.map((c) => [c.id, c])).values()].sort(byRating);
  const shape = tourShape(uniq.length);
  if (!shape) return null;
  const rand = rng(seed);
  const stages: string[][] = [];
  for (let s = 0; s < shape.stages; s++) {
    const part = uniq.slice(Math.floor((s * uniq.length) / shape.stages), Math.floor(((s + 1) * uniq.length) / shape.stages));
    stages.push(
      shuffled(part, rand)
        .slice(0, shape.perStage)
        .sort(byRating)
        .map((c) => c.id),
    );
  }
  return { stages, seed };
}

/** Część puli, z której losowano etap `stage` (0-based): do zastępowania utworów, które zniknęły z biblioteki. */
export function stageSlice(pool: TourCandidate[], stages: number, stage: number): TourCandidate[] {
  const uniq = [...new Map(pool.map((c) => [c.id, c])).values()].sort(byRating);
  return uniq.slice(Math.floor((stage * uniq.length) / stages), Math.floor(((stage + 1) * uniq.length) / stages));
}

/**
 * Trasa po zmianach w bibliotece: utwór, którego już nie ma, zastępuje losowy z tej samej części puli
 * (spoza trasy). Zwraca nową trasę i listę zamian [stary, nowy]; bez zamiennika utwór znika z etapu.
 */
export function repairTour(tour: Tour, pool: TourCandidate[]): { tour: Tour; swaps: [string, string | null][] } {
  const have = new Set(pool.map((c) => c.id));
  const used = new Set(tour.stages.flat());
  const rand = rng(tour.seed ^ 0x9e3779b9);
  const swaps: [string, string | null][] = [];
  const stages = tour.stages.map((ids, s) =>
    ids.flatMap((id) => {
      if (have.has(id)) return [id];
      const free = stageSlice(pool, tour.stages.length, s).filter((c) => !used.has(c.id));
      const pick = free.length ? free[Math.floor(rand() * free.length)] : null;
      swaps.push([id, pick?.id ?? null]);
      if (!pick) return [];
      used.add(pick.id);
      return [pick.id];
    }),
  );
  return { tour: { stages, seed: tour.seed }, swaps };
}

/** Wypłata za utwór (UC): gwiazdki × poziom trudności × etap (1-based), zaokrąglona do 5. */
export function songPay(stars: number, difficulty: Difficulty, stage: number): number {
  const base = PAY_STARS[Math.max(0, Math.min(5, Math.floor(stars)))];
  const v = base * PAY_DIFFICULTY[difficulty] * (1 + PAY_STAGE_STEP * (Math.max(1, stage) - 1));
  return Math.round(v / 5) * 5;
}

/** Ile dopłacić po nowym przejściu: płaci tylko poprawa gwiazdek (różnica wypłat), jak w GH3. */
export function payImprovement(oldStars: number, newStars: number, difficulty: Difficulty, stage: number): number {
  return newStars > oldStars ? songPay(newStars, difficulty, stage) - songPay(oldStars, difficulty, stage) : 0;
}

/** Stan utworu w etapie: najlepsze gwiazdki z przejść bez przegranej; `passed` = przeszedł choć raz. */
export interface StageSong {
  stars: number;
  passed: boolean;
}

export const stageStars = (songs: StageSong[]): number => songs.reduce((a, s) => a + (s.passed ? s.stars : 0), 0);

/** Etap zaliczony: próg gwiazdek albo przejście wszystkich utworów (zabezpieczenie przed zablokowaniem). */
export function stagePassed(songs: StageSong[]): boolean {
  return songs.length > 0 && (stageStars(songs) >= STAGE_STARS || songs.every((s) => s.passed));
}

export function stageGrade(songs: StageSong[]): StageGrade {
  const st = stageStars(songs);
  return st >= GREAT_STARS ? 'great' : st >= STAGE_STARS ? 'good' : 'barely';
}

/** Przedpłata sponsora po zaliczeniu etapu `stage` (1-based). */
export function sponsorAdvance(stage: number, grade: StageGrade): number {
  return Math.round((SPONSOR_BASE * stage * SPONSOR_GRADE[grade]) / 5) * 5;
}

/** Premia za pokonanie rywala-ducha w utworze. */
export const rivalPay = (stars: number, difficulty: Difficulty, stage: number): number => Math.round((songPay(stars, difficulty, stage) * RIVAL_BONUS) / 5) * 5;

/** Losuje element listy, którego jeszcze nie było (`used` = indeksy); gdy wszystkie były, z całej listy. */
export function pickUnused<T>(list: readonly T[], used: Iterable<number>, rand: () => number = Math.random): { item: T; index: number } {
  const seen = new Set(used);
  const free = list.map((_, i) => i).filter((i) => !seen.has(i));
  const from = free.length ? free : list.map((_, i) => i);
  const index = from[Math.floor(rand() * from.length)];
  return { item: list[index], index };
}
