import { createMetronomeBuffer, metronomeChart } from '../audio/metronome';
import type { Stem } from '../audio/songPlayer';
import type { Chart } from '../game/chart';
import { buildPlayable } from '../formats/playable';
import type { SongPackage } from '../formats/songPackage';
import type { PartInfo } from './scan';

/** Utwór w bibliotece: dane do listy od razu, chart i audio wczytywane dopiero przy graniu. */

export type Origin = 'metronome' | 'builtin' | 'stored' | 'linked';
export type Part = PartInfo;

export interface LibraryEntry {
  id: string;
  title: string;
  artist: string;
  album: string;
  year: string;
  genre: string;
  charter: string;
  origin: Origin;
  parts: Part[];
  /** Nazwy plików audio (do sprawdzenia, czy przeglądarka je odtworzy). */
  audioNames: string[];
  /** Wczytuje paczkę (chart + audio); metronom zwraca null. */
  load(): Promise<SongPackage | null>;
  /** Okładka, jeśli jest. */
  art?(): Promise<Blob | null>;
  /** Wczytana paczka i zdekodowane ścieżki (zwalniane przy zmianie utworu, poza wbudowanymi). */
  pkg?: SongPackage;
  stems?: Stem[];
}

export function metronomeEntry(): LibraryEntry {
  return {
    id: 'metronome',
    title: 'Metronom 120 BPM',
    artist: 'test synchronizacji',
    album: '',
    year: '',
    genre: '',
    charter: '',
    origin: 'metronome',
    parts: [{ instrument: 'guitar', difficulty: 'expert' }],
    audioNames: [],
    load: async () => null,
  };
}

export function entryFromPackage(id: string, origin: Origin, pkg: SongPackage, parts: Part[]): LibraryEntry {
  const m = pkg.meta;
  return {
    id,
    title: m.name,
    artist: m.artist,
    album: m.album,
    year: m.year,
    genre: m.genre,
    charter: m.charter,
    origin,
    parts,
    audioNames: pkg.audio.map((a) => a.fileName),
    pkg,
    load: async () => pkg,
    art: async () => (pkg.albumArt ? new Blob([pkg.albumArt.data.slice()], { type: pkg.albumArt.mime }) : null),
  };
}

export function chartFor(entry: LibraryEntry, part: Part): Chart {
  if (!entry.pkg) return metronomeChart();
  const { chart, meta } = entry.pkg;
  return buildPlayable(chart, part.instrument, part.difficulty, {
    delayMs: meta.delayMs,
    hopoThreshold: meta.hopoThreshold,
    eighthNoteHopo: meta.eighthNoteHopo,
  });
}

/** Wczytuje paczkę (jeśli trzeba) i dekoduje ścieżki audio. */
export async function prepareEntry(ctx: AudioContext, entry: LibraryEntry): Promise<Stem[]> {
  if (entry.stems) return entry.stems;
  if (entry.origin === 'metronome') {
    entry.stems = [{ name: 'song', buffer: createMetronomeBuffer(ctx) }];
    return entry.stems;
  }
  const pkg = entry.pkg ?? (await entry.load());
  if (!pkg) throw new Error('brak danych utworu');
  entry.pkg = pkg;
  const stems: Stem[] = [];
  const failed: string[] = [];
  for (const a of pkg.audio) {
    try {
      // decodeAudioData przejmuje bufor, więc dajemy kopię (paczka zostaje nietknięta).
      stems.push({ name: a.stem, buffer: await ctx.decodeAudioData(a.data.slice().buffer) });
    } catch {
      failed.push(a.fileName);
    }
  }
  if (stems.length === 0) throw new Error(`Przeglądarka nie odtwarza plików: ${failed.join(', ')}.`);
  entry.stems = stems;
  return stems;
}

/** Zwalnia pamięć utworu, który da się wczytać ponownie (zapisany albo z folderu). */
export function releaseEntry(entry: LibraryEntry): void {
  if (entry.origin === 'stored' || entry.origin === 'linked') {
    entry.pkg = undefined;
    entry.stems = undefined;
  }
}

export function partLabel(p: Part): string {
  const inst = { guitar: 'gitara', bass: 'bas', rhythm: 'rytmiczna', coop: 'gitara co-op' }[p.instrument];
  return `${inst} ${p.difficulty}`;
}

// --- Formaty audio -------------------------------------------------------------

const AUDIO_MIME: Record<string, string> = {
  ogg: 'audio/ogg; codecs="vorbis"',
  opus: 'audio/ogg; codecs="opus"',
  mp3: 'audio/mpeg',
  wav: 'audio/wav',
};
const playable = new Map<string, boolean>();

/** Czy przeglądarka (prawdopodobnie) odtworzy plik o tej nazwie. */
export function canPlayAudio(fileName: string): boolean {
  const ext = fileName.split('.').pop()!.toLowerCase();
  if (!playable.has(ext)) {
    const mime = AUDIO_MIME[ext];
    playable.set(ext, !!mime && typeof Audio !== 'undefined' && new Audio().canPlayType(mime) !== '');
  }
  return playable.get(ext)!;
}

/** Utwór, którego żadnej ścieżki przeglądarka nie odtworzy. */
export function audioUnsupported(entry: LibraryEntry): boolean {
  return entry.audioNames.length > 0 && !entry.audioNames.some(canPlayAudio);
}
