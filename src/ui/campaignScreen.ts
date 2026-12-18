// Kampania (autor 2026-12-17/18, docs/kampania.md krok 3): lista kampanii gracza i ekran etapu (miejsce koncertu,
// 5 utworów z gwiazdkami i wypłatą, postęp do następnego etapu). Grę, zapis i wypłaty robi `main.ts` przez `actions`.
// SPDX-License-Identifier: GPL-3.0-or-later

import { t, type TKey } from '../i18n';
import type { CampaignState, CampaignSummary, CampaignSongState } from '../profiles';
import { PER_STAGE, STAGE_STARS, songPay, stagePassed, stageStars, type Difficulty } from '../game/campaign';
import { esc, formatScore, Screen, starsHtml, type Nav } from './screens';
import { ucIcon } from './icons';

export interface CampaignActions {
  /** Kampanie gracza i stan konta Ultcoinów. */
  load(): Promise<{ campaigns: (CampaignSummary & { songs: number })[]; ultcoins: number }>;
  /** Pełny stan kampanii (po naprawie utworów, których nie ma w bibliotece). */
  open(id: string): Promise<CampaignState>;
  create(): void;
  remove(id: string): Promise<void>;
  play(c: CampaignState, song: CampaignSongState): void;
  /** Czy utwór jest w bibliotece (da się zagrać). */
  has(songId: string): boolean;
  /** Nazwa miejsca koncertu etapu (od 0). */
  venue(c: CampaignSummary, stage: number): string;
  /** Nick gracza, do którego należą kampanie. */
  owner(): string;
  back(): void;
  sfx(kind: 'move' | 'confirm' | 'back' | 'error'): void;
}

type View = 'list' | 'stage';

/** UC z separatorem tysięcy i ikonką. */
export function ucHtml(n: number, cls = ''): string {
  return `<span class="uc ${cls}">${ucIcon}<b>${formatScore(Math.round(n))}</b></span>`;
}

export class CampaignScreen extends Screen {
  view: View = 'list';
  private list: (CampaignSummary & { songs: number })[] | null = null;
  private ultcoins = 0;
  private sel = 0;
  private confirmDel: string | null = null;
  private error = '';
  /** Otwarta kampania i oglądany etap. */
  camp: CampaignState | null = null;
  private stage = 0;
  private songSel = 0;
  private token = 0;

  constructor(
    parent: HTMLElement,
    private actions: CampaignActions,
  ) {
    super(parent, 'campaign');
    this.el.addEventListener('click', (e) => {
      const el = e.target as HTMLElement;
      const st = el.closest<HTMLElement>('[data-stage]');
      if (st) return this.setStage(Number(st.dataset.stage));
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

  /** Otwiera listę (od nowa z serwera). */
  openList(): void {
    this.view = 'list';
    this.camp = null;
    this.confirmDel = null;
    void this.reload();
  }

  /** Otwiera ekran etapu kampanii (nowa kampania, powrót po utworze). */
  showCampaign(c: CampaignState, songId?: string): void {
    this.camp = c;
    this.view = 'stage';
    const played = songId ? c.songs.find((s) => s.id === songId) : undefined;
    this.stage = played ? played.stage : c.finished ? 0 : c.stage;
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
      this.view = 'stage';
      this.stage = c.finished ? 0 : c.stage;
      const songs = this.stageSongs();
      const firstTodo = songs.findIndex((s) => !s.passed);
      this.songSel = Math.max(0, firstTodo);
      this.actions.sfx('confirm');
      this.render();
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
            `<span class="cmp-n"><b>${esc(c.name)}</b><i>${esc(t(`inst.${c.instrument}` as TKey))} · ${esc(t(`diff.${c.difficulty}` as TKey))}</i></span>` +
            `<span class="cmp-w">${where}</span><span class="cmp-s">★ ${c.stars ?? 0}</span>${ucHtml(c.ultcoins, 'cmp-uc')}` +
            `<span class="cmp-d">${esc(new Date(c.lastPlay).toLocaleDateString())}</span>${del}</div>`,
        );
      });
    this.el.innerHTML =
      `<div class="hx-frame cmp-frame"><div class="hx-title">${esc(t('camp.title'))}</div>` +
      `<div class="cmp-top"><span class="cmp-who">${esc(this.actions.owner())}</span>${ucHtml(this.ultcoins, 'cmp-bank')}</div>` +
      `<div class="hx-list cmp-list">${rows.join('')}</div></div>` +
      `<div class="screen-hint">${esc(t('camp.listHint'))}</div>`;
    this.markSel();
  }

  // --- Ekran etapu ---
  private stageSongs(): CampaignSongState[] {
    return (this.camp?.songs ?? []).filter((s) => s.stage === this.stage).sort((a, b) => a.pos - b.pos);
  }

  private renderStage(c: CampaignState): void {
    const songs = this.stageSongs();
    const unlocked = c.finished ? c.stages - 1 : c.stage;
    const tabs = Array.from({ length: c.stages }, (_, s) => {
      const st = c.songs.filter((x) => x.stage === s);
      const done = stagePassed(st) && (s < c.stage || !!c.finished);
      const cls = [s === this.stage ? 'on' : '', s > unlocked ? 'lock' : '', done ? 'done' : ''].join(' ');
      return `<span data-stage="${s}" class="${cls}">${s > unlocked ? '🔒' : s + 1}</span>`;
    }).join('');
    const diff = c.difficulty as Difficulty;
    const stageNo = this.stage + 1;
    const list = songs
      .map((s, i) => {
        const missing = !this.actions.has(s.id);
        const best = s.passed ? s.stars : 0;
        const next = best < 5 ? songPay(best + 1, diff, stageNo) - songPay(best, diff, stageNo) : 0;
        const pay = s.paid ? ucHtml(s.paid, 'cmp-paid') : '<span class="cmp-paid none">–</span>';
        const hint = missing ? t('camp.missing') : best >= 5 ? t('camp.maxed') : t('camp.nextStar', { uc: formatScore(next) });
        const tried = s.plays ? t('camp.plays', { n: s.plays, fails: s.fails }) : t('camp.notPlayed');
        return (
          `<div class="cmp-song${missing ? ' missing' : ''}" data-i="${i}"><span class="cmp-mark"></span>` +
          `<span class="cmp-stars">${starsHtml(best)}</span>` +
          `<span class="cmp-n"><b>${esc(s.title)}</b><i>${esc(s.artist)}</i></span>` +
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
      `<div class="cmp-top"><span class="cmp-who">${esc(t(`inst.${c.instrument}` as TKey))} · ${esc(t(`diff.${c.difficulty}` as TKey))}</span>` +
      `<div class="cmp-tabs">${tabs}</div>${ucHtml(c.ultcoins, 'cmp-bank')}</div>` +
      `<div class="cmp-venue"><span>${esc(t('camp.stageN', { n: stageNo }))}</span><b>${esc(this.actions.venue(c, this.stage))}</b><span class="cmp-earned">${ucHtml(earned)}</span></div>` +
      `<div class="cmp-songs">${list}</div>` +
      `<div class="cmp-goal${cleared || passedAll ? ' ok' : ''}"><div class="cmp-bar"><i style="width:${(cleared ? 1 : pct) * 100}%"></i></div><span>${esc(goal)}</span></div></div>` +
      `<div class="screen-hint">${esc(t('camp.stageHint'))}</div>`;
    this.markSel();
  }

  private markSel(): void {
    const cls = this.view === 'list' ? '.cmp-row' : '.cmp-song';
    const sel = this.view === 'list' ? this.sel : this.songSel;
    this.el.querySelectorAll<HTMLElement>(cls).forEach((r) => r.classList.toggle('sel', Number(r.dataset.i) === sel));
    this.el.querySelector(`${cls}.sel`)?.scrollIntoView({ block: 'nearest' });
  }

  private setStage(s: number): void {
    const c = this.camp;
    if (!c) return;
    const unlocked = c.finished ? c.stages - 1 : c.stage;
    if (s < 0 || s > unlocked || s === this.stage) return this.actions.sfx(s > unlocked ? 'error' : 'move');
    this.stage = s;
    this.songSel = Math.min(this.songSel, Math.max(0, this.stageSongs().length - 1));
    this.actions.sfx('move');
    this.render();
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
    if (n === 'left' || n === 'right' || n === 'pageUp' || n === 'pageDown') return this.setStage(this.stage + (n === 'left' || n === 'pageUp' ? -1 : 1));
    if (n === 'up' || n === 'down') {
      const next = Math.max(0, Math.min(songs.length - 1, this.songSel + (n === 'up' ? -1 : 1)));
      if (next === this.songSel) return;
      this.songSel = next;
      this.actions.sfx('move');
      return this.markSel();
    }
    if (n === 'confirm') {
      const s = songs[this.songSel];
      if (!s || !this.actions.has(s.id)) return this.actions.sfx('error');
      return this.actions.play(c, s);
    }
    if (n === 'back') {
      this.actions.sfx('back');
      this.openList();
    }
  }
}
