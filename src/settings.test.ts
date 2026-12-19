import { afterEach, expect, it, vi } from 'vitest';
import { defaultSettings, loadSettings } from './settings';

afterEach(() => vi.unstubAllGlobals());

it('uses The Underground for new and missing background settings', () => {
  expect(defaultSettings().background).toBe('underground');
  vi.stubGlobal('localStorage', { getItem: () => '{}' });
  expect(loadSettings().background).toBe('underground');
});

it('preserves a player’s saved choice of stage', () => {
  for (const background of ['house', 'black', 'clubLive']) {
    vi.stubGlobal('localStorage', { getItem: () => JSON.stringify({ background, defaultsV: 3 }) });
    expect(loadSettings().background).toBe(background);
  }
});
