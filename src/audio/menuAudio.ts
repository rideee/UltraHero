import type { Stem } from './songPlayer';

/**
 * Dźwięki menu (krótkie syntetyczne „bipy”) i podgląd utworu w wyborze utworu.
 * Efekty mają własną głośność; podgląd idzie przez główną głośność muzyki.
 */

export type Sfx = 'move' | 'confirm' | 'back' | 'error';

const SFX: Record<Sfx, { freq: number[]; dur: number; type: OscillatorType }> = {
  move: { freq: [880], dur: 0.04, type: 'square' },
  confirm: { freq: [660, 990], dur: 0.06, type: 'square' },
  back: { freq: [520, 330], dur: 0.06, type: 'square' },
  error: { freq: [160], dur: 0.12, type: 'sawtooth' },
};

export class MenuAudio {
  private sfxGain: GainNode;
  private preview: { sources: AudioBufferSourceNode[]; gain: GainNode } | null = null;
  /** Do zgrubnego ograniczenia: bez lawiny dźwięków przy szybkim przewijaniu. */
  private lastSfx = 0;

  constructor(
    private ctx: AudioContext,
    private music: AudioNode,
  ) {
    this.sfxGain = ctx.createGain();
    this.sfxGain.connect(ctx.destination);
  }

  setSfxVolume(volume: number, muted: boolean): void {
    this.sfxGain.gain.value = muted ? 0 : Math.max(0, Math.min(1, volume)) ** 2 * 0.25;
  }

  play(kind: Sfx): void {
    const now = this.ctx.currentTime;
    if (this.ctx.state !== 'running' || now - this.lastSfx < 0.025) return;
    this.lastSfx = now;
    const s = SFX[kind];
    const step = s.dur / s.freq.length;
    s.freq.forEach((f, i) => {
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = s.type;
      osc.frequency.value = f;
      const t0 = now + i * step;
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.exponentialRampToValueAtTime(1, t0 + 0.004);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + step);
      osc.connect(g).connect(this.sfxGain);
      osc.start(t0);
      osc.stop(t0 + step + 0.01);
    });
  }

  /** Gra wszystkie ścieżki od `start` sekund z łagodnym wejściem i zapętleniem fragmentu 30 s. */
  startPreview(stems: Stem[], start: number): void {
    this.stopPreview();
    const ctx = this.ctx;
    const gain = ctx.createGain();
    gain.connect(this.music);
    const t0 = ctx.currentTime + 0.05;
    gain.gain.setValueAtTime(0, t0);
    gain.gain.linearRampToValueAtTime(0.9, t0 + 0.8);
    const sources = stems.map((s) => {
      const src = ctx.createBufferSource();
      src.buffer = s.buffer;
      const from = Math.max(0, Math.min(start, s.buffer.duration - 1));
      src.loop = true;
      src.loopStart = from;
      src.loopEnd = Math.min(s.buffer.duration, from + 30);
      src.connect(gain);
      src.start(t0, from);
      return src;
    });
    this.preview = { sources, gain };
  }

  stopPreview(): void {
    const p = this.preview;
    if (!p) return;
    this.preview = null;
    const now = this.ctx.currentTime;
    p.gain.gain.cancelScheduledValues(now);
    p.gain.gain.setValueAtTime(p.gain.gain.value, now);
    p.gain.gain.linearRampToValueAtTime(0, now + 0.25);
    for (const s of p.sources) s.stop(now + 0.3);
    setTimeout(() => p.gain.disconnect(), 400);
  }

  get previewing(): boolean {
    return this.preview !== null;
  }
}
