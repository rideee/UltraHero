// Setlisty i maraton (autor 2026-12-17, 0.4.30, plan 0.5 krok 5 część A): zestaw utworów granych po kolei solo,
// z przerwą i odliczaniem między utworami i podsumowaniem na końcu. Zapisane setlisty w profilu, tabela wyników
// łącznych i gra wieloosobowa to część B.
// SPDX-License-Identifier: GPL-3.0-or-later

/** Najwięcej utworów w setliście. */
export const SETLIST_MAX = 30;
/** Przerwy między utworami (s); 0 = od razu po DALEJ. */
export const SETLIST_BREAKS = [5, 10, 20, 30, 0] as const;
/** Ile utworów dokłada losowanie. */
export const RANDOM_COUNTS = [3, 5, 8, 10] as const;

/** Wynik jednego utworu setlisty (do podsumowania). */
export interface SetlistResult {
  title: string;
  artist: string;
  part: string;
  score: number;
  stars: number;
  rank: string;
  accuracy: number;
  maxCombo: number;
  /** Utwór przegrany albo pominięty (bez wyniku). */
  failed?: boolean;
}

/** Podsumowanie zestawu: suma punktów, gwiazdek, średnia celność ukończonych, liczba ukończonych. */
export function setlistTotals(list: readonly SetlistResult[]): { score: number; stars: number; accuracy: number; done: number; total: number } {
  const done = list.filter((r) => !r.failed);
  return {
    score: done.reduce((s, r) => s + Math.floor(r.score), 0),
    stars: done.reduce((s, r) => s + r.stars, 0),
    accuracy: done.length ? done.reduce((s, r) => s + r.accuracy, 0) / done.length : 0,
    done: done.length,
    total: list.length,
  };
}

/**
 * Losowe utwory do setlisty: z `pool` bez tych, które już są (`taken`), najwyżej `n`; `rnd` do testów.
 * Kolejność losowa (Fisher–Yates na kopii).
 */
export function pickRandom<T>(pool: readonly T[], n: number, taken: (x: T) => boolean, rnd: () => number = Math.random): T[] {
  const free = pool.filter((x) => !taken(x));
  for (let i = free.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [free[i], free[j]] = [free[j]!, free[i]!];
  }
  return free.slice(0, Math.max(0, n));
}

/** Przesunięcie pozycji listy o `dir` (zamiana z sąsiadem); zwraca nowy indeks. */
export function moveItem<T>(list: T[], i: number, dir: -1 | 1): number {
  const j = i + dir;
  if (i < 0 || i >= list.length || j < 0 || j >= list.length) return i;
  [list[i], list[j]] = [list[j]!, list[i]!];
  return j;
}
