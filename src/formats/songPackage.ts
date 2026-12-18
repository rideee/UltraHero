import { TempoMap } from './tempoMap';
import { unzipSync } from 'fflate';
import { parseChartFile } from './chartFile';
import { parseMidiChart } from './midiChart';
import type { RawChart } from './model';
import { isSng, parseSng } from './sng';
import { iniBool, iniNumber, parseSongIni, stripTags, type SongIni } from './songIni';

/**
 * Paczka utworu niezależnie od postaci (folder, ZIP, .sng): metadane, chart i pliki audio.
 */

export interface SongMeta {
  name: string;
  artist: string;
  album: string;
  genre: string;
  year: string;
  charter: string;
  /** Przesunięcie nut względem dźwięku (ms), song.ini `delay`. */
  delayMs: number;
  previewStartMs: number;
  /** Kiedy zaczyna się teledysk względem utworu (ms), song.ini `video_start_time`; ujemny = pominięty początek filmu. */
  videoStartMs: number;
  songLengthMs?: number;
  hopoThreshold?: number;
  eighthNoteHopo?: boolean;
  /** Wszystkie pola z song.ini / metadanych .sng. */
  raw: SongIni;
}

export interface AudioStem {
  /** Nazwa ścieżki: song, guitar, bass, rhythm, drums, vocals, keys, crowd… */
  stem: string;
  fileName: string;
  data: Uint8Array;
}

export interface SongPackage {
  /** Skąd pochodzi (nazwa folderu, ZIP-a lub .sng). */
  source: string;
  meta: SongMeta;
  chart: RawChart;
  chartFile: string;
  audio: AudioStem[];
  albumArt?: { data: Uint8Array; mime: string };
  /** Teledysk (video.webm / .mp4 / .ogv w folderze lub .sng), gra puszcza go w tle. */
  video?: { data: Uint8Array; mime: string; fileName: string };
}

export class SongPackageError extends Error {}

const AUDIO_EXT = ['ogg', 'opus', 'mp3', 'wav'];
/** Ścieżki odtwarzane w trakcie gry (preview służy tylko do podglądu w menu). */
const PLAYBACK_STEM = /^(song|guitar|bass|rhythm|keys|vocals(_\d)?|drums(_\d)?|crowd)$/;
const utf8 = new TextDecoder('utf-8');

function baseName(path: string): string {
  return path.split('/').pop()!.toLowerCase();
}

function dirName(path: string): string {
  const parts = path.split('/');
  parts.pop();
  return parts.join('/');
}

/** Nazwy plików audio do grania: najlepszy format każdego stemu (kolejność AUDIO_EXT). */
export function pickAudio(names: Iterable<string>): { stem: string; fileName: string }[] {
  const out: { stem: string; fileName: string }[] = [];
  for (const name of names) {
    const m = /^(.+)\.([a-z0-9]+)$/.exec(name);
    if (!m || !AUDIO_EXT.includes(m[2]) || !PLAYBACK_STEM.test(m[1])) continue;
    const existing = out.findIndex((a) => a.stem === m[1]);
    if (existing >= 0) {
      const oldExt = out[existing].fileName.split('.').pop()!;
      if (AUDIO_EXT.indexOf(m[2]) < AUDIO_EXT.indexOf(oldExt)) out[existing] = { stem: m[1], fileName: name };
      continue;
    }
    out.push({ stem: m[1], fileName: name });
  }
  return out;
}

/** Formaty teledysków, które odtwarza przeglądarka, w kolejności pierwszeństwa. */
const VIDEO_MIME: Record<string, string> = { webm: 'video/webm', mp4: 'video/mp4', m4v: 'video/mp4', ogv: 'video/ogg' };
export const VIDEO_FILE = /\.(webm|mp4|m4v|ogv)$/i;

/** Plik teledysku: najpierw `video.*`, potem `background.*` / `bg.*`, a w nich webm przed mp4. */
export function pickVideo(names: Iterable<string>): string | undefined {
  const list = [...names].filter((n) => VIDEO_FILE.test(n) && !n.includes('/'));
  const rank = (n: string) => {
    const base = n.toLowerCase().replace(VIDEO_FILE, '');
    const ext = n.toLowerCase().split('.').pop()!;
    return (base === 'video' ? 0 : base === 'background' || base === 'bg' ? 10 : 20) + Object.keys(VIDEO_MIME).indexOf(ext);
  };
  return list.sort((a, b) => rank(a) - rank(b))[0];
}

/** Nazwa pliku okładki, jeśli jest. */
export function pickAlbumArt(names: Iterable<string>): string | undefined {
  const set = new Set(names);
  return ['album.png', 'album.jpg', 'album.jpeg'].find((n) => set.has(n));
}

/** Chart z plików utworu (notes.mid ma pierwszeństwo, jak w Clone Hero). */
export function parseChartFrom(source: string, files: Map<string, Uint8Array>): { chart: RawChart; chartFile: string; chartSong: Record<string, string> } {
  if (files.has('notes.mid')) return { chart: parseMidiChart(files.get('notes.mid')!), chartFile: 'notes.mid', chartSong: {} };
  if (files.has('notes.chart')) {
    const parsed = parseChartFile(utf8.decode(files.get('notes.chart')!));
    return { chart: parsed.chart, chartFile: 'notes.chart', chartSong: parsed.song };
  }
  throw new SongPackageError(`${source}: brak notes.chart ani notes.mid.`);
}

/** Metadane z song.ini (albo metadanych .sng) i sekcji [Song] chartu. */
export function metaFrom(source: string, ini: SongIni, chartSong: Record<string, string> = {}): SongMeta {
  const text = (key: string, fallback = '') => stripTags(ini[key] ?? chartSong[key] ?? fallback);
  return {
    name: text('name', source),
    artist: text('artist', 'Unknown'),
    album: text('album'),
    genre: text('genre'),
    year: text('year').replace(/^,\s*/, ''),
    charter: text('charter', text('frets')),
    delayMs: iniNumber(ini, 'delay') ?? 0,
    previewStartMs: iniNumber(ini, 'preview_start_time') ?? 0,
    videoStartMs: iniNumber(ini, 'video_start_time') ?? 0,
    songLengthMs: iniNumber(ini, 'song_length'),
    hopoThreshold: iniNumber(ini, 'hopo_frequency'),
    eighthNoteHopo: iniBool(ini, 'eighthnote_hopo'),
    raw: ini,
  };
}

/**
 * Długość utworu (ms): z song.ini, a gdy jej brak, kończy się przed ostatnią nutą albo jest wielokrotnie za długa
 * (np. My Hero: 425 minut), to koniec chartu (autor 2026-12-18, 0.4.60). Plików nie zmieniamy.
 */
export function songLengthOf(chart: RawChart, iniMs: number | undefined): number | undefined {
  const tempo = new TempoMap(chart.resolution, chart.tempos);
  let last = 0;
  for (const levels of Object.values(chart.tracks)) for (const tr of Object.values(levels ?? {})) for (const n of tr?.notes ?? []) last = Math.max(last, n.tick);
  const lastMs = tempo.toSeconds(last) * 1000;
  const endMs = Math.max(lastMs, tempo.toSeconds(chart.endTick) * 1000);
  if (!(endMs > 0)) return iniMs;
  if (iniMs && iniMs >= lastMs - 3000 && iniMs <= endMs * 2 + 300e3) return iniMs;
  return Math.round(endMs);
}

export function iniFrom(files: Map<string, Uint8Array>, sngMeta?: Record<string, string>): SongIni {
  const iniFile = files.get('song.ini');
  return sngMeta ?? (iniFile ? parseSongIni(utf8.decode(iniFile)) : {});
}

/** Buduje paczkę z plików jednego utworu (klucze = nazwy plików, bez folderów). */
export function packageFromFiles(source: string, files: Map<string, Uint8Array>, sngMeta?: Record<string, string>): SongPackage {
  const ini = iniFrom(files, sngMeta);
  const { chart, chartFile, chartSong } = parseChartFrom(source, files);
  const audio: AudioStem[] = pickAudio(files.keys()).map((a) => ({ ...a, data: files.get(a.fileName)! }));
  if (audio.length === 0) throw new SongPackageError(`${source}: brak plików audio (song.ogg, guitar.ogg…).`);
  const artName = pickAlbumArt(files.keys());
  const albumArt = artName ? { data: files.get(artName)!, mime: artName.endsWith('png') ? 'image/png' : 'image/jpeg' } : undefined;
  const videoName = pickVideo(files.keys());
  const video = videoName
    ? { data: files.get(videoName)!, mime: VIDEO_MIME[videoName.toLowerCase().split('.').pop()!], fileName: videoName }
    : undefined;
  const meta = metaFrom(source, ini, chartSong);
  meta.songLengthMs = songLengthOf(chart, meta.songLengthMs);
  return { source, meta, chart, chartFile, audio, albumArt, video };
}

/** Jeden plik .sng → paczka. */
export function packageFromSng(source: string, data: Uint8Array): SongPackage {
  const sng = parseSng(data);
  return packageFromFiles(source, sng.files, sng.metadata);
}

export interface LoadResult {
  songs: SongPackage[];
  errors: string[];
}

/**
 * Dowolny zestaw plików (ścieżka → bajty), np. z przeciągniętego folderu: wykrywa pliki .sng,
 * archiwa ZIP i foldery z notes.chart / notes.mid (każdy folder to osobny utwór).
 */
export function loadSongs(entries: Map<string, Uint8Array>): LoadResult {
  const songs: SongPackage[] = [];
  const errors: string[] = [];
  const folders = new Map<string, Map<string, Uint8Array>>();

  const addEntries = (prefix: string, list: Map<string, Uint8Array>) => {
    for (const [path, data] of list) {
      const full = prefix ? `${prefix}/${path}` : path;
      const name = baseName(full);
      try {
        if (name.endsWith('.sng') || isSng(data)) {
          songs.push(packageFromSng(name.replace(/\.sng$/, ''), data));
        } else if (name.endsWith('.zip')) {
          const unzipped = unzipSync(data);
          addEntries(full.replace(/\.zip$/i, ''), new Map(Object.entries(unzipped).filter(([p]) => !p.endsWith('/'))));
        } else {
          const dir = dirName(full);
          const folder = folders.get(dir) ?? new Map<string, Uint8Array>();
          folder.set(name, data);
          folders.set(dir, folder);
        }
      } catch (e) {
        errors.push(`${full}: ${(e as Error).message}`);
      }
    }
  };
  addEntries('', entries);

  for (const [dir, files] of folders) {
    if (!files.has('notes.chart') && !files.has('notes.mid')) continue;
    try {
      songs.push(packageFromFiles(dir.split('/').pop() || 'utwór', files));
    } catch (e) {
      errors.push((e as Error).message);
    }
  }
  return { songs, errors };
}
