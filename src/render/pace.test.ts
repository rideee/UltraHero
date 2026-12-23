import { describe, expect, it } from 'vitest';
import { divisor, limits, MIN_SCALE, Refresh, SceneScale, skips } from './pace';

/** A card that needs `cost` ms: the picture waits for the next refresh when it is late. */
const run = (s: SceneScale, seconds: number, hz: number, cost: (scale: number) => number, clock = true) => {
  const budget = 1000 / hz;
  let debt = 0;
  for (let t = 0; t < seconds * 1000;) {
    const ms = cost(s.value);
    debt = Math.max(0, debt + ms - budget);
    let gap = budget;
    while (debt >= budget) (debt -= budget), (gap += budget);
    s.frame(gap, budget, clock ? ms : null);
    t += gap;
  }
  return s.value;
};

describe('refresh and frame limit', () => {
  it('finds the monitor rate, also when some frames are lost, and keeps it under load', () => {
    const r = new Refresh();
    for (let i = 0; i < 90; i++) r.tick(i % 3 ? 1000 / 240 : 2000 / 240);
    expect(r.hz).toBe(240);
    for (let i = 0; i < 300; i++) r.tick(2000 / 240);
    expect(r.hz).toBe(240);
    const shaky = new Refresh();
    for (let i = 0; i < 90; i++) shaky.tick(i % 2 ? 4 : 4.28);
    expect(shaky.hz).toBe(240);
    r.reset();
    for (let i = 0; i < 90; i++) r.tick(1000 / 60);
    expect(r.hz).toBe(60);
  });
  it('offers only rates the monitor shows evenly', () => {
    expect(limits(240)).toEqual([0, 120, 80, 60, 48]);
    expect(limits(60)).toEqual([0]);
    expect(limits(144)).toEqual([0, 72, 48]);
  });
  it('draws every n-th refresh', () => {
    expect([divisor(240, 0), divisor(240, 240), divisor(240, 120), divisor(240, 80), divisor(60, 120), divisor(144, 72)]).toEqual([1, 1, 2, 3, 1, 2]);
    for (const div of [1, 2, 3]) {
      let last = 0, drawn = 0;
      for (let i = 1; i <= 240; i++) {
        const now = i * 1000 / 240 + (i % 2 ? 0.4 : -0.4);
        if (!skips(now - last, 1000 / 240, div)) (last = now), drawn++;
      }
      expect(drawn).toBe(240 / div);
    }
  });
});

describe('stage sharpness', () => {
  it('stays full when every picture is on time, also when the clock of the card reads high', () => {
    expect(run(new SceneScale(), 60, 240, () => 2)).toBe(1);
    expect(run(new SceneScale(), 60, 240, () => 4.1)).toBe(1);
  });
  it('gives way within a few seconds and then rarely tries again', () => {
    const s = new SceneScale(), cost = (v: number) => 0.8 + 4.2 * v * v;
    run(s, 5, 240, cost);
    expect(cost(s.value)).toBeLessThan(1000 / 240);
    let changes = 0, last = s.value;
    for (let i = 0; i < 300; i++) if (run(s, 1, 240, cost) !== last) (last = s.value), changes++;
    expect(changes).toBeLessThan(14);
    expect(s.value).toBeGreaterThan(0.7);
  });
  it('comes back after a heavy moment', () => {
    const s = new SceneScale();
    run(s, 2, 60, (v) => 30 * v * v);
    expect(s.value).toBeLessThan(0.8);
    expect(run(s, 60, 60, (v) => 5 * v * v)).toBe(1);
    const blind = new SceneScale();
    run(blind, 2, 60, (v) => 30 * v * v, false);
    expect(blind.value).toBeLessThan(0.8);
    expect(run(blind, 120, 60, () => 5, false)).toBe(1);
  });
  it('is left alone when the card is not to blame', () => {
    const s = new SceneScale();
    for (let i = 0; i < 600; i++) s.frame(i % 3 ? 1000 / 60 : 2000 / 60, 1000 / 60, 4);
    expect(s.value).toBe(1);
  });
  it('does not judge menus and loading', () => {
    const s = new SceneScale();
    for (let i = 0; i < 600; i++) s.frame(i % 3 ? 1000 / 60 : 3000 / 60, 1000 / 60, 20, false);
    expect(s.value).toBe(1);
  });
  it('never goes below half, and a fixed choice is kept', () => {
    expect(run(new SceneScale(), 10, 60, () => 60)).toBe(MIN_SCALE);
    const s = new SceneScale('medium');
    expect(run(s, 2, 60, () => 60)).toBe(0.75);
    s.set('full');
    expect(run(s, 2, 60, () => 60)).toBe(1);
  });
});
