// Podsumowanie setlisty (autor 2026-12-17, 0.4.30, plan 0.5 krok 5): wyniki utworów zestawu i suma.
// SPDX-License-Identifier: GPL-3.0-or-later

import { t } from '../i18n';
import { setlistTotals, type SetlistResult } from '../game/setlist';
import { esc, formatScore, Screen, starsHtml, type Nav } from './screens';

export class SetlistSummaryScreen extends Screen {
  results: SetlistResult[] = [];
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
            : `<span class="sls-r rank-${esc(r.rank)}">${esc(r.rank)}</span><span class="sls-st">${starsHtml(r.stars)}</span>` +
              `<span class="sls-a">${(r.accuracy * 100).toFixed(1)}%</span><span class="sls-s">${formatScore(r.score)}</span>`) +
          `</div>`,
      )
      .join('');
    const btns = [t('sl.again'), t('sl.toSelect')]
      .map((label, i) => `<div class="menu-item${i === this.sel ? ' sel' : ''}" data-i="${i}">${esc(label)}</div>`)
      .join('');
    this.el.innerHTML =
      `<div class="hx-frame sls-frame"><div class="hx-title">${esc(t('sl.sumTitle'))}</div>` +
      `<div class="sls-list">${rows}</div>` +
      `<div class="sls-total"><span>${esc(t('sl.sumDone', { done: tot.done, total: tot.total }))}</span>` +
      `<span>${esc(t('sl.sumAcc'))}: <b>${(tot.accuracy * 100).toFixed(1)}%</b></span>` +
      `<span>${esc(t('sl.sumStars'))}: <b>${tot.stars}</b></span>` +
      `<span class="sls-sum">${esc(t('sl.sumTotal'))}: <b>${formatScore(tot.score)}</b></span></div>` +
      `<div class="sls-btns">${btns}</div></div>` +
      `<div class="screen-hint">${esc(t('sl.sumHint'))}</div>`;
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
