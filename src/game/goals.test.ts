import { expect, it } from 'vitest';
import type { Chart } from './chart';
import { goalDone, goalsFor, hashOf, type Goal, type GoalResult } from './goals';

const notes = Array.from({ length: 200 }, (_, i) => ({ time: i * 0.5, lane: i % 5 }));
const chart = { notes, beats: [], solos: [{ time: 20, end: 40 }] } as unknown as Chart;
const sections = [{ name: 'Zwrotka', time: 0, end: 40 }, { name: 'Refren', time: 40, end: 70 }, { name: '', time: 70, end: 100 }];
const all = (best?: { accuracy: number; stars: number; maxCombo: number }, last?: number[]) => {
  const seen = new Map<string, Goal>();
  for (let s = 0; s < 60; s++) {
    const g = goalsFor(chart, { groups: 200, phrases: 6, best, sections, last }, hashOf(`x${s}`));
    expect(g).toHaveLength(3);
    expect(new Set(g.map((x) => x.kind)).size).toBe(3);
    for (const x of g) seen.set(x.kind, x);
  }
  return seen;
};

it('trzy różne cele, stałe dla tego samego ziarna', () => {
  const ctx = { groups: 200, phrases: 6, sections };
  expect(goalsFor(chart, ctx, 5)).toEqual(goalsFor(chart, ctx, 5));
  const first = all();
  expect(first.has('stars') || first.has('solo')).toBe(false);
  expect(first.get('combo')).toEqual({ kind: 'combo', n: 30 });
  expect(goalsFor(chart, { groups: 8, phrases: 0, sections: [] }, 1)).toEqual([]);
});
it('cele wychodzą trochę ponad dotychczasowy wynik', () => {
  const g = all({ accuracy: 0.88, stars: 3, maxCombo: 100 }, [0.95, 0.7]);
  expect(g.get('combo')).toEqual({ kind: 'combo', n: 110 });
  expect(g.get('accuracy')).toEqual({ kind: 'accuracy', p: 91 });
  expect(g.get('stars')).toEqual({ kind: 'stars', n: 4 });
  expect(g.get('section')).toEqual({ kind: 'section', index: 1, name: 'Refren', p: 75 });
  // Bezbłędna gra nie dostaje celów, których nie da się już poprawić.
  const top = all({ accuracy: 1, stars: 5, maxCombo: 200 });
  expect(['combo', 'accuracy', 'stars'].some((k) => top.has(k))).toBe(false);
});
it('sprawdza wykonanie', () => {
  const r: GoalResult = { maxCombo: 50, accuracy: 0.9, stars: 4, phrases: 3, perfect: 0.5, soloClean: false, sections: [{ index: 1, hit: 9, total: 10 }] };
  expect([goalDone({ kind: 'combo', n: 50 }, r), goalDone({ kind: 'accuracy', p: 91 }, r), goalDone({ kind: 'perfect', p: 50 }, r), goalDone({ kind: 'solo' }, r), goalDone({ kind: 'section', index: 1, name: '', p: 90 }, r), goalDone({ kind: 'section', index: 0, name: '', p: 1 }, r)]).toEqual([true, false, true, false, true, false]);
});
