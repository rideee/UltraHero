import { expect, it } from 'vitest';
import { AnimationClip, AnimationMixer, NumberKeyframeTrack, Object3D, QuaternionKeyframeTrack } from 'three';
import { AfterSinging, BeforeSinging, dancesInTempo, FASTEST, HER_STYLE, HIS_STYLE, INTRO_CALM, INTRO_WAIT, passTime, SING_HOLD, SING_REST, VocalPerformer, vocalClips, vocalTime } from './vocalPerformer';

const calm = { energy: .5, ultra: false, solo: false };
const names = ['idle2', 'idle3', 'idle4', 'sing1', 'sing2', 'sing3', 'sing4', 'dance1', 'dance4', 'danceStage', 'danceNight', 'wave', 'waveBow'];
function singer() {
  const mixer = new AnimationMixer(new Object3D());
  const actions = names.map((n) => mixer.clipAction(new AnimationClip(n, 16, [new NumberKeyframeTrack('.position[x]', [0, 16], [0, 16])])));
  const deck = new VocalPerformer(mixer, actions);
  let t = 0;
  const beat = { now: 0 };
  const run = (seconds: number, mode: 'wait' | 'sing' | 'dance' | 'wave', bpm = 120, mood = calm) => {
    const seen: string[] = [];
    for (const end = t + seconds; t < end; t += 1 / 60) {
      deck.update(1 / 60, beat.now = t * bpm / 60, mode, mood);
      const now = `${deck.status.kind}${deck.status.index}`;
      if (seen.at(-1) !== now) seen.push(now);
    }
    return seen;
  };
  return { deck, actions, run, beat };
}

it('goes through every idle clip', () => {
  expect(new Set(singer().run(66, 'wait')).size).toBe(3);
});

it('never does the same as the other singer', () => {
  const her = singer().deck, him = singer().deck;
  her.partner = him; him.partner = her;
  let same = 0, t = 0;
  for (const [mode, seconds] of [['wait', 70], ['dance', 90], ['wait', 3], ['sing', 70], ['wait', 40], ['wave', 10]] as const) {
    for (const end = t + seconds; t < end; t += 1 / 30) {
      her.update(1 / 30, t * 2, mode, calm);
      him.update(1 / 30, t * 2, mode, calm);
      if (her.clip === him.clip) same++;
    }
  }
  // Only the very first pose, before anything has been chosen, may be shared.
  expect(same).toBeLessThan(2);
});

it('sings and dances on the beat of the song, starting each clip from its first bar', () => {
  const { deck, run, beat } = singer();
  run(3, 'wait');
  run(5, 'dance');
  expect(deck.status.kind).toBe('dance');
  // The clips here have 16 beats in 16 seconds, so at 120 bpm they go in half time.
  const off = deck.status.time * 2 - beat.now;
  expect(off - Math.round(off / 4) * 4).toBeCloseTo(0, 3);
  expect(run(60, 'dance').length).toBeGreaterThanOrEqual(4);
  expect(run(1, 'sing')).toEqual(['sing2']);
});

it('waits between singing and dancing', () => {
  const rest = new AfterSinging();
  const at = (from: number, to: number, act: 'sing' | 'dance') => {
    const seen: string[] = [];
    for (let t = from; t < to; t += .1) { const now = rest.next(act, t); if (seen.at(-1) !== now) seen.push(now); }
    return seen;
  };
  expect(at(0, 3, 'dance')).toEqual(['dance']);
  expect(at(3, 6, 'sing')).toEqual(['sing']);
  // A breath between two lines changes nothing.
  expect(at(6, 6 + SING_HOLD - .2, 'dance')).toEqual(['sing']);
  expect(at(7, 9, 'sing')).toEqual(['sing']);
  expect(at(9, 9 + SING_HOLD + SING_REST + 2, 'dance')).toEqual(['sing', 'wait', 'dance']);
  // A jump in the song starts afresh.
  expect(rest.next('sing', 40)).toBe('sing');
  expect(rest.next('dance', 5)).toBe('dance');
});

it('passes slowly between clips and moves the old one on', () => {
  const { actions, run } = singer();
  run(6, 'sing');
  const old = actions.findIndex((a) => a.getEffectiveWeight() > .99);
  const time = actions[old].time;
  run(.3, 'dance');
  expect(actions[old].getEffectiveWeight()).toBeGreaterThan(.5);
  expect(actions[old].time).toBeGreaterThan(time);
  run(1.7, 'dance');
  expect(actions[old].getEffectiveWeight()).toBe(0);
  const near = passTime(actions[0], 0, actions[1], 0), clip = new AnimationClip('far', 1, [new QuaternionKeyframeTrack('Hips.quaternion', [0, 1], [0, 1, 0, 0, 0, 1, 0, 0])]);
  expect(passTime(actions[0], 0, new AnimationMixer(new Object3D()).clipAction(clip), 0)).toBeGreaterThan(near + .5);
});

it('says goodbye once and waits again', () => {
  const { run } = singer();
  run(2, 'sing');
  expect(run(20, 'wave').map((s) => s.replace(/\d/, ''))).toEqual(['wave', 'wait']);
});

it('keeps weights and times valid through quick changes', () => {
  const { actions, run } = singer();
  for (const mode of ['sing', 'dance', 'sing', 'wait', 'dance', 'wave', 'sing'] as const) {
    run(.2, mode);
    expect(actions.reduce((s, a) => s + a.getEffectiveWeight(), 0)).toBeCloseTo(1, 5);
    for (const a of actions) expect(a.time >= 0 && a.time <= 16).toBe(true);
  }
});

it('picks calm or lively clips by the song', () => {
  expect(vocalClips('sing', 90, calm)[0]).toBe('sing1');
  expect(vocalClips('sing', 150, calm)[0]).toBe('sing2');
  expect(vocalClips('dance', 100, { ...calm, ultra: true })[0]).toBe('danceNight');
  expect(vocalClips('dance', 90, calm)[0]).toBe('danceStage');
  expect(vocalTime('dance', 180)).toBe(.5);
});

it('keeps recorded dances near their own speed', () => {
  for (let bpm = 65; bpm <= 230; bpm += 5) for (const own of [84, 92, 125]) {
    const speed = bpm * vocalTime('dance', bpm, own) / own;
    expect(speed).toBeGreaterThan(.7);
    expect(speed).toBeLessThan(1.45);
  }
});

it('leaves out dances that the song would hurry or slow down too much', () => {
  const speed = (n: string) => ({ a: 1, b: .7, c: 1.1, d: 1.5, e: .9, f: 2 })[n]!;
  expect(dancesInTempo(['a', 'b', 'c', 'd', 'e'], speed)).toEqual(['a', 'c', 'e']);
  // Never fewer than three, so that one dance does not repeat all the time.
  expect(dancesInTempo(['f', 'b', 'd', 'a'], speed)).toEqual(['b', 'd', 'a']);
  expect(FASTEST).toBeLessThan(1.3);
});

it('waits a moment for the vocals, then dances slowly, and dances through songs without vocals', () => {
  const intro = new BeforeSinging();
  expect(intro.next(false, -2, true)).toBe('wait');
  expect(intro.next(false, .5, false)).toBe('wait');
  expect(intro.next(false, .5 + INTRO_WAIT, false)).toBe('calm');
  expect(intro.next(false, 2 + INTRO_CALM, false)).toBe('free');
  // Restart: the first word ends the waiting at once, pauses later on do not bring it back.
  expect(intro.next(false, .5, false)).toBe('wait');
  expect(intro.next(true, 2, false)).toBe('free');
  expect(intro.next(false, 5, false)).toBe('free');
});

it('knows every dance of both singers', () => {
  for (const style of [HER_STYLE, HIS_STYLE]) {
    const own = [...Object.keys(style.beats), 'dance1', 'dance4'].sort();
    expect([...style.calm].sort()).toEqual(own);
    expect([...style.lively].sort()).toEqual(own);
    for (const n of style.slow) expect(own).toContain(n);
  }
});
