import { DIFFICULTIES, INSTRUMENTS } from '../formats/model';
import { audioUnsupported, difficultyLabel, hasPartStem, instrumentLabel, type LibraryEntry, type Part } from '../library/entry';
import type { Library } from '../library/library';
import { fileToScanFile, type ScanFile } from '../library/scan';
import { bestScore, scoreKey, type ScoreTable } from '../game/highScores';
import { tableLabel } from '../game/modifiers';
import type { BoardRow } from '../profiles';
import { currentDevice, iconToken, t, type TKey } from '../i18n';
import { favHeartIcon, favHeartOutline, gaugeIcon, micIcon, sortIcon, originIcon, robotIcon, stemIcon } from './icons';
import { ratingLevel } from '../game/difficulty';
import { filterCount, matchesFilter, searchSongs, type FilterContext, type Progress, type SongFilter } from '../library/songFilter';
import { filterSummary } from './filterScreen';
import { groupOf, playStats, SONG_SORTS, sortSongs, type SongGroup, type SongSort, type SortContext } from '../library/songSort';
import { keyLabel } from '../input/input';
import { esc, formatScore, formatTime, marquee, nickHtml, Screen, starsHtml, type Nav } from './screens';

/**
 * Wybór utworu (makieta `wybor-utworu`): lista z szukaniem, szczegóły z okładką, wybór instrumentu
 * i poziomu, najlepszy wynik, długość, podgląd audio; na dole powiązany folder i dodawanie plików.
 */

export interface SongSelectActions {
  play(entry: LibraryEntry, part: Part): void;
  back(): void;
  /** Zaznaczenie zatrzymało się na utworze (podgląd audio); null = brak zaznaczenia. */
  preview(entry: LibraryEntry | null): void;
  importFiles(files: ScanFile[]): void;
  message(text: string): void;
  sfx(kind: 'move' | 'confirm' | 'back' | 'error'): void;
  /** Wybrana partia zmieniła się (zapamiętanie jako domyślnej). */
  partChanged(part: Part): void;
  /** Gwiazdka przy utworze (ulubione profilu domyślnego); zwraca nowy stan. */
  toggleFavorite(id: string): boolean;
  /** Zmiana sortowania listy (zapamiętanie). */
  sortChanged(sort: SongSort): void;
  /** Zaznaczony utwór przy wyjściu z listy (pamięć ostatniego utworu profilu). */
  remember(id: string): void;
  /** Klawisze „ulubiony” z ustawień (domyślnie F4). */
  favoriteKeys(): string[];
  /** Tryb ćwiczeń (tylko solo). */
  practice(entry: LibraryEntry, part: Part): void;
  /** Czy pokazać przycisk ĆWICZ (nie w grze wieloosobowej). */
  canPractice(): boolean;
  /** Setlista (0.4.30, tylko solo): przycisk SETLISTA otwiera ją z zaznaczonym utworem do dodania. */
  setlist(entry: LibraryEntry, part: Part): void;
  /** Ekran filtrów (0.6.16). */
  filters(): void;
  /** Liczba utworów w setliście (napis na przycisku). */
  setlistCount(): number;
  /** Dorzucenie utworu do bieżącej setlisty bez wchodzenia w menu setlisty (0.4.39). */
  setlistAdd(entry: LibraryEntry, part: Part): void;
}

function mb(bytes: number): string {
  return bytes >= 1e9 ? `${(bytes / 1e9).toFixed(1)} GB` : `${Math.round(bytes / 1e6)} MB`;
}

/** Trudność utworu (0–6) jako pasek z segmentami (autor 2026-12-16: gwiazdki na liście są teraz wynikiem gracza). */
function difficultyBar(v: number | undefined): string {
  if (v === undefined || v < 0) return `<span class="ss-dbar none">?</span>`;
  const n = Math.max(0, Math.min(6, Math.round(v)));
  let seg = '';
  for (let i = 0; i < 6; i++) seg += `<i class="${i < n ? `on d${n}` : ''}"></i>`;
  return `<span class="ss-dbar">${seg}</span>`;
}

/** Dymek po najechaniu myszą (0.4.50, autor 2026-12-18): tytuł i opis w atrybutach, rysuje go `SongSelect.showTip`. */
function tipAttrs(title: string, text: string): string {
  return ` data-tip="${esc(title)}" data-tip-text="${esc(text)}"`;
}

/** Pasek trudności z pliku utworu (song.ini) z dymkiem. */
export function fileDifficulty(v: number | undefined): string {
  const known = v !== undefined && v >= 0;
  const text = known ? t('ss.diffFileText', { n: Math.max(0, Math.min(6, Math.round(v!))) }) : t('ss.diffFileNone');
  return `<span class="ss-dfile"${tipAttrs(t('ss.diffFile'), text)}>${difficultyBar(v)}</span>`;
}

/**
 * Drugi pasek (0.4.49, autor 2026-12-18): trudność z oceny gry (`chartRating` ze skanu) najtrudniejszej prawdziwej
 * partii instrumentu, na tej samej skali co song.ini; ikonka wskaźnika odróżnia go od paska z pliku utworu.
 */
export function gameDifficulty(e: LibraryEntry, instrument: string): string {
  const ratings = e.parts.filter((p) => p.instrument === instrument && !p.generated && p.rating !== undefined).map((p) => p.rating!);
  if (!ratings.length) return '';
  const best = Math.max(...ratings);
  const level = ratingLevel(best) ?? 0;
  const text = t('ss.diffGameText', { n: level, r: best.toFixed(1) });
  return `<span class="ss-dgame"${tipAttrs(t('ss.diffGame'), text)}>${gaugeIcon()}${difficultyBar(level)}</span>`;
}

/** Wynik „Ultra” na liście: 5 gwiazdek i celność ≥ 98% (ranga S). */
function isUltraBest(best: { stars: number; accuracy: number } | null): boolean {
  return !!best && best.stars >= 5 && best.accuracy >= 0.98;
}
function bestStars(best: { stars: number; accuracy: number } | null): string {
  if (!best) return '';
  return `<span class="ss-int">${starsHtml(Math.max(0, Math.min(5, best.stars)), 5, isUltraBest(best))}</span>`;
}

/** Lejek w siatce pikseli jak pozostałe ikonki listy. */
const filterIcon = (): string => '<svg class="flt-ic" viewBox="0 0 9 9" aria-hidden="true"><path d="M0 0h9v2H8v1H7v1H6v4H5v1H4V8H3V4H2V3H1V2H0z" fill="currentColor"/></svg>';
/** Menu listy: najpierw FILTRY i LOSOWY UTWÓR, potem sortowania. */
const MENU_FIRST = 2;

const PREVIEW_DELAY = 450;
/** Wysokość wiersza listy z odstępem (px sztuki): lista rysuje tylko widoczne wiersze. */
const ROW_H = 26;
/** Zapas wierszy nad i pod widocznym fragmentem. */
const OVERSCAN = 6;

/**
 * Utwór z biblioteki gracza: nie metronom, nie wbudowany i nie kopia wbudowanego (ten sam tytuł i wykonawca,
 * np. z folderu serwera). Z takich losujemy zaznaczenie przy wejściu i muzykę w menu.
 */
export function isPlayerSong(e: LibraryEntry, all: readonly LibraryEntry[]): boolean {
  if (e.origin === 'metronome' || e.origin === 'builtin') return false;
  const key = (x: LibraryEntry) => `${x.title}|${x.artist}`.toLocaleLowerCase();
  return !all.some((b) => b.origin === 'builtin' && key(b) === key(e));
}

export class SongSelect extends Screen {
  private list!: HTMLDivElement;
  private search!: HTMLInputElement;
  private details!: HTMLDivElement;
  private tip!: HTMLDivElement;
  private tipFor: HTMLElement | null = null;
  private footer!: HTMLDivElement;
  /** Ramka postępu skanu na środku ekranu (autor 2026-12-10: napis w stopce przesuwał przyciski). */
  private busyBox!: HTMLDivElement;
  private fileInput!: HTMLInputElement;
  private dirInput!: HTMLInputElement;
  private filtered: LibraryEntry[] = [];
  private selected = 0;
  /** Zaznaczony utwór po id (zostaje zaznaczony po zmianie sortowania i powrocie z gry). */
  private selectedId: string | null = null;
  private rows!: HTMLDivElement;
  private spacer!: HTMLDivElement;
  /** Ulubione profilu domyślnego (ustawia main.ts). */
  favorites: ReadonlySet<string> = new Set();
  sort: SongSort = 'artist';
  /** Filtry biblioteki (0.6.16), do zamknięcia gry. */
  filter: SongFilter = {};
  /** Menu sortowania na środku ekranu (Tab / pad X; autor 2026-12-11): podświetlona pozycja albo null = zamknięte. */
  private sortMenu: number | null = null;
  private sortBox!: HTMLDivElement;
  private confirmDelete: string | null = null;
  private artUrl: string | null = null;
  private artFor: string | null = null;
  private previewTimer = 0;
  private previewFor: string | null = null;
  /** Długości poznane z wczytanego audio (gdy song.ini ich nie podaje). */
  private lengths = new Map<string, number>();
  scores: ScoreTable = {};
  /** Rekord serwera dla partii (gdy są profile): nick i wynik najlepszego gracza. */
  recordFor: ((key: string) => Promise<BoardRow | null>) | null = null;
  /** Tabela gracza (`tableOf`, od 0.4.22): najlepszy wynik i rekord tylko z niej; null = wszystkie. */
  table: () => string | null = () => null;
  private records = new Map<string, BoardRow | null | 'loading'>();

  /** Po nowym wyniku rekordy trzeba pobrać od nowa. */
  clearRecords(): void {
    this.records.clear();
  }

  private recordHtml(key: string): string {
    if (!this.recordFor) return '';
    // Rekord zależy od tabeli gracza (zmiana trybu albo modyfikatorów = inny rekord).
    const id = `${key}#${this.table() ?? ''}`;
    const r = this.records.get(id);
    if (r === undefined) {
      this.records.set(id, 'loading');
      void this.recordFor(key)
        .catch(() => null)
        .then((row) => {
          this.records.set(id, row);
          if (this.isOpen) this.renderDetails();
        });
    }
    const value = r && r !== 'loading' ? `${nickHtml(r.nick)} · ${formatScore(r.score)} <b class="rank-${r.rank}">(${r.rank})</b>` : r === 'loading' || r === undefined ? '…' : esc(t('ss.none'));
    return `<div class="ss-stat"><span>${esc(t('ss.record'))}</span><span>${value}</span></div>`;
  }
  /** Gdzie jest zaznaczenie: lista utworów albo panel partii po prawej (instrument, poziom, GRAJ). */
  private focus: 'list' | 'details' = 'list';
  /** Wiersz w panelu partii: 0 instrument, 1 poziom, 2 GRAJ. */
  private row = 1;
  /** Preferowana partia (przenosi się między utworami). */
  instrument = 'guitar';
  difficulty = 'expert';

  constructor(
    parent: HTMLElement,
    private library: Library,
    private actions: SongSelectActions,
  ) {
    super(parent, 'songselect');
    this.build();
    library.onChange = () => this.isOpen && this.render();
  }

  /** Budowa szkieletu (także po zmianie języka). */
  private build(): void {
    this.el.innerHTML = `
      <div class="ss-head">
        <span class="ss-title"></span>
        <input class="ss-search" type="search" spellcheck="false">
        <button class="ss-filter ss-pix" data-act="filters"></button>
        <button class="ss-sort ss-pix" data-act="sort"></button>
        <span class="ss-count"></span>
      </div>
      <div class="ss-body">
        <div class="ss-list"><div class="ss-spacer"></div><div class="ss-rows"></div></div>
        <div class="ss-details"></div>
      </div>
      <div class="ss-footer"></div>
      <div class="ss-sortbox" hidden></div>
      <div class="ss-jump"></div>
      <div class="ss-tip" hidden></div>
      <div class="ss-busybox" hidden><span class="ss-busy-spin"></span><span class="ss-busy-text"></span></div>
      <input class="ss-file" type="file" multiple hidden accept=".zip,.sng,.chart,.mid,.ini,.ogg,.opus,.mp3,.wav,.png,.jpg,.jpeg">
      <input class="ss-dir" type="file" hidden webkitdirectory>`;
    this.list = this.el.querySelector('.ss-list')!;
    this.rows = this.el.querySelector('.ss-rows')!;
    this.spacer = this.el.querySelector('.ss-spacer')!;
    this.list.addEventListener('scroll', () => this.renderRows(), { passive: true });
    this.search = this.el.querySelector('.ss-search')!;
    this.details = this.el.querySelector('.ss-details')!;
    this.tip = this.el.querySelector('.ss-tip')!;
    this.details.addEventListener('mouseover', (e) => this.showTip((e.target as HTMLElement).closest<HTMLElement>('[data-tip]')));
    this.details.addEventListener('mouseleave', () => this.showTip(null));
    this.footer = this.el.querySelector('.ss-footer')!;
    this.busyBox = this.el.querySelector('.ss-busybox')!;
    this.sortBox = this.el.querySelector('.ss-sortbox')!;
    this.sortBox.addEventListener('click', (e) => {
      e.stopPropagation();
      const item = (e.target as HTMLElement).closest<HTMLElement>('[data-sort]');
      if (item) this.applyMenu(Number(item.dataset.sort));
      else this.closeSortMenu();
    });
    this.fileInput = this.el.querySelector('.ss-file')!;
    this.dirInput = this.el.querySelector('.ss-dir')!;
    this.artFor = null;

    this.search.addEventListener('input', () => {
      this.selected = 0;
      this.selectedId = null;
      this.render();
      this.schedulePreview();
    });
    this.list.addEventListener('click', (e) => {
      const row = (e.target as HTMLElement).closest<HTMLElement>('[data-i]');
      if (!row) return;
      const i = Number(row.dataset.i);
      if ((e.target as HTMLElement).closest('.ss-fav')) {
        e.stopPropagation();
        return this.toggleFavorite(this.filtered[i]);
      }
      if (i === this.selected) this.nav('confirm');
      else this.select(i);
    });
    this.el.addEventListener('click', (e) => {
      const btn = (e.target as HTMLElement).closest<HTMLElement>('[data-act]');
      if (btn) void this.act(btn.dataset.act!, btn.dataset.arg);
    });
    const onFiles = (input: HTMLInputElement) => () => {
      const files = [...(input.files ?? [])].map((f) => fileToScanFile(f, f.webkitRelativePath || f.name));
      input.value = '';
      if (files.length) this.actions.importFiles(files);
    };
    this.fileInput.addEventListener('change', onFiles(this.fileInput));
    this.dirInput.addEventListener('change', onFiles(this.dirInput));
  }

  /** Utwór, od którego zaczyna lista (ostatnio zaznaczony przez profil; ustawia main.ts). */
  preferredId: string | null = null;

  /** Otwiera ekran z ostatnio wybranym utworem (autor 2026-12-16); bez niego losowy utwór gracza. */
  open(): void {
    this.confirmDelete = null;
    this.focus = 'list';
    this.show();
    let i = this.preferredId ? this.filtered.findIndex((e) => e.id === this.preferredId) : -1;
    if (i < 0) {
      // Losowy utwór z biblioteki gracza (autor: żeby nie zaczynać zawsze od pierwszego), bez
      // metronomu i utworów wbudowanych; bez takich utworów pierwszy niebędący metronomem.
      const own = this.filtered.map((e, k) => (isPlayerSong(e, this.filtered) ? k : -1)).filter((k) => k >= 0);
      i = own.length ? own[Math.floor(Math.random() * own.length)] : this.filtered.findIndex((e) => e.origin !== 'metronome');
    }
    if (i < 0) i = 0;
    if (this.filtered.length) {
      this.select(i, true);
      // Wylosowany utwór na środku listy, nie przy krawędzi.
      this.list.scrollTop = Math.max(0, this.selected * ROW_H - (this.list.clientHeight - ROW_H) / 2);
      this.renderRows();
    }
    this.search.focus({ preventScroll: true });
    this.schedulePreview();
  }

  hide(): void {
    if (this.isOpen && this.current) this.actions.remember(this.current.id);
    super.hide();
    this.sortMenu = null;
    this.sortBox.hidden = true;
    window.clearTimeout(this.previewTimer);
    this.previewFor = null;
    this.search.blur();
  }

  relabel(): void {
    this.build();
    if (this.isOpen) this.render();
  }

  setLength(id: string, seconds: number): void {
    this.lengths.set(id, seconds);
    if (this.isOpen && this.current?.id === id) this.renderDetails();
  }

  get current(): LibraryEntry | undefined {
    return this.filtered[this.selected];
  }

  /** Partia, którą zagramy w zaznaczonym utworze (najbliższa preferowanej). */
  partFor(e: LibraryEntry): Part {
    const inst = e.parts.some((p) => p.instrument === this.instrument) ? this.instrument : e.parts[0].instrument;
    const diffs = e.parts.filter((p) => p.instrument === inst).map((p) => p.difficulty);
    const want = DIFFICULTIES.indexOf(this.difficulty as never);
    const diff = diffs.includes(this.difficulty as never)
      ? this.difficulty
      : [...diffs].sort((a, b) => Math.abs(DIFFICULTIES.indexOf(a) - want) - Math.abs(DIFFICULTIES.indexOf(b) - want))[0];
    return e.parts.find((p) => p.instrument === inst && p.difficulty === diff) ?? e.parts[0];
  }

  key(e: KeyboardEvent): boolean {
    if (this.sortMenu !== null) {
      // Otwarte menu sortowania: tylko nawigacja (pisanie nie trafia do szukania).
      if (e.key.length === 1 || e.code === 'Home' || e.code === 'End') {
        e.preventDefault();
        if (e.code === 'Home' || e.code === 'End') this.moveSortMenu(e.code === 'Home' ? -99 : 99);
        return true;
      }
      return false;
    }
    if (this.actions.favoriteKeys().includes(e.code) && !this.confirmDelete) {
      e.preventDefault();
      if (!e.repeat && this.focus === 'list') this.toggleFavorite(this.current);
      return true;
    }
    // Home / End: początek i koniec listy (autor 2026-12-11), także gdy pole szukania ma fokus.
    if ((e.code === 'Home' || e.code === 'End') && this.focus === 'list' && !this.confirmDelete) {
      e.preventDefault();
      this.select(e.code === 'Home' ? 0 : this.filtered.length - 1);
      return true;
    }
    // Pisanie trafia do pola szukania (litery, cyfry, Backspace); nawigację mapuje wywołujący.
    // Backspace przy pustym szukaniu to „wróć” (pole szukania ma fokus zawsze, więc nie może tego blokować).
    if ((e.code === 'Backspace' && this.search.value) || (e.key.length === 1 && !e.ctrlKey && !e.metaKey && !e.altKey)) {
      if (document.activeElement !== this.search) this.search.focus({ preventScroll: true });
      if (this.focus !== 'list') {
        this.focus = 'list';
        this.render();
      }
      return true;
    }
    return false;
  }

  nav(n: Nav): void {
    if (this.confirmDelete) {
      if (n === 'confirm') void this.act('delete-yes');
      else if (n === 'back') {
        this.confirmDelete = null;
        this.actions.sfx('back');
        this.render();
      }
      return;
    }
    if (this.sortMenu !== null) return this.navSortMenu(n);
    if (n === 'fav') return this.focus === 'list' ? this.toggleFavorite(this.current) : undefined;
    if (this.focus === 'details') return this.navDetails(n);
    switch (n) {
      case 'up':
      case 'down':
      case 'pageUp':
      case 'pageDown':
        // Przewijanie listy jest ciche: słychać tylko zmieniający się podgląd muzyki.
        // PgUp / PgDn (pad: pomarańczowy / LB + strum) skaczą między grupami (litery, okresy; autor 2026-12-16).
        if (n === 'pageUp' || n === 'pageDown') return this.jumpGroup(n === 'pageUp' ? -1 : 1);
        this.select(this.selected + (n === 'up' ? -1 : 1));
        return;
      case 'alt':
        // Tab / pad X na liście: menu sortowania (autor 2026-12-11); instrument zmienia się w panelu partii.
        return this.openSortMenu();
      case 'del':
        return void this.act('delete');
      case 'right':
      case 'confirm': {
        // Pierwszy Enter wybiera utwór: zaznaczenie przechodzi na panel partii.
        const e = this.current;
        if (!e || audioUnsupported(e)) return this.actions.sfx('error');
        this.actions.sfx('confirm');
        this.focus = 'details';
        this.row = 1;
        this.render();
        return;
      }
      case 'left':
        return;
      case 'back':
        if (this.search.value) {
          this.search.value = '';
          this.selected = 0;
          this.selectedId = null;
          this.render();
          this.schedulePreview();
          return;
        }
        this.actions.sfx('back');
        this.actions.back();
        return;
    }
  }

  /** Nawigacja w panelu partii: ↑ ↓ wiersz, ← → zmiana, Enter gra, Wróć wraca do listy. */
  private navDetails(n: Nav): void {
    switch (n) {
      case 'up':
      case 'down': {
        // Wiersz przycisków (GRAJ, ĆWICZ, SETLISTA) to jeden wiersz: ↑ z niego wraca do poziomu.
        const next = this.row >= 2 ? (n === 'up' ? 1 : this.row) : Math.max(0, Math.min(2, this.row + (n === 'up' ? -1 : 1)));
        if (next === this.row) return;
        this.row = next;
        this.actions.sfx('move');
        return this.renderDetails();
      }
      case 'left':
      case 'right': {
        const step = n === 'left' ? -1 : 1;
        if (this.row === 0) return this.changeInstrument(step);
        if (this.row === 1) return this.changeDifficulty(step);
        // GRAJ, ĆWICZ i SETLISTA stoją obok siebie: ← → przechodzi między nimi.
        const rows = this.buttonRows();
        const at = rows.indexOf(this.row);
        const next = at < 0 ? this.row : rows[Math.max(0, Math.min(rows.length - 1, at + step))]!;
        if (next !== this.row) {
          this.row = next;
          this.actions.sfx('move');
          this.renderDetails();
        }
        return;
      }
      case 'alt':
        return this.changeInstrument(1);
      // Poziom jednym przyciskiem, w kółko (autor 2026-12-16: na gitarze krzyżak jest niewygodny): żółty / Y / Del.
      case 'del':
        return this.changeDifficulty(1, true);
      case 'confirm':
        // Enter na partii albo poziomie nie zaczyna gry (autor 2026-12-17, 0.4.32): przenosi na GRAJ.
        if (this.row < 2) {
          this.row = 2;
          this.actions.sfx('move');
          return this.renderDetails();
        }
        return this.row === 4 ? this.setlist() : this.row === 3 ? this.practice() : this.play();
      case 'back':
        this.focus = 'list';
        this.actions.sfx('back');
        this.render();
        return;
    }
  }

  /** Przyciski panelu w rzędzie: 2 = GRAJ, 3 = ĆWICZ (tylko solo), 4 = SETLISTA (solo i wielu graczy, 0.4.42). */
  private buttonRows(): number[] {
    return this.actions.canPractice() ? [2, 3, 4] : [2, 4];
  }
  private maxRow(): number {
    return 4;
  }

  private setlist(): void {
    const e = this.current;
    if (!e) return this.actions.sfx('error');
    this.actions.sfx('confirm');
    this.actions.setlist(e, this.partFor(e));
  }

  /** Insert / RB / pomarańczowy + zielony: zaznaczony utwór (z wybraną partią) na koniec setlisty. */
  quickSetlist(): void {
    const e = this.current;
    if (this.confirmDelete || this.sortMenu !== null || !e) return this.actions.sfx('error');
    this.actions.setlistAdd(e, this.partFor(e));
    this.render();
  }

  private practice(): void {
    const e = this.current;
    if (!e || audioUnsupported(e) || !this.actions.canPractice()) return this.actions.sfx('error');
    this.actions.sfx('confirm');
    this.actions.practice(e, this.partFor(e));
  }

  private play(): void {
    const e = this.current;
    if (!e || audioUnsupported(e)) return this.actions.sfx('error');
    this.actions.sfx('confirm');
    this.actions.play(e, this.partFor(e));
  }

  private changeDifficulty(step: number, wrap = false): void {
    const e = this.current;
    if (!e) return;
    const part = this.partFor(e);
    const diffs = DIFFICULTIES.filter((d) => e.parts.some((p) => p.instrument === part.instrument && p.difficulty === d));
    let i = diffs.indexOf(part.difficulty) + step;
    if (wrap && diffs.length > 1) i = (i + diffs.length) % diffs.length;
    if (i < 0 || i >= diffs.length) return this.actions.sfx('error');
    this.difficulty = diffs[i];
    this.instrument = part.instrument;
    this.actions.sfx('move');
    this.actions.partChanged(this.partFor(e));
    this.renderDetails();
  }

  private changeInstrument(step: number): void {
    const e = this.current;
    if (!e) return;
    const insts = INSTRUMENTS.filter((i) => e.parts.some((p) => p.instrument === i));
    if (insts.length < 2) return this.actions.sfx('error');
    const part = this.partFor(e);
    this.instrument = insts[(insts.indexOf(part.instrument) + step + insts.length) % insts.length];
    this.actions.sfx('move');
    this.actions.partChanged(this.partFor(e));
    this.render();
  }

  private select(i: number, silent = false): void {
    if (this.filtered.length === 0) return;
    const next = Math.max(0, Math.min(this.filtered.length - 1, i));
    if (next === this.selected && !silent) return;
    this.selected = next;
    this.selectedId = this.filtered[next]?.id ?? null;
    this.confirmDelete = null;
    this.focus = 'list';
    this.scrollToSelected();
    // Bez ponownego sortowania całej listy: przy tysiącach utworów strzałki zostają płynne.
    this.el.querySelector('.ss-count')!.textContent = `${this.selected + 1} / ${this.filtered.length}`;
    this.renderRows();
    this.renderDetails();
    this.renderFooter();
    this.schedulePreview();
  }

  /** Przewija listę tak, żeby zaznaczony wiersz był widoczny (bez scrollIntoView: wierszy poza ekranem nie ma). */
  private scrollToSelected(): void {
    const top = this.selected * ROW_H;
    const h = this.list.clientHeight || ROW_H * 10;
    if (top < this.list.scrollTop) this.list.scrollTop = top;
    else if (top + ROW_H > this.list.scrollTop + h) this.list.scrollTop = top + ROW_H - h + 4;
  }

  /** Grupy wierszy (równoległe do `filtered`). */
  private groups: SongGroup[] = [];

  private groupLabel(g: SongGroup): string {
    return g.textKey ? t(g.textKey as TKey, { n: g.label }) : g.label;
  }

  /** Skok do następnej / poprzedniej grupy (początku bieżącej, gdy zaznaczenie jest w jej środku). */
  private jumpGroup(dir: 1 | -1): void {
    const gs = this.groups;
    if (!gs.length) return;
    const key = (i: number) => gs[i]?.key;
    let i = this.selected;
    if (dir > 0) {
      while (i < gs.length - 1 && key(i) === key(this.selected)) i++;
      if (key(i) === key(this.selected)) i = gs.length - 1;
    } else {
      // Na początku grupy: do początku poprzedniej; w środku: do początku bieżącej.
      if (i > 0 && key(i - 1) === key(i)) {
        while (i > 0 && key(i - 1) === key(this.selected)) i--;
      } else if (i > 0) {
        i--;
        while (i > 0 && key(i - 1) === key(i)) i--;
      }
    }
    if (i === this.selected) return;
    this.select(i);
    // Zaznaczenie na górze listy: widać całą grupę.
    this.list.scrollTop = Math.max(0, i * ROW_H - 2);
    this.renderRows();
    const flash = this.el.querySelector<HTMLElement>('.ss-jump')!;
    flash.textContent = this.groupLabel(gs[i]);
    flash.classList.remove('show');
    void flash.offsetWidth;
    flash.classList.add('show');
  }

  private toggleFavorite(e: LibraryEntry | undefined): void {
    if (!e || e.origin === 'metronome') return this.actions.sfx('error');
    const on = this.actions.toggleFavorite(e.id);
    const fav = new Set(this.favorites);
    if (on) fav.add(e.id);
    else fav.delete(e.id);
    this.favorites = fav;
    this.actions.sfx(on ? 'confirm' : 'back');
    this.render();
    this.schedulePreview();
  }

  private openSortMenu(): void {
    this.showTip(null);
    if (this.confirmDelete) return;
    this.sortMenu = MENU_FIRST + SONG_SORTS.indexOf(this.sort);
    this.actions.sfx('confirm');
    this.renderSortMenu();
  }

  /** Dymek nad elementem z `data-tip` (pozycja w pikselach warstwy UI, nad paskiem; przy krawędzi przesuwany). */
  private showTip(el: HTMLElement | null): void {
    if (this.sortMenu !== null || el === this.tipFor) return;
    this.tipFor = el;
    if (!el) {
      this.tip.hidden = true;
      return;
    }
    this.tip.innerHTML = `<b>${esc(el.dataset.tip ?? '')}</b><span>${esc(el.dataset.tipText ?? '')}</span>`;
    this.tip.hidden = false;
    const root = this.el.getBoundingClientRect();
    const scale = root.width / this.el.offsetWidth || 1;
    const r = el.getBoundingClientRect();
    const w = this.tip.offsetWidth;
    const h = this.tip.offsetHeight;
    const cx = (r.left + r.width / 2 - root.left) / scale;
    const left = Math.max(4, Math.min(this.el.offsetWidth - w - 4, cx - w / 2));
    let top = (r.top - root.top) / scale - h - 4;
    if (top < 4) top = (r.bottom - root.top) / scale + 4;
    this.tip.style.left = `${left}px`;
    this.tip.style.top = `${top}px`;
  }

  private closeSortMenu(): void {
    this.sortMenu = null;
    this.actions.sfx('back');
    this.renderSortMenu();
  }

  private moveSortMenu(step: number): void {
    if (this.sortMenu === null) return;
    const next = Math.max(0, Math.min(MENU_FIRST + SONG_SORTS.length - 1, this.sortMenu + step));
    if (next === this.sortMenu) return;
    this.sortMenu = next;
    this.actions.sfx('move');
    this.renderSortMenu();
  }

  private navSortMenu(n: Nav): void {
    switch (n) {
      case 'up':
      case 'down':
        return this.moveSortMenu(n === 'up' ? -1 : 1);
      case 'pageUp':
      case 'pageDown':
        return this.moveSortMenu(n === 'pageUp' ? -99 : 99);
      case 'confirm':
      case 'right':
        return this.applyMenu(this.sortMenu!);
      case 'back':
      case 'alt':
      case 'left':
        return this.closeSortMenu();
    }
  }

  /** Pozycja menu listy: filtry, losowy utwór albo sortowanie. */
  private applyMenu(i: number): void {
    if (i >= MENU_FIRST) return this.applySort(SONG_SORTS[i - MENU_FIRST]);
    this.sortMenu = null;
    this.renderSortMenu();
    if (i === 0) this.actions.filters();
    else this.random();
  }

  /** Losowy utwór z tego, co zostało po szukaniu i filtrach. */
  random(): void {
    const pool = this.filtered.map((e, i) => (e.origin !== 'metronome' && i !== this.selected && !audioUnsupported(e) ? i : -1)).filter((i) => i >= 0);
    if (!pool.length) return this.actions.sfx('error');
    this.actions.sfx('confirm');
    this.select(pool[Math.floor(Math.random() * pool.length)], true);
    this.list.scrollTop = Math.max(0, this.selected * ROW_H - (this.list.clientHeight - ROW_H) / 2);
    this.renderRows();
  }

  setFilter(f: SongFilter): void {
    this.filter = f;
    this.selected = 0;
    if (this.isOpen) this.render();
  }

  /** Najlepszy wynik w partii, którą gracz by zagrał, z jego tabeli. */
  private bestOf(e: LibraryEntry) {
    const p = this.partFor(e);
    return { list: this.scores[scoreKey(e.id, p.instrument, p.difficulty)]?.scores ?? [], best: bestScore(this.scores, scoreKey(e.id, p.instrument, p.difficulty), this.table()) };
  }

  /** Zapisane setlisty gracza, do filtra „Moje setlisty”. */
  lists: () => ReadonlyMap<string, ReadonlySet<string>> = () => new Map();

  filterContext(): FilterContext {
    return {
      lists: this.lists(),
      favorites: this.favorites,
      instrument: (e) => this.partFor(e).instrument,
      progress: (e) => {
        const { list, best } = this.bestOf(e);
        const out: Progress[] = [];
        if (!best) out.push('unplayed');
        else {
          if (best.stars < 5) out.push('under5');
          if (!isUltraBest(best)) out.push('noblue');
          if (!list.some((r) => r.feats?.fc)) out.push('nofc');
        }
        return out;
      },
    };
  }

  /** Utwory do filtrowania: bez ukrytych i metronomu. */
  filterSongs(): LibraryEntry[] {
    return this.library.entries.filter((e) => !this.library.isHidden(e) && e.origin !== 'metronome' && e.parts.length > 0);
  }

  /** Nowe sortowanie: lista od góry (autor 2026-12-11), zaznaczony pierwszy utwór. */
  private applySort(sort: SongSort): void {
    this.sortMenu = null;
    this.renderSortMenu();
    this.sort = sort;
    this.actions.sortChanged(sort);
    this.actions.sfx('confirm');
    this.selectedId = null;
    this.selected = 0;
    this.list.scrollTop = 0;
    this.render();
    this.schedulePreview();
  }

  private renderSortMenu(): void {
    this.sortBox.hidden = this.sortMenu === null;
    if (this.sortMenu === null) return;
    const items = SONG_SORTS.map(
      (s, i) =>
        `<div class="ss-sortitem${i + MENU_FIRST === this.sortMenu ? ' on' : ''}${s === this.sort ? ' cur' : ''}" data-sort="${i + MENU_FIRST}">` +
        `<span class="ss-sortmark">${s === 'favorites' ? favHeartIcon() : ''}</span>${esc(t(`ss.sort.${s}` as TKey))}</div>`,
    ).join('');
    const n = filterCount(this.filter);
    const extra = [t('ss.filters') + (n ? ` (${n})` : ''), t('ss.random')]
      .map((s, i) => `<div class="ss-sortitem${i === this.sortMenu ? ' on' : ''}" data-sort="${i}"><span class="ss-sortmark">${i ? '⚄' : filterIcon()}</span>${esc(s)}</div>`)
      .join('');
    this.sortBox.innerHTML = `${extra}<div class="ss-sorttitle ss-sortsplit">${esc(t('ss.sortTitle'))}</div>${items}<div class="ss-sorthint">${esc(t('ss.sortMenuHint'))}</div>`;
  }

  /** Nazwa klawisza „ulubiony” do podpowiedzi (pad: View). */
  private favKeyName(): string {
    if (currentDevice() !== 'keyboard') return iconToken('view');
    const k = this.actions.favoriteKeys()[0];
    return k ? keyLabel(k) : '—';
  }

  private schedulePreview(): void {
    window.clearTimeout(this.previewTimer);
    const e = this.current ?? null;
    if ((e?.id ?? null) === this.previewFor) return;
    this.previewTimer = window.setTimeout(() => {
      this.previewFor = e?.id ?? null;
      this.actions.preview(e);
    }, PREVIEW_DELAY);
  }

  private async act(act: string, arg?: string): Promise<void> {
    const lib = this.library;
    const entry = this.current;
    try {
      switch (act) {
        case 'play':
          return this.play();
        case 'practice':
          return this.practice();
        case 'setlist':
          return this.setlist();
        case 'filters':
          return this.actions.filters();
        case 'sort':
          return this.openSortMenu();
        case 'inst':
          if (arg && entry) {
            this.instrument = arg;
            this.focus = 'details';
            this.row = 0;
            this.actions.partChanged(this.partFor(entry));
            this.render();
          }
          return;
        case 'diff':
          if (arg && entry) {
            this.difficulty = arg;
            this.focus = 'details';
            this.row = 1;
            this.instrument = this.partFor(entry).instrument;
            this.actions.partChanged(this.partFor(entry));
            this.render();
          }
          return;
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
          this.actions.message(t('lib.errorsLogged', { n: lib.lastErrors.length }));
          break;
        case 'delete':
          if (entry?.origin === 'stored') {
            this.confirmDelete = entry.id;
            this.render();
          } else this.actions.sfx('error');
          break;
        case 'delete-yes':
          if (this.confirmDelete) {
            const title = lib.find(this.confirmDelete)?.title ?? '';
            await lib.remove(this.confirmDelete);
            this.confirmDelete = null;
            this.actions.message(t('lib.deleted', { title }));
            this.select(this.selected, true);
          }
          break;
        case 'delete-no':
          this.confirmDelete = null;
          this.render();
          break;
      }
    } catch (e) {
      // Zamknięte okno wyboru folderu to nie błąd.
      if ((e as Error).name !== 'AbortError') this.actions.message(t('lib.failed', { msg: (e as Error).message }));
    }
  }

  render(): void {
    this.el.querySelector('.ss-title')!.textContent = t('ss.title');
    this.search.placeholder = t('ss.search');
    const q = this.search.value.trim();
    const all = this.library.entries.filter((e) => !this.library.isHidden(e));
    const filters = filterCount(this.filter);
    const fctx = this.filterContext();
    // Metronom nie pasuje do żadnego filtra, więc znika z przefiltrowanej listy.
    const kept = filters ? all.filter((e) => e.origin !== 'metronome' && matchesFilter(e, this.filter, fctx)) : all;
    const found = q ? searchSongs(kept, q) : kept;
    const ctx: SortContext = {
      favorites: this.favorites,
      stats: this.sort === 'recent' || this.sort === 'most' ? playStats(this.scores) : new Map(),
      difficulty: (e) => e.intensity[this.partFor(e).instrument] ?? -1,
      stars: (e) => this.bestOf(e).best?.stars ?? -1,
    };
    this.filtered = sortSongs(found, this.sort, ctx);
    const now = Date.now();
    this.groups = this.filtered.map((e) => groupOf(e, this.sort, ctx, now));
    // Zaznaczenie idzie za utworem (zmiana sortowania, powrót z gry); po wyszukiwaniu zostaje pozycja.
    const keep = this.selectedId ? this.filtered.findIndex((e) => e.id === this.selectedId) : -1;
    if (keep >= 0) this.selected = keep;
    if (this.selected >= this.filtered.length) this.selected = Math.max(0, this.filtered.length - 1);
    this.selectedId = this.filtered[this.selected]?.id ?? null;
    this.el.querySelector('.ss-count')!.textContent = `${this.filtered.length ? this.selected + 1 : 0} / ${this.filtered.length}`;
    const sortBtn = this.el.querySelector<HTMLElement>('.ss-sort')!;
    sortBtn.innerHTML = `<span class="ss-sortmark">${this.sort === 'favorites' ? favHeartIcon() : sortIcon()}</span><span class="ss-sortname">${esc(t(`ss.sort.${this.sort}` as TKey))}</span>`;
    sortBtn.title = t('ss.sortHint');
    const filterBtn = this.el.querySelector<HTMLElement>('.ss-filter')!;
    filterBtn.innerHTML = `${filterIcon()}<span>${esc(t('ss.filters'))}</span>${filters ? `<b>${filters}</b>` : ''}`;
    filterBtn.classList.toggle('on', filters > 0);
    filterBtn.title = filters ? filterSummary(this.filter) : t('ss.filters');

    this.spacer.style.height = `${this.filtered.length * ROW_H + 4}px`;
    this.renderRows();
    if (!this.filtered.length) {
      this.rows.innerHTML = `<div class="ss-empty">${esc(t(filters ? 'ss.noFilter' : this.sort === 'favorites' && !q ? 'ss.noFavorites' : all.length ? 'ss.noMatch' : 'ss.empty', { fav: this.favKeyName() }))}</div>`;
    }
    this.renderDetails();
    this.renderFooter();
  }

  /** Rysuje tylko wiersze w widocznym fragmencie listy (płynnie przy tysiącach utworów). */
  private renderRows(): void {
    if (!this.filtered.length) return;
    const h = this.list.clientHeight || ROW_H * 12;
    const first = Math.max(0, Math.floor(this.list.scrollTop / ROW_H) - OVERSCAN);
    const last = Math.min(this.filtered.length, Math.ceil((this.list.scrollTop + h) / ROW_H) + OVERSCAN);
    let html = '';
    for (let i = first; i < last; i++) {
      const e = this.filtered[i];
      const g = this.groups[i];
      const start = !!g && (i === 0 || this.groups[i - 1]?.key !== g.key);
      const part = this.partFor(e);
      const best = bestScore(this.scores, scoreKey(e.id, part.instrument, part.difficulty), this.table());
      const fav = this.favorites.has(e.id);
      html +=
        // Utwór z wynikiem Ultra (autor 2026-12-16, 0.3.40): niebieska ramka i niebieskie S jak gwiazdki.
        `<div class="ss-row${i === this.selected ? ' sel' : ''}${isUltraBest(best) ? ' ultra' : ''}${audioUnsupported(e) ? ' bad' : ''}${start ? ' grp-start' : ''}" data-i="${i}" style="top:${i * ROW_H + 2}px">` +
        (start ? `<span class="ss-grp">${esc(this.groupLabel(g))}</span>` : '') +
        `<span class="ss-icon" title="${esc(t(`origin.${e.origin}` as TKey))}">${originIcon(e.origin)}</span>` +
        `<span class="ss-name"><span class="mq"><span class="mq-in">${esc(e.title)}</span></span><small>${esc(e.artist)}</small></span>` +
        // Stałe miejsca (autor 2026-12-11): serduszko, ranga, trudność (gwiazdki do prawej); nic się nie przesuwa, gdy czegoś brakuje.
        `<span class="ss-meta"><span class="ss-fav" title="${esc(t(fav ? 'ss.favOff' : 'ss.favOn'))}">${fav ? favHeartIcon() : favHeartOutline()}</span>` +
        // Bez wyniku (autor 2026-12-16) zostaje samo serduszko przy prawej krawędzi, bez pustych kolumn.
        (best ? `<span class="ss-rank rank-${best.rank}">${best.rank}</span><span class="ss-intslot">${bestStars(best)}</span>` : '') +
        `</span></div>`;
    }
    this.rows.innerHTML = html;
    marquee(this.rows);
  }

  private renderDetails(): void {
    const e = this.current;
    if (!e) {
      this.details.innerHTML = '';
      return;
    }
    const part = this.partFor(e);
    const insts = INSTRUMENTS.filter((i) => e.parts.some((p) => p.instrument === i));
    if (this.row > this.maxRow() || (this.row >= 2 && !this.buttonRows().includes(this.row))) this.row = 2;
    const on = (r: number) => (this.focus === 'details' && this.row === r ? ' on' : '');
    this.el.classList.toggle('focus-details', this.focus === 'details');
    const instTabs = insts
      .map((i) => `<button class="ss-tab${i === part.instrument ? ' on' : ''}" data-act="inst" data-arg="${i}"${hasPartStem(e, i) ? ` title="${esc(t('ss.stem'))}"` : ''}>${hasPartStem(e, i) ? stemIcon() : ''}${esc(instrumentLabel(i))}</button>`)
      .join('');
    const diffs = DIFFICULTIES.map((d) => {
      const p = e.parts.find((p) => p.instrument === part.instrument && p.difficulty === d);
      // Robot = poziom wygenerowany przez grę z trudniejszego (nie ma go w pliku utworu).
      const robot = p?.generated ? robotIcon() : '';
      const tip = p?.generated ? ` title="${esc(t('ss.generated'))}"` : '';
      return `<button class="ss-diff d-${d}${d === part.difficulty ? ' on' : ''}${p?.generated ? ' gen' : ''}"${tip} ${p ? `data-act="diff" data-arg="${d}"` : 'disabled'}>${robot}${esc(difficultyLabel(d))}</button>`;
    }).join('');
    const best = bestScore(this.scores, scoreKey(e.id, part.instrument, part.difficulty), this.table());
    const len = e.lengthMs ? e.lengthMs / 1000 : this.lengths.get(e.id);
    const facts = [e.album, e.year, e.genre].filter(Boolean).map(esc).join(' · ');
    const warn = audioUnsupported(e) ? `<div class="ss-warn">${esc(t('ss.unsupported', { files: e.audioNames.join(', ') }))}</div>` : '';
    const del =
      this.confirmDelete === e.id
        ? `<div class="ss-confirm">${esc(t('lib.deleteConfirm', { title: e.title }))}<br><button data-act="delete-yes">${esc(t('lib.delete'))}</button> <button data-act="delete-no">${esc(t('lib.cancel'))}</button></div>`
        : '';
    // Przerysowany panel = stary element dymka zniknął (dymek wróci przy ruchu myszą).
    this.showTip(null);
    this.details.innerHTML =
      `<div class="ss-d-title mq"><span class="mq-in">${esc(e.title)}</span></div><div class="ss-d-artist">${esc(e.artist)}${e.lyrics ? `<span class="ss-kar" title="${esc(t('ss.karaoke'))}">${micIcon()}</span>` : ''}</div>` +
      `<div class="ss-d-mid"><div class="ss-art"><img alt=""></div><div class="ss-d-side">` +
      `<div class="ss-pick${on(0)}"><div class="ss-label">${esc(t('ss.part'))}</div><div class="ss-tabs">${instTabs}</div></div>` +
      `<div class="ss-pick${on(1)}"><div class="ss-label">${esc(t('ss.difficulty'))} ${fileDifficulty(e.intensity[part.instrument])}${gameDifficulty(e, part.instrument)}</div><div class="ss-diffs">${diffs}</div></div>` +
      `<div class="ss-playrow"><button class="ss-play${on(2)}" data-act="play">${esc(t('ss.play'))}</button>` +
      (this.actions.canPractice() ? `<button class="ss-play ss-practice${on(3)}" data-act="practice">${esc(t('ss.practice'))}</button>` : '') +
      `<button class="ss-play ss-practice ss-setlist${on(4)}" data-act="setlist" title="${esc(t('sl.title'))}">${esc(t('ss.setlist', { n: this.actions.setlistCount() }))}</button>` +
      `</div>` +
      `</div></div>` +
      // Statystyki i informacje przewijają się, gdy się nie mieszczą (autor 2026-12-11): tytuł i wyjaśnienia stoją.
      `<div class="ss-scroll">` +
      (this.table() ? `<div class="ss-stat"><span>${esc(t('tbl.label'))}</span><span>${esc(tableLabel(this.table()!, t as (k: string) => string))}</span></div>` : '') +
      `<div class="ss-stat"><span>${esc(t('ss.best'))}</span><span>${best ? `${formatScore(best.score)} <b class="rank-${best.rank}">(${best.rank})</b>` : esc(t('ss.none'))}</span></div>` +
      this.recordHtml(scoreKey(e.id, part.instrument, part.difficulty)) +
      `<div class="ss-stat"><span>${esc(t('ss.length'))}</span><span>${len ? formatTime(len) : esc(t('ss.none'))}</span></div>` +
      (facts ? `<div class="ss-facts">${facts}</div>` : '') +
      (e.charter ? `<div class="ss-facts">${esc(t('ss.charter', { name: e.charter }))}</div>` : '') +
      warn +
      `</div>` +
      // Wyjaśnienia znaczków na samym dole panelu (autor 2026-12-11): poziom z gry i osobna ścieżka partii.
      (part.generated || e.lyrics || insts.some((i) => hasPartStem(e, i))
        ? `<div class="ss-notes">${part.generated ? `<div class="ss-gen-note">${robotIcon()}${esc(t('ss.generated'))}</div>` : ''}` +
          `${insts.some((i) => hasPartStem(e, i)) ? `<div class="ss-gen-note ss-stem-note">${stemIcon()}${esc(t('ss.stem'))}</div>` : ''}` +
          `${e.lyrics ? `<div class="ss-gen-note ss-kar-note">${micIcon()}${esc(t('ss.karaoke'))}</div>` : ''}</div>`
        : '') +
      del;
    marquee(this.details);
    void this.showArt(e);
  }

  private async showArt(e: LibraryEntry): Promise<void> {
    const img = this.details.querySelector<HTMLImageElement>('.ss-art img')!;
    if (this.artFor === e.id) {
      if (this.artUrl) img.src = this.artUrl;
      return;
    }
    this.artFor = e.id;
    if (this.artUrl) URL.revokeObjectURL(this.artUrl);
    this.artUrl = null;
    const blob = e.art ? await e.art().catch(() => null) : null;
    if (this.artFor !== e.id || !blob) return;
    this.artUrl = URL.createObjectURL(blob);
    const current = this.details.querySelector<HTMLImageElement>('.ss-art img');
    if (current) current.src = this.artUrl;
  }

  private renderFooter(): void {
    const lib = this.library;
    let folder: string;
    const home = lib.server?.mode === 'home';
    // Serwer, na którym biblioteką zajmuje się administrator (0.5.63): bez wiersza o pamięci i pochodzeniu utworu.
    const plain = home && !lib.canAdd && !lib.canRescan;
    switch (lib.folderState) {
      case 'unsupported':
        if (home) {
          folder = esc(t(plain ? 'lib.serverNoSongs' : 'lib.serverNoFolder'));
          break;
        }
        folder = esc(t('lib.unsupported'));
        break;
      case 'none':
        folder = `<button data-act="link">${esc(t('lib.link'))}</button> ${esc(t('lib.linkHint'))}`;
        break;
      case 'granted':
        // Serwer domowy: skąd jest zaznaczony utwór (autor: serwer albo pamięć przeglądarki), skanowanie
        // w dolnym rzędzie przycisków.
        folder = plain ? '' : home
          ? `<span class="ss-pix">${esc(t(`lib.from.${this.current?.origin ?? 'linked'}` as TKey))}</span>`
          : `${esc(t('lib.folder', { name: lib.folderName ?? '' }))} ${lib.server ? `<button data-act="link">${esc(t('lib.more'))}</button> ` : ''}<button data-act="rescan">${esc(t('lib.rescan'))}</button> <button data-act="unlink">${esc(t('lib.unlink'))}</button>`;
        break;
      default:
        folder = `${esc(t('lib.folder', { name: lib.folderName ?? '' }))} <button data-act="restore">${esc(t('lib.restore'))}</button> <button data-act="unlink">${esc(t('lib.unlink'))}</button>`;
    }
    this.busyBox.hidden = !lib.busy;
    this.busyBox.querySelector('.ss-busy-text')!.textContent = lib.busy ?? '';
    const errors = lib.lastErrors.length ? `<button data-act="errors" class="ss-errbtn">${esc(t('lib.errors', { n: lib.lastErrors.length }))}</button>` : '';
    const rescanServer = home && lib.canRescan && lib.folderState === 'granted' ? `<button data-act="rescan">${esc(t('lib.rescanServer'))}</button>` : '';
    const addOwn = lib.canAdd ? `<button data-act="add-files">${esc(t('lib.addFiles'))}</button><button data-act="add-dir">${esc(t('lib.addDir'))}</button>` : '';
    this.footer.innerHTML =
      (folder ? `<div>${folder}</div>` : '') +
      (plain && !errors ? '' : `<div class="ss-actions">${rescanServer}${addOwn}${errors}<span class="ss-storage ss-pix"></span></div>`) +
      `<div class="screen-hint-inline">${this.focus === 'details' ? esc(t('ss.hintDetails')) : esc(t('ss.hint', { fav: this.favKeyName() })) + (this.current?.origin === 'stored' ? ` · ${esc(t('ss.hintDel'))}` : '') + (currentDevice() === 'keyboard' ? ` · ${esc(t('ss.hintType'))}` : '')}</div>`;
    // Mniej wierszy w stopce = dłuższa lista i szczegóły.
    this.el.style.setProperty('--foot', `${60 - 17 * [folder, !plain || errors].filter((x) => !x).length}px`);
    if (plain) return;
    void lib.storageEstimate().then((est) => {
      const el = this.footer.querySelector('.ss-storage');
      if (el && est) el.textContent = t('lib.storage', { used: mb(est.usage), quota: mb(est.quota) });
    });
  }
}

