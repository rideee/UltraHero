import type { Viewport } from '../render/viewport';

/** Tekst debugowy w rogu obszaru gry: ekran, render, skala, FPS i dodatkowe linie (np. zegar utworu). */
export class DebugPanel {
  readonly el: HTMLDivElement;
  /** Dodatkowe linie dopisywane przy każdym odświeżeniu (np. stan odtwarzania). */
  extra: () => string[] = () => [];

  private frames = 0;
  private lastFpsTime = 0;
  private fps = 0;
  private viewport: Viewport | null = null;

  constructor(parent: HTMLElement) {
    this.el = document.createElement('div');
    this.el.className = 'debug-panel';
    parent.appendChild(this.el);
  }

  set visible(v: boolean) {
    this.el.style.display = v ? '' : 'none';
  }

  setViewport(v: Viewport): void {
    this.viewport = v;
    this.draw();
  }

  tick(now: number): void {
    this.frames++;
    if (now - this.lastFpsTime >= 250) {
      this.fps = Math.round((this.frames * 1000) / (now - this.lastFpsTime));
      this.frames = 0;
      this.lastFpsTime = now;
      this.draw();
    }
  }

  private draw(): void {
    const v = this.viewport;
    if (!v) return;
    const dpr = window.devicePixelRatio || 1;
    const screenW = Math.round(window.innerWidth * dpr);
    const screenH = Math.round(window.innerHeight * dpr);
    const integer = Math.abs(v.scale - Math.round(v.scale)) < 1e-6;
    const extra =
      v.safeX > 0 ? `+${v.safeX * 2} px sceny po bokach` : v.safeY > 0 ? `+${v.safeY * 2} px sceny u góry/dołu` : 'brak';
    this.el.textContent = [
      `ekran ${screenW}×${screenH} (${(screenW / screenH).toFixed(3)}:1, dpr ${dpr})`,
      `render ${v.renderW}×${v.renderH}, obszar gry 640×360`,
      `skala ×${v.scale.toFixed(3)} ${integer ? '(całkowita)' : '(ułamkowa, sharp pixel)'}`,
      `dodatkowo: ${extra}`,
      `${this.fps} FPS · F3 ukrywa`,
      ...this.extra(),
    ].join('\n');
  }
}
