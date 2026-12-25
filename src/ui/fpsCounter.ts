import type { FpsPlace } from '../settings';
import { Tally } from '../render/pace';
import { t } from '../i18n';

/** Mały licznik klatek dla gracza (0.5.70, F3): nakładki sterownika karty nie widzą gry w przeglądarce ani w aplikacji. */
export class FpsCounter {
  readonly el = document.createElement('div');
  private big = document.createElement('b');
  private small = document.createElement('span');
  private frames = 0;
  private longest = 0;
  private since = 0;
  private placed = '';
  private tally = new Tally();

  constructor(parent: HTMLElement) {
    this.el.className = 'fps-counter';
    this.el.hidden = true;
    this.el.append(this.big, this.small);
    parent.append(this.el);
  }

  /**
   * `gap`: czas od poprzedniej klatki (ms); `gpu`: średni czas karty albo null; `scale`: ostrość sceny.
   * `run`: numer startu utworu albo null poza grą; średnia i minimum są z tego utworu i zostają na wynikach (0.5.73).
   */
  tick(on: boolean, gap: number, gpu: number | null, scale: number, run: number | null, lost = 0): void {
    if (run !== null) this.tally.frame(gap, run);
    if (this.el.hidden === on) this.el.hidden = !on;
    this.frames++;
    this.since += gap;
    this.longest = Math.max(this.longest, gap);
    if (this.since < 500) return;
    if (on) {
      this.big.textContent = `${Math.round((this.frames * 1000) / this.since)} FPS`;
      const { average, lowest } = this.tally;
      this.small.textContent = [
        ...(average === null || lowest === null ? [] : [t('fps.average', { n: Math.round(average) }), t('fps.lowest', { n: Math.round(lowest) }), t('fps.lost', { n: lost })]),
        t('fps.longest', { ms: this.longest.toFixed(1) }),
        ...(gpu === null ? [] : [t('fps.card', { ms: gpu.toFixed(1) })]),
        t('fps.stage', { p: Math.round(scale * 100) }),
      ].join('\n');
    }
    this.frames = this.longest = this.since = 0;
  }

  /** `track`: prawy brzeg toru przy dole ekranu (px); null poza grą, wtedy licznik stoi w lewym dolnym rogu. */
  place(place: FpsPlace, track: () => number | null): void {
    if (this.el.hidden) return;
    const edge = place === 'track' ? track() : null;
    const at = place !== 'track' ? place : edge === null ? 'bl' : 'track';
    // Gdy obok toru nie ma miejsca (kilka torów, kwadratowy ekran), licznik dosuwa się do brzegu.
    const left = edge === null ? 0 : Math.round(Math.min(edge + 14, window.innerWidth - this.el.offsetWidth - 8));
    const key = `${at} ${left}`;
    if (key === this.placed) return;
    this.placed = key;
    this.el.dataset.at = at;
    this.el.style.left = at === 'track' ? `${left}px` : '';
  }
}
