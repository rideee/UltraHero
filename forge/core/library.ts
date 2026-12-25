// Ultra Hero Chart Forge: biblioteka utworów na dysku (proces główny aplikacji, Node).
// SPDX-License-Identifier: GPL-3.0-or-later
import { copyFile, cp, mkdir, open, readdir, readFile, rename, stat, writeFile } from 'node:fs/promises';
import { basename, dirname, join, relative, resolve, sep } from 'node:path';
import { parseSngHeader, SngNeedMoreError, unmaskSngFile, type SngHeader } from '../../src/formats/sng';
import { parseSongIni, stripTags } from '../../src/formats/songIni';
import { decodeText } from '../../src/formats/text';
import { forgeChart, parseChartBytes, planChart, type ChartName, type Generated, type InstrumentPlan } from '../../src/forge/forge';
import { replaceSngFile } from '../../src/forge/sngWrite';

export interface SongItem {
  /** Ścieżka względna od folderu biblioteki (folder utworu albo plik .sng). */
  rel: string;
  kind: 'folder' | 'sng';
  artist: string;
  title: string;
  chart: ChartName | null;
  plan: InstrumentPlan[];
  error?: string;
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
  error?: string;
}

const CHARTS: ChartName[] = ['notes.mid', 'notes.chart'];

async function walk(dir: string, out: { folders: Map<string, string[]>; sngs: string[] }, depth = 0): Promise<void> {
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
    const buf = new Uint8Array(size);
    await fh.read(buf, 0, size, offset);
    return buf;
  } finally {
    await fh.close();
  }
}

function describe(rel: string, kind: SongItem['kind'], meta: Record<string, string>, chart: ChartName | null, bytes: Uint8Array | null): SongItem {
  const fallback = basename(rel).replace(/\.sng$/i, '');
  const item: SongItem = { rel, kind, artist: stripTags(meta.artist ?? ''), title: stripTags(meta.name ?? fallback) || fallback, chart, plan: [] };
  if (!chart || !bytes) {
    item.error = 'noChart';
    return item;
  }
  try {
    item.plan = planChart(parseChartBytes(chart, bytes));
  } catch (e) {
    item.error = (e as Error).message;
  }
  return item;
}

/** Wszystkie utwory w folderze biblioteki (foldery z chartem i pliki .sng), z planem poziomów. */
export async function scanLibrary(root: string, progress: (done: number, total: number) => void): Promise<SongItem[]> {
  const found = { folders: new Map<string, string[]>(), sngs: [] as string[] };
  await walk(root, found);
  const jobs: (() => Promise<SongItem>)[] = [];
  for (const [dir, names] of found.folders) {
    jobs.push(async () => {
      const c = chartIn(names);
      const iniName = names.find((n) => n.toLowerCase() === 'song.ini');
      const meta = iniName ? parseSongIni(decodeText(new Uint8Array(await readFile(join(dir, iniName))))) : {};
      const bytes = c ? new Uint8Array(await readFile(join(dir, c.real))) : null;
      return describe(relative(root, dir), 'folder', meta, c?.name ?? null, bytes);
    });
  }
  for (const path of found.sngs) {
    jobs.push(async () => {
      const rel = relative(root, path);
      try {
        const h = await readSngHeader(path);
        const entry = CHARTS.map((c) => h.entries.find((e) => e.name === c)).find(Boolean);
        const bytes = entry ? unmaskSngFile(await readRange(path, entry.offset, entry.size), h.mask) : null;
        return describe(rel, 'sng', h.metadata, (entry?.name as ChartName) ?? null, bytes);
      } catch (e) {
        return { rel, kind: 'sng', artist: '', title: basename(path), chart: null, plan: [], error: (e as Error).message };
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
  return out;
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

/** Generuje brakujące poziomy jednego utworu i zapisuje wynik według opcji. */
export async function forgeSong(item: SongItem, opt: ForgeOptions): Promise<ForgeResult> {
  const src = join(opt.root, item.rel);
  try {
    if (item.kind === 'folder') {
      const names = await readdir(src);
      const c = chartIn(names);
      if (!c) throw new Error('noChart');
      const res = forgeChart(c.name, new Uint8Array(await readFile(join(src, c.real))));
      if (!res) return { rel: item.rel, generated: [], written: null };
      if (opt.mode === 'copy') {
        const dest = join(opt.outDir, item.rel);
        await mkdir(dirname(dest), { recursive: true });
        await cp(src, dest, { recursive: true, force: true });
        await writeAtomic(join(dest, c.real), res.bytes);
        return { rel: item.rel, generated: res.generated, written: dest };
      }
      const chartPath = join(src, c.real);
      if (opt.backup && !(await exists(`${chartPath}.bak`))) await copyFile(chartPath, `${chartPath}.bak`);
      await writeAtomic(chartPath, res.bytes);
      return { rel: item.rel, generated: res.generated, written: chartPath };
    }
    const data = new Uint8Array(await readFile(src));
    const h = parseSngHeader(data);
    const entry = CHARTS.map((n) => h.entries.find((e) => e.name === n)).find(Boolean);
    if (!entry) throw new Error('noChart');
    const res = forgeChart(entry.name as ChartName, unmaskSngFile(data.subarray(entry.offset, entry.offset + entry.size), h.mask));
    if (!res) return { rel: item.rel, generated: [], written: null };
    const out = replaceSngFile(data, entry.name, res.bytes);
    if (opt.mode === 'copy') {
      const dest = join(opt.outDir, item.rel);
      await mkdir(dirname(dest), { recursive: true });
      await writeAtomic(dest, out);
      return { rel: item.rel, generated: res.generated, written: dest };
    }
    if (opt.backup && !(await exists(`${src}.bak`))) await copyFile(src, `${src}.bak`);
    await writeAtomic(src, out);
    return { rel: item.rel, generated: res.generated, written: src };
  } catch (e) {
    return { rel: item.rel, generated: [], written: null, error: (e as Error).message };
  }
}
