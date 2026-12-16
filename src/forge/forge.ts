import { parseChartFile } from '../formats/chartFile';
import { parseMidiChart } from '../formats/midiChart';
import { DIFFICULTIES, INSTRUMENTS, type Difficulty, type Instrument, type RawChart } from '../formats/model';
import { missingDifficulties, reduceTrack, reductionSource } from '../formats/reduce';
import { appendChartSections } from './writeChart';
import { addMidiLevels } from './writeMidi';

/**
 * Ultra Hero Chart Forge (autor 2026-12-16): to samo generowanie łatwiejszych poziomów co w grze
 * (`reduce.ts`), ale zapisane do pliku chartu, żeby działało w każdej grze (Clone Hero, YARG).
 */

export type ChartName = 'notes.mid' | 'notes.chart';

export interface InstrumentPlan {
  instrument: Instrument;
  present: Difficulty[];
  missing: Difficulty[];
  /** Z którego poziomu będą generowane brakujące. */
  source: Difficulty | null;
}

export interface Generated {
  instrument: Instrument;
  difficulty: Difficulty;
  notes: number;
}

const utf8 = new TextDecoder('utf-8', { ignoreBOM: true });

export function parseChartBytes(name: ChartName, bytes: Uint8Array): RawChart {
  return name === 'notes.mid' ? parseMidiChart(bytes) : parseChartFile(utf8.decode(bytes).replace(/^﻿/, '')).chart;
}

/** Instrumenty z nutami: jakie poziomy są i których brakuje. */
export function planChart(raw: RawChart): InstrumentPlan[] {
  const out: InstrumentPlan[] = [];
  for (const instrument of INSTRUMENTS) {
    const present = DIFFICULTIES.filter((d) => (raw.tracks[instrument]?.[d]?.notes.length ?? 0) > 0);
    if (present.length === 0) continue;
    out.push({ instrument, present, missing: missingDifficulties(present), source: reductionSource(raw, instrument) });
  }
  return out;
}

/** Chart z dopisanymi brakującymi poziomami (null = nic do zrobienia); po zapisie sprawdza wynik ponownym odczytem. */
export function forgeChart(name: ChartName, bytes: Uint8Array): { bytes: Uint8Array; generated: Generated[] } | null {
  const raw = parseChartBytes(name, bytes);
  const levels: { instrument: Instrument; difficulty: Difficulty; track: ReturnType<typeof reduceTrack> }[] = [];
  for (const p of planChart(raw)) {
    const source = p.source ? raw.tracks[p.instrument]?.[p.source] : undefined;
    if (!source) continue;
    for (const d of p.missing) {
      if (d === 'expert') continue;
      const track = reduceTrack(raw, source, d);
      if (track.notes.length) levels.push({ instrument: p.instrument, difficulty: d, track });
    }
  }
  if (levels.length === 0) return null;

  let out: Uint8Array;
  if (name === 'notes.mid') out = addMidiLevels(bytes, levels);
  else {
    const bom = bytes[0] === 0xef && bytes[1] === 0xbb && bytes[2] === 0xbf;
    const text = appendChartSections(utf8.decode(bytes).replace(/^﻿/, ''), levels);
    const enc = new TextEncoder().encode(text);
    out = bom ? new Uint8Array([0xef, 0xbb, 0xbf, ...enc]) : enc;
  }

  // Kontrola: nowy plik musi mieć nowe poziomy z tą samą liczbą nut, a stare bez zmian.
  const check = parseChartBytes(name, out);
  for (const l of levels) {
    const got = check.tracks[l.instrument]?.[l.difficulty]?.notes.length ?? 0;
    if (got !== l.track.notes.length) throw new Error(`Kontrola nie przeszła: ${l.instrument} ${l.difficulty} ma ${got} nut zamiast ${l.track.notes.length}.`);
  }
  for (const p of planChart(raw)) {
    for (const d of p.present) {
      const a = raw.tracks[p.instrument]?.[d]?.notes.length ?? 0;
      const b = check.tracks[p.instrument]?.[d]?.notes.length ?? 0;
      if (a !== b) throw new Error(`Kontrola nie przeszła: ${p.instrument} ${d} zmienił liczbę nut (${a} → ${b}).`);
    }
  }
  return { bytes: out, generated: levels.map((l) => ({ instrument: l.instrument, difficulty: l.difficulty, notes: l.track.notes.length })) };
}
