import type { ScanFile } from './scan';

/**
 * Serwer gry (etap 10): serwer domowy w Dockerze albo aplikacja Electron na komputerze gracza.
 * Gdy gra jest podana przez serwer, utwory przychodzą z folderu na jego dysku (`/api/songs`),
 * a nie z File System Access API. Bez serwera (np. `npm run dev`) wszystko działa jak dotąd.
 */

export interface ServerInfo {
  app: 'ultrahero';
  version: string;
  /** home = serwer domowy (folder ustawiony w kontenerze), local = aplikacja na jednym komputerze. */
  mode: 'home' | 'local';
  /** Nazwa folderu z utworami albo null, gdy nie wybrany. */
  folder: string | null;
}

/** Most do aplikacji Electron (`electron/preload.cjs`): okno wyboru folderu na dysku, pełny ekran okna. */
export interface DesktopBridge {
  pickFolder(): Promise<string | null>;
  clearFolder(): Promise<void>;
  getFullscreen(): boolean;
  setFullscreen(on: boolean): Promise<void>;
}

export function desktopBridge(): DesktopBridge | null {
  return (window as unknown as { ultraHeroDesktop?: DesktopBridge }).ultraHeroDesktop ?? null;
}

/** Informacje o serwerze albo null, gdy gry nie podaje serwer Ultra Hero. */
export async function fetchServerInfo(): Promise<ServerInfo | null> {
  try {
    const ctl = new AbortController();
    const timer = setTimeout(() => ctl.abort(), 3000);
    const res = await fetch('/api/info', { signal: ctl.signal, cache: 'no-store' });
    clearTimeout(timer);
    if (!res.ok || !(res.headers.get('content-type') ?? '').includes('json')) return null;
    const info = (await res.json()) as ServerInfo;
    return info?.app === 'ultrahero' ? info : null;
  } catch {
    return null;
  }
}

function fileUrl(path: string): string {
  return `/api/songs/file?p=${encodeURIComponent(path)}`;
}

async function bytes(res: Response): Promise<Uint8Array> {
  if (!res.ok && res.status !== 206) throw new Error(`serwer: ${res.status} ${res.statusText}`);
  return new Uint8Array(await res.arrayBuffer());
}

/** Pliki utworów z serwera jako `ScanFile` (czytane przez HTTP, wycinki nagłówkiem Range). */
export async function serverSongFiles(): Promise<ScanFile[]> {
  const res = await fetch('/api/songs', { cache: 'no-store' });
  if (!res.ok) throw new Error(`serwer: ${res.status} ${res.statusText}`);
  const { files } = (await res.json()) as { files: { path: string; size: number; mtime: number }[] };
  return files.map((f) => ({
    path: f.path,
    size: f.size,
    lastModified: f.mtime,
    read: async () => bytes(await fetch(fileUrl(f.path))),
    readRange: async (start, end) => {
      if (end <= start) return new Uint8Array(0);
      const data = await bytes(await fetch(fileUrl(f.path), { headers: { Range: `bytes=${start}-${end - 1}` } }));
      // Serwer bez Range odda cały plik: tniemy sami.
      return data.length > end - start ? data.subarray(start, end) : data;
    },
  }));
}
