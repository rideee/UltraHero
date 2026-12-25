import { afterEach, describe, expect, it, vi } from 'vitest';
import { defaultSettings, loadSettings, applyDisplay } from './settings';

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

describe('krzywizna monitora (0.6.14)', () => {
  it('nikomu nie zagina obrazu, dopóki sam nie wybierze krzywizny', () => {
    const s = defaultSettings();
    expect(s.curve).toBe(0);
    applyDisplay(s, { curve: 1000 });
    expect(s.curve).toBe(1000);
    // Zapis bez krzywizny albo w procentach z 0.6.12.
    const old = defaultSettings();
    applyDisplay(old, {});
    expect(old.curve).toBe(0);
    applyDisplay(old, { curve: 100 });
    expect(old.curve).toBe(0);
  });
});
