import { describe, expect, it } from 'vitest';
import type { LibraryEntry } from './entry';
import type { ScoreTable } from '../game/highScores';
import { nextSort, playStats, sortSongs, SONG_SORTS } from './songSort';

const song = (id: string, title: string, artist: string, extra: Partial<LibraryEntry> = {}) =>
  ({ id, title, artist, origin: 'linked', intensity: {}, ...extra }) as LibraryEntry;

const list = [
  song('metronome', 'Metronom', '', { origin: 'metronome' }),
  song('a', 'Zombie', 'Cranberries', { addedAt: 30, intensity: { guitar: 2 } }),
  song('b', 'Africa', 'Toto', { addedAt: 10, intensity: { guitar: 4 } }),
  song('c', 'Paranoid', 'black sabbath', { addedAt: 20 }),
];
const rec = (date: number) => ({ score: 1, stars: 1, rank: 'C', accuracy: 0.5, maxCombo: 1, date });
const scores = {
  'a|guitar|expert': { title: 'Zombie', artist: '', scores: [rec(5)] },
  'b|guitar|hard': { title: 'Africa', artist: '', scores: [rec(1), rec(2)] },
  'b|bass|expert': { title: 'Africa', artist: '', scores: [rec(3)] },
} as unknown as ScoreTable;
const ctx = (favorites: string[] = []) => ({
  favorites: new Set(favorites),
  stats: playStats(scores),
  difficulty: (e: LibraryEntry) => e.intensity.guitar ?? -1,
});
const ids = (l: LibraryEntry[]) => l.map((e) => e.id).join(',');

describe('sortowanie listy utworów', () => {
  it('liczy gry i ostatnią grę po wszystkich partiach', () => {
    const st = playStats(scores);
    expect(st.get('b')).toEqual({ count: 3, last: 3 });
    expect(st.get('a')).toEqual({ count: 1, last: 5 });
  });

  it('każde sortowanie trzyma metronom na końcu', () => {
    expect(ids(sortSongs(list, 'artist', ctx()))).toBe('c,a,b,metronome');
    expect(ids(sortSongs(list, 'title', ctx()))).toBe('b,c,a,metronome');
    expect(ids(sortSongs(list, 'recent', ctx()))).toBe('a,b,c,metronome');
    expect(ids(sortSongs(list, 'most', ctx()))).toBe('b,a,c,metronome');
    expect(ids(sortSongs(list, 'added', ctx()))).toBe('a,c,b,metronome');
    expect(ids(sortSongs(list, 'difficulty', ctx()))).toBe('a,b,c,metronome');
  });

  it('„tylko ulubione” pokazuje same ulubione, bez metronomu', () => {
    expect(ids(sortSongs(list, 'favorites', ctx(['b', 'a'])))).toBe('a,b');
    expect(sortSongs(list, 'favorites', ctx())).toEqual([]);
  });

  it('cykl sortowań się zawija', () => {
    expect(nextSort('artist')).toBe('title');
    expect(nextSort(SONG_SORTS[SONG_SORTS.length - 1])).toBe('artist');
    expect(nextSort('artist', -1)).toBe('favorites');
  });
});
