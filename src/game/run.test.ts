import { describe, expect, it } from 'vitest';
import type { ChartNote } from './chart';
import { InputLog, readLog } from './inputLog';
import { Judge, type JudgeOptions } from './judge';
import { RULES } from './ruleset';
import { Playback, replay, Run } from './run';

const rng = (seed: number) => () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 2 ** 32);
const beats = Array.from({ length: 200 }, (_, i) => ({ time: i * 0.5, downbeat: i % 4 === 0 }));
const notes: ChartNote[] = [];
{
  const r = rng(5);
  for (let i = 0, t = 1; i < 220; i++, t += 0.12 + r() * 0.3) {
    const kind = i % 5 === 3 ? 'hopo' : i % 11 === 7 ? 'tap' : 'strum';
    const lane = Math.floor(r() * 5), length = i % 6 ? 0 : 0.6;
    notes.push({ time: t, lane, length, kind } as ChartNote);
    if (i % 8 === 0) notes.push({ time: t, lane: (lane + 2) % 5, length: length / 2, kind } as ChartNote);
  }
}
const options = (rules: 'classic' | 'simple'): JudgeOptions => ({ beats, rules: RULES[rules], ultra: [{ time: 5, end: 9 }, { time: 14, end: 19 }, { time: 25, end: 28 }] });

/** Niedokładny gracz: klatki o losowej długości, spóźnione zdarzenia, whammy, Ultra i wspólny mnożnik. */
function play(rules: 'classic' | 'simple', seed: number, pad: boolean) {
  const r = rng(seed), run = new Run(new Judge(notes, options(rules)));
  const inputs: { t: number; seen: number; go: () => void }[] = [];
  let held = 0;
  for (const g of run.judge.groups) {
    if (r() < 0.08) continue;
    const t = g.time + (r() - 0.5) * 0.11, seen = t + r() * 0.02;
    if (pad) {
      for (const n of g.notes) inputs.push({ t, seen, go: () => run.tap(t, notes[n].lane, (held |= 1 << notes[n].lane)) });
      const up = t + (g.length ? g.length * r() * 1.3 : 0.06);
      inputs.push({ t: up, seen: up, go: () => (held &= ~g.mask) });
    } else {
      inputs.push({ t: t - 0.02, seen: t - 0.02 + r() * 0.01, go: () => run.fretChange(t - 0.02, (held = g.mask)) });
      if (g.kind === 'strum' || r() < 0.3) inputs.push({ t, seen, go: () => run.strum(t, held) });
    }
  }
  inputs.sort((a, b) => a.seen - b.seen);
  let k = 0;
  for (let t = -2; t < 80; t += 0.002 + r() * 0.03) {
    while (k < inputs.length && inputs[k].seen <= t) inputs[k++].go();
    run.setUltraFactor(t % 20 > 12 ? 3 : 2);
    run.frame(t, held, t % 3 > 1.5 ? 0.8 : 0);
    if (t % 7 < 0.05) run.activateUltra();
    if (t % 11 < 0.03) run.addUltra(0.25);
  }
  return run;
}

describe('Zapis i powtórka gry', () => {
  it('powtórka daje co do punktu ten sam wynik', () => {
    for (const rules of ['classic', 'simple'] as const) for (const pad of [false, true]) for (const seed of [1, 2, 3]) {
      const run = play(rules, seed, pad);
      const back = replay(notes, options(rules), run.log.toString());
      expect(run.judge.stats.score).toBeGreaterThan(2000);
      expect(run.judge.stats.miss).toBeGreaterThan(5);
      expect(back.stats).toEqual(run.judge.stats);
      expect([...back.noteState]).toEqual([...run.judge.noteState]);
      // Ultra może jeszcze trwać i się zużywać, więc wskaźnik porównujemy w tej samej chwili.
      const same = new Playback(new Judge(notes, options(rules)), readLog(run.log.toString()));
      same.advance((run.tick! * 4) / 1000);
      expect(same.judge.ultraMeter).toBe(run.judge.ultraMeter);
    }
  });
  it('klatki powtórki nie mają znaczenia, można też skoczyć w dowolne miejsce', () => {
    const run = play('classic', 9, false), log = readLog(run.log.toString());
    const a = new Playback(new Judge(notes, options('classic')), log), b = new Playback(new Judge(notes, options('classic')), log);
    for (let t = -2; t < 30; t += 0.0171) a.advance(t);
    a.advance(30);
    b.advance(30);
    expect(b.judge.stats).toEqual(a.judge.stats);
    expect([b.held, b.whammy]).toEqual([a.held, a.whammy]);
  });
  it('zapis trzyma czas, wartości i spóźnienie', () => {
    const l = new InputLog();
    expect(l.empty).toBe(true);
    l.add('frets', -1500, 5);
    l.add('late', 2001, 3);
    l.add('strum', 2001, 31);
    l.add('tap', 1990, (4 << 5) | 31);
    expect(readLog(l.toString())).toEqual([
      { ms: -1500, tick: -375, kind: 'frets', value: 5 },
      { ms: 2001, tick: 503, kind: 'strum', value: 31 },
      { ms: 1990, tick: 497, kind: 'tap', value: 159 },
    ]);
    expect(readLog('')).toEqual([]);
  });
});
