import type { NavAction } from '../input/input';
import { btn, language, t, type Key } from '../i18n';
import highScoresArtUrl from '../../assets/ui/highscores.webp';
import highScoresArtEnUrl from '../../assets/ui/highscores-en.webp';
import logoUrl from '../../assets/ui/logo.webp';
import type { ScoreRecord, ScoreTable, SongTeams } from '../game/highScores';
import type { BoardRow, PartBoard } from '../profiles';
import { difficultyLabel, instrumentLabel } from '../library/entry';
import { DIFFICULTIES } from '../formats/model';
import { playIcons } from './playIcons';
import { musicNoteIcon } from './icons';
import type { PlayDevice } from '../game/playStyle';

/** Ikonki „czym i jak grał” z podpisami w języku gry (autor 2026-12-10). */
export function playIconsHtml(device?: PlayDevice, strum?: boolean): string {
  return playIcons(device, strum, {
    device: { keyboard: t('ps.dev.keyboard'), gamepad: t('ps.dev.gamepad'), guitar: t('ps.dev.guitar') },
    strum: t('ps.strum'),
    noStrum: t('ps.noStrum'),
  });
}

/**
 * Ekrany menu (HTML w warstwie 640×360). Każdy ekran dostaje nawigację z jednego miejsca
 * (klawiatura: strzałki, Enter, Esc, Tab, Del; pad: krzyżak, A, B, X, Y) i obsługuje myszkę sam.
 */

export type Nav = NavAction | 'pageUp' | 'pageDown';

export function esc(s: string): string {
  return s.replace(/[<>&"]/g, (c) => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;' })[c]!);
}

export function formatScore(n: number): string {
  return Math.floor(n).toLocaleString('en-US');
}

export function formatTime(sec: number): string {
  const s = Math.max(0, Math.round(sec));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

/** Gwiazdki z grafik autora (pixel art, `.star` w style.css): `n` złotych z `total`. */
export function starsHtml(n: number, total = 5): string {
  const on = Math.max(0, Math.min(total, n));
  // Jeden pas na kolor z powtarzanym tłem: przy skalowaniu warstwy UI każda gwiazdka ma ten sam rozmiar
  // (osobne elementy w ułamkowych pozycjach zaokrąglały się różnie i gwiazdki wychodziły nierówne).
  return `<span class="stars"><i class="star-run" style="--n:${on}"></i><i class="star-run off" style="--n:${total - on}"></i></span>`;
}

export abstract class Screen {
  readonly el: HTMLDivElement;
  isOpen = false;

  constructor(parent: HTMLElement, className: string) {
    this.el = document.createElement('div');
    this.el.className = `screen ${className}`;
    this.el.style.display = 'none';
    parent.appendChild(this.el);
  }

  show(): void {
    this.isOpen = true;
    this.el.style.display = '';
    this.render();
  }

  hide(): void {
    this.isOpen = false;
    this.el.style.display = 'none';
  }

  abstract render(): void;
  abstract nav(n: Nav): void;
  /** Surowy klawisz przed mapowaniem na nawigację; `true` = obsłużony (np. pisanie w polu szukania). */
  key(_e: KeyboardEvent): boolean {
    return false;
  }
}

export interface MenuItem {
  label: () => string;
  run: () => void;
  /** Dodatkowa klasa pozycji (np. `off` = wyszarzona, jeszcze niedostępna). */
  cls?: () => string;
}

/** Prosta lista pozycji (menu główne, pauza). */
export class ListMenu extends Screen {
  selected = 0;
  /** Podpowiedź na dole (klucz tekstu). */
  hintKey: Key = 'menu.hint';
  /** ← → w tym menu (np. głośność w menu pauzy). */
  onAdjust: ((step: number) => void) | null = null;

  constructor(
    parent: HTMLElement,
    className: string,
    private title: () => string,
    public items: MenuItem[],
    private onBack: (() => void) | null,
    private onMove: () => void,
  ) {
    super(parent, className);
    this.el.addEventListener('click', (e) => {
      const row = (e.target as HTMLElement).closest<HTMLElement>('[data-i]');
      if (!row) return;
      this.selected = Number(row.dataset.i);
      this.items[this.selected].run();
    });
    this.el.addEventListener('mousemove', (e) => {
      const row = (e.target as HTMLElement).closest<HTMLElement>('[data-i]');
      if (row && Number(row.dataset.i) !== this.selected) {
        this.selected = Number(row.dataset.i);
        this.render();
      }
    });
  }

  /** Zalogowani gracze na samym dole ekranu (pikselową czcionką, każdy swoim kolorem); pusta lista = brak. */
  players: (() => { nick: string; color: string }[]) | null = null;

  /** Grafika nad ramką zamiast tytułu (np. „PAUZA” w menu pauzy); `null` = zwykły tytuł tekstem. */
  titleImage: (() => string | null) | null = null;

  private playersHtml(): string {
    const list = this.players?.() ?? [];
    if (!list.length) return '';
    return `<div class="menu-players">${list.map((p) => `<span style="color:${p.color}">${esc(p.nick)}</span>`).join('  ')}</div>`;
  }

  render(): void {
    const img = this.titleImage?.() ?? null;
    const title = img ? '' : this.title();
    this.el.innerHTML = this.frame(
      (img ? `<img class="menu-art" src="${img}" alt="${esc(this.title())}" draggable="false">` : '') +
      `<div class="menu-box">${title ? `<div class="menu-title">${esc(title)}</div>` : ''}` +
        this.items.map((it, i) => `<div class="menu-item${i === this.selected ? ' sel' : ''}${it.cls ? ' ' + it.cls() : ''}" data-i="${i}">${esc(it.label())}</div>`).join('') +
        `</div>${this.playersHtml()}<div class="screen-hint">${esc(t(this.hintKey))}</div>`,
    );
  }

  /** Otoczka (do nadpisania: menu główne dokłada logo i stopkę). */
  protected frame(box: string): string {
    return box;
  }

  nav(n: Nav): void {
    if (n === 'up' || n === 'down') {
      this.selected = (this.selected + (n === 'up' ? -1 : 1) + this.items.length) % this.items.length;
      this.onMove();
      this.render();
    } else if ((n === 'left' || n === 'right') && this.onAdjust) this.onAdjust(n === 'left' ? -1 : 1);
    else if (n === 'confirm') this.items[this.selected].run();
    else if (n === 'back' && this.onBack) this.onBack();
  }
}

/** Menu główne: logo, „naciśnij dowolny klawisz” przed pierwszym gestem, potem lista. */
export class MainMenu extends ListMenu {
  /** Przed pierwszym gestem gracza (przeglądarka nie pozwala jeszcze grać dźwięku). */
  waiting = true;
  /** Podpowiedź skrótów u góry po prawej (HTML z ikonkami), drobnym pismem jak stopka. */
  shortcuts: (() => string) | null = null;
  /** Muzyka w menu (autor 2026-12-10): utwór, który gra, u góry po lewej; null = cisza. */
  nowPlaying: { title: string; artist: string } | null = null;

  /** Odświeża sam napis z utworem (bez przerysowania menu). */
  setNowPlaying(np: { title: string; artist: string } | null): void {
    this.nowPlaying = np;
    const el = this.el.querySelector<HTMLElement>('.menu-np');
    if (el) el.outerHTML = this.npHtml();
  }

  private npHtml(): string {
    const np = this.nowPlaying;
    if (!np || this.waiting) return '<div class="menu-np" hidden></div>';
    const text = np.artist ? `${np.title} · ${np.artist}` : np.title;
    return `<div class="menu-np" title="${esc(text)}">${musicNoteIcon}<span>${esc(text)}</span></div>`;
  }

  protected frame(box: string): string {
    const logo = `<img class="logo" src="${logoUrl}" alt="Ultra Hero" draggable="false">`;
    const body = this.waiting ? `<div class="menu-press">${esc(t('start.press'))}</div>` : box;
    const keys = this.shortcuts ? `<div class="menu-keys">${this.shortcuts()}</div>` : '';
    return `${logo}${body}${keys}${this.npHtml()}<div class="menu-footer">v${esc(__APP_VERSION__)} · ${esc(t('menu.footer'))}</div>`;
  }
}

export interface ResultData {
  title: string;
  partText: string;
  score: number;
  newBest: boolean;
  maxCombo: number;
  accuracy: number;
  counts: { perfect: number; good: number; ok: number; miss: number };
  stars: number;
  rank: string;
  phrases: string;
  /** Twoje najlepsze na tej partii (z bieżącym, jeśli wszedł). */
  top: ScoreRecord[];
  /** Indeks bieżącego wyniku w `top` albo -1. */
  place: number;
  /** Wynik nie trafił do tabeli, bo grał autoplay. */
  autoplay: boolean;
  /** Najlepsi gracze na serwerze (gdy są profile); null = brak albo jeszcze się wczytuje. */
  board?: BoardRow[] | null;
  /** Nick zalogowanego gracza (do wyróżnienia w tabeli). */
  me?: string | null;
  /** Trafienia w sekcjach (autor 2026-12-11); brak = bez zakładki SEKCJE. */
  sections?: { label: string; hit: number; total: number }[];
  /** Indeks najsłabszej sekcji albo -1 (wszystko trafione). */
  weakest?: number;
}

/** Ekran wyników po utworze. */
export class ResultsScreen extends Screen {
  data: ResultData | null = null;
  /** „Ćwicz tę sekcję” (indeks sekcji z `data.sections`). */
  onPractice: (index: number) => void = () => {};
  /** Zakładka panelu: wynik albo sekcje (← →). */
  private view: 'stats' | 'sections' = 'stats';
  private secSel = 0;
  private shownData: ResultData | null = null;

  constructor(
    parent: HTMLElement,
    private onContinue: () => void,
    private onReplay: () => void,
  ) {
    super(parent, 'results');
    this.el.addEventListener('click', (e) => {
      const act = (e.target as HTMLElement).closest<HTMLElement>('[data-act]')?.dataset.act;
      if (act === 'continue') this.onContinue();
      if (act === 'replay') this.onReplay();
      if (act === 'tab') this.setView((e.target as HTMLElement).closest<HTMLElement>('[data-act]')!.dataset.arg as 'stats' | 'sections');
      if (act === 'sec') {
        const i = Number((e.target as HTMLElement).closest<HTMLElement>('[data-act]')!.dataset.arg);
        if (this.secSel === i) this.onPractice(i);
        else {
          this.secSel = i;
          this.render();
        }
      }
      if (act === 'practice') this.onPractice(this.secSel);
    });
  }

  private setView(v: 'stats' | 'sections'): void {
    if (v === this.view || !this.data?.sections?.length) return;
    this.view = v;
    this.render();
  }

  /** Lista sekcji: procent trafień z paskiem, pudła, najsłabsza wyróżniona. */
  private sectionsHtml(d: ResultData): string {
    const list = d.sections ?? [];
    const rows = list
      .map((s, i) => {
        const pct = s.total ? Math.floor((s.hit / s.total) * 100) : 100;
        const cls = pct === 100 ? 'full' : pct >= 90 ? 'great' : pct >= 70 ? 'good' : 'low';
        const miss = s.total - s.hit;
        return (
          `<div class="res-sec${i === this.secSel ? ' sel' : ''}${i === d.weakest ? ' weak' : ''}" data-act="sec" data-arg="${i}">` +
          `<span class="res-sec-name">${esc(s.label)}${i === d.weakest ? ` <em>${esc(t('res.weakest'))}</em>` : ''}</span>` +
          `<span class="res-sec-bar ${cls}"><i style="width:${pct}%"></i></span>` +
          `<span class="res-sec-pct">${pct}%</span><span class="res-sec-miss">${miss ? esc(t('res.secMiss', { n: miss })) : ''}</span></div>`
        );
      })
      .join('');
    return `<div class="res-secs">${rows}</div>`;
  }

  render(): void {
    const d = this.data;
    if (!d) return;
    const fresh = d !== this.shownData;
    if (fresh) {
      // Nowy wynik: zaczynamy od zakładki WYNIK, w sekcjach zaznaczona najsłabsza.
      this.shownData = d;
      this.view = 'stats';
      this.secSel = Math.max(0, d.weakest ?? 0);
    }
    const hasSecs = !!d.sections?.length;
    const tabs = hasSecs
      ? `<div class="res-tabs"><button data-act="tab" data-arg="stats" class="${this.view === 'stats' ? 'on' : ''}">${esc(t('res.tabStats'))}</button>` +
        `<button data-act="tab" data-arg="sections" class="${this.view === 'sections' ? 'on' : ''}">${esc(t('res.tabSections'))}</button></div>`
      : '';
    const row = (label: string, value: string, cls = '') => `<div class="res-row ${cls}"><span>${label}</span><span>${value}</span></div>`;
    const top = d.top
      .slice(0, 3)
      .map((s, i) => `<div class="res-top-row${i === d.place ? ' me' : ''}">${i + 1}. ${formatScore(s.score)} (${s.rank}) ${playIconsHtml(s.device, s.strum)} · ${starsHtml(s.stars)} · ${new Date(s.date).toLocaleDateString()}</div>`)
      .join('');
    const board = d.board?.length
      ? d.board
          .slice(0, 3)
          .map((s, i) => `<div class="res-top-row${s.nick === d.me ? ' me' : ''}">${i + 1}. ${esc(s.nick)} · ${formatScore(s.score)} (${s.rank}) ${playIconsHtml(s.device, s.strum)} · ${starsHtml(s.stars)}</div>`)
          .join('')
      : null;
    const topBox = board
      ? `<div class="res-top-title">${esc(t('res.board', { part: d.partText }))}</div>${board}`
      : `<div class="res-top-title">${esc(t('res.top', { part: d.partText }))}</div>${top}`;
    this.el.innerHTML =
      `<div class="res-title">${esc(d.title)}</div>` +
      `<div class="res-rank rank-${d.rank}${fresh ? '' : ' still'}">${d.rank}</div>` +
      `<div class="res-panel${this.view === 'sections' ? ' secs' : ''}">` +
      tabs +
      (this.view === 'sections'
        ? this.sectionsHtml(d)
        : `<div class="res-total"><span>${esc(t('res.total'))}</span><span>${formatScore(d.score)}</span></div>` +
      (d.newBest ? `<div class="res-best">${esc(t('res.newBest'))}</div>` : '<div class="res-best"></div>') +
      row(t('res.maxCombo'), String(d.maxCombo)) +
      row(t('res.accuracy'), `${(d.accuracy * 100).toFixed(1)}%`) +
      row(t('res.perfect'), String(d.counts.perfect), 'c-perfect') +
      row(t('res.good'), String(d.counts.good), 'c-good') +
      row(t('res.ok'), String(d.counts.ok), 'c-ok') +
      row(t('res.miss'), String(d.counts.miss), 'c-miss') +
      row(t('res.stars'), `<span class="res-stars">${starsHtml(d.stars)}</span>`) +
      row(t('res.ultra'), d.phrases, 'c-ultra')) +
      '</div>' +
      `<div class="res-top">${topBox}${d.autoplay ? `<div>${esc(t('res.notSaved'))}</div>` : ''}</div>` +
      (this.view === 'sections'
        ? `<div class="screen-hint"><button data-act="practice">${esc(t('res.practice'))} (${esc(btn('confirm'))})</button> <button data-act="continue">${esc(t('res.continue'))} (${esc(btn('back'))})</button> <button data-act="replay">${esc(t('res.replay'))} (${esc(btn('alt'))})</button> · ${esc(t('res.tabsHint'))}</div>`
        : `<div class="screen-hint"><button data-act="continue">${esc(t('res.continue'))} (${esc(btn('confirm'))})</button> <button data-act="replay">${esc(t('res.replay'))} (${esc(btn('alt'))})</button>${hasSecs ? ` · ${esc(t('res.tabsHint'))}` : ''}</div>`);
    if (this.view === 'sections') this.el.querySelector('.res-sec.sel')?.scrollIntoView({ block: 'nearest' });
  }

  nav(n: Nav): void {
    const secs = this.data?.sections ?? [];
    if (n === 'left' || n === 'right') return this.setView(n === 'right' ? 'sections' : 'stats');
    if (this.view === 'sections') {
      if (n === 'up' || n === 'down') {
        const next = Math.max(0, Math.min(secs.length - 1, this.secSel + (n === 'up' ? -1 : 1)));
        if (next !== this.secSel) {
          this.secSel = next;
          this.render();
        }
        return;
      }
      if (n === 'confirm') return this.onPractice(this.secSel);
    }
    if (n === 'confirm' || n === 'back') this.onContinue();
    else if (n === 'alt') this.onReplay();
  }
}

/** Lista najlepszych wyników ze wszystkich utworów. */
export class HighScoresScreen extends Screen {
  table: ScoreTable = {};
  /** Najlepsi gracze serwera na każdej partii (gdy są profile). */
  boards: PartBoard[] | null = null;
  /** Wyniki drużyn z kooperacji (serwer albo lokalne). */
  teams: SongTeams[] | null = null;
  me: string | null = null;
  tab: 'mine' | 'all' | 'coop' = 'mine';

  /** Zakładki: MOJE, WSZYSCY GRACZE (z serwerem), KOOPERACJA (autor 2026-12-10). */
  private tabs(): ('mine' | 'all' | 'coop')[] {
    return ['mine', ...(this.boards ? (['all'] as const) : []), 'coop'];
  }
  onTab: () => void = () => {};

  constructor(
    parent: HTMLElement,
    private onBack: () => void,
  ) {
    super(parent, 'highscores');
    this.el.addEventListener('click', (e) => {
      const tab = (e.target as HTMLElement).closest<HTMLElement>('[data-tab]')?.dataset.tab;
      if (tab && tab !== this.tab) {
        this.tab = tab as 'mine' | 'all' | 'coop';
        this.onTab();
        return this.render();
      }
      if ((e.target as HTMLElement).closest('[data-act="back"]')) this.onBack();
    });
  }

  /** Szukanie po nicku, tytule, wykonawcy i poziomie (prośba autora 2026-12-09). */
  private query = '';
  private builtLang: string | null = null;
  private search!: HTMLInputElement;

  /** Szkielet (raz i po zmianie języka): grafika tytułu, pasek z zakładkami i szukaniem, lista, podpowiedź. */
  private build(): void {
    this.builtLang = language();
    this.el.innerHTML =
      `<img class="screen-title-art hs-art" src="${language() === 'pl' ? highScoresArtUrl : highScoresArtEnUrl}" alt="${esc(t('hs.title'))}" draggable="false">` +
      `<div class="screen-panel hs-list"></div><div class="screen-hint"><button data-act="back"></button></div>`;
    const list = this.el.querySelector('.hs-list')!;
    const bar = document.createElement('div');
    bar.className = 'hs-bar';
    bar.innerHTML = `<div class="hs-tabs"></div><input class="hs-search" type="search" spellcheck="false" autocomplete="off">`;
    this.search = bar.querySelector('input')!;
    this.search.placeholder = t('hs.search');
    this.search.value = this.query;
    this.search.addEventListener('input', () => {
      this.query = this.search.value;
      this.fill();
    });
    list.before(bar);
  }

  show(): void {
    super.show();
    this.search.focus({ preventScroll: true });
  }

  key(e: KeyboardEvent): boolean {
    // Pisanie trafia do szukania; Backspace przy pustym polu cofa (jak w wyborze utworu).
    if ((e.code === 'Backspace' && this.search.value) || (e.key.length === 1 && !e.ctrlKey && !e.metaKey && !e.altKey)) {
      if (document.activeElement !== this.search) this.search.focus({ preventScroll: true });
      return true;
    }
    return false;
  }

  render(): void {
    if (this.builtLang !== language()) this.build();
    this.fill();
  }

  /** Czy wiersz pasuje do szukania (każde słowo w nicku, tytule, wykonawcy, partii albo poziomie). */
  private matches(...fields: string[]): boolean {
    const words = this.query.toLocaleLowerCase().split(/\s+/).filter(Boolean);
    if (!words.length) return true;
    const hay = fields.join(' ').toLocaleLowerCase();
    return words.every((w) => hay.includes(w));
  }

  private fill(): void {
    const bar = this.el.querySelector<HTMLElement>('.hs-bar')!;
    const tabsEl = bar.querySelector<HTMLElement>('.hs-tabs')!;
    const tabs = this.tabs();
    if (!tabs.includes(this.tab)) this.tab = 'mine';
    tabsEl.innerHTML = tabs.map((k) => `<span class="${this.tab === k ? 'on' : ''}" data-tab="${k}">${esc(t(`hs.${k}` as Key))}</span>`).join('');
    this.el.querySelector('.screen-hint button')!.innerHTML = esc(t('hs.hint')) + ` · ${esc(t('hs.tabsHint'))}`;
    const list = this.el.querySelector<HTMLElement>('.hs-list')!;
    const empty = (any: boolean) => `<div class="hs-empty">${esc(t(any ? 'hs.noMatch' : 'hs.empty'))}</div>`;
    list.classList.toggle('coop', this.tab === 'coop');
    if (this.tab === 'coop') {
      // Kooperacja: utwory po tytule, w utworze drużyny od najlepszego wyniku; skład z partiami.
      const songs = [...(this.teams ?? [])].sort((a, b) => a.title.localeCompare(b.title) || a.artist.localeCompare(b.artist));
      const rowsCoop = songs
        .map((song) =>
          song.scores
            .filter((r) => this.matches(song.title, song.artist, ...r.players.flatMap((p) => [p.nick, instrumentLabel(p.instrument), difficultyLabel(p.difficulty)])))
            .map((r, i) => {
              const team = r.players
                .map(
                  (p) =>
                    `<span class="hs-member${p.nick === this.me && !p.guest ? ' me' : ''}">${esc(p.nick)}${p.guest && this.boards ? ` <i>${esc(t('mp.guestLabel').toLowerCase())}</i>` : ''}` +
                    `<small>${esc(instrumentLabel(p.instrument))} ${esc(difficultyLabel(p.difficulty))} ${playIconsHtml(p.device, p.strum)}</small></span>`,
                )
                .join('');
              return (
                `<div class="hs-row${i === 0 ? ' first' : ''}"><span class="hs-song">${i === 0 ? `${esc(song.title)}<small>${esc(song.artist)}</small>` : ''}</span>` +
                `<span class="hs-team">${team}</span><span class="hs-score">${formatScore(r.score)}</span><span class="hs-stars">${starsHtml(r.stars)}</span></div>`
              );
            })
            .join(''),
        )
        .join('');
      list.classList.add('all');
      list.innerHTML = rowsCoop || (this.teams === null ? '' : `<div class="hs-empty">${esc(t(songs.length && this.query.trim() ? 'hs.noMatch' : 'hs.coopEmpty'))}</div>`);
      return;
    }
    if (this.tab === 'all' && this.boards) {
      // Wszyscy gracze, pogrupowani po utworze (autor): w utworze wyżej trudniejszy poziom, potem wyższy wynik.
      const level = (d: string) => {
        const i = DIFFICULTIES.indexOf(d as (typeof DIFFICULTIES)[number]);
        return i < 0 ? 99 : i;
      };
      const songs = new Map<string, { title: string; artist: string; rows: (BoardRow & { instrument: string; difficulty: string })[] }>();
      for (const p of this.boards) {
        const id = `${p.title} | ${p.artist}`;
        const song = songs.get(id) ?? { title: p.title, artist: p.artist, rows: [] };
        for (const b of p.best) {
          if (!this.matches(b.nick, p.title, p.artist, instrumentLabel(p.instrument), difficultyLabel(p.difficulty))) continue;
          song.rows.push({ ...b, instrument: p.instrument, difficulty: p.difficulty });
        }
        songs.set(id, song);
      }
      const rowsAll = [...songs.values()]
        .filter((song) => song.rows.length)
        .sort((a, b) => a.title.localeCompare(b.title) || a.artist.localeCompare(b.artist))
        .map((song) =>
          song.rows
            .sort((a, b) => level(a.difficulty) - level(b.difficulty) || b.score - a.score || a.instrument.localeCompare(b.instrument))
            .map(
              (r, i) =>
                `<div class="hs-row${r.nick === this.me ? ' me' : ''}${i === 0 ? ' first' : ''}"><span class="hs-song">${i === 0 ? `${esc(song.title)}<small>${esc(song.artist)}</small>` : ''}</span>` +
                `<span class="hs-part">${esc(instrumentLabel(r.instrument))} ${esc(difficultyLabel(r.difficulty))}</span>` +
                `<span class="hs-nick">${esc(r.nick)}</span>${playIconsHtml(r.device, r.strum)}<span class="hs-score">${formatScore(r.score)}</span><span class="hs-rank rank-${r.rank}">${r.rank}</span></div>`,
            )
            .join(''),
        )
        .join('');
      list.classList.add('all');
      list.innerHTML = rowsAll || empty(this.boards.length > 0 && !!this.query.trim());
      return;
    }
    const all = Object.values(this.table).filter((s) => s.scores.length);
    const rows = all
      .filter((s) => this.matches(this.me ?? '', s.title, s.artist, instrumentLabel(s.instrument), difficultyLabel(s.difficulty)))
      .sort((a, b) => a.title.localeCompare(b.title) || a.instrument.localeCompare(b.instrument))
      // Każdy wynik gracza (autor 2026-12-10), w partii od najlepszego; tytuł tylko przy pierwszym.
      .map((s) =>
        s.scores
          .map(
            (b, i) =>
              `<div class="hs-row${i === 0 ? ' first' : ''}"><span class="hs-song">${i === 0 ? `${esc(s.title)}<small>${esc(s.artist)}</small>` : ''}</span>` +
              `<span class="hs-part">${esc(instrumentLabel(s.instrument))} ${esc(difficultyLabel(s.difficulty))}</span>` +
              `${playIconsHtml(b.device, b.strum)}<span class="hs-score">${formatScore(b.score)}</span><span class="hs-rank rank-${b.rank}">${b.rank}</span>` +
              `<span class="hs-stars">${starsHtml(b.stars)}</span></div>`,
          )
          .join(''),
      )
      .join('');
    list.classList.remove('all');
    list.innerHTML = rows || empty(all.length > 0 && !!this.query.trim());
  }

  nav(n: Nav): void {
    const list = this.el.querySelector('.hs-list');
    if (n === 'left' || n === 'right') {
      const tabs = this.tabs();
      const i = tabs.indexOf(this.tab);
      this.tab = tabs[(i + (n === 'right' ? 1 : tabs.length - 1)) % tabs.length];
      this.onTab();
      return this.render();
    }
    if (n === 'up' || n === 'pageUp') list?.scrollBy(0, n === 'up' ? -24 : -120);
    else if (n === 'down' || n === 'pageDown') list?.scrollBy(0, n === 'down' ? 24 : 120);
    else if (n === 'back' || n === 'confirm') this.onBack();
  }
}

/** Autorzy i licencje. */
/** Informacje o projekcie: założenia gry, licencje i autorzy (przewijane). */
export class CreditsScreen extends Screen {
  constructor(
    parent: HTMLElement,
    private onBack: () => void,
  ) {
    super(parent, 'credits');
    this.el.addEventListener('click', (e) => {
      if ((e.target as HTMLElement).closest('.screen-hint button')) this.onBack();
    });
  }

  render(): void {
    this.el.innerHTML =
      `<div class="screen-title">${esc(t('cr.title'))}</div><div class="screen-panel credits-body">${t('cr.body')}` +
      `<p class="cr-version">Ultra Hero ${esc(typeof __APP_VERSION__ === 'string' ? __APP_VERSION__ : '')}</p></div>` +
      `<div class="screen-hint"><button>${esc(t('cr.hint'))}</button></div>`;
  }

  nav(n: Nav): void {
    const body = this.el.querySelector<HTMLElement>('.credits-body');
    const step = n === 'up' ? -30 : n === 'down' ? 30 : n === 'pageUp' ? -150 : n === 'pageDown' ? 150 : 0;
    if (step && body) body.scrollTop += step;
    else if (n === 'back' || n === 'confirm') this.onBack();
  }
}
