import { FileIndex, SCAN_VERSION, scanIndex, zipLookup, type ScanResult, type SongSummary } from './scan';
import { fetchServerIndex, serverSongFiles } from './server';

export interface ServerScan extends ScanResult {
  index: FileIndex;
  /** Opisy, których wspólny indeks na serwerze nie ma albo ma stare. */
  missing: SongSummary[];
}

/**
 * Skan folderu utworów na serwerze: czyta tylko pliki, których wspólny indeks jeszcze nie opisuje
 * (autor 2026-12-11). Używa go gra przy starcie i /admin; `fresh` czyta wszystko od nowa.
 */
export async function scanServerSongs(
  opts: { fresh?: boolean; local?: () => Promise<SongSummary[] | undefined>; onProgress?: (done: number, total: number) => void } = {},
): Promise<ServerScan> {
  const [files, shared, local] = await Promise.all([serverSongFiles(), fetchServerIndex(), opts.local?.()]);
  const cache = new Map((local ?? []).map((s) => [s.key, s]));
  for (const s of shared) if (s.v === SCAN_VERSION) cache.set(s.key, s);
  if (opts.fresh) cache.clear();
  const index = new FileIndex(files);
  const result = await scanIndex(index, { cached: (k) => cache.get(k), cachedZip: zipLookup(cache.values()), onProgress: opts.onProgress });
  const known = new Map(shared.map((s) => [s.key, s]));
  const missing = opts.fresh
    ? result.songs
    : result.songs.filter((s) => {
        const o = known.get(s.key);
        return !o || o.mtime !== s.mtime || o.v !== s.v;
      });
  return { ...result, index, missing };
}
