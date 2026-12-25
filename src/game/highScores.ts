import type { ScoreFeats } from '../../server/progress.mjs';
import type { Analysis } from './analysis';
import type { PlayDevice } from './playStyle';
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
  /** Czym grał (autor 2026-12-10); brak = klawiatura (wyniki sprzed tej zmiany). */
  device?: PlayDevice;
  /** Tryb ze strumem; brak = bez strumu. */
  strum?: boolean;
  /** Zestaw modyfikatorów (`modsKey`, autor 2026-12-17, 0.4.21); brak = bez modyfikatorów. */
  mods?: string;
  /** Trafienia w sekcjach (tylko wysyłane na serwer, autor 2026-12-11). */
  sections?: { name: string | null; hit: number; total: number }[];
  /** Analiza gry (0.4.24): tylko na serwer, lokalna tabela jej nie trzyma. */
  analysis?: Analysis;
  /** Wyczyny do osiągnięć (0.4.43): pełne combo, frazy Ultra, solówka, duch, długość gry. */
  feats?: ScoreFeats;
  /** Naciśnięcia gracza (`inputLog.ts`, 0.6.4), tylko na serwer. */
  inputs?: string;
  /** Id podejścia ze zmierzonym czasem (0.4.55), tylko na serwer. */
  play?: string;
  /** Zaproszony do kampanii innego gracza (0.5.76): trasa i numer występu, tylko do wypłaty. */
  tour?: { id: string; gig?: number };
}

export interface SongScores {
  title: string;
  artist: string;
  instrument: string;
  difficulty: string;
  scores: ScoreRecord[];
}

export type ScoreTable = Record<string, SongScores>;

/** Bez limitu (autor 2026-12-10): każdy wynik zostaje na zawsze. */
export const KEEP_PER_PART = Infinity;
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

/**
 * Tabela wyniku (autor 2026-12-17, 0.4.22, plan 0.5 krok 2): tryb bez strumu i ze strumem mają osobne tabele
 * (bez strumu daje przewagę), a każdy zestaw modyfikatorów swoją: `pad` / `strum`, z modyfikatorami `strum|precision+t125`.
 * Tryb jest przy wyniku od 0.2.23 (wcześniejsze = bez strumu), modyfikatory od 0.4.21 (brak `mods` = bez).
 */
export function tableOf(r: { strum?: boolean; mods?: string }): string {
  return (r.strum ? 'strum' : 'pad') + (r.mods ? `|${r.mods}` : '');
}

/** Najlepszy wynik partii; z `tableId` tylko w tej tabeli. */
export function bestScore(table: ScoreTable, key: string, tableId?: string | null): ScoreRecord | null {
  const list = table[key]?.scores ?? [];
  return (tableId ? list.find((s) => tableOf(s) === tableId) : list[0]) ?? null;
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

/**
 * Wyniki drużyn z kooperacji (autor 2026-12-10): osobna tabela na utwór, wynik zespołu i skład (nicki, partie;
 * goście też, gdy grali z kimś z profilem).
 */
export interface TeamPlayer {
  nick: string;
  instrument: string;
  difficulty: string;
  /** Gość bez profilu. */
  guest?: boolean;
  device?: PlayDevice;
  strum?: boolean;
  /** Zestaw zasad i modyfikatory (od 0.6.6). */
  mods?: string;
}

export interface TeamRecord {
  score: number;
  stars: number;
  date: number;
  players: TeamPlayer[];
}

export interface SongTeams {
  key: string;
  title: string;
  artist: string;
  scores: TeamRecord[];
}

export type TeamTable = Record<string, SongTeams>;

/** Bez limitu, jak wyniki graczy. */
export const KEEP_TEAMS = Infinity;
const TEAM_KEY = 'ultrahero.coop';

/** Dodaje wynik drużyny (czysta funkcja). Zwraca miejsce albo -1. */
export function addTeamScore(table: TeamTable, key: string, info: { title: string; artist: string }, rec: TeamRecord): number {
  const entry = (table[key] ??= { key, ...info, scores: [] });
  Object.assign(entry, info);
  entry.scores.push(rec);
  entry.scores.sort((a, b) => b.score - a.score || a.date - b.date);
  entry.scores.length = Math.min(entry.scores.length, KEEP_TEAMS);
  return entry.scores.indexOf(rec);
}

export function loadTeams(): TeamTable {
  try {
    const raw = localStorage.getItem(TEAM_KEY);
    if (raw) return JSON.parse(raw) as TeamTable;
  } catch {
    // jak przy wynikach graczy
  }
  return {};
}

export function saveTeams(table: TeamTable): void {
  try {
    localStorage.setItem(TEAM_KEY, JSON.stringify(table));
  } catch {
    // zapis się nie udał
  }
}
