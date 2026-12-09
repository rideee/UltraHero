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

/** Buduje paczkę z plików jednego utworu (klucze = nazwy plików, bez folderów). */
export function packageFromFiles(source: string, files: Map<string, Uint8Array>, sngMeta?: Record<string, string>): SongPackage {
  const iniFile = files.get('song.ini');
  const ini: SongIni = sngMeta ?? (iniFile ? parseSongIni(utf8.decode(iniFile)) : {});

  let chart: RawChart;
  let chartFile: string;
  let chartSong: Record<string, string> = {};
  if (files.has('notes.mid')) {
    chart = parseMidiChart(files.get('notes.mid')!);
    chartFile = 'notes.mid';
  } else if (files.has('notes.chart')) {
    const parsed = parseChartFile(utf8.decode(files.get('notes.chart')!));
    chart = parsed.chart;
    chartSong = parsed.song;
    chartFile = 'notes.chart';
  } else {
    throw new SongPackageError(`${source}: brak notes.chart ani notes.mid.`);
  }

  const audio: AudioStem[] = [];
  for (const [name, data] of files) {
    const m = /^(.+)\.([a-z0-9]+)$/.exec(name);
    if (!m || !AUDIO_EXT.includes(m[2]) || !PLAYBACK_STEM.test(m[1])) continue;
    // Ten sam stem w kilku formatach: bierzemy pierwszy według kolejności AUDIO_EXT.
    const existing = audio.findIndex((a) => a.stem === m[1]);
    if (existing >= 0) {
      const oldExt = audio[existing].fileName.split('.').pop()!;
      if (AUDIO_EXT.indexOf(m[2]) < AUDIO_EXT.indexOf(oldExt)) audio[existing] = { stem: m[1], fileName: name, data };
      continue;
    }
    audio.push({ stem: m[1], fileName: name, data });
  }
  if (audio.length === 0) throw new SongPackageError(`${source}: brak plików audio (song.ogg, guitar.ogg…).`);

  let albumArt: SongPackage['albumArt'];
  for (const ext of ['png', 'jpg', 'jpeg']) {
    const data = files.get(`album.${ext}`);
    if (data) {
      albumArt = { data, mime: ext === 'png' ? 'image/png' : 'image/jpeg' };
      break;
    }
  }

  const text = (key: string, fallback = '') => stripTags(ini[key] ?? chartSong[key] ?? fallback);
  const meta: SongMeta = {
    name: text('name', source),
    artist: text('artist', 'Unknown'),
    album: text('album'),
    genre: text('genre'),
    year: text('year').replace(/^,\s*/, ''),
    charter: text('charter', text('frets')),
    delayMs: iniNumber(ini, 'delay') ?? 0,
    previewStartMs: iniNumber(ini, 'preview_start_time') ?? 0,
    songLengthMs: iniNumber(ini, 'song_length'),
    hopoThreshold: iniNumber(ini, 'hopo_frequency'),
    eighthNoteHopo: iniBool(ini, 'eighthnote_hopo'),
    raw: ini,
  };
  return { source, meta, chart, chartFile, audio, albumArt };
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
