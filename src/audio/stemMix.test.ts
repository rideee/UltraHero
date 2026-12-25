import { expect, it } from 'vitest';
import { cleanMix, FULL_MIX, stemVolume } from './stemMix';

it('głośność części zespołu', () => {
  const mix = { mine: 1, vocals: 0.2, drums: 0.5, band: 0 };
  expect(['guitar', 'vocals_1', 'drums_3', 'song', 'bass'].map((s) => stemVolume(s, 5, ['guitar'], mix))).toEqual([1, 0.2, 0.5, 0, 0]);
  expect(stemVolume('song', 1, ['guitar'], mix)).toBe(1);
  expect(cleanMix({ vocals: 0.44, drums: 7, band: 'x' })).toEqual({ ...FULL_MIX, vocals: 0.4 });
});
