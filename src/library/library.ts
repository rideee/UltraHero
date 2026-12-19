import { t } from '../i18n';
import { sha1Hex } from './sha1';
import { packageFromFiles, loadSongs } from '../formats/songPackage';
import { availableParts } from '../formats/model';
import { dbAvailable, dbDelete, dbGet, dbGetAll, dbPut, dbReplaceAll } from './db';
import { entryFromPackage, metronomeEntry, type LibraryEntry, metaExtras, withGeneratedParts } from './entry';
import { folderLinkSupported, pickFolder, walkFolder, type FsDirHandle, type FsPermission } from './fsAccess';
import { desktopBridge, fetchServerIndex, fetchServerInfo, serverSongFiles, type ServerInfo } from './server';
import { FileIndex, loadArt, loadPackage, loadSongFiles, SCAN_VERSION, scanIndex, zipLookup, type ScanFile, type SongSummary } from './scan';

/**
 * Biblioteka gracza:
 * - metronom testowy i utwory wbudowane (assets/songs),
 * - utwory zapisane w przeglądarce (IndexedDB): przeciągnięte albo dodane z okna wyboru plików,
 * - powiązany folder z dysku (Chrome, Edge): skanowany przy starcie, pliki czytane prosto z dysku,
 * - albo, gdy grę podaje serwer (Docker, aplikacja Electron), folder z utworami na dysku serwera.
 */

interface StoredSong {
  id: string;
  summary: SongSummary;
  addedAt: number;
  art?: { data: Uint8Array; mime: string };
}

interface StoredFiles {
  id: string;
  files: Record<string, Uint8Array>;
  sngMeta?: Record<string, string>;
}

export type FolderState = 'none' | 'granted' | 'prompt' | 'denied' | 'unsupported';

export interface ImportResult {
  added: number;
  duplicates: number;
  errors: string[];
}

const FOLDER_KEY = 'linkedFolder';
const SERVER_SCAN_KEY = 'serverScan';

function entryFromSummary(id: string, origin: 'stored' | 'linked', s: SongSummary, load: LibraryEntry['load'], art?: LibraryEntry['art'], addedAt = s.mtime): LibraryEntry {
  const m = s.meta;
  return {
    id,
    title: m.name,
    artist: m.artist,
    album: m.album,
    year: m.year,
    genre: m.genre,
    charter: m.charter,
    origin,
    parts: withGeneratedParts(s.parts),
    audioNames: s.audio.map((a) => a.fileName),
    lyrics: !!s.lyrics,
    ...metaExtras(m),
    addedAt,
    load,
    art,
  };
}

async function sha1(parts: Uint8Array[]): Promise<string> {
  const total = parts.reduce((n, p) => n + p.length, 0);
  const all = new Uint8Array(total);
  let pos = 0;
  for (const p of parts) {
    all.set(p, pos);
    pos += p.length;
  }
  return sha1Hex(all);
}

const sortKey = (e: LibraryEntry) => `${e.artist}\u0000${e.title}`.toLocaleLowerCase();
// Metronom (utwór testowy) zawsze na końcu listy (autor: na początku od razu tykał w podglądzie).
const ORIGIN_ORDER: Record<LibraryEntry['origin'], number> = { builtin: 1, stored: 2, linked: 2, metronome: 9 };

export class Library {
  entries: LibraryEntry[] = [metronomeEntry()];
  folderName: string | null = null;
  folderState: FolderState = folderLinkSupported() ? 'none' : 'unsupported';
  /** Postęp trwającego skanu/importu (do wyświetlenia) albo null. */
  busy: string | null = null;
  /** Błędy ostatniego skanu lub importu. */
  lastErrors: string[] = [];
  /** Wołane po każdej zmianie listy lub stanu. */
  onChange?: () => void;
  /** Pliki z folderu serwera, których nie da się grać (zgłaszane administratorowi, autor 2026-12-10). */
  onServerIssues?: (issues: { path: string; message: string }[]) => void;
  /** Opisy utworów, których brakowało we wspólnym indeksie serwera (zapisuje je zalogowany profil, autor 2026-12-11). */
  onServerIndex?: (songs: SongSummary[]) => void;

  private builtin: LibraryEntry[] = [];
  private stored: LibraryEntry[] = [];
  private linked: LibraryEntry[] = [];
  private handle: FsDirHandle | null = null;
  /** Serwer gry, jeśli to on podaje grę (wtedy folder z utworami jest po jego stronie). */
  server: ServerInfo | null = null;

  /** Wczytuje utwory wbudowane, zapisane i (jeśli jest dostęp) powiązany folder. */
  async init(builtinFiles: Map<string, Uint8Array> | Promise<Map<string, Uint8Array>>): Promise<void> {
    // Wbudowane utwory (kilkanaście MB audio) dochodzą w tle: skan serwera nie czeka na nie (autor 2026-12-12).
    void Promise.resolve(builtinFiles).then((files) => {
      const { songs } = loadSongs(files);
      this.builtin = songs.map((pkg) => entryFromPackage(`builtin:${pkg.source}`, 'builtin', pkg, availableParts(pkg.chart)));
      this.rebuild();
    });
    this.server = await fetchServerInfo();
    if (this.server) this.applyServerInfo();
    if (!dbAvailable()) {
      if (this.server?.folder) await this.scanFolder();
      return;
    }
    try {
      const stored = await dbGetAll<StoredSong>('songs');
      this.stored = stored.map((s) => this.storedEntry(s));
      this.rebuild();
      if (this.server) {
        if (this.server.folder) await this.scanFolder();
        return;
      }
      const handle = await dbGet<FsDirHandle>('kv', FOLDER_KEY);
      if (handle && this.folderState !== 'unsupported') {
        this.handle = handle;
        this.folderName = handle.name;
        this.folderState = await handle.queryPermission({ mode: 'read' });
        this.changed();
        if (this.folderState === 'granted') await this.scanFolder();
      }
    } catch (e) {
      this.lastErrors = [`Biblioteka w przeglądarce niedostępna: ${(e as Error).message}`];
      this.changed();
    }
  }

  find(id: string): LibraryEntry | undefined {
    return this.entries.find((e) => e.id === id);
  }

  // --- Powiązany folder -------------------------------------------------------

  /** Okno wyboru folderu (wymaga gestu gracza). */
  async linkFolder(): Promise<void> {
    if (this.server) {
      // Aplikacja: systemowe okno wyboru folderu; serwer domowy ma folder ustawiony w kontenerze.
      const bridge = desktopBridge();
      if (!bridge || !(await bridge.pickFolder())) return;
      await this.refreshServer();
      return;
    }
    const handle = await pickFolder();
    this.handle = handle;
    this.folderName = handle.name;
    this.folderState = 'granted';
    await dbPut('kv', handle, FOLDER_KEY);
    await dbReplaceAll('scanCache', []);
    await this.scanFolder();
  }

  /** Prośba o ponowny dostęp do zapamiętanego folderu (wymaga gestu gracza). */
  async restoreAccess(): Promise<boolean> {
    if (!this.handle) return false;
    let state: FsPermission;
    try {
      state = await this.handle.requestPermission({ mode: 'read' });
    } catch {
      return false; // bez gestu przeglądarka odmawia
    }
    this.folderState = state;
    this.changed();
    if (state === 'granted') await this.scanFolder();
    return state === 'granted';
  }

  async unlinkFolder(): Promise<void> {
    if (this.server) {
      await desktopBridge()?.clearFolder();
      this.linked = [];
      await this.refreshServer();
      return;
    }
    this.handle = null;
    this.folderName = null;
    this.folderState = folderLinkSupported() ? 'none' : 'unsupported';
    this.linked = [];
    await dbDelete('kv', FOLDER_KEY);
    await dbReplaceAll('scanCache', []);
    this.rebuild();
  }

  /** Czy gracz może sam wybrać folder (przeglądarka z File System Access albo aplikacja). */
  get canPickFolder(): boolean {
    return this.server ? !!desktopBridge() : folderLinkSupported();
  }

  /** Czy wpis jest ukryty przez administratora serwera (0.4.51: wbudowane utwory i metronom; kalibracja dalej go używa). */
  isHidden(e: LibraryEntry): boolean {
    return !!this.server?.hiddenBuiltins?.includes(e.id);
  }

  private applyServerInfo(): void {
    const s = this.server!;
    this.folderName = s.folder;
    this.folderState = s.folder ? 'granted' : desktopBridge() ? 'none' : 'unsupported';
    this.changed();
  }

  private async refreshServer(): Promise<void> {
    this.server = (await fetchServerInfo()) ?? this.server;
    this.applyServerInfo();
    if (this.server?.folder) await this.scanFolder();
    else this.rebuild();
  }

  private async scanServer(): Promise<void> {
    if (this.busy) return;
    try {
      this.setBusy(t('lib.scanning'));
      // Wspólny indeks z bazy serwera (autor 2026-12-11): czytamy tylko pliki, których nikt jeszcze nie opisał.
      const [files, shared, cacheList] = await Promise.all([
        serverSongFiles(),
        fetchServerIndex(),
        dbAvailable() ? dbGet<SongSummary[]>('kv', SERVER_SCAN_KEY).catch(() => undefined) : undefined,
      ]);
      const cache = new Map((cacheList ?? []).map((s) => [s.key, s]));
      const sharedBy = new Map(shared.map((s) => [s.key, s]));
      for (const s of shared) if (s.v === SCAN_VERSION) cache.set(s.key, s);
      const index = new FileIndex(files);
      const { songs, errors, issues } = await scanIndex(index, {
        cached: (k) => cache.get(k),
        cachedZip: zipLookup(cache.values()),
        onProgress: (done, total) => done % 10 === 0 && this.setBusy(t('lib.reading', { done, total })),
      });
      if (issues.length) this.onServerIssues?.(issues);
      // Od 0.3.30 także utwory z ZIP-ów (klucz `plik.zip::folder`).
      const missing = songs.filter((s) => {
        const o = sharedBy.get(s.key);
        return !o || o.mtime !== s.mtime || o.v !== s.v;
      });
      if (missing.length) this.onServerIndex?.(missing);
      if (dbAvailable()) await dbPut('kv', songs, SERVER_SCAN_KEY).catch(() => undefined);
      this.linked = songs.map((s) =>
        entryFromSummary(`linked:${s.key}`, 'linked', s, () => loadPackage(s, index), s.art ? () => loadArt(s, index) : undefined),
      );
      this.lastErrors = errors;
    } catch (e) {
      this.lastErrors = [`Utwory z serwera niedostępne: ${(e as Error).message}`];
    } finally {
      this.busy = null;
      this.rebuild();
    }
  }

  async scanFolder(): Promise<void> {
    if (this.server) return this.scanServer();
    if (!this.handle || this.busy) return;
    try {
      this.setBusy(t('lib.scanning'));
      const files = await walkFolder(this.handle, (n) => n % 25 === 0 && this.setBusy(t('lib.scanningN', { n })));
      const cache = new Map((await dbGetAll<SongSummary>('scanCache')).map((s) => [s.key, s]));
      const index = new FileIndex(files);
      const { songs, errors } = await scanIndex(index, {
        cached: (k) => cache.get(k),
        cachedZip: zipLookup(cache.values()),
        onProgress: (done, total) => done % 10 === 0 && this.setBusy(t('lib.reading', { done, total })),
      });
      await dbReplaceAll('scanCache', songs);
      this.linked = songs.map((s) =>
        entryFromSummary(
          `linked:${s.key}`,
          'linked',
          s,
          () => loadPackage(s, index),
          s.art ? () => loadArt(s, index) : undefined,
        ),
      );
      this.lastErrors = errors;
    } catch (e) {
      this.lastErrors = [`Skan folderu nie udał się: ${(e as Error).message}`];
      // Odebrany dostęp (np. folder usunięty albo zmienione uprawnienia).
      if ((e as Error).name === 'NotAllowedError') this.folderState = 'prompt';
    } finally {
      this.busy = null;
      this.rebuild();
    }
  }

  // --- Utwory zapisane w przeglądarce ---------------------------------------------

  /** Zapisuje w przeglądarce utwory z podanych plików (przeciągniętych lub wybranych w oknie). */
  async importFiles(files: ScanFile[]): Promise<ImportResult> {
    const result: ImportResult = { added: 0, duplicates: 0, errors: [] };
    if (this.busy) return { ...result, errors: ['Trwa inny import lub skan.'] };
    try {
      this.setBusy(t('lib.searching'));
      const index = new FileIndex(files);
      const { songs, errors } = await scanIndex(index);
      result.errors.push(...errors);
      // Prośba, żeby przeglądarka nie czyściła biblioteki przy braku miejsca.
      void navigator.storage?.persist?.();
      let done = 0;
      for (const summary of songs) {
        this.setBusy(t('lib.saving', { done: ++done, total: songs.length }));
        try {
          const { files: songFiles, sngMeta } = await loadSongFiles(summary, index);
          const chartBytes = songFiles.get(summary.chartFile) ?? new Uint8Array();
          const id = `stored:${await sha1([chartBytes, new TextEncoder().encode(`${summary.meta.name}\u0000${summary.meta.artist}`)])}`;
          if (this.stored.some((e) => e.id === id)) {
            result.duplicates++;
            continue;
          }
          const artData = summary.art ? songFiles.get(summary.art) : undefined;
          const record: StoredSong = {
            id,
            summary,
            addedAt: Date.now(),
            art: artData ? { data: artData, mime: summary.art!.endsWith('png') ? 'image/png' : 'image/jpeg' } : undefined,
          };
          await dbPut('songFiles', { id, files: Object.fromEntries(songFiles), sngMeta } satisfies StoredFiles);
          await dbPut('songs', record);
          this.stored.push(this.storedEntry(record));
          result.added++;
        } catch (e) {
          result.errors.push(`${summary.meta.name}: ${(e as Error).message}`);
        }
      }
    } finally {
      this.busy = null;
      this.lastErrors = result.errors;
      this.rebuild();
    }
    return result;
  }

  /** Usuwa zapisany utwór z przeglądarki (pliki na dysku i utwory wbudowane zostają). */
  async remove(id: string): Promise<boolean> {
    const entry = this.stored.find((e) => e.id === id);
    if (!entry) return false;
    await dbDelete('songFiles', id);
    await dbDelete('songs', id);
    this.stored = this.stored.filter((e) => e !== entry);
    this.rebuild();
    return true;
  }

  /** Ile miejsca zajmują dane gry (jeśli przeglądarka podaje). */
  async storageEstimate(): Promise<{ usage: number; quota: number } | null> {
    const est = await navigator.storage?.estimate?.().catch(() => undefined);
    return est?.usage !== undefined && est.quota !== undefined ? { usage: est.usage, quota: est.quota } : null;
  }

  private storedEntry(s: StoredSong): LibraryEntry {
    return entryFromSummary(
      s.id,
      'stored',
      s.summary,
      async () => {
        const rec = await dbGet<StoredFiles>('songFiles', s.id);
        if (!rec) throw new Error('pliki utworu zniknęły z przeglądarki');
        return packageFromFiles(s.summary.meta.name, new Map(Object.entries(rec.files)), rec.sngMeta);
      },
      s.art ? async () => new Blob([s.art!.data.slice()], { type: s.art!.mime }) : undefined,
      s.addedAt,
    );
  }

  private setBusy(text: string): void {
    this.busy = text;
    this.changed();
  }

  private changed(): void {
    this.onChange?.();
  }

  private rebuild(): void {
    const others = [...this.stored, ...this.linked].sort((a, b) => sortKey(a).localeCompare(sortKey(b)));
    const metronome = this.entries.find((e) => e.origin === 'metronome') ?? metronomeEntry();
    // Zachowujemy obiekty wpisów (z wczytaną paczką), jeśli id się nie zmieniło.
    const old = new Map(this.entries.map((e) => [e.id, e]));
    // Utwory bez grywalnej partii (np. z pamięci skanu sprzed tej poprawki) pomijamy: wybór utworu potrzebuje partii.
    const next = [metronome, ...this.builtin, ...others.filter((e) => e.parts.length > 0)].map((e) => {
      const prev = old.get(e.id);
      if (prev && prev !== e && prev.pkg && e.origin !== 'builtin') {
        e.pkg = prev.pkg;
        e.stems = prev.stems;
      }
      return e;
    });
    next.sort((a, b) => ORIGIN_ORDER[a.origin] - ORIGIN_ORDER[b.origin]);
    this.entries = next;
    this.changed();
  }
}
