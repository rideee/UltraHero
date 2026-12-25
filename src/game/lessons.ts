// Szkoła gitary (autor 2026-12-25, 0.6.21): krótkie lekcje, które gra układa sama: nuty, podkład i trzy tempa.
// SPDX-License-Identifier: GPL-3.0-or-later
import { beatsForConstantTempo, type Chart, type ChartNote } from './chart';
import type { LibraryEntry } from '../library/entry';

export const LESSON_TEMPOS = [0.7, 1, 1.3] as const;
/** Celność potrzebna do zaliczenia. */
export const LESSON_PASS = 0.9;
/** Takty odliczania i takty lekcji. */
const LEAD = 8;
const BARS = 12;
const BEATS = LEAD + BARS * 4;

type Add = (beat: number, lane: number, length?: number, kind?: ChartNote['kind']) => void;
interface Lesson {
  id: string;
  bpm: number;
  /** Lekcja ma sens tylko w trybie ze strumem. */
  strum?: boolean;
  /** Takty (od 0) z frazą Ultra. */
  ultra?: number[];
  bar(b: number, add: Add): void;
}

const wave = [0, 1, 2, 1];
export const LESSONS: readonly Lesson[] = [
  { id: 'one', bpm: 100, bar: (b, add) => { for (let i = 0; i < 4; i++) if (b % 2 === 0 || i !== 3) add(i, Math.floor(b / 4) % 3); } },
  { id: 'three', bpm: 100, bar: (b, add) => { for (let i = 0; i < 4; i++) add(i, wave[(b + i) % 4]!); if (b % 4 === 3) add(3.5, 2); } },
  { id: 'chords', bpm: 95, bar: (b, add) => { const l = [0, 1, 0, 2][b % 4]!; for (const i of b % 2 ? [0, 2, 3] : [0, 2]) { add(i, l); add(i, l + (b % 4 === 2 ? 2 : 1)); } } },
  { id: 'long', bpm: 95, bar: (b, add) => { add(0, b % 3, 1.75); if (b % 2) add(2, (b % 3) + 1, 1.5); else for (const i of [2, 3]) add(i, 2 - (b % 3)); } },
  { id: 'strum', bpm: 105, bar: (b, add) => { for (let i = 0; i < 8; i++) if (b % 4 !== 3 || i < 6) add(i / 2, b % 2 ? 1 + Math.floor(i / 4) : Math.floor(i / 4)); } },
  { id: 'five', bpm: 95, bar: (b, add) => { const up = [0, 1, 2, 3, 4, 3, 2, 1]; for (let i = 0; i < 4; i++) add(i, up[(b * 4 + i + Math.floor(b / 2)) % 8]!); if (b % 2) { add(1.5, 3); add(2.5, 4); } } },
  { id: 'hopo', bpm: 100, strum: true, bar: (b, add) => { const run = b % 2 ? [2, 1, 0, 1] : [0, 1, 2, 3]; for (const at of [0, 2]) run.slice(0, b < 4 ? 2 : 4).forEach((l, i) => add(at + i / 2, l, 0, i ? 'hopo' : 'strum')); } },
  { id: 'tap', bpm: 100, strum: true, bar: (b, add) => { const run = b % 2 ? [4, 3, 2, 1] : [0, 1, 2, 3]; run.forEach((l, i) => add(i / 2, l, 0, 'tap')); if (b > 3) run.forEach((l, i) => add(2 + i / 2, l, 0, 'tap')); else add(2, 2); } },
  { id: 'open', bpm: 95, bar: (b, add) => { add(0, 5); add(1, b % 3); if (b % 2) add(2, 5); add(3, (b % 3) + 1); } },
  { id: 'ultra', bpm: 105, ultra: [1, 3, 6, 9], bar: (b, add) => { if (b % 3 === 0) add(0, 1, 1.75); else for (const i of [0, 1]) add(i, i + (b % 2)); for (const i of [2, 2.5, 3]) add(i, (b + i * 2) % 4); } },
  { id: 'mix', bpm: 115, ultra: [2, 6, 10], bar: (b, add) => {
    if (b % 4 === 0) { for (const i of [0, 1, 2]) { add(i, i); add(i, i + 1); } add(3, 3); }
    else if (b % 4 === 1) { add(0, 2, 1.5); for (let i = 0; i < 4; i++) add(2 + i / 2, 3 - i); }
    else if (b % 4 === 2) for (let i = 0; i < 8; i++) add(i / 2, [0, 1, 2, 3, 4, 3, 2, 1][i]!);
    else { for (const i of [0, 0.5, 1]) add(i, 1); add(2, 0, 1.5); add(2, 2, 1.5); }
  } },
];

export function lessonChart(l: Lesson, tempo: number): Chart {
  const bpm = l.bpm * tempo;
  const beat = 60 / bpm;
  const notes: ChartNote[] = [];
  for (let b = 0; b < BARS; b++) l.bar(b, (at, lane, length = 0, kind = 'strum') => notes.push({ time: (LEAD + b * 4 + at) * beat, lane, length: length * beat, kind }));
  notes.sort((a, b) => a.time - b.time || a.lane - b.lane);
  return {
    notes,
    beats: beatsForConstantTempo(bpm, 4, BEATS + 5),
    ultra: (l.ultra ?? []).map((b) => ({ time: (LEAD + b * 4) * beat, end: (LEAD + b * 4 + 4) * beat - 0.01 })),
  };
}

/** Dźwięk progów: pentatonika e-moll, open najniżej. */
const PITCH = [196, 246.94, 293.66, 329.63, 392, 164.81];

/** Podkład (perkusja) i gitara gracza jako dwie ścieżki, więc pudło wycisza gitarę jak w zwykłym utworze. */
export function lessonAudio(l: Lesson, tempo: number, rate: number): { song: Float32Array<ArrayBuffer>; guitar: Float32Array<ArrayBuffer> } {
  const beat = 60 / (l.bpm * tempo);
  const size = Math.ceil((BEATS + 3) * beat * rate);
  const song = new Float32Array(size);
  const guitar = new Float32Array(size);
  let seed = 7;
  const noise = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) | 0) / 2 ** 31);
  const put = (at: number, seconds: number, f: (t: number) => number) => {
    const from = Math.round(at * rate);
    for (let i = 0; i < seconds * rate && from + i < size; i++) song[from + i]! += f(i / rate);
  };
  for (let b = 0; b < BEATS; b++) {
    const at = b * beat;
    if (b < LEAD) {
      // Odliczanie: pałeczki, w drugim takcie co uderzenie.
      if (b >= 4 || b % 2 === 0) put(at, 0.05, (t) => 0.4 * Math.exp(-t * 90) * Math.sin(2 * Math.PI * (b % 4 ? 1400 : 1900) * t));
      continue;
    }
    if (b % 2 === 0) put(at, 0.25, (t) => 0.6 * Math.exp(-t * 14) * Math.sin(2 * Math.PI * (48 * t + 6 * (1 - Math.exp(-t * 30)))));
    else put(at, 0.18, (t) => 0.3 * Math.exp(-t * 24) * (noise() + 0.6 * Math.sin(2 * Math.PI * 190 * t)));
    for (const half of [0, 0.5]) put(at + half * beat, 0.04, (t) => 0.1 * Math.exp(-t * 110) * noise());
  }
  for (const n of lessonChart(l, tempo).notes) {
    // Szarpnięta struna: opóźnienie ze sprzężeniem.
    const wait = Math.max(2, Math.round(rate / PITCH[n.lane]!));
    const line = Float32Array.from({ length: wait }, noise);
    const from = Math.round(n.time * rate);
    const long = Math.max(0.35, (n.length ?? 0) + 0.15);
    for (let i = 0; i < long * rate && from + i < size; i++) {
      const k = i % wait;
      line[k] = 0.4985 * (line[k]! + line[(k + 1) % wait]!);
      guitar[from + i]! += 0.35 * line[k]! * Math.min(1, (long - i / rate) * 20);
    }
  }
  return { song, guitar };
}

export function lessonEntry(l: Lesson, tempo: number, title: string, ctx: BaseAudioContext): LibraryEntry {
  const audio = lessonAudio(l, tempo, ctx.sampleRate);
  const chart = lessonChart(l, tempo);
  return {
    id: `lesson-${l.id}`, title, artist: 'Ultra Hero', album: '', year: '', genre: '', charter: '',
    // Jak metronom: bez wyników i zgłoszeń na serwer.
    origin: 'metronome',
    parts: [{ instrument: 'guitar', difficulty: 'easy' }],
    audioNames: [], previewMs: 0, lengthMs: (audio.song.length / ctx.sampleRate) * 1000, intensity: {},
    load: async () => null,
    chart,
    stems: (['song', 'guitar'] as const).map((name) => {
      const buffer = ctx.createBuffer(1, audio[name].length, ctx.sampleRate);
      buffer.copyToChannel(audio[name], 0);
      return { name, buffer };
    }),
  };
}

/** Zaliczone tempa lekcji: suma 1, 2 i 4 (kolejne tempa). */
export type LessonMarks = Record<string, number>;
export function cleanLessons(v: unknown): LessonMarks {
  const out: LessonMarks = {};
  if (v && typeof v === 'object') for (const l of LESSONS) {
    const n = (v as Record<string, unknown>)[l.id];
    if (typeof n === 'number' && Number.isInteger(n) && n > 0 && n < 8) out[l.id] = n;
  }
  return out;
}
