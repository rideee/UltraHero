import { describe, expect, it } from 'vitest';
import { metronomeChart, renderClickTrack } from './metronome';
import { lowerBound } from '../game/chart';

describe('metronom testowy', () => {
  it('klik zaczyna się dokładnie na próbce każdego bitu', () => {
    const sr = 48000;
    const data = renderClickTrack(sr, 120, 2);
    for (let beat = 0; beat < 8; beat++) {
      const s = Math.round(beat * 0.5 * sr);
      expect(Math.abs(data[s - 1] ?? 0)).toBeLessThan(1e-6);
      const peak = Math.max(...Array.from(data.subarray(s, s + 40), Math.abs));
      expect(peak).toBeGreaterThan(0.3);
    }
  });

  it('każda nuta chartu leży na bicie metronomu', () => {
    const chart = metronomeChart(120, 4);
    for (const n of chart.notes) {
      expect((n.time / 0.5) % 1).toBeCloseTo(0);
      expect(n.lane).toBeGreaterThanOrEqual(0);
      expect(n.lane).toBeLessThanOrEqual(4);
    }
    expect(chart.beats.filter((b) => b.downbeat).length).toBe(5);
  });
});

describe('lowerBound', () => {
  it('znajduje pierwszy element od danego czasu', () => {
    const items = [0, 1, 1, 2, 5].map((time) => ({ time }));
    expect(lowerBound(items, -1)).toBe(0);
    expect(lowerBound(items, 1)).toBe(1);
    expect(lowerBound(items, 1.5)).toBe(3);
    expect(lowerBound(items, 9)).toBe(5);
  });
});
