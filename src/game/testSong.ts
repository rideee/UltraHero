/**
 * Utwór próbny testu wydajności (autor 2026-12-25, 0.6.10): czterdzieści sekund, w których dzieje się wszystko,
 * co może się zdarzyć w piosence. Idzie przez zwykłą grę, więc liczby są takie jak w utworze.
 * SPDX-License-Identifier: GPL-3.0-or-later
 */
import type { LibraryEntry } from '../library/entry';
import type { Shot } from '../scene/venueCamera';
import type { VocalRole } from '../scene/vocalCue';
import { beatsForConstantTempo, type Chart, type ChartNote } from './chart';

const BPM = 150;
const BEAT = 60 / BPM;
const BEATS = 100;
export const TEST_SECONDS = BEATS * BEAT;

export function testChart(): Chart {
  const notes: ChartNote[] = [];
  const at = (beat: number, lane: number, length = 0, kind: ChartNote['kind'] = 'strum') => notes.push({ time: beat * BEAT, lane, length: length * BEAT, kind });
  const run = [0, 1, 2, 3, 4, 3, 2, 1];
  // Pojedyncze nuty i akordy.
  for (let i = 0; i < 28; i++) at(4 + i / 2, run[i % 8]!);
  for (let i = 0; i < 24; i++) (at(18 + i / 2, i % 4), at(18 + i / 2, (i % 4) + 1));
  // Szybkie HOPO i tapy, w środku open.
  for (let i = 0; i < 48; i++) at(30 + i / 4, i % 12 === 11 ? 5 : run[i % 8]!, 0, i % 4 ? (i < 24 ? 'hopo' : 'tap') : 'strum');
  // Długie nuty z whammy i nuty w trakcie długich.
  for (let i = 0; i < 4; i++) (at(43 + i * 3, i, 2.5), at(43 + i * 3, i + 1, 2.5));
  for (let i = 0; i < 4; i++) (at(55 + i * 3, 0, 2.6), at(56 + i * 3, 3), at(56.5 + i * 3, 4), at(57 + i * 3, 2));
  // Solówka i gęsty koniec.
  for (let i = 0; i < 64; i++) at(68 + i / 4, run[(i * 3) % 8]!, 0, i % 8 ? 'hopo' : 'strum');
  for (let i = 0; i < 24; i++) (at(85 + i / 2, 0), at(85 + i / 2, 2), at(85 + i / 2, (i % 2) + 3));
  notes.sort((a, b) => a.time - b.time || a.lane - b.lane);
  const names = ['Intro', 'Verse 1', 'Chorus 1', 'Bridge', 'Guitar Solo', 'Outro'];
  return {
    notes,
    beats: beatsForConstantTempo(BPM, 4, BEATS + 1),
    ultra: [4, 20, 43, 55, 86].map((b) => ({ time: b * BEAT, end: (b + 4) * BEAT })),
    solos: [{ time: 68 * BEAT, end: 84 * BEAT }],
    sections: names.map((name, i) => ({ time: [2, 18, 30, 43, 68, 85][i]! * BEAT, name })),
    lyrics: Array.from({ length: 11 }, (_, i) => {
      const time = (6 + i * 8) * BEAT;
      return { time, end: time + 6 * BEAT, words: ['Ultra', 'Hero', 'plays', 'it', 'loud'].map((text, k) => ({ time: time + k * BEAT, text, join: false })) };
    }),
  };
}

/** Cisza w trzech ścieżkach: tyle miewa zwykły utwór, a test nie hałasuje. */
export function testEntry(ctx: BaseAudioContext): LibraryEntry {
  const silence = ctx.createBuffer(2, Math.ceil(TEST_SECONDS * ctx.sampleRate), ctx.sampleRate);
  return {
    id: 'performance-test', title: 'Ultra Hero', artist: 'Test', album: '', year: '', genre: '', charter: '',
    // Jak metronom: bez wyników, statystyk i zgłoszeń na serwer.
    origin: 'metronome',
    parts: [{ instrument: 'guitar', difficulty: 'expert' }],
    audioNames: [], previewMs: 0, lengthMs: TEST_SECONDS * 1000, intensity: {},
    load: async () => null,
    chart: testChart(),
    stems: ['song', 'guitar', 'vocals'].map((name) => ({ name, buffer: silence })),
  };
}

const SHOTS: Shot[] = ['wide', 'singer', 'drums', 'back', 'rhythm', 'wide', 'backSide', 'lead', 'singer2'];
const VOICES: VocalRole[] = ['dance', 'singer', 'singer2', 'both'];

/** Ultra zaczyna się dwa razy, z pełnym paskiem. */
const ULTRA_AT = [8, 25];

/** Co dzieje się w tej chwili próby. */
export const testScript = {
  /** Kolejne ujęcie co dwie sekundy, także zza zespołu, jeśli gracz ich nie wyłączył. */
  shot: (t: number, back = true): Shot => {
    const list = back ? SHOTS : SHOTS.filter((s) => !s.startsWith('back'));
    return list[Math.floor(Math.max(0, t) / 2) % list.length]!;
  },
  vocal: (t: number): VocalRole => VOICES[Math.floor(Math.max(0, t) / 5) % VOICES.length]!,
  /** Gwiazdki rosną co półtorej sekundy, a komplet na zmianę złoty i w kolorze Ultra. */
  stars: (t: number): { count: number; top: boolean } => ({ count: t < 0 ? 0 : Math.min(5, Math.floor(t / 1.5)), top: t >= 9 && Math.floor(t / 3) % 2 === 1 }),
  /** Numer uruchomienia Ultra, które już powinno się zacząć (0 = jeszcze żadne). */
  ultra: (t: number): number => ULTRA_AT.filter((s) => t >= s).length,
  /** Chwile bez autoplay: pudła, zerwane combo i wygaszony tor. */
  misses: (t: number): boolean => (t >= 5 && t < 5.8) || (t >= 22.5 && t < 23.3) || (t >= 35 && t < 35.6),
  whammy: (t: number): number => (Math.floor(t / 1.7) % 2 ? 0.5 + 0.5 * Math.sin(t * 11) : 0),
};
