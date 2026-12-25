/**
 * Wyniki gry wieloosobowej: rywalizacja = ranking graczy i zwycięzca, kooperacja = wspólny wynik zespołu
 * i wkład każdego gracza.
 */
import { t } from '../i18n';
import { payNote, esc, formatScore, nickHtml, Screen, starsHtml, type Nav } from './screens';
import { ucIcon } from './icons';
import { ultraStyle } from './ultraStar';
import type { MpMode } from './lobby';

export interface MpResultRow {
  name: string;
  color: string;
  /** Kolor Ultra gracza (gwiazdki przy randze S). */
  ultra?: string;
  part: string;
  score: number;
  stars: number;
  rank: string;
  accuracy: number;
  maxCombo: number;
  /** Gracz odpadł (pasek publiczności): w rywalizacji na końcu tabeli, bez miejsca. */
  failed?: boolean;
  /** Zarobek gracza za ten utwór (0.5.76); brak = gość albo jeszcze zapisuje. */
  paid?: number;
}

export interface MpResultData {
  title: string;
  mode: MpMode;
  rows: MpResultRow[];
  team: { score: number; stars: number } | null;
  autoplay: boolean;
  /** Kolumna z zarobkiem: choć jeden gracz gra z profilem. */
  pay?: boolean;
  /** Setlista (0.4.41): napis o następnym utworze i odliczaniu (zmienia go `setNote`). */
  setlist?: string | null;
}

const payHtml = (uc: number | undefined): string => (uc === undefined ? '' : `<span class="uc">${ucIcon}<b>${uc ? '+' : ''}${formatScore(uc)}</b></span>`);

export class MpResultsScreen extends Screen {
  data: MpResultData | null = null;

  constructor(
    parent: HTMLElement,
    private onContinue: () => void,
    private onReplay: () => void,
  ) {
    super(parent, 'mpresults');
  }

  render(): void {
    const d = this.data;
    if (!d) return;
    const rows = d.mode === 'versus' ? [...d.rows].sort((a, b) => Number(!!a.failed) - Number(!!b.failed) || b.score - a.score) : d.rows;
    const alive = rows.filter((r) => !r.failed);
    const best = alive[0]?.score ?? 0;
    const winners = alive.filter((r) => r.score === best);
    const headline =
      d.mode === 'coop'
        ? `<div class="mr-team"><span>${esc(t('mpres.team'))}</span><b>${Math.floor(d.team?.score ?? 0).toLocaleString()}</b>${starsHtml(d.team?.stars ?? 0)}</div>`
        : rows.length > 1 && winners.length
          ? `<div class="mr-winner">${esc(winners.length > 1 ? t('mpres.draw') : t('mpres.winner', { name: winners[0].name }))}</div>`
          : '';
    const body = rows
      .map((r, i) => {
        const place = d.mode !== 'versus' ? '' : r.failed ? '—' : `${alive.findIndex((q) => q.score === r.score) + 1}.`;
        return (
          `<div class="mr-row"${r.ultra ? ` style="${ultraStyle(r.ultra)}"` : ''}><span class="mr-place">${place}</span><span class="mr-name" style="color:${r.color}">${nickHtml(r.name)}</span>` +
          `<span class="mr-part">${esc(r.part)}</span><span class="mr-score">${Math.floor(r.score).toLocaleString()}</span>` +
          `<span class="mr-stars">${starsHtml(r.stars, 5, r.rank === 'S')}</span><span class="mr-rank${r.failed ? ' mr-out' : ''}">${esc(r.failed ? t('fail.out') : r.rank)}</span>` +
          `<span class="mr-acc">${Math.round(r.accuracy * 100)}%</span><span class="mr-combo">${r.maxCombo}</span>${d.pay ? `<span class="mr-pay">${payHtml(r.paid)}</span>` : ''}</div>` +
          (i === 0 && d.mode === 'versus' && rows.length > 1 ? '' : '')
        );
      })
      .join('');
    this.el.innerHTML =
      `<div class="screen-title">${esc(d.title)}</div>` +
      headline +
      `<div class="screen-panel mr-table${d.pay ? ' with-pay' : ''}${rows.some((r) => r.failed) ? ' with-out' : ''}"><div class="mr-row mr-head"><span>${d.mode === 'versus' ? esc(t('mpres.place')) : ''}</span>` +
      `<span>${esc(t('mpres.player'))}</span><span>${esc(t('mpres.part'))}</span><span>${esc(t('mpres.score'))}</span><span></span><span></span>` +
      `<span>${esc(t('mpres.acc'))}</span><span>${esc(t('mpres.combo'))}</span>${d.pay ? `<span>${esc(t('mpres.pay'))}</span>` : ''}</div>${body}</div>` +
      (d.autoplay ? `<div class="mr-note">AUTOPLAY</div>` : '') +
      `<div class="mr-setlist"${d.setlist ? '' : ' hidden'}>${esc(d.setlist ?? '')}</div>` +
      `<div class="screen-hint"><span>${esc(t('mpres.hint'))}</span></div>`;
  }

  /** Zarobek gracza po odpowiedzi serwera. */
  setPaid(row: MpResultRow, uc: number): void {
    row.paid = uc;
    if (this.isOpen && this.data?.rows.includes(row)) this.render();
  }

  setNote(text: string | null): void {
    if (this.data) this.data.setlist = text;
    const el = this.el.querySelector<HTMLElement>('.mr-setlist');
    if (!el) return;
    el.hidden = !text;
    payNote(el, text ?? '', this.data ?? el);
  }

  nav(n: Nav): void {
    if (n === 'confirm' || n === 'back') this.onContinue();
    else if (n === 'alt') this.onReplay();
  }
}
