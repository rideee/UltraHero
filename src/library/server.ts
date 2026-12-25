import type { Singer } from '../scene/vocalCue';
import type { Display, SceneHere } from '../settings';
import type { ScanFile, SongSummary } from './scan';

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
  /** Id wbudowanych utworów ukrytych przez administratora (0.4.51); wybór utworu ich nie pokazuje. */
  hiddenBuiltins?: string[];
  /** Serwer domowy: co gracz może w wyborze utworu (przełączniki w /admin, domyślnie nic). */
  players?: { songs: boolean; rescan: boolean };
}

/** Most do aplikacji Electron (`electron/preload.cjs`): okno wyboru folderu na dysku, pełny ekran okna. */
export interface DesktopBridge {
  pickFolder(): Promise<string | null>;
  clearFolder(): Promise<void>;
  getFullscreen(): boolean;
  setFullscreen(on: boolean): Promise<void>;
  /** Serwer gry w aplikacji (autor 2026-12-13): zapisany adres, adres tej strony, serwer lokalny, ostatni błąd. */
  getServer?(): {
    server: string | null; current: string; local: string; down: { server: string; error: string } | null;
    /** Od 0.5.64: wybór „skąd brać grę”, czy ta strona to gra z komputera, powód odmowy (`mismatch` w server/compat.mjs), wersje. */
    play?: 'server' | 'local'; own?: boolean; refused?: 'old' | 'api' | 'rules' | null; version?: string; serverVersion?: string | null;
  };
  /** Zmienia serwer gry (null / '' = ten komputer); przy sukcesie aplikacja przeładowuje okno. */
  setServer?(url: string | null): Promise<{ ok: boolean; error?: string }>;
  /** Skąd brać grę przy ustawionym serwerze (0.5.64); aplikacja przeładowuje okno. */
  setPlay?(from: 'server' | 'local'): Promise<void>;
  /** Scena na tym komputerze (0.5.66), wspólna z launcherem. */
  getScene?(): SceneHere;
  setScene?(scene: SceneHere): Promise<void>;
  /** Obraz na tym komputerze (0.5.71), wspólny z launcherem; tylko to, co już ktoś ustawił. */
  getDisplay?(): Partial<Display> | null;
  setDisplay?(display: Display): Promise<void>;
  /** Status w Discordzie (0.6.20): czy aplikacja ma jego numer i co teraz gra. */
  discordAvailable?(): boolean;
  setPlaying?(song: { title: string; artist: string; leftMs: number } | null): void;
  /** Zamyka aplikację (menu WYJDŹ). */
  quit?(): void;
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

/** Kto śpiewa u wykonawcy według serwera (MusicBrainz, autor 2026-12-23); null = serwer nie wie albo go nie ma. */
export async function fetchSinger(artist: string, year: string, token?: string): Promise<Singer | null> {
  try {
    const res = await fetch(`/api/singer?${new URLSearchParams({ artist, year })}`, { headers: token ? { Authorization: `Bearer ${token}` } : {} });
    if (!res.ok || !(res.headers.get('content-type') ?? '').includes('json')) return null;
    const { known, role, sings } = (await res.json()) as Singer & { known: boolean };
    return known ? { role, sings } : null;
  } catch {
    return null;
  }
}

/** `v` = data i rozmiar pliku: aplikacja po nich poznaje, że utwór na dysku jest aktualny (server/songCache.mjs). */
function fileUrl(f: { path: string; size: number; mtime: number }): string {
  return `/api/songs/file?p=${encodeURIComponent(f.path)}&v=${Math.round(f.mtime)}-${f.size}`;
}

const TRIES = 3;
/** Tyle bez ani jednego nowego bajtu = zerwane połączenie. */
const STALL_MS = 15000;

/**
 * Plik utworu z serwera z ponawianiem: po długiej sesji pojedyncze zapytanie potrafi się zerwać albo zawisnąć
 * (uśpione Wi-Fi, restart serwera), a wczytywanie utworu czekało wtedy bez końca albo wyrzucało do menu.
 */
export async function download(url: string, init: RequestInit = {}, wait = 700): Promise<Uint8Array> {
  for (let i = 1; ; i++) {
    const ctl = new AbortController();
    let timer = setTimeout(() => ctl.abort(), STALL_MS);
    let status = 0;
    try {
      const res = await fetch(url, { ...init, signal: ctl.signal });
      status = res.status;
      if (!res.ok || !res.body) return await bytes(res);
      const reader = res.body.getReader();
      const parts: Uint8Array[] = [];
      let size = 0;
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        clearTimeout(timer);
        timer = setTimeout(() => ctl.abort(), STALL_MS);
        parts.push(value);
        size += value.length;
      }
      const out = new Uint8Array(size);
      let at = 0;
      for (const p of parts) {
        out.set(p, at);
        at += p.length;
      }
      return out;
    } catch (e) {
      // Brak pliku (4xx) się nie naprawi; błąd sieci albo serwera może.
      if (i >= TRIES || (status >= 400 && status < 500)) throw e;
      await new Promise((r) => setTimeout(r, wait * i));
    } finally {
      clearTimeout(timer);
    }
  }
}

async function bytes(res: Response): Promise<Uint8Array> {
  if (!res.ok && res.status !== 206) throw new Error(`serwer: ${res.status} ${res.statusText}`);
  return new Uint8Array(await res.arrayBuffer());
}

/** Wspólny indeks biblioteki z bazy serwera (autor 2026-12-11): opisy utworów z poprzednich skanów; pusty, gdy go nie ma. */
export async function fetchServerIndex(): Promise<SongSummary[]> {
  try {
    const res = await fetch('/api/library/index', { cache: 'no-store' });
    if (!res.ok) return [];
    const { songs } = (await res.json()) as { songs?: SongSummary[] };
    return Array.isArray(songs) ? songs : [];
  } catch {
    return [];
  }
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
    read: () => download(fileUrl(f)),
    readRange: async (start, end) => {
      if (end <= start) return new Uint8Array(0);
      const data = await download(fileUrl(f), { headers: { Range: `bytes=${start}-${end - 1}` } });
      // Serwer bez Range odda cały plik: tniemy sami.
      return data.length > end - start ? data.subarray(start, end) : data;
    },
  }));
}
