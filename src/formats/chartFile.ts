import { emptyTrack, type Difficulty, type Instrument, type RawChart, type RawTrack } from './model';

/**
 * Parser formatu .chart (Moonscraper / Clone Hero, tekstowy).
 *
 *   [Song] { Resolution = 192 … }
 *   [SyncTrack] { 0 = B 120000 · 0 = TS 4 [wykładnik mianownika] }
 *   [Events] { 768 = E "section Intro" }
 *   [ExpertSingle] { 768 = N 0 0 (próg, długość) · N 5 flip HOPO · N 6 tap · N 7 open · S 2 długość (Ultra) · E solo / soloend }
 */

const DIFFS: Record<string, Difficulty> = { expert: 'expert', hard: 'hard', medium: 'medium', easy: 'easy' };
const INSTRUMENTS: Record<string, Instrument> = {
  single: 'guitar',
  doublebass: 'bass',
  doublerhythm: 'rhythm',
  doubleguitar: 'coop',
  keyboard: 'keys',
};

export interface ChartFileResult {
  chart: RawChart;
  /** Metadane z sekcji [Song] (zapasowe, gdy brak song.ini). */
  song: Record<string, string>;
}

function unquote(s: string): string {
  const t = s.trim();
  return t.startsWith('"') && t.endsWith('"') && t.length >= 2 ? t.slice(1, -1) : t;
}

export function parseChartFile(text: string): ChartFileResult {
  const chart: RawChart = {
    format: 'chart',
    resolution: 192,
    offset: 0,
    tempos: [],
    timeSigs: [],
    sections: [],
    tracks: {},
    endTick: 0,
  };
  const song: Record<string, string> = {};

  let section = '';
  let phraseStart: number | null = null;
  let track: RawTrack | null = null;
  let soloStart = -1;

  for (const rawLine of text.replace(/^﻿/, '').split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line === '{') continue;
    if (line === '}') {
      section = '';
      track = null;
      continue;
    }
    const header = /^\[(.+)\]$/.exec(line);
    if (header) {
      section = header[1].trim();
      track = null;
      const m = /^(expert|hard|medium|easy)(single|doublebass|doublerhythm|doubleguitar|keyboard)$/i.exec(section);
      if (m) {
        const diff = DIFFS[m[1].toLowerCase()];
        const inst = INSTRUMENTS[m[2].toLowerCase()];
        const byDiff = (chart.tracks[inst] ??= {});
        track = byDiff[diff] ??= emptyTrack();
        soloStart = -1;
      }
      continue;
    }

    const eq = line.indexOf('=');
    if (eq < 0) continue;
    const key = line.slice(0, eq).trim();
    const value = line.slice(eq + 1).trim();

    if (section.toLowerCase() === 'song') {
      song[key.toLowerCase()] = unquote(value);
      if (key.toLowerCase() === 'resolution') chart.resolution = Number(value) || 192;
      if (key.toLowerCase() === 'offset') chart.offset = Number(unquote(value)) || 0;
      continue;
    }

    const tick = Number(key);
    if (!Number.isFinite(tick)) continue;
    const [type, ...rest] = value.split(/\s+/);
    chart.endTick = Math.max(chart.endTick, tick);

    if (section.toLowerCase() === 'synctrack') {
      if (type === 'B') chart.tempos.push({ tick, bpm: Number(rest[0]) / 1000 });
      else if (type === 'TS') {
        chart.timeSigs.push({ tick, numerator: Number(rest[0]) || 4, denominator: 2 ** (rest[1] !== undefined ? Number(rest[1]) : 2) });
      }
      continue;
    }

    if (section.toLowerCase() === 'events') {
      if (type === 'E') {
        const text = unquote(value.slice(1));
        const sec = /^section\s+(.*)$/i.exec(text);
        if (sec) chart.sections.push({ tick, name: sec[1].trim() });
        // Karaoke: „lyric słowo”, „phrase_start” / „phrase_end” (linijki tekstu).
        const ly = /^lyric\s+(.*)$/i.exec(text);
        if (ly) (chart.lyrics ??= []).push({ tick, text: ly[1] });
        if (/^phrase_start$/i.test(text)) phraseStart = tick;
        if (/^phrase_end$/i.test(text) && phraseStart !== null) {
          (chart.phrases ??= []).push({ tick: phraseStart, length: tick - phraseStart });
          phraseStart = null;
        }
      }
      continue;
    }

    if (!track) continue;
    if (type === 'N') {
      const fret = Number(rest[0]);
      const length = Number(rest[1]) || 0;
      chart.endTick = Math.max(chart.endTick, tick + length);
      if (fret >= 0 && fret <= 4) track.notes.push({ tick, lane: fret, length });
      else if (fret === 7) track.notes.push({ tick, lane: 5, length });
      else if (fret === 5) track.flags.set(tick, { ...track.flags.get(tick), flip: true });
      else if (fret === 6) track.flags.set(tick, { ...track.flags.get(tick), tap: true });
    } else if (type === 'S' && Number(rest[0]) === 2) {
      track.ultra.push({ tick, length: Number(rest[1]) || 0 });
    } else if (type === 'E') {
      const ev = unquote(value.slice(1)).toLowerCase();
      if (ev === 'solo') soloStart = tick;
      else if (ev === 'soloend' && soloStart >= 0) {
        track.solos.push({ tick: soloStart, length: tick - soloStart });
        soloStart = -1;
      }
    }
  }

  for (const byDiff of Object.values(chart.tracks)) {
    for (const t of Object.values(byDiff ?? {})) t?.notes.sort((a, b) => a.tick - b.tick || a.lane - b.lane);
  }
  // Fraza bez phrase_end: kończy się takt po ostatniej sylabie.
  if (phraseStart !== null && chart.lyrics?.length) (chart.phrases ??= []).push({ tick: phraseStart, length: Math.max(0, chart.lyrics[chart.lyrics.length - 1]!.tick - phraseStart + chart.resolution) });
  return { chart, song };
}
