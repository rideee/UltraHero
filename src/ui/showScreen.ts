// Głosowanie w koncercie na życzenie (autor 2026-12-25, 0.6.19): pięć propozycji w kolorach progów.
// SPDX-License-Identifier: GPL-3.0-or-later
import { VOTE_SECONDS, winner, type Proposal } from '../game/show';
import { t, type TKey } from '../i18n';
import { esc, nickHtml, Screen, type Nav } from './screens';

const FRETS = ['#3ddc5a', '#ff4a4a', '#ffd23f', '#3fa9ff', '#ff9a2e'];

export interface ShowRound {
  proposals: Proposal[];
  index: number;
  total: number;
  /** Gracze głosujący progami; pusta lista = jeden gracz wybiera z listy. */
  voters: { name: string; color: string }[];
  pick(i: number): void;
  back(): void;
  /** Próg z klawiatury gracza (gra wieloosobowa). */
  keyVote?(code: string): { slot: number; fret: number } | null;
}

export class ShowScreen extends Screen {
  private round: ShowRound | null = null;
  private votes: (number | null)[] = [];
  private sel = 0;
  private endsAt = 0;
  private timer = 0;
  private done = false;

  constructor(parent: HTMLElement, private sfx: (kind: 'move' | 'confirm' | 'back' | 'error') => void) {
    super(parent, 'showvote');
    this.el.addEventListener('click', (e) => {
      const i = (e.target as HTMLElement).closest<HTMLElement>('[data-i]')?.dataset.i;
      if (i !== undefined) this.finish(Number(i));
    });
  }

  start(round: ShowRound): void {
    this.round = round;
    this.votes = round.voters.map(() => null);
    this.sel = 0;
    this.endsAt = 0;
    this.done = false;
  }

  get voting(): boolean {
    return (this.round?.voters.length ?? 0) > 1;
  }

  hide(): void {
    super.hide();
    window.clearInterval(this.timer);
  }

  /** Głos gracza; ostatni kończy głosowanie, inaczej zegar od pierwszego głosu. */
  vote(slot: number, fret: number): void {
    const r = this.round;
    if (!r || this.done || !r.proposals[fret] || slot < 0 || slot >= this.votes.length) return;
    this.votes[slot] = fret;
    this.sfx('move');
    if (this.votes.every((v) => v !== null)) return this.close();
    if (!this.endsAt) {
      this.endsAt = performance.now() + VOTE_SECONDS * 1000;
      this.timer = window.setInterval(() => {
        if (performance.now() >= this.endsAt) return this.close();
        const el = this.el.querySelector('.sv-clock');
        if (el) el.textContent = this.clock();
      }, 200);
    }
    this.render();
  }

  private clock(): string {
    return this.endsAt ? t('show.left', { n: Math.max(0, Math.ceil((this.endsAt - performance.now()) / 1000)) }) : t('show.vote');
  }

  private close(): void {
    this.finish(winner(this.votes.filter((v): v is number => v !== null), this.round!.proposals.length));
  }

  /** Chwila na zobaczenie wyniku, potem utwór. */
  private finish(i: number): void {
    const r = this.round;
    if (!r || this.done || !r.proposals[i]) return;
    this.done = true;
    this.sel = i;
    window.clearInterval(this.timer);
    this.sfx('confirm');
    this.render();
    window.setTimeout(() => this.isOpen && this.round === r && r.pick(i), this.voting ? 1100 : 250);
  }

  key(e: KeyboardEvent): boolean {
    const n = Number(/^(?:Digit|Numpad)([1-5])$/.exec(e.code)?.[1] ?? 0);
    const v = this.voting ? this.round?.keyVote?.(e.code) : null;
    if (!v && !(n && !this.voting)) return false;
    if (e.repeat) return true;
    if (v) this.vote(v.slot, v.fret);
    else this.finish(n - 1);
    return true;
  }

  nav(n: Nav): void {
    const r = this.round;
    if (!r || this.done) return;
    if (n === 'up' || n === 'down') {
      this.sel = (this.sel + (n === 'up' ? -1 : 1) + r.proposals.length) % r.proposals.length;
      this.sfx('move');
      this.render();
    } else if (n === 'confirm') this.finish(this.sel);
    else if (n === 'back' || n === 'fav') {
      this.sfx('back');
      r.back();
    }
  }

  render(): void {
    const r = this.round;
    if (!r) return;
    const why = (p: Proposal) => t(`show.k.${p.kind}` as TKey, { v: p.kind === 'genre' ? t(`flt.genre.${p.value}` as TKey) : p.kind === 'decade' ? t('flt.decade.v', { y: p.value }) : p.value });
    const rows = r.proposals.map((p, i) => {
      const sec = Math.round((p.song.lengthMs ?? 0) / 1000);
      const who = r.voters.flatMap((v, s) => (this.votes[s] === i ? [`<em style="--c:${v.color}">${nickHtml(v.name)}</em>`] : [])).join('');
      const cls = this.done ? (i === this.sel ? ' win' : ' lost') : !this.voting && i === this.sel ? ' sel' : '';
      return `<div class="sv-row${cls}" data-i="${i}" style="--f:${FRETS[i]}"><i class="sv-fret">${i + 1}</i><div class="sv-song"><b>${esc(p.song.title)}</b><span>${esc(p.song.artist)}${sec ? ` · ${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, '0')}` : ''}</span></div><div class="sv-votes">${who}</div><small>${esc(why(p))}</small></div>`;
    }).join('');
    this.el.innerHTML =
      `<div class="hx-frame sv-frame"><div class="hx-title">${esc(t('show.title'))}</div><div class="flt-sum">${esc(t('show.pos', { pos: r.index + 1, total: r.total }))}${this.voting ? ` · <span class="sv-clock">${esc(this.done ? t('show.chosen') : this.clock())}</span>` : ''}</div>${rows}</div>` +
      `<div class="screen-hint"><span>${esc(t(this.voting ? 'show.hintVote' : 'show.hint'))}</span></div>`;
  }
}
