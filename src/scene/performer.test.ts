import { AnimationClip, AnimationMixer, Group } from 'three';
import { expect, it } from 'vitest';
import { Performer } from './performer';

function deck(){
  const mixer=new AnimationMixer(new Group());
  const actions=['sing0','sing1','dance2'].map(n=>mixer.clipAction(new AnimationClip(n,4,[])));
  return new Performer(mixer,actions,.3,{name:'dance2',time:1});
}

it('holds a resting pose until the first vocal cue',()=>{
  const d=deck();
  d.update(.1,'wait');
  d.update(.1,'wait');
  expect(d.status.time).toBe(1);
  d.update(.1,'sing');
  expect(d.status.kind).toBe('sing');
  expect(d.status.time).toBeCloseTo(.1);
});

it('inspects one performer independently and restores automatic playback',()=>{
  const a=deck(), b=deck();
  a.update(.1,'sing');
  b.update(.1,'sing');
  a.control('KeyP');
  a.control('ArrowLeft');
  a.update(.1,'sing');
  expect(a.status.kind).toBe('dance');
  expect(a.status.time).toBe(0);
  a.control('Period');
  a.update(.1,'sing');
  expect(a.status.time).toBeCloseTo(1/30);
  a.control('Home');
  a.update(.1,'dance');
  expect(a.status.time).toBe(0);
  expect(b.status.manual).toBe(false);
  a.reset();
  a.update(.1,'sing');
  expect(a.status.manual).toBe(false);
  expect(a.status.kind).toBe('sing');
});
