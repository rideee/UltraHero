// Filtry i szukanie w bibliotece (autor 2026-12-25, plan z porównania z YARG, 0.6.16).
// SPDX-License-Identifier: GPL-3.0-or-later

import { ratingLevel } from '../game/difficulty';
import type { LibraryEntry } from './entry';

export const FILTER_GROUPS = ['progress', 'genre', 'decade', 'level', 'length', 'instrument', 'extra', 'list', 'charter'] as const;
export type FilterGroup = (typeof FILTER_GROUPS)[number];
/** Zaznaczone wartości: w grupie wystarczy jedna (lub), między grupami muszą pasować wszystkie (i). */
export type SongFilter = Partial<Record<FilterGroup, string[]>>;

export const PROGRESS = ['unplayed', 'under5', 'noblue', 'nofc'] as const;
export type Progress = (typeof PROGRESS)[number];

export interface FilterContext {
  /** Postępy gracza w partii, którą by zagrał; bez tej funkcji grupy nie ma. */
  progress?(e: LibraryEntry): readonly Progress[];
  favorites?: ReadonlySet<string>;
  /** Zapisane setlisty gracza jako playlisty (0.6.20): nazwa i utwory. */
  lists?: ReadonlyMap<string, ReadonlySet<string>>;
  /** Instrument, którego dotyczy trudność. */
  instrument?(e: LibraryEntry): string;
}

/** Tekst do porównań: małe litery, bez znaków diakrytycznych i interpunkcji. */
export function plain(s: string): string {
  return s.toLowerCase().replace(/ł/g, 'l').replace(/ø/g, 'o').replace(/ß/g, 'ss').normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .replace(/['’`]/g, '').replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
}

/** Grupy gatunków w kolejności na liście. Pliki mają ponad sto zapisów, więc decyduje pierwszy pasujący wzór. */
export const GENRES = ['rock', 'classic', 'hard', 'alternative', 'punk', 'prog', 'metal', 'extreme', 'modern', 'blues', 'pop', 'electronic', 'hiphop', 'score', 'other'] as const;
export type Genre = (typeof GENRES)[number];
const GENRE_RULES: [RegExp, Genre][] = [
  [/soundtrack|orchest|video game|\bost\b|\bbgm\b|chiptune|theme|opera|classical/, 'score'],
  [/metalcore|deathcore|electronicore|partycore|nu metal|numetal|djent|rap metal|funk metal|alternative metal|groove metal|industrial metal/, 'modern'],
  [/thrash|death|black metal|doom|speed metal|grindcore/, 'extreme'],
  [/prog|\bart rock|math rock|psychedelic/, 'prog'],
  [/metal|shred/, 'metal'],
  [/hip hop|hiphop|\brap\b/, 'hiphop'],
  [/punk|psychobilly|hardcore|\bska\b|\bemo\b/, 'punk'],
  [/grunge|altern|\balt\b|indie|garage|noise|industrial|new wave|shoegaze/, 'alternative'],
  [/electr|synth|dubstep|trance|house|techno|dance|disco|bass|\bedm\b/, 'electronic'],
  [/blues|jazz|country|folk|swing|boogie|charleston|southern|latin|funk|reggae|soul|acoustic|poetry|rockabilly/, 'blues'],
  [/hard rock|glam|\baor\b|arena/, 'hard'],
  [/classic|rock and roll|rock n roll|surf/, 'classic'],
  [/pop/, 'pop'],
  [/rock/, 'rock'],
];
export function genreOf(text: string): Genre {
  const g = plain(text);
  return GENRE_RULES.find(([re]) => re.test(g))?.[1] ?? 'other';
}

/** Dekada z roku w pliku („1984”, „1984 (Remastered)”), '' = nieznana. */
export function decadeOf(year: string): string {
  const y = /(19|20)\d\d/.exec(year);
  return y ? `${y[0].slice(0, 3)}0` : '';
}

export const LENGTHS = ['short', 'medium', 'long', 'epic'] as const;
export function lengthOf(ms: number | undefined): string {
  if (!ms) return '';
  return ms < 180_000 ? 'short' : ms < 300_000 ? 'medium' : ms < 420_000 ? 'long' : 'epic';
}

/** Trudność w skali 0–6 z oceny gry, a bez niej z pliku; '' = nieznana. */
export function levelOf(e: LibraryEntry, instrument: string): string {
  const ratings = e.parts.filter((p) => p.instrument === instrument && !p.generated && p.rating !== undefined).map((p) => p.rating!);
  const level = ratings.length ? ratingLevel(Math.max(...ratings)) : e.intensity[instrument];
  return level === undefined || level < 0 ? '' : String(Math.max(0, Math.min(6, Math.round(level))));
}

/** Wartości utworu w grupie. */
export function valuesOf(e: LibraryEntry, group: FilterGroup, ctx: FilterContext): readonly string[] {
  const one = (v: string) => (v ? [v] : []);
  switch (group) {
    case 'progress': return ctx.progress?.(e) ?? [];
    case 'genre': return [genreOf(e.genre)];
    case 'decade': return one(decadeOf(e.year));
    case 'level': return one(levelOf(e, ctx.instrument?.(e) ?? 'guitar'));
    case 'length': return one(lengthOf(e.lengthMs));
    case 'instrument': return [...new Set(e.parts.map((p) => p.instrument))];
    case 'extra': return [...(ctx.favorites?.has(e.id) ? ['favorite'] : []), ...(e.lyrics ? ['lyrics'] : [])];
    case 'list': return [...(ctx.lists ?? [])].filter(([, ids]) => ids.has(e.id)).map(([name]) => name);
    case 'charter': return one(e.charter.trim());
  }
}

export const filterCount = (f: SongFilter): number => FILTER_GROUPS.reduce((n, g) => n + (f[g]?.length ?? 0), 0);

export function matchesFilter(e: LibraryEntry, f: SongFilter, ctx: FilterContext, skip?: FilterGroup): boolean {
  return FILTER_GROUPS.every((g) => {
    const want = f[g];
    if (!want?.length || g === skip) return true;
    return valuesOf(e, g, ctx).some((v) => want.includes(v));
  });
}

export function toggleValue(f: SongFilter, group: FilterGroup, value: string): SongFilter {
  const now = f[group] ?? [];
  const next = now.includes(value) ? now.filter((v) => v !== value) : [...now, value];
  const out = { ...f, [group]: next };
  if (!next.length) delete out[group];
  return out;
}

export interface FilterValue {
  value: string;
  /** Ile utworów zostanie po wybraniu samej tej wartości w grupie, przy reszcie filtrów. */
  count: number;
}

const FIXED: Partial<Record<FilterGroup, readonly string[]>> = { progress: PROGRESS, genre: GENRES, length: LENGTHS, extra: ['favorite', 'lyrics'], instrument: ['guitar', 'bass', 'rhythm', 'coop', 'keys'] };

/** Wartości grupy z liczbą utworów; zaznaczone zostają na liście także przy zerze. */
export function groupValues(list: readonly LibraryEntry[], group: FilterGroup, f: SongFilter, ctx: FilterContext): FilterValue[] {
  const counts = new Map<string, number>();
  for (const e of list) {
    const fits = matchesFilter(e, f, ctx, group);
    for (const v of valuesOf(e, group, ctx)) counts.set(v, (counts.get(v) ?? 0) + (fits ? 1 : 0));
  }
  for (const v of f[group] ?? []) if (!counts.has(v)) counts.set(v, 0);
  const all = [...counts].map(([value, count]) => ({ value, count }));
  const order = FIXED[group];
  if (order) return all.sort((a, b) => (order.indexOf(a.value) + 99) % 99 - (order.indexOf(b.value) + 99) % 99);
  if (group === 'charter') return all.sort((a, b) => b.count - a.count || a.value.localeCompare(b.value));
  return all.sort((a, b) => a.value.localeCompare(b.value));
}

// --- Szukanie ---

type Field = 'artist' | 'title' | 'album' | 'genre' | 'year' | 'charter';
/** Skróty pól po polsku i angielsku: `gatunek: metal; rok: 198`. */
const FIELDS: Record<string, Field> = {
  wykonawca: 'artist', artist: 'artist', tytul: 'title', title: 'title', name: 'title', album: 'album', plyta: 'album',
  gatunek: 'genre', genre: 'genre', rok: 'year', year: 'year', autor: 'charter', charter: 'charter', nuty: 'charter',
};

/** Odległość edycyjna najwyżej `max` (z zamianą sąsiednich liter); szybkie odrzucenie po długości. */
export function near(a: string, b: string, max: number): boolean {
  if (Math.abs(a.length - b.length) > max) return false;
  let before: number[] = [];
  let prev = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const row = [i];
    for (let j = 1; j <= b.length; j++) {
      const same = a[i - 1] === b[j - 1] ? 0 : 1;
      row[j] = Math.min(prev[j] + 1, row[j - 1] + 1, prev[j - 1] + same);
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) row[j] = Math.min(row[j], before[j - 2] + 1);
    }
    if (Math.min(...row) > max) return false;
    before = prev;
    prev = row;
  }
  return prev[b.length] <= max;
}

/** Ile literówek wolno w słowie: krótkie muszą się zgadzać. */
const slack = (word: string): number => (word.length < 4 ? 0 : word.length < 8 ? 1 : 2);

function hasWords(hay: string, words: readonly string[], fuzzy: boolean): boolean {
  if (!fuzzy) {
    if (words.every((w) => hay.includes(w))) return true;
    // „acdc” znajduje „AC/DC”, „greenday” „Green Day”.
    return words.length === 1 && words[0].length > 2 && hay.replace(/ /g, '').includes(words[0]);
  }
  const have = hay.split(' ');
  return words.every((w) => hay.includes(w) || have.some((h) => near(w, h, slack(w)) || (h.length > w.length && near(w, h.slice(0, w.length), slack(w)))));
}

const texts = new WeakMap<LibraryEntry, Record<Field | 'all', string>>();
function textOf(e: LibraryEntry): Record<Field | 'all', string> {
  let t = texts.get(e);
  if (!t) {
    const f = { artist: plain(e.artist), title: plain(e.title), album: plain(e.album), genre: plain(e.genre), year: plain(e.year), charter: plain(e.charter) };
    t = { ...f, all: `${f.title} ${f.artist} ${f.album}` };
    texts.set(e, t);
  }
  return t;
}

export interface SearchPart {
  field: Field | 'all';
  words: string[];
}

export function parseSearch(query: string): SearchPart[] {
  return query.split(';').flatMap((piece) => {
    const m = /^\s*([^\s:]+)\s*:(.*)$/.exec(piece);
    const field = m ? FIELDS[plain(m[1])] : undefined;
    const words = plain(field ? m![2] : piece).split(' ').filter(Boolean);
    return words.length ? [{ field: field ?? ('all' as const), words }] : [];
  });
}

/** Szukanie: najpierw dokładne (bez wielkości liter i znaków diakrytycznych), a gdy nic nie ma, z literówkami. */
export function searchSongs(list: readonly LibraryEntry[], query: string): LibraryEntry[] {
  const parts = parseSearch(query);
  if (!parts.length) return [...list];
  const run = (fuzzy: boolean) => list.filter((e) => parts.every((p) => hasWords(textOf(e)[p.field], p.words, fuzzy)));
  const exact = run(false);
  return exact.length ? exact : run(true);
}
