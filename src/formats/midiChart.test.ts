import { describe, expect, it } from 'vitest';
import { parseMidi } from './midiFile';
import { parseMidiChart } from './midiChart';
import { buildPlayable } from './playable';

/** Mały zapis MIDI do testów: zdarzenia [tick, bajty] → plik format 1. */
function vlq(n: number): number[] {
  const out = [n & 0x7f];
  while ((n >>= 7)) out.unshift((n & 0x7f) | 0x80);
  return out;
}
function track(events: [number, number[]][]): number[] {
  const sorted = [...events].sort((a, b) => a[0] - b[0]);
  const body: number[] = [];
  let last = 0;
  for (const [tick, bytes] of sorted) {
    body.push(...vlq(tick - last), ...bytes);
    last = tick;
  }
  body.push(0, 0xff, 0x2f, 0);
  return [0x4d, 0x54, 0x72, 0x6b, (body.length >> 24) & 255, (body.length >> 16) & 255, (body.length >> 8) & 255, body.length & 255, ...body];
}
function midi(division: number, tracks: number[][]): Uint8Array {
  const header = [0x4d, 0x54, 0x68, 0x64, 0, 0, 0, 6, 0, 1, 0, tracks.length, division >> 8, division & 255];
  return new Uint8Array([...header, ...tracks.flat()]);
}
const text = (type: number, s: string) => [0xff, type, s.length, ...Array.from(s, (c) => c.charCodeAt(0))];
const on = (note: number) => [0x90, note, 100];
const off = (note: number) => [0x80, note, 0];

const FILE = midi(480, [
  track([
    [0, text(3, 'tempo')],
    [0, [0xff, 0x51, 3, 0x07, 0xa1, 0x20]], // 120 BPM
    [0, [0xff, 0x58, 4, 4, 2, 24, 8]],
    [1920, [0xff, 0x51, 3, 0x0f, 0x42, 0x40]], // 60 BPM
  ]),
  track([
    [0, text(3, 'EVENTS')],
    [0, text(1, '[section Intro]')],
    [1920, text(1, '[prc_verse_1]')],
  ]),
  track([
    [0, text(3, 'PART GUITAR')],
    [0, on(96)],
    [120, off(96)],
    [160, on(97)], // 1/3 ćwierćnuty po zielonej → naturalne HOPO
    [200, off(97)],
    [480, on(98)],
    [480, on(102)], // wymuszony strum
    [500, off(98)],
    [500, off(102)],
    [960, on(99)],
    [960, on(104)], // tap
    [1440, off(99)],
    [1440, off(104)],
    [960, on(116)],
    [1920, off(116)],
    // open przez sysex PS na Expert (trudność 3, typ 1)
    [1920, [0xf0, 8, 0x50, 0x53, 0, 0, 3, 1, 1, 0xf7]],
    [1920, on(96)],
    [2000, off(96)],
    [2010, [0xf0, 8, 0x50, 0x53, 0, 0, 3, 1, 0, 0xf7]],
    [0, on(60)],
    [100, off(60)],
  ]),
  track([
    [0, text(3, 'PART BASS')],
    [0, on(84)],
    [60, off(84)],
  ]),
]);

describe('parseMidi', () => {
  it('czyta nagłówek, nazwy ścieżek i zdarzenia', () => {
    const m = parseMidi(FILE);
    expect(m.division).toBe(480);
    expect(m.tracks.map((t) => t.name)).toEqual(['tempo', 'EVENTS', 'PART GUITAR', 'PART BASS']);
    expect(m.tracks[0].events.filter((e) => e.type === 'tempo')).toHaveLength(2);
  });
});

describe('parseMidiChart', () => {
  const chart = parseMidiChart(FILE);

  it('tempo, metrum, sekcje', () => {
    expect(chart.tempos.map((t) => Math.round(t.bpm))).toEqual([120, 60]);
    expect(chart.timeSigs[0]).toEqual({ tick: 0, numerator: 4, denominator: 4 });
    expect(chart.sections.map((s) => s.name)).toEqual(['Intro', 'verse 1']);
  });

  it('poziomy, instrumenty, open, flagi, Ultra', () => {
    expect(Object.keys(chart.tracks.guitar!).sort()).toEqual(['easy', 'expert']);
    expect(Object.keys(chart.tracks.bass!)).toEqual(['hard']);
    const ex = chart.tracks.guitar!.expert!;
    expect(ex.notes.map((n) => [n.tick, n.lane])).toEqual([
      [0, 0],
      [160, 1],
      [480, 2],
      [960, 3],
      [1920, 5],
    ]);
    expect(ex.ultra).toEqual([{ tick: 960, length: 960 }]);
  });

  it('grywalne nuty: HOPO, wymuszony strum, tap, sustain', () => {
    const c = buildPlayable(chart, 'guitar', 'expert');
    expect(c.notes.map((n) => n.kind)).toEqual(['strum', 'hopo', 'strum', 'tap', 'strum']);
    expect(c.notes[3].length).toBeCloseTo(0.5); // 480 ticków przy 120 BPM
    expect(c.notes[0].length).toBe(0); // 120 ticków < progu sustainu
    expect(c.notes[4].time).toBeCloseTo(2);
  });
});

it('keeps vocal note timing without lyrics and excludes phrase markers',()=>{
  const data=midi(480,[track([[0,text(3,'PART VOCALS')],[0,on(105)],[480,on(62)],[960,off(62)],[960,off(105)]])]);
  const chart=buildPlayable(parseMidiChart(data),'guitar','expert',{delayMs:100});
  expect(chart.vocalNotes).toEqual([{time:.6,end:1.1,pitch:62}]);
});
