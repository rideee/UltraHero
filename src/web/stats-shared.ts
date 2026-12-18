import type { Analysis } from '../game/analysis';
// Typy danych /api/stats i osie dni, wspólne dla /stats i /admin.
// SPDX-License-Identifier: GPL-3.0-or-later

import { date } from './common';

export interface Score {
  nick: string;
  score: number;
  stars: number;
  rank: string;
  accuracy: number;
  maxCombo: number;
  date: number;
  device?: 'keyboard' | 'gamepad' | 'guitar';
  strum?: boolean;
  /** Zestaw modyfikatorów (`modsKey`, od 0.4.21); brak = bez. */
  mods?: string;
  /** Trafienia w sekcjach (autor 2026-12-11, od 0.3.7; dawne wyniki bez). */
  sections?: { name: string | null; hit: number; total: number }[];
  /** Analiza gry (0.4.24); wyniki sprzed niej bez. */
  analysis?: Analysis;
}
export interface Board {
  key: string;
  title: string;
  artist: string;
  instrument: string;
  difficulty: string;
  best: Score[];
}
export interface Player {
  nick: string;
  joined: number;
  plays: number;
  lastPlay: number | null;
  records: number;
  /** Wszystkie ukończone gry gracza (każdy zapisany wynik). */
  finished: number;
  total: number;
  accuracy: number | null;
  ranks: Record<string, number>;
  stars: number;
  /** Poziom, doświadczenie i liczba osiągnięć (0.4.43); brak = serwer sprzed tej wersji. */
  level?: number;
  xp?: number;
  achievements?: number;
  /** Wersja grafiki profilu (0.4.45), brak = bez grafiki. */
  avatar?: number;
}

/** Strona gracza (0.4.43): `GET /api/stats/player?nick=`. */
export interface PlayerScore {
  score: number;
  stars: number;
  rank: string;
  accuracy: number;
  maxCombo: number;
  date: number;
  device: 'keyboard' | 'gamepad' | 'guitar';
  strum: boolean;
  mods?: string;
  title: string;
  artist: string;
  instrument: string;
  difficulty: string;
}
export interface PlayerPage {
  nick: string;
  joined: number;
  finished: number;
  progress: import('../../server/progress.mjs').Progress;
  look?: import('./myProfile').Look;
  recent: PlayerScore[];
  records: PlayerScore[];
}
export interface Stats {
  generated: number;
  totals: { players: number; plays: number; songs: number; records: number; scores: number; coop: number; playsWeek: number; setlistRuns?: number; setlists?: number; setlistScores?: number };
  playsPerDay: { day: string; n: number }[];
  modes: Record<string, number>;
  ranks: Record<string, number>;
  difficulties: Record<string, number>;
  instruments: Record<string, number>;
  topSongs: { title: string; artist: string; plays: number; last: number }[];
  players: Player[];
  /** Ostatnie ukończone gry (0.4.57), najnowsze pierwsze. */
  recent: (PlayerScore & { nick: string; sections?: Score['sections']; analysis?: Score['analysis'] })[];
  boards: Board[];
  /** Kto teraz gra (autor 2026-12-11): od zgłoszenia startu do wyników, wyjścia albo zamknięcia gry. */
  nowPlaying?: { nicks: string[]; title: string; artist: string; mode: string; part: string | null; difficulty: string | null; since: number }[];
  coop: { key: string; title: string; artist: string; scores: { score: number; stars: number; date: number; players: { nick: string; instrument: string; difficulty: string; guest?: boolean; device?: 'keyboard' | 'gamepad' | 'guitar'; strum?: boolean }[] }[] }[];
}


/** Etykieta dnia na osi (np. „12.12”) i pełna data w podpowiedzi. */
export function dayBars(days: { day: string; n: number }[]): { label: string; tip: string; value: number }[] {
  return days.map((d) => {
    const [y, m, dd] = d.day.split('-').map(Number);
    const t = new Date(y, m - 1, dd).getTime();
    return { label: `${dd}.${String(m).padStart(2, '0')}`, tip: date(t), value: d.n };
  });
}

