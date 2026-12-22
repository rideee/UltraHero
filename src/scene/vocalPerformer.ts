import type { AnimationAction, AnimationMixer } from 'three';
import { BAR, BeatPhase, type Mood } from './beatPerformer';
import type { Act, Deck } from './performer';

/** Clip lengths in beats, the same as in tools/vocalist.py. idle* and wave* run on the clock, not on the beat. */
export const VOCAL_BEATS: Record<string, number> = { sing: 32, dance: 16,
  danceStage: 40, danceNight: 16, dancePop: 32, danceTurn: 16, danceArms: 24, danceBass: 8, danceDisco: 16 };
const beatsOf = (part: Part, name: string) => VOCAL_BEATS[name] ?? VOCAL_BEATS[part];
type Part = 'sing' | 'dance';

/** Clips that fit the moment, the best first. */
export function vocalClips(part: Part, bpm: number, mood: Mood): string[] {
  if (part === 'sing') {
    if (mood.ultra) return ['sing2', 'sing3'];
    return bpm >= 118 ? ['sing2', 'sing4', 'sing3'] : ['sing1', 'sing4', 'sing3'];
  }
  return mood.ultra || mood.solo || bpm >= 124 && mood.energy >= .2
    ? ['danceNight', 'dancePop', 'danceStage', 'danceTurn', 'danceArms', 'dance4', 'danceDisco', 'danceBass', 'dance1']
    : ['danceStage', 'danceNight', 'danceBass', 'dancePop', 'dance1', 'danceArms', 'danceTurn', 'danceDisco', 'dance4'];
}

/**
 * Half time in fast songs, double in slow ones, so that the movement keeps a human speed.
 * `own` is the tempo a recorded dance was made in: it takes the time nearest to it.
 */
export function vocalTime(part: Part, bpm: number, own?: number): number {
  if (own) return [1, .5, 2].reduce((a, b) => Math.abs(Math.log(bpm * b / own)) < Math.abs(Math.log(bpm * a / own)) ? b : a);
  return bpm > (part === 'sing' ? 184 : 160) ? .5 : bpm < 62 ? 2 : 1;
}

/** Singing and dancing on the beat of the song, waiting and the goodbye in seconds. */
export class VocalPerformer implements Deck {
  private readonly weights: number[];
  private readonly times: number[];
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
    const blend = this.manual !== undefined ? 1 : 1 - Math.exp(-dt * 5.5);
    let sum = 0;
    this.actions.forEach((_, i) => {
      const w = this.weights[i] + (Number(i === shown) - this.weights[i]) * blend;
      this.weights[i] = w < .004 ? 0 : w;
      sum += this.weights[i];
    });
    const { pos } = this.phase;
    this.actions.forEach((a, i) => {
      const { duration } = a.getClip();
      const part = this.kind(i);
      // A clip that fades out keeps its place and stops there: its turn may already have started again.
      if (i === this.current && (part === 'sing' || part === 'dance')) this.times[i] = (pos - this.from) * this.rate / beatsOf(part, a.getClip().name) * duration;
      const at = (i === this.manual ? this.manualTime : this.times[i]) / duration;
      a.enabled = true;
      a.setEffectiveWeight(this.weights[i] / sum);
      a.time = (at - Math.floor(at)) * duration;
    });
    this.mixer.update(0);
  }
}
