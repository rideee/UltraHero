import { Quaternion, Vector3, type AnimationAction, type AnimationMixer } from 'three';
import { BAR, BeatPhase, type Mood } from './beatPerformer';
import type { Act, Deck } from './performer';

/** Clip lengths in beats, the same as in tools/vocalist.py. idle* and wave* run on the clock, not on the beat. */
export const VOCAL_BEATS: Record<string, number> = { sing: 32, dance: 16,
  danceStage: 40, danceNight: 16, danceTurn: 12, danceArms: 24, danceDisco: 16 };
const beatsOf = (part: Part, name: string) => VOCAL_BEATS[name] ?? VOCAL_BEATS[part];
type Part = 'sing' | 'dance';

/** Clips that fit the moment, the best first. */
export function vocalClips(part: Part, bpm: number, mood: Mood): string[] {
  if (part === 'sing') {
    if (mood.ultra) return ['sing2', 'sing3'];
    return bpm >= 118 ? ['sing2', 'sing4', 'sing3'] : ['sing1', 'sing4', 'sing3'];
  }
  return mood.ultra || mood.solo || bpm >= 124 && mood.energy >= .2
    ? ['danceNight', 'danceStage', 'danceTurn', 'danceArms', 'dance4', 'danceDisco', 'dance1']
    : ['danceStage', 'danceNight', 'dance1', 'danceArms', 'danceTurn', 'danceDisco', 'dance4'];
}

/**
 * Half time in fast songs, double in slow ones, so that the movement keeps a human speed.
 * `own` is the tempo a recorded dance was made in: it takes the time nearest to it.
 */
export function vocalTime(part: Part, bpm: number, own?: number): number {
  if (own) return [1, .5, 2].reduce((a, b) => Math.abs(Math.log(bpm * b / own)) < Math.abs(Math.log(bpm * a / own)) ? b : a);
  return bpm > (part === 'sing' ? 184 : 160) ? .5 : bpm < 62 ? 2 : 1;
}

/** After the last word: the pose is held for a breath, then waiting, and only then dancing. In seconds. */
export const SING_HOLD = 1.1, SING_REST = 5;

/** Puts waiting between singing and dancing, so that a short break in the vocals does not start a dance. */
export class AfterSinging {
  private sang = -Infinity;
  private last = 0;

  next(act: Act, time: number): Act {
    if (time < this.last || time - this.last > 1 || act === 'wait' || act === 'wave') this.sang = -Infinity;
    this.last = time;
    if (act === 'sing') this.sang = time;
    if (act !== 'dance') return act;
    const rest = time - this.sang;
    return rest < SING_HOLD ? 'sing' : rest < SING_HOLD + SING_REST ? 'wait' : 'dance';
  }
}

/** Where a clip has the hips and how they are turned at a time. */
function hipsAt(a: AnimationAction, time: number) {
  const at = (end: string, rest: number[]) => {
    const track = a.getClip().tracks.find((t) => t.name.endsWith(end));
    return track ? Array.from((track as unknown as { createInterpolant(): { evaluate(t: number): ArrayLike<number> } }).createInterpolant().evaluate(time)) : rest;
  };
  return { place: new Vector3().fromArray(at('Hips.position', [0, 0, 0])), turn: new Quaternion().fromArray(at('Hips.quaternion', [0, 0, 0, 1])).normalize() };
}

/** Seconds to pass from one clip to the next: more when the body has to turn or move further. */
export function passTime(from: AnimationAction, fromTime: number, to: AnimationAction, toTime: number): number {
  const a = hipsAt(from, fromTime), b = hipsAt(to, toTime);
  return Math.min(1.9, .8 + a.turn.angleTo(b.turn) * .55 + a.place.distanceTo(b.place) * 1.6);
}

/** Singing and dancing on the beat of the song, waiting and the goodbye in seconds. */
export class VocalPerformer implements Deck {
  private readonly weights: number[];
  private readonly times: number[];
  private readonly speeds: number[];
  private before: number[];
  private shown: number;
  private passed = 1;
  private pass = 1;
  private readonly used: Record<string, number> = {};
  private phase = new BeatPhase();
  private current = 0;
  private act: Act = 'wait';
  private from = 0;
  private rate = 1;
  private turn = 0;
  private waved = false;
  private manual?: number;
  private manualTime = 0;
  private step = false;
  paused = false;

  constructor(private mixer: AnimationMixer, private actions: AnimationAction[]) {
    this.current = Math.max(0, actions.findIndex((a) => a.getClip().name.startsWith('idle')));
    this.weights = actions.map((_, i) => Number(i === this.current));
    this.times = actions.map(() => 0);
    this.speeds = actions.map(() => 1);
    this.before = [...this.weights];
    this.shown = this.current;
    for (const a of actions) a.play();
  }

  private kind(i: number): Act {
    const name = this.actions[i].getClip().name;
    return name.startsWith('idle') ? 'wait' : name.startsWith('sing') ? 'sing' : name.startsWith('dance') ? 'dance' : 'wave';
  }

  get status() {
    const i = this.manual ?? this.current;
    const group = this.actions.filter((_, k) => this.kind(k) === this.kind(i));
    const a = this.actions[i];
    return { kind: this.kind(i), index: group.indexOf(a) + 1, count: group.length,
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

  /** The clip of this act that was shown the longest time ago, the order of `names` decides between equal ones. */
  private choose(act: Act, names?: string[]) {
    let best = this.current, score = Infinity;
    const list = names ?? this.actions.map((a) => a.getClip().name);
    for (const name of list) {
      const i = this.actions.findIndex((a) => a.getClip().name === name);
      if (i < 0 || this.kind(i) !== act) continue;
      const age = this.used[name] ?? 0;
      if (age < score) { best = i; score = age; }
    }
    this.used[this.actions[best].getClip().name] = ++this.turn;
    return best;
  }

  private start(act: Act, mood: Mood) {
    this.act = act;
    const { pos, bpm } = this.phase;
    if (act === 'sing' || act === 'dance') {
      this.current = this.choose(act, vocalClips(act, bpm, mood));
      const { name, duration } = this.actions[this.current].getClip();
      this.rate = vocalTime(act, bpm, name in VOCAL_BEATS ? VOCAL_BEATS[name] * 60 / duration : undefined);
      this.from = Math.floor(pos / BAR) * BAR;
    } else {
      this.current = this.choose(act, act === 'wave' ? ['waveBow', 'wave'] : undefined);
      this.times[this.current] = 0;
    }
  }

  /** Whether the clip on screen has reached its end. */
  private done() {
    const { act, current } = this;
    if (act === 'sing' || act === 'dance') return (this.phase.pos - this.from) * this.rate >= beatsOf(act, this.actions[current].getClip().name) - .01;
    return this.times[current] >= this.actions[current].getClip().duration - (act === 'wave' ? .3 : 0);
  }

  update(dt: number, beat: number, mode: Act, mood: Mood) {
    const still = this.act === 'wait' || this.act === 'wave';
    this.phase.update(dt, beat, still && this.weights[this.current] > .98);
    if (still) this.times[this.current] += dt;
    if (mode !== 'wave') this.waved = false;
    else if (this.act === 'wave' && this.done()) this.waved = true;
    const act = mode === 'wave' && this.waved ? 'wait' : mode === 'play' ? 'dance' : mode;
    if (act !== this.act || this.done()) this.start(act, mood);

    if (this.manual !== undefined) {
      this.manualTime += this.step ? 1 / 30 : this.paused ? 0 : dt;
      this.step = false;
    }
    const shown = this.manual ?? this.current;
    const { pos, bpm } = this.phase;
    this.actions.forEach((a, i) => {
      const { duration, name } = a.getClip();
      const part = this.kind(i);
      if (i !== this.current) {
        // A clip that fades out moves on, so that she does not stop for a moment in the middle of a step.
        if (this.weights[i] > 0) this.times[i] += dt * this.speeds[i];
      } else if (part === 'sing' || part === 'dance') {
        this.times[i] = (pos - this.from) * this.rate / beatsOf(part, name) * duration;
        this.speeds[i] = bpm / 60 * this.rate / beatsOf(part, name) * duration;
      }
    });
    if (shown !== this.shown) {
      const old = this.actions[this.shown], next = this.actions[shown];
      const wrap = (i: number) => this.times[i] % this.actions[i].getClip().duration;
      this.pass = this.manual !== undefined ? 0 : passTime(old, wrap(this.shown), next, wrap(shown));
      this.passed = 0;
      this.before = [...this.weights];
      this.shown = shown;
    }
    this.passed += dt;
    const u = this.pass ? Math.min(1, this.passed / this.pass) : 1;
    const blend = u * u * (3 - 2 * u);
    let sum = 0;
    this.actions.forEach((_, i) => {
      const w = this.before[i] + (Number(i === shown) - this.before[i]) * blend;
      this.weights[i] = w < .001 ? 0 : w;
      sum += this.weights[i];
    });
    this.actions.forEach((a, i) => {
      const { duration } = a.getClip();
      const at = (i === this.manual ? this.manualTime : this.times[i]) / duration;
      a.enabled = true;
      a.setEffectiveWeight(this.weights[i] / sum);
      a.time = (at - Math.floor(at)) * duration;
    });
    this.mixer.update(0);
  }
}
