import type { Analysis } from '../game/analysis';
// Typy danych /api/stats i osie dni, wspólne dla /stats i /admin.
// SPDX-License-Identifier: GPL-3.0-or-later

import { date } from './common';

/** Trasa koncertowa, w której padł wynik (0.4.64): stan kampanii teraz. `deleted` = kampania już usunięta. */
export interface ScoreTour {
  deleted?: boolean;
  name?: string;
  instrument?: string;
  difficulty?: string;
  seed?: number;
  stages?: number;
  /** Otwarty etap od 0. */
  stage?: number;
  ultcoins?: number;
  created?: number;
  lastPlay?: number;
  finished?: number | null;
  stars?: number;
  songs?: number;
  passed?: number;
  plays?: number;
  fails?: number;
  /** Etap tego utworu od 0 (występ: etap, po którym był); brak = utwór już wymieniony. */
  songStage?: number;
  songPaid?: number;
  gig?: string;
}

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
  tour?: ScoreTour;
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
  tour?: ScoreTour;
  title: string;
  artist: string;
  instrument: string;
  difficulty: string;
}
/** Kampania na /stats (0.4.66): bez id; wskazuje ją nick i `created`. */
export interface PublicCampaign {
  nick: string;
  name: string;
  instrument: string;
  difficulty: string;
  seed: number;
  stages: number;
  stage: number;
  ultcoins: number;
  created: number;
  lastPlay: number;
  finished: number | null;
  songs: number;
  passed: number;
  stars: number;
}
export interface PublicCampaignDetail {
  stats: import('../profiles').CampaignStats;
  songs: { title: string; artist: string; stage: number; stars: number; score: number; accuracy: number; passed: boolean; plays: number; fails: number; paid: number; rival: boolean }[];
  gigs: { stage: number; kind: string; state: string; title: string; artist: string; stars: number; score: number; paid: number }[];
}
export interface UltcoinRank {
  nick: string;
  earned: number;
  bank: number;
  campaigns: number;
  finished: number;
}

export interface PlayerPage {
  nick: string;
  joined: number;
  finished: number;
  progress: import('../../server/progress.mjs').Progress;
  look?: import('./myProfile').Look;
  /** Konto Ultcoinów i kampanie gracza (0.4.66). */
  ultcoins?: { bank: number; earned: number };
  campaigns?: PublicCampaign[];
  /** Ilu graczy ma każde osiągnięcie, najczęściej grani wykonawcy, liczby do pasków postępu (0.5.80). */
  rarity?: { players: number; got: Record<string, number> };
  artists?: { artist: string; plays: number }[];
  /** Zespół gracza i ukończone trasy (0.6.22). */
  band?: { name: string; logo: number; color: number };
  tours?: number;
  wallet?: { earned: number; spent: number; tours: number; items: number };
  recent: PlayerScore[];
  records: PlayerScore[];
}
export interface Stats {
  /** Kolory nicków i tytuły ze sklepu (0.4.70). */
  looks?: Record<string, import('../nickLook').NickLook>;
  generated: number;
  totals: { players: number; plays: number; songs: number; records: number; scores: number; coop: number; playsWeek: number; setlistRuns?: number; setlists?: number; setlistScores?: number; campaigns?: number };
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
  coop: { key: string; title: string; artist: string; scores: { score: number; stars: number; date: number; players: { nick: string; instrument: string; difficulty: string; guest?: boolean; device?: 'keyboard' | 'gamepad' | 'guitar'; strum?: boolean; mods?: string }[] }[] }[];
}


/** Etykieta dnia na osi (np. „12.12”) i pełna data w podpowiedzi. */
export function dayBars(days: { day: string; n: number }[]): { label: string; tip: string; value: number }[] {
  return days.map((d) => {
    const [y, m, dd] = d.day.split('-').map(Number);
    const t = new Date(y, m - 1, dd).getTime();
    return { label: `${dd}.${String(m).padStart(2, '0')}`, tip: date(t), value: d.n };
  });
}

