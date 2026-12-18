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

/** Wypłata za utwór (UC): gwiazdki × poziom trudności × etap (1-based), zaokrąglona do 5. */
export function songPay(stars, difficulty, stage) {
  const base = PAY_STARS[Math.max(0, Math.min(5, Math.floor(Number(stars) || 0)))];
  return round5(base * (PAY_DIFFICULTY[difficulty] ?? 1) * (1 + PAY_STAGE_STEP * (Math.max(1, stage) - 1)));
}

/** Ile dopłacić po nowym przejściu: płaci tylko poprawa gwiazdek (różnica wypłat), jak w GH3. */
export function payImprovement(oldStars, newStars, difficulty, stage) {
  return newStars > oldStars ? songPay(newStars, difficulty, stage) - songPay(oldStars, difficulty, stage) : 0;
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
export const rivalPay = (stars, difficulty, stage) => round5(songPay(stars, difficulty, stage) * RIVAL_BONUS);
