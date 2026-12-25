import { describe, expect, it } from 'vitest';
import type { LibraryEntry } from './entry';
import { decadeOf, filterCount, genreOf, groupValues, lengthOf, matchesFilter, near, searchSongs, toggleValue, type FilterContext, type SongFilter } from './songFilter';

const song = (title: string, artist: string, more: Partial<LibraryEntry> = {}): LibraryEntry =>
  ({ id: title, title, artist, album: '', genre: 'Rock', year: '1984', charter: 'Neversoft', origin: 'linked', parts: [{ instrument: 'guitar', difficulty: 'expert', rating: 6 }], audioNames: [], previewMs: -1, intensity: {}, load: async () => null, ...more }) as LibraryEntry;
const list = [
  song('Back in Black', 'AC/DC', { genre: 'Hard Rock', year: '1980', lengthMs: 255000 }),
  song('Master of Puppets', 'Metallica', { genre: 'Thrash Metal', year: '1986', lengthMs: 515000 }),
  song('Dziwny jest ten świat', 'Niemen', { genre: 'Sung Poetry', year: '1967', lengthMs: 170000 }),
  song('Holiday', 'Green Day', { genre: 'Pop Punk', year: '2004', lengthMs: 232000, charter: 'Harmonix', lyrics: true }),
];
const titles = (l: LibraryEntry[]) => l.map((e) => e.title);
const ctx: FilterContext = { progress: (e) => (e.artist === 'Metallica' ? ['unplayed'] : ['under5', 'nofc']), favorites: new Set(['Holiday']) };

describe('Gatunki z plików', () => {
  it('zbiera różne zapisy w grupy', () => {
    const want: Record<string, string[]> = {
      rock: ['Rock', 'Modern Rock'], hard: ['hard rock', 'Glam Rock', 'AOR'], classic: ['Classic Rock', 'Rock and Roll'], metal: ['Heavy Metal', 'power metal', 'Shred'],
      extreme: ['Thrash Metal', 'Melodic Death Metal', 'power metal/speed metal'], modern: ['Nu-Metal', 'nu metal', 'Metalcore', 'Funk Metal', 'Alternative Metal'],
      punk: ['Pop-Punk', 'punk rock', 'Emo', 'ska punk'], alternative: ['Alternative Rock', 'alt rock', 'Post-Grunge', 'Indie Folk', 'New Wave'], prog: ['Prog Rock', 'Progressive Metal'],
      pop: ['Pop Rock', 'J-Pop'], blues: ['Blues Rock', 'southern rock', 'Jazz', 'country rock', 'Funk Rock'], electronic: ['Dubstep', 'synth-pop', 'Synthwave', 'Future Bass'], hiphop: ['Hip-Hop', 'Rap Rock'],
      score: ['Soundtrack', 'Video Game OST', 'Rock Opera'], other: ['', '1981', 'memes'],
    };
    for (const [g, names] of Object.entries(want)) for (const n of names) expect(`${n} = ${genreOf(n)}`).toBe(`${n} = ${g}`);
  });
  it('dekada i długość', () => {
    expect([decadeOf('1984'), decadeOf('2004 (Live)'), decadeOf('?')]).toEqual(['1980', '2000', '']);
    expect([lengthOf(170000), lengthOf(255000), lengthOf(400000), lengthOf(515000), lengthOf(undefined)]).toEqual(['short', 'medium', 'long', 'epic', '']);
  });
});

describe('Filtry', () => {
  it('w grupie wystarczy jedna wartość, między grupami wszystkie', () => {
    let f: SongFilter = toggleValue({}, 'decade', '1980');
    expect(titles(list.filter((e) => matchesFilter(e, f, ctx)))).toEqual(['Back in Black', 'Master of Puppets']);
    f = toggleValue(f, 'decade', '2000');
    f = toggleValue(f, 'progress', 'under5');
    expect(titles(list.filter((e) => matchesFilter(e, f, ctx)))).toEqual(['Back in Black', 'Holiday']);
    expect(filterCount(f)).toBe(3);
    expect(toggleValue(toggleValue({}, 'genre', 'rock'), 'genre', 'rock')).toEqual({});
  });
  it('liczy utwory przy reszcie filtrów, a zaznaczone zostawia na liście', () => {
    const f: SongFilter = { decade: ['1980'], genre: ['pop'] };
    expect(groupValues(list, 'genre', f, ctx)).toEqual([{ value: 'hard', count: 1 }, { value: 'punk', count: 0 }, { value: 'extreme', count: 1 }, { value: 'blues', count: 0 }, { value: 'pop', count: 0 }]);
    expect(groupValues(list, 'extra', {}, ctx)).toEqual([{ value: 'favorite', count: 1 }, { value: 'lyrics', count: 1 }]);
    expect(groupValues(list, 'charter', {}, ctx)[0]).toEqual({ value: 'Neversoft', count: 3 });
  });
});

describe('Szukanie', () => {
  it('bez znaków diakrytycznych, interpunkcji i kolejności słów', () => {
    expect(titles(searchSongs(list, 'swiat'))).toEqual(['Dziwny jest ten świat']);
    expect(titles(searchSongs(list, 'acdc'))).toEqual(['Back in Black']);
    expect(titles(searchSongs(list, 'day holi'))).toEqual(['Holiday']);
    expect(searchSongs(list, '  ')).toHaveLength(4);
  });
  it('literówki dopiero wtedy, gdy nie ma dokładnych', () => {
    expect(titles(searchSongs(list, 'metalica'))).toEqual(['Master of Puppets']);
    expect(titles(searchSongs(list, 'pupets'))).toEqual(['Master of Puppets']);
    expect(searchSongs(list, 'xyz')).toEqual([]);
    expect([near('abc', 'acb', 1), near('abc', 'abd', 0), near('kot', 'pies', 1)]).toEqual([true, false, false]);
  });
  it('pola po polsku i angielsku', () => {
    expect(titles(searchSongs(list, 'gatunek: metal'))).toEqual(['Master of Puppets']);
    expect(titles(searchSongs(list, 'year:198; charter:neversoft'))).toEqual(['Back in Black', 'Master of Puppets']);
    expect(titles(searchSongs(list, 'autor: harmonix'))).toEqual(['Holiday']);
  });
});
