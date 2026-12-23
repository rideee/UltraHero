import { describe, expect, it } from 'vitest';
import { chooseLevel, LEVELS, lower, PRESETS, qualityOf, sceneFor, settled, SongFlow } from './quality';

describe('picture quality', () => {
  it('names a level again when all its options are back', () => {
    for (const l of LEVELS) expect(qualityOf({ ...PRESETS[l] }, sceneFor(l, 'profile'))).toBe(l);
    expect(qualityOf(PRESETS.high, '3d')).toBe('high');
    expect(qualityOf({ ...PRESETS.high, dancers: false }, 'profile')).toBe('own');
    expect(qualityOf(PRESETS.high, 'still')).toBe('own');
    expect(qualityOf(PRESETS.low, 'profile')).toBe('own');
    expect([sceneFor('low', '3d'), sceneFor('medium', 'still'), sceneFor('high', '3d')]).toEqual(['still', 'profile', '3d']);
  });
  it('gives a saved level its options of today and leaves own choices alone', () => {
    const old = { ...PRESETS.low, models3D: false };
    for (const [quality, tested] of [['low', ''], ['auto', 'low']] as const) expect(settled({ ...old, quality, tested }, 'still')).toEqual({ ...PRESETS.low, quality, tested });
    expect(settled({ ...old, quality: 'own', tested: '' }, 'still')).toEqual({ ...old, quality: 'own', tested: '' });
    expect(settled({ ...PRESETS.low, quality: 'own', tested: '' }, 'still').quality).toBe('low');
    expect(settled({ ...PRESETS.high, dancers: false, quality: 'auto', tested: '' }, 'profile').dancers).toBe(false);
  });
  it('picks a level by the time of a frame and tries the middle one only when it may help', () => {
    const tried: string[] = [];
    const pick = (high: number, medium: number) => chooseLevel((l) => (tried.push(l), l === 'high' ? high : medium));
    expect(pick(4, 0)).toBe('high');
    expect(pick(200, 0)).toBe('low');
    expect(tried).toEqual(['high', 'high']);
    expect(pick(25, 16)).toBe('medium');
    expect(pick(40, 27)).toBe('low');
  });
  it('steps down only after a song that was slow for long', () => {
    const f = new SongFlow(), play = (seconds: number, gap: number, limit = 0) => { for (let t = 0; t < seconds * 1000; t += gap) f.frame(gap, limit); };
    play(60, 16.7); play(10, 40);
    expect(f.tooHeavy()).toBe(false);
    play(40, 16.7); play(30, 40);
    expect(f.tooHeavy()).toBe(true);
    expect(f.tooHeavy()).toBe(false);
    play(20, 50);
    expect(f.tooHeavy()).toBe(false);
    play(100, 33.3, 30);
    expect(f.tooHeavy()).toBe(false);
    expect([lower('high'), lower('medium'), lower('low')]).toEqual(['medium', 'low', 'low']);
  });
});
