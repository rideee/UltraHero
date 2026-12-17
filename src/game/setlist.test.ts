import { describe, expect, it } from 'vitest';
import { moveItem, pickRandom, setlistTotals } from './setlist';

describe('setlista', () => {
  it('liczy podsumowanie bez przegranych', () => {
    const r = (score: number, acc: number, failed = false) => ({ title: 't', artist: 'a', part: 'p', score, stars: 4, rank: 'A', accuracy: acc, maxCombo: 1, failed });
    expect(setlistTotals([r(1000.7, 0.9), r(2000, 0.8), r(0, 0, true)])).toEqual({ score: 3000, stars: 8, accuracy: 0.85000000000000009, done: 2, total: 3 });
    expect(setlistTotals([]).accuracy).toBe(0);
  });

  it('losuje bez powtórek i bez tych, które już są', () => {
    let s = 1;
    const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
    const out = pickRandom([1, 2, 3, 4, 5, 6], 4, (x) => x === 2, rnd);
    expect(out).toHaveLength(4);
    expect(new Set(out).size).toBe(4);
    expect(out).not.toContain(2);
    expect(pickRandom([1, 2], 5, () => false)).toHaveLength(2);
  });

  it('przesuwa pozycję', () => {
    const l = ['a', 'b', 'c'];
    expect(moveItem(l, 0, 1)).toBe(1);
    expect(l).toEqual(['b', 'a', 'c']);
    expect(moveItem(l, 0, -1)).toBe(0);
    expect(moveItem(l, 2, 1)).toBe(2);
  });
});

import { nextSetlistName, setlistKey } from './setlist';

describe('setlisty zapisane i tabele', () => {
  it('klucz zależy od utworów i kolejności, nie od nazwy', () => {
    const a = { id: 'x', instrument: 'guitar', difficulty: 'expert' };
    const b = { id: 'y', instrument: 'bass', difficulty: 'hard' };
    expect(setlistKey([a, b])).toMatch(/^sl-[0-9a-f]{16}$/);
    expect(setlistKey([a, b])).toBe(setlistKey([{ ...a }, { ...b }]));
    expect(setlistKey([a, b])).not.toBe(setlistKey([b, a]));
    expect(setlistKey([a])).not.toBe(setlistKey([{ ...a, difficulty: 'hard' }]));
  });

  it('nadaje wolną nazwę', () => {
    expect(nextSetlistName('Setlista', ['setlista 1', 'Setlista 3'])).toBe('Setlista 2');
  });
});
