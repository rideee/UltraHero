import type { LyricLine } from './lyrics';
/**
 * Model nut gotowy do grania: wszystko w sekundach utworu.
 * Parsery Clone Hero (src/formats) produkują właśnie to.
 */

/** Próg „open” (struna bez progów) zapisujemy jako tor 5. */
export const OPEN_LANE = 5;

/** Strum: trzeba uderzyć. HOPO: wystarczy próg po trafionej nucie. Tap: wystarczy próg zawsze. */
export type NoteKind = 'strum' | 'hopo' | 'tap';

export interface ChartNote {
  /** Czas uderzenia w sekundach utworu. */
  time: number;
  /** Próg 0–4 (zielony, czerwony, żółty, niebieski, pomarańczowy) albo OPEN_LANE. */
  lane: number;
  /** Długość nuty trzymanej (sustain) w sekundach; 0 = zwykła nuta. */
  length?: number;
  kind?: NoteKind;
}

export interface BeatLine {
  time: number;
  /** Pierwsza miara taktu (rysowana mocniej). */
  downbeat: boolean;
}

/** Odcinek czasu (fraza Ultra, solo). */
export interface TimeSpan {
  time: number;
  end: number;
}

export interface Section {
  time: number;
  name: string;
}

export interface Chart {
  notes: ChartNote[];
  beats: BeatLine[];
  /** Frazy Ultra (odpowiednik star power). */
  ultra?: TimeSpan[];
  solos?: TimeSpan[];
  sections?: Section[];
  /** Tekst piosenki w linijkach (karaoke), gdy chart go ma. */
  lyrics?: LyricLine[];
  vocalNotes?: (TimeSpan & { pitch: number })[];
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
