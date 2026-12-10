import { describe, expect, it } from 'vitest';
import { laneLayout } from './laneLayout';

describe('układ torów', () => {
  it('jeden tor: środek, pełny rozmiar', () => {
    expect(laneLayout(1, 0.5)).toEqual({ centers: [0.5], scale: 1 });
  });

  it('mieszczą się: pełny rozmiar, symetrycznie wokół środka', () => {
    const l = laneLayout(2, 0.2);
    expect(l.scale).toBe(1);
    expect(l.centers[0] + l.centers[1]).toBeCloseTo(1);
    expect(l.centers[1] - l.centers[0]).toBeCloseTo(0.2 * 1.2);
  });

  it('nie mieszczą się: zmniejszone i w całości na ekranie', () => {
    const w = 0.45;
    const l = laneLayout(4, w);
    expect(l.scale).toBeLessThan(1);
    expect(l.centers[0] - (w * l.scale) / 2).toBeGreaterThanOrEqual(0);
    expect(l.centers[3] + (w * l.scale) / 2).toBeLessThanOrEqual(1);
  });
});
