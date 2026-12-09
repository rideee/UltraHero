/**
 * Najlepsze wyniki gracza, zapisywane lokalnie w przeglądarce (bez serwera i kont).
 * Klucz: utwór + instrument + poziom; dla każdego trzymamy kilka najlepszych podejść.
 */

export interface ScoreRecord {
  score: number;
  stars: number;
  rank: string;
  accuracy: number;
  maxCombo: number;
  /** Data w ms od 1970. */
  date: number;
}

export interface SongScores {
  title: string;
  artist: string;
  instrument: string;
  difficulty: string;
  scores: ScoreRecord[];
}

export type ScoreTable = Record<string, SongScores>;

export const KEEP_PER_PART = 5;
const KEY = 'ultrahero.scores';

export function scoreKey(songId: string, instrument: string, difficulty: string): string {
  return `${songId}|${instrument}|${difficulty}`;
}

/** Dodaje wynik do tabeli (czysta funkcja). Zwraca miejsce (0 = najlepszy) albo -1, jeśli nie wszedł. */
export function addScore(table: ScoreTable, key: string, info: Omit<SongScores, 'scores'>, rec: ScoreRecord): number {
  const entry = (table[key] ??= { ...info, scores: [] });
  Object.assign(entry, info);
  entry.scores.push(rec);
  // Przy remisie wyżej starszy wynik (nowy musi pobić, żeby być rekordem).
  entry.scores.sort((a, b) => b.score - a.score || a.date - b.date);
  entry.scores.length = Math.min(entry.scores.length, KEEP_PER_PART);
  return entry.scores.indexOf(rec);
}

export function bestScore(table: ScoreTable, key: string): ScoreRecord | null {
  return table[key]?.scores[0] ?? null;
}

/** Najlepszy wynik utworu na dowolnej partii, jeśli trzeba pokazać cokolwiek. */
export function bestForSong(table: ScoreTable, songId: string): ScoreRecord | null {
  let best: ScoreRecord | null = null;
  for (const [k, v] of Object.entries(table)) {
    if (!k.startsWith(songId + '|')) continue;
    const s = v.scores[0];
    if (s && (!best || s.score > best.score)) best = s;
  }
  return best;
}

export function loadScores(): ScoreTable {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) return JSON.parse(raw) as ScoreTable;
  } catch {
    // brak dostępu albo uszkodzone dane: zaczynamy od pustej tabeli
  }
  return {};
}

export function saveScores(table: ScoreTable): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(table));
  } catch {
    // zapis się nie udał: wyniki zostają do końca sesji
  }
}
