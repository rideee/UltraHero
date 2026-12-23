import { Quaternion, Vector3, type AnimationAction, type AnimationMixer } from 'three';
import { BAR, BeatPhase, type Mood } from './beatPerformer';
import type { Act, Deck } from './performer';

type Part = 'sing' | 'dance';

/** Clips of one singer: lengths in beats (idle* and wave* run on the clock, not on the beat) and dances for calm and lively songs. */
export interface VocalStyle { beats: Record<string, number>; calm: string[]; lively: string[]; slow: string[] }

/** The same lengths as in tools/vocalist.py. */
export const HER_STYLE: VocalStyle = {
  beats: { danceStage: 40, danceNight: 16, danceTurn: 12, danceArms: 24, danceDisco: 16, danceCherish: 32 },
  calm: ['danceStage', 'danceCherish', 'danceNight', 'dance1', 'danceArms', 'danceTurn', 'danceDisco', 'dance4'],
  lively: ['danceNight', 'danceCherish', 'danceStage', 'danceTurn', 'danceArms', 'dance4', 'danceDisco', 'dance1'],
  slow: ['danceStage', 'dance1', 'danceCherish', 'danceNight'],
};
/** The same lengths as in tools/frontman.py. */
export const HIS_STYLE: VocalStyle = {
  beats: { danceNight: 16, danceShuffle: 20, danceDisco: 16, danceHip: 8 },
  calm: ['dance1', 'danceNight', 'danceShuffle', 'danceDisco', 'danceHip', 'dance4'],
  lively: ['danceShuffle', 'dance4', 'danceNight', 'dance1', 'danceDisco', 'danceHip'],
  slow: ['dance1', 'danceNight', 'danceDisco'],
};
const LENGTH = { sing: 32, dance: 16 };

/** Clips that fit the moment, the best first. */
export function vocalClips(part: Part, bpm: number, mood: Mood, style = HER_STYLE): string[] {
  if (part === 'sing') {
    if (mood.ultra) return ['sing2', 'sing3'];
    return bpm >= 118 ? ['sing2', 'sing4', 'sing3'] : ['sing1', 'sing4', 'sing3'];
  }
  if (mood.ultra || mood.solo) return style.lively;
  return mood.calm ? style.slow : bpm >= 124 && mood.energy >= .2 ? style.lively : style.calm;
}

/**
 * Half time in fast songs, double in slow ones, so that the movement keeps a human speed.
 * `own` is the tempo a dance was made in: it takes the time nearest to it.
 */
export function vocalTime(part: Part, bpm: number, own?: number): number {
  if (own) return [1, .5, 2].reduce((a, b) => Math.abs(Math.log(bpm * b / own)) < Math.abs(Math.log(bpm * a / own)) ? b : a);
  return bpm > (part === 'sing' ? 184 : 160) ? .5 : bpm < 62 ? 2 : 1;
}

/** A dance follows the beat of the song, but no slower and no faster than this against the speed it was made in. */
export const SLOWEST = .8, FASTEST = 1.22;

/** Leaves out dances that this tempo would make sluggish or hurried, as long as three others remain. */
export function dancesInTempo(names: string[], speed: (name: string) => number): string[] {
  const good = names.filter((n) => speed(n) >= SLOWEST && speed(n) <= FASTEST);
  if (good.length >= 3) return good;
  const off = (n: string) => Math.abs(Math.log(speed(n)));
  const near = [...names].sort((a, b) => off(a) - off(b)).slice(0, 3);
  return names.filter((n) => near.includes(n));
}

/** Without vocals they wait this long, then dance slowly; if nobody sings for longer, they dance as in every break. In seconds. */
export const INTRO_WAIT = 4, INTRO_CALM = 32;

/** What the singers do from the first sound to the first word. Songs without vocals are danced through. */
export class BeforeSinging {
  private sung = false;
  private started?: number;
  private last = Infinity;

  /** `seconds` of the song; `waiting` = the music does not play yet. */
  next(singing: boolean, seconds: number, waiting: boolean): 'wait' | 'calm' | 'free' {
    // Restart, another song or a jump back.
    if (seconds < this.last - 1) { this.sung = false; this.started = undefined; }
    this.last = seconds;
    if (waiting) return 'wait';
    this.started ??= seconds;
    if (singing) this.sung = true;
    const wait = seconds - this.started;
    return this.sung ? 'free' : wait < INTRO_WAIT ? 'wait' : wait < INTRO_CALM ? 'calm' : 'free';
  }
}

/** After the last word: the pose is held for a breath, then waiting, and only then dancing. In seconds. */
export const SING_HOLD = 1.1, SING_REST = 5;

/** When both singers wait, the second one is this much further in the movement. In seconds. */
export const WAIT_APART = 2.6;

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
  private begun = false;
  private manual?: number;
  private manualTime = 0;
  private step = false;
  paused = false;
  /** The other singer: the two never do the same thing at the same time. */
  partner?: VocalPerformer;

  constructor(private mixer: AnimationMixer, private actions: AnimationAction[], private style = HER_STYLE) {
    this.current = Math.max(0, actions.findIndex((a) => a.getClip().name.startsWith('idle')));
    this.weights = actions.map((_, i) => Number(i === this.current));
    this.times = actions.map(() => 0);
    this.speeds = actions.map(() => 1);
    this.before = [...this.weights];
    this.shown = this.current;
    for (const a of actions) a.play();
  }

  /** Name of the clip this singer is in. */
  get clip() { return this.actions[this.current].getClip().name; }

  private beatsOf(part: Part, name: string) { return this.style.beats[name] ?? LENGTH[part]; }

  /** Tempo a dance was made in, so that it moves at a natural speed. */
  private tempoOf(name: string) {
    const clip = this.actions.find((a) => a.getClip().name === name)?.getClip();
    return clip ? this.beatsOf('dance', name) * 60 / clip.duration : 120;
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
    let list = (names ?? this.actions.map((a) => a.getClip().name)).filter((n) => this.actions.some((a, i) => a.getClip().name === n && this.kind(i) === act));
    // Some clips exist for both of them, side by side they would look like copies.
    const others = list.filter((n) => n !== this.partner?.clip);
    if (others.length) list = others;
    for (const name of list) {
      const i = this.actions.findIndex((a) => a.getClip().name === name);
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
      const names = vocalClips(act, bpm, mood, this.style).filter((n) => this.actions.some((a) => a.getClip().name === n));
      const rate = (name: string) => vocalTime(act, bpm, act === 'dance' ? this.tempoOf(name) : undefined);
      this.current = this.choose(act, act === 'dance' ? dancesInTempo(names, (n) => bpm * rate(n) / this.tempoOf(n)) : names);
      this.rate = rate(this.actions[this.current].getClip().name);
      this.from = Math.floor(pos / BAR) * BAR;
    } else {
      this.current = this.choose(act, act === 'wave' ? ['waveBow', 'wave'] : undefined);
      // Their weight goes from leg to leg in the same rhythm, so the second one starts at another point of it.
      this.times[this.current] = act === 'wait' && this.partner?.act === 'wait' ? WAIT_APART : 0;
    }
  }

  /** Whether the clip on screen has reached its end. */
  private done() {
    const { act, current } = this;
    if (act === 'sing' || act === 'dance') return (this.phase.pos - this.from) * this.rate >= this.beatsOf(act, this.actions[current].getClip().name) - .01;
    return this.times[current] >= this.actions[current].getClip().duration - (act === 'wave' ? .3 : 0);
  }

  update(dt: number, beat: number, mode: Act, mood: Mood) {
    const still = this.act === 'wait' || this.act === 'wave';
    this.phase.update(dt, beat, still && this.weights[this.current] > .98);
    if (still) this.times[this.current] += dt;
    if (mode !== 'wave') this.waved = false;
    else if (this.act === 'wave' && this.done()) this.waved = true;
    const act = mode === 'wave' && this.waved ? 'wait' : mode === 'play' ? 'dance' : mode;
    if (act !== this.act || !this.begun || this.done()) this.start(act, mood);
    this.begun = true;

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
        this.times[i] = (pos - this.from) * this.rate / this.beatsOf(part, name) * duration;
        this.speeds[i] = bpm / 60 * this.rate / this.beatsOf(part, name) * duration;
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
