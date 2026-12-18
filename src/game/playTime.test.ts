import { describe, expect, it } from 'vitest';
import { PlayTimer, type PlayReport, type PlayStart } from './playTime';

const start = (ids: string[]): PlayStart => ({ kind: 'solo', title: 'A', artist: 'B', players: ids.map((profileId) => ({ profileId, token: profileId, instrument: 'guitar', difficulty: 'hard' })) });

describe('czas gry', () => {
  it('wysyła po 5 s, potem co 30 s i na końcu, zawsze z tym samym id', async () => {
    const sent: PlayReport[] = [];
    const timer = new PlayTimer(async (_w, r) => void sent.push(r));
    for (let i = 0; i < 400; i++) timer.tick(0.1, () => start(['a']));
    const id = timer.idOf('a');
    await timer.end('failed');
    expect(sent.map((r) => [r.sec, r.outcome])).toEqual([[5, 'playing'], [35, 'playing'], [40, 'failed']]);
    expect(new Set(sent.map((r) => r.id))).toEqual(new Set([id]));
    expect(id).toMatch(/^[0-9a-f]{32}$/);
    await timer.end('quit');
    expect(sent).toHaveLength(3);
  });

  it('nie liczy uśpionej karty, gracza, który odpadł, i podejścia poniżej sekundy', async () => {
    const sent: [string, number, string][] = [];
    const timer = new PlayTimer(async (w, r) => void sent.push([w.profileId, r.sec, r.outcome]));
    timer.tick(600, () => start(['a', 'b']));
    for (let i = 0; i < 2; i++) timer.tick(1, () => start([]), (id) => id === 'b');
    await timer.end((id) => (id === 'b' ? 'failed' : 'finished'));
    expect(sent).toEqual([['a', 3, 'finished'], ['b', 1, 'failed']]);
    timer.tick(0.5, () => start(['a']));
    await timer.end('quit');
    expect(sent).toHaveLength(2);
  });
});
