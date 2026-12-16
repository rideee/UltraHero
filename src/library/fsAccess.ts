import type { ScanFile } from './scan';

/**
 * File System Access API (Chrome, Edge): wybór folderu i stały dostęp do niego.
 * TypeScript nie ma jeszcze typów tego API, więc opisujemy tylko to, czego używamy.
 */

export type FsPermission = 'granted' | 'denied' | 'prompt';

export interface FsFileHandle {
  kind: 'file';
  name: string;
  getFile(): Promise<File>;
}

export interface FsDirHandle {
  kind: 'directory';
  name: string;
  values(): AsyncIterable<FsFileHandle | FsDirHandle>;
  queryPermission(opts: { mode: 'read' }): Promise<FsPermission>;
  requestPermission(opts: { mode: 'read' }): Promise<FsPermission>;
}

type Picker = (opts?: { id?: string; mode?: 'read' }) => Promise<FsDirHandle>;

function picker(): Picker | undefined {
  return (window as unknown as { showDirectoryPicker?: Picker }).showDirectoryPicker;
}

/** Czy przeglądarka pozwala powiązać folder na stałe. */
export function folderLinkSupported(): boolean {
  return typeof picker() === 'function';
}

export async function pickFolder(): Promise<FsDirHandle> {
  const pick = picker();
  if (!pick) throw new Error('Ta przeglądarka nie pozwala powiązać folderu.');
  return pick({ id: 'ultrahero-songs', mode: 'read' });
}

/** Pliki potrzebne do skanu: znaczniki czasu tylko dla chartów, .sng i .zip; audio czytane leniwie. */
const NEEDS_FILE = /^(notes\.(mid|chart)|song\.ini|.+\.(sng|zip))$/;
const RELEVANT = /^(notes\.(mid|chart)|song\.ini|album\.(png|jpe?g)|.+\.(ogg|opus|mp3|wav|webm|mp4|m4v|ogv|sng|zip))$/;

/** Przechodzi folder rekurencyjnie i zwraca pliki, które mogą należeć do utworów. */
export async function walkFolder(dir: FsDirHandle, onFolder?: (count: number) => void): Promise<ScanFile[]> {
  const out: ScanFile[] = [];
  let folders = 0;
  const walk = async (d: FsDirHandle, prefix: string): Promise<void> => {
    onFolder?.(++folders);
    const subdirs: Promise<void>[] = [];
    const files: Promise<void>[] = [];
    for await (const h of d.values()) {
      const path = prefix ? `${prefix}/${h.name}` : h.name;
      if (h.kind === 'directory') {
        subdirs.push(walk(h, path));
        continue;
      }
      const name = h.name.toLowerCase();
      if (!RELEVANT.test(name)) continue;
      if (NEEDS_FILE.test(name)) {
        files.push(h.getFile().then((f) => void out.push(fileScan(h, path, f))));
      } else {
        out.push(fileScan(h, path));
      }
    }
    await Promise.all(files);
    await Promise.all(subdirs);
  };
  await walk(dir, '');
  return out;
}

function fileScan(handle: FsFileHandle, path: string, file?: File): ScanFile {
  // Plik pobrany przy skanie mógł się od tego czasu zmienić: wtedy bierzemy świeży z uchwytu.
  const get = async () => {
    if (file) {
      try {
        await file.slice(0, 1).arrayBuffer();
        return file;
      } catch {
        file = undefined;
      }
    }
    return handle.getFile();
  };
  return {
    path,
    size: file?.size ?? 0,
    lastModified: file?.lastModified ?? 0,
    read: async () => new Uint8Array(await (await get()).arrayBuffer()),
    readRange: async (start, end) => new Uint8Array(await (await get()).slice(start, end).arrayBuffer()),
  };
}
