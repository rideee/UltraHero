// Setlisty i maraton (autor 2026-12-17, 0.4.30, plan 0.5 krok 5 część A): zestaw utworów granych po kolei solo,
// z przerwą i odliczaniem między utworami i podsumowaniem na końcu. Zapisane setlisty w profilu, tabela wyników
// łącznych i gra wieloosobowa to część B.
// SPDX-License-Identifier: GPL-3.0-or-later

/** Najwięcej utworów w setliście. */
export const SETLIST_MAX = 30;
/** Przerwy między utworami (s); 0 = od razu po DALEJ. */
/** Przerwa między utworami w sekundach; 0 = brak: wyniki czekają na przycisk (domyślne od 0.4.40, autor). */
export const SETLIST_BREAKS = [0, 5, 10, 20, 30] as const;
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

// --- Część B (autor 2026-12-17, 0.4.32): zapisane setlisty, osobne tabele, przebiegi do /stats -------------------

/** Utwór setlisty jako odnośnik: id utworu w bibliotece, instrument i poziom. */
export interface SetlistRef {
  id: string;
  instrument: string;
  difficulty: string;
}
/** Utwór w przebiegu i na liście rozegranych: odnośnik + tytuł i wykonawca. */
export interface SetlistItemInfo extends SetlistRef {
  title: string;
  artist: string;
}
/** Wynik utworu w przebiegu (bez tytułu: ten jest w `items`). */
export type SetlistRunResult = { score: number; stars: number; rank: string; accuracy: number; maxCombo: number; failed?: undefined } | { failed: true };
/** Przebieg setlisty (serwer `setlist_runs`, bez serwera `localStorage`). */
export interface SetlistRun {
  nick: string;
  key: string;
  name: string;
  items: SetlistItemInfo[];
  results: SetlistRunResult[];
  score: number;
  stars: number;
  accuracy: number;
  done: number;
  total: number;
  /** Tabela jak przy wynikach (`pad` / `strum` + modyfikatory). */
  table: string;
  breakS: number;
  /** Czas od startu zestawu do podsumowania (ms). */
  duration: number;
  device: string;
  date: number;
}
/** Rozegrana setlista (jedna pozycja na klucz). */
export interface PlayedSetlist {
  key: string;
  name: string;
  items: SetlistItemInfo[];
  author: string;
  plays: number;
  players: number;
  best: number;
  bestNick: string;
  first: number;
  last: number;
}

/**
 * Klucz setlisty: ta sama kolejność tych samych partii = ta sama setlista i ta sama tabela, niezależnie od nazwy
 * i od tego, kto ją ułożył. FNV-1a 64 bity, `sl-` + 16 znaków szesnastkowych (serwer sprawdza ten wzór).
 */
export function setlistKey(items: readonly SetlistRef[]): string {
  const text = items.map((i) => `${i.id}:${i.instrument}:${i.difficulty}`).join('|');
  let h = 0xcbf29ce484222325n;
  for (const b of new TextEncoder().encode(text)) {
    h ^= BigInt(b);
    h = (h * 0x100000001b3n) & 0xffffffffffffffffn;
  }
  return `sl-${h.toString(16).padStart(16, '0')}`;
}

/** Wolna nazwa „Setlista N” (N od 1, pierwsza niezajęta). */
export function nextSetlistName(base: string, taken: readonly string[]): string {
  const used = new Set(taken.map((x) => x.toLowerCase()));
  for (let n = 1; ; n++) if (!used.has(`${base} ${n}`.toLowerCase())) return `${base} ${n}`;
}

/** Zapisana setlista (0.4.33): serwer (`setlists`) albo przeglądarka; autor, publiczna, liczba gier i rekord. */
export interface SavedSetlistInfo {
  id: string;
  key: string;
  name: string;
  items: SetlistItemInfo[];
  author: string;
  public: boolean;
  created: number;
  updated: number;
  plays: number;
  best: number | null;
  bestNick: string | null;
}
