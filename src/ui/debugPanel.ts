import type { Viewport } from '../render/viewport';

/** Tekst debugowy w rogu obszaru gry: ekran, render, skala, FPS i dodatkowe linie (np. zegar utworu). */
export class DebugPanel {
  readonly el: HTMLDivElement;
  /** Dodatkowe linie dopisywane przy każdym odświeżeniu (np. stan odtwarzania). */
  extra: () => string[] = () => [];

  private frames = 0;
  /** Czas obliczeń klatki w JS (ms): średnia i najgorsza z ostatniego okna 250 ms. */
  private cpuSum = 0;
  private cpuMax = 0;
  private cpuAvg = 0;
  private cpuPeak = 0;
  private worstGap = 0;
  private lastTick = 0;
  private gapShown = 0;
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

  /** `cpuMs`: ile trwało liczenie tej klatki (bez czekania na GPU). */
  tick(now: number, cpuMs = 0): void {
    this.frames++;
    this.cpuSum += cpuMs;
    this.cpuMax = Math.max(this.cpuMax, cpuMs);
    if (this.lastTick) this.worstGap = Math.max(this.worstGap, now - this.lastTick);
    this.lastTick = now;
    if (now - this.lastFpsTime >= 250) {
      this.fps = Math.round((this.frames * 1000) / (now - this.lastFpsTime));
      this.cpuAvg = this.cpuSum / Math.max(1, this.frames);
      this.cpuPeak = this.cpuMax;
      this.gapShown = this.worstGap;
      this.cpuSum = 0;
      this.cpuMax = 0;
      this.worstGap = 0;
      this.frames = 0;
      this.lastFpsTime = now;
      this.draw();
    }
  }

  /** Ostatnie pomiary (do testów z konsoli). */
  get stats(): { fps: number; cpuAvg: number; cpuPeak: number; worstGap: number } {
    return { fps: this.fps, cpuAvg: this.cpuAvg, cpuPeak: this.cpuPeak, worstGap: this.gapShown };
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
      `${this.fps} FPS · klatka JS ${this.cpuAvg.toFixed(2)} ms (max ${this.cpuPeak.toFixed(1)}) · najdłuższa przerwa ${this.gapShown.toFixed(0)} ms · F3 ukrywa`,
      ...this.extra(),
    ].join('\n');
  }
}
