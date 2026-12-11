import { describe, expect, it } from 'vitest';
import type { Chart } from './chart';
import { practiceAudioSpan, practiceChart, practiceSections } from './practice';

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
});
