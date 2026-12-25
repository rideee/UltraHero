import { afterEach, describe, expect, it, vi } from 'vitest';
import { Rooms } from './rooms.mjs';

const A = { id: 'a', nick: 'Ala' }, B = { id: 'b', nick: 'Bob' };
const song = { id: 'x', title: 'X', artist: 'Y' };
const setup = () => {
  const sent = [], off = new Set();
  const rooms = new Rooms((client, e) => sent.push({ client, ...e }), (c) => !off.has(c));
  const code = rooms.act(A, 'ca', { action: 'create' }).room.code;
  return { rooms, sent, off, code };
};
afterEach(() => vi.useRealTimers());

describe('pokoje na żywo', () => {
  it('od dołączenia do wyniku', () => {
    const { rooms, sent, code } = setup();
    expect(rooms.act(B, 'cb', { action: 'join', code: code.toLowerCase() }).room.players.map((p) => p.nick)).toEqual(['Ala', 'Bob']);
    expect(rooms.act(B, 'cb', { action: 'song', song }).error).toBe('state');
    rooms.act(A, 'ca', { action: 'song', song });
    expect(rooms.act(A, 'ca', { action: 'start' }).error).toBe('state');
    rooms.act(B, 'cb', { action: 'set', difficulty: 'hard', ready: true });
    expect(rooms.act(A, 'ca', { action: 'start' }).room.phase).toBe('loading');
    expect(rooms.act(A, 'ca', { action: 'loaded' }).room.phase).toBe('loading');
    expect(rooms.act(B, 'cb', { action: 'loaded' }).room.phase).toBe('playing');
    sent.length = 0;
    rooms.act(A, 'ca', { action: 'score', score: 500.7, combo: 9, stars: 1 });
    expect(sent).toEqual([{ client: 'cb', type: 'roomScore', nick: 'Ala', score: 500, combo: 9, stars: 1 }]);
    expect(rooms.act(A, 'ca', { action: 'done', score: 900, stars: 3, accuracy: 0.9 }).room.phase).toBe('playing');
    const end = rooms.act(B, 'cb', { action: 'done', score: 1200, stars: 4, accuracy: 0.95 }).room;
    expect(end.phase).toBe('lobby');
    expect(end.last.players.map((p) => p.nick)).toEqual(['Bob', 'Ala']);
    // Id profilu i karty nie wychodzą na zewnątrz.
    expect(JSON.stringify([end, rooms.list()])).not.toMatch(/"pid"|"client"|"ca"/);
  });
  it('kto wyjdzie w trakcie, nie zatrzymuje reszty, a pokój przejmuje następny', () => {
    const { rooms, code } = setup();
    rooms.act(B, 'cb', { action: 'join', code });
    rooms.act(A, 'ca', { action: 'song', song });
    rooms.act(B, 'cb', { action: 'set', ready: true });
    rooms.act(A, 'ca', { action: 'start' });
    rooms.act(B, 'cb', { action: 'loaded' });
    rooms.act(A, 'ca', { action: 'leave' });
    expect(rooms.list()[0]).toMatchObject({ host: 'Bob', players: 1, playing: true });
    rooms.leave('b');
    expect(rooms.list()).toEqual([]);
  });
  it('zerwane połączenie i zbyt wolne wczytywanie', () => {
    vi.useFakeTimers();
    const { rooms, off, code } = setup();
    rooms.act(B, 'cb', { action: 'join', code });
    rooms.act(A, 'ca', { action: 'song', song });
    rooms.act(B, 'cb', { action: 'set', ready: true });
    rooms.act(A, 'ca', { action: 'start' });
    rooms.act(A, 'ca', { action: 'loaded' });
    vi.advanceTimersByTime(45e3);
    expect(rooms.roomOf('a').phase).toBe('playing');
    expect(rooms.roomOf('b').players[1].done.failed).toBe(true);
    off.add('cb');
    vi.advanceTimersByTime(20e3);
    expect(rooms.roomOf('b')).toBe(null);
  });
  it('pełny pokój', () => {
    const { rooms, code } = setup();
    for (const id of ['b', 'c', 'd']) rooms.act({ id, nick: id }, id, { action: 'join', code });
    expect(rooms.act({ id: 'e', nick: 'e' }, 'e', { action: 'join', code }).error).toBe('full');
  });
});
