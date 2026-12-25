import { Benchmark, type TestResult } from '../render/benchmark';
import { CULPRITS, frameText, type FrameReport } from '../render/frameLog';
import { t, type TKey } from '../i18n';
import { copyText } from './settingsScreen';
import { esc, Screen, type Nav } from './screens';

export interface BenchmarkActions {
  close(): void;
  /** Druga część: utwór próbny w prawdziwej grze, na ustawieniach gracza. */
  song(): void;
  /** Ustawia zalecaną jakość. */
  apply(result: TestResult): void;
  refreshRate(): number;
  sfx(kind: 'confirm' | 'back'): void;
}

/** Test wydajności (autor 2026-12-23, 0.5.73): koncert na żywo z paskiem postępu, od 0.6.10 potem utwór próbny, na końcu wynik i zalecana jakość. */
export class BenchmarkScreen extends Screen {
  test: Benchmark | null = null;
  result: TestResult | null = null;
  /** Wynik utworu próbnego. */
  report: FrameReport | null = null;
  private copied = false;
  private shown = '';
  private since = 0;

  constructor(parent: HTMLElement, private actions: BenchmarkActions) {
    super(parent, 'benchmark');
    this.el.addEventListener('click', (e) => {
      if ((e.target as HTMLElement).closest('.bm-copy')) return this.copy();
      const nav = (e.target as HTMLElement).closest<HTMLElement>('[data-nav]')?.dataset.nav;
      if (nav) this.nav(nav as Nav);
    });
  }

  /** Utwór próbny się skończył: następne pokazanie ekranu to wynik, a nie nowy test. */
  finish(report: FrameReport): void {
    this.report = report;
  }

  show(): void {
    if (this.report && this.result) return super.show();
    this.report = null;
    this.copied = false;
    this.test = new Benchmark();
    this.result = null;
    this.shown = '';
    this.since = 0;
    super.show();
  }

  hide(): void {
    super.hide();
    if (this.report) this.report = this.result = null;
    this.test = null;
  }

  get running(): boolean {
    return this.isOpen && !!this.test && !this.result;
  }

  /** Po narysowaniu klatek: postęp na ekranie, a na końcu wynik. */
  progress(now: number): void {
    const b = this.test;
    if (!b || this.result) return;
    if (b.done) {
      this.result = b.result(this.actions.refreshRate());
      return this.actions.song();
    }
    this.el.querySelector<HTMLElement>('.bm-bar i')!.style.transform = `scaleX(${b.progress.toFixed(3)})`;
    const step = `${b.step!.level} ${b.step!.shot}`;
    if (step === this.shown && now - this.since < 400) return;
    this.shown = step;
    this.since = now;
    const fps = b.fps;
    this.el.querySelector('.bm-now')!.textContent =
      `${t(`set.quality.${b.step!.level}`)} · ${t(`bench.${b.step!.shot}`)}${fps === null ? '' : ` · ${t('bench.fps', { n: Math.round(fps) })}`}`;
  }

  render(): void {
    const r = this.result;
    this.el.classList.toggle('run', !r);
    if (!r) {
      this.el.innerHTML = `<div class="bm-run"><b>${esc(t('bench.title'))}</b><div class="bm-bar"><i></i></div><span class="bm-now">${esc(t('bench.loading'))}</span></div>
        <div class="screen-hint"><button data-nav="back">${esc(t('bench.stop'))}</button></div>`;
      return;
    }
    const num = (n: number) => (n < 10 ? n.toFixed(1) : String(Math.round(n)));
    const row = (level: 'high' | 'medium') =>
      `<tr class="${level === r.best ? 'on' : ''}"><th>${esc(t(`set.quality.${level}`))}</th><td>${num(r.levels[level].avg)}</td><td>${num(r.levels[level].low)}</td></tr>`;
    const limit = r.best === 'low' ? '' : r.limit === null ? t('bench.noLimit') : t('bench.limit', { n: r.limit });
    this.el.innerHTML = `<div class="hx-frame bm-frame"><div class="hx-title">${esc(t('bench.title'))}</div>
      <table class="bm-table"><tr><td></td><td>${esc(t('bench.avg'))}</td><td>${esc(t('bench.low'))}</td></tr>${row('high')}${row('medium')}
      <tr class="${r.best === 'low' ? 'on' : ''}"><th>${esc(t('set.quality.low'))}</th><td colspan="2">${esc(t('bench.still'))}</td></tr></table>
      ${this.songHtml()}
      <div class="bm-best">${esc(t('bench.best'))} <b>${esc(t(`set.quality.${r.best}` as TKey))}</b></div>
      <div class="bm-note">${esc([limit, t('bench.note')].filter(Boolean).join(' '))}</div>
      <button class="set-btn bm-ok" data-nav="confirm">${esc(t('bench.apply'))}</button></div>
      <div class="screen-hint"><span>${esc(t('bench.hint'))}</span></div>`;
  }

  private songHtml(): string {
    const r = this.report;
    if (!r) return '';
    const cell = (label: TKey, value: string) => `<div><span>${esc(t(label))}</span><b>${esc(value)}</b></div>`;
    const near = r.near.slice(0, 3).map(([k, n]) => `${t(`near.${k}` as TKey)} (${n})`).join(', ');
    const worst = CULPRITS.filter((k) => r.by[k]).sort((a, b) => r.by[b]! - r.by[a]!)[0];
    return `<div class="bm-song"><div class="bm-head">${esc(t('bench.song', { limit: r.limit || r.hz }))}</div>
      <div class="bm-cells">${cell('bench.song.avg', String(Math.round(r.avg)))}${cell('bench.song.low', String(Math.round(r.low)))}${cell('bench.song.lost', `${r.lost} / ${r.frames}`)}${cell('bench.song.longest', `${r.longest} ms`)}</div>
      <div class="bm-note">${esc(r.lost ? [worst && t('bench.song.by', { by: t(`by.${worst}` as TKey) }), near && t('bench.song.near', { near })].filter(Boolean).join(' ') : t('bench.song.clean'))}</div>
      <button class="set-btn bm-copy">${esc(t(this.copied ? 'frames.copied' : 'frames.copy'))}</button></div>`;
  }

  private copy(): void {
    if (!this.report) return;
    this.actions.sfx('confirm');
    void copyText(frameText(this.report)).then((ok) => {
      this.copied = ok;
      this.render();
    });
  }

  nav(n: Nav): void {
    if (n === 'alt') return this.copy();
    if (n === 'back') {
      this.actions.sfx('back');
      return this.actions.close();
    }
    if (n !== 'confirm' || !this.result) return;
    this.actions.sfx('confirm');
    this.actions.apply(this.result);
    this.actions.close();
  }
}
