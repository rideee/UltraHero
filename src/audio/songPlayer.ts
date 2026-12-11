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

  /** Tempo (tryb ćwiczeń): ścieżki są już rozciągnięte, zegar biegnie wolniej. */
  readonly rate: number;
  /** Czas utworu, od którego zaczynają się ścieżki (tryb ćwiczeń gra wycinek). */
  readonly offset: number;
  /** Czas utworu, od którego startuje restart (zwykle rozbieg przed początkiem). */
  readonly startAt: number;

  constructor(
    private engine: AudioEngine,
    readonly stems: Stem[],
    opts: { rate?: number; offset?: number; startAt?: number } = {},
  ) {
    this.rate = opts.rate ?? 1;
    this.offset = opts.offset ?? 0;
    this.startAt = opts.startAt ?? -LEAD_IN;
    this.clock = new SongClock(engine, this.rate);
    this.clock.set(this.startAt);
    this.output = engine.ctx.createGain();
    this.output.connect(engine.master);
    for (const s of stems) {
      const g = engine.ctx.createGain();
      g.connect(this.output);
      this.gains.set(s.name, g);
    }
    this.duration = this.offset + Math.max(0, ...stems.map((s) => s.buffer.duration)) * this.rate;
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
    // Pozycja w ścieżce (s): ścieżki zaczynają się w chwili `offset` utworu i grają w tempie `rate`.
    const pos = (songTime - this.offset) / this.rate;
    for (const stem of this.stems) {
      if (pos >= stem.buffer.duration) continue;
      const src = ctx.createBufferSource();
      src.buffer = stem.buffer;
      src.connect(this.gains.get(stem.name)!);
      // Rozbieg: przed początkiem ścieżki dźwięk startuje od zera za tyle sekund, ile brakuje.
      if (pos < 0) src.start(startCtx - pos, 0);
      else src.start(startCtx, pos);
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

  /** Wraca na początek (z rozbiegiem; w ćwiczeniach na początek fragmentu); gra dalej, jeśli grało. */
  restart(): void {
    const wasPlaying = this.playing;
    this.stopSources();
    this.clock.set(this.startAt);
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
