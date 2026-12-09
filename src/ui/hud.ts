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
  private status: HTMLDivElement;
  private hint: HTMLDivElement;

  constructor(parent: HTMLElement) {
    const root = document.createElement('div');
    root.className = 'hud';
    root.innerHTML = `
      <div class="hud-judgement"></div>
      <div class="hud-combo"></div>
      <div class="hud-counters"></div>
      <div class="hud-banner"></div>
      <div class="hud-status"></div>
      <div class="hud-hint"></div>
      <div class="hud-countdown"></div>
      <label class="hud-volume">MUZYKA <input type="range" min="0" max="100" step="5"><span></span></label>`;
    parent.appendChild(root);
    this.judgement = root.querySelector('.hud-judgement')!;
    this.combo = root.querySelector('.hud-combo')!;
    this.counters = root.querySelector('.hud-counters')!;
    this.banner = root.querySelector('.hud-banner')!;
    this.status = root.querySelector('.hud-status')!;
    this.hint = root.querySelector('.hud-hint')!;
    this.countdown = root.querySelector('.hud-countdown')!;
    this.volumeInput = root.querySelector('.hud-volume input')!;
    this.volumeValue = root.querySelector('.hud-volume span')!;
    this.volumeInput.addEventListener('input', () => {
      const v = Number(this.volumeInput.value) / 100;
      this.volumeValue.textContent = `${Math.round(v * 100)}%`;
      this.onVolume?.(v);
    });
    // Strzałki to strum: suwak nie może zatrzymać fokusu klawiatury.
    this.volumeInput.addEventListener('change', () => this.volumeInput.blur());
    this.volumeInput.addEventListener('pointerup', () => this.volumeInput.blur());
  }

  private countdown: HTMLDivElement;
  private volumeInput: HTMLInputElement;
  private volumeValue: HTMLSpanElement;
  private lastCountdown = '';
  /** Wołane przy przesuwaniu suwaka głośności (0…1). */
  onVolume?: (volume: number) => void;

  setVolume(volume: number): void {
    this.volumeInput.value = String(Math.round(volume * 100));
    this.volumeValue.textContent = `${Math.round(volume * 100)}%`;
  }

  /** Odliczanie do następnych nut (sekundy); `null` chowa. */
  setCountdown(seconds: number | null): void {
    const text = seconds === null ? '' : `NASTĘPNE NUTY ZA <b>${seconds}</b> s`;
    if (text === this.lastCountdown) return;
    this.lastCountdown = text;
    this.countdown.innerHTML = text;
    this.countdown.style.display = text ? '' : 'none';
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

  /** Mały stan w rogu (np. wyciszenie, gamepad mode). */
  setStatus(items: string[]): void {
    this.status.innerHTML = items.map((i) => `<span>${i}</span>`).join('');
  }

  /** Podpowiedź u dołu ekranu; pusty tekst chowa. */
  setHint(html: string): void {
    this.hint.innerHTML = html;
    this.hint.style.display = html ? '' : 'none';
  }

  private toastTimer = 0;

  /** Krótki komunikat u dołu ekranu (znika sam). */
  toast(text: string, ms = 3500): void {
    this.setHint(text.replace(/[<>&]/g, (c) => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;' })[c]!));
    window.clearTimeout(this.toastTimer);
    this.toastTimer = window.setTimeout(() => this.setHint(''), ms);
  }

  /** Duży napis na środku (pauza, kalibracja); pusty tekst chowa. */
  setBanner(html: string): void {
    this.banner.innerHTML = html;
    this.banner.style.display = html ? '' : 'none';
  }
}
