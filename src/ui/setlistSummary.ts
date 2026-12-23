// Podsumowanie setlisty (autor 2026-12-17, 0.4.30, plan 0.5 krok 5): wyniki utworów zestawu i suma.
// SPDX-License-Identifier: GPL-3.0-or-later

import { t } from '../i18n';
import { setlistTotals, type SetlistResult, type SetlistRun } from '../game/setlist';
import { tableLabel } from '../game/modifiers';
import { esc, formatScore, nickHtml, Screen, starsHtml, type Nav } from './screens';
import type { MpMode } from './lobby';

/** Gracz w podsumowaniu setlisty gry wieloosobowej (0.4.41): sumy z utworów zestawu. */
export interface SetlistMpPlayer {
  name: string;
  color: string;
  score: number;
  stars: number;
  done: number;
  total: number;
  accuracy: number;
}

export class SetlistSummaryScreen extends Screen {
  results: SetlistResult[] = [];
  /** Ten przebieg (0.4.32) i tabela setlisty w jego trybie (null = wczytuje). */
  current: SetlistRun | null = null;
  board: SetlistRun[] | null = null;
  /** Przebieg z autoplayem: bez zapisu. */
  notSaved = false;
  /** Gra wieloosobowa (0.4.41): wiersze utworów to zwycięzca albo zespół, z prawej gracze zamiast tabeli setlisty. */
  mp: { mode: MpMode; players: SetlistMpPlayer[] } | null = null;
  private sel = 0;

  constructor(
    parent: HTMLElement,
    private onAgain: () => void,
    private onDone: () => void,
    private onMove: () => void,
  ) {
    super(parent, 'setlistsum');
    this.el.addEventListener('click', (e) => {
      const b = (e.target as HTMLElement).closest<HTMLElement>('[data-i]');
      if (!b) return;
      this.sel = Number(b.dataset.i);
      this.run();
    });
  }

  show(): void {
    this.sel = 0;
    super.show();
  }

  render(): void {
    const tot = setlistTotals(this.results);
    const rows = this.results
      .map(
        (r, i) =>
          `<div class="sls-row${r.failed ? ' failed' : ''}"><span class="sls-n">${i + 1}.</span>` +
          `<span class="sls-t"><b>${esc(r.title)}</b><em>${esc(r.artist)} · ${esc(r.part)}</em></span>` +
          (r.failed
            ? `<span class="sls-fail">${esc(t('sl.failed'))}</span>`
            : `<span class="sls-r rank-${esc(r.rank)}">${esc(r.rank)}</span><span class="sls-st">${starsHtml(r.stars, 5, r.rank === 'S')}</span>` +
              `<span class="sls-a">${(r.accuracy * 100).toFixed(1)}%</span><span class="sls-s">${formatScore(r.score)}</span>`) +
          `</div>`,
      )
      .join('');
    const btns = [t('sl.again'), t('sl.toSelect')]
      .map((label, i) => `<div class="menu-item${i === this.sel ? ' sel' : ''}" data-i="${i}">${esc(label)}</div>`)
      .join('');
    this.el.innerHTML =
      `<div class="hx-frame sls-frame"><div class="hx-title">${esc(t('sl.sumTitle'))}</div>` +
      (this.current ? `<div class="sls-name">${esc(this.current.name)}</div>` : '') +
      `<div class="sls-main"><div class="sls-list">${rows}</div>${this.mp ? this.playersHtml(this.mp) : this.boardHtml()}</div>` +
      (this.mp ? this.mpTotalHtml(this.mp, tot.done, tot.total) : this.totalHtml(tot)) +
      `<div class="sls-btns">${btns}</div></div>` +
      `<div class="screen-hint">${esc(t('sl.sumHint'))}</div>`;
  }

  private totalHtml(tot: ReturnType<typeof setlistTotals>): string {
    return (
      `<div class="sls-total"><span>${esc(t('sl.sumDone', { done: tot.done, total: tot.total }))}</span>` +
      `<span>${esc(t('sl.sumAcc'))}: <b>${(tot.accuracy * 100).toFixed(1)}%</b></span>` +
      `<span>${esc(t('sl.sumStars'))}: <b>${tot.stars}</b></span>` +
      `<span class="sls-sum">${esc(t('sl.sumTotal'))}: <b>${formatScore(tot.score)}</b></span></div>`
    );
  }

  /** Rywalizacja: zwycięzca zestawu (suma wyników); kooperacja: wynik zespołu. */
  private mpTotalHtml(mp: { mode: MpMode; players: SetlistMpPlayer[] }, done: number, total: number): string {
    const sum = mp.players.reduce((a, p) => a + p.score, 0);
    const best = Math.max(0, ...mp.players.map((p) => p.score));
    const top = mp.players.filter((p) => p.score === best);
    const head =
      mp.mode === 'coop'
        ? `<span class="sls-sum">${esc(t('mpres.team'))}: <b>${formatScore(sum)}</b></span>`
        : `<span class="sls-sum"><b>${esc(top.length > 1 || !best ? t('mpres.draw') : t('mpres.winner', { name: top[0]!.name }))}</b></span>`;
    return `<div class="sls-total"><span>${esc(t('sl.sumDone', { done, total }))}</span>${head}</div>`;
  }

  /** Gracze zestawu: suma wyników, gwiazdki, zaliczone utwory, średnia celność. */
  private playersHtml(mp: { mode: MpMode; players: SetlistMpPlayer[] }): string {
    const list = mp.mode === 'versus' ? [...mp.players].sort((a, b) => b.score - a.score) : mp.players;
    const rows = list
      .map(
        (p, i) =>
          `<div class="sls-brow"><span>${mp.mode === 'versus' ? `${i + 1}.` : ''}</span><b style="color:${esc(p.color)}">${esc(p.name)}</b>` +
          `<span class="sls-bdone" title="${(p.accuracy * 100).toFixed(1)}%">${p.done}/${p.total}</span><span class="sls-bscore">${formatScore(p.score)}</span></div>`,
      )
      .join('');
    return `<div class="sls-board"><div class="sls-bhead">${esc(t('sl.players'))}<em>${esc(t(mp.mode === 'coop' ? 'mp.coop' : 'mp.versus'))}</em></div>${rows}${this.notSaved ? `<div class="sls-bnote">${esc(t('sl.notSaved'))}</div>` : ''}</div>`;
  }

  /** Tabela setlisty (ten sam tryb i modyfikatory), bieżący przebieg wyróżniony. */
  private boardHtml(): string {
    const cur = this.current;
    if (!cur) return '';
    const head = `<div class="sls-bhead">${esc(t('sl.board'))}<em>${esc(tableLabel(cur.table, t as (k: string) => string))}</em></div>`;
    if (!this.board) return `<div class="sls-board">${head}<div class="sls-bnote">${esc(t('sl.boardLoading'))}</div></div>`;
    const isCur = (r: SetlistRun) => r.score === cur.score && r.nick === cur.nick && Math.abs(r.date - cur.date) < 120000;
    const at = this.board.findIndex(isCur);
    const rows = this.board
      .slice(0, 8)
      .map((r, i) => `<div class="sls-brow${i === at ? ' cur' : ''}"><span>${i + 1}.</span><b>${r.nick ? nickHtml(r.nick) : esc(t('gh.local'))}</b><span class="sls-bdone">${r.done}/${r.total}</span><span class="sls-bscore">${formatScore(r.score)}</span></div>`)
      .join('');
    const place = (at >= 8 ? `<div class="sls-bnote">${esc(t('sl.place', { n: at + 1 }))}</div>` : '') + (this.notSaved ? `<div class="sls-bnote">${esc(t('sl.notSaved'))}</div>` : '');
    return `<div class="sls-board">${head}${rows || `<div class="sls-bnote">${esc(t('sl.boardEmpty'))}</div>`}${place}</div>`;
  }

  private run(): void {
    if (this.sel === 0) this.onAgain();
    else this.onDone();
  }

  nav(n: Nav): void {
    if (n === 'up' || n === 'down' || n === 'left' || n === 'right') {
      this.sel = this.sel === 0 ? 1 : 0;
      this.onMove();
      this.render();
    } else if (n === 'confirm') this.run();
    else if (n === 'back') this.onDone();
  }
}
