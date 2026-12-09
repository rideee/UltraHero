/**
 * Model nut gotowy do grania: wszystko w sekundach utworu.
 * Parser Clone Hero (etap 4) będzie produkował właśnie to.
 */

export interface ChartNote {
  /** Czas uderzenia w sekundach utworu. */
  time: number;
  /** Próg 0–4 (zielony, czerwony, żółty, niebieski, pomarańczowy). */
  lane: number;
}

export interface BeatLine {
  time: number;
  /** Pierwsza miara taktu (rysowana mocniej). */
  downbeat: boolean;
}

export interface Chart {
  notes: ChartNote[];
  beats: BeatLine[];
}

/** Linie taktu dla stałego tempa. */
export function beatsForConstantTempo(bpm: number, beatsPerBar: number, count: number, offset = 0): BeatLine[] {
  const spb = 60 / bpm;
  return Array.from({ length: count }, (_, i) => ({ time: offset + i * spb, downbeat: i % beatsPerBar === 0 }));
}

/** Indeks pierwszego elementu z czasem ≥ `t` (elementy posortowane rosnąco po czasie). */
export function lowerBound<T extends { time: number }>(items: T[], t: number): number {
  let lo = 0;
  let hi = items.length;
  while (lo < hi) {
    const mid = (lo + hi) >> 1;
    if (items[mid].time < t) lo = mid + 1;
    else hi = mid;
  }
  return lo;
}
