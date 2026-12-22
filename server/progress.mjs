// Poziom gracza i osiągnięcia (autor 2026-12-17, plan 0.5 krok 6). Wspólne dla serwera i gry (gra importuje ten
// plik; typy w `progress.d.mts`). Liczone zawsze od nowa z zapisanych wyników, więc działa wstecz dla starych profili.
// SPDX-License-Identifier: GPL-3.0-or-later

/** Mnożnik doświadczenia za poziom trudności partii (ostatni człon klucza wyniku `utwór|instrument|poziom`). */
export const DIFF_XP = { expert: 1.25, hard: 1, medium: 0.75, easy: 0.5 };
export const MAX_LEVEL = 99;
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
  return Math.round(10 * (40 + 20 * stars) * (DIFF_XP[diff] ?? 1) * (0.5 + 0.5 * acc));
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
const HOURS = [1, 10, 30];
const LEVELS = [5, 10, 25, 50];
/** Kampanie (0.4.69): ukończone trasy i łączny zarobek w tysiącach UC. */
export const CAMPAIGNS_DONE = [1, 3, 5];
export const ULTCOINS_K = [10, 50, 100, 500, 1000];
/** Wydatki w sklepie w tysiącach UC. */
export const SPENT_K = [50, 100, 200];
/** Zarobek w jednej kampanii na osiągnięcie `ucTour`. */
export const TOUR_ULTCOINS = 40_000;
const isPerfect = (s) => (s.accuracy ?? 0) >= 0.99995;
const hasMod = (s, m) => String(s.mods ?? '').split('+').includes(m);

/**
 * Osiągnięcia w kolejności wyświetlania (autor: ogólne, niezależne od poziomu trudności; bez dni z rzędu i bez
 * kooperacji). `group` grupuje stopnie tego samego osiągnięcia na liście.
 */
export const ACHIEVEMENTS = [
  ...PLAYS.map((n) => ({ id: `plays${n}`, group: 'plays', n })),
  ...HOURS.map((n) => ({ id: `hours${n}`, group: 'hours', n })),
  { id: 'acc100', group: 'skill' },
  { id: 'fc', group: 'skill' },
  { id: 'ultraAll', group: 'skill' },
  { id: 'soloClean', group: 'skill' },
  { id: 'ghost', group: 'skill' },
  { id: 'setlist', group: 'skill' },
  { id: 'sudden', group: 'mods' },
  { id: 'tempo125', group: 'mods' },
  ...LEVELS.map((n) => ({ id: `level${n}`, group: 'level', n })),
  ...CAMPAIGNS_DONE.map((n) => ({ id: `camp${n}`, group: 'campaign', n })),
  { id: 'campClean', group: 'campaign' },
  { id: 'campFinale', group: 'campaign' },
  { id: 'campStars', group: 'campaign' },
  ...ULTCOINS_K.map((n) => ({ id: `uc${n}`, group: 'campaign', n })),
  { id: 'ucTour', group: 'campaign' },
  ...SPENT_K.map((n) => ({ id: `spent${n}`, group: 'campaign', n })),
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
 * `campaign_awards`: zapisane na stałe, więc usunięcie kampanii ich nie zabiera.
 */
export function progressOf(scores, runs = [], sessions = [], awards = {}) {
  const list = [...scores].filter((s) => s && s.score > 0).sort((a, b) => (a.date ?? 0) - (b.date ?? 0));
  const got = {};
  const give = (id, date) => {
    if (!(id in got)) got[id] = date ?? 0;
  };
  let xp = 0;
  let plays = 0;
  // Ukończone setlisty wplatamy w oś czasu, żeby data osiągnięcia była prawdziwa.
  const sets = runs.filter((r) => r && r.total > 0 && r.done === r.total).map((r) => r.date ?? 0);
  const firstSet = sets.length ? Math.min(...sets) : null;
  for (const s of list) {
    plays++;
    xp += xpForScore(s);
    const d = s.date ?? 0;
    for (const n of PLAYS) if (plays >= n) give(`plays${n}`, d);
    if (isPerfect(s)) give('acc100', d);
    if (s.feats?.fc || isPerfect(s)) give('fc', d);
    if (s.feats?.ultra) give('ultraAll', d);
    if (s.feats?.solo) give('soloClean', d);
    if (s.feats?.ghost) give('ghost', d);
    if (hasMod(s, 'sudden')) give('sudden', d);
    if (hasMod(s, 't125') || hasMod(s, 't150')) give('tempo125', d);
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
  return { xp, ...levelOf(xp), plays, seconds: Math.round(sec), time, achievements: got };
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
