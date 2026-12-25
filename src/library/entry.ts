import { createMetronomeBuffer, metronomeChart } from '../audio/metronome';
import type { Stem } from '../audio/songPlayer';
import type { Chart } from '../game/chart';
import { buildPlayable } from '../formats/playable';
import { DIFFICULTIES, INSTRUMENTS } from '../formats/model';
import { missingDifficulties, withReducedTrack } from '../formats/reduce';
import type { SongPackage } from '../formats/songPackage';
import type { PartInfo } from './scan';
import type { SongMeta } from '../formats/songPackage';
import { t } from '../i18n';

/** Utwór w bibliotece: dane do listy od razu, chart i audio wczytywane dopiero przy graniu. */

export type Origin = 'metronome' | 'builtin' | 'stored' | 'linked';
export type Part = PartInfo;

export interface LibraryEntry {
  id: string;
  /** Chart ma tekst piosenki (karaoke). */
  lyrics?: boolean;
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
  /** Początek podglądu w wyborze utworu (ms); -1 = nieznany. */
  previewMs: number;
  /** Długość utworu z song.ini (ms), jeśli podana. */
  lengthMs?: number;
  /** Trudność partii z song.ini (diff_guitar itd.): 0–6, -1 = brak. */
  intensity: Partial<Record<string, number>>;
  /** Kiedy utwór trafił do biblioteki (ms; dla folderu data zmiany pliku), do sortowania „ostatnio dodane”. */
  addedAt?: number;
  /** Wczytuje paczkę (chart + audio); metronom zwraca null. */
  load(): Promise<SongPackage | null>;
  /** Okładka, jeśli jest. */
  art?(): Promise<Blob | null>;
  /** Wczytana paczka i zdekodowane ścieżki (zwalniane przy zmianie utworu, poza wbudowanymi). */
  pkg?: SongPackage;
  stems?: Stem[];
  /** Gotowy chart utworu próbnego (test wydajności). */
  chart?: Chart;
}

export function metronomeEntry(): LibraryEntry {
  return {
    id: 'metronome',
    // Nazwa zależy od języka gry (po angielsku był polski tytuł).
    get title() {
      return t('lib.metronomeTitle');
    },
    get artist() {
      return t('lib.metronomeArtist');
    },
    album: '',
    year: '',
    genre: '',
    charter: '',
    origin: 'metronome',
    parts: [{ instrument: 'guitar', difficulty: 'expert' }],
    audioNames: [],
    previewMs: 0,
    lengthMs: 30000,
    intensity: { guitar: 1 },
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
    parts: withGeneratedParts(parts),
    audioNames: pkg.audio.map((a) => a.fileName),
    lyrics: !!pkg.chart.lyrics?.length,
    ...metaExtras(m),
    pkg,
    load: async () => pkg,
    art: async () => (pkg.albumArt ? new Blob([pkg.albumArt.data.slice()], { type: pkg.albumArt.mime }) : null),
  };
}

const INTENSITY_KEYS: Record<string, string> = { guitar: 'diff_guitar', bass: 'diff_bass', rhythm: 'diff_rhythm', coop: 'diff_guitar_coop', keys: 'diff_keys' };

/** Podgląd, długość i trudności z metadanych utworu. */
export function metaExtras(m: SongMeta): Pick<LibraryEntry, 'previewMs' | 'lengthMs' | 'intensity'> {
  const intensity: Record<string, number> = {};
  for (const [inst, key] of Object.entries(INTENSITY_KEYS)) {
    const v = Number(m.raw[key]);
    if (Number.isFinite(v) && v >= 0) intensity[inst] = Math.min(6, Math.round(v));
  }
  return { previewMs: m.previewStartMs > 0 ? m.previewStartMs : -1, lengthMs: m.songLengthMs, intensity };
}

/** Dokłada brakujące łatwiejsze poziomy (wygenerowane z najtrudniejszego) do listy partii. */
export function withGeneratedParts(parts: Part[]): Part[] {
  const out: Part[] = [];
  for (const instrument of INSTRUMENTS) {
    const real = parts.filter((p) => p.instrument === instrument && !p.generated);
    if (real.length === 0) continue;
    const present = real.map((p) => p.difficulty);
    const gen = missingDifficulties(present).map((difficulty) => ({ instrument, difficulty, generated: true }));
    out.push(...[...real, ...gen].sort((a, b) => DIFFICULTIES.indexOf(a.difficulty) - DIFFICULTIES.indexOf(b.difficulty)));
  }
  return out;
}

export function chartFor(entry: LibraryEntry, part: Part): Chart {
  if (entry.chart) return entry.chart;
  if (!entry.pkg) return metronomeChart();
  const { meta } = entry.pkg;
  const chart = part.generated ? withReducedTrack(entry.pkg.chart, part.instrument, part.difficulty) : entry.pkg.chart;
  return buildPlayable(chart, part.instrument, part.difficulty, {
    delayMs: meta.delayMs,
    hopoThreshold: meta.hopoThreshold,
    eighthNoteHopo: meta.eighthNoteHopo,
  });
}

const preparing = new WeakMap<LibraryEntry, Promise<Stem[]>>();

/** Wczytuje paczkę (jeśli trzeba) i dekoduje ścieżki audio; podgląd i gra tego samego utworu dzielą jedno dekodowanie. */
export function prepareEntry(ctx: AudioContext, entry: LibraryEntry): Promise<Stem[]> {
  if (entry.stems) return Promise.resolve(entry.stems);
  let job = preparing.get(entry);
  if (!job) {
    job = decodeEntry(ctx, entry).finally(() => preparing.delete(entry));
    preparing.set(entry, job);
  }
  return job;
}

/** Ile plików dźwięku właśnie się dekoduje, także dla muzyki w menu. Odebranie gotowego zatrzymuje obraz na ok. 20 ms. */
export const decoding = { now: 0 };

async function decodeEntry(ctx: AudioContext, entry: LibraryEntry): Promise<Stem[]> {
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
    decoding.now++;
    try {
      // decodeAudioData przejmuje bufor, więc dajemy kopię (paczka zostaje nietknięta).
      stems.push({ name: a.stem, buffer: await ctx.decodeAudioData(a.data.slice().buffer) });
    } catch {
      failed.push(a.fileName);
    } finally {
      decoding.now--;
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

export function instrumentLabel(i: string): string {
  return t(`inst.${i}` as never);
}
export function difficultyLabel(d: string): string {
  return t(`diff.${d}` as never);
}
export function partLabel(p: Part): string {
  return `${instrumentLabel(p.instrument)} ${difficultyLabel(p.difficulty)}${p.generated ? ` (${t('part.auto')})` : ''}`;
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
/** Ścieżka audio partii (wyciszanie przy pudle): bas i rytmiczna mają swoje, reszta gra na ścieżce gitary. */
export function partStem(instrument: string): string {
  return instrument === 'bass' || instrument === 'rhythm' || instrument === 'keys' ? instrument : 'guitar';
}

/** Czy utwór ma osobny plik audio dla tej partii (np. `guitar.ogg`); tylko wtedy pudło może ją wyciszyć. */
export function hasPartStem(entry: Pick<LibraryEntry, 'audioNames'>, instrument: string): boolean {
  const want = partStem(instrument);
  return entry.audioNames.some((n) => n.replace(/^.*[\\/]/, '').replace(/\.[^.]+$/, '').toLowerCase() === want);
}

export function audioUnsupported(entry: LibraryEntry): boolean {
  return entry.audioNames.length > 0 && !entry.audioNames.some(canPlayAudio);
}
