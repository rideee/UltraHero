import { describe, expect, it } from 'vitest';
import { finaleText, introText, nextText, sponsorOf, stageText, STORY_SCENE, venueTier } from './campaignStory';
import { VENUES } from './campaignContent';

describe('historyjki kampanii', () => {
  it('ma opis na każdy poziom miejsca i wypełnia wszystkie pola w obu językach', () => {
    expect(STORY_SCENE).toHaveLength(VENUES.length);
    for (let seed = 1; seed < 60; seed++)
      for (const lang of ['pl', 'en'] as const)
        for (const grade of ['great', 'good', 'barely'] as const) {
          const all = [introText(seed, lang, { name: 'N', venue: 'V' }), finaleText(seed, grade, lang, { name: 'N' }), nextText(seed, 3, lang)];
          for (let s = 0; s < 8; s++) all.push(...stageText(seed, s, 8, grade, lang, { venue: 'V', best: 'B' }));
          for (const x of all) {
            expect(x.length).toBeGreaterThan(20);
            expect(x).not.toMatch(/[{}]/);
          }
        }
  });

  it('dla tego samego ziarna jest zawsze ta sama, a sponsorzy się nie powtarzają', () => {
    const v = { venue: 'V', best: 'B' };
    expect(stageText(7, 2, 8, 'good', 'pl', v)).toEqual(stageText(7, 2, 8, 'good', 'pl', v));
    for (let seed = 0; seed < 50; seed++) expect(new Set(Array.from({ length: 7 }, (_, s) => sponsorOf(seed, s).name)).size).toBe(7);
  });

  it('krótka trasa sięga wyższych poziomów miejsc', () => {
    expect([0, 1, 2].map((s) => venueTier(s, 3))).toEqual([0, 2, 5]);
    expect(venueTier(7, 8)).toBe(7);
  });
});
