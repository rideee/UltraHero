import { iconize } from './buttonIcons';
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
import bannerLUrl from '../../assets/ui/results/banner-l.webp';
import bannerMUrl from '../../assets/ui/results/banner-m.webp';
import bannerRUrl from '../../assets/ui/results/banner-r.webp';
import cupGoldUrl from '../../assets/ui/results/cup-gold.webp';
import cupSilverUrl from '../../assets/ui/results/cup-silver.webp';
import cupBronzeUrl from '../../assets/ui/results/cup-bronze.webp';

/** Grafiki ekranu wyników wycięte z makiety autora (2026-12-11): ramka okien, belka tytułu, puchary. */
document.documentElement.style.setProperty('--rs-banner-m', `url(${bannerMUrl})`);
const CUPS = [cupGoldUrl, cupSilverUrl, cupBronzeUrl];

/** Skrzydło odznaki rangi (pikselowe, lewe; prawe to odbicie). */
const WING = ['..kkkkkkkk', '.kwwwwwwwk', 'kwwwwwwwlk', '.kkkkkkkkk', '...kwwwwwk', '..kwwwwwlk', '...kkkkkkk', '.....kwwwk', '....kwwwlk', '.....kkkkk'];
const WING_COLORS: Record<string, string> = { k: '#2c4f78', w: '#c8ecff', l: '#7fb8e0' };
function wingSvg(right: boolean): string {
  let r = '';
  WING.forEach((row, y) => [...row].forEach((c, x) => {
    if (c !== '.') r += `<rect x="${right ? 9 - x : x}" y="${y}" width="1" height="1" fill="${WING_COLORS[c]}"/>`;
  }));
  return `<svg class="rs-wing" viewBox="0 0 10 10" shape-rendering="crispEdges" aria-hidden="true">${r}</svg>`;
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

/** Gwiazdki z grafik autora (pixel art, `.star` w style.css): `n` złotych z `total`. */
export function starsHtml(n: number, total = 5): string {
  const on = Math.max(0, Math.min(total, n));
  // Jeden pas na kolor z powtarzanym tłem: przy skalowaniu warstwy UI każda gwiazdka ma ten sam rozmiar
  // (osobne elementy w ułamkowych pozycjach zaokrąglały się różnie i gwiazdki wychodziły nierówne).
  return `<span class="stars"><i class="star-run" style="--n:${on}"></i><i class="star-run off" style="--n:${total - on}"></i></span>`;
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
  /**
   * Wartość po prawej (autor 2026-12-17: „Kto gra?” w dwóch kolumnach): etykieta zwykłą czcionką do lewej,
   * wartość pikselową czcionką do prawej, innym kolorem.
   */
  value?: () => string;
  /** Ikonka przy wartości (gotowy HTML z kodu gry, nie z danych gracza). */
  valueIcon?: () => string;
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
  /** Drobny tekst pod tytułem w ramce (np. kiedy publiczność wygwizdała gracza). */
  subtitle: (() => string) | null = null;
  /** Ikona nad ramką obok tytułu (np. połamana gitara na ekranie PRZEGRANA). */
  icon: (() => string) | null = null;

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
      (this.icon ? `<img class="menu-icon" src="${this.icon()}" alt="" draggable="false">` : '') +
      `<div class="menu-box">${title ? `<div class="menu-title">${esc(title)}</div>` : ''}` +
        (this.subtitle ? `<div class="menu-sub">${esc(this.subtitle())}</div>` : '') +
        this.items
          .map((it, i) => {
            const body = it.value ? `<span class="mi-l">${esc(it.label())}</span><span class="mi-v"><span class="mi-vt">${esc(it.value())}</span>${it.valueIcon?.() ?? ''}</span>` : esc(it.label());
            return `<div class="menu-item${it.value ? ' two' : ''}${i === this.selected ? ' sel' : ''}${it.cls ? ' ' + it.cls() : ''}" data-i="${i}">${body}</div>`;
          })
          .join('') +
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
  /** Data zapisanego bieżącego wyniku (do wyróżnienia go w tabeli graczy). */
  current?: number | null;
  /** Dlaczego wynik się nie zapisał (metronom = utwór testowy, zero = 0 punktów). */
  notSaved?: 'metronome' | 'zero' | null;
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

  /** Lewy panel, zakładka WYNIK: wynik, kafelki i paski ocen jak na makiecie autora (2026-12-11). */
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
      `<div class="rs-best">${d.newBest ? `★ ${esc(t('res.newBestShort'))} ★` : ''}</div>` +
      `<div class="rs-grid"><div class="rs-tiles">` +
      tile(t('res.maxCombo'), String(d.maxCombo)) +
      tile(t('res.accuracy'), `${meter}${acc.toFixed(1)}%`) +
      tile(t('res.stars'), `<span class="res-stars">${starsHtml(d.stars)}</span>`) +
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
    const rows: Row[] = d.board?.length
      ? d.board.map((s) => ({ label: s.nick, score: s.score, rank: s.rank, stars: s.stars, device: s.device, strum: s.strum, me: false }))
      : d.top.map((s, i) => ({ label: new Date(s.date).toLocaleDateString(), score: s.score, rank: s.rank, stars: s.stars, device: s.device, strum: s.strum, me: i === d.place }));
    // Bieżący wynik w tabeli serwera: ten sam nick i wynik, czas zapisu bliski (serwer stawia własny czas).
    if (d.board?.length && d.current) {
      const cur = d.current;
      const i = d.board.findIndex((b) => b.nick === d.me && b.score === Math.floor(d.score) && Math.abs(b.date - cur) < 120000);
      if (i >= 0) rows[i]!.me = true;
    }
    let shown = rows.slice(0, MAX).map((r, i) => ({ r, i }));
    const mine = rows.findIndex((r) => r.me);
    if (mine >= MAX) shown = [...shown.slice(0, MAX - 1), { r: rows[mine]!, i: mine }];
    const list = shown
      .map(
        ({ r, i }) =>
          `<div class="rs-row${r.me ? ' me' : ''}"><span class="rs-n">${i + 1}.</span><span class="rs-nick">${esc(r.label)}</span>` +
          `<span class="rs-sc">${formatScore(r.score)} <small>(${r.rank})</small></span>` +
          `<span class="rs-ic">${i < 3 ? `<img class="rs-cup" src="${CUPS[i]}" alt="" draggable="false">` : ''}${playIconsHtml(r.device, r.strum)}</span>` +
          `<span class="rs-st">${starsHtml(r.stars)}</span></div>`,
      )
      .join('');
    return (
      `<div class="rs-head"><span>${esc(t(d.board?.length ? 'res.boardTitle' : 'res.topTitle'))}</span><em>${esc(d.partText)}</em></div>` +
      `<div class="rs-rows">${list || `<div class="rs-empty">—</div>`}</div>` +
      (d.autoplay ? `<div class="rs-note">${esc(t('res.notSaved'))}</div>` : d.notSaved ? `<div class="rs-note">${esc(t(d.notSaved === 'metronome' ? 'res.notSavedMetronome' : 'res.notSavedZero'))}</div>` : '')
    );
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
      ? `<div class="res-tabs rs-tabs"><button data-act="tab" data-arg="stats" class="${this.view === 'stats' ? 'on' : ''}">${esc(t('res.tabStats'))}</button>` +
        `<button data-act="tab" data-arg="sections" class="${this.view === 'sections' ? 'on' : ''}">${esc(t('res.tabSections'))}</button></div>`
      : '';
    this.el.innerHTML =
      `<div class="rs">` +
      `<div class="rs-banner"><img src="${bannerLUrl}" alt="" draggable="false"><div class="rs-banner-m"><span class="rs-title">${esc(d.title)}</span></div><img src="${bannerRUrl}" alt="" draggable="false"></div>` +
      `<div class="rs-badge rank-${d.rank}${fresh ? '' : ' still'}">` +
      `<div class="rs-badge-body">${wingSvg(false)}<div class="rs-shield"><span>${d.rank}</span></div>${wingSvg(true)}</div><i class="rs-spark s1">✦</i><i class="rs-spark s2">✦</i><i class="rs-spark s3">✦</i></div>` +
      `<div class="rs-panels"><section class="rs-panel rs-left${this.view === 'sections' ? ' secs' : ''}">${tabs}${this.view === 'sections' ? this.sectionsHtml(d) : this.statsHtml(d)}</section>` +
      `<section class="rs-panel rs-right">${this.boardHtml(d)}</section></div></div>` +
      (this.view === 'sections'
        ? `<div class="screen-hint"><button data-act="practice">${esc(t('res.practice'))} (${esc(btn('confirm'))})</button> <button data-act="continue">${esc(t('res.continue'))} (${esc(btn('back'))})</button> <button data-act="replay">${esc(t('res.replay'))} (${esc(btn('alt'))})</button> · ${esc(t('res.tabsHint'))}</div>`
        : `<div class="screen-hint"><button data-act="continue">${esc(t('res.continue'))} (${esc(btn('confirm'))})</button> <button data-act="replay">${esc(t('res.replay'))} (${esc(btn('alt'))})</button>${hasSecs ? ` · ${esc(t('res.tabsHint'))}` : ''}</div>`);
    if (this.view === 'sections') this.el.querySelector('.res-sec.sel')?.scrollIntoView({ block: 'nearest' });
    // Za długi tytuł na belce przesuwa się jak na liście utworów.
    const tl = this.el.querySelector<HTMLElement>('.rs-title');
    const box = tl?.parentElement;
    if (tl && box && tl.scrollWidth > box.clientWidth) {
      tl.style.setProperty('--rs-shift', `${box.clientWidth - tl.scrollWidth}px`);
      tl.classList.add('run');
    }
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
