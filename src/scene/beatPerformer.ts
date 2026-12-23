import type { AnimationAction, AnimationMixer } from 'three';
import type { Deck } from './performer';

export type Groove = 'idle' | 'slow' | 'fast' | 'headbang' | 'solo';
type Beats = Record<Exclude<Groove, 'solo'>, number> & { solo?: number };
/** Clip lengths in beats, the same as GROOVES in tools/drummer.py. */
export const GROOVE_BEATS: Beats = { idle: 12, slow: 16, fast: 16, headbang: 16 };
/** The bassist, CLIPS in tools/bassist.py. */
export const BASS_BEATS: Beats = { idle: 32, slow: 32, fast: 32, headbang: 16 };
/** The guitarist, the only one with a clip for solos (tools/guitarist.py). */
export const GUITAR_BEATS: Beats = { ...BASS_BEATS, solo: 32 };
export const BAR = 4;

/** `calm`: nobody has sung yet, so the singers begin with slow dances. */
export interface Mood { energy: number; ultra: boolean; solo: boolean; calm?: boolean }

/** What to play in this phrase (16 beats): head banging in Ultra and solos, otherwise by tempo and crowd. */
export function pickGroove(bpm: number, mood: Mood, phrase: number): Groove {
  if (mood.ultra || mood.solo) return 'headbang';
  const lively = bpm >= 124 || mood.energy > .72;
  if (mood.energy < .2) return 'slow';
  return lively ? (['fast', 'fast', 'headbang', 'slow'] as const)[((phrase % 4) + 4) % 4]
    : (['slow', 'slow', 'fast', 'headbang'] as const)[((phrase % 4) + 4) % 4];
}

/** Half or double time, so that hands and head keep a human speed in very fast and very slow songs. */
export function grooveTime(bpm: number, groove: Groove): number {
  const top = groove === 'headbang' ? 152 : 196;
  return bpm > top ? .5 : bpm < 62 ? 2 : 1;
}

/** Beat of the song for the movement of a performer: runs at the measured tempo and never jumps. */
export class BeatPhase {
  pos = 0;
  bpm = 120;
  private last?: number;

  /** `free` = nothing on the beat is visible, so the phase may jump. */
  update(dt: number, beat: number, free: boolean) {
    const db = this.last === undefined ? 0 : beat - this.last;
    this.last = beat;
    if (dt > 0 && db > 0 && db < 1) this.bpm += (Math.min(400, db / dt * 60) - this.bpm) * Math.min(1, dt * 5);
    if (free) this.pos = beat;
    else {
      // Pause, seek and restart move the song beat at once. Catch up within the bar instead of jumping.
      this.pos += this.bpm / 60 * dt;
      const off = beat - this.pos;
      const near = off - Math.round(off / BAR) * BAR;
      this.pos += Math.sign(near) * Math.min(Math.abs(near), dt * 3);
    }
  }
}

/** Plays clips written in beats, locked to the beat of the song. The clip may change only at the start of a bar. */
export class BeatPerformer implements Deck {
  private readonly weights: number[];
  private readonly rates: number[];
  private current = 0;
  private phase = new BeatPhase();
  private idleTime = 0;
  private manual?: number;
  private manualTime = 0;
  private step = false;
  paused = false;

  /** `shift` = phrases ahead of the other players, so that the band does not change movement together. */
  constructor(private mixer: AnimationMixer, private actions: AnimationAction[],
              private beats: Beats = GROOVE_BEATS, private shift = 0) {
    this.current = this.index('idle');
    this.weights = actions.map((_, i) => Number(i === this.current));
    this.rates = actions.map(() => 1);
    for (const a of actions) a.play();
  }

  private index(name: Groove) { return Math.max(0, this.actions.findIndex((a) => a.getClip().name === name)); }
  private name(i: number) { return this.actions[i].getClip().name as Groove; }

  get status() {
    const i = this.manual ?? this.current;
    const idle = this.name(i) === 'idle';
    const group = this.actions.filter((a) => (a.getClip().name === 'idle') === idle);
    const a = this.actions[i];
    return { kind: idle ? 'wait' as const : 'play' as const, index: group.indexOf(a) + 1, count: group.length,
      manual: this.manual !== undefined, paused: this.paused, time: a.time, duration: a.getClip().duration };
  }

  reset() {
    this.manual = undefined;
    this.paused = this.step = false;
  }

  control(code: string) {
    if (code === 'KeyR') this.reset();
    if (code === 'KeyP' || code === 'Period' || code === 'Home') this.hold(this.manual ?? this.current, code === 'Home');
    if (code === 'KeyP') this.paused = !this.paused;
    if (code === 'Period') this.step = this.paused = true;
    if (code === 'ArrowLeft' || code === 'ArrowRight') {
      const n = this.actions.length;
      this.hold(((this.manual ?? this.current) + (code === 'ArrowRight' ? 1 : -1) + n) % n, true);
    }
  }

  private hold(i: number, restart: boolean) {
    if (restart) this.manualTime = 0;
    else if (this.manual === undefined) this.manualTime = this.actions[i].time;
    this.manual = i;
  }

  update(dt: number, beat: number, waiting: boolean, mood: Mood) {
    this.idleTime += dt;
    const idle = this.index('idle');
    const bar = Math.floor(this.phase.pos / BAR);
    this.phase.update(dt, beat, this.current === idle && this.weights[idle] > .98);
    const { pos, bpm } = this.phase;
    const start = this.current === idle;
    if (waiting) this.current = idle;
    else if (start || Math.floor(pos / BAR) !== bar) {
      const next = this.index(mood.solo && this.beats.solo ? 'solo' : pickGroove(bpm, mood, Math.floor(pos / 16) + this.shift));
      if (next !== this.current) {
        this.current = next;
        this.rates[next] = grooveTime(bpm, this.name(next));
      }
    }

    if (this.manual !== undefined) {
      this.manualTime += this.step ? 1 / 30 : this.paused ? 0 : dt;
      this.step = false;
    }
    const shown = this.manual ?? this.current;
    const blend = this.manual !== undefined ? 1 : 1 - Math.exp(-dt * 7);
    let sum = 0;
    this.actions.forEach((_, i) => {
      const w = this.weights[i] + (Number(i === shown) - this.weights[i]) * blend;
      this.weights[i] = w < .004 ? 0 : w;
      sum += this.weights[i];
    });
    this.actions.forEach((a, i) => {
      const { duration } = a.getClip();
      const beats = this.beats[this.name(i)] ?? 16;
      const at = i === this.manual ? this.manualTime / duration
        : i === idle ? this.idleTime / duration : pos * this.rates[i] / beats;
      a.enabled = true;
      a.setEffectiveWeight(this.weights[i] / sum);
      a.time = (at - Math.floor(at)) * duration;
    });
    this.mixer.update(0);
  }
}
