import { describe, expect, it } from 'vitest';
import { t, type TKey } from '../i18n';
import { CULPRITS } from '../render/frameLog';
import { Judge } from './judge';
import { testChart, testScript, TEST_SECONDS } from './testSong';

describe('performance test song', () => {
  const chart = testChart();
  it('has every kind of note, long notes with notes inside, a solo, sections and words', () => {
    expect(new Set(chart.notes.map((n) => n.kind))).toEqual(new Set(['strum', 'hopo', 'tap']));
    expect(chart.notes.some((n) => n.lane === 5)).toBe(true);
    const groups = new Judge(chart.notes, { beats: chart.beats, ultra: chart.ultra }).groups;
    expect(groups.some((g) => g.extended)).toBe(true);
    expect(groups.some((g) => g.notes.length === 3)).toBe(true);
    expect(chart.solos!.length * chart.sections!.length * chart.lyrics!.length).toBeGreaterThan(0);
    expect(Math.max(...chart.notes.map((n) => n.time + (n.length ?? 0)))).toBeLessThan(TEST_SECONDS);
  });

  it('shows every shot, every singer, both kinds of full stars, Ultra twice and misses', () => {
    const times = Array.from({ length: TEST_SECONDS * 20 }, (_, i) => i / 20);
    const all = <T>(f: (s: number) => T) => new Set(times.map(f));
    expect(all((s) => testScript.shot(s))).toEqual(new Set(['wide', 'lead', 'rhythm', 'singer', 'singer2', 'drums', 'back', 'backSide']));
    expect([...all((s) => testScript.shot(s, false))].some((s) => s.startsWith('back'))).toBe(false);
    expect(all(testScript.vocal).size).toBe(4);
    expect(all((s) => JSON.stringify(testScript.stars(s)))).toContain('{"count":5,"top":true}');
    expect(all((s) => JSON.stringify(testScript.stars(s)))).toContain('{"count":5,"top":false}');
    expect(testScript.ultra(TEST_SECONDS)).toBe(2);
    expect(all(testScript.misses).size).toBe(2);
    expect(Math.max(...times.map(testScript.whammy))).toBeGreaterThan(0.9);
  });

  it('has a name for everything the log can report', () => {
    for (const k of CULPRITS) expect(t(`by.${k}`)).not.toBe(`by.${k}`);
    for (const k of ['shot', 'ultraOn', 'ultraOff', 'stars', 'mult', 'section', 'vocal', 'whammy', 'miss', 'phrase', 'solo', 'bubble']) expect(t(`near.${k}` as TKey)).toBeTruthy();
  });
});
