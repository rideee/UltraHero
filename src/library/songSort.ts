import type { ScoreTable } from '../game/highScores';
import type { LibraryEntry } from './entry';

/**
 * Sortowanie i filtr listy utworów (autor 2026-12-11): wykonawca, tytuł, ostatnio grane, najczęściej grane,
 * ostatnio dodane, trudność, a na końcu cyklu „tylko ulubione”. Metronom zawsze na końcu listy.
 */
export const SONG_SORTS = ['artist', 'title', 'recent', 'most', 'added', 'difficulty', 'year', 'length', 'stars', 'favorites'] as const;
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

/** Rok z pliku („2004 (Live)” = 2004), 0 = nieznany. */
const yearOf = (e: LibraryEntry): number => Number(/(19|20)\d\d/.exec(e.year)?.[0] ?? 0);
const text = (s: string) => s.toLocaleLowerCase();
const byArtist = (a: LibraryEntry, b: LibraryEntry) => text(a.artist).localeCompare(text(b.artist)) || text(a.title).localeCompare(text(b.title));

export interface SortContext {
  favorites: ReadonlySet<string>;
  stats: Map<string, PlayStats>;
  /** Gwiazdki gracza w partii, którą by zagrał (0.6.16), -1 = bez wyniku. */
  stars?(e: LibraryEntry): number;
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
    year: (a, b) => yearOf(b) - yearOf(a) || byArtist(a, b),
    length: (a, b) => (a.lengthMs || 9e9) - (b.lengthMs || 9e9) || byArtist(a, b),
    stars: (a, b) => (ctx.stars?.(b) ?? -1) - (ctx.stars?.(a) ?? -1) || byArtist(a, b),
    difficulty: (a, b) => {
      // Od najłatwiejszych; utwory bez podanej trudności na końcu.
      const da = ctx.difficulty(a);
      const db = ctx.difficulty(b);
      return (da < 0 ? 99 : da) - (db < 0 ? 99 : db) || byArtist(a, b);
    },
  };
  return [...songs.sort(cmp[sort]), ...(sort === 'favorites' ? [] : metronome)];
}

/**
 * Grupa utworu na liście (autor 2026-12-16): litera alfabetu dla wykonawcy i tytułu, przedziały czasu
 * dla „ostatnio”, liczba gier, trudność. Zwraca klucz grupy (porównywany) i jej napis.
 */
export interface SongGroup {
  key: string;
  label: string;
  /** Napis do przetłumaczenia (`ss.grp.*`) albo null = `label` gotowy. */
  textKey: string | null;
}

/** Pierwsza litera bez znaków diakrytycznych (Ł → L), cyfry i reszta jako „#”. */
export function letterOf(s: string): string {
  const c = s.trim().charAt(0).toLocaleUpperCase();
  const base = c === 'Ł' ? 'L' : c.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  return /^[A-Z]$/.test(base) ? base : '#';
}

const DAY = 86_400_000;

function ageGroup(time: number, now: number): SongGroup {
  if (!time) return { key: '9', label: '', textKey: 'ss.grp.never' };
  const age = now - time;
  if (age < DAY) return { key: '0', label: '', textKey: 'ss.grp.today' };
  if (age < 7 * DAY) return { key: '1', label: '', textKey: 'ss.grp.week' };
  if (age < 31 * DAY) return { key: '2', label: '', textKey: 'ss.grp.month' };
  return { key: '3', label: '', textKey: 'ss.grp.older' };
}

export function groupOf(e: LibraryEntry, sort: SongSort, ctx: SortContext, now = Date.now()): SongGroup {
  if (e.origin === 'metronome') return { key: '~', label: '', textKey: 'ss.grp.other' };
  const stat = ctx.stats.get(e.id) ?? { count: 0, last: 0 };
  switch (sort) {
    case 'title': {
      const l = letterOf(e.title);
      return { key: l, label: l, textKey: null };
    }
    case 'recent':
      return ageGroup(stat.last, now);
    case 'added':
      return ageGroup(e.addedAt ?? 0, now);
    case 'most': {
      const c = stat.count;
      const k = c >= 10 ? 10 : c >= 5 ? 5 : c >= 2 ? 2 : c;
      return { key: String(10 - k).padStart(2, '0'), label: k >= 2 ? `${k}+` : String(k), textKey: 'ss.grp.plays' };
    }
    case 'difficulty': {
      const d = ctx.difficulty(e);
      return d < 0 ? { key: '9', label: '?', textKey: null } : { key: String(d), label: '★'.repeat(Math.max(1, d)), textKey: null };
    }
    case 'year': {
      const y = yearOf(e);
      return y ? { key: String(y), label: String(y), textKey: null } : { key: '0', label: '?', textKey: null };
    }
    case 'length': {
      const m = e.lengthMs ? Math.floor(e.lengthMs / 60000) : -1;
      return { key: String(m).padStart(3, '0'), label: m < 0 ? '?' : `${m}:00+`, textKey: null };
    }
    case 'stars': {
      const n = ctx.stars?.(e) ?? -1;
      return n < 0 ? { key: '9', label: '', textKey: 'ss.grp.never' } : { key: String(8 - n), label: n ? '★'.repeat(n) : '0 ★', textKey: null };
    }
    default: {
      const l = letterOf(e.artist);
      return { key: l, label: l, textKey: null };
    }
  }
}
