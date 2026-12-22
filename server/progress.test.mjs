import { describe, expect, it } from 'vitest';
import { levelOf, progressDiff, progressOf, xpForScore, xpToNext } from './progress.mjs';

const sc = (o) => ({ key: 's|guitar|expert', score: 1000, stars: 4, accuracy: 0.9, date: 1, ...o });

describe('postęp gracza', () => {
  it('liczy doświadczenie z gwiazdek, trudności i celności', () => {
    expect(xpForScore(sc({}))).toBe(Math.round(1200 * 1.25 * 0.95));
    expect(xpForScore(sc({ key: 's|guitar|easy' }))).toBeLessThan(xpForScore(sc({})));
    expect(xpForScore(sc({ score: 0 }))).toBe(0);
  });

  it('poziomy mają rosnące progi', () => {
    expect(levelOf(0)).toEqual({ level: 1, into: 0, need: xpToNext(1) });
    expect(levelOf(xpToNext(1)).level).toBe(2);
    expect(xpToNext(10)).toBeGreaterThan(xpToNext(2));
    // Szczytowe osiągnięcie (poziom 50) po ok. 30 godzinach: 12 tys. doświadczenia na godzinę.
    expect(levelOf(29 * 12000).level).toBeLessThan(50);
    expect(levelOf(31 * 12000).level).toBeGreaterThanOrEqual(50);
  });

  it('osiągnięcia z datą pierwszego wyniku, wstecz także bez wyczynów', () => {
    const p = progressOf(
      [sc({ date: 5, accuracy: 1 }), sc({ date: 2 }), sc({ date: 9, mods: 'precision+sudden', feats: { solo: true, ghost: true, ultra: true } }), sc({ date: 12, mods: 't150' })],
      [{ done: 3, total: 3, date: 20 }, { done: 1, total: 3, date: 15 }],
    );
    expect(p.plays).toBe(4);
    expect(p.achievements).toMatchObject({ plays1: 2, acc100: 5, fc: 5, sudden: 9, soloClean: 9, ghost: 9, ultraAll: 9, tempo125: 12, setlist: 20 });
    expect(p.achievements).not.toHaveProperty('plays10');
    expect(p.seconds).toBe(4 * 210);
  });

  it('godziny gry z zapisanej długości albo przebiegu', () => {
    const many = Array.from({ length: 20 }, (_, i) => sc({ date: i, feats: { sec: 200 } }));
    expect(progressOf(many).achievements).toHaveProperty('hours1', 17);
    expect(progressOf([sc({ timeline: { length: 3700 } })]).achievements).toHaveProperty('hours1');
  });

  it('różnica: nowe osiągnięcia i awans', () => {
    const a = progressOf([sc({})]);
    const b = progressOf([sc({}), sc({ date: 3, accuracy: 1 })]);
    expect(progressDiff(a, b).achievements).toEqual(['acc100', 'fc']);
    expect(progressDiff(a, b).level).toBe(b.level > a.level ? b.level : null);
  });
});

describe('czas gry z podejść (0.4.55)', () => {
  it('dodaje przegrane, przerwane i ćwiczenia, a zmierzonego wyniku nie liczy drugi raz', () => {
    const p = progressOf(
      [sc({ date: 1 }), sc({ date: 2, tracked: true, feats: { sec: 200 } })],
      [],
      [
        { sec: 205, date: 2, kind: 'solo', outcome: 'finished' },
        { sec: 60, date: 3, kind: 'solo', outcome: 'failed' },
        { sec: 30, date: 4, kind: 'campaign', outcome: 'playing' },
        { sec: 3200, date: 5, kind: 'practice', outcome: 'quit' },
      ],
    );
    expect(p.time).toEqual({ finished: 205, failed: 60, quit: 30, practice: 3200, older: 210 });
    expect(p.seconds).toBe(3705);
    expect(p.achievements.hours1).toBe(5);
    expect(p.plays).toBe(2);
  });
});
