import { describe, expect, it } from 'vitest';
import { Judge } from './judge';
import type { Chart } from './chart';
import { activeMods, cleanMods, modChart, modsKey, modsOfKey, PRECISION_SCALE, stepTempo, toggleMod } from './modifiers';

describe('modyfikatory', () => {
  it('klucz zestawu i czyszczenie', () => {
    expect(modsKey({})).toBe('');
    expect(modsKey({ tempo: 1 })).toBe('');
    expect(modsKey({ sudden: true, precision: true, tempo: 1.25 })).toBe('precision+sudden+t125');
    expect(cleanMods({ tempo: 1.33, precision: 'tak', allStrum: true })).toEqual({ allStrum: true });
    expect(cleanMods({ allHopo: true, allTap: true, tempo: 0.7 })).toEqual({ allHopo: true, tempo: 0.7 });
    expect(modsOfKey('classic+allTap+openGreen+t70')).toEqual({ allTap: true, openGreen: true, tempo: 0.7 });
    expect(toggleMod({ allStrum: true, precision: true }, 'allTap')).toEqual({ allTap: true, precision: true });
    expect(toggleMod({ allTap: true }, 'allTap')).toEqual({});
    expect([stepTempo(1, 1), stepTempo(1, -1), stepTempo(1.5, 1), stepTempo(0.5, -1)]).toEqual([1.05, 0.95, 1.5, 0.5]);
  });

  it('rodzaj nut i nuty open', () => {
    const c = { notes: [{ time: 1, lane: 5, kind: 'strum' }, { time: 2, lane: 2, kind: 'tap' }], beats: [] } as unknown as Chart;
    const h = modChart(c, { allHopo: true, openGreen: true });
    expect(h.notes.map((n) => [n.lane, n.kind])).toEqual([[0, 'hopo'], [2, 'hopo']]);
    expect(modChart(c, { allHopo: true, openGreen: true })).toBe(h);
    expect([modChart(h, {}), modChart(h, { precision: true })]).toEqual([c, c]);
    expect(modChart(h, { allTap: true }).notes[0]).toMatchObject({ lane: 5, kind: 'tap' });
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
