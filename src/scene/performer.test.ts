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

it('cycles through every dance before repeating, without consecutive repeats',()=>{
  const mixer=new AnimationMixer(new Group());
  const actions=['dance0','dance1','dance2','dance3'].map(n=>mixer.clipAction(new AnimationClip(n,20,[])));
  const d=new Performer(mixer,actions,.3);
  const order:number[]=[];
  for(let i=0;i<1000;i++){
    d.update(.1,'dance');
    if(order.at(-1)!==d.status.index) order.push(d.status.index);
  }
  expect(order.length).toBeGreaterThanOrEqual(12);
  for(const start of [0,4,8]) expect(new Set(order.slice(start,start+4)).size).toBe(4);
});

it('keeps idle clips moving and shuffles independently of dances',()=>{
  const mixer=new AnimationMixer(new Group());
  const actions=['sing0','dance1','idle1','idle2','idle3'].map(n=>mixer.clipAction(new AnimationClip(n,2,[])));
  const d=new Performer(mixer,actions,.2);
  const seen=new Set<number>();
  for(let i=0;i<3;i++){
    d.update(.1,'wait');
    expect(d.status.kind).toBe('wait');
    expect(d.status.time).toBeGreaterThan(0);
    seen.add(d.status.index);
    d.update(.1,'dance');
  }
  expect(seen.size).toBe(3);
  d.update(.1,'sing');
  expect(d.status.kind).toBe('sing');
});

it('waves once per ending, then idles, including with older assets',()=>{
  const mixer=new AnimationMixer(new Group());
  const actions=['sing0','idle1','wave'].map(n=>mixer.clipAction(new AnimationClip(n,5.083,[])));
  const d=new Performer(mixer,actions,.3);
  d.update(.1,'wave');
  expect(d.status.kind).toBe('wave');
  expect(d.status.time).toBeGreaterThan(1);
  for(let i=0;i<200;i++){
    d.update(.1,'wave');
    if(i<30) expect(d.status.kind).toBe('wave');
    if(i>36) expect(d.status.kind).toBe('wait');
  }
  d.update(.1,'sing');
  d.update(.1,'wave');
  expect(d.status.kind).toBe('wave');
  const old=deck();
  old.update(.1,'wave');
  expect(old.status.time).toBe(1);
});

it('slows the outgoing dance and restores its speed in preview',()=>{
  const mixer=new AnimationMixer(new Group());
  const clips=['dance0','dance1'].map(n=>mixer.clipAction(new AnimationClip(n,10,[])));
  const d=new Performer(mixer,clips,.37);
  d.update(.1,'dance');
  const first=d.status.index;
  for(let i=0;i<72;i++) d.update(.1,'dance');
  expect(d.status.index).not.toBe(first);
  expect(clips[first-1].getEffectiveTimeScale()).toBeLessThan(1);
  d.control('ArrowRight');
  d.update(.1,'dance');
  expect(clips[first-1].getEffectiveTimeScale()).toBe(1);
});
