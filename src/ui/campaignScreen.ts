// Kampania (autor 2026-12-17/18, docs/kampania.md krok 3): lista kampanii gracza i ekran etapu (miejsce koncertu,
// 5 utworów z gwiazdkami i wypłatą, postęp do następnego etapu). Grę, zapis i wypłaty robi `main.ts` przez `actions`.
// SPDX-License-Identifier: GPL-3.0-or-later

import { currentDevice, iconToken, language, t, type TKey } from '../i18n';
import { keyLabel } from '../input/input';
import type { CampaignGig, CampaignState, CampaignStats, CampaignSummary, CampaignSongState } from '../profiles';
import { roadAt, roundPay, tourMult, CHARITY_FAME, lengthMult, PER_STAGE, REROLL_COST, STAGE_STARS, rivalPay, songPay, stagePassed, stageStars, type Difficulty } from '../game/campaign';
import { esc, formatScore, formatTime, nickHtml, Screen, starsHtml, type Nav } from './screens';
import { lockIcon, ucIcon } from './icons';
import { songInfoHtml, type SongInfo } from './songInfo';

export interface CampaignActions {
  /** Kampanie gracza i stan konta Ultcoinów. */
  load(): Promise<{ campaigns: (CampaignSummary & { songs: number })[]; ultcoins: number; tours?: number }>;
  /** Pełny stan kampanii (po naprawie utworów, których nie ma w bibliotece). */
  open(id: string): Promise<CampaignState>;
  create(): void;
  remove(id: string): Promise<void>;
  /** `rival` = z duchem rywala (premia). */
  play(c: CampaignState, song: CampaignSongState, rival?: boolean): void;
  /** Występ między etapami (0.4.63): przyjęty = gra, propozycja = strona historii z odpowiedzią. */
  gig(c: CampaignState, gig: CampaignGig): void;
  hasGig(c: CampaignState, gig: CampaignGig): boolean;
  /** Rywale na utworach kampanii (tryb strumu gracza): id utworu → najlepszy przebieg innego gracza. */
  rivals(c: CampaignState): Promise<Map<string, { nick: string; score: number }>>;
  /** Statystyki całej trasy (0.4.66), liczy serwer. */
  stats(c: CampaignState): Promise<CampaignStats>;
  favoriteKeys(): string[];
  /** Czy utwór jest w bibliotece (da się zagrać). */
  has(songId: string): boolean;
  /** Nazwa miejsca koncertu etapu (od 0). */
  venue(c: CampaignSummary, stage: number): string;
  /** Płatna wymiana utworu na inny losowy; błąd = klucz tekstu. */
  reroll(c: CampaignState, song: CampaignSongState): Promise<{ camp: CampaignState } | { error: TKey }>;
  /** Długość utworu (ms), jeśli znana. */
  length(songId: string): number | undefined;
  /** Zespół gracza: znak i nazwa jako HTML albo zachęta; bus po tylu trasach. */
  bandHtml(): string;
  bus(tours: number): { art: string; name: string; next: string };
  band(): void;
  /** Nick gracza, do którego należą kampanie. */
  owner(): string;
  back(): void;
  /** Historyjka kampanii (0.4.58) po `after` zaliczonych etapach; 0 = początek trasy. */
  story(c: CampaignState, after: number): void;
  /** Kampania otwarta z listy: gra pokazuje nieobejrzaną historyjkę. */
  opened(c: CampaignState): void;
  /** Podgląd zaznaczonego utworu na ekranie etapu (null = cisza); `viewChanged` = muzyka menu tylko na liście. */
  preview(songId: string | null): void;
  viewChanged(): void;
  /** Okładka utworu z biblioteki. */
  art(songId: string): Promise<Blob | null>;
  /** Dane do okna szczegółów (null = utworu nie ma w bibliotece) i rekord serwera tej partii. */
  info(c: CampaignState, songId: string): SongInfo | null;
  record(c: CampaignState, songId: string): Promise<SongInfo['record']>;
  sfx(kind: 'move' | 'confirm' | 'back' | 'error'): void;
}

type View = 'list' | 'stage';

/** Jak w wyborze utworu: podgląd dopiero po chwili na utworze. */
const PREVIEW_DELAY = 450;

const formatMult = (n: number): string => n.toLocaleString(language() === 'pl' ? 'pl-PL' : 'en-US', { maximumFractionDigits: 1 });

/** UC z separatorem tysięcy i ikonką. */
export function ucHtml(n: number, cls = ''): string {
  return `<span class="uc ${cls}">${ucIcon}<b>${formatScore(Math.round(n))}</b></span>`;
}

export class CampaignScreen extends Screen {
  view: View = 'list';
  private list: (CampaignSummary & { songs: number })[] | null = null;
  private ultcoins = 0;
  /** Ukończone trasy (bus zespołu i trasy z zasadą). */
  tours = 0;
  private sel = 0;
  private confirmDel: string | null = null;
  private error = '';
  /** Otwarta kampania i oglądany etap. */
  camp: CampaignState | null = null;
  private stage = 0;
  private songSel = 0;
  private token = 0;
  private previewTimer = 0;
  private previewFor: string | null = null;
  private shownView: View | null = null;
  /** Okładki otwartej kampanii (adresy blob; null = brak albo jeszcze się wczytuje). */
  private arts = new Map<string, string | null>();
  private artsOf: string | null = null;
  private records = new Map<string, SongInfo['record']>();
  private infoOpen = false;
  private rivals = new Map<string, { nick: string; score: number }>();
  private rivalsOf: string | null = null;
  /** Panel statystyk = ostatnia zakładka etapów (`stage === camp.stages`); null = wczytuje się albo błąd. */
  private stats: CampaignStats | null = null;
  private statsErr = false;
  /** Okno wymiany utworu (0.4.60) albo wyzwania rywala (0.4.63): id utworu, komunikat zamiast pytania, trwa zapis. */
  private swap: { kind: 'swap' | 'rival'; id: string; error: string; busy: boolean } | null = null;

  constructor(
    parent: HTMLElement,
    private actions: CampaignActions,
  ) {
    super(parent, 'campaign');
    this.el.addEventListener('click', (e) => {
      const el = e.target as HTMLElement;
      if (el.closest('[data-band]')) return this.actions.band();
      if (this.infoOpen) {
        if (!el.closest('.si-box')) this.closeInfo();
        return;
      }
      if (this.swap) {
        const act = el.closest<HTMLElement>('[data-swap]')?.dataset.swap;
        if (act === 'yes') void this.confirmSwap();
        else if (act === 'no' || !el.closest('.si-box')) this.closeSwap();
        return;
      }
      const st = el.closest<HTMLElement>('[data-stage]');
      if (st) return st.classList.contains('lock') ? this.actions.sfx('error') : this.setStage(Number(st.dataset.stage), true);
      const row = el.closest<HTMLElement>('[data-i]');
      if (!row) return;
      const i = Number(row.dataset.i);
      if (this.view === 'list') {
        if (i === this.sel) return this.nav('confirm');
        this.sel = i;
      } else {
        if (i === this.songSel) return this.nav('confirm');
        this.songSel = i;
      }
      this.markSel();
    });
  }

  hide(): void {
    super.hide();
    window.clearTimeout(this.previewTimer);
    this.previewFor = null;
    this.shownView = null;
    this.infoOpen = false;
    this.swap = null;
  }

  /** Okładka po lewej stronie wiersza (0.4.56); wczytuje się raz na kampanię. */
  private loadArt(c: CampaignState, id: string): void {
    if (this.artsOf !== c.id) {
      for (const url of this.arts.values()) if (url) URL.revokeObjectURL(url);
      this.arts.clear();
      this.records.clear();
      this.artsOf = c.id;
    }
    if (this.arts.has(id)) return;
    this.arts.set(id, null);
    void this.actions
      .art(id)
      .catch(() => null)
      .then((blob) => {
        if (!blob || this.artsOf !== c.id) return;
        const url = URL.createObjectURL(blob);
        this.arts.set(id, url);
        for (const box of this.el.querySelectorAll<HTMLElement>('[data-art]')) if (box.dataset.art === id) box.innerHTML = `<img src="${url}" alt="">`;
        if (this.infoOpen) this.renderInfo();
      });
  }

  /** Okno szczegółów zaznaczonego utworu (Tab / Ⓧ / niebieski próg); ↑ ↓ przechodzi między utworami. */
  private openInfo(): void {
    const s = this.stageSongs()[this.songSel];
    if (!s || !this.actions.has(s.id)) return this.actions.sfx('error');
    this.infoOpen = true;
    this.actions.sfx('confirm');
    this.renderInfo();
  }

  private closeInfo(): void {
    this.infoOpen = false;
    this.actions.sfx('back');
    this.renderInfo();
  }

  private renderInfo(): void {
    const box = this.el.querySelector<HTMLElement>('.cmp-infobox');
    const c = this.camp;
    const s = this.stageSongs()[this.songSel];
    if (!box) return;
    const info = this.infoOpen && c && s ? this.actions.info(c, s.id) : null;
    box.hidden = !this.infoOpen;
    if (!this.infoOpen || !c || !s) return;
    if (!this.records.has(s.id)) {
      this.records.set(s.id, undefined);
      void this.actions
        .record(c, s.id)
        .catch(() => null)
        .then((r) => {
          this.records.set(s.id, r ?? null);
          if (this.infoOpen) this.renderInfo();
        });
    }
    box.innerHTML =
      `<div class="si-box">${info ? songInfoHtml({ ...info, record: this.records.get(s.id) }, this.arts.get(s.id) ?? null) : esc(t('camp.missing'))}` +
      `<div class="si-hint">${esc(t('camp.infoHint'))}</div></div>`;
  }

  /** Wymiana z klawisza / pada (Insert, RB, pomarańczowy + zielony) ma sens tylko tutaj. */
  get canSwap(): boolean {
    return this.isOpen && this.view === 'stage' && !this.infoOpen && !this.swap;
  }

  openSwap(): void {
    const c = this.camp;
    const s = this.stageSongs()[this.songSel];
    if (!this.canSwap || !c || !s) return;
    const error = s.passed ? t('camp.rerollPassed') : c.bank < REROLL_COST ? t('camp.rerollPoor', { have: formatScore(c.bank), need: formatScore(REROLL_COST) }) : '';
    this.swap = { kind: 'swap', id: s.id, error, busy: false };
    this.actions.sfx(error ? 'error' : 'confirm');
    this.renderSwap();
  }

  /** Wyzwanie rywala-ducha (0.4.63): F4 / View na utworze etapu. */
  private openRival(): void {
    const s = this.stageSongs()[this.songSel];
    if (!this.canSwap || !this.camp || !s || !this.actions.has(s.id)) return this.actions.sfx('error');
    const error = s.rival ? t('camp.rivalBeaten') : this.rivals.has(s.id) ? '' : t('camp.rivalNone');
    this.swap = { kind: 'rival', id: s.id, error, busy: false };
    this.actions.sfx(error ? 'error' : 'confirm');
    this.renderSwap();
  }

  private loadRivals(c: CampaignState): void {
    if (this.rivalsOf === c.id) return;
    this.rivalsOf = c.id;
    this.rivals = new Map();
    void this.actions
      .rivals(c)
      .catch(() => new Map<string, { nick: string; score: number }>())
      .then((r) => {
        if (this.rivalsOf !== c.id) return;
        this.rivals = r;
        if (this.isOpen && this.view === 'stage' && this.camp?.id === c.id && r.size) this.render();
      });
  }

  private closeSwap(): void {
    if (this.swap?.busy) return;
    this.swap = null;
    this.actions.sfx('back');
    this.renderSwap();
  }

  private async confirmSwap(): Promise<void> {
    const w = this.swap;
    const c = this.camp;
    const s = c?.songs.find((x) => x.id === w?.id);
    if (!w || w.busy || w.error || !c || !s) return;
    if (w.kind === 'rival') {
      this.swap = null;
      this.renderSwap();
      return this.actions.play(c, s, true);
    }
    w.busy = true;
    const r = await this.actions.reroll(c, s);
    if (this.swap !== w) {
      if ('camp' in r && this.camp?.id === r.camp.id) this.update(r.camp);
      return;
    }
    if ('error' in r) {
      w.busy = false;
      w.error = t(r.error);
      this.actions.sfx('error');
      return this.renderSwap();
    }
    this.swap = null;
    this.camp = r.camp;
    this.actions.sfx('confirm');
    this.render();
  }

  private renderSwap(): void {
    const box = this.el.querySelector<HTMLElement>('.cmp-swapbox');
    if (!box) return;
    const w = this.swap;
    const s = this.camp?.songs.find((x) => x.id === w?.id);
    box.hidden = !w || !s;
    if (!w || !s || !this.camp) return;
    if (w.kind === 'rival') {
      const g = this.rivals.get(s.id);
      const pay = (stars: number): number => rivalPay(stars, this.camp!.difficulty as Difficulty, s.stage + 1, this.actions.length(s.id), this.camp!.rules);
      const line = (label: string, value: string): string => `<div class="cmp-swrow"><span>${esc(label)}</span><b>${value}</b></div>`;
      box.innerHTML =
        `<div class="si-box cmp-swap"><div class="cmp-swt">${esc(t('camp.rivalTitle'))}</div><div class="cmp-swsong"><b>${esc(s.title)}</b> ${esc(s.artist)}</div>` +
        (w.error || !g
          ? `<div class="cmp-swerr">${esc(w.error)}</div><div class="cmp-swbtn"><span data-swap="no">${esc(t('camp.rerollPoorHint'))}</span></div>`
          : `<div>${esc(t('camp.rivalText'))}</div>${line(t('camp.rivalScore'), `${esc(g.nick)} · ${formatScore(g.score)}`)}${line(t('camp.rivalPay'), `${formatScore(pay(3))} / ${ucHtml(pay(5))}`)}` +
            `<div class="cmp-swbtn">${t('camp.rivalHint')
              .split(' · ')
              .map((x, i) => `<span data-swap="${i ? 'no' : 'yes'}">${esc(x)}</span>`)
              .join('')}</div>`) +
        `</div>`;
      return;
    }
    const row = (label: string, uc: number): string => `<div class="cmp-swrow"><span>${esc(label)}</span>${ucHtml(uc)}</div>`;
    box.innerHTML =
      `<div class="si-box cmp-swap"><div class="cmp-swt">${esc(t('camp.rerollTitle'))}</div><div class="cmp-swsong"><b>${esc(s.title)}</b> ${esc(s.artist)}</div>` +
      (w.error
        ? `<div class="cmp-swerr">${esc(w.error)}</div><div class="cmp-swbtn"><span data-swap="no">${esc(t('camp.rerollPoorHint'))}</span></div>`
        : `<div>${esc(t('camp.rerollText'))}</div>${row(t('camp.rerollCost'), REROLL_COST)}${row(t('camp.rerollBank'), this.camp.bank - REROLL_COST)}` +
          `<div class="cmp-swbtn">${t('camp.rerollHint')
            .split(' · ')
            .map((x, i) => `<span data-swap="${i ? 'no' : 'yes'}">${esc(x)}</span>`)
            .join('')}</div>`) +
      `</div>`;
  }

  /** Utwór pod zaznaczeniem gra po chwili (autor 2026-12-18, 0.4.56); na liście kampanii wraca muzyka menu. */
  private syncPreview(): void {
    if (!this.isOpen) return;
    const id = this.view === 'stage' ? (this.stageSongs()[this.songSel]?.id ?? this.selGig()?.song.id ?? null) : null;
    if (this.view !== this.shownView) {
      this.shownView = this.view;
      this.actions.viewChanged();
    }
    window.clearTimeout(this.previewTimer);
    if (id === this.previewFor) return;
    const play = (): void => {
      this.previewFor = id;
      this.actions.preview(id);
    };
    if (id === null) play();
    else this.previewTimer = window.setTimeout(play, PREVIEW_DELAY);
  }

  /** Otwiera listę (od nowa z serwera). */
  openList(): void {
    this.view = 'list';
    this.camp = null;
    this.confirmDel = null;
    void this.reload();
  }

  /** Otwiera ekran etapu kampanii (nowa kampania, powrót po utworze). */
  showCampaign(c: CampaignState, songId?: string, stage?: number): void {
    this.rivalsOf = null;
    this.camp = c;
    this.view = 'stage';
    // Po zagranym utworze rekord serwera mógł się zmienić.
    this.records.clear();
    const played = songId ? c.songs.find((s) => s.id === songId) : undefined;
    this.stage = played ? played.stage : (stage ?? (c.finished ? 0 : c.stage));
    const songs = this.stageSongs();
    this.songSel = played ? Math.max(0, songs.indexOf(played)) : Math.max(0, songs.findIndex((s) => !s.passed));
  }

  /** Po zagranym utworze: stan z serwera (wypłata, etap) bez wracania do listy. */
  update(c: CampaignState): void {
    const opened = c.stage > (this.camp?.stage ?? c.stage);
    this.camp = c;
    if (opened) {
      this.stage = c.stage;
      this.songSel = 0;
    }
    if (this.isOpen) this.render();
  }

  async reload(): Promise<void> {
    const token = ++this.token;
    this.list = null;
    this.error = '';
    if (this.isOpen) this.render();
    try {
      const r = await this.actions.load();
      if (token !== this.token) return;
      this.list = r.campaigns;
      this.ultcoins = r.ultcoins;
      this.tours = r.tours ?? 0;
    } catch {
      if (token !== this.token) return;
      this.list = [];
      this.error = t('camp.loadErr');
    }
    this.sel = Math.min(this.sel, this.list.length);
    if (this.isOpen) this.render();
  }

  private async openCampaign(id: string): Promise<void> {
    const token = ++this.token;
    try {
      const c = await this.actions.open(id);
      if (token !== this.token) return;
      this.camp = c;
      this.rivalsOf = null;
      this.view = 'stage';
      this.stage = c.finished ? 0 : c.stage;
      const songs = this.stageSongs();
      const firstTodo = songs.findIndex((s) => !s.passed);
      this.songSel = Math.max(0, firstTodo);
      this.actions.sfx('confirm');
      this.render();
      this.actions.opened(c);
    } catch {
      this.actions.sfx('error');
      this.error = t('camp.loadErr');
      this.render();
    }
  }

  render(): void {
    if (this.view === 'stage' && this.camp) return this.renderStage(this.camp);
    this.renderList();
  }

  // --- Lista kampanii ---
  private renderList(): void {
    const bus = this.actions.bus(this.tours);
    const rows: string[] = [];
    rows.push(`<div class="cmp-row cmp-new" data-i="0"><span class="cmp-mark"></span><span class="cmp-newl">${esc(t('camp.new'))}</span></div>`);
    if (this.list === null) rows.push(`<div class="cmp-note">${esc(t('camp.loading'))}</div>`);
    else if (!this.list.length) rows.push(`<div class="cmp-note">${esc(this.error || t('camp.none'))}</div>`);
    else
      this.list.forEach((c, k) => {
        const i = k + 1;
        const where = c.finished ? `<em class="cmp-done">${esc(t('camp.finished'))}</em>` : esc(t('camp.stageOf', { n: c.stage + 1, total: c.stages }));
        const del = this.confirmDel === c.id ? `<div class="cmp-del">${esc(t('camp.delConfirm', { name: c.name }))}</div>` : '';
        rows.push(
          `<div class="cmp-row" data-i="${i}"><span class="cmp-mark"></span>` +
            `<span class="cmp-n"><b>${esc(c.name)}</b><i>${esc(t(`inst.${c.instrument}` as TKey))} · ${esc(t(`diff.${c.difficulty}` as TKey))} · ${esc(t(`rules.${c.rules ?? 'simple'}` as TKey))}${c.rule ? ` · ${esc(t(`rule.${c.rule}`))}` : ''}</i></span>` +
            `<span class="cmp-w">${where}</span><span class="cmp-s">★ ${c.stars ?? 0}</span>${ucHtml(c.ultcoins, 'cmp-uc')}` +
            `<span class="cmp-d">${esc(new Date(c.lastPlay).toLocaleDateString())}</span>${del}</div>`,
        );
      });
    this.el.innerHTML =
      `<div class="hx-frame cmp-frame"><div class="hx-title">${esc(t('camp.title'))}</div>` +
      `<div class="cmp-top"><span class="cmp-who">${nickHtml(this.actions.owner())}</span>${ucHtml(this.ultcoins, 'cmp-bank')}</div>` +
      `<div class="cmp-crew"><div class="cmp-bus">${bus.art}</div><div class="cmp-crewt"><div class="cmp-band" data-band>${this.actions.bandHtml()}</div><b>${esc(bus.name)}</b><i>${esc(bus.next)}</i></div></div>` +
      `<div class="hx-list cmp-list">${rows.join('')}</div></div>` +
      `<div class="screen-hint">${esc(t('camp.listHint'))}</div>`;
    this.markSel();
  }

  // --- Ekran etapu ---
  private stageSongs(): CampaignSongState[] {
    return (this.camp?.songs ?? []).filter((s) => s.stage === this.stage).sort((a, b) => a.pos - b.pos);
  }

  /** Występy na tym etapie (0.4.63): propozycje i przyjęte po poprzednim etapie, po ostatnim propozycja na koniec. */
  private stageGigs(): CampaignGig[] {
    const c = this.camp;
    return c ? c.events.filter((e): e is CampaignGig => e.type === 'gig' && e.state !== 'declined' && Math.min(e.stage, c.stages - 1) === this.stage) : [];
  }

  private selGig(): CampaignGig | undefined {
    return this.stageGigs()[this.songSel - this.stageSongs().length];
  }

  private gigRow(c: CampaignState, g: CampaignGig, i: number): string {
    const len = this.actions.length(g.song.id);
    const over = g.state === 'done' || g.state === 'lost';
    const missing = !over && !this.actions.hasGig(c, g);
    this.loadArt(c, g.song.id);
    const art = this.arts.get(g.song.id);
    const state = missing ? t('camp.missing') : g.kind === 'charity' && g.state === 'done' ? `${t('story.advance')} +${Math.round(g.stars * CHARITY_FAME * 100)}%` : t(`gig.st.${g.state}` as TKey);
    return (
      `<div class="cmp-song gig ${g.state}${missing ? ' missing' : ''}" data-i="${i}"><span class="cmp-mark"></span>` +
      `<span class="cmp-art" data-art="${esc(g.song.id)}">${art ? `<img src="${art}" alt="">` : ''}</span>` +
      `<span class="cmp-n"><b>${esc(g.song.title)}</b><i>${esc(g.song.artist)}</i></span>` +
      `<span class="cmp-len"><b>${len ? formatTime(len / 1000) : '–'}</b></span><span class="cmp-stars">${over ? starsHtml(g.stars) : ''}</span>` +
      `<span class="cmp-info"><em>${esc(t(`gig.k.${g.kind}` as TKey))}</em><i>${esc(state)}</i></span>${g.paid ? ucHtml(g.paid, 'cmp-paid') : '<span class="cmp-paid none">–</span>'}</div>`
    );
  }

  private favKeyName(): string {
    if (currentDevice() !== 'keyboard') return iconToken('view');
    const k = this.actions.favoriteKeys()[0];
    return k ? keyLabel(k) : '—';
  }

  private get onStats(): boolean {
    return !!this.camp && this.stage === this.camp.stages;
  }

  private loadStats(c: CampaignState): void {
    this.stats = null;
    this.statsErr = false;
    void this.actions
      .stats(c)
      .catch(() => null)
      .then((r) => {
        if (this.camp?.id !== c.id || !this.onStats) return;
        this.stats = r;
        this.statsErr = !r;
        if (this.isOpen && this.view === 'stage') this.render();
      });
  }

  private statsHtml(c: CampaignState): string {
    const s = this.stats;
    if (!s) return `<div class="cmp-note">${esc(t(this.statsErr ? 'camp.loadErr' : 'camp.loading'))}</div>`;
    const h = Math.floor(s.seconds / 3600);
    const min = Math.round((s.seconds % 3600) / 60);
    const of = (n: number, total: number): string => `${n}<small> / ${total}</small>`;
    const tile = (k: string, v: string): string => `<div class="cs-tile"><span>${esc(t(`camp.s.${k}` as TKey))}</span><b>${v}</b></div>`;
    const money = (['songs', 'sponsors', 'rivals', 'gigs'] as const).map((k) => [k, s.money[k]] as const);
    const top = Math.max(1, ...money.map(([, n]) => n));
    return (
      `<div class="cs"><div class="cs-tiles">` +
      tile('earned', ucHtml(s.earned)) +
      tile('stars', of(s.stars, s.songs * 5)) +
      tile('passed', of(s.passed, s.songs)) +
      tile('score', formatScore(s.score)) +
      tile('acc', s.accuracy == null ? '–' : `${(s.accuracy * 100).toFixed(1)}%`) +
      tile('combo', formatScore(s.combo)) +
      tile('fc', String(s.fullCombos)) +
      tile('plays', String(s.plays)) +
      tile('fails', String(s.fails)) +
      tile('time', h ? `${h} h ${min} min` : `${min} min`) +
      tile('crowd', s.crowd == null ? '–' : `${Math.round(s.crowd * 100)}%`) +
      tile('rivals', String(s.rivals)) +
      `</div><div class="cs-side"><h4>${esc(t('camp.s.money'))}</h4>` +
      money.map(([k, n]) => `<div class="cs-row"><span>${esc(t(`camp.s.m.${k}` as TKey))}</span><i><u style="width:${Math.max(0, (n / top) * 100)}%"></u></i>${ucHtml(n)}</div>`).join('') +
      (s.money.rerolls ? `<div class="cs-row out"><span>${esc(t('camp.s.m.rerolls'))}</span><i></i>${ucHtml(s.money.rerolls)}</div>` : '') +
      `<h4>${esc(t('camp.s.stages'))}</h4>` +
      s.stages
        .map((x, i) => {
          const open = i <= c.stage || !!c.finished;
          return `<div class="cs-row st${open ? '' : ' lock'}"><span>${i + 1}. ${open ? esc(this.actions.venue(c, i)) : '???'}</span><i><u style="width:${(x.stars / Math.max(1, x.songs * 5)) * 100}%"></u></i><b>★ ${x.stars}/${x.songs * 5}</b></div>`;
        })
        .join('') +
      `</div></div>`
    );
  }

  private renderStage(c: CampaignState): void {
    const songs = this.stageSongs();
    this.loadRivals(c);
    const unlocked = c.finished ? c.stages - 1 : c.stage;
    const tabs = Array.from({ length: c.stages }, (_, s) => {
      const st = c.songs.filter((x) => x.stage === s);
      const done = stagePassed(st) && (s < c.stage || !!c.finished);
      const cls = [s === this.stage ? 'on' : '', s > unlocked ? 'lock' : '', done ? 'done' : ''].join(' ');
      return `<span data-stage="${s}" class="${cls}">${s > unlocked ? lockIcon : s + 1}</span>`;
    }).join('');
    const statsTab = `<span data-stage="${c.stages}" class="cs-tab ${this.onStats ? 'on' : ''}">${esc(t('camp.stats'))}</span>`;
    const top =
      `<div class="cmp-top"><span class="cmp-who">${esc(t(`inst.${c.instrument}` as TKey))} · ${esc(t(`diff.${c.difficulty}` as TKey))} · ${esc(t(`rules.${c.rules ?? 'simple'}` as TKey))}${c.rule ? ` · ${esc(t(`rule.${c.rule}`))}` : ''}</span>` +
      `<div class="cmp-tabs">${tabs}${statsTab}</div>${ucHtml(c.bank, 'cmp-bank')}</div>`;
    if (this.onStats) {
      this.el.innerHTML =
        `<div class="hx-frame cmp-frame cmp-stage"><div class="hx-title">${esc(c.name)}</div>${top}${this.statsHtml(c)}</div>` +
        `<div class="cmp-infobox" hidden></div><div class="cmp-infobox cmp-swapbox" hidden></div><div class="screen-hint">${esc(t('camp.statsHint'))}</div>`;
      return this.markSel();
    }
    const diff = c.difficulty as Difficulty;
    const stageNo = this.stage + 1;
    const list = songs
      .map((s, i) => {
        const missing = !this.actions.has(s.id);
        const len = this.actions.length(s.id);
        this.loadArt(c, s.id);
        const art = this.arts.get(s.id);
        const best = s.passed ? s.stars : 0;
        const next = best < 5 ? roundPay((songPay(c.rule === 'blue' ? 5 : best + 1, diff, stageNo, len, c.rules) - songPay(best, diff, stageNo, len, c.rules)) * tourMult(c.rule, c.events, this.stage)) : 0;
        const pay = s.paid ? ucHtml(s.paid, 'cmp-paid') : '<span class="cmp-paid none">–</span>';
        const mult = lengthMult(len);
        const long = mult > 1;
        const hint = missing ? t('camp.missing') : best >= 5 ? t('camp.maxed') : t(c.rule === 'blue' ? 'camp.blueStar' : 'camp.nextStar', { uc: formatScore(next) });
        const rv = s.rival ? t('camp.rivalDone') : this.rivals.has(s.id) ? t('camp.rival', { nick: this.rivals.get(s.id)!.nick }) : '';
        const tried = s.plays ? t('camp.plays', { n: s.plays, fails: s.fails }) : t('camp.notPlayed');
        return (
          `<div class="cmp-song${missing ? ' missing' : ''}${long ? ' long' : ''}" data-i="${i}"><span class="cmp-mark"></span>` +
          `<span class="cmp-art" data-art="${esc(s.id)}">${art ? `<img src="${art}" alt="">` : ''}</span>` +
          `<span class="cmp-n"><b>${esc(s.title)}</b><i class="cmp-ar"><span>${esc(s.artist)}</span>${rv ? `<em class="cmp-rv${s.rival ? ' ok' : ''}">${esc(rv)}</em>` : ''}</i></span>` +
          `<span class="cmp-len"><b>${len ? formatTime(len / 1000) : '–'}</b>${long ? `<i>${esc(t('camp.long', { mult: formatMult(mult) }))}</i>` : ''}</span>` +
          `<span class="cmp-stars">${starsHtml(best)}</span>` +
          `<span class="cmp-info"><em>${esc(hint)}</em><i>${esc(tried)}${s.score ? ` · ${formatScore(s.score)}` : ''}</i></span>${pay}</div>`
        );
      })
      .join('');
    const stars = stageStars(songs);
    const passedAll = songs.length > 0 && songs.every((s) => s.passed);
    const cleared = this.stage < c.stage || !!c.finished;
    const pct = Math.min(1, stars / STAGE_STARS);
    const last = this.stage >= c.stages - 1;
    const goal = cleared
      ? t(last ? 'camp.tourDone' : 'camp.cleared')
      : t('camp.goal', { stars, need: STAGE_STARS, passed: songs.filter((s) => s.passed).length, total: songs.length || PER_STAGE });
    const earned = songs.reduce((a, s) => a + s.paid, 0);
    this.el.innerHTML =
      `<div class="hx-frame cmp-frame cmp-stage"><div class="hx-title">${esc(c.name)}</div>` +
      top +
      `<div class="cmp-venue"><span>${esc(t('camp.stageN', { n: stageNo }))}</span><b>${esc(this.actions.venue(c, this.stage))}${roadAt(c.events, this.stage) === 'fest' ? ` · ${esc(t('road.fest'))}` : ''}</b><span class="cmp-earned">${ucHtml(earned)}</span></div>` +
      `<div class="cmp-songs">${list}${this.stageGigs().map((g, k) => this.gigRow(c, g, songs.length + k)).join('')}</div>` +
      `<div class="cmp-goal${cleared || passedAll ? ' ok' : ''}"><div class="cmp-bar"><i style="width:${(cleared ? 1 : pct) * 100}%"></i></div><span>${esc(goal)}</span></div></div>` +
      `<div class="cmp-infobox" hidden></div><div class="cmp-infobox cmp-swapbox" hidden></div><div class="screen-hint">${esc(t('camp.stageHint', { fav: this.favKeyName() }))}</div>`;
    this.markSel();
    this.renderInfo();
    this.renderSwap();
  }

  private markSel(): void {
    const cls = this.view === 'list' ? '.cmp-row' : '.cmp-song';
    const sel = this.view === 'list' ? this.sel : this.songSel;
    this.el.querySelectorAll<HTMLElement>(cls).forEach((r) => r.classList.toggle('sel', Number(r.dataset.i) === sel));
    this.el.querySelector(`${cls}.sel`)?.scrollIntoView({ block: 'nearest' });
    this.syncPreview();
  }

  /** Wiersze do wyboru: utwory etapu i występy (okno szczegółów przechodzi tylko po utworach). */
  private rowCount(): number {
    return this.stageSongs().length + (this.infoOpen ? 0 : this.stageGigs().length);
  }

  private setStage(s: number, exact = false): void {
    const c = this.camp;
    if (!c) return;
    const unlocked = c.finished ? c.stages - 1 : c.stage;
    // Za ostatnim otwartym etapem są statystyki trasy (zamknięte etapy pomijamy); z nich w lewo wraca na ten etap.
    if (!exact && s === unlocked + 1 && this.stage === unlocked) s = c.stages;
    else if (!exact && this.onStats && s === c.stages - 1) s = unlocked;
    if (s === c.stages && s !== this.stage) {
      this.stage = s;
      this.songSel = 0;
      this.actions.sfx('move');
      this.loadStats(c);
      return this.render();
    }
    if (s < 0 || s > unlocked || s === this.stage) return this.actions.sfx(s > unlocked ? 'error' : 'move');
    this.stage = s;
    this.songSel = Math.min(this.songSel, Math.max(0, this.rowCount() - 1));
    this.actions.sfx('move');
    this.render();
  }

  key(e: KeyboardEvent): boolean {
    if (e.repeat || !this.actions.favoriteKeys().includes(e.code)) return false;
    e.preventDefault();
    this.nav('fav');
    return true;
  }

  nav(n: Nav): void {
    if (this.view === 'stage') return this.navStage(n);
    const len = (this.list?.length ?? 0) + 1;
    if (n === 'up' || n === 'down' || n === 'pageUp' || n === 'pageDown') {
      const step = n === 'up' ? -1 : n === 'down' ? 1 : n === 'pageUp' ? -6 : 6;
      const next = Math.max(0, Math.min(len - 1, this.sel + step));
      if (next === this.sel) return;
      this.sel = next;
      this.confirmDel = null;
      this.actions.sfx('move');
      return this.renderList();
    }
    if (n === 'fav') return this.actions.band();
    const c = this.sel > 0 ? this.list?.[this.sel - 1] : undefined;
    if (n === 'confirm') {
      if (this.sel === 0) return this.list ? this.actions.create() : this.actions.sfx('error');
      if (c) void this.openCampaign(c.id);
      return;
    }
    if (n === 'del') {
      if (!c) return this.actions.sfx('error');
      if (this.confirmDel !== c.id) {
        this.confirmDel = c.id;
        this.actions.sfx('move');
        return this.renderList();
      }
      this.confirmDel = null;
      void this.actions.remove(c.id).then(() => this.reload());
      return;
    }
    if (n === 'back') {
      if (this.confirmDel) {
        this.confirmDel = null;
        return this.renderList();
      }
      this.actions.back();
    }
  }

  private navStage(n: Nav): void {
    const c = this.camp!;
    const songs = this.stageSongs();
    if (this.swap) {
      if (n === 'confirm') return this.swap.error ? this.closeSwap() : void this.confirmSwap();
      if (n === 'back') this.closeSwap();
      return;
    }
    if (this.infoOpen && (n === 'back' || n === 'alt')) return this.closeInfo();
    if (n === 'alt') return this.openInfo();
    if (n === 'fav') return this.openRival();
    // Zaliczony etap: co się po nim działo; otwarty: jak zespół tu trafił.
    if (n === 'del' && this.onStats) return this.actions.sfx('error');
    if (n === 'del' && !this.infoOpen) return this.actions.story(c, this.stage < c.stage || c.finished ? this.stage + 1 : this.stage);
    if (n === 'left' || n === 'right' || n === 'pageUp' || n === 'pageDown') return this.setStage(this.stage + (n === 'left' || n === 'pageUp' ? -1 : 1));
    if (this.onStats && (n === 'up' || n === 'down')) return void this.el.querySelector('.cs')?.scrollBy({ top: n === 'up' ? -40 : 40 });
    if (n === 'up' || n === 'down') {
      const next = Math.max(0, Math.min(this.rowCount() - 1, this.songSel + (n === 'up' ? -1 : 1)));
      if (next === this.songSel) return;
      this.songSel = next;
      this.actions.sfx('move');
      this.markSel();
      return this.renderInfo();
    }
    if (n === 'confirm') {
      const s = songs[this.songSel];
      const g = this.selGig();
      if (g) return g.state === 'offer' || g.state === 'accepted' ? this.actions.gig(c, g) : this.actions.sfx('error');
      if (!s || !this.actions.has(s.id)) return this.actions.sfx('error');
      return this.actions.play(c, s);
    }
    if (n === 'back') {
      this.actions.sfx('back');
      this.openList();
    }
  }
}
