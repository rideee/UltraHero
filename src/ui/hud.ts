import type { Grade, JudgeStats } from '../game/judge';

const LABELS: Record<Grade | 'overstrum', string> = {
  perfect: 'PERFECT!',
  good: 'GOOD',
  ok: 'OK',
  miss: 'MISS',
  overstrum: 'MISS',
};

/**
 * Tymczasowy HUD rozgrywki (w obszarze 16:9): ocena ostatniego uderzenia, combo i liczniki.
 * Docelowy wygląd z makiety (wynik, mnożnik, gwiazdki) dochodzi w etapach 5 i 7.
 */
export class Hud {
  private judgement: HTMLDivElement;
  private combo: HTMLDivElement;
  private counters: HTMLDivElement;
  private banner: HTMLDivElement;

  constructor(parent: HTMLElement) {
    const root = document.createElement('div');
    root.className = 'hud';
    root.innerHTML = `
      <div class="hud-judgement"></div>
      <div class="hud-combo"></div>
      <div class="hud-counters"></div>
      <div class="hud-banner"></div>`;
    parent.appendChild(root);
    this.judgement = root.querySelector('.hud-judgement')!;
    this.combo = root.querySelector('.hud-combo')!;
    this.counters = root.querySelector('.hud-counters')!;
    this.banner = root.querySelector('.hud-banner')!;
  }

  showGrade(grade: Grade | 'overstrum', offsetMs?: number): void {
    const el = this.judgement;
    el.textContent = LABELS[grade];
    el.dataset.grade = grade;
    el.title = offsetMs === undefined ? '' : `${offsetMs > 0 ? '+' : ''}${offsetMs} ms`;
    // Restart animacji.
    el.classList.remove('pop');
    void el.offsetWidth;
    el.classList.add('pop');
  }

  setStats(s: JudgeStats): void {
    this.combo.textContent = s.combo >= 2 ? `${s.combo} COMBO` : '';
    this.counters.innerHTML =
      `<span class="c-perfect">P ${s.perfect}</span> <span class="c-good">G ${s.good}</span> ` +
      `<span class="c-ok">O ${s.ok}</span> <span class="c-miss">M ${s.miss}</span> <span class="c-over">X ${s.overstrum}</span>`;
  }

  /** Duży napis na środku (pauza, kalibracja); pusty tekst chowa. */
  setBanner(html: string): void {
    this.banner.innerHTML = html;
    this.banner.style.display = html ? '' : 'none';
  }
}
