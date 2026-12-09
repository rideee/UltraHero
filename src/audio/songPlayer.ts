import type { AudioEngine } from './audioEngine';
import { SongClock } from './songClock';

/** Ile sekund przed początkiem utworu startuje tor (nuty muszą zdążyć dojechać). */
export const LEAD_IN = 2;
/** Zapas na zaplanowanie startu dźwięku, żeby nie spóźnić się względem `currentTime`. */
const SCHEDULE_AHEAD = 0.05;

/**
 * Odtwarzanie jednego utworu: start z rozbiegiem, pauza, wznowienie, restart.
 * Czas utworu (`time`) liczy `SongClock` z zegara dźwięku.
 */
export class SongPlayer {
  readonly clock: SongClock;
  private source: AudioBufferSourceNode | null = null;
  private gain: GainNode;

  constructor(
    private engine: AudioEngine,
    readonly buffer: AudioBuffer,
  ) {
    this.clock = new SongClock(engine);
    this.clock.set(-LEAD_IN);
    this.gain = engine.ctx.createGain();
    this.gain.connect(engine.master);
  }

  get duration(): number {
    return this.buffer.duration;
  }

  get playing(): boolean {
    return this.clock.isPlaying;
  }

  /** Startuje lub wznawia od bieżącego czasu utworu. */
  play(): void {
    if (this.playing) return;
    const ctx = this.engine.ctx;
    const songTime = this.clock.raw();
    const startCtx = ctx.currentTime + SCHEDULE_AHEAD;
    this.source = ctx.createBufferSource();
    this.source.buffer = this.buffer;
    this.source.connect(this.gain);
    if (songTime < 0) {
      // Rozbieg: dźwięk startuje od zera za |songTime| sekund.
      this.source.start(startCtx - songTime, 0);
    } else if (songTime < this.buffer.duration) {
      this.source.start(startCtx, songTime);
    }
    this.clock.start(songTime, startCtx);
  }

  pause(): void {
    if (!this.playing) return;
    this.clock.pause();
    this.stopSource();
  }

  toggle(): void {
    if (this.playing) this.pause();
    else this.play();
  }

  /** Wraca na początek (z rozbiegiem); gra dalej, jeśli grało. */
  restart(): void {
    const wasPlaying = this.playing;
    this.stopSource();
    this.clock.set(-LEAD_IN);
    if (wasPlaying) this.play();
  }

  private stopSource(): void {
    if (!this.source) return;
    try {
      this.source.stop();
    } catch {
      // Źródło mogło jeszcze nie wystartować; nic nie szkodzi.
    }
    this.source.disconnect();
    this.source = null;
  }
}
