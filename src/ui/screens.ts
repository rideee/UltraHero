import { paintNickOf } from '../nickLook';
import { iconize } from './buttonIcons';
import type { NavAction } from '../input/input';
import { btn, language, t, type Key } from '../i18n';
/** `t` dla kluczy składanych w locie (nazwy tabel i modyfikatorów). */
const tAny = t as (key: string, vars?: Record<string, string | number>) => string;
import logoUrl from '../../assets/ui/neon.webp';
import { rulesetOf } from '../game/ruleset';
import { tableOf, type ScoreRecord, type ScoreTable, type SongTeams, type TeamPlayer } from '../game/highScores';
import { modsTag, tableLabel } from '../game/modifiers';
import { CALIB_MIN_SHIFT, NOTE_TYPES, type Analysis } from '../game/analysis';
import type { BoardRow, PartBoard } from '../profiles';
import { difficultyLabel, instrumentLabel } from '../library/entry';
import { DIFFICULTIES } from '../formats/model';
import { playIcons } from './playIcons';
import { musicNoteIcon } from './icons';
import { symbol, trophy } from './symbol';

const CUPS = ['#ffd16a','#d2e2f5','#f8aa7b'].map(color => symbol('rs-cup', trophy, color));
function wingSvg(right: boolean): string {
  return symbol('rs-wing', `<path transform="${right ? 'translate(24 0) scale(-1 1)' : ''}" stroke="none" fill="#98edff" d="M1 4h22v4H5ZM6 10h17v4H10Zm5 6h12v4h-8Z"/>`);
}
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

/** Nick do HTML w kolorze ze sklepu (0.4.70); każdy nowy widok z nickiem ma go używać. */
export const nickHtml = (nick: string): string => paintNickOf(nick, esc(nick));

/** Tekst do HTML; znaczniki ikonek przycisków (`iconToken`) stają się pikselowymi SVG. */
export function esc(s: string): string {
  return iconize(s.replace(/[<>&"]/g, (c) => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;' })[c]!));
}

export function formatScore(n: number): string {
  return Math.floor(n).toLocaleString('en-US');
}

export function formatTime(sec: number): string {
  const s = Math.max(0, Math.round(sec));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

/** Gwiazdki z modelu autora (0.5.67): `n` złotych z `total`; komplet z rangą S (`top`) świeci kolorem Ultra. */
export function starsHtml(n: number, total = 5, top = false): string {
  const on = Math.max(0, Math.min(total, n));
  // Jeden pas na kolor z powtarzanym tłem: przy skalowaniu warstwy UI każda gwiazdka ma ten sam rozmiar
  // (osobne elementy w ułamkowych pozycjach zaokrąglały się różnie i gwiazdki wychodziły nierówne).
  return `<span class="stars"><i class="star-run${top && on === total ? ' ultra' : ''}" style="--n:${on}"></i><i class="star-run off" style="--n:${total - on}"></i></span>`;
}

/**
 * Tytuł, który się nie mieści, przesuwa się powoli w jedną i drugą stronę (autor 2026-12-11).
 * Faza liczona z zegara, więc po przerysowaniu listy (przewijanie) napis nie zaczyna od nowa.
 */
export function marquee(root: HTMLElement): void {
  const now = performance.now();
  for (const box of root.querySelectorAll<HTMLElement>('.mq')) {
    const inner = box.firstElementChild as HTMLElement | null;
    if (!inner) continue;
    const over = inner.scrollWidth - box.clientWidth;
    if (over <= 1) {
      box.classList.remove('run');
      continue;
    }
    // Ok. 14 pikseli sztuki na sekundę; ruch zajmuje 70% cyklu, reszta to postoje na końcach.
    const ms = Math.max(4000, ((over + 4) / 14) * 2 * 1000 / 0.7);
    box.style.setProperty('--mq-d', `${-(over + 4)}px`);
    box.style.setProperty('--mq-t', `${Math.round(ms)}ms`);
    box.style.setProperty('--mq-delay', `${-Math.round(now % ms)}ms`);
    box.classList.add('run');
  }
}

export abstract class Screen {
  readonly el: HTMLDivElement;
  isOpen = false;
  /** Przytrzymane ← → na padzie / gitarze powtarza zmianę (jak klawiatura), np. kalibracja co 1 ms w ustawieniach. */
  repeatAdjust = false;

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
  /** Kolejne pozycje z tą samą grupą trafiają do jednego przewijanego pudełka `.menu-group` (setlista, 0.4.31). */
  group?: string;
  /**
   * Wartość po prawej (autor 2026-12-17: „Kto gra?” w dwóch kolumnach): etykieta zwykłą czcionką do lewej,
   * wartość pikselową czcionką do prawej, innym kolorem.
   */
  value?: () => string;
  /** Wartość jako gotowy HTML z kodu gry (nick w kolorze i awatar, 0.6.24). */
  valueHtml?: () => string;
  /** Ikonka przy wartości (gotowy HTML z kodu gry, nie z danych gracza). */
  valueIcon?: () => string;
  /**
   * Lista wartości (autor 2026-12-17, 0.4.28): Enter na tym wierszu otwiera listę jak w lobby i ustawieniach
   * zamiast `run`; `labels` = wartości, `cur` = bieżąca, `pick(i)` ustawia.
   */
  list?: () => PickList;
}

/** Lista wartości wiersza `ListMenu` (Enter na wierszu). */
export interface PickList {
  labels: string[];
  cur: number;
  pick: (i: number) => void;
  /**
   * Tabela zamiast samych nazw (0.4.29, wybór ducha): HTML wiersza `i` (gotowy, z kodu gry, dane gracza już
   * przez `esc`), nagłówek kolumn i klasa okna (stała szerokość, przewijanie).
   */
  row?: (i: number) => string;
  head?: string;
  cls?: string;
  /** PgUp / PgDn (pad: pomarańczowy próg + strum): następny indeks w kierunku `dir` (np. następny gracz). */
  jump?: (i: number, dir: 1 | -1) => number;
}

/** Prosta lista pozycji (menu główne, pauza). */
export class ListMenu extends Screen {
  selected = 0;
  /** Podpowiedź na dole (klucz tekstu). */
  hintKey: Key = 'menu.hint';
  /** ← → w tym menu (np. głośność w menu pauzy). */
  onAdjust: ((step: number) => void) | null = null;
  /** PgUp / PgDn / Del (i Shift + ↑ ↓ jako PgUp / PgDn) dla zaznaczonej pozycji; `true` = obsłużone (setlista, 0.4.33). */
  onOther: ((n: Nav) => boolean) | null = null;
  /** Pusta grupa rysowana przed pozycją `at`, gdy żadna pozycja jej nie ma (setlista bez utworów trzyma wysokość, 0.4.37). */
  emptyGroup: { group: string; at: () => number } | null = null;
  /** Otwarta lista wartości wiersza `selected` (indeks zaznaczonej wartości) albo null. */
  pick: number | null = null;

  show(): void {
    this.pick = null;
    super.show();
  }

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
      if (this.pick !== null) {
        const item = (e.target as HTMLElement).closest<HTMLElement>('[data-pick]');
        if (item) this.applyPick(Number(item.dataset.pick));
        else this.closePick();
        return;
      }
      const row = (e.target as HTMLElement).closest<HTMLElement>('[data-i]');
      if (!row) return;
      this.selected = Number(row.dataset.i);
      this.activate();
    });
    this.el.addEventListener('mousemove', (e) => {
      if (this.pick !== null) return;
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
  /** Drobny tekst pod tytułem w ramce (np. kiedy publiczność wygwizdała gracza). */
  subtitle: (() => string) | null = null;
  /** Ikona nad ramką obok tytułu (np. połamana gitara na ekranie PRZEGRANA). */
  icon: (() => string) | null = null;

  private playersHtml(): string {
    const list = this.players?.() ?? [];
    if (!list.length) return '';
    return `<div class="menu-players">${list.map((p) => `<span style="--who:${p.color}">${nickHtml(p.nick)}</span>`).join('')}</div>`;
  }

  render(): void {
    const img = this.titleImage?.() ?? null;
    const title = img ? '' : this.title();
    this.el.innerHTML = this.frame(
      (img ? `<img class="menu-art" src="${img}" alt="${esc(this.title())}" draggable="false">` : '') +
      (this.icon ? `<img class="menu-icon" src="${this.icon()}" alt="" draggable="false">` : '') +
      `<div class="menu-box">${title ? `<div class="menu-title">${esc(title)}</div>` : ''}` +
        (this.subtitle ? `<div class="menu-sub">${esc(this.subtitle())}</div>` : '') +
        this.items
          .map((it, i) => {
            const body = it.value ? `<span class="mi-l">${esc(it.label())}</span><span class="mi-v"><span class="mi-vt">${it.valueHtml?.() ?? esc(it.value())}</span>${it.valueIcon?.() ?? ''}</span>` : esc(it.label());
            const row = `<div class="menu-item${it.value ? ' two' : ''}${i === this.selected ? ' sel' : ''}${it.cls ? ' ' + it.cls() : ''}" data-i="${i}">${body}</div>`;
            const g = it.group;
            const open = g && this.items[i - 1]?.group !== g ? `<div class="menu-group" data-group="${esc(g)}">` : '';
            const close = g && this.items[i + 1]?.group !== g ? '</div>' : '';
            const eg = this.emptyGroup;
            const empty = eg && i === eg.at() && !this.items.some((x) => x.group === eg.group) ? `<div class="menu-group empty" data-group="${esc(eg.group)}"></div>` : '';
            return empty + open + row + close;
          })
          .join('') +
        `</div>${this.playersHtml()}<div class="screen-hint">${esc(t(this.hintKey))}</div>` +
        this.pickHtml(),
    );
    if (this.pick !== null) this.scrollPick();
    this.scrollGroup();
  }

  /** Zaznaczona pozycja w przewijanej grupie zawsze widoczna. */
  private scrollGroup(): void {
    const on = this.el.querySelector<HTMLElement>('.menu-group .menu-item.sel');
    if (on && on.parentElement!.scrollHeight <= on.parentElement!.clientHeight) return;
    const box = on?.parentElement;
    if (!on || !box) return;
    // Grupa ma position: relative, więc offsetTop pozycji liczy się od jej góry.
    if (on.offsetTop < box.scrollTop) box.scrollTop = on.offsetTop;
    else if (on.offsetTop + on.offsetHeight > box.scrollTop + box.clientHeight) box.scrollTop = on.offsetTop + on.offsetHeight - box.clientHeight;
  }

  /** Enter na wierszu: lista wartości albo akcja. */
  private activate(): void {
    const it = this.items[this.selected];
    if (!it) return;
    const o = it.list?.();
    if (!o) return it.run();
    this.pick = Math.max(0, o.cur);
    this.onMove();
    this.render();
  }

  private applyPick(i: number): void {
    const o = this.items[this.selected]?.list?.();
    this.pick = null;
    if (o && i >= 0 && i < o.labels.length) o.pick(i);
    this.onMove();
    this.render();
  }

  private closePick(): void {
    this.pick = null;
    this.onMove();
    this.render();
  }

  private pickHtml(): string {
    if (this.pick === null) return '';
    const it = this.items[this.selected];
    const o = it?.list?.();
    if (!o) return '';
    const items = o.labels
      .map((v, i) => `<div class="ss-sortitem${o.row ? ' lm-row' : ''}${i === this.pick ? ' on' : ''}${i === o.cur ? ' cur' : ''}" data-pick="${i}"><span class="ss-sortmark"></span>${o.row ? o.row(i) : esc(v)}</div>`)
      .join('');
    const head = o.head ? `<div class="lm-head">${o.head}</div>` : '';
    return `<div class="ss-sortbox lm-pick${o.cls ? ' ' + o.cls : ''}"><div class="ss-sorttitle">${esc(it!.label())}</div>${head}<div class="lm-list">${items}</div><div class="ss-sorthint">${esc(t(o.jump ? 'gh.pickHint' : 'mp.pickHint'))}</div></div>`;
  }

  /** Zaznaczona wartość listy zawsze widoczna (długa lista duchów się przewija). */
  private scrollPick(): void {
    const list = this.el.querySelector<HTMLElement>('.lm-list');
    const on = list?.querySelector<HTMLElement>('.ss-sortitem.on');
    if (!list || !on) return;
    if (on.offsetTop < list.scrollTop) list.scrollTop = on.offsetTop;
    else if (on.offsetTop + on.offsetHeight > list.scrollTop + list.clientHeight) list.scrollTop = on.offsetTop + on.offsetHeight - list.clientHeight;
  }

  /** Shift + ↑ ↓ = PgUp / PgDn dla `onOther` (przesuwanie utworu w setliście z klawiatury). */
  key(e: KeyboardEvent): boolean {
    if (this.pick === null && this.onOther && e.shiftKey && (e.code === 'ArrowUp' || e.code === 'ArrowDown')) {
      e.preventDefault();
      return this.onOther(e.code === 'ArrowUp' ? 'pageUp' : 'pageDown');
    }
    return false;
  }

  /** Otoczka (do nadpisania: menu główne dokłada logo i stopkę). */
  protected frame(box: string): string {
    return box;
  }

  nav(n: Nav): void {
    if (this.pick !== null) {
      const len = this.items[this.selected]?.list?.().labels.length ?? 0;
      if (n === 'up' || n === 'down' || n === 'pageUp' || n === 'pageDown') {
        const o = this.items[this.selected]?.list?.();
        const dir = n === 'up' || n === 'pageUp' ? -1 : 1;
        const step = n === 'up' ? -1 : n === 'down' ? 1 : n === 'pageUp' ? -99 : 99;
        const page = n === 'pageUp' || n === 'pageDown';
        const next = Math.max(0, Math.min(len - 1, page && o?.jump ? o.jump(this.pick, dir) : this.pick + step));
        if (next !== this.pick) {
          this.pick = next;
          this.onMove();
          this.render();
        }
      } else if (n === 'confirm' || n === 'right') this.applyPick(this.pick);
      else if (n === 'back' || n === 'left') this.closePick();
      return;
    }
    if ((n === 'pageUp' || n === 'pageDown' || n === 'del') && this.onOther?.(n)) return;
    if (n === 'up' || n === 'down') {
      this.selected = (this.selected + (n === 'up' ? -1 : 1) + this.items.length) % this.items.length;
      this.onMove();
      this.render();
    } else if ((n === 'left' || n === 'right') && this.onAdjust) this.onAdjust(n === 'left' ? -1 : 1);
    else if (n === 'confirm') this.activate();
    else if (n === 'back' && this.onBack) this.onBack();
  }
}

export type MenuPlace = 'root' | 'play' | 'info' | 'profile';

/** Menu główne: logo, „naciśnij dowolny klawisz” przed pierwszym gestem, potem lista. */
/** Odstęp ramki menu od podpowiedzi i największe zmniejszenie logo (z 146 px), w pikselach sztuki. */
const LOGO_HINT_GAP = 4;
const LOGO_MAX_CUT = 76;

export class MainMenu extends ListMenu {
  /** Przed pierwszym gestem gracza (przeglądarka nie pozwala jeszcze grać dźwięku). */
  waiting = true;
  /** Podpowiedź skrótów u góry po prawej (HTML z ikonkami), drobnym pismem jak stopka. */
  shortcuts: (() => string) | null = null;
  /** Okienko profilu głównego (0.5.65): HTML albo pusty tekst, gdy nikt nie jest zalogowany. */
  card: (() => string) | null = null;
  cardOpen = false;

  toggleCard(on = !this.cardOpen): void {
    this.cardOpen = on && !!this.card?.();
    this.render();
  }
  /** Muzyka w menu (autor 2026-12-10): utwór, który gra, u góry po lewej; null = cisza. */
  nowPlaying: { title: string; artist: string } | null = null;

  /** Podmenu (0.5.63): krótkie menu główne, a reszta w GRAJ, INFORMACJE i PROFILE. */
  place: MenuPlace = 'root';
  menus: (() => Record<MenuPlace, MenuItem[]>) | null = null;
  /** Dźwięk powrotu z podmenu. */
  onLeave: (() => void) | null = null;
  private rootSelected = 0;

  /** Pozycje od nowa (profile, serwer); puste podmenu wraca na początek. */
  refreshItems(): void {
    const all = this.menus?.();
    if (!all) return;
    if (!all[this.place].length) this.place = 'root';
    this.items = all[this.place];
    this.selected = Math.max(0, Math.min(this.selected, this.items.length - 1));
    this.hintKey = this.place === 'root' ? 'menu.hint' : 'menu.hintSub';
  }

  open(place: MenuPlace): void {
    this.cardOpen = false;
    if (this.place === 'root') this.rootSelected = this.selected;
    this.place = place;
    this.selected = place === 'root' ? this.rootSelected : 0;
    this.refreshItems();
    if (this.isOpen) this.render();
  }

  /** Na początek menu głównego (po utworze, z pauzy). */
  reset(): void {
    this.cardOpen = false;
    this.place = 'root';
    this.selected = this.rootSelected = 0;
    this.refreshItems();
  }

  nav(n: Nav): void {
    if (this.cardOpen) {
      // Okienko profilu: Enter otwiera stronę gracza, każdy inny ruch je zamyka.
      if (n === 'confirm') this.el.querySelector<HTMLAnchorElement>('.pc-link')?.click();
      this.onLeave?.();
      this.toggleCard(false);
    } else if (n === 'back' && this.place !== 'root') {
      this.onLeave?.();
      this.open('root');
    } else super.nav(n);
  }

  /** Odświeża sam napis z utworem (bez przerysowania menu). */
  setNowPlaying(np: { title: string; artist: string } | null): void {
    this.nowPlaying = np;
    const el = this.el.querySelector<HTMLElement>('.menu-np');
    if (el) el.outerHTML = this.npHtml();
    this.runNp();
  }

  private npHtml(): string {
    const np = this.nowPlaying;
    if (!np || this.waiting) return '<div class="menu-np" hidden></div>';
    const text = np.artist ? `${np.title} · ${np.artist}` : np.title;
    // Stała szerokość, za długi tekst przewija się w tę i z powrotem; nutka stoi zawsze z przodu (autor 2026-12-11).
    return `<div class="menu-np" title="${esc(text)}">${musicNoteIcon}<span class="mq"><span class="mq-in">${esc(text)}</span></span></div>`;
  }

  render(): void {
    super.render();
    this.runNp();
    this.fitLogo();
  }

  private resize: ResizeObserver | null = null;

  /**
   * Logo zmniejsza się, gdy menu z wieloma pozycjami (KAMPANIA, profile, WYJDŹ Z GRY w aplikacji) wchodziłoby na
   * podpowiedź na dole (autor 2026-12-18, 0.4.56); ramka podjeżdża o tyle samo.
   */
  private fitLogo(): void {
    const layer = this.el.parentElement;
    if (!layer) return;
    if (!this.resize) {
      this.resize = new ResizeObserver(() => this.fitLogo());
      this.resize.observe(layer);
    }
    this.el.style.removeProperty('--logo-cut');
    const box = this.el.querySelector<HTMLElement>('.menu-box');
    const hint = this.el.querySelector<HTMLElement>('.screen-hint');
    if (!this.isOpen || !box || !hint) return;
    const px = layer.getBoundingClientRect().height / layer.clientHeight || 1;
    const over = (box.getBoundingClientRect().bottom - hint.getBoundingClientRect().top) / px + LOGO_HINT_GAP;
    if (over > 0) this.el.style.setProperty('--logo-cut', `${Math.min(LOGO_MAX_CUT, Math.ceil(over))}px`);
  }

  private runNp(): void {
    requestAnimationFrame(() => {
      const el = this.el.querySelector<HTMLElement>('.menu-np');
      if (el) marquee(el);
    });
  }

  protected frame(box: string): string {
    const logo = `<img class="logo" src="${logoUrl}" alt="Ultra Hero" draggable="false">`;
    const body = this.waiting ? `<div class="menu-press">${esc(t('start.press'))}</div>` : box;
    const keys = this.shortcuts ? `<div class="menu-keys">${this.shortcuts()}</div>` : '';
    const card = this.cardOpen && !this.waiting ? this.card?.() ?? '' : '';
    return `${logo}${body}${keys}${card}${this.npHtml()}<div class="menu-footer">v${esc(__APP_VERSION__)} · ${esc(t('menu.footer'))} · <a href="https://github.com/rideee/UltraHero" target="_blank" rel="noopener noreferrer">github.com/rideee/UltraHero</a></div>`;
  }
}

export interface ResultData {
  /** Pojedynek z duchem (0.4.27): rywal i jego wynik końcowy. */
  ghost?: { nick: string; score: number } | null;
  /** Cele utworu (0.6.21) i zarobek z nich; `paid` podaje serwer po zapisie. */
  goals?: { text: string; done: boolean }[];
  goalsPaid?: number;
  /** Setlista (0.4.30): napis o następnym utworze i odliczaniu (zmienia go `ResultsScreen.setNote`). */
  setlist?: string | null;
  /** Wszystkie nuty bez pudła i zbędnego strumu (0.6.24). */
  fullCombo?: boolean;
  /** Grę da się obejrzeć jeszcze raz (0.6.18). */
  watch?: boolean;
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
  /** Data zapisanego bieżącego wyniku (do wyróżnienia go w tabeli graczy). */
  current?: number | null;
  /** Dlaczego wynik się nie zapisał (metronom = utwór testowy, zero = 0 punktów). */
  notSaved?: 'metronome' | 'zero' | null;
  /** Tabela tej gry (`tableOf`, od 0.4.22): tabela graczy i własne wyniki tylko z niej. */
  table?: string;
  /** Analiza gry (0.4.24); brak = bez zakładki ANALIZA. */
  analysis?: Analysis | null;
  /** Proponowana kalibracja ocen (ms) z nazwą zestawu sprzętu; null = nie ma czego poprawiać. */
  calib?: { current: number; suggested: number; set: string } | null;
}

type ResView = 'stats' | 'goals' | 'sections' | 'analysis';

/** Analiza gry jako HTML (wyniki w grze); `calib` dodaje wiersz z propozycją kalibracji. */
export function analysisHtml(a: Analysis, calib?: { current: number; suggested: number; set: string } | null, applied = false): string {
  const ms = (v: number) => `${v > 0 ? '+' : ''}${Math.round(v)} ms`;
  const side = Math.abs(a.median) < CALIB_MIN_SHIFT ? t('an.onTime') : a.median > 0 ? t('an.late') : t('an.early');
  const onTime = a.hits - a.early - a.late;
  const peak = Math.max(1, ...a.hist);
  const mid = a.hist.length / 2;
  const hist = a.hist
    .map((n, i) => `<i class="${i < mid ? 'e' : 'l'}${Math.abs(i - mid + 0.5) < 1.6 ? ' c' : ''}" style="height:${n ? Math.max(6, Math.round((n / peak) * 100)) : 0}%"></i>`)
    .join('');
  const lanes = a.lanes.miss
    .map((miss, l) => ({ miss, hit: a.lanes.hit[l] ?? 0, l }))
    .filter((x) => x.l < 5 || x.miss + x.hit > 0)
    .map((x) => `<span class="an-lane l${x.l}"><i></i><b>${x.miss}</b></span>`)
    .join('');
  const types = NOTE_TYPES.filter((k) => a.types[k])
    .map((k) => {
      const [hit, total] = a.types[k]!;
      const pct = total ? Math.floor((hit / total) * 100) : 100;
      return `<div class="an-type"><span>${esc(t(`an.type.${k}` as never))}</span><span class="res-sec-bar ${pct === 100 ? 'full' : pct >= 90 ? 'great' : pct >= 70 ? 'good' : 'low'}"><i style="width:${pct}%"></i></span><span class="an-pct">${pct}%</span><span class="an-n">${hit}/${total}</span></div>`;
    })
    .join('');
  const cal = calib
    ? `<div class="an-calib${applied ? ' done' : ''}" data-act="calib">${esc(applied ? t('an.calibDone', { ms: calib.suggested, set: calib.set }) : t('an.calib', { from: calib.current, to: calib.suggested, set: calib.set }))}</div>`
    : '';
  return (
    `<div class="an">` +
    `<div class="an-head"><span>${esc(t('an.timing'))}</span><b>${esc(side)}</b><em>${esc(t('an.median'))} ${esc(ms(a.median))} · ${esc(t('an.mean'))} ${esc(ms(a.mean))}</em></div>` +
    `<div class="an-split"><span class="e">${esc(t('an.earlyN'))} <b>${a.early}</b></span><span class="c">${esc(t('an.onTimeN'))} <b>${onTime}</b></span><span class="l">${esc(t('an.lateN'))} <b>${a.late}</b></span></div>` +
    `<div class="an-hist">${hist}</div><div class="an-axis"><span>−150 ms</span><span>0</span><span>+150 ms</span></div>` +
    `<div class="an-sub">${esc(t('an.lanes'))}<span class="an-over">${esc(t('an.overstrum'))} <b>${a.overstrum}</b></span></div><div class="an-lanes">${lanes}</div>` +
    `<div class="an-sub">${esc(t('an.types'))}</div><div class="an-types">${types}</div>` +
    cal +
    `</div>`
  );
}

/** Ekran wyników po utworze. */
const paidNow = new WeakMap<object, string>();
/** Napis z zarobkiem: kwoty „+N UC” liczą się od zera (0.6.24), każda raz na wynik (`owner`), bo napis setlisty zmienia się co sekundę. */
export function payNote(el: HTMLElement, text: string, owner: object): void {
  const sums = [...text.matchAll(/\+([\d,]+) UC/g)].map((m) => Number(m[1]!.replace(/,/g, '')));
  el.innerHTML = esc(text).replace(/\+([\d,]+) UC/g, '<b class="rs-uc">+$1 UC</b>');
  const all = sums.join();
  if (!all || paidNow.get(owner) === all || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  paidNow.set(owner, all);
  const start = performance.now();
  const step = (now: number) => {
    const boxes = el.querySelectorAll('.rs-uc');
    const k = Math.min(1, Math.max(0, (now - start) / 1100));
    if (!el.isConnected || paidNow.get(owner) !== all) return;
    boxes.forEach((b, i) => {
      b.textContent = `+${formatScore(sums[i]! * (1 - (1 - k) ** 3) + 1e-6)} UC`;
      b.classList.toggle('run', k < 1);
    });
    if (k < 1) requestAnimationFrame(step);
  };
  step(start);
}

export class ResultsScreen extends Screen {
  data: ResultData | null = null;
  /** „Ćwicz tę sekcję” (indeks sekcji z `data.sections`). */
  onPractice: (index: number) => void = () => {};
  /** Zastosuj proponowaną kalibrację (ms). */
  onCalibrate: (ms: number) => void = () => {};
  /** OBEJRZYJ: powtórka tej gry (0.6.18). */
  onWatch: () => void = () => {};
  /** Zakładka panelu: wynik, sekcje albo analiza (← →). */
  private view: ResView = 'stats';
  private calibApplied = false;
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
      if (act === 'watch') this.onWatch();
      if (act === 'tab') this.setView((e.target as HTMLElement).closest<HTMLElement>('[data-act]')!.dataset.arg as ResView);
      if (act === 'calib') this.applyCalib();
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

  /** Dostępne zakładki: WYNIK zawsze, SEKCJE i ANALIZA, gdy są dane. */
  private views(): ResView[] {
    const d = this.data;
    const out: ResView[] = ['stats'];
    if (d?.goals?.length) out.push('goals');
    if (d?.sections?.length) out.push('sections');
    if (d?.analysis) out.push('analysis');
    return out;
  }

  private setView(v: ResView): void {
    if (v === this.view || !this.views().includes(v)) return;
    this.view = v;
    this.render();
  }

  private applyCalib(): void {
    const c = this.data?.calib;
    if (!c || this.calibApplied) return;
    this.calibApplied = true;
    this.onCalibrate(c.suggested);
    this.render();
  }

  private goalsHtml(d: ResultData): string {
    const rows = d.goals!.map((g) => `<div class="rs-goal${g.done ? ' done' : ''}"><i>${g.done ? '✔' : '✖'}</i>${esc(g.text)}</div>`).join('');
    return `<div class="rs-goals">${rows}<p>${esc(d.goalsPaid ? t('goal.paid', { uc: formatScore(d.goalsPaid) }) : t('goal.note'))}</p></div>`;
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

  /** Lewy panel, zakładka WYNIK: wynik, kafelki i paski ocen jak na makiecie autora (2026-12-11). */
  /** Rozstrzygnięcie pojedynku z duchem (0.4.27). */
  private ghostHtml(d: ResultData): string {
    if (!d.ghost) return '';
    const diff = Math.floor(d.score) - d.ghost.score;
    const key = diff > 0 ? 'gh.won' : diff < 0 ? 'gh.lost' : 'gh.tie';
    const cls = diff > 0 ? 'win' : diff < 0 ? 'lose' : 'tie';
    return `<span class="rs-ghost ${cls}">${esc(t(key, { nick: d.ghost.nick, diff: formatScore(Math.abs(diff)) }))}</span>`;
  }

  /** Napis setlisty bez przerysowania ekranu (odliczanie co sekundę). */
  setNote(text: string | null): void {
    if (this.data) this.data.setlist = text;
    const el = this.el.querySelector<HTMLElement>('.rs-setlist');
    if (!el) return;
    el.hidden = !text;
    payNote(el, text ?? '', this.data ?? el);
  }

  private statsHtml(d: ResultData): string {
    const c = d.counts;
    const all = Math.max(1, c.perfect + c.good + c.ok + c.miss);
    const bar = (cls: string, label: string, n: number) =>
      `<div class="rs-bar ${cls}"><i style="width:${Math.max(4, Math.round((n / all) * 100))}%"></i><span>${esc(label)}</span><b>${n}</b></div>`;
    const tile = (label: string, value: string) => `<div class="rs-tile"><span>${esc(label)}</span><b>${value}</b></div>`;
    const acc = d.accuracy * 100;
    const meter = `<span class="rs-meter"><i style="left:${Math.min(100, Math.max(0, acc))}%"></i></span>`;
    return (
      `<div class="rs-total"><span>${esc(t('res.total'))}</span><b>${formatScore(d.score)}</b></div>` +
      `<div class="rs-best">${this.ghostHtml(d)}${d.newBest ? `★ ${esc(t('res.newBestShort'))} ★` : ''}</div>` +
      `<div class="rs-grid"><div class="rs-tiles">` +
      tile(t('res.maxCombo'), String(d.maxCombo)) +
      tile(t('res.accuracy'), `${meter}${acc.toFixed(1)}%`) +
      tile(t('res.stars'), `<span class="res-stars">${starsHtml(d.stars, 5, d.rank === 'S')}</span>`) +
      tile(t('res.ultra'), `<em>⚡</em>${esc(d.phrases)}`) +
      `</div><div class="rs-bars">` +
      bar('c-perfect', t('res.perfect'), c.perfect) +
      bar('c-good', t('res.good'), c.good) +
      bar('c-ok', t('res.ok'), c.ok) +
      bar('c-miss', t('res.miss'), c.miss) +
      `</div></div>`
    );
  }

  /** Prawy panel: najlepsi gracze serwera albo własne wyniki (bez serwera). */
  private boardHtml(d: ResultData): string {
    const MAX = 7;
    type Row = { label: string; score: number; rank: string; stars: number; device?: PlayDevice; strum?: boolean; me: boolean };
    // Tylko tabela tej gry (tryb strumu + modyfikatory, autor 2026-12-17).
    const inTable = <T extends { strum?: boolean; mods?: string }>(list: T[]) => (d.table ? list.filter((s) => tableOf(s) === d.table) : list);
    const board = d.board ? inTable(d.board) : null;
    const top = inTable(d.top);
    const ownRow = d.place >= 0 ? d.top[d.place] : undefined;
    const rows: Row[] = board?.length
      ? board.map((s) => ({ label: s.nick, score: s.score, rank: s.rank, stars: s.stars, device: s.device, strum: s.strum, me: false }))
      : top.map((s) => ({ label: new Date(s.date).toLocaleDateString(), score: s.score, rank: s.rank, stars: s.stars, device: s.device, strum: s.strum, me: s === ownRow }));
    // Bieżący wynik w tabeli serwera: ten sam nick i wynik, czas zapisu bliski (serwer stawia własny czas).
    if (board?.length && d.current) {
      const cur = d.current;
      const i = board.findIndex((b) => b.nick === d.me && b.score === Math.floor(d.score) && Math.abs(b.date - cur) < 120000);
      if (i >= 0) rows[i]!.me = true;
    }
    let shown = rows.slice(0, MAX).map((r, i) => ({ r, i }));
    const mine = rows.findIndex((r) => r.me);
    if (mine >= MAX) shown = [...shown.slice(0, MAX - 1), { r: rows[mine]!, i: mine }];
    const list = shown
      .map(
        ({ r, i }) =>
          `<div class="rs-row${r.me ? ' me' : ''}"><span class="rs-n">${i + 1}.</span><span class="rs-nick">${board?.length ? nickHtml(r.label) : esc(r.label)}</span>` +
          `<span class="rs-sc">${formatScore(r.score)} <small>(${r.rank})</small></span>` +
          `<span class="rs-ic">${i < 3 ? CUPS[i] : ''}${playIconsHtml(r.device, r.strum)}</span>` +
          `<span class="rs-st">${starsHtml(r.stars, 5, r.rank === 'S')}</span></div>`,
      )
      .join('');
    return (
      `<div class="rs-head"><span>${esc(t(board?.length ? 'res.boardTitle' : 'res.topTitle'))}</span><em>${esc(d.partText)}</em></div>` +
      (d.table ? `<div class="rs-table">${esc(tableLabel(d.table, tAny))}</div>` : '') +
      `<div class="rs-rows">${list || `<div class="rs-empty">—</div>`}</div>` +
      (d.autoplay ? `<div class="rs-note">${esc(t('res.notSaved'))}</div>` : d.notSaved ? `<div class="rs-note">${esc(t(d.notSaved === 'metronome' ? 'res.notSavedMetronome' : 'res.notSavedZero'))}</div>` : '')
    );
  }

  render(): void {
    const watch = this.data?.watch ? ` <button data-act="watch">${esc(t('res.watch'))} (${esc(btn('fav'))})</button>` : '';
    const d = this.data;
    if (!d) return;
    const fresh = d !== this.shownData;
    if (fresh) {
      // Nowy wynik: zaczynamy od zakładki WYNIK, w sekcjach zaznaczona najsłabsza.
      this.shownData = d;
      this.view = 'stats';
      this.secSel = Math.max(0, d.weakest ?? 0);
      this.calibApplied = false;
    }
    const views = this.views();
    const hasSecs = views.length > 1;
    const tabName: Record<ResView, string> = { stats: t('res.tabStats'), sections: t('res.tabSections'), analysis: t('res.tabAnalysis'), goals: `${t('res.tabGoals')} ${d.goals?.filter((g) => g.done).length ?? 0}/${d.goals?.length ?? 0}` };
    const tabs = hasSecs
      ? `<div class="res-tabs rs-tabs">${views.map((v) => `<button data-act="tab" data-arg="${v}" class="${this.view === v ? 'on' : ''}">${esc(tabName[v])}</button>`).join('')}</div>`
      : '';
    const body = this.view === 'goals' ? this.goalsHtml(d) : this.view === 'sections' ? this.sectionsHtml(d) : this.view === 'analysis' && d.analysis ? analysisHtml(d.analysis, d.calib, this.calibApplied) : this.statsHtml(d);
    this.el.innerHTML =
      `<div class="rs${d.setlist ? ' with-note' : ''}">` +
      `<div class="rs-banner"><div class="rs-banner-m"><span class="rs-title">${esc(d.title)}</span></div></div>` +
      `<div class="rs-badge rank-${d.rank}${d.fullCombo ? ' fc' : ''}${fresh ? '' : ' still'}">` +
      `<div class="rs-badge-body">${wingSvg(false)}<div class="rs-shield"><span>${d.rank}</span></div>${wingSvg(true)}</div>${d.fullCombo ? `<em class="rs-fc">${esc(t('res.fullCombo'))}</em>` : ''}<i class="rs-spark s1">✦</i><i class="rs-spark s2">✦</i><i class="rs-spark s3">✦</i></div>` +
      `<div class="rs-panels"><section class="rs-panel rs-left${this.view !== 'stats' ? ' secs' : ''}">${tabs}${body}</section>` +
      `<section class="rs-panel rs-right">${this.boardHtml(d)}</section></div>` +
      `<div class="rs-setlist"${d.setlist ? '' : ' hidden'}>${esc(d.setlist ?? '')}</div></div>` +
      (this.view === 'sections'
        ? `<div class="screen-hint"><button data-act="practice">${esc(t('res.practice'))} (${esc(btn('confirm'))})</button> <button data-act="continue">${esc(t('res.continue'))} (${esc(btn('back'))})</button> <button data-act="replay">${esc(t('res.replay'))} (${esc(btn('alt'))})</button>${watch} · ${esc(t('res.tabsHint'))}</div>`
        : this.view === 'analysis' && d.calib && !this.calibApplied
          ? `<div class="screen-hint"><button data-act="calib">${esc(t('an.apply'))} (${esc(btn('confirm'))})</button> <button data-act="continue">${esc(t('res.continue'))} (${esc(btn('back'))})</button> <button data-act="replay">${esc(t('res.replay'))} (${esc(btn('alt'))})</button>${watch} · ${esc(t('res.tabsHint'))}</div>`
          : `<div class="screen-hint"><button data-act="continue">${esc(t('res.continue'))} (${esc(btn('confirm'))})</button> <button data-act="replay">${esc(t('res.replay'))} (${esc(btn('alt'))})</button>${watch}${hasSecs ? ` · ${esc(t('res.tabsHint'))}` : ''}</div>`);
    if (this.view === 'sections') this.el.querySelector('.res-sec.sel')?.scrollIntoView({ block: 'nearest' });
    // Za długi tytuł na belce przesuwa się jak na liście utworów.
    const tl = this.el.querySelector<HTMLElement>('.rs-title');
    const box = tl?.parentElement;
    if (tl && box && tl.scrollWidth > box.clientWidth) {
      tl.style.setProperty('--rs-shift', `${box.clientWidth - tl.scrollWidth}px`);
      tl.classList.add('run');
    }
  }

  key(e: KeyboardEvent): boolean {
    if (e.code !== 'F4' || !this.data?.watch) return false;
    if (!e.repeat) this.onWatch();
    return true;
  }

  nav(n: Nav): void {
    const secs = this.data?.sections ?? [];
    if (n === 'left' || n === 'right') {
      const v = this.views();
      const i = v.indexOf(this.view) + (n === 'right' ? 1 : -1);
      return this.setView(v[Math.max(0, Math.min(v.length - 1, i))]!);
    }
    if (this.view === 'analysis' && n === 'confirm' && this.data?.calib && !this.calibApplied) return this.applyCalib();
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
    else if (n === 'fav' && this.data?.watch) this.onWatch();
  }
}

/** Wynik z listy OSTATNIO GRANE (serwer: `/api/stats/scores`, bez serwera: lokalna tabela). */
export interface RecentScore {
  score: number;
  stars: number;
  rank: string;
  date: number;
  accuracy?: number;
  maxCombo?: number;
  sections?: { name: string | null; hit: number; total: number }[];
  analysis?: Analysis;
  device?: PlayDevice;
  strum?: boolean;
  mods?: string;
  nick: string | null;
  title: string;
  artist: string;
  instrument: string;
  difficulty: string;
  /** Jest dokładny zapis gry; `key` = partia, pod którą serwer go trzyma. */
  replay?: boolean;
  key?: string;
}

export interface RecentPage {
  entries: RecentScore[];
  page: number;
  pages: number;
}

type HsTab = 'recent' | 'mine' | 'all' | 'coop';

/** Wszystko, co wiadomo o wyniku (okno szczegółów pod Enterem, autor 2026-12-17). */
interface ScoreDetail {
  title: string;
  artist: string;
  date: number;
  score: number;
  stars: number;
  rank?: string;
  instrument?: string;
  difficulty?: string;
  nick?: string | null;
  accuracy?: number;
  maxCombo?: number;
  device?: PlayDevice;
  strum?: boolean;
  mods?: string;
  /** undefined = nie wiadomo jeszcze (można dociągnąć z serwera), null = brak. */
  sections?: { name: string | null; hit: number; total: number }[] | null;
  /** Analiza gry (0.4.24), przychodzi z serwera razem z sekcjami. */
  analysis?: Analysis | null;
  team?: TeamPlayer[];
  /** Obejrzyj tę grę (0.6.18); brak = nie ma dokładnego zapisu. */
  watch?: (() => void) | null;
}

/** Odmiana „wynik / wyniki / wyników”. */
function countKey(n: number): Key {
  if (n === 1) return 'hs.count1';
  const d = n % 10;
  const dd = n % 100;
  return d >= 2 && d <= 4 && (dd < 12 || dd > 14) ? 'hs.count2' : 'hs.count5';
}

/**
 * Najlepsze wyniki (od 0.4.9 w stylu „Kto gra?” i lobby, makieta zatwierdzona przez autora 2026-12-17):
 * ramka na całą wysokość, złoty tytuł, zakładki w okienku, utwory jako panele, wyniki jako wiersze-panele
 * z zaznaczeniem ↑ ↓. Zakładki: OSTATNIO GRANE (jak „Wyniki” w /stats), MOJE, WSZYSCY GRACZE, KOOPERACJA.
 */
export class HighScoresScreen extends Screen {
  table: ScoreTable = {};
  /** Najlepsi gracze serwera na każdej partii (gdy są profile). */
  boards: PartBoard[] | null = null;
  /** Wyniki drużyn z kooperacji (serwer albo lokalne). */
  teams: SongTeams[] | null = null;
  me: string | null = null;
  tab: HsTab = 'mine';
  /** Strona wyników z serwera (null = gra bez serwera: ostatnio grane z lokalnej tabeli). */
  loadRecent: ((page: number, q: string) => Promise<RecentPage>) | null = null;
  onTab: () => void = () => {};
  /**
   * Wybrana tabela (autor 2026-12-17, 0.4.22: tryb bez strumu / ze strumem i każdy zestaw modyfikatorów osobno);
   * `any` = wszystkie, tak otwiera się ekran (autor 2026-12-25); klik, Tab / Ⓧ otwiera listę tabel.
   */
  tableSel = 'any';
  defaultTable: () => string = () => 'any';
  /** Tabele z danymi w bieżącej zakładce i zaznaczona na otwartej liście (null = zamknięta). */
  private tableIds: string[] = [];
  private tablePick: number | null = null;

  private recent: RecentScore[] = [];
  private recentPage = -1;
  private recentPages = 1;
  private recentLoading = false;
  private recentQuery = '';
  private recentTimer = 0;
  private recentToken = 0;
  private recentFails = 0;
  /** Ostatnio grane pokazują domyślnie wszystkie tabele: filtr trybu gracza chował gry ze strumem. */
  private recentTable = 'any';

  private query = '';
  private builtLang: string | null = null;
  private search!: HTMLInputElement;
  private sel = 0;
  private rowCount = 0;
  /** Dane wierszy (indeks = `data-i`) i otwarte okno szczegółów. */
  private details: ScoreDetail[] = [];
  private detail: ScoreDetail | null = null;
  private detailToken = 0;

  /** Zakładki: OSTATNIO GRANE (autor 2026-12-17, pierwsza), MOJE, WSZYSCY GRACZE (z serwerem), KOOPERACJA. */
  private tabs(): HsTab[] {
    return ['recent', 'mine', ...(this.boards ? (['all'] as const) : []), 'coop'];
  }

  constructor(
    parent: HTMLElement,
    private onBack: () => void,
  ) {
    super(parent, 'highscores');
    this.el.addEventListener('click', (e) => {
      const el = e.target as HTMLElement;
      if (this.detail) {
        if (el.closest('[data-watch]')) this.detail.watch?.();
        else if (!el.closest('.hx-detail-box')) this.closeDetail();
        return;
      }
      if (this.tablePick !== null) {
        const item = el.closest<HTMLElement>('[data-pick]');
        return item ? this.setTable(Number(item.dataset.pick)) : this.closeTables();
      }
      if (el.closest('[data-tbl]')) return this.openTables();
      const tab = el.closest<HTMLElement>('[data-tab]')?.dataset.tab as HsTab | undefined;
      if (tab && tab !== this.tab) return this.setTab(tab);
      const row = el.closest<HTMLElement>('[data-i]');
      if (!row) return;
      // Kliknięcie zaznacza, drugie kliknięcie w zaznaczony wiersz otwiera szczegóły.
      const i = Number(row.dataset.i);
      if (i === this.sel) this.openDetail();
      else this.select(i);
    });
  }

  /** Szkielet (raz i po zmianie języka): ramka z tytułem, zakładki i szukanie, lista, podpowiedź. */
  private build(): void {
    this.builtLang = language();
    this.el.innerHTML =
      `<div class="hx-frame"><div class="hx-title">${esc(t('hs.title'))}</div>` +
      `<div class="hx-bar"><div class="hx-tabs"></div><span class="hx-tbl" data-tbl></span><label class="hx-searchbox"><span class="hx-lupa">⌕</span>` +
      `<input class="hx-search" type="search" spellcheck="false" autocomplete="off"></label></div>` +
      `<div class="hx-list"></div></div><div class="hx-tpick"></div><div class="hx-detail" hidden></div><div class="screen-hint"><span></span></div>`;
    this.search = this.el.querySelector('.hx-search')!;
    this.search.placeholder = t('hs.search');
    this.search.value = this.query;
    this.search.addEventListener('input', () => {
      this.query = this.search.value;
      this.sel = 0;
      this.fill();
    });
    const list = this.el.querySelector<HTMLElement>('.hx-list')!;
    // Ostatnio grane z serwera: następna strona, gdy lista dojedzie do końca.
    list.addEventListener('scroll', () => {
      if (this.tab === 'recent' && list.scrollTop + list.clientHeight > list.scrollHeight - 60) this.moreRecent();
    });
  }

  show(): void {
    super.show();
    this.search.focus({ preventScroll: true });
  }

  /** Nowe otwarcie ekranu: lista ostatnio granych od nowa. */
  reset(): void {
    this.detail = null;
    this.recent = [];
    this.recentPage = -1;
    this.recentPages = 1;
    this.recentToken++;
    this.recentLoading = false;
    this.recentFails = 0;
    this.sel = 0;
    this.tableSel = 'any';
    this.recentTable = 'any';
    this.tablePick = null;
    if (this.builtLang) this.drawTables();
  }

  /** Tabela wybrana w bieżącej zakładce. */
  private get shownTable(): string {
    return this.tab === 'recent' ? this.recentTable : this.tableSel;
  }

  private get tableList(): string[] {
    return ['any', ...this.tableIds];
  }

  private openTables(): void {
    this.tablePick = Math.max(0, this.tableList.indexOf(this.shownTable));
    this.drawTables();
  }

  private closeTables(): void {
    this.tablePick = null;
    this.drawTables();
  }

  private drawTables(): void {
    const el = this.el.querySelector<HTMLElement>('.hx-tpick')!;
    const now = this.shownTable;
    el.innerHTML = this.tablePick === null ? '' :
      `<div class="ss-sortbox lm-pick"><div class="ss-sorttitle">${esc(t('tbl.label'))}</div><div class="lm-list">` +
      this.tableList.map((id, i) => `<div class="ss-sortitem${i === this.tablePick ? ' on' : ''}${id === now ? ' cur' : ''}" data-pick="${i}"><span class="ss-sortmark"></span>${esc(id === 'any' ? t('tbl.any') : tableLabel(id, tAny))}</div>`).join('') +
      `</div><div class="ss-sorthint">${esc(t('mp.pickHint'))}</div></div>`;
    el.querySelector('.on')?.scrollIntoView({ block: 'nearest' });
  }

  private setTable(i: number): void {
    const next = this.tableList[i] ?? 'any';
    this.closeTables();
    if (this.tab === 'recent') this.recentTable = next;
    else this.tableSel = next;
    this.sel = 0;
    this.render();
  }

  key(e: KeyboardEvent): boolean {
    if (this.detail) return false;
    if (this.tablePick !== null) return e.key.length === 1;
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

  private setTab(tab: HsTab): void {
    this.tab = tab;
    this.sel = 0;
    this.onTab();
    this.render();
  }

  /** Czy wiersz pasuje do szukania (każde słowo w nicku, tytule, wykonawcy, partii albo poziomie). */
  private matches(...fields: string[]): boolean {
    const words = this.query.toLocaleLowerCase().split(/\s+/).filter(Boolean);
    if (!words.length) return true;
    const hay = fields.join(' ').toLocaleLowerCase();
    return words.every((w) => hay.includes(w));
  }

  // --- Wiersze ---------------------------------------------------------------

  private part(instrument: string, difficulty: string): string {
    return `<span class="hx-part">${esc(instrumentLabel(instrument))} · ${esc(difficultyLabel(difficulty))}</span>`;
  }

  private place(n: number): string {
    return `<span class="hx-place${n <= 3 ? ` p${n}` : ''}">${n}</span>`;
  }

  private nick(nick: string | null): string {
    const me = !!nick && nick === this.me;
    return `<span class="hx-nick${me ? ' me' : ''}">${me ? '<span class="hx-star">★</span>' : ''}${nickHtml(nick ?? '')}</span>`;
  }

  private tail(score: number, rank: string, stars: number, device?: PlayDevice, strum?: boolean, mods?: string): string {
    // Przy WSZYSTKICH TABELACH znaczek modyfikatorów (w jednej tabeli wszystkie mają te same).
    const tag = this.shownTable === 'any' && modsTag(mods, tAny) ? `<span class="hx-mods">${esc(modsTag(mods, tAny))}</span>` : '';
    return (
      `<span class="hx-ic">${tag}${playIconsHtml(device, strum)}</span><span class="hx-score">${formatScore(score)}</span>` +
      `<span class="hx-rank rank-${esc(rank)}">${esc(rank)}</span><span class="hx-stars">${starsHtml(Math.min(5, stars), 5, rank === 'S')}</span>`
    );
  }

  private when(date: number): string {
    const d = new Date(date);
    const day = d.toLocaleDateString(language() === 'pl' ? 'pl-PL' : 'en-GB', { day: '2-digit', month: '2-digit' });
    const time = d.toLocaleTimeString(language() === 'pl' ? 'pl-PL' : 'en-GB', { hour: '2-digit', minute: '2-digit' });
    return `<span class="hx-when">${esc(day)} <small>${esc(time)}</small></span>`;
  }

  private song(title: string, artist: string, count: number, rows: string): string {
    return (
      `<div class="hx-song"><div class="hx-head"><span class="hx-st">${esc(title)}</span><span class="hx-sa">· ${esc(artist)}</span>` +
      `<span class="hx-cnt">${esc(t(countKey(count), { n: count }))}</span></div>${rows}</div>`
    );
  }

  private fill(): void {
    const tabsEl = this.el.querySelector<HTMLElement>('.hx-tabs')!;
    const tabs = this.tabs();
    if (!tabs.includes(this.tab)) this.tab = 'mine';
    tabsEl.innerHTML = tabs.map((k) => `<span class="${this.tab === k ? 'on' : ''}" data-tab="${k}">${esc(t(`hs.${k}` as Key))}</span>`).join('');
    this.el.querySelector('.screen-hint span')!.innerHTML = esc(t('hs.hint'));
    const list = this.el.querySelector<HTMLElement>('.hx-list')!;
    list.className = `hx-list t-${this.tab}`;
    let i = 0;
    this.details = [];
    const row = (cls: string, body: string, d: ScoreDetail) => {
      this.details[i] = d;
      return `<div class="hx-row${cls}" data-i="${i++}">${body}</div>`;
    };
    const empty = (key: Key) => `<div class="hx-empty">${esc(t(key))}</div>`;
    const searching = !!this.query.trim();
    let html = '';
    // Tabele z danymi w tej zakładce (gracz ma zawsze swoją) i filtr wybranej.
    const ids = new Set<string>([this.defaultTable()].filter((x) => x !== 'any'));
    const okTable = (r: { strum?: boolean; mods?: string }) => {
      ids.add(tableOf(r));
      return this.shownTable === 'any' || tableOf(r) === this.shownTable;
    };

    if (this.tab === 'recent') {
      const local = !this.loadRecent;
      if (!local && this.recentQuery !== this.query.trim()) this.queueRecent();
      if (!local && this.recentPage < 0) this.moreRecent();
      const entries = (local ? this.localRecent() : this.recent).filter(okTable);
      html = entries
        .map((r) =>
          row(
            r.nick && r.nick === this.me ? ' me' : '',
            this.when(r.date) +
              `<span class="hx-rs"><span class="hx-rst">${esc(r.title)}</span><small>${esc(r.artist)}</small></span>` +
              this.part(r.instrument, r.difficulty) +
              this.nick(r.nick) +
              this.tail(r.score, r.rank, r.stars, r.device, r.strum, r.mods),
            { ...r, sections: r.sections ?? (local ? null : undefined) },
          ),
        )
        .join('');
      if (!html) html = local || !this.recentLoading ? empty(searching ? 'hs.noMatch' : 'hs.empty') : '';
      // Filtr tabeli może schować całą stronę: dociągamy następne, aż jest co pokazać.
      if (!local && !this.recentLoading && this.recentPage >= 0 && entries.length < 20) this.moreRecent();
      if (!local && this.recentLoading) html += `<div class="hx-more">…</div>`;
    } else if (this.tab === 'coop') {
      // Kooperacja: utwory po tytule, w utworze drużyny od najlepszego wyniku; skład z partiami.
      const songs = [...(this.teams ?? [])].sort((a, b) => a.title.localeCompare(b.title) || a.artist.localeCompare(b.artist));
      html = songs
        .map((song) => {
          const rows = song.scores.filter((r) =>
            this.matches(song.title, song.artist, ...r.players.flatMap((p) => [p.nick, instrumentLabel(p.instrument), difficultyLabel(p.difficulty)])),
          );
          if (!rows.length) return '';
          const body = rows
            .map((r, n) => {
              // Zestawy zasad mają osobne miejsca; Uproszczony jest oznaczony.
              const rules = rulesetOf(r.players[0]?.mods);
              n = rows.slice(0, n).filter((x) => rulesetOf(x.players[0]?.mods) === rules).length;
              const team = (rules === 'simple' ? `<span class="hx-mods">${esc(t('rules.short.simple'))}</span>` : '') + r.players
                .map(
                  (p) =>
                    `<span class="hx-member${p.nick === this.me && !p.guest ? ' me' : ''}">${p.guest ? esc(p.nick) : nickHtml(p.nick)}${p.guest && this.boards ? ` <i>${esc(t('mp.guestLabel').toLowerCase())}</i>` : ''}` +
                    `<small>${esc(instrumentLabel(p.instrument))} · ${esc(difficultyLabel(p.difficulty))}</small>${playIconsHtml(p.device, p.strum)}</span>`,
                )
                .join('');
              return row('', this.place(n + 1) + `<span class="hx-team">${team}</span><span class="hx-score">${formatScore(r.score)}</span><span class="hx-stars">${starsHtml(Math.min(5, r.stars))}</span>`, {
                title: song.title,
                artist: song.artist,
                date: r.date,
                score: r.score,
                stars: r.stars,
                team: r.players,
                sections: null,
              });
            })
            .join('');
          return this.song(song.title, song.artist, rows.length, body);
        })
        .join('');
      if (!html && this.teams !== null) html = empty(songs.length && searching ? 'hs.noMatch' : 'hs.coopEmpty');
    } else if (this.tab === 'all' && this.boards) {
      // Wszyscy gracze, pogrupowani po utworze (autor): w utworze wyżej trudniejszy poziom, potem wyższy wynik.
      const level = (d: string) => {
        const n = DIFFICULTIES.indexOf(d as (typeof DIFFICULTIES)[number]);
        return n < 0 ? 99 : n;
      };
      const songs = new Map<string, { title: string; artist: string; rows: (BoardRow & { instrument: string; difficulty: string })[] }>();
      for (const p of this.boards) {
        const id = `${p.title} | ${p.artist}`;
        const song = songs.get(id) ?? { title: p.title, artist: p.artist, rows: [] };
        for (const b of p.best) {
          if (!okTable(b)) continue;
          if (!this.matches(b.nick, p.title, p.artist, instrumentLabel(p.instrument), difficultyLabel(p.difficulty))) continue;
          song.rows.push({ ...b, instrument: p.instrument, difficulty: p.difficulty });
        }
        songs.set(id, song);
      }
      html = [...songs.values()]
        .filter((song) => song.rows.length)
        .sort((a, b) => a.title.localeCompare(b.title) || a.artist.localeCompare(b.artist))
        .map((song) => {
          song.rows.sort((a, b) => level(a.difficulty) - level(b.difficulty) || a.instrument.localeCompare(b.instrument) || b.score - a.score);
          let partKey = '';
          let n = 0;
          const body = song.rows
            .map((r) => {
              const k = `${r.instrument}|${r.difficulty}`;
              n = k === partKey ? n + 1 : 1;
              partKey = k;
              return row(r.nick === this.me ? ' me' : '', this.place(n) + this.part(r.instrument, r.difficulty) + this.nick(r.nick) + this.tail(r.score, r.rank, r.stars, r.device, r.strum, r.mods), {
                ...r,
                title: song.title,
                artist: song.artist,
                sections: this.loadRecent ? undefined : null,
              });
            })
            .join('');
          return this.song(song.title, song.artist, song.rows.length, body);
        })
        .join('');
      if (!html) html = empty(this.boards.length && searching ? 'hs.noMatch' : 'hs.empty');
    } else {
      // Moje: każdy wynik gracza (autor 2026-12-10), w partii od najlepszego, z datą zamiast nicku.
      const all = Object.values(this.table)
        .map((s) => ({ ...s, scores: s.scores.filter(okTable) }))
        .filter((s) => s.scores.length);
      const bySong = new Map<string, { title: string; artist: string; parts: typeof all }>();
      for (const s of all) {
        if (!this.matches(this.me ?? '', s.title, s.artist, instrumentLabel(s.instrument), difficultyLabel(s.difficulty))) continue;
        const id = `${s.title} | ${s.artist}`;
        const song = bySong.get(id) ?? { title: s.title, artist: s.artist, parts: [] };
        song.parts.push(s);
        bySong.set(id, song);
      }
      html = [...bySong.values()]
        .sort((a, b) => a.title.localeCompare(b.title) || a.artist.localeCompare(b.artist))
        .map((song) => {
          const parts = song.parts.sort((a, b) => a.instrument.localeCompare(b.instrument) || DIFFICULTIES.indexOf(a.difficulty as never) - DIFFICULTIES.indexOf(b.difficulty as never));
          const body = parts
            .map((s) =>
              s.scores
                .map((b, n) =>
                  row('', this.place(n + 1) + this.part(s.instrument, s.difficulty) + this.when(b.date) + this.tail(b.score, b.rank, b.stars, b.device, b.strum, b.mods), {
                    ...b,
                    title: s.title,
                    artist: s.artist,
                    instrument: s.instrument,
                    difficulty: s.difficulty,
                    nick: this.me,
                    sections: b.sections ?? (this.loadRecent && this.me ? undefined : null),
                  }),
                )
                .join(''),
            )
            .join('');
          return this.song(song.title, song.artist, parts.reduce((a, s) => a + s.scores.length, 0), body);
        })
        .join('');
      if (!html) html = empty(all.length && searching ? 'hs.noMatch' : 'hs.empty');
    }
    // Pusta tabela obok pełnych (np. Klasyczne zaraz po przejściu na nowe zasady): powiedzieć, gdzie są wyniki.
    if (html === empty('hs.empty') && [...ids].some((x) => x !== this.shownTable)) html = empty('hs.otherTable');
    // Okienko tabeli (bez kooperacji: tam każdy gracz ma swój tryb).
    this.tableIds = [...ids].sort((a, b) => (a.includes('|') ? 1 : 0) - (b.includes('|') ? 1 : 0) || a.localeCompare(b));
    const tblEl = this.el.querySelector<HTMLElement>('.hx-tbl')!;
    tblEl.hidden = this.tab === 'coop';
    tblEl.textContent = this.shownTable === 'any' ? t('tbl.any') : tableLabel(this.shownTable, tAny);
    tblEl.title = t('tbl.label');
    const keepTop = list.scrollTop;
    list.innerHTML = html;
    this.rowCount = i;
    this.sel = Math.min(this.sel, Math.max(0, i - 1));
    list.scrollTop = keepTop;
    this.markSel(false);
  }

  /** Ostatnio grane bez serwera: wszystkie wyniki z lokalnej tabeli, od najnowszego. */
  private localRecent(): RecentScore[] {
    const out: RecentScore[] = [];
    for (const s of Object.values(this.table)) {
      if (!this.matches(this.me ?? '', s.title, s.artist, instrumentLabel(s.instrument), difficultyLabel(s.difficulty))) continue;
      for (const b of s.scores) out.push({ ...b, nick: this.me, title: s.title, artist: s.artist, instrument: s.instrument, difficulty: s.difficulty });
    }
    return out.sort((a, b) => b.date - a.date);
  }

  /** Szukanie w ostatnio granych z serwera: nowe zapytanie po krótkiej przerwie w pisaniu. */
  private queueRecent(): void {
    clearTimeout(this.recentTimer);
    this.recentTimer = window.setTimeout(() => {
      this.recentQuery = this.query.trim();
      this.recent = [];
      this.recentPage = -1;
      this.recentPages = 1;
      this.recentToken++;
      this.recentLoading = false;
      this.moreRecent();
    }, 300);
  }

  private moreRecent(): void {
    if (!this.loadRecent || this.recentLoading || this.recentPage + 1 >= this.recentPages) return;
    const token = this.recentToken;
    const page = this.recentPage + 1;
    this.recentLoading = true;
    this.loadRecent(page, this.recentQuery)
      .then((d) => {
        if (token !== this.recentToken) return;
        this.recent.push(...d.entries);
        this.recentPage = d.page;
        this.recentPages = d.pages;
      })
      .catch(() => {
        // Chwilowy brak sieci: następne próby same, zamiast pustej listy do końca sesji.
        if (token !== this.recentToken) return;
        this.recentPages = this.recentPage + 1;
        if (this.recentPages === 0 && this.recentFails++ < 5)
          window.setTimeout(() => {
            if (token !== this.recentToken || !this.isOpen || this.tab !== 'recent') return;
            this.recentPages = 1;
            this.fill();
          }, 2000);
      })
      .finally(() => {
        if (token === this.recentToken) this.recentLoading = false;
        if (this.isOpen && this.tab === 'recent') this.fill();
      });
  }

  // --- Zaznaczenie ---------------------------------------------------------------

  private select(i: number): void {
    if (!this.rowCount) return;
    this.sel = Math.max(0, Math.min(this.rowCount - 1, i));
    this.markSel(true);
    // Ostatnio grane z serwera: dociągnięcie następnej strony przy końcu listy.
    if (this.tab === 'recent' && this.sel >= this.rowCount - 5) this.moreRecent();
  }

  private markSel(scroll: boolean): void {
    const list = this.el.querySelector<HTMLElement>('.hx-list');
    if (!list) return;
    list.querySelector('.hx-row.sel')?.classList.remove('sel');
    const el = list.querySelector<HTMLElement>(`.hx-row[data-i="${this.sel}"]`);
    if (!el) return;
    el.classList.add('sel');
    if (!scroll) return;
    // Pierwszy wiersz utworu: widać też nagłówek utworu.
    const head = el.previousElementSibling?.classList.contains('hx-head') ? (el.parentElement as HTMLElement) : el;
    const top = head.offsetTop - list.offsetTop;
    const bottom = el.offsetTop - list.offsetTop + el.offsetHeight;
    if (top < list.scrollTop) list.scrollTop = top - 2;
    else if (bottom > list.scrollTop + list.clientHeight) list.scrollTop = bottom - list.clientHeight + 2;
  }

  nav(n: Nav): void {
    if (this.detail) {
      const box = this.el.querySelector<HTMLElement>('.hx-dbody');
      if (n === 'up' || n === 'down') box?.scrollBy(0, n === 'up' ? -20 : 20);
      else if (n === 'pageUp' || n === 'pageDown') box?.scrollBy(0, n === 'pageUp' ? -80 : 80);
      else if (n === 'confirm' && this.detail.watch) this.detail.watch();
      else if (n === 'back' || n === 'confirm') this.closeDetail();
      return;
    }
    if (this.tablePick !== null) {
      const step = n === 'up' ? -1 : n === 'down' ? 1 : n === 'pageUp' ? -6 : n === 'pageDown' ? 6 : 0;
      if (step) {
        this.tablePick = Math.max(0, Math.min(this.tableList.length - 1, this.tablePick + step));
        this.drawTables();
      } else if (n === 'confirm') this.setTable(this.tablePick);
      else if (n === 'back' || n === 'alt') this.closeTables();
      return;
    }
    if (n === 'confirm') return this.openDetail();
    if (n === 'left' || n === 'right') {
      const tabs = this.tabs();
      const i = tabs.indexOf(this.tab);
      return this.setTab(tabs[(i + (n === 'right' ? 1 : tabs.length - 1)) % tabs.length]);
    }
    if (n === 'alt' && this.tab !== 'coop') return this.openTables();
    if (n === 'up' || n === 'down') return this.select(this.sel + (n === 'up' ? -1 : 1));
    if (n === 'pageUp' || n === 'pageDown') return this.select(this.sel + (n === 'pageUp' ? -8 : 8));
    if (n === 'back') this.onBack();
  }

  // --- Szczegóły wyniku (Enter, autor 2026-12-17: jak sekcje w /stats, plus wszystko, co zbieramy) ---

  private openDetail(): void {
    const d = this.details[this.sel];
    if (!d) return;
    this.detail = d;
    d.watch ??= this.watchOf(d);
    this.renderDetail();
    if (d.sections === undefined) void this.findSections(d);
  }

  private closeDetail(): void {
    this.detail = null;
    this.detailToken++;
    this.renderDetail();
  }

  /** Powtórka wyniku: `found` to ten sam wynik z serwera (albo nic, gdy gra działa bez niego). */
  watchOf: (d: Pick<ScoreDetail, 'score' | 'date' | 'nick' | 'instrument' | 'difficulty' | 'mods' | 'title' | 'team'>, found?: RecentScore) => (() => void) | null = () => null;

  /** Sekcje są tylko w bazie serwera: szukamy tej gry w liście wyników (po tytule, potem data, gracz i partia). */
  private async findSections(d: ScoreDetail): Promise<void> {
    const token = ++this.detailToken;
    let found: RecentScore | undefined;
    try {
      for (let page = 0, pages = 1; page < Math.min(pages, 5) && !found; page++) {
        const res = await this.loadRecent!(page, d.title);
        pages = res.pages;
        found = res.entries.find(
          (e) => Math.abs(e.date - d.date) < 2000 && e.nick === d.nick && e.instrument === d.instrument && e.difficulty === d.difficulty && e.score === d.score,
        );
      }
    } catch {
      // brak serwera: zostaje „brak danych”
    }
    if (token !== this.detailToken || this.detail !== d) return;
    d.watch = this.watchOf(d, found);
    d.sections = found?.sections?.length ? found.sections : null;
    d.analysis = found?.analysis ?? null;
    if (found) {
      d.accuracy ??= found.accuracy;
      d.maxCombo ??= found.maxCombo;
    }
    this.renderDetail();
  }

  private renderDetail(): void {
    const box = this.el.querySelector<HTMLElement>('.hx-detail');
    if (!box) return;
    const d = this.detail;
    box.hidden = !d;
    if (!d) return;
    const lang = language() === 'pl' ? 'pl-PL' : 'en-GB';
    const date = new Date(d.date).toLocaleString(lang, { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' });
    const cell = (label: string, value: string) => `<div class="hx-dcell"><span>${esc(label)}</span><b>${value}</b></div>`;
    const secs = d.sections;
    const misses = secs ? secs.reduce((a, s) => a + Math.max(0, s.total - s.hit), 0) : null;
    const notes = secs ? secs.reduce((a, s) => a + s.total, 0) : null;
    const cells = [
      cell(t('hs.d.score'), formatScore(d.score)),
      d.rank ? cell(t('hs.d.rank'), `<span class="hx-rank rank-${esc(d.rank)}">${esc(d.rank)}</span>`) : '',
      cell(t('hs.d.stars'), `<span class="hx-stars">${starsHtml(Math.min(5, d.stars), 5, d.rank === 'S')}</span>`),
      d.accuracy != null ? cell(t('hs.d.accuracy'), `${(d.accuracy * 100).toFixed(1)}%`) : '',
      d.maxCombo != null ? cell(t('hs.d.combo'), formatScore(d.maxCombo)) : '',
      misses != null ? cell(t('hs.d.misses'), `${formatScore(misses)}${notes ? ` <small>/ ${formatScore(notes)}</small>` : ''}`) : '',
    ].join('');
    const who = d.team
      ? d.team
          .map(
            (p) =>
              `<div class="hx-dmember"><b>${p.guest ? esc(p.nick) : nickHtml(p.nick)}</b>${p.guest ? ` <i>${esc(t('mp.guestLabel').toLowerCase())}</i>` : ''}` +
              `<span class="hx-part">${esc(instrumentLabel(p.instrument))} · ${esc(difficultyLabel(p.difficulty))}</span>${playIconsHtml(p.device, p.strum)}</div>`,
          )
          .join('')
      : `<div class="hx-dmember">${d.nick ? `<b>${nickHtml(d.nick)}</b>` : ''}` +
        (d.instrument ? `<span class="hx-part">${esc(instrumentLabel(d.instrument))} · ${esc(difficultyLabel(d.difficulty ?? ''))}</span>` : '') +
        `${playIconsHtml(d.device, d.strum)}<span class="hx-dplay">${esc(tableLabel(tableOf(d), tAny))}</span></div>`;
    let secHtml: string;
    if (secs) {
      let weak = -1;
      secs.forEach((s, i) => {
        if (s.total && s.hit < s.total && (weak < 0 || s.hit / s.total < secs[weak].hit / secs[weak].total)) weak = i;
      });
      secHtml = secs
        .map((s, i) => {
          const pct = s.total ? Math.floor((s.hit / s.total) * 100) : 100;
          const miss = s.total - s.hit;
          const name = s.name ? s.name.charAt(0).toUpperCase() + s.name.slice(1) : t('hs.d.part', { n: i + 1 });
          return (
            `<div class="hx-dsrow${i === weak ? ' weak' : ''}"><span class="hx-dsname">${esc(name)}${i === weak ? ` <em>${esc(t('res.weakest'))}</em>` : ''}</span>` +
            `<span class="hx-dsbar"><i style="width:${pct}%"></i></span><span class="hx-dspct">${pct}%</span>` +
            `<span class="hx-dsn">${s.hit}/${s.total}</span><span class="hx-dsmiss">${miss ? esc(t('res.secMiss', { n: miss })) : ''}</span></div>`
          );
        })
        .join('');
    } else {
      secHtml = `<div class="hx-dnone">${esc(t(secs === undefined ? 'hs.d.loading' : d.team ? 'hs.d.noSecTeam' : 'hs.d.noSec'))}</div>`;
    }
    box.innerHTML =
      `<div class="hx-detail-box"><div class="hx-dtitle"><span class="hx-st">${esc(d.title)}</span><span class="hx-sa">· ${esc(d.artist)}</span></div>` +
      // Od 0.4.49 (autor 2026-12-18) wszystko pod tytułem przewija się razem, jak jedna strona.
      `<div class="hx-dbody"><div class="hx-dwhen">${esc(t('hs.d.when', { date }))}</div>${who}<div class="hx-dcells">${cells}</div>` +
      (d.analysis ? `<div class="hx-dsech">${esc(t('res.tabAnalysis'))}</div><div class="hx-dan">${analysisHtml(d.analysis)}</div>` : '') +
      `<div class="hx-dsech">${esc(t('hs.d.sections'))}</div><div class="hx-dsec">${secHtml}</div></div>` +
      (d.watch ? `<button class="hx-watch" data-watch>▶ ${esc(t('res.watch'))}</button>` : '') +
      `<div class="hx-dhint">${esc(t(d.watch ? 'hs.d.hintWatch' : 'hs.d.hint'))}</div></div>`;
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
  }

  /**
   * Od 0.4.16 (autor 2026-12-17) w stylu ustawień i JAK GRAĆ: ramka ze złotym tytułem, każda sekcja `cr.body`
   * (od nagłówka `<h3>` do następnego) jako panel; przewijanie zwykłe (sekcje są długie, zaznaczenia nie ma). Enter nic nie zamyka.
   */
  render(): void {
    const version = typeof __APP_VERSION__ === 'string' ? __APP_VERSION__ : '';
    const sections = t('cr.body')
      .split('<h3>')
      .filter((part) => part.trim())
      .map((part) => `<section class="cr-sec"><h3>${part}</section>`)
      .join('');
    this.el.innerHTML =
      `<div class="hx-frame cr-frame"><div class="hx-title">${esc(t('cr.title'))}</div>` +
      `<div class="credits-body">${sections}<div class="cr-version"><span>Ultra Hero ${esc(version)}</span></div></div></div>` +
      `<div class="screen-hint"><span>${esc(t('cr.hint'))}</span></div>`;
  }

  show(): void {
    super.show();
    const body = this.el.querySelector<HTMLElement>('.credits-body');
    if (body) body.scrollTop = 0;
  }

  nav(n: Nav): void {
    const body = this.el.querySelector<HTMLElement>('.credits-body');
    const step = n === 'up' ? -30 : n === 'down' ? 30 : n === 'pageUp' ? -150 : n === 'pageDown' ? 150 : 0;
    if (step && body) body.scrollTop += step;
    else if (n === 'back') this.onBack();
  }
}
