import type { AudioEngine } from './audioEngine';
import { SongClock } from './songClock';

/** Ile sekund przed początkiem utworu startuje tor (nuty muszą zdążyć dojechać). */
export const LEAD_IN = 2;
/** Zapas na zaplanowanie startu dźwięku, żeby nie spóźnić się względem `currentTime`. */
const SCHEDULE_AHEAD = 0.05;
/** Whammy bez wątku dźwięku: stałe opóźnienie ścieżek (s), zakres wygięcia dźwignią i głębokość vibrato. */
const BEND_BASE = 0.002;
const BEND_RANGE = 0.007;
const BEND_VIBRATO = 0.0007;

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
  /** Whammy (0.6.8): obniżanie tonu na każdej ścieżce (`whammyBend.js`). */
  private benders = new Map<string, AudioWorkletNode>();
  /** Zapasowe whammy: opóźnienie ścieżki zmieniane dźwignią = wygięcie dźwięku przy każdym ruchu. */
  private bends = new Map<string, { delay: DelayNode; depth: GainNode }>();
  private lfo: OscillatorNode;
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
    opts: { rate?: number; offset?: number; startAt?: number; gain?: number } = {},
  ) {
    this.rate = opts.rate ?? 1;
    this.offset = opts.offset ?? 0;
    this.startAt = opts.startAt ?? -LEAD_IN;
    this.clock = new SongClock(engine, this.rate);
    this.clock.set(this.startAt);
    this.output = engine.ctx.createGain();
    this.output.gain.value = opts.gain ?? 1;
    this.output.connect(engine.master);
    const ctx = engine.ctx;
    // Wolne vibrato dla whammy trzymanego bez ruchu (np. klawisz): jeden oscylator dla wszystkich ścieżek.
    this.lfo = ctx.createOscillator();
    this.lfo.frequency.value = 5.5;
    this.lfo.start();
    for (const s of stems) {
      const g = ctx.createGain();
      if (engine.bendReady) {
        const bend = new AudioWorkletNode(ctx, 'whammy-bend');
        g.connect(bend).connect(this.output);
        this.gains.set(s.name, g);
        this.benders.set(s.name, bend);
        continue;
      }
      const delay = ctx.createDelay(0.05);
      delay.delayTime.value = BEND_BASE;
      const depth = ctx.createGain();
      depth.gain.value = 0;
      this.lfo.connect(depth).connect(delay.delayTime);
      g.connect(delay).connect(this.output);
      this.gains.set(s.name, g);
      this.bends.set(s.name, { delay, depth });
    }
    this.duration = this.offset + Math.max(0, ...stems.map((s) => s.buffer.duration)) * this.rate;
  }

  get playing(): boolean {
    return this.clock.isPlaying;
  }

  /** Poprawka głośności całego utworu (`loudness.ts`). */
  setGain(gain: number): void {
    this.output.gain.setTargetAtTime(gain, this.engine.ctx.currentTime, 0.05);
  }

  /** Głośność jednej ścieżki (np. wyciszenie gitary przy pudle w kolejnych etapach). */
  setStemVolume(name: string, volume: number): void {
    const g = this.gains.get(name);
    if (g) g.gain.setTargetAtTime(volume, this.engine.ctx.currentTime, 0.02);
  }

  /**
   * Whammy na ścieżce (`null` = wszystkie, gdy utwór nie ma osobnej ścieżki partii), `amount` 0–1.
   * Ruch dźwigni zmienia opóźnienie (słychać wygięcie w dół i powrót), trzymanie dokłada vibrato.
   * Opóźnienie wraca do stałej wartości, więc ścieżki się nie rozjeżdżają.
   */
  setWhammy(stem: string | null, amount: number): void {
    const now = this.engine.ctx.currentTime;
    for (const [name, b] of this.benders) b.parameters.get('amount')!.value = stem === null ? amount * 0.5 : name === stem ? amount : 0;
    for (const [name, b] of this.bends) {
      const a = stem === null || name === stem ? Math.max(0, Math.min(1, amount)) : 0;
      const k = stem === null ? 0.5 : 1;
      b.delay.delayTime.setTargetAtTime(BEND_BASE + BEND_RANGE * k * a, now, 0.12);
      b.depth.gain.setTargetAtTime(BEND_VIBRATO * k * a, now, 0.08);
    }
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

  /** Skok do chwili utworu (powtórki); gra dalej, jeśli grało. */
  seek(t: number): void {
    const wasPlaying = this.playing;
    this.stopSources();
    this.clock.set(t);
    if (wasPlaying) this.play();
  }

  /** Zatrzymuje dźwięk i odłącza węzły (przy zmianie utworu). */
  dispose(): void {
    this.pause();
    this.stopSources();
    this.lfo.stop();
    this.lfo.disconnect();
    for (const b of this.benders.values()) {
      b.port.postMessage('end');
      b.disconnect();
    }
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
