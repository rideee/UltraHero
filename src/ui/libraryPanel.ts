import { DIFFICULTIES, INSTRUMENTS } from '../formats/model';
import { audioUnsupported, type LibraryEntry } from '../library/entry';
import type { Library } from '../library/library';
import { fileToScanFile, type ScanFile } from '../library/scan';

/**
 * Tymczasowy panel biblioteki (do etapu 7, gdzie zastąpi go ekran wyboru utworu z makiety):
 * lista z wyszukiwaniem, szczegóły z okładką, powiązany folder, dodawanie plików, usuwanie.
 * Obsługa: myszka, klawiatura (↑ ↓ PgUp PgDn Enter Del Esc, pisanie = szukanie) i pad (akcje z gry).
 */

export interface PanelActions {
  play(entry: LibraryEntry): void;
  close(): void;
  importFiles(files: ScanFile[]): void;
  /** Wołane po zmianie zaznaczenia (np. podgląd). */
  message(text: string): void;
}

const ORIGIN_LABEL: Record<LibraryEntry['origin'], string> = {
  metronome: 'TEST',
  builtin: 'WBUD.',
  stored: 'ZAPIS',
  linked: 'FOLDER',
};
const INST_LABEL = { guitar: 'gitara', bass: 'bas', rhythm: 'rytm.', coop: 'co-op' } as const;
const DIFF_LETTER = { easy: 'E', medium: 'M', hard: 'H', expert: 'X' } as const;

function esc(s: string): string {
  return s.replace(/[<>&"]/g, (c) => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;' })[c]!);
}

function partsText(e: LibraryEntry): string {
  return INSTRUMENTS.filter((i) => e.parts.some((p) => p.instrument === i))
    .map((i) => `${INST_LABEL[i]} ${[...DIFFICULTIES].reverse().filter((d) => e.parts.some((p) => p.instrument === i && p.difficulty === d)).map((d) => DIFF_LETTER[d]).join('')}`)
    .join(' · ');
}

function mb(bytes: number): string {
  return bytes >= 1e9 ? `${(bytes / 1e9).toFixed(1)} GB` : `${Math.round(bytes / 1e6)} MB`;
}

export class LibraryPanel {
  private root: HTMLDivElement;
  private list: HTMLDivElement;
  private search: HTMLInputElement;
  private details: HTMLDivElement;
  private footer: HTMLDivElement;
  private fileInput: HTMLInputElement;
  private dirInput: HTMLInputElement;
  private filtered: LibraryEntry[] = [];
  private selected = 0;
  private confirmDelete: string | null = null;
  private artUrl: string | null = null;
  private artFor: string | null = null;
  private onKey = (e: KeyboardEvent) => this.key(e);
  isOpen = false;

  constructor(
    parent: HTMLElement,
    private library: Library,
    private actions: PanelActions,
  ) {
    this.root = document.createElement('div');
    this.root.className = 'library';
    this.root.innerHTML = `
      <div class="lib-head">
        <span class="lib-title">BIBLIOTEKA</span>
        <input class="lib-search" type="search" placeholder="szukaj: tytuł, wykonawca, album" spellcheck="false">
        <span class="lib-count"></span>
      </div>
      <div class="lib-body">
        <div class="lib-list"></div>
        <div class="lib-details"></div>
      </div>
      <div class="lib-footer"></div>
      <input class="lib-file" type="file" multiple hidden accept=".zip,.sng,.chart,.mid,.ini,.ogg,.opus,.mp3,.wav,.png,.jpg,.jpeg">
      <input class="lib-dir" type="file" hidden webkitdirectory>`;
    parent.appendChild(this.root);
    this.list = this.root.querySelector('.lib-list')!;
    this.search = this.root.querySelector('.lib-search')!;
    this.details = this.root.querySelector('.lib-details')!;
    this.footer = this.root.querySelector('.lib-footer')!;
    this.fileInput = this.root.querySelector('.lib-file')!;
    this.dirInput = this.root.querySelector('.lib-dir')!;
    this.root.style.display = 'none';

    this.search.addEventListener('input', () => {
      this.selected = 0;
      this.render();
    });
    this.list.addEventListener('click', (e) => {
      const row = (e.target as HTMLElement).closest<HTMLElement>('[data-i]');
      if (!row) return;
      const i = Number(row.dataset.i);
      if (i === this.selected) this.confirm();
      else this.select(i);
    });
    this.list.addEventListener('dblclick', () => this.confirm());
    this.root.addEventListener('click', (e) => {
      const btn = (e.target as HTMLElement).closest<HTMLElement>('[data-act]');
      if (btn) void this.act(btn.dataset.act!);
    });
    const onFiles = (input: HTMLInputElement) => () => {
      const files = [...(input.files ?? [])].map((f) => fileToScanFile(f, f.webkitRelativePath || f.name));
      input.value = '';
      if (files.length) this.actions.importFiles(files);
    };
    this.fileInput.addEventListener('change', onFiles(this.fileInput));
    this.dirInput.addEventListener('change', onFiles(this.dirInput));
    library.onChange = () => this.isOpen && this.render();
  }

  open(currentId?: string): void {
    this.isOpen = true;
    this.root.style.display = '';
    this.confirmDelete = null;
    this.render();
    const i = this.filtered.findIndex((e) => e.id === currentId);
    if (i >= 0) this.select(i);
    window.addEventListener('keydown', this.onKey, true);
    this.search.focus({ preventScroll: true });
  }

  close(): void {
    if (!this.isOpen) return;
    this.isOpen = false;
    this.root.style.display = 'none';
    window.removeEventListener('keydown', this.onKey, true);
    this.search.blur();
  }

  /** Nawigacja padem (akcje z warstwy wejścia). */
  move(delta: number): void {
    this.select(this.selected + delta);
  }

  confirm(): void {
    if (this.confirmDelete) return void this.act('delete-yes');
    const e = this.filtered[this.selected];
    if (e) this.actions.play(e);
  }

  back(): void {
    if (this.confirmDelete) {
      this.confirmDelete = null;
      this.render();
      return;
    }
    this.actions.close();
  }

  private key(e: KeyboardEvent): void {
    const handled = () => {
      e.preventDefault();
      e.stopImmediatePropagation();
    };
    switch (e.code) {
      case 'ArrowUp':
        handled();
        return this.move(-1);
      case 'ArrowDown':
        handled();
        return this.move(1);
      case 'PageUp':
        handled();
        return this.move(-10);
      case 'PageDown':
        handled();
        return this.move(10);
      case 'Enter':
      case 'NumpadEnter':
        handled();
        return this.confirm();
      case 'Escape':
        handled();
        return this.back();
      case 'Delete':
        handled();
        return void this.act('delete');
      case 'F3':
        return;
    }
    // Reszta klawiszy idzie do pola szukania; gra ich nie dostaje.
    if (document.activeElement !== this.search && e.key.length === 1) this.search.focus({ preventScroll: true });
    e.stopImmediatePropagation();
  }

  private select(i: number): void {
    if (this.filtered.length === 0) return;
    this.selected = Math.max(0, Math.min(this.filtered.length - 1, i));
    this.confirmDelete = null;
    this.render();
    this.list.querySelector<HTMLElement>(`[data-i="${this.selected}"]`)?.scrollIntoView({ block: 'nearest' });
  }

  private async act(act: string): Promise<void> {
    const lib = this.library;
    const entry = this.filtered[this.selected];
    try {
      switch (act) {
        case 'play':
          return this.confirm();
        case 'link':
          await lib.linkFolder();
          break;
        case 'restore':
          await lib.restoreAccess();
          break;
        case 'rescan':
          await lib.scanFolder();
          break;
        case 'unlink':
          await lib.unlinkFolder();
          break;
        case 'add-files':
          this.fileInput.click();
          break;
        case 'add-dir':
          this.dirInput.click();
          break;
        case 'errors':
          console.warn('Błędy biblioteki:', lib.lastErrors);
          this.actions.message(`Błędy (${lib.lastErrors.length}) wypisane w konsoli przeglądarki (F12).`);
          break;
        case 'delete':
          if (entry?.origin === 'stored') {
            this.confirmDelete = entry.id;
            this.render();
          }
          break;
        case 'delete-yes':
          if (this.confirmDelete) {
            const title = lib.find(this.confirmDelete)?.title ?? '';
            await lib.remove(this.confirmDelete);
            this.confirmDelete = null;
            this.actions.message(`Usunięto „${title}” z przeglądarki.`);
            this.select(this.selected);
          }
          break;
        case 'delete-no':
          this.confirmDelete = null;
          this.render();
          break;
      }
    } catch (e) {
      // Zamknięte okno wyboru folderu to nie błąd.
      if ((e as Error).name !== 'AbortError') this.actions.message(`Nie udało się: ${(e as Error).message}`);
    }
  }

  private render(): void {
    const q = this.search.value.trim().toLocaleLowerCase();
    const all = this.library.entries;
    this.filtered = q ? all.filter((e) => `${e.title} ${e.artist} ${e.album}`.toLocaleLowerCase().includes(q)) : all;
    if (this.selected >= this.filtered.length) this.selected = Math.max(0, this.filtered.length - 1);
    this.root.querySelector('.lib-count')!.textContent = `${this.filtered.length} / ${all.length}`;

    this.list.innerHTML = this.filtered
      .map(
        (e, i) =>
          `<div class="lib-row${i === this.selected ? ' sel' : ''}${audioUnsupported(e) ? ' bad' : ''}" data-i="${i}">` +
          `<span class="lib-badge o-${e.origin}">${ORIGIN_LABEL[e.origin]}</span>` +
          `<span class="lib-name">${esc(e.title)}</span><span class="lib-artist">${esc(e.artist)}</span></div>`,
      )
      .join('');
    this.renderDetails();
    this.renderFooter();
  }

  private renderDetails(): void {
    const e = this.filtered[this.selected];
    if (!e) {
      this.details.innerHTML = '<div class="lib-empty">Brak utworów. Połącz folder albo dodaj pliki.</div>';
      return;
    }
    const facts = [e.album, e.year, e.genre].filter(Boolean).map(esc).join(' · ');
    const warn = audioUnsupported(e) ? `<div class="lib-warn">Ta przeglądarka nie odtwarza: ${esc(e.audioNames.join(', '))}</div>` : '';
    const del =
      this.confirmDelete === e.id
        ? `<div class="lib-confirm">Usunąć z przeglądarki? Tego nie da się cofnąć.<br><button data-act="delete-yes">Usuń (Enter)</button> <button data-act="delete-no">Anuluj (Esc)</button></div>`
        : e.origin === 'stored'
          ? '<button data-act="delete">Usuń z przeglądarki (Del)</button>'
          : '';
    this.details.innerHTML =
      `<div class="lib-art"><img alt=""></div>` +
      `<div class="lib-d-title">${esc(e.title)}</div><div class="lib-d-artist">${esc(e.artist)}</div>` +
      (facts ? `<div class="lib-d-facts">${facts}</div>` : '') +
      (e.charter ? `<div class="lib-d-facts">chart: ${esc(e.charter)}</div>` : '') +
      `<div class="lib-d-parts">${esc(partsText(e))}</div>${warn}` +
      `<div class="lib-d-actions"><button data-act="play">Graj (Enter)</button> ${del}</div>`;
    void this.showArt(e);
  }

  private async showArt(e: LibraryEntry): Promise<void> {
    const img = this.details.querySelector<HTMLImageElement>('.lib-art img')!;
    if (this.artFor === e.id && this.artUrl) {
      img.src = this.artUrl;
      return;
    }
    this.artFor = e.id;
    if (this.artUrl) URL.revokeObjectURL(this.artUrl);
    this.artUrl = null;
    const blob = e.art ? await e.art().catch(() => null) : null;
    if (this.artFor !== e.id || !blob) return;
    this.artUrl = URL.createObjectURL(blob);
    const current = this.details.querySelector<HTMLImageElement>('.lib-art img');
    if (current) current.src = this.artUrl;
  }

  private renderFooter(): void {
    const lib = this.library;
    let folder: string;
    switch (lib.folderState) {
      case 'unsupported':
        folder = 'Stały folder z muzyką działa w Chrome i Edge. Tutaj dodaj pliki albo folder: zapiszą się w przeglądarce.';
        break;
      case 'none':
        folder = '<button data-act="link">Połącz folder z muzyką…</button> (np. Songs z Clone Hero; gra go zapamięta)';
        break;
      case 'granted':
        folder = `Folder: <b>${esc(lib.folderName ?? '')}</b> <button data-act="rescan">Skanuj ponownie</button> <button data-act="unlink">Odłącz</button>`;
        break;
      default:
        folder = `Folder: <b>${esc(lib.folderName ?? '')}</b> <button data-act="restore">Przywróć dostęp</button> <button data-act="unlink">Odłącz</button>`;
    }
    const busy = lib.busy ? `<span class="lib-busy">${esc(lib.busy)}</span>` : '';
    const errors = lib.lastErrors.length ? `<button data-act="errors" class="lib-errbtn">błędy: ${lib.lastErrors.length}</button>` : '';
    this.footer.innerHTML =
      `<div>${folder}</div>` +
      `<div><button data-act="add-files">Dodaj pliki (ZIP, .sng)…</button> <button data-act="add-dir">Dodaj folder (kopia w przeglądarce)…</button> ${busy} ${errors} <span class="lib-storage"></span></div>` +
      `<div class="lib-help">↑ ↓ wybór · Enter graj · Del usuń zapisany · pisz, żeby szukać · Esc zamknij · można też przeciągnąć pliki na okno</div>`;
    void lib.storageEstimate().then((est) => {
      const el = this.footer.querySelector('.lib-storage');
      if (el && est) el.textContent = `pamięć: ${mb(est.usage)} / ${mb(est.quota)}`;
    });
  }
}
