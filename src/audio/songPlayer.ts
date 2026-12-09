import type { AudioEngine } from './audioEngine';
import { SongClock } from './songClock';

/** Ile sekund przed początkiem utworu startuje tor (nuty muszą zdążyć dojechać). */
export const LEAD_IN = 2;
/** Zapas na zaplanowanie startu dźwięku, żeby nie spóźnić się względem `currentTime`. */
const SCHEDULE_AHEAD = 0.05;

/** Jedna ścieżka utworu (song, guitar, bass…), każda z własną głośnością. */
export interface Stem {
  name: string;
  buffer: AudioBuffer;
}

/**
 * Odtwarzanie jednego utworu złożonego z kilku ścieżek granych idealnie razem:
 * start z rozbiegiem, pauza, wznowienie, restart. Czas utworu liczy `SongClock` z zegara dźwięku.
 */
export class SongPlayer {
  readonly clock: SongClock;
  readonly duration: number;
  private sources: AudioBufferSourceNode[] = [];
  private gains = new Map<string, GainNode>();
  private output: GainNode;

  constructor(
    private engine: AudioEngine,
    readonly stems: Stem[],
  ) {
    this.clock = new SongClock(engine);
    this.clock.set(-LEAD_IN);
    this.output = engine.ctx.createGain();
    this.output.connect(engine.master);
    for (const s of stems) {
      const g = engine.ctx.createGain();
      g.connect(this.output);
      this.gains.set(s.name, g);
    }
    this.duration = Math.max(0, ...stems.map((s) => s.buffer.duration));
  }

  get playing(): boolean {
    return this.clock.isPlaying;
  }

  /** Głośność jednej ścieżki (np. wyciszenie gitary przy pudle w kolejnych etapach). */
  setStemVolume(name: string, volume: number): void {
    const g = this.gains.get(name);
    if (g) g.gain.setTargetAtTime(volume, this.engine.ctx.currentTime, 0.02);
  }

  /** Startuje lub wznawia od bieżącego czasu utworu. */
  play(): void {
    if (this.playing) return;
    const ctx = this.engine.ctx;
    const songTime = this.clock.raw();
    const startCtx = ctx.currentTime + SCHEDULE_AHEAD;
    for (const stem of this.stems) {
      if (songTime >= stem.buffer.duration) continue;
      const src = ctx.createBufferSource();
      src.buffer = stem.buffer;
      src.connect(this.gains.get(stem.name)!);
      // Rozbieg: przy ujemnym czasie dźwięk startuje od zera za |songTime| sekund.
      if (songTime < 0) src.start(startCtx - songTime, 0);
      else src.start(startCtx, songTime);
      this.sources.push(src);
    }
    this.clock.start(songTime, startCtx);
  }

  pause(): void {
    if (!this.playing) return;
    this.clock.pause();
    this.stopSources();
  }

  toggle(): void {
    if (this.playing) this.pause();
    else this.play();
  }

  /** Wraca na początek (z rozbiegiem); gra dalej, jeśli grało. */
  restart(): void {
    const wasPlaying = this.playing;
    this.stopSources();
    this.clock.set(-LEAD_IN);
    if (wasPlaying) this.play();
  }

  /** Zatrzymuje dźwięk i odłącza węzły (przy zmianie utworu). */
  dispose(): void {
    this.pause();
    this.stopSources();
    this.output.disconnect();
  }

  private stopSources(): void {
    for (const src of this.sources) {
      try {
        src.stop();
      } catch {
        // Źródło mogło jeszcze nie wystartować; nic nie szkodzi.
      }
      src.disconnect();
    }
    this.sources = [];
  }
}
