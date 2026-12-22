import { expect, it } from 'vitest';
import { AnimationClip, AnimationMixer, NumberKeyframeTrack, Object3D } from 'three';
import { VocalPerformer, vocalClips, vocalTime } from './vocalPerformer';

const calm = { energy: .5, ultra: false, solo: false };
const names = ['idle1', 'idle2', 'idle3', 'sing1', 'sing2', 'sing3', 'sing4', 'dance1', 'dance2', 'dance3', 'dance4', 'dance5', 'dance6', 'dance7', 'dance8', 'dance9', 'wave'];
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
  expect(new Set(singer().run(50, 'wait')).size).toBe(3);
});

it('sings and dances on the beat of the song, starting each clip from its first bar', () => {
  const { deck, run, beat } = singer();
  run(3, 'wait');
  run(5, 'dance');
  expect(deck.status.kind).toBe('dance');
  // The clip has 16 beats in 16 seconds here.
  const off = deck.status.time - beat.now;
  expect(off - Math.round(off / 4) * 4).toBeCloseTo(0, 3);
  expect(run(30, 'dance').length).toBeGreaterThanOrEqual(4);
  expect(run(1, 'sing')).toEqual(['sing2']);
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
  expect(vocalClips('dance', 100, { ...calm, ultra: true })[0]).toBe('dance8');
  expect(vocalTime('dance', 180)).toBe(.5);
});
