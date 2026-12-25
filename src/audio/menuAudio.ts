import { evenGain } from './loudness';
import type { Stem } from './songPlayer';

/**
 * Dźwięki menu (krótkie syntetyczne „bipy”) i podgląd utworu w wyborze utworu.
 * Efekty mają własną głośność; podgląd idzie przez główną głośność muzyki.
 */

/** Długość fragmentu podglądu, wyciszenie na końcu i cisza przed powtórką (s). */
const PREVIEW_LENGTH = 30;
const PREVIEW_FADE_OUT = 3;
const PREVIEW_GAP = 0.8;

export type Sfx = 'move' | 'confirm' | 'back' | 'error';

const SFX: Record<Sfx, { freq: number[]; dur: number; type: OscillatorType }> = {
  move: { freq: [880], dur: 0.04, type: 'square' },
  confirm: { freq: [660, 990], dur: 0.06, type: 'square' },
  back: { freq: [520, 330], dur: 0.06, type: 'square' },
  error: { freq: [160], dur: 0.12, type: 'sawtooth' },
};

export class MenuAudio {
  private sfxGain: GainNode;
  private preview: { sources: AudioBufferSourceNode[]; gain: GainNode; timer: number } | null = null;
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

  private noise: AudioBuffer | null = null;

  /**
   * Pudło w grze (autor 2026-12-16; jak w innych grach tego typu: stłumiona, „brzęcząca” struna zamiast bipu):
   * krótki szum przez filtr pasmowy plus niski, szybko gasnący brzęk; za każdym razem trochę inny.
   */
  playMiss(): void {
    const ctx = this.ctx;
    if (ctx.state !== 'running') return;
    const now = ctx.currentTime;
    if (!this.noise) {
      this.noise = ctx.createBuffer(1, Math.round(ctx.sampleRate * 0.2), ctx.sampleRate);
      const d = this.noise.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
    const out = ctx.createGain();
    // Głośno względem dźwięków menu (autor 2026-12-16, 0.3.37: przy 0,55 szczyt ~−31 dB, pod muzyką niesłyszalny).
    out.gain.value = 6;
    out.connect(this.sfxGain);
    const src = ctx.createBufferSource();
    src.buffer = this.noise;
    const band = ctx.createBiquadFilter();
    band.type = 'bandpass';
    band.frequency.value = 900 + Math.random() * 700;
    band.Q.value = 1.2;
    const ng = ctx.createGain();
    ng.gain.setValueAtTime(0.0001, now);
    ng.gain.exponentialRampToValueAtTime(0.9, now + 0.004);
    ng.gain.exponentialRampToValueAtTime(0.0001, now + 0.09);
    src.connect(band).connect(ng).connect(out);
    src.start(now, Math.random() * 0.05, 0.12);
    const buzz = ctx.createOscillator();
    buzz.type = 'sawtooth';
    const f = 92 + Math.random() * 30;
    buzz.frequency.setValueAtTime(f, now);
    buzz.frequency.exponentialRampToValueAtTime(f * 0.8, now + 0.12);
    const low = ctx.createBiquadFilter();
    low.type = 'lowpass';
    low.frequency.value = 1400;
    const bg = ctx.createGain();
    bg.gain.setValueAtTime(0.0001, now);
    bg.gain.exponentialRampToValueAtTime(0.5, now + 0.006);
    bg.gain.exponentialRampToValueAtTime(0.0001, now + 0.14);
    buzz.connect(low).connect(bg).connect(out);
    buzz.start(now);
    buzz.stop(now + 0.16);
    setTimeout(() => out.disconnect(), 400);
  }

  /**
   * Gra wszystkie ścieżki od `start` sekund: fragment do 30 s z łagodnym wejściem i wyciszeniem
   * na końcu, potem krótka cisza i fragment od nowa.
   */
  startPreview(stems: Stem[], start: number): void {
    this.stopPreview();
    const ctx = this.ctx;
    const duration = Math.max(...stems.map((s) => s.buffer.duration));
    const from = Math.max(0, Math.min(start, duration - 4));
    const len = Math.max(2, Math.min(PREVIEW_LENGTH, duration - from));
    const gain = ctx.createGain();
    gain.connect(this.music);
    const t0 = ctx.currentTime + 0.05;
    const fadeIn = Math.min(0.8, len / 4);
    const fadeOut = Math.min(PREVIEW_FADE_OUT, len / 3);
    gain.gain.setValueAtTime(0, t0);
    const level = 0.9 * evenGain(stems);
    gain.gain.linearRampToValueAtTime(level, t0 + fadeIn);
    gain.gain.setValueAtTime(level, t0 + len - fadeOut);
    gain.gain.linearRampToValueAtTime(0, t0 + len);
    const sources = stems.map((s) => {
      const src = ctx.createBufferSource();
      src.buffer = s.buffer;
      src.connect(gain);
      src.start(t0, Math.min(from, Math.max(0, s.buffer.duration - 0.01)), len);
      return src;
    });
    const preview = { sources, gain, timer: 0 };
    preview.timer = window.setTimeout(() => {
      if (this.preview !== preview) return;
      this.startPreview(stems, start);
    }, (len + PREVIEW_GAP) * 1000);
    this.preview = preview;
  }

  stopPreview(): void {
    const p = this.preview;
    if (!p) return;
    this.preview = null;
    window.clearTimeout(p.timer);
    const now = this.ctx.currentTime;
    p.gain.gain.cancelScheduledValues(now);
    p.gain.gain.setValueAtTime(p.gain.gain.value, now);
    p.gain.gain.linearRampToValueAtTime(0, now + 0.25);
    for (const s of p.sources) {
      try {
        s.stop(now + 0.3);
      } catch {
        // już zatrzymane
      }
    }
    setTimeout(() => p.gain.disconnect(), 400);
  }

  get previewing(): boolean {
    return this.preview !== null;
  }

  private musicTrack: { sources: AudioBufferSourceNode[]; gain: GainNode; timer: number } | null = null;

  /**
   * Muzyka w menu głównym (prośba autora 2026-12-09): cały utwór od początku z łagodnym wejściem;
   * po końcu `onEnd` (gra wybiera następny losowy utwór).
   */
  startMusic(stems: Stem[], onEnd: () => void): void {
    this.stopMusic();
    const ctx = this.ctx;
    const duration = Math.max(...stems.map((s) => s.buffer.duration));
    const gain = ctx.createGain();
    gain.connect(this.music);
    const t0 = ctx.currentTime + 0.05;
    gain.gain.setValueAtTime(0, t0);
    gain.gain.linearRampToValueAtTime(0.8 * evenGain(stems), t0 + 1.5);
    const sources = stems.map((s) => {
      const src = ctx.createBufferSource();
      src.buffer = s.buffer;
      src.connect(gain);
      src.start(t0);
      return src;
    });
    const track = { sources, gain, timer: 0 };
    track.timer = window.setTimeout(() => {
      if (this.musicTrack !== track) return;
      this.musicTrack = null;
      gain.disconnect();
      onEnd();
    }, (duration + 1) * 1000);
    this.musicTrack = track;
  }

  stopMusic(): void {
    const m = this.musicTrack;
    if (!m) return;
    this.musicTrack = null;
    window.clearTimeout(m.timer);
    const now = this.ctx.currentTime;
    m.gain.gain.cancelScheduledValues(now);
    m.gain.gain.setValueAtTime(m.gain.gain.value, now);
    m.gain.gain.linearRampToValueAtTime(0, now + 0.6);
    for (const s of m.sources) {
      try {
        s.stop(now + 0.7);
      } catch {
        // już zatrzymane
      }
    }
    setTimeout(() => m.gain.disconnect(), 800);
  }
}
