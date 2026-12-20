import { expect, it, vi } from 'vitest';
import { claimMissHint } from './firstMiss';
import type { ScoreTable } from './highScores';

it('skips players with a recorded score, regardless of song or instrument', () => {
  const scores = { song: { scores: [{ score: 200 }] } } as unknown as ScoreTable;
  expect(claimMissHint('experienced', scores)).toBe(false);
});

it('remembers the hint per player across reloads, independent of guest play', async () => {
  const data = new Map<string,string>();
  vi.stubGlobal('localStorage', { getItem: data.get.bind(data), setItem: data.set.bind(data) });
  try {
    expect(claimMissHint(null, {})).toBe(true);
    expect(claimMissHint('a', {})).toBe(true);
    expect(claimMissHint('a', {})).toBe(false);
    vi.resetModules();
    const fresh = await import('./firstMiss');
    expect(fresh.claimMissHint('a', {})).toBe(false);
    expect(fresh.claimMissHint('b', {})).toBe(true);
  } finally { vi.unstubAllGlobals(); }
});
