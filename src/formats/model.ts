/**
 * Wspólny, „surowy” model chartu w tickach, do którego sprowadzamy zarówno .chart, jak i .mid.
 * Z niego `buildPlayable` liczy nuty w sekundach (tempo, HOPO, sustainy).
 */

/** keys = klawisze z chartu Clone Hero (5 torów, gra się jak gitarą; autor 2026-12-11). */
export type Instrument = 'guitar' | 'bass' | 'rhythm' | 'coop' | 'keys';
export type Difficulty = 'expert' | 'hard' | 'medium' | 'easy';

export const INSTRUMENTS: Instrument[] = ['guitar', 'bass', 'rhythm', 'coop', 'keys'];
export const DIFFICULTIES: Difficulty[] = ['expert', 'hard', 'medium', 'easy'];

export interface TickNote {
  tick: number;
  /** 0–4 progi, 5 = open. */
  lane: number;
  /** Długość w tickach (0 = zwykła nuta). */
  length: number;
}

export interface TickSpan {
  tick: number;
  length: number;
}

/** Wymuszenia typu nut obowiązujące na danym ticku (dla wszystkich nut grupy). */
export interface TickFlags {
  /** .chart N 5: odwraca naturalne HOPO/strum. */
  flip?: boolean;
  /** .mid: wymuszone HOPO / wymuszony strum (odcinki). */
  forceHopo?: boolean;
  forceStrum?: boolean;
  tap?: boolean;
}

export interface RawTrack {
  notes: TickNote[];
  /** Flagi per tick (klucz = tick). */
  flags: Map<number, TickFlags>;
  ultra: TickSpan[];
  solos: TickSpan[];
}

export interface TempoEvent {
  tick: number;
  bpm: number;
}

export interface TimeSigEvent {
  tick: number;
  numerator: number;
  denominator: number;
}

export interface RawChart {
  format: 'chart' | 'mid';
  resolution: number;
  /** Przesunięcie z pliku .chart (s), zwykle 0. */
  offset: number;
  tempos: TempoEvent[];
  timeSigs: TimeSigEvent[];
  sections: { tick: number; name: string }[];
  /** Tekst piosenki (autor 2026-12-11, karaoke): sylaby z ticku i frazy wokalu (linijki). */
  lyrics?: { tick: number; text: string }[];
  phrases?: TickSpan[];
  vocalNotes?: (TickSpan & { pitch: number })[];
  tracks: Partial<Record<Instrument, Partial<Record<Difficulty, RawTrack>>>>;
  /** Ostatni tick z jakąkolwiek treścią (do linii taktu). */
  endTick: number;
}

export function emptyTrack(): RawTrack {
  return { notes: [], flags: new Map(), ultra: [], solos: [] };
}

/** Lista dostępnych (instrument, poziom) z co najmniej jedną nutą. */
export function availableParts(chart: RawChart): { instrument: Instrument; difficulty: Difficulty; notes: number }[] {
  const out: { instrument: Instrument; difficulty: Difficulty; notes: number }[] = [];
  for (const instrument of INSTRUMENTS) {
    for (const difficulty of DIFFICULTIES) {
      const n = chart.tracks[instrument]?.[difficulty]?.notes.length ?? 0;
      if (n > 0) out.push({ instrument, difficulty, notes: n });
    }
  }
  return out;
}
