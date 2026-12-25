// Kampania (autor 2026-12-17, docs/kampania.md, krok 1): trasa koncertowa z biblioteki, wypłaty w Ultcoinach,
// próg etapu. Same czyste funkcje (bez gry i serwera), żeby dało się je sprawdzić testami i użyć po obu stronach.
// SPDX-License-Identifier: GPL-3.0-or-later
// Wypłaty, próg etapu i sponsor są we wspólnym module serwera (0.4.52): serwer liczy Ultcoiny tym samym kodem.
import { PER_STAGE, STAGES } from '../../server/campaignRules.mjs';
export * from '../../server/campaignRules.mjs';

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

/** Poniżej tylu utworów kampanii nie da się zacząć. */
export const MIN_SONGS = 15;
/** Najmniej etapów przy małej bibliotece. */
const MIN_STAGES = 3;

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

/**
 * Utwory na festiwal zamiast spokojnego klubu (0.6.22): z następnej, trudniejszej części puli, a na ostatnim etapie
 * z najtrudniejszej trzeciej części. Ta sama kampania = te same utwory. null = za mało wolnych utworów.
 */
export function festSongs(pool: TourCandidate[], stages: number, stage: number, used: Set<string>, count: number, seed: number): TourCandidate[] | null {
  const last = stage >= stages - 1;
  let free = stageSlice(pool, stages, last ? stage : stage + 1).filter((c) => !used.has(c.id));
  if (last) free = free.slice(-Math.max(count, Math.ceil(free.length / 3)));
  if (free.length < count) return null;
  return shuffled(free, rng(seed ^ Math.imul(stage + 77, 0x9e3779b1))).slice(0, count).sort(byRating);
}

/** Losuje element listy, którego jeszcze nie było (`used` = indeksy); gdy wszystkie były, z całej listy. */
export function pickUnused<T>(list: readonly T[], used: Iterable<number>, rand: () => number = Math.random): { item: T; index: number } {
  const seen = new Set(used);
  const free = list.map((_, i) => i).filter((i) => !seen.has(i));
  const from = free.length ? free : list.map((_, i) => i);
  const index = from[Math.floor(rand() * from.length)];
  return { item: list[index], index };
}

/** Utwory, na które można wymienić utwór etapu `stage`: ta sama część puli, spoza trasy; bez `skip`, póki starczy. */
export function rerollChoices(pool: TourCandidate[], stages: number, stage: number, onTour: Set<string>, skip: Set<string>): TourCandidate[] {
  const free = stageSlice(pool, stages, stage).filter((c) => !onTour.has(c.id));
  const fresh = free.filter((c) => !skip.has(c.id));
  return fresh.length ? fresh : free;
}
