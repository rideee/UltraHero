import type { ScoreTable } from '../game/highScores';
import type { LibraryEntry } from './entry';

/**
 * Sortowanie i filtr listy utworów (autor 2026-12-11): wykonawca, tytuł, ostatnio grane, najczęściej grane,
 * ostatnio dodane, trudność, a na końcu cyklu „tylko ulubione”. Metronom zawsze na końcu listy.
 */
export const SONG_SORTS = ['artist', 'title', 'recent', 'most', 'added', 'difficulty', 'favorites'] as const;
export type SongSort = (typeof SONG_SORTS)[number];

export interface PlayStats {
  /** Ile wyników (ukończonych gier) ma utwór, na wszystkich partiach. */
  count: number;
  /** Data ostatniego wyniku (ms), 0 = nigdy. */
  last: number;
}

/** Liczba gier i ostatnia gra każdego utworu z tabeli wyników (klucz `id|instrument|poziom`). */
export function playStats(scores: ScoreTable): Map<string, PlayStats> {
  const out = new Map<string, PlayStats>();
  for (const [key, entry] of Object.entries(scores)) {
    const cut = key.lastIndexOf('|', key.lastIndexOf('|') - 1);
    if (cut <= 0) continue;
    const id = key.slice(0, cut);
    const s = out.get(id) ?? { count: 0, last: 0 };
    for (const r of entry.scores) {
      s.count++;
      s.last = Math.max(s.last, r.date ?? 0);
    }
    out.set(id, s);
  }
  return out;
}

const text = (s: string) => s.toLocaleLowerCase();
const byArtist = (a: LibraryEntry, b: LibraryEntry) => text(a.artist).localeCompare(text(b.artist)) || text(a.title).localeCompare(text(b.title));

export interface SortContext {
  favorites: ReadonlySet<string>;
  stats: Map<string, PlayStats>;
  /** Trudność utworu dla wybranego instrumentu (0–6), -1 = brak. */
  difficulty(e: LibraryEntry): number;
}

/** Lista po sortowaniu (i filtrze ulubionych); wejście nie jest zmieniane. */
export function sortSongs(list: readonly LibraryEntry[], sort: SongSort, ctx: SortContext): LibraryEntry[] {
  const metronome = list.filter((e) => e.origin === 'metronome');
  let songs = list.filter((e) => e.origin !== 'metronome');
  if (sort === 'favorites') songs = songs.filter((e) => ctx.favorites.has(e.id));
  const stat = (e: LibraryEntry) => ctx.stats.get(e.id) ?? { count: 0, last: 0 };
  const cmp: Record<SongSort, (a: LibraryEntry, b: LibraryEntry) => number> = {
    artist: byArtist,
    favorites: byArtist,
    title: (a, b) => text(a.title).localeCompare(text(b.title)) || byArtist(a, b),
    recent: (a, b) => stat(b).last - stat(a).last || byArtist(a, b),
    most: (a, b) => stat(b).count - stat(a).count || stat(b).last - stat(a).last || byArtist(a, b),
    added: (a, b) => (b.addedAt ?? 0) - (a.addedAt ?? 0) || byArtist(a, b),
    difficulty: (a, b) => {
      // Od najłatwiejszych; utwory bez podanej trudności na końcu.
      const da = ctx.difficulty(a);
      const db = ctx.difficulty(b);
      return (da < 0 ? 99 : da) - (db < 0 ? 99 : db) || byArtist(a, b);
    },
  };
  return [...songs.sort(cmp[sort]), ...(sort === 'favorites' ? [] : metronome)];
}

/** Następne sortowanie w cyklu. */
export function nextSort(sort: SongSort, step = 1): SongSort {
  const i = SONG_SORTS.indexOf(sort);
  return SONG_SORTS[(i + step + SONG_SORTS.length) % SONG_SORTS.length];
}
