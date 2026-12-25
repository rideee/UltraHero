// Koncert na życzenie (autor 2026-12-25, 0.6.19): przed każdym utworem pięć propozycji z różnych powodów, gracze głosują.
// SPDX-License-Identifier: GPL-3.0-or-later
import { letterOf } from '../library/songSort';

export interface ShowSong {
  id: string;
  title: string;
  artist: string;
  genre: string;
  decade: string;
  lengthMs?: number;
  favorite?: boolean;
  unplayed?: boolean;
}

export const SHOW_COUNTS = [3, 5, 8, 10] as const;
export const PROPOSALS = 5;
/** Na głosowanie po pierwszym głosie (s). */
export const VOTE_SECONDS = 10;
export type ShowKind = 'favorite' | 'unplayed' | 'artist' | 'genre' | 'decade' | 'short' | 'long' | 'letter' | 'random';

export interface Proposal {
  kind: ShowKind;
  /** Wykonawca, gatunek, dekada albo litera. */
  value: string;
  song: ShowSong;
}

const pickOne = <T>(list: readonly T[], rnd: () => number): T | undefined => list[Math.floor(rnd() * list.length)];

/** Pięć propozycji: każda z innego powodu i innego utworu; brakujące uzupełnia zwykłe losowanie. */
export function propose(songs: readonly ShowSong[], used: ReadonlySet<string>, rnd: () => number = Math.random): Proposal[] {
  const out: Proposal[] = [];
  const free = songs.filter((s) => !used.has(s.id));
  const left = () => free.filter((s) => !out.some((p) => p.song.id === s.id));
  const group = (kind: ShowKind, of: (s: ShowSong) => string, min: number) => (): Proposal | null => {
    const groups = new Map<string, ShowSong[]>();
    for (const s of left()) if (of(s)) groups.set(of(s), [...(groups.get(of(s)) ?? []), s]);
    const g = pickOne([...groups].filter(([, l]) => l.length >= min), rnd);
    return g ? { kind, value: g[0], song: pickOne(g[1], rnd)! } : null;
  };
  const some = (kind: ShowKind, ok: (s: ShowSong) => boolean) => (): Proposal | null => {
    const song = pickOne(left().filter(ok), rnd);
    return song ? { kind, value: '', song } : null;
  };
  const makers = [
    some('favorite', (s) => !!s.favorite),
    some('unplayed', (s) => !!s.unplayed),
    group('artist', (s) => s.artist, 2),
    group('genre', (s) => s.genre, 2),
    group('decade', (s) => s.decade, 2),
    some('short', (s) => !!s.lengthMs && s.lengthMs < 200_000),
    some('long', (s) => !!s.lengthMs && s.lengthMs > 330_000),
    group('letter', (s) => letterOf(s.title), 2),
  ];
  for (let i = makers.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [makers[i], makers[j]] = [makers[j], makers[i]];
  }
  for (const make of [...makers, ...Array.from({ length: PROPOSALS }, () => some('random', () => true))]) {
    if (out.length >= PROPOSALS) break;
    const p = make();
    if (p) out.push(p);
  }
  return out;
}

/** Wynik głosowania: najwięcej głosów, przy remisie los wśród najlepszych; bez głosów los ze wszystkich. */
export function winner(votes: readonly number[], count: number, rnd: () => number = Math.random): number {
  const sums = Array.from({ length: count }, (_, i) => votes.filter((v) => v === i).length);
  const top = Math.max(...sums);
  return pickOne(sums.flatMap((n, i) => (n === top ? [i] : [])), rnd) ?? 0;
}
