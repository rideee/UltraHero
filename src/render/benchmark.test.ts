import { describe, expect, it } from 'vitest';
import { Benchmark, STEP_MS, TEST_STEPS } from './benchmark';
import { Tally } from './pace';

const run = (cost: (level: string, shot: string, i: number) => number) => {
  const b = new Benchmark();
  let i = 0;
  while (!b.done && i < 1e6) b.frame(cost(b.step!.level, b.step!.shot, i++));
  return b;
};

describe('performance test', () => {
  it('gives a fast computer the high level and a limit it holds also behind the band', () => {
    const r = run((l, s) => (l === 'high' ? 3 : 2.4) * (s === 'back' ? 1.6 : 1)).result(240);
    expect(r.best).toBe('high');
    expect(Math.round(r.levels.high.low)).toBe(208);
    expect(r.limit).toBe(120);
  });

  it('falls to medium and low on slower ones', () => {
    expect(run((l) => (l === 'high' ? 24 : 14)).result(60)).toMatchObject({ best: 'medium', limit: 60 });
    expect(run(() => 45).result(60).best).toBe('low');
    // Two seconds for a frame: every shot still gets a number.
    const slow = run(() => 2000);
    expect(slow.result(60)).toMatchObject({ best: 'low', limit: 60 });
    expect(slow.result(60).levels.high.avg).toBeCloseTo(0.5);
  });

  it('runs every shot for its time', () => {
    const b = new Benchmark();
    for (let t = 0; t < STEP_MS * 1.5; t += 10) b.frame(10);
    expect(b.step).toEqual(TEST_STEPS[1]);
    expect(b.progress).toBeCloseTo(0.375, 1);
    expect(b.fps).toBeCloseTo(100);
    // The window was covered: this shot starts again, the one before stays.
    b.again();
    expect(b.fps).toBeNull();
    expect(b.step).toEqual(TEST_STEPS[1]);
  });
});

describe('average and lowest', () => {
  it('counts one song and starts again with the next', () => {
    const t = new Tally();
    t.frame(400, 1);
    for (let i = 0; i < 240; i++) t.frame(1000 / 120, 1);
    for (let i = 0; i < 30; i++) t.frame(1000 / 60, 1);
    for (let i = 0; i < 120; i++) t.frame(1000 / 120, 1);
    expect(Math.round(t.lowest!)).toBeLessThan(70);
    expect(Math.round(t.average!)).toBe(111);
    t.frame(8, 2);
    expect(t.average).toBeNull();
  });
});
