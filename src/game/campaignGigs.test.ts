import { describe, expect, it } from 'vitest';
import { betStake, EVENT_KINDS, eventKind, gigPay, harderLevel, rng, songPay, stageSlice, type TourCandidate } from './campaign';
import { GIG_TEXT, gigText, pickEventSong, pickFinaleSong } from './campaignGigs';

const pool: TourCandidate[] = Array.from({ length: 80 }, (_, i) => ({ id: `s${i}`, title: `T${i}`, artist: 'A', rating: i }));

describe('występy między etapami', () => {
  it('w kampanii jest każdy rodzaj zdarzenia, a przed ostatnim etapem nie ma charytatywnego', () => {
    const last = new Set<string>();
    for (let seed = 0; seed < 300; seed++) {
      const kinds = Array.from({ length: 7 }, (_, i) => eventKind(seed, i + 1, 8));
      expect(new Set(kinds.slice(0, 6)).size).toBe(EVENT_KINDS.length);
      expect(kinds[6]).not.toBe('charity');
      last.add(kinds[6]!);
    }
    // Kolejność naprawdę zależy od ziarna.
    expect(last.size).toBe(5);
  });

  it('gra znająca nowe rodzaje dostaje je bez powtórek na trasie', () => {
    const seen = new Set<string>();
    for (let seed = 0; seed < 200; seed++) {
      const used: string[] = [];
      for (let i = 1; i <= 7; i++) used.push(eventKind(seed, i, 8, used));
      expect(new Set(used).size).toBe(7);
      expect(used[6]).not.toBe('charity');
      used.forEach((k) => seen.add(k));
    }
    expect(seen.size).toBe(9);
    const g = { difficulty: 'expert' as const };
    const base = songPay(4, 'expert', 2);
    expect(gigPay({ ...g, kind: 'tv' }, { stars: 4 }, 2)).toBe(base / 2);
    expect(gigPay({ ...g, kind: 'tv' }, { stars: 5 }, 2)).toBeGreaterThan(songPay(5, 'expert', 2) * 2.4);
    expect(gigPay({ ...g, kind: 'critic' }, { stars: 4, accuracy: 0.97 }, 2)).toBe(base * 2);
    expect(gigPay({ ...g, kind: 'critic' }, { stars: 4, accuracy: 0.9 }, 2)).toBe(705);
    expect(gigPay({ ...g, kind: 'street' }, { stars: 4, crowd: 1 }, 2)).toBe(base * 2);
  });

  it('wypłaty', () => {
    const g = { difficulty: 'expert' as const };
    const r = { stars: 4, accuracy: 0.9, crowd: 0.5 };
    const base = songPay(4, 'expert', 2);
    expect(base).toBe(940);
    expect(gigPay({ ...g, kind: 'crowd' }, r, 2)).toBe(1175);
    expect(gigPay({ ...g, kind: 'sponsor', mult: 2 }, r, 2)).toBe(1880);
    expect(gigPay({ ...g, kind: 'radio' }, r, 2)).toBe(1785);
    expect(gigPay({ ...g, kind: 'sound' }, r, 2)).toBe(940 + songPay(3, 'expert', 2));
    expect(gigPay({ ...g, kind: 'charity' }, r, 2)).toBe(0);
    expect(gigPay({ ...g, kind: 'finale' }, r, 8)).toBe(songPay(4, 'expert', 8) * 3);
    const stake = betStake('expert', 2);
    expect(gigPay({ ...g, kind: 'bet', stake }, { ...r, won: true }, 2)).toBe(940 + 3 * stake);
    expect(gigPay({ ...g, kind: 'bet', stake }, { ...r, won: false }, 2)).toBeLessThan(stake);
    expect([harderLevel('easy'), harderLevel('hard'), harderLevel('expert')]).toEqual(['medium', 'expert', 'expert']);
  });

  it('utwór spoza trasy z poziomu ±1, przy zakładzie z rywalem, na koniec z trudnej części', () => {
    const rand = rng(5);
    const used = new Set(['s20', 's21', 's79']);
    const near = new Set([2, 3, 4].flatMap((s) => stageSlice(pool, 8, s).map((c) => c.id)));
    for (let i = 0; i < 200; i++) {
      const p = pickEventSong(pool, 8, 3, used, null, rand)!;
      expect(near.has(p.id) && !used.has(p.id)).toBe(true);
      const f = pickFinaleSong(pool, true, used, rand)!;
      expect(f.rating).toBeGreaterThanOrEqual(70);
      expect(used.has(f.id)).toBe(false);
      const mid = pickFinaleSong(pool, false, used, rand)!.rating;
      expect(mid).toBeLessThan(30);
    }
    expect(pickEventSong(pool, 8, 3, used, new Set(['s33', 's70']), rand)!.id).toBe('s33');
    // Rywal tylko na za trudnym utworze: zwykły wybór.
    expect(near.has(pickEventSong(pool, 8, 3, used, new Set(['s70']), rand)!.id)).toBe(true);
    expect(pickEventSong([], 8, 3, used, null)).toBeNull();
  });

  it('teksty bez dziur w obu językach', () => {
    for (const kind of Object.keys(GIG_TEXT) as (keyof typeof GIG_TEXT)[])
      for (const lang of ['pl', 'en'] as const) for (let seed = 0; seed < 20; seed++) expect(gigText(seed, 3, kind, lang, { song: 'S', nick: 'N' })).not.toMatch(/[{}]/);
  });
});
