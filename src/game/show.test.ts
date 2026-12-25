import { describe, expect, it } from 'vitest';
import { propose, winner, type ShowSong } from './show';

const rng = (seed: number) => () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 2 ** 32);
const songs: ShowSong[] = Array.from({ length: 40 }, (_, i) => ({ id: `s${i}`, title: `${'ABCDE'[i % 5]} ${i}`, artist: `A${i % 9}`, genre: ['rock', 'metal', 'punk'][i % 3], decade: `${1970 + (i % 5) * 10}`, lengthMs: 150000 + i * 6000, favorite: i % 10 === 0, unplayed: i % 4 === 0 }));

describe('Koncert na życzenie', () => {
  it('daje pięć różnych utworów z różnych powodów i nie powtarza zagranych', () => {
    const used = new Set(['s0', 's4', 's8']);
    for (let seed = 1; seed < 40; seed++) {
      const p = propose(songs, used, rng(seed));
      expect(new Set(p.map((x) => x.song.id)).size).toBe(5);
      expect(new Set(p.map((x) => x.kind)).size).toBe(5);
      expect(p.some((x) => used.has(x.song.id))).toBe(false);
      for (const x of p) {
        if (x.kind === 'artist') expect(x.song.artist).toBe(x.value);
        if (x.kind === 'long') expect(x.song.lengthMs).toBeGreaterThan(330000);
      }
    }
  });
  it('mała biblioteka: tyle, ile jest', () => {
    expect(propose(songs.slice(0, 3), new Set(), rng(2))).toHaveLength(3);
    expect(propose([], new Set())).toEqual([]);
  });
  it('liczy głosy, a remis rozstrzyga los wśród najlepszych', () => {
    expect(winner([2, 2, 4], 5)).toBe(2);
    const seen = new Set(Array.from({ length: 50 }, (_, i) => winner([1, 3], 5, rng(i * 99991 + 7))));
    expect([...seen].sort()).toEqual([1, 3]);
  });
});
