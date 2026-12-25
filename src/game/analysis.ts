// Analiza po utworze (autor 2026-12-17, 0.4.24, plan 0.5 krok 3): za wcześnie / za późno, pudła na progach,
// rodzaje nut, overstrum i propozycja poprawki kalibracji. Zbierane ze zdarzeń sędziego w trakcie gry,
// pokazywane w zakładce ANALIZA na wynikach, zapisywane na serwerze i pokazywane na /stats.
// SPDX-License-Identifier: GPL-3.0-or-later

import { OPEN_LANE } from './chart';
import type { JudgeEvent, NoteGroup } from './judge';

/** Szerokość kubełka histogramu (ms) i zasięg w obie strony (ms). */
export const HIST_BIN = 10;
export const HIST_RANGE = 150;
export const HIST_BINS = (HIST_RANGE * 2) / HIST_BIN;
/** Trafienie dalej niż tyle od nuty liczy się jako „za wcześnie” / „za późno” (ms). */
export const EARLY_MS = 15;
/** Ile trafień trzeba, żeby proponować kalibrację, i od jakiej mediany (ms). */
export const CALIB_MIN_HITS = 20;
// 20 ms (autor 2026-12-18, 0.4.65; wcześniej 6): mediany kolejnych utworów przy tej samej kalibracji różnią się o kilkanaście ms.
export const CALIB_MIN_SHIFT = 20;
/** Zakres kalibracji (jak w kalibratorze). */
export const CALIB_LIMIT = 300;

/** Rodzaje nut: kształt (pojedyncza, akord, open), sposób gry (strum, HOPO, tap), sustain. */
export const NOTE_TYPES = ['single', 'chord', 'open', 'strum', 'hopo', 'tap', 'sustain'] as const;
export type NoteType = (typeof NOTE_TYPES)[number];

export interface Analysis {
  v: 1;
  /** Trafione grupy (z przesunięciem). */
  hits: number;
  /** Średnia i mediana przesunięcia trafień (ms; dodatnie = za późno). */
  mean: number;
  median: number;
  /** Trafienia za wcześnie / za późno (dalej niż `EARLY_MS`). */
  early: number;
  late: number;
  /** Liczba trafień w kubełkach po `HIST_BIN` ms od −`HIST_RANGE` (skrajne zbierają resztę). */
  hist: number[];
  /** Nuty trafione i pudła na progach 0–4 i open (indeks 5). */
  lanes: { hit: number[]; miss: number[] };
  /** [trafione, wszystkie] dla rodzajów nut, które były w utworze; sustain = dotrzymane do końca. */
  types: Partial<Record<NoteType, [number, number]>>;
  overstrum: number;
}

function shapeOf(g: NoteGroup): NoteType {
  const frets = g.mask & 0b11111;
  if (!frets) return 'open';
  return frets & (frets - 1) ? 'chord' : 'single';
}

function lanesOf(mask: number): number[] {
  const out: number[] = [];
  for (let l = 0; l <= OPEN_LANE; l++) if (mask & (1 << l)) out.push(l);
  return out;
}

/** Zbiera analizę ze zdarzeń sędziego; `reset` przy każdym starcie utworu. */
export class AnalysisRecorder {
  private offsets: number[] = [];
  private laneHit = new Array<number>(OPEN_LANE + 1).fill(0);
  private laneMiss = new Array<number>(OPEN_LANE + 1).fill(0);
  private types = new Map<NoteType, [number, number]>();
  /** Trafione grupy z sustainem: true = ogon zerwany. */
  private sustains = new Map<NoteGroup, boolean>();
  private sustainMissed = 0;
  private overstrums = 0;

  reset(): void {
    this.offsets = [];
    this.laneHit.fill(0);
    this.laneMiss.fill(0);
    this.types.clear();
    this.sustains.clear();
    this.sustainMissed = 0;
    this.overstrums = 0;
  }

  private count(t: NoteType, hit: boolean): void {
    const c = this.types.get(t) ?? [0, 0];
    if (hit) c[0]++;
    c[1]++;
    this.types.set(t, c);
  }

  record(e: JudgeEvent, rate = 1): void {
    if (e.kind === 'hit' || e.kind === 'miss') {
      const g = e.group;
      const hit = e.kind === 'hit';
      // Nuta zaliczona trzymanym progiem nie mówi nic o wyczuciu; przy zmienionym tempie liczy się czas gracza.
      if (e.kind === 'hit' && !e.held) this.offsets.push((e.offset * 1000) / rate);
      for (const l of lanesOf(g.mask)) (hit ? this.laneHit : this.laneMiss)[l]++;
      this.count(shapeOf(g), hit);
      this.count(g.kind, hit);
      if (g.length > 0) {
        if (hit) this.sustains.set(g, false);
        else this.sustainMissed++;
      }
    } else if (e.kind === 'sustainDrop') {
      if (this.sustains.has(e.group)) this.sustains.set(e.group, true);
    } else if (e.kind === 'overstrum') this.overstrums++;
  }

  /** Wynik; null, gdy nie było żadnej nuty. */
  result(): Analysis | null {
    const types: Analysis['types'] = {};
    for (const t of NOTE_TYPES) {
      const c = this.types.get(t);
      if (c) types[t] = [c[0], c[1]];
    }
    const total = this.sustains.size + this.sustainMissed;
    if (total) types.sustain = [[...this.sustains.values()].filter((d) => !d).length, total];
    if (!this.offsets.length && !Object.keys(types).length) return null;
    return {
      v: 1,
      ...offsetStats(this.offsets),
      lanes: { hit: [...this.laneHit], miss: [...this.laneMiss] },
      types,
      overstrum: this.overstrums,
    };
  }
}

/** Statystyki przesunięć (ms). */
export function offsetStats(ms: number[]): Pick<Analysis, 'hits' | 'mean' | 'median' | 'early' | 'late' | 'hist'> {
  const hist = new Array<number>(HIST_BINS).fill(0);
  let sum = 0;
  let early = 0;
  let late = 0;
  for (const o of ms) {
    sum += o;
    if (o < -EARLY_MS) early++;
    else if (o > EARLY_MS) late++;
    const b = Math.floor((o + HIST_RANGE) / HIST_BIN);
    hist[Math.max(0, Math.min(HIST_BINS - 1, b))]++;
  }
  const sorted = [...ms].sort((a, b) => a - b);
  const n = sorted.length;
  const median = n === 0 ? 0 : n % 2 ? sorted[(n - 1) / 2]! : (sorted[n / 2 - 1]! + sorted[n / 2]!) / 2;
  return { hits: n, mean: n ? Math.round((sum / n) * 10) / 10 : 0, median: Math.round(median * 10) / 10, early, late, hist };
}

/**
 * Proponowana kalibracja ocen (ms) albo null, gdy nie ma czego poprawiać. Przesunięcie = czas uderzenia
 * po kalibracji minus czas nuty, więc stałe spóźnienie o x ms poprawia kalibracja większa o x.
 */
export function calibSuggestion(a: Analysis | null | undefined, current: number): number | null {
  if (!a || a.hits < CALIB_MIN_HITS || Math.abs(a.median) < CALIB_MIN_SHIFT) return null;
  const next = Math.max(-CALIB_LIMIT, Math.min(CALIB_LIMIT, Math.round(current + a.median)));
  return next === current ? null : next;
}
