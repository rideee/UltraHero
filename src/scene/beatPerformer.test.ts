import { expect, it } from 'vitest';
import { AnimationClip, AnimationMixer, NumberKeyframeTrack, Object3D } from 'three';
import { BASS_BEATS, GUITAR_BEATS, BeatPerformer, GROOVE_BEATS, grooveTime, pickGroove, type Groove } from './beatPerformer';

const calm = { energy: .5, ultra: false, solo: false };
function drummer() {
  const node = new Object3D();
  const mixer = new AnimationMixer(node);
  const names: Groove[] = ['idle', 'slow', 'fast', 'headbang'];
  const actions = names.map((n) => mixer.clipAction(new AnimationClip(n, 8, [new NumberKeyframeTrack('.position[x]', [0, 8], [0, 8])])));
  return { deck: new BeatPerformer(mixer, actions), actions };
}

it('keeps the clip on the beat of the song', () => {
  const { deck, actions } = drummer();
  const bpm = 100;
  let t = 0;
  for (; t < 9; t += 1 / 60) deck.update(1 / 60, t * bpm / 60, false, calm);
  const beat = (t - 1 / 60) * bpm / 60;
  const { index } = deck.status;
  expect(actions[index].time / 8 * GROOVE_BEATS.slow).toBeCloseTo(beat % 16, 3);
});

it('lets a second player use longer clips and another phrase', () => {
  const { deck: drums, actions } = drummer();
  const bass = new BeatPerformer(new AnimationMixer(new Object3D()), actions, BASS_BEATS, 2);
  for (let t = 0; t < 4; t += 1 / 60) {
    drums.update(1 / 60, t * 1.6, false, calm);
    bass.update(1 / 60, t * 1.6, false, calm);
  }
  expect(drums.status.index).toBe(1);
  expect(bass.status.index).toBe(2);
});

it('catches up after a jump without skipping, on the same beat of the bar', () => {
  const { deck, actions } = drummer();
  let beat = 0;
  for (let i = 0; i < 120; i++) deck.update(1 / 60, beat += 1 / 30, false, calm);
  beat += 41.7;
  let last = actions[1].time;
  let most = 0;
  for (let i = 0; i < 120; i++) {
    deck.update(1 / 60, beat += 1 / 30, false, calm);
    const move = Math.abs(actions[1].time - last);
    most = Math.max(most, Math.min(move, 8 - move));
    last = actions[1].time;
  }
  expect(most * 2).toBeLessThan(.1);
  expect((actions[1].time * 2 - beat) / 4 % 1).toBeCloseTo(0, 3);
});

it('waits in idle and goes back to it', () => {
  const { deck } = drummer();
  for (let i = 0; i < 60; i++) deck.update(1 / 60, i / 30, true, calm);
  expect(deck.status.kind).toBe('wait');
  deck.update(1 / 60, 2, false, calm);
  expect(deck.status.kind).toBe('play');
  deck.update(1 / 60, 2.1, true, calm);
  expect(deck.status.kind).toBe('wait');
});

it('plays the solo clip in solos when the player has one', () => {
  const mixer = new AnimationMixer(new Object3D());
  const actions = (['idle', 'slow', 'fast', 'headbang', 'solo'] as Groove[]).map((n) => mixer.clipAction(new AnimationClip(n, 8, [new NumberKeyframeTrack('.position[x]', [0, 8], [0, 8])])));
  const { deck: drums } = drummer();
  const guitar = new BeatPerformer(mixer, actions, GUITAR_BEATS, 1);
  for (let t = 0; t < 4; t += 1 / 60) for (const deck of [guitar, drums]) deck.update(1 / 60, t * 2, false, { ...calm, solo: true });
  expect(guitar.status.index).toBe(4);
  expect(drums.status.index).toBe(3);
});

it('has manual control for the free camera', () => {
  const { deck } = drummer();
  deck.update(0, 0, true, calm);
  deck.control('ArrowRight');
  deck.update(.5, 1, true, calm);
  expect(deck.status).toMatchObject({ kind: 'play', index: 1, manual: true, time: .5 });
  deck.control('KeyP');
  deck.update(.5, 2, true, calm);
  expect(deck.status.time).toBe(.5);
  deck.control('Period');
  deck.update(.5, 2, true, calm);
  expect(deck.status.time).toBeCloseTo(.5 + 1 / 30);
  deck.control('KeyR');
  deck.update(.1, 2, true, calm);
  expect(deck.status).toMatchObject({ kind: 'wait', manual: false });
});

it('chooses the groove by tempo, crowd, Ultra and solo', () => {
  expect(pickGroove(90, calm, 0)).toBe('slow');
  expect(pickGroove(150, calm, 0)).toBe('fast');
  expect(pickGroove(90, { ...calm, ultra: true }, 0)).toBe('headbang');
  expect(pickGroove(170, { ...calm, energy: .05 }, 0)).toBe('slow');
  expect([grooveTime(180, 'headbang'), grooveTime(180, 'fast'), grooveTime(230, 'fast'), grooveTime(50, 'slow')]).toEqual([.5, 1, .5, 2]);
});
