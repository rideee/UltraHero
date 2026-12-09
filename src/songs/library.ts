import { createMetronomeBuffer, metronomeChart } from '../audio/metronome';
import type { Stem } from '../audio/songPlayer';
import type { Chart } from '../game/chart';
import { availableParts, type Difficulty, type Instrument } from '../formats/model';
import { buildPlayable } from '../formats/playable';
import { loadSongs, type SongPackage } from '../formats/songPackage';

/**
 * Biblioteka utworów dostępnych w sesji: metronom testowy, utwory wbudowane i paczki wczytane
 * przez przeciągnięcie. (Trwała biblioteka w IndexedDB dochodzi w etapie 6.)
 */

export interface LibraryEntry {
  title: string;
  artist: string;
  /** Paczka Clone Hero; brak = metronom testowy. */
  pkg?: SongPackage;
  /** Zdekodowane ścieżki (dekodujemy dopiero przy pierwszym graniu). */
  stems?: Stem[];
}

export interface Part {
  instrument: Instrument;
  difficulty: Difficulty;
}

export function metronomeEntry(): LibraryEntry {
  return { title: 'Metronom 120 BPM', artist: 'test synchronizacji' };
}

/** Dostępne partie (instrument × poziom) w kolejności: gitara Expert pierwsza. */
export function partsOf(entry: LibraryEntry): Part[] {
  if (!entry.pkg) return [{ instrument: 'guitar', difficulty: 'expert' }];
  return availableParts(entry.pkg.chart).map(({ instrument, difficulty }) => ({ instrument, difficulty }));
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

export async function decodeStems(ctx: AudioContext, entry: LibraryEntry): Promise<Stem[]> {
  if (entry.stems) return entry.stems;
  if (!entry.pkg) {
    entry.stems = [{ name: 'song', buffer: createMetronomeBuffer(ctx) }];
    return entry.stems;
  }
  const stems: Stem[] = [];
  const failed: string[] = [];
  for (const a of entry.pkg.audio) {
    try {
      // decodeAudioData przejmuje bufor, więc dajemy kopię (paczka zostaje nietknięta).
      const copy = a.data.slice().buffer;
      stems.push({ name: a.stem, buffer: await ctx.decodeAudioData(copy) });
    } catch {
      failed.push(a.fileName);
    }
  }
  if (stems.length === 0) throw new Error(`Przeglądarka nie odtwarza plików: ${failed.join(', ')}.`);
  entry.stems = stems;
  return stems;
}

export function entryFromPackage(pkg: SongPackage): LibraryEntry {
  return { title: pkg.meta.name, artist: pkg.meta.artist, pkg };
}

/** Utwory wbudowane w grę (pliki z assets/songs dołączane przez Vite). */
export async function loadBuiltInSongs(): Promise<LibraryEntry[]> {
  const urls = import.meta.glob('../../assets/songs/*/*.{chart,mid,ini,ogg,opus,mp3,wav}', {
    query: '?url',
    import: 'default',
    eager: true,
  }) as Record<string, string>;
  const entries = new Map<string, Uint8Array>();
  await Promise.all(
    Object.entries(urls).map(async ([path, url]) => {
      const rel = path.replace(/^.*assets\/songs\//, '');
      const res = await fetch(url);
      entries.set(rel, new Uint8Array(await res.arrayBuffer()));
    }),
  );
  // Foldery bez chartu (np. Megasong przed etapem 5) loadSongs pomija.
  return loadSongs(entries).songs.map(entryFromPackage);
}

// --- Przeciąganie plików i folderów na stronę ---------------------------------

async function readEntry(entry: FileSystemEntry, prefix: string, out: Map<string, Uint8Array>): Promise<void> {
  const path = prefix ? `${prefix}/${entry.name}` : entry.name;
  if (entry.isFile) {
    const file = await new Promise<File>((resolve, reject) => (entry as FileSystemFileEntry).file(resolve, reject));
    out.set(path, new Uint8Array(await file.arrayBuffer()));
    return;
  }
  if (entry.isDirectory) {
    const reader = (entry as FileSystemDirectoryEntry).createReader();
    // readEntries zwraca wyniki porcjami; czytamy do pustej porcji.
    for (;;) {
      const batch = await new Promise<FileSystemEntry[]>((resolve, reject) => reader.readEntries(resolve, reject));
      if (batch.length === 0) break;
      await Promise.all(batch.map((e) => readEntry(e, path, out)));
    }
  }
}

/** Zawartość przeciągniętych elementów (pliki, foldery, ZIP-y, .sng) jako ścieżka → bajty. */
export async function readDrop(data: DataTransfer): Promise<Map<string, Uint8Array>> {
  const out = new Map<string, Uint8Array>();
  const items = [...data.items].filter((i) => i.kind === 'file');
  const entries = items.map((i) => i.webkitGetAsEntry()).filter((e): e is FileSystemEntry => !!e);
  if (entries.length) {
    await Promise.all(entries.map((e) => readEntry(e, '', out)));
  } else {
    for (const f of [...data.files]) out.set(f.name, new Uint8Array(await f.arrayBuffer()));
  }
  return out;
}

export function partLabel(p: Part): string {
  const inst = { guitar: 'gitara', bass: 'bas', rhythm: 'rytmiczna', coop: 'gitara co-op' }[p.instrument];
  return `${inst} ${p.difficulty}`;
}

