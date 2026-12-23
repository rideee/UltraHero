import { Benchmark, type TestResult } from '../render/benchmark';
import { t, type TKey } from '../i18n';
import { esc, Screen, type Nav } from './screens';

export interface BenchmarkActions {
  close(): void;
  /** Ustawia zalecaną jakość. */
  apply(result: TestResult): void;
  refreshRate(): number;
  sfx(kind: 'confirm' | 'back'): void;
}

/** Test wydajności (autor 2026-12-23, 0.5.73): koncert na żywo z paskiem postępu, potem wynik i zalecana jakość. */
export class BenchmarkScreen extends Screen {
  test: Benchmark | null = null;
  result: TestResult | null = null;
  private shown = '';
  private since = 0;

  constructor(parent: HTMLElement, private actions: BenchmarkActions) {
    super(parent, 'benchmark');
    this.el.addEventListener('click', (e) => {
      const nav = (e.target as HTMLElement).closest<HTMLElement>('[data-nav]')?.dataset.nav;
      if (nav) this.nav(nav as Nav);
    });
  }

  show(): void {
    this.test = new Benchmark();
    this.result = null;
    this.shown = '';
    this.since = 0;
    super.show();
  }

  hide(): void {
    super.hide();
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
      return this.render();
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
      <div class="bm-best">${esc(t('bench.best'))} <b>${esc(t(`set.quality.${r.best}` as TKey))}</b></div>
      <div class="bm-note">${esc([limit, t('bench.note')].filter(Boolean).join(' '))}</div>
      <button class="set-btn bm-ok" data-nav="confirm">${esc(t('bench.apply'))}</button></div>
      <div class="screen-hint"><span>${esc(t('bench.hint'))}</span></div>`;
  }

  nav(n: Nav): void {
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
