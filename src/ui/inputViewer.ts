// Podgląd wciśnięć (autor 2026-12-25, 0.6.20): progi, strum i whammy obok toru; pomaga sprawdzić gitarę i nagrywać grę.
// SPDX-License-Identifier: GPL-3.0-or-later
const COLORS = ['#3ddc5a', '#ff4a4a', '#ffd23f', '#3fa9ff', '#ff9a2e'];

export class InputViewer {
  readonly el = document.createElement('div');
  private frets: HTMLElement[];
  private strumEl = document.createElement('i');
  private whammyEl = document.createElement('i');
  private offsetEl = document.createElement('span');
  private shown = '';
  private strumAt = -1e9;

  constructor(parent: HTMLElement) {
    this.el.className = 'input-viewer';
    this.el.hidden = true;
    this.frets = COLORS.map((c) => {
      const b = document.createElement('b');
      b.style.setProperty('--c', c);
      return b;
    });
    this.strumEl.className = 'iv-strum';
    this.whammyEl.className = 'iv-whammy';
    this.offsetEl.className = 'iv-ms';
    this.el.append(...this.frets, this.strumEl, this.whammyEl, this.offsetEl);
    parent.append(this.el);
  }

  strum(now: number): void {
    this.strumAt = now;
  }

  /** Przesunięcie ostatniego trafienia (ms). */
  offset(ms: number): void {
    if (this.el.hidden) return;
    const text = `${ms > 0 ? '+' : ms < 0 ? '−' : ''}${Math.abs(ms)} ms`;
    if (this.offsetEl.textContent !== text) this.offsetEl.textContent = text;
  }

  /** Co klatkę; zmienia stronę tylko wtedy, gdy coś się zmieniło. `right`: lewy brzeg toru w pikselach. */
  update(on: boolean, held: number, whammy: number, now: number, right: number | null): void {
    if (this.el.hidden === on) this.el.hidden = !on;
    if (!on) return;
    const strum = now - this.strumAt < 90;
    const key = `${held} ${strum} ${Math.round(whammy * 10)} ${right === null ? '' : Math.round(right)}`;
    if (key === this.shown) return;
    this.shown = key;
    this.frets.forEach((b, i) => b.classList.toggle('on', !!(held & (1 << i))));
    this.strumEl.classList.toggle('on', strum);
    this.whammyEl.style.transform = `scaleX(${Math.round(whammy * 10) / 10})`;
    this.el.style.right = right === null ? '' : `${Math.round(window.innerWidth - right + 14)}px`;
  }
}
