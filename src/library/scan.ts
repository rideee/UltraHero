import { unzipSync } from 'fflate';
import { availableParts, type Difficulty, type Instrument } from '../formats/model';
import { buildPlayable } from '../formats/playable';
import { chartRating } from '../game/difficulty';
import { parseSng, parseSngHeader, SngNeedMoreError, unmaskSngFile, type SngHeader } from '../formats/sng';
import {
  iniFrom,
  metaFrom,
  packageFromFiles,
  parseChartFrom,
  pickAlbumArt,
  pickAudio,
  pickVideo,
  songLengthOf,
  SongPackageError,
  type SongMeta,
  type SongPackage,
} from '../formats/songPackage';

/**
 * Skanowanie plików w poszukiwaniu utworów, bez wczytywania audio: z folderów czytamy tylko
 * song.ini i chart, z .sng sam nagłówek i chart. Pełną paczkę (z audio) wczytuje `loadPackage`
 * dopiero przy graniu. Ten sam kod obsługuje folder z dysku (File System Access API),
 * przeciągnięte pliki i pliki wybrane w oknie (wszystko jako `ScanFile`).
 */

export interface ScanFile {
  /** Ścieżka względna z ukośnikami, np. `Songs/Band - Song/notes.chart`. */
  path: string;
  size: number;
  lastModified: number;
  read(): Promise<Uint8Array>;
  readRange(start: number, end: number): Promise<Uint8Array>;
}

export type SongKind = 'folder' | 'sng' | 'zip';

export interface PartInfo {
  instrument: Instrument;
  difficulty: Difficulty;
  /** Poziom wygenerowany przez grę z trudniejszego (`formats/reduce.ts`), oznaczany ikonką robota. */
  generated?: boolean;
  /** Trudność partii z chartu (`chartRating`, od `SCAN_VERSION` 3; kampania układa trasę od najłatwiejszych). */
  rating?: number;
}

/** Wszystko, czego lista utworów potrzebuje bez wczytywania audio. */
export interface SongSummary {
  /** Folder utworu, plik .sng albo `plik.zip::folder w środku`. */
  key: string;
  kind: SongKind;
  /** Czas modyfikacji plików chartu (do pamięci skanu). */
  mtime: number;
  meta: SongMeta;
  parts: PartInfo[];
  /** Pliki audio do grania. */
  audio: { stem: string; fileName: string }[];
  art?: string;
  chartFile: string;
  /** Chart ma tekst piosenki (karaoke, autor 2026-12-11); brak w pamięci skanu sprzed 0.3.10 = czytamy od nowa. */
  lyrics?: boolean;
  /** Wersja opisu (`SCAN_VERSION`); inna = wpis z pamięci skanu czytamy od nowa. */
  v?: number;
}

/** Podbić, gdy skan zaczyna wyciągać z chartu coś nowego (2: partia klawiszy, autor 2026-12-11; 3: trudność partii `rating`; 4: poprawiona długość). */
export const SCAN_VERSION = 4;

export interface ScanResult {
  songs: SongSummary[];
  errors: string[];
  /** Te same błędy z plikiem osobno (do zgłoszenia serwerowi). */
  issues: { path: string; message: string }[];
}

const ZIP_SEP = '::';

function baseName(path: string): string {
  return path.split('/').pop()!.toLowerCase();
}

function dirName(path: string): string {
  const i = path.lastIndexOf('/');
  return i < 0 ? '' : path.slice(0, i);
}

function lastSegment(path: string, fallback: string): string {
  return path.split('/').filter(Boolean).pop() ?? fallback;
}

const CHART_FILES = ['notes.mid', 'notes.chart'];
const RELEVANT = /^(notes\.(mid|chart)|song\.ini|album\.(png|jpe?g)|.+\.(ogg|opus|mp3|wav|webm|mp4|m4v|ogv))$/;

/** Pliki pogrupowane po folderach (tylko te, które mogą należeć do utworu). */
export class FileIndex {
  readonly folders = new Map<string, Map<string, ScanFile>>();
  readonly sngs: ScanFile[] = [];
  readonly zips: ScanFile[] = [];
  readonly byPath = new Map<string, ScanFile>();

  constructor(files: Iterable<ScanFile>) {
    for (const f of files) {
      const name = baseName(f.path);
      this.byPath.set(f.path, f);
      if (name.endsWith('.sng')) this.sngs.push(f);
      else if (name.endsWith('.zip')) this.zips.push(f);
      else if (RELEVANT.test(name)) {
        const dir = dirName(f.path);
        const folder = this.folders.get(dir) ?? new Map<string, ScanFile>();
        folder.set(name, f);
        this.folders.set(dir, folder);
      }
    }
  }

  /** Foldery, w których jest chart. */
  songFolders(): string[] {
    return [...this.folders].filter(([, files]) => CHART_FILES.some((c) => files.has(c))).map(([dir]) => dir);
  }
}

async function readMap(files: Map<string, ScanFile>, names: string[]): Promise<Map<string, Uint8Array>> {
  const out = new Map<string, Uint8Array>();
  await Promise.all(
    names.map(async (n) => {
      const f = files.get(n);
      if (f) out.set(n, await f.read());
    }),
  );
  return out;
}

function partsOf(chart: Parameters<typeof availableParts>[0], meta?: SongMeta): PartInfo[] {
  return availableParts(chart).map(({ instrument, difficulty }) => {
    let rating: number | undefined;
    try {
      rating = chartRating(buildPlayable(chart, instrument, difficulty, { delayMs: meta?.delayMs, hopoThreshold: meta?.hopoThreshold, eighthNoteHopo: meta?.eighthNoteHopo }));
    } catch {
      rating = undefined; // partia, której nie da się zbudować, i tak wypadnie przy graniu
    }
    return { instrument, difficulty, ...(rating !== undefined ? { rating } : {}) };
  });
}

function summarizeFiles(key: string, kind: SongKind, mtime: number, source: string, names: string[], data: Map<string, Uint8Array>, sngMeta?: Record<string, string>): SongSummary {
  const { chart, chartFile, chartSong } = parseChartFrom(source, data);
  const audio = pickAudio(names);
  if (audio.length === 0) throw new SongPackageError(`${source}: brak plików audio (song.ogg, guitar.ogg…).`);
  // Chart bez gitary i basu na 5 progów (np. sama perkusja albo gitara 6-progowa GHL) nie nadaje się do gry
  // (autor 2026-12-10: taki utwór wywracał listę w wyborze utworu).
  const meta = metaFrom(source, iniFrom(data, sngMeta), chartSong);
  meta.songLengthMs = songLengthOf(chart, meta.songLengthMs);
  const parts = partsOf(chart, meta);
  if (parts.length === 0) throw new SongPackageError(`${source}: brak partii gitary ani basu na 5 progów (np. sama perkusja albo gitara 6-progowa).`);
  return { key, kind, mtime, meta, parts, audio, art: pickAlbumArt(names), chartFile, lyrics: !!chart.lyrics?.length, v: SCAN_VERSION };
}

async function summarizeFolder(dir: string, files: Map<string, ScanFile>): Promise<SongSummary> {
  const chartName = CHART_FILES.find((c) => files.has(c))!;
  const mtime = Math.max(...[chartName, 'song.ini'].map((n) => files.get(n)?.lastModified ?? 0));
  const data = await readMap(files, [chartName, 'song.ini']);
  return summarizeFiles(dir, 'folder', mtime, lastSegment(dir, 'utwór'), [...files.keys()], data);
}

/** Nagłówek .sng doczytywany kawałkami, aż się zmieści. */
export async function readSngHeader(file: ScanFile): Promise<SngHeader> {
  let size = Math.min(file.size, 64 * 1024);
  for (;;) {
    try {
      return parseSngHeader(await file.readRange(0, size));
    } catch (e) {
      if (!(e instanceof SngNeedMoreError) || size >= file.size) throw e;
      size = Math.min(file.size, Math.max(e.needed, size * 2));
    }
  }
}

async function summarizeSng(file: ScanFile): Promise<SongSummary> {
  const header = await readSngHeader(file);
  const data = new Map<string, Uint8Array>();
  const chartEntry = CHART_FILES.map((c) => header.entries.find((e) => e.name === c)).find(Boolean);
  if (chartEntry) data.set(chartEntry.name, unmaskSngFile(await file.readRange(chartEntry.offset, chartEntry.offset + chartEntry.size), header.mask));
  const source = baseName(file.path).replace(/\.sng$/, '');
  return summarizeFiles(file.path, 'sng', file.lastModified, source, header.entries.map((e) => e.name), data, header.metadata);
}

function zipFolders(bytes: Uint8Array): Map<string, Map<string, Uint8Array>> {
  const folders = new Map<string, Map<string, Uint8Array>>();
  for (const [path, data] of Object.entries(unzipSync(bytes))) {
    if (path.endsWith('/')) continue;
    const dir = dirName(path);
    const folder = folders.get(dir) ?? new Map<string, Uint8Array>();
    folder.set(baseName(path), data);
    folders.set(dir, folder);
  }
  return folders;
}

async function summarizeZip(file: ScanFile): Promise<SongSummary[]> {
  const folders = zipFolders(await file.read());
  const out: SongSummary[] = [];
  for (const [dir, files] of folders) {
    if (!CHART_FILES.some((c) => files.has(c))) continue;
    const source = lastSegment(dir, baseName(file.path).replace(/\.zip$/, ''));
    out.push(summarizeFiles(`${file.path}${ZIP_SEP}${dir}`, 'zip', file.lastModified, source, [...files.keys()], files));
  }
  if (out.length === 0) throw new SongPackageError(`${file.path}: w archiwum nie ma utworów.`);
  return out;
}

export interface ScanOptions {
  /** Pamięć poprzedniego skanu: klucz → podsumowanie (używane, gdy `mtime` się zgadza). */
  cached?: (key: string) => SongSummary | undefined;
  /**
   * Utwory z ZIP-a z pamięci poprzedniego skanu (klucze `plik.zip::folder`). Pasują, gdy wszystkie mają datę
   * zmiany ZIP-a: wtedy ZIP-a nie pobieramy ani nie rozpakowujemy (autor 2026-12-12: start ładował się długo).
   */
  cachedZip?: (zipPath: string) => SongSummary[] | undefined;
  onProgress?: (done: number, total: number) => void;
}

export async function scanIndex(index: FileIndex, opts: ScanOptions = {}): Promise<ScanResult> {
  const songs: SongSummary[] = [];
  const errors: string[] = [];
  const issues: { path: string; message: string }[] = [];
  const jobs: { key: string; mtime: number; run: () => Promise<SongSummary | SongSummary[]> }[] = [];
  for (const dir of index.songFolders()) {
    const files = index.folders.get(dir)!;
    const mtime = Math.max(...['notes.mid', 'notes.chart', 'song.ini'].map((n) => files.get(n)?.lastModified ?? 0));
    jobs.push({ key: dir, mtime, run: () => summarizeFolder(dir, files) });
  }
  for (const f of index.sngs) jobs.push({ key: f.path, mtime: f.lastModified, run: () => summarizeSng(f) });
  for (const f of index.zips) jobs.push({ key: f.path, mtime: f.lastModified, run: () => summarizeZip(f) });

  let done = 0;
  for (const job of jobs) {
    const isZip = job.key.endsWith('.zip');
    const hit = isZip ? undefined : opts.cached?.(job.key);
    const zipHit = isZip ? opts.cachedZip?.(job.key) : undefined;
    const fresh = (s: SongSummary) => s.mtime === job.mtime && s.parts.length > 0 && s.v === SCAN_VERSION;
    try {
      // Wpis bez partii z pamięci sprzed sprawdzania partii czytamy od nowa (trafi do błędów).
      if (hit && fresh(hit)) songs.push(hit);
      else if (zipHit?.length && zipHit.every(fresh)) songs.push(...zipHit);
      else {
        const r = await job.run();
        songs.push(...(Array.isArray(r) ? r : [r]));
      }
    } catch (e) {
      errors.push(`${job.key}: ${(e as Error).message}`);
      // Opis bez powtórzonej nazwy utworu na początku (błędy paczek zaczynają się od niej).
      let message = (e as Error).message;
      const head = /^(.*?): /.exec(message);
      if (head && job.key.toLowerCase().includes(head[1].toLowerCase())) message = message.slice(head[0].length);
      issues.push({ path: job.key, message });
    }
    opts.onProgress?.(++done, jobs.length);
  }
  return { songs, errors, issues };
}

/** `cachedZip` dla `scanIndex` z listy opisów (pamięć skanu albo indeks serwera). */
export function zipLookup(summaries: Iterable<SongSummary>): (zipPath: string) => SongSummary[] | undefined {
  const byZip = new Map<string, SongSummary[]>();
  for (const s of summaries) {
    const i = s.key.indexOf(ZIP_SEP);
    if (i < 0) continue;
    const zip = s.key.slice(0, i);
    byZip.set(zip, [...(byZip.get(zip) ?? []), s]);
  }
  return (zipPath) => byZip.get(zipPath);
}

export function scanFiles(files: Iterable<ScanFile>, opts?: ScanOptions): Promise<ScanResult> {
  return scanIndex(new FileIndex(files), opts);
}

/** Pliki jednego utworu (nazwy bez folderów) i metadane .sng, jeśli to .sng. */
export interface SongFiles {
  files: Map<string, Uint8Array>;
  sngMeta?: Record<string, string>;
}

/** Wszystkie pliki potrzebne do grania utworu znalezionego skanem (chart, song.ini, audio, okładka). */
export async function loadSongFiles(summary: SongSummary, index: FileIndex): Promise<SongFiles> {
  if (summary.kind === 'folder') {
    const files = index.folders.get(summary.key);
    if (!files) throw new SongPackageError(`${summary.key}: folderu już nie ma.`);
    // Teledysk nie jest w opisie skanu: bierzemy go prosto z listy plików folderu.
    const video = pickVideo(files.keys());
    const names = [summary.chartFile, 'song.ini', ...summary.audio.map((a) => a.fileName), ...(summary.art ? [summary.art] : []), ...(video ? [video] : [])];
    return { files: await readMap(files, names) };
  }
  if (summary.kind === 'sng') {
    const file = index.byPath.get(summary.key);
    if (!file) throw new SongPackageError(`${summary.key}: pliku już nie ma.`);
    const sng = parseSng(await file.read());
    return { files: sng.files, sngMeta: sng.metadata };
  }
  const [zipPath, dir] = summary.key.split(ZIP_SEP);
  const file = index.byPath.get(zipPath);
  if (!file) throw new SongPackageError(`${zipPath}: pliku już nie ma.`);
  const files = zipFolders(await file.read()).get(dir);
  if (!files) throw new SongPackageError(`${summary.key}: nie ma go już w archiwum.`);
  return { files };
}

/**
 * Sama okładka utworu znalezionego skanem (do listy, bez czytania audio):
 * z folderu plik `album.*`, z .sng wycinek kontenera, z ZIP-a plik z archiwum.
 */
export async function loadArt(summary: SongSummary, index: FileIndex): Promise<Blob | null> {
  const name = summary.art;
  if (!name) return null;
  const mime = name.endsWith('png') ? 'image/png' : 'image/jpeg';
  let data: Uint8Array | undefined;
  if (summary.kind === 'folder') {
    data = await index.folders.get(summary.key)?.get(name)?.read();
  } else if (summary.kind === 'sng') {
    const file = index.byPath.get(summary.key);
    if (!file) return null;
    const header = await readSngHeader(file);
    const entry = header.entries.find((e) => e.name === name);
    if (entry) data = unmaskSngFile(await file.readRange(entry.offset, entry.offset + entry.size), header.mask);
  } else {
    const [zipPath, dir] = summary.key.split(ZIP_SEP);
    const file = index.byPath.get(zipPath);
    if (file) data = zipFolders(await file.read()).get(dir)?.get(name);
  }
  return data ? new Blob([data.slice()], { type: mime }) : null;
}

/** Pełna paczka (z audio) dla utworu znalezionego skanem. */
export async function loadPackage(summary: SongSummary, index: FileIndex): Promise<SongPackage> {
  const { files, sngMeta } = await loadSongFiles(summary, index);
  return packageFromFiles(summary.meta.name, files, sngMeta);
}

/** Pliki z pamięci (przeciągnięte, wybrane w oknie, wbudowane) jako `ScanFile`. */
export function memoryFiles(entries: Map<string, Uint8Array>, lastModified = 0): ScanFile[] {
  return [...entries].map(([path, data]) => ({
    path,
    size: data.length,
    lastModified,
    read: async () => data,
    readRange: async (start, end) => data.subarray(start, end),
  }));
}

/** Obiekt `File` jako `ScanFile` (np. z `<input type="file" webkitdirectory>`). */
export function fileToScanFile(file: File, path: string): ScanFile {
  return {
    path,
    size: file.size,
    lastModified: file.lastModified,
    read: async () => new Uint8Array(await file.arrayBuffer()),
    readRange: async (start, end) => new Uint8Array(await file.slice(start, end).arrayBuffer()),
  };
}
