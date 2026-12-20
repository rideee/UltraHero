import { expect, it } from 'vitest';
import { PerformerClock } from './performerClock';

it.each([24, 60, 120])('keeps 120 and 240 BPM motion aligned at %i fps', fps => {
  for (const bpm of [120, 240, 480]) {
    const clock = new PerformerClock();
    for (let i=0; i<=fps*5; i++) {
      expect(clock.advance(i/fps, i/fps*bpm/60)).toBeCloseTo(i/fps*2);
    }
  }
});

it('limits speed across tempo changes, and resets on rewind', () => {
  const clock = new PerformerClock();
  let last = clock.advance(0,0);
  for (let i=1; i<=120; i++) {
    const next = clock.advance(i/60, i<=60 ? i/30 : 2+(i-60)/10);
    expect(next-last).toBeLessThanOrEqual(2.5/60+1e-8);
    expect(next).toBeGreaterThan(last);
    last = next;
  }
  expect(clock.advance(2.01,0)).toBe(0);
});
