// Miara trudności partii liczona z chartu (autor 2026-12-17, plan kampanii krok 1): `diff_guitar` z song.ini
// ma nie każdy utwór, więc kampania (trasa od najłatwiejszych) i lista utworów potrzebują własnej miary.
// SPDX-License-Identifier: GPL-3.0-or-later
import type { Chart } from './chart';

/** Nuty bliżej niż to (s) to jeden akord. */
const CHORD_EPS = 0.005;
/** Okno najgęstszego fragmentu (s). */
const PEAK_WINDOW = 10;

export interface ChartDensity {
  /** Uderzenia (akord = jedno) na sekundę, średnio od pierwszej do ostatniej nuty. */
  nps: number;
  /** Uderzenia na sekundę w najgęstszych `PEAK_WINDOW` sekundach. */
  peak: number;
  /** Udział akordów wśród uderzeń (0–1). */
  chords: number;
  /** Udział HOPO i tapów (0–1). */
  fast: number;
  groups: number;
}

export function chartDensity(c: Chart): ChartDensity {
  const times: number[] = [];
  let chords = 0;
  let fast = 0;
  let size = 0;
  for (const n of c.notes) {
    const last = times.length ? times[times.length - 1] : -Infinity;
    if (n.time - last > CHORD_EPS) {
      if (size > 1) chords++;
      times.push(n.time);
      size = 1;
      if (n.kind === 'hopo' || n.kind === 'tap') fast++;
    } else size++;
  }
  if (size > 1) chords++;
  const groups = times.length;
  if (groups < 2) return { nps: 0, peak: 0, chords: 0, fast: 0, groups };
  const span = Math.max(PEAK_WINDOW, times[groups - 1] - times[0]);
  let best = 0;
  for (let i = 0, j = 0; i < groups; i++) {
    while (times[i] - times[j] >= PEAK_WINDOW) j++;
    best = Math.max(best, i - j + 1);
  }
  return { nps: groups / span, peak: best / PEAK_WINDOW, chords: chords / groups, fast: fast / groups, groups };
}

/**
 * Jedna liczba trudności (mniej więcej 0,5 dla bardzo łatwych do 12+ dla szybkich partii eksperckich):
 * średnia i szczytowa gęstość, podbite przez akordy (trudniejsze do złapania) i HOPO/tapy (tempo lewej ręki).
 */
export function chartRating(c: Chart): number {
  const d = chartDensity(c);
  if (!d.groups) return 0;
  const r = (0.55 * d.nps + 0.45 * d.peak) * (1 + 0.35 * d.chords + 0.15 * d.fast);
  return Math.round(r * 100) / 100;
}

/**
 * Ocena gry na skali 0–6 jak `diff_guitar` z song.ini (0.4.49, autor 2026-12-18: drugi pasek trudności w wyborze
 * utworu). Dobrane na bibliotece autora: średnie oceny partii eksperckich przy diff 1…6 to ok. 4,2 / 5,0 / 6,1 /
 * 6,6 / 7,4 / 9,3.
 */
export function ratingLevel(rating: number | undefined): number | undefined {
  if (rating === undefined || !(rating > 0)) return undefined;
  return Math.max(0, Math.min(6, Math.round((rating - 3) / 1.05)));
}
