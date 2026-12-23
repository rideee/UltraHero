import { describe, expect, it } from 'vitest';
import { laneLayout } from './laneLayout';

describe('układ torów', () => {
  it('jeden tor: środek, pełny rozmiar', () => {
    const l = laneLayout(1, 0.5, 0.8);
    expect(l.scale).toBe(1);
    expect(l.slots[0].center).toBe(0.5);
    expect(l.slots[0].strike).toBe(0.8);
  });

  it('szerokość z ustawień ogranicza rozmiar', () => {
    const l = laneLayout(2, 0.2, 0.8, 0.8);
    expect(l.scale).toBe(0.8);
    expect(laneLayout(3, 0.45, 0.8, 0.8).scale).toBe(laneLayout(3, 0.45, 0.8).scale);
  });

  it('mieszczą się: pełny rozmiar, symetrycznie wokół środka', () => {
    const l = laneLayout(2, 0.2, 0.8);
    expect(l.scale).toBe(1);
    expect(l.slots[0].center + l.slots[1].center).toBeCloseTo(1);
    expect(l.slots[1].center - l.slots[0].center).toBeCloseTo(0.2 * 1.2);
  });

  it('nie mieszczą się: zmniejszone i w całości na ekranie', () => {
    const w = 0.45;
    const l = laneLayout(3, w, 0.8);
    expect(l.scale).toBeLessThan(1);
    expect(l.slots[0].center - (w * l.scale) / 2).toBeGreaterThanOrEqual(0);
    expect(l.slots[2].center + (w * l.scale) / 2).toBeLessThanOrEqual(1);
  });

  it('przy lewej krawędzi zostaje miejsce na pasek publiczności i licznik mnożnika', () => {
    for (const [n, w] of [[2, 0.45], [3, 0.35], [4, 0.3]] as const) {
      const l = laneLayout(n, w, 0.8);
      expect(l.slots[0].center - w * l.scale * 0.6).toBeGreaterThanOrEqual(0.0099);
      expect(l.slots[n - 1].center + w * l.scale * 0.5).toBeLessThanOrEqual(0.9901);
    }
  });

  it('4 graczy na 16:9: siatka 2×2, ćwiartki ekranu', () => {
    const l = laneLayout(4, 0.6, 0.8);
    expect(l.grid).toBe(true);
    expect(l.scale).toBe(0.5);
    expect(l.slots.map((s) => [s.center, s.strike])).toEqual([
      [0.25, 0.4],
      [0.75, 0.4],
      [0.25, 0.9],
      [0.75, 0.9],
    ]);
  });

  it('4 graczy na szerokim ekranie: obok siebie', () => {
    const l = laneLayout(4, 0.3, 0.8);
    expect(l.grid).toBe(false);
    expect(l.scale).toBeGreaterThan(0.5);
  });
});
