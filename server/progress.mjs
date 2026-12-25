// Poziom gracza i osiągnięcia (autor 2026-12-17, plan 0.5 krok 6). Wspólne dla serwera i gry (gra importuje ten
// plik; typy w `progress.d.mts`). Liczone zawsze od nowa z zapisanych wyników, więc działa wstecz dla starych profili.
// SPDX-License-Identifier: GPL-3.0-or-later

import { BLUE_ACCURACY } from './campaignRules.mjs';

/** Mnożnik doświadczenia za poziom trudności partii (ostatni człon klucza wyniku `utwór|instrument|poziom`). */
export const DIFF_XP = { expert: 1.25, hard: 1, medium: 0.75, easy: 0.5 };
export const MAX_LEVEL = 99;
/** Doświadczenie za każdy z trzech celów utworu (0.6.21). */
export const GOAL_XP = 100;
/** Szacowana długość utworu (s) dla wyników bez zapisanej długości i bez przebiegu (sprzed 0.4.27). */
export const GUESS_SECONDS = 210;

/**
 * Doświadczenie za ukończony utwór: podstawa za gwiazdki × trudność × celność. Rośnie łagodnie, więc poziomy
 * przychodzą z grania wielu utworów, a nie z jednego dobrego wyniku.
 */
export function xpForScore(s) {
  if (!(s.score > 0)) return 0;
  const diff = String(s.key ?? '').split('|').pop();
  const stars = Math.max(0, Math.min(5, s.stars ?? 0));
  const acc = Math.max(0, Math.min(1, s.accuracy ?? 0));
  return Math.round(10 * (40 + 20 * stars) * (DIFF_XP[diff] ?? 1) * (0.5 + 0.5 * acc)) + GOAL_XP * Math.max(0, Math.min(3, s.feats?.goals ?? 0));
}

/**
 * Doświadczenie potrzebne, żeby z poziomu `n` wejść na `n + 1`. Dobrane tak, żeby poziom 50 (ostatnie osiągnięcie)
 * wypadał po ok. 30 godzinach grania (wyniki graczy z 2026-12-22: 11–14 tys. na godzinę), a 25 po 6–8.
 */
export function xpToNext(n) {
  return 300 * n;
}

/** Poziom z całkowitego doświadczenia: poziom, zdobyte na bieżącym poziomie i potrzebne do następnego. */
export function levelOf(xp) {
  let level = 1;
  let left = Math.max(0, Math.floor(xp));
  while (level < MAX_LEVEL && left >= xpToNext(level)) {
    left -= xpToNext(level);
    level++;
  }
  return { level, into: left, need: level >= MAX_LEVEL ? 0 : xpToNext(level) };
}

const PLAYS = [1, 10, 100, 200, 500];
/** Różne utwory, łączne gwiazdki, niebieskie gwiazdki, combo (0.5.80, autor: „więcej osiągnięć”). */
const SONGS = [25, 100, 200];
const STARS = [250, 1000];
const BLUES = [1, 10, 50];
const COMBOS = [500, 1000];
const AGAIN = 10;
const DAY_SONGS = 15;
const LONG_SECONDS = 600;
const HOURS = [1, 10, 30];
const LEVELS = [5, 10, 25, 50];
/** Kampanie (0.4.69): ukończone trasy i łączny zarobek w tysiącach UC. */
export const CAMPAIGNS_DONE = [1, 3, 5];
export const ULTCOINS_K = [10, 50, 100, 500, 1000];
/** Wydatki w sklepie w tysiącach UC. */
export const SPENT_K = [50, 100, 200];
/** Zarobek w jednej kampanii na osiągnięcie `ucTour`. */
export const TOUR_ULTCOINS = 40_000;
/** Rzeczy kupione w sklepie. */
export const SHOP_N = [1, 10, 25];
const isPerfect = (s) => (s.accuracy ?? 0) >= 0.99995;
const hasMod = (s, m) => String(s.mods ?? '').split('+').includes(m);

/**
 * Osiągnięcia w kolejności wyświetlania (autor: ogólne, niezależne od poziomu trudności; bez dni z rzędu i bez
 * kooperacji). `group` grupuje stopnie tego samego osiągnięcia na liście.
 */
export const ACHIEVEMENTS = [
  ...PLAYS.map((n) => ({ id: `plays${n}`, group: 'plays', n })),
  ...HOURS.map((n) => ({ id: `hours${n}`, group: 'hours', n })),
  ...SONGS.map((n) => ({ id: `songs${n}`, group: 'plays', n })),
  { id: 'again10', group: 'plays', n: AGAIN },
  { id: 'day15', group: 'plays', n: DAY_SONGS },
  { id: 'long', group: 'plays' },
  { id: 'allDiff', group: 'plays', n: 4 },
  { id: 'parts3', group: 'plays', n: 3 },
  { id: 'five1', group: 'skill' },
  ...STARS.map((n) => ({ id: `stars${n}`, group: 'skill', n })),
  ...BLUES.map((n) => ({ id: `blue${n}`, group: 'skill', n })),
  { id: 'acc100', group: 'skill' },
  { id: 'fc', group: 'skill' },
  { id: 'fc10', group: 'skill', n: 10 },
  ...COMBOS.map((n) => ({ id: `combo${n}`, group: 'skill', n })),
  { id: 'expertS', group: 'skill' },
  { id: 'ultraAll', group: 'skill' },
  { id: 'soloClean', group: 'skill' },
  { id: 'ghost', group: 'skill' },
  { id: 'setlist', group: 'skill' },
  { id: 'sudden', group: 'mods' },
  { id: 'tempo125', group: 'mods' },
  { id: 'tempo150', group: 'mods' },
  { id: 'precision', group: 'mods' },
  { id: 'mods3', group: 'mods' },
  ...LEVELS.map((n) => ({ id: `level${n}`, group: 'level', n })),
  ...CAMPAIGNS_DONE.map((n) => ({ id: `camp${n}`, group: 'campaign', n })),
  { id: 'campClean', group: 'campaign' },
  { id: 'campFinale', group: 'campaign' },
  { id: 'campStars', group: 'campaign' },
  ...ULTCOINS_K.map((n) => ({ id: `uc${n}`, group: 'campaign', n })),
  { id: 'ucTour', group: 'campaign' },
  { id: 'guest1', group: 'campaign' },
  ...SHOP_N.map((n) => ({ id: `shop${n}`, group: 'shop', n })),
  ...SPENT_K.map((n) => ({ id: `spent${n}`, group: 'shop', n })),
];

/** Długość gry wyniku w sekundach: zapisana przez grę, z przebiegu (próbka co sekundę) albo szacunek. */
function secondsOf(s) {
  if (s.feats && Number.isFinite(s.feats.sec) && s.feats.sec > 0) return s.feats.sec;
  // Przebieg: tablica próbek co sekundę (w grze) albo sama długość (serwer czyta tylko `json_array_length`).
  const n = s.timeline?.length;
  if (Number.isFinite(n) && n > 1) return n;
  return GUESS_SECONDS;
}

/** Część czasu gry, do której należy podejście; niedomknięte (`playing`, np. zerwane połączenie) = przerwane. */
export function timePart(x) {
  if (x.kind === 'practice') return 'practice';
  return x.outcome === 'finished' || x.outcome === 'failed' ? x.outcome : 'quit';
}

/**
 * Postęp gracza z jego wyników (`key`, `score`, `stars`, `accuracy`, `date`, `mods`, `feats`, `timeline`)
 * i przebiegów setlist (`done`, `total`, `date`). Osiągnięcia z datą zdobycia (pierwszy wynik, który je spełnił).
 * `sessions` (0.4.55) = podejścia ze zmierzonym czasem (`sec`, `date`, `kind`, `outcome`); wynik z `tracked` ma takie
 * podejście, więc jego długości nie szacujemy drugi raz. `awards` = osiągnięcia kampanii (id → data) z tabeli
 * `campaign_awards`: zapisane na stałe, więc usunięcie kampanii ich nie zabiera. `counts` = liczniki do pasków postępu.
 */
export function progressOf(scores, runs = [], sessions = [], awards = {}) {
  const list = [...scores].filter((s) => s && s.score > 0).sort((a, b) => (a.date ?? 0) - (b.date ?? 0));
  const got = {};
  const give = (id, date) => {
    if (!(id in got)) got[id] = date ?? 0;
  };
  let xp = 0;
  let plays = 0;
  const songs = new Map();
  const diffs = new Map();
  const parts = new Set();
  let stars = 0;
  let blue = 0;
  let fcs = 0;
  let combo = 0;
  let again = 0;
  let levels = 0;
  let day = 0;
  let dayOf = '';
  let daySongs = new Set();
  // Ukończone setlisty wplatamy w oś czasu, żeby data osiągnięcia była prawdziwa.
  const sets = runs.filter((r) => r && r.total > 0 && r.done === r.total).map((r) => r.date ?? 0);
  const firstSet = sets.length ? Math.min(...sets) : null;
  for (const s of list) {
    plays++;
    xp += xpForScore(s);
    const d = s.date ?? 0;
    for (const n of PLAYS) if (plays >= n) give(`plays${n}`, d);
    if (isPerfect(s)) give('acc100', d);
    if (s.feats?.fc || isPerfect(s)) {
      give('fc', d);
      if (++fcs >= 10) give('fc10', d);
    }
    const [diff, part, ...rest] = String(s.key ?? '').split('|').reverse();
    const song = rest.reverse().join('|');
    songs.set(song, (songs.get(song) ?? 0) + 1);
    again = Math.max(again, songs.get(song));
    for (const n of SONGS) if (songs.size >= n) give(`songs${n}`, d);
    if (again >= AGAIN) give('again10', d);
    if (diff in DIFF_XP) diffs.set(song, (diffs.get(song) ?? new Set()).add(diff));
    levels = Math.max(levels, diffs.get(song)?.size ?? 0);
    if (levels >= 4) give('allDiff', d);
    if (part) parts.add(part);
    if (parts.size >= 3) give('parts3', d);
    const today = new Date(d).toDateString();
    if (today !== dayOf) {
      dayOf = today;
      daySongs = new Set();
    }
    daySongs.add(song);
    day = Math.max(day, daySongs.size);
    if (day >= DAY_SONGS) give('day15', d);
    if ((s.feats?.sec ?? s.timeline?.length ?? 0) >= LONG_SECONDS) give('long', d);
    stars += Math.max(0, Math.min(5, s.stars ?? 0));
    for (const n of STARS) if (stars >= n) give(`stars${n}`, d);
    if ((s.stars ?? 0) >= 5) {
      give('five1', d);
      if ((s.accuracy ?? 0) >= BLUE_ACCURACY) {
        blue++;
        for (const n of BLUES) if (blue >= n) give(`blue${n}`, d);
      }
    }
    combo = Math.max(combo, s.maxCombo ?? 0);
    for (const n of COMBOS) if (combo >= n) give(`combo${n}`, d);
    if (diff === 'expert' && (s.accuracy ?? 0) >= BLUE_ACCURACY) give('expertS', d);
    if (s.feats?.ultra) give('ultraAll', d);
    if (s.feats?.solo) give('soloClean', d);
    if (s.feats?.ghost) give('ghost', d);
    if (hasMod(s, 'sudden')) give('sudden', d);
    if (hasMod(s, 't125') || hasMod(s, 't150')) give('tempo125', d);
    if (hasMod(s, 't150')) give('tempo150', d);
    if (hasMod(s, 'precision')) give('precision', d);
    if (String(s.mods ?? '').split('+').filter((m) => m && m !== 'classic').length >= 3) give('mods3', d);
    const lv = levelOf(xp).level;
    for (const n of LEVELS) if (lv >= n) give(`level${n}`, d);
  }
  if (firstSet !== null) give('setlist', firstSet);
  for (const [id, t] of Object.entries(awards)) give(id, t);
  // Czas gry: zmierzone podejścia (także przegrane, przerwane i ćwiczenia) i dawne wyniki bez pomiaru, po kolei.
  const time = { finished: 0, failed: 0, quit: 0, practice: 0, older: 0 };
  let sec = 0;
  const spans = [
    ...list.filter((s) => !s.tracked).map((s) => ({ sec: secondsOf(s), date: s.date ?? 0, part: 'older' })),
    ...sessions.filter((x) => x && x.sec > 0).map((x) => ({ sec: x.sec, date: x.date ?? 0, part: timePart(x) })),
  ].sort((a, b) => a.date - b.date);
  for (const x of spans) {
    sec += x.sec;
    time[x.part] += x.sec;
    for (const n of HOURS) if (sec >= n * 3600) give(`hours${n}`, x.date);
  }
  for (const k of Object.keys(time)) time[k] = Math.round(time[k]);
  const counts = { songs: songs.size, stars, blue, fcs, combo, again, day, levels, parts: parts.size };
  return { xp, ...levelOf(xp), plays, seconds: Math.round(sec), time, counts, achievements: got };
}

/**
 * Ile brakuje do osiągnięcia: [jest, trzeba] albo null, gdy to pojedynczy wyczyn. `wallet` = liczby z kampanii
 * i sklepu (`earned`, `spent`, `tours`, `items`), których nie ma w wynikach.
 */
export function goalOf(a, pr, wallet = {}) {
  if (!a.n) return null;
  const c = pr.counts ?? {};
  const name = a.id.replace(/\d+$/, '');
  const k = name === 'uc' || name === 'spent' ? 1000 : 1;
  const have = {
    plays: pr.plays, hours: pr.seconds / 3600, level: pr.level, songs: c.songs, stars: c.stars, blue: c.blue, fc: c.fcs, combo: c.combo,
    again: c.again, day: c.day, allDiff: c.levels, parts: c.parts, camp: wallet.tours, uc: wallet.earned, spent: wallet.spent, shop: wallet.items,
  }[name];
  return have == null ? null : [Math.min(Math.floor(have), a.n * k), a.n * k];
}

/** Co nowego między dwoma stanami postępu: nowe osiągnięcia (id) i awans (nowy poziom albo null). */
export function progressDiff(before, after) {
  if (!after) return { achievements: [], level: null };
  const had = before?.achievements ?? {};
  return {
    achievements: Object.keys(after.achievements).filter((id) => !(id in had)),
    level: before && after.level > before.level ? after.level : null,
  };
}
