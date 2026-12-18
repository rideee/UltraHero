// Zasady kampanii wspólne dla gry i serwera (autor 2026-12-17/18, docs/kampania.md): wypłaty w Ultcoinach,
// próg etapu, przedpłata sponsora. Serwer liczy wypłaty sam (klient podaje tylko gwiazdki), gra pokazuje te same liczby.
// SPDX-License-Identifier: GPL-3.0-or-later

export const STAGES = 8;
export const PER_STAGE = 5;
/** Etap zaliczony od tylu gwiazdek (3 × 4★ albo 4 × 3★), niezależnie od tego przejście wszystkich utworów etapu. */
export const STAGE_STARS = 12;
export const GREAT_STARS = 20;

/** Wypłata za gwiazdki (UC), poziom trudności, etap (propozycja z planu, do strojenia). */
export const PAY_STARS = [0, 25, 60, 120, 300, 600];
export const PAY_DIFFICULTY = { easy: 0.5, medium: 0.75, hard: 1, expert: 1.5 };
export const PAY_STAGE_STEP = 0.25;
export const SPONSOR_BASE = 200;
export const SPONSOR_GRADE = { great: 1.5, good: 1, barely: 0.6 };
/** Premia za pokonanie rywala-ducha (część wypłaty utworu, raz na utwór). */
export const RIVAL_BONUS = 0.5;
/** Mnożnik propozycji na koniec trasy. */
export const FINALE_MULT = 3;

/** Wymiana niezaliczonego utworu etapu na inny losowy (autor 2026-12-18, 0.4.60), z konta Ultcoinów. */
export const REROLL_COST = 500;

const round5 = (v) => Math.round(v / 5) * 5;

/** Od tylu minut utwór płaci więcej i jest wyróżniony na liście (autor 2026-12-18, 0.4.61). */
export const LONG_SONG_MS = 6 * 60e3;
/** Długość zwykłego utworu: dłuższy płaci tyle, ile takich utworów się w nim mieści. */
export const USUAL_SONG_MS = 4 * 60e3;
export const LENGTH_MULT_MAX = 15;

/** Mnożnik wypłaty za długość: do 6 minut 1, dalej długość / 4 min (6 min = 1,5, album 31 min = 7,7). */
export function lengthMult(lengthMs) {
  const ms = Number(lengthMs) || 0;
  return ms >= LONG_SONG_MS ? Math.min(LENGTH_MULT_MAX, Math.round((ms / USUAL_SONG_MS) * 10) / 10) : 1;
}

/** Wypłata za utwór (UC): gwiazdki × poziom trudności × etap (1-based) × długość, zaokrąglona do 5. */
export function songPay(stars, difficulty, stage, lengthMs = 0) {
  const base = PAY_STARS[Math.max(0, Math.min(5, Math.floor(Number(stars) || 0)))];
  return round5(base * (PAY_DIFFICULTY[difficulty] ?? 1) * (1 + PAY_STAGE_STEP * (Math.max(1, stage) - 1)) * lengthMult(lengthMs));
}

/** Ile dopłacić po nowym przejściu: płaci tylko poprawa gwiazdek (różnica wypłat), jak w GH3. */
export function payImprovement(oldStars, newStars, difficulty, stage, lengthMs = 0) {
  return newStars > oldStars ? songPay(newStars, difficulty, stage, lengthMs) - songPay(oldStars, difficulty, stage, lengthMs) : 0;
}

/** Suma najlepszych gwiazdek z przejść bez przegranej. */
export const stageStars = (songs) => songs.reduce((a, s) => a + (s.passed ? s.stars : 0), 0);

/** Etap zaliczony: próg gwiazdek albo przejście wszystkich utworów (zabezpieczenie przed zablokowaniem). */
export function stagePassed(songs) {
  return songs.length > 0 && (stageStars(songs) >= STAGE_STARS || songs.every((s) => s.passed));
}

export function stageGrade(songs) {
  const st = stageStars(songs);
  return st >= GREAT_STARS ? 'great' : st >= STAGE_STARS ? 'good' : 'barely';
}

/** Przedpłata sponsora po zaliczeniu etapu `stage` (1-based). */
export function sponsorAdvance(stage, grade) {
  return round5(SPONSOR_BASE * stage * (SPONSOR_GRADE[grade] ?? 1));
}

/** Premia za pokonanie rywala-ducha w utworze. */
export const rivalPay = (stars, difficulty, stage, lengthMs = 0) => round5(songPay(stars, difficulty, stage, lengthMs) * RIVAL_BONUS);
