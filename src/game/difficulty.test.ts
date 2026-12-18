import { describe, expect, it } from 'vitest';
import type { Chart, ChartNote } from './chart';
import { chartDensity, chartRating } from './difficulty';

const chart = (notes: ChartNote[]): Chart => ({ notes, beats: [] });
const steady = (n: number, step: number, extra: Partial<ChartNote> = {}) => Array.from({ length: n }, (_, i) => ({ time: i * step, lane: i % 5, ...extra }));

describe('trudność partii', () => {
  it('liczy uderzenia (akord = jedno), szczyt i udział akordów', () => {
    const notes = steady(20, 0.5).flatMap((n) => [n, { ...n, lane: (n.lane + 2) % 5 }]);
    const d = chartDensity(chart(notes));
    expect(d.groups).toBe(20);
    expect(d.chords).toBe(1);
    expect(d.nps).toBeCloseTo(2, 1);
  });

  it('gęstsza, z akordami i HOPO = trudniejsza; pusta = 0', () => {
    const slow = chartRating(chart(steady(60, 0.5)));
    const fast = chartRating(chart(steady(240, 0.125)));
    const fastHopo = chartRating(chart(steady(240, 0.125, { kind: 'hopo' })));
    expect(fast).toBeGreaterThan(slow * 3);
    expect(fastHopo).toBeGreaterThan(fast);
    expect(chartRating(chart([]))).toBe(0);
  });
});
