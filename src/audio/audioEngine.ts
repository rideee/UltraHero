import type { AudioTimeSource } from './songClock';
import bendUrl from './whammyBend.js?url&no-inline';

/**
 * Jedyny AudioContext gry. Przeglądarki pozwalają włączyć dźwięk dopiero po geście gracza
 * (klik, klawisz, przycisk pada), więc `unlock()` wołamy z takiego zdarzenia.
 */
export class AudioEngine implements AudioTimeSource {
  readonly ctx: AudioContext;
  readonly master: GainNode;
  /** Whammy w wątku dźwięku; bez niego (strona po http, stara przeglądarka) zostaje prostszy efekt. */
  bendReady = false;

  constructor() {
    this.ctx = new AudioContext({ latencyHint: 'interactive' });
    this.master = this.ctx.createGain();
    this.master.connect(this.ctx.destination);
    void this.ctx.audioWorklet?.addModule(bendUrl).then(() => (this.bendReady = true), () => undefined);
  }

  /** Głośność całego dźwięku gry 0…1, wyciszenie ma pierwszeństwo (płynnie, bez trzasku). */
  setVolume(volume: number, muted = false): void {
    // Kwadrat: suwak bliższy temu, jak słyszymy głośność.
    const gain = muted ? 0 : Math.max(0, Math.min(1, volume)) ** 2;
    this.master.gain.setTargetAtTime(gain, this.ctx.currentTime, 0.015);
  }

  get unlocked(): boolean {
    return this.ctx.state === 'running';
  }

  async unlock(): Promise<void> {
    if (this.ctx.state !== 'running') await this.ctx.resume();
  }

  /** Opóźnienie wyjścia audio raportowane przez przeglądarkę (s); do wyświetlenia w debugu. */
  get outputLatency(): number {
    return (this.ctx.outputLatency || 0) + (this.ctx.baseLatency || 0);
  }

  /**
   * Chwila, która właśnie wybrzmiewa z głośników, w skali `ctx.currentTime`.
   * `getOutputTimestamp` podaje parę (czas audio, czas performance) dla dźwięku wychodzącego
   * z urządzenia, więc uwzględnia opóźnienie wyjścia i pozwala płynnie interpolować między paczkami.
   */
  audibleTime(): number {
    const ctx = this.ctx;
    if (ctx.state === 'running' && typeof ctx.getOutputTimestamp === 'function') {
      const ts = ctx.getOutputTimestamp();
      if (ts.contextTime && ts.performanceTime) {
        const t = ts.contextTime + (performance.now() - ts.performanceTime) / 1000;
        // Chroni przed błędnymi znacznikami: wynik musi być blisko bieżącego czasu planowania.
        if (t <= ctx.currentTime + 0.05 && t >= ctx.currentTime - 1) return t;
      }
    }
    return ctx.currentTime - this.outputLatency;
  }
}
