// Ultra Hero Chart Forge: biblioteka utworów na dysku (proces główny aplikacji, Node).
// SPDX-License-Identifier: GPL-3.0-or-later
import { copyFile, cp, mkdir, open, readdir, readFile, rename, stat, writeFile } from 'node:fs/promises';
import { basename, dirname, join, relative, resolve, sep } from 'node:path';
import { parseSngHeader, SngNeedMoreError, unmaskSngFile, type SngHeader } from '../../src/formats/sng';
import { parseSongIni, stripTags } from '../../src/formats/songIni';
import { decodeText } from '../../src/formats/text';
import { forgeChart, parseChartBytes, planChart, type ChartName, type Generated, type InstrumentPlan } from '../../src/forge/forge';
import { replaceSngFile } from '../../src/forge/sngWrite';
import { setIniValues, setSngMeta } from '../../src/forge/meta';
import { audioMs, type ReadAt } from '../../src/forge/audioLength';
import { buildPlayable } from '../../src/formats/playable';
import { TempoMap } from '../../src/formats/tempoMap';
import { songLengthOf } from '../../src/formats/songPackage';
import type { Instrument, RawChart } from '../../src/formats/model';
import { chartRating, ratingLevel } from '../../src/game/difficulty';

export interface SongItem {
  /** Ścieżka względna od folderu biblioteki (folder utworu albo plik .sng). */
  rel: string;
  kind: 'folder' | 'sng';
  artist: string;
  title: string;
  chart: ChartName | null;
  plan: InstrumentPlan[];
  diffs: DiffInfo[];
  /** Długość w ms: wpis w pliku, nagranie i ostatnia nuta; `best` = do zapisania. */
  length?: { file: number | null; audio: number | null; notes: number; best: number };
  error?: string;
}

/** Trudność jednego instrumentu: pole, wartość w pliku (null = brak) i ocena gry 0–6. */
export interface DiffInfo {
  key: string;
  file: number | null;
  game: number;
}

export interface ForgeOptions {
  root: string;
  /** copy = do nowego folderu (domyślnie), replace = podmiana oryginałów. */
  mode: 'copy' | 'replace';
  outDir: string;
  /** Przy podmianie: zostaw kopię oryginału (.bak). */
  backup: boolean;
}

export interface ForgeResult {
  rel: string;
  generated: Generated[];
  written: string | null;
  values?: Record<string, number>;
  error?: string;
}

const CHARTS: ChartName[] = ['notes.mid', 'notes.chart'];

function lastNoteMs(raw: RawChart): number {
  let last = 0;
  for (const levels of Object.values(raw.tracks)) for (const tr of Object.values(levels ?? {})) for (const n of tr?.notes ?? []) last = Math.max(last, n.tick);
  return Math.round(new TempoMap(raw.resolution, raw.tempos).toSeconds(last) * 1000);
}

async function walk(dir: string, out: { folders: Map<string, string[]>; sngs: string[]; zips: number }, depth = 0): Promise<void> {
  if (depth > 12) return;
  let entries;
  try {
    entries = await readdir(dir, { withFileTypes: true });
  } catch {
    return;
  }
  const files: string[] = [];
  for (const e of entries) {
    if (e.name.startsWith('.')) continue;
    const p = join(dir, e.name);
    if (e.isDirectory()) await walk(p, out, depth + 1);
    else if (e.isFile()) {
      if (/\.sng$/i.test(e.name)) out.sngs.push(p);
      else if (/\.zip$/i.test(e.name)) out.zips++;
      else files.push(e.name);
    }
  }
  if (files.some((f) => CHARTS.includes(f.toLowerCase() as ChartName))) out.folders.set(dir, files);
}

/** Nazwa pliku chartu w folderze (notes.mid ma pierwszeństwo, jak w Clone Hero). */
function chartIn(names: string[]): { name: ChartName; real: string } | null {
  for (const c of CHARTS) {
    const real = names.find((n) => n.toLowerCase() === c);
    if (real) return { name: c, real };
  }
  return null;
}

async function readSngHeader(path: string): Promise<SngHeader> {
  const fh = await open(path, 'r');
  try {
    const size = (await fh.stat()).size;
    let want = 64 * 1024;
    for (;;) {
      const buf = new Uint8Array(Math.min(want, size));
      await fh.read(buf, 0, buf.length, 0);
      try {
        return parseSngHeader(buf);
      } catch (e) {
        if (!(e instanceof SngNeedMoreError) || buf.length >= size) throw e;
        want = Math.max(e.needed, want * 2);
      }
    }
  } finally {
    await fh.close();
  }
}

async function readRange(path: string, offset: number, size: number): Promise<Uint8Array> {
  const fh = await open(path, 'r');
  try {
    const buf = new Uint8Array(Math.max(0, size));
    const { bytesRead } = await fh.read(buf, 0, buf.length, offset);
    return buf.subarray(0, bytesRead);
  } finally {
    await fh.close();
  }
}

const DIFF_KEYS: Record<Instrument, string> = { guitar: 'diff_guitar', coop: 'diff_guitar_coop', bass: 'diff_bass', rhythm: 'diff_rhythm', keys: 'diff_keys' };
const number = (v: string | undefined): number | null => (v === undefined || v.trim() === '' || !Number.isFinite(Number(v)) ? null : Number(v));

/** Ocena każdego instrumentu z najtrudniejszej partii, ta sama co w grze; zespół = średnia, tylko gdy pola brak. */
function diffsOf(raw: RawChart, plan: InstrumentPlan[], meta: Record<string, string>): DiffInfo[] {
  const out: DiffInfo[] = [];
  const known = (key: string) => {
    const v = number(meta[key]);
    return v === null || v < 0 ? null : v;
  };
  for (const p of plan) {
    const game = ratingLevel(chartRating(buildPlayable(raw, p.instrument, p.present[0]!)));
    if (game !== undefined) out.push({ key: DIFF_KEYS[p.instrument], file: known(DIFF_KEYS[p.instrument]), game });
  }
  if (out.length && known('diff_band') === null) out.push({ key: 'diff_band', file: null, game: Math.round(out.reduce((s, d) => s + d.game, 0) / out.length) });
  return out;
}

const SOUND = /^(?!preview\b).*\.(ogg|opus|mp3|wav|flac)$/i;
/** Najdłuższa ścieżka utworu. */
async function longest(files: { read: ReadAt; size: number }[]): Promise<number | null> {
  let best: number | null = null;
  for (const f of files) {
    const ms = await audioMs(f.read, f.size).catch(() => null);
    if (ms && ms > (best ?? 0)) best = ms;
  }
  return best;
}

function describe(rel: string, kind: SongItem['kind'], meta: Record<string, string>, chart: ChartName | null, bytes: Uint8Array | null, audio: number | null): SongItem {
  const fallback = basename(rel).replace(/\.sng$/i, '');
  const item: SongItem = { rel, kind, artist: stripTags(meta.artist ?? ''), title: stripTags(meta.name ?? fallback) || fallback, chart, plan: [], diffs: [] };
  if (!chart || !bytes) {
    item.error = 'noChart';
    return item;
  }
  try {
    const raw = parseChartBytes(chart, bytes);
    item.plan = planChart(raw);
    item.diffs = diffsOf(raw, item.plan, meta);
    const notes = lastNoteMs(raw);
    item.length = { file: number(meta.song_length), audio, notes, best: audio ?? songLengthOf(raw, undefined) ?? 0 };
  } catch (e) {
    item.error = (e as Error).message;
  }
  return item;
}

/** Wszystkie utwory w folderze biblioteki (foldery z chartem i pliki .sng), z planem poziomów. */
export async function scanLibrary(root: string, progress: (done: number, total: number) => void): Promise<{ items: SongItem[]; zips: number }> {
  const found = { folders: new Map<string, string[]>(), sngs: [] as string[], zips: 0 };
  made.clear();
  await walk(root, found);
  const jobs: (() => Promise<SongItem>)[] = [];
  for (const [dir, names] of found.folders) {
    jobs.push(async () => {
      const c = chartIn(names);
      const iniName = names.find((n) => n.toLowerCase() === 'song.ini');
      const meta = iniName ? parseSongIni(decodeText(new Uint8Array(await readFile(join(dir, iniName))))) : {};
      const bytes = c ? new Uint8Array(await readFile(join(dir, c.real))) : null;
      const sounds = await Promise.all(names.filter((n) => SOUND.test(n)).map(async (n) => ({ read: ((o, s) => readRange(join(dir, n), o, s)) as ReadAt, size: (await stat(join(dir, n))).size })));
      return describe(relative(root, dir), 'folder', meta, c?.name ?? null, bytes, await longest(sounds));
    });
  }
  for (const path of found.sngs) {
    jobs.push(async () => {
      const rel = relative(root, path);
      try {
        const h = await readSngHeader(path);
        const entry = CHARTS.map((c) => h.entries.find((e) => e.name === c)).find(Boolean);
        const bytes = entry ? unmaskSngFile(await readRange(path, entry.offset, entry.size), h.mask) : null;
        const sounds = h.entries.filter((e) => SOUND.test(e.name)).map((e) => ({
          size: e.size,
          read: (async (o, s) => {
            const b = await readRange(path, e.offset + o, Math.min(s, e.size - o));
            // Maska zależy od położenia bajtu w pliku, więc wycinek liczy ją od swojego miejsca.
            for (let i = 0; i < b.length; i++) b[i]! ^= h.mask[(o + i) & 15]! ^ ((o + i) & 0xff);
            return b;
          }) as ReadAt,
        }));
        return describe(rel, 'sng', h.metadata, (entry?.name as ChartName) ?? null, bytes, await longest(sounds));
      } catch (e) {
        return { rel, kind: 'sng', artist: '', title: basename(path), chart: null, plan: [], diffs: [], error: (e as Error).message };
      }
    });
  }
  const out: SongItem[] = [];
  let done = 0;
  // Kilka naraz (dysk sieciowy), kolejność wyniku jak lista zadań.
  const results: SongItem[] = new Array(jobs.length);
  let next = 0;
  await Promise.all(
    Array.from({ length: 6 }, async () => {
      while (next < jobs.length) {
        const i = next++;
        results[i] = await jobs[i]();
        progress(++done, jobs.length);
      }
    }),
  );
  out.push(...results);
  out.sort((a, b) => (a.artist + a.title).localeCompare(b.artist + b.title, undefined, { sensitivity: 'base' }));
  return { items: out, zips: found.zips };
}

/** Bezpieczny zapis: najpierw plik tymczasowy obok, potem zamiana nazwy. */
async function writeAtomic(path: string, data: Uint8Array): Promise<void> {
  const tmp = `${path}.forge-tmp`;
  await writeFile(tmp, data);
  await rename(tmp, path);
}

async function exists(p: string): Promise<boolean> {
  try {
    await stat(p);
    return true;
  } catch {
    return false;
  }
}

/** Czy `child` leży w `parent` (albo to ten sam folder). */
export function isInside(parent: string, child: string): boolean {
  const rel = relative(resolve(parent), resolve(child));
  return rel === '' || (!rel.startsWith('..') && !rel.includes(`..${sep}`) && !/^[a-zA-Z]:/.test(rel));
}

/** Kopie zrobione od uruchomienia programu: następna poprawka tego samego utworu dopisuje się do kopii, a nie zaczyna od oryginału. */
const made = new Set<string>();

type Job = { chart: true } | { values: Record<string, number> };

/**
 * Jedna poprawka utworu: nowe poziomy albo pola opisu. `copy` zapisuje do nowego folderu, `replace` podmienia pliki
 * (z `.bak` na życzenie). null = nic do zmiany.
 */
async function change(item: SongItem, opt: ForgeOptions, job: Job): Promise<{ generated: Generated[]; written: string } | null> {
  const origin = join(opt.root, item.rel);
  const dest = opt.mode === 'copy' ? join(opt.outDir, item.rel) : origin;
  const again = opt.mode === 'copy' && made.has(dest) && (await exists(dest));
  const src = again ? dest : origin;
  const save = async (path: string, data: Uint8Array): Promise<void> => {
    if (opt.mode === 'replace' && opt.backup && (await exists(path)) && !(await exists(`${path}.bak`))) await copyFile(path, `${path}.bak`);
    await writeAtomic(path, data);
  };
  let generated: Generated[] = [];
  if (item.kind === 'folder') {
    const names = await readdir(src);
    let real: string, bytes: Uint8Array;
    if ('chart' in job) {
      const c = chartIn(names);
      if (!c) throw new Error('noChart');
      const res = forgeChart(c.name, new Uint8Array(await readFile(join(src, c.real))));
      if (!res) return null;
      real = c.real;
      bytes = res.bytes;
      generated = res.generated;
    } else {
      const ini = names.find((n) => n.toLowerCase() === 'song.ini');
      real = ini ?? 'song.ini';
      bytes = setIniValues(ini ? new Uint8Array(await readFile(join(src, ini))) : null, job.values);
      check(parseSongIni(decodeText(bytes)), job.values);
    }
    if (opt.mode === 'copy' && !again) {
      await mkdir(dirname(dest), { recursive: true });
      await cp(origin, dest, { recursive: true, force: true });
      made.add(dest);
    }
    await save(join(dest, real), bytes);
    return { generated, written: opt.mode === 'copy' ? dest : join(dest, real) };
  }
  const data = new Uint8Array(await readFile(src));
  let out: Uint8Array;
  if ('chart' in job) {
    const h = parseSngHeader(data);
    const entry = CHARTS.map((n) => h.entries.find((e) => e.name === n)).find(Boolean);
    if (!entry) throw new Error('noChart');
    const res = forgeChart(entry.name as ChartName, unmaskSngFile(data.subarray(entry.offset, entry.offset + entry.size), h.mask));
    if (!res) return null;
    out = replaceSngFile(data, entry.name, res.bytes);
    generated = res.generated;
  } else {
    out = setSngMeta(data, job.values);
    const before = parseSngHeader(data), after = parseSngHeader(out);
    check(after.metadata, job.values);
    // Kontrola: ten sam spis plików, każdy cały w środku.
    if (JSON.stringify(before.entries.map((e) => [e.name, e.size])) !== JSON.stringify(after.entries.map((e) => [e.name, e.size])) || after.entries.some((e) => e.offset + e.size > out.length)) throw new Error('check');
  }
  if (opt.mode === 'copy') {
    await mkdir(dirname(dest), { recursive: true });
    made.add(dest);
  }
  await save(dest, out);
  return { generated, written: dest };
}

function check(meta: Record<string, string>, values: Record<string, number>): void {
  for (const [k, v] of Object.entries(values)) if (Number(meta[k]) !== v) throw new Error('check');
}

/** Generuje brakujące poziomy jednego utworu i zapisuje wynik według opcji. */
export async function forgeSong(item: SongItem, opt: ForgeOptions): Promise<ForgeResult> {
  try {
    const r = await change(item, opt, { chart: true });
    return { rel: item.rel, generated: r?.generated ?? [], written: r?.written ?? null };
  } catch (e) {
    return { rel: item.rel, generated: [], written: null, error: (e as Error).message };
  }
}

/** Dozwolone pola opisu: trudność 0–6 i długość w milisekundach. */
export const metaValues = (v: Record<string, unknown>): Record<string, number> =>
  Object.fromEntries(Object.entries(v).filter(([k, n]) => Number.isInteger(n) && (k === 'song_length' ? (n as number) > 0 : /^diff_(guitar|guitar_coop|bass|rhythm|keys|band)$/.test(k) && (n as number) >= 0 && (n as number) <= 6))) as Record<string, number>;

/** Zapisuje pola opisu utworu (trudność, długość). */
export async function fixSong(item: SongItem, values: Record<string, number>, opt: ForgeOptions): Promise<ForgeResult> {
  try {
    const r = await change(item, opt, { values });
    return { rel: item.rel, generated: [], written: r?.written ?? null, values };
  } catch (e) {
    return { rel: item.rel, generated: [], written: null, error: (e as Error).message };
  }
}
