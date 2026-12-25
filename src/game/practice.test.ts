import { describe, expect, it } from 'vitest';
import type { Chart } from './chart';
import { moveRange, rangeHere, stepRate, practiceAudioSpan, practiceChart, practiceSections, sectionStats, weakestSection } from './practice';

const notesEvery = (from: number, to: number, step = 1) =>
  Array.from({ length: Math.floor((to - from) / step) }, (_, i) => ({ time: from + i * step, lane: i % 5 }));

describe('tryb ćwiczeń', () => {
  it('sekcje z chartu, z dodanym początkiem przed pierwszą sekcją', () => {
    const chart: Chart = {
      notes: notesEvery(2, 60),
      beats: [],
      sections: [
        { time: 10, name: 'verse' },
        { time: 30, name: 'chorus' },
        { time: 70, name: 'outro' },
      ],
    };
    const s = practiceSections(chart, 80);
    expect(s.map((x) => x.name)).toEqual([null, 'verse', 'chorus']); // outro bez nut odpada
    expect(s[0]).toMatchObject({ time: 0, end: 10 });
    expect(s[2]).toMatchObject({ time: 30, end: 70 });
  });

  it('bez sekcji: kawałki po ok. 20 s od pierwszej nuty', () => {
    const chart: Chart = { notes: notesEvery(5, 65), beats: [] };
    const s = practiceSections(chart, 70);
    expect(s.length).toBe(3);
    expect(s[0].time).toBeCloseTo(4);
    for (let i = 1; i < s.length; i++) expect(s[i].time).toBeCloseTo(s[i - 1].end);
    expect(s[s.length - 1].end).toBe(70);
  });

  it('chart fragmentu ma tylko nuty z zakresu', () => {
    const chart: Chart = { notes: notesEvery(0, 30), beats: notesEvery(0, 30).map((n) => ({ time: n.time, downbeat: false })), solos: [{ time: 12, end: 14 }] };
    const c = practiceChart(chart, 10, 20);
    expect(c.notes.map((n) => n.time)).toEqual([10, 11, 12, 13, 14, 15, 16, 17, 18, 19]);
    expect(c.solos).toEqual([{ time: 12, end: 14 }]);
    expect(c.beats[0].time).toBe(7);
  });

  it('wycinek audio zaczyna się od rozbiegu, nie przed początkiem utworu', () => {
    expect(practiceAudioSpan({ from: 10, to: 20, rate: 0.5 })).toEqual({ offset: 7, end: 21 });
    expect(practiceAudioSpan({ from: 1, to: 20, rate: 1 })).toEqual({ offset: 0, end: 21 });
  });

  it('trafienia w sekcjach i najsłabsza sekcja', () => {
    const chart: Chart = { notes: notesEvery(0, 30), beats: [], sections: [{ time: 0, name: 'a' }, { time: 10, name: 'b' }, { time: 20, name: 'c' }] };
    const secs = practiceSections(chart, 30);
    // pudła: 2 w „a”, 5 w „b”, 0 w „c”
    const missed = new Set([1, 2, 11, 12, 13, 14, 15]);
    const st = sectionStats(chart, secs, (i) => !missed.has(i));
    expect(st.map((s) => [s.hit, s.total])).toEqual([[8, 10], [5, 10], [10, 10]]);
    expect(weakestSection(st)).toBe(1);
    expect(weakestSection(sectionStats(chart, secs, () => true))).toBe(-1);
  });
});

describe('tempo rośnie samo w ćwiczeniach', () => {
  it('dodaje krok do 100% i nie rośnie bez kroku', async () => {
    const { nextPracticeRate } = await import('./practice');
    expect(nextPracticeRate(0.75, 0.05)).toBe(0.8);
    expect(nextPracticeRate(0.95, 0.1)).toBe(1);
    expect(nextPracticeRate(1, 0.1)).toBeNull();
    expect(nextPracticeRate(0.6, 0)).toBeNull();
  });
});


describe('Dowolne miejsce i tempo co 5% (0.6.17)', () => {
  const chart = { notes: [5, 20, 21, 40].map((time) => ({ time, lane: 0, length: 0, kind: 'strum' })), beats: [] } as unknown as Chart;
  it('ĆWICZ TO MIEJSCE bierze ostatnie 10 s, a bez nut nic', () => {
    expect(rangeHere(chart, 22)).toEqual({ from: 12, to: 22 });
    expect(rangeHere(chart, 2)).toBeNull();
    expect(rangeHere(chart, 35)).toBeNull();
    expect(rangeHere(chart, 99)).toEqual({ from: 30.5, to: 40.5 });
  });
  it('przesuwa początek i koniec w granicach utworu', () => {
    expect(moveRange({ from: 10, to: 13 }, 'from', 5, 60)).toEqual({ from: 11, to: 13 });
    expect(moveRange({ from: 0, to: 13 }, 'from', -1, 60)).toEqual({ from: 0, to: 13 });
    expect(moveRange({ from: 10, to: 59.5 }, 'to', 1, 60)).toEqual({ from: 10, to: 60 });
  });
  it('tempo', () => {
    expect([stepRate(0.75, 1), stepRate(0.75, -1), stepRate(1, 1), stepRate(0.3, -1)]).toEqual([0.8, 0.7, 1, 0.3]);
  });
});
