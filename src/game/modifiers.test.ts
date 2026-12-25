import { describe, expect, it } from 'vitest';
import { Judge } from './judge';
import { activeMods, cleanMods, modsKey, PRECISION_SCALE } from './modifiers';

describe('modyfikatory', () => {
  it('klucz zestawu i czyszczenie', () => {
    expect(modsKey({})).toBe('');
    expect(modsKey({ tempo: 1 })).toBe('');
    expect(modsKey({ sudden: true, precision: true, tempo: 1.25 })).toBe('precision+sudden+t125');
    expect(cleanMods({ tempo: 1.3, precision: 'tak', allStrum: true })).toEqual({ allStrum: true });
    expect(activeMods({ allStrum: true, tempo: 1.1 }, false)).toEqual({ tempo: 1.1 });
  });

  it('Precyzja zwęża okna trafień', () => {
    const notes = [{ time: 1, lane: 0 }];
    expect(new Judge(notes).strum(1.07, 1)).toMatchObject([{ kind: 'hit', grade: 'good' }]);
    const j = new Judge(notes, { windowScale: PRECISION_SCALE });
    expect(j.strum(1.07, 1)).toMatchObject([{ kind: 'hit', grade: 'ok' }]);
    const k = new Judge(notes, { windowScale: PRECISION_SCALE });
    k.strum(1.1, 1);
    expect(k.stats.ok + k.stats.good + k.stats.perfect).toBe(0);
  });

  it('Wszystko strumem: tap nie gra się samym progiem, strumem tak', () => {
    const notes = [{ time: 1, lane: 0, kind: 'tap' as const }];
    expect(new Judge(notes).fretChange(1, 1)).toMatchObject([{ kind: 'hit' }]);
    const j = new Judge(notes, { allStrum: true });
    expect(j.fretChange(1, 1)).toEqual([]);
    expect(j.strum(1.01, 1)).toMatchObject([{ kind: 'hit' }]);
  });
});

import { tableOf } from './highScores';
import { modsTag, tableLabel } from './modifiers';

describe('tabele wyników', () => {
  const L = (k: string) => k.toUpperCase();
  it('klucz i nazwa tabeli', () => {
    expect(tableOf({})).toBe('pad');
    expect(tableOf({ strum: true, mods: 'precision+t125' })).toBe('strum|precision+t125');
    expect(tableLabel('strum|precision+t125', L)).toBe('TBL.STRUM · RULES.SIMPLE · MODS.PRECISION · 125%');
    expect(modsTag('classic+sudden+t150', L)).toBe('TBL.SHORT.SUDDEN · 150%');
    expect([modsTag('classic', L), modsTag(undefined, L)]).toEqual(['', 'RULES.SHORT.SIMPLE']);
  });
});
