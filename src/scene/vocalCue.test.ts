import { describe, expect, it } from 'vitest';
import { musicStarted, stageCast, vocalPlan } from './vocalCue';

const empty={notes:[],beats:[]};
const plain={stems:[],rate:1,offset:0};
function tone(hz:number){
  const data=Float32Array.from({length:24000},(_,i)=>i<8000?0:Math.sin(2*Math.PI*hz*i/8000)*.2);
  return {sampleRate:8000,numberOfChannels:1,length:data.length,
    copyFromChannel:(out:Float32Array,_ch:number,idx:number)=>out.set(data.subarray(idx,idx+out.length))
  } as AudioBuffer;
}
describe('stage vocals',()=>{
  it('does not interpret the full mix as singing',()=>{
    expect(vocalPlan({...plain,stems:[{name:'song',buffer:tone(330)}]},empty)(2)).toBe('dance');
  });
  it('waits through the lead-in and encoded silence but not later breaks',()=>{
    const source={...plain,stems:[{name:'song',buffer:tone(220)}]};
    expect([-1,0,.4,1.1,4,-1,0].map(t=>musicStarted(source,t)))
      .toEqual([false,false,false,true,true,false,false]);
  });
  it('keeps the same performer across high and low phrases',()=>{
    const buffer=tone(180);
    const copy=buffer.copyFromChannel;
    const high=tone(350);
    buffer.copyFromChannel=(out,ch,idx=0)=>{
      if(idx>=16000 && idx<24000) return;
      if(idx>=24000) high.copyFromChannel(out,ch,8000);
      else copy(out,ch,idx);
    };
    Object.assign(buffer,{duration:4,length:32000});
    const plan=vocalPlan({...plain,stems:[{name:'vocals',buffer}]},empty);
    expect(plan(1)).toBe(plan(3.2));
  });
  it('uses the stem clock, ignores silence and respects a supplied role',()=>{
    const source={stems:[{name:'vocals_1',buffer:tone(320)}],rate:.5,offset:10};
    const plan=vocalPlan(source,empty);
    expect(plan(10)).toBe('dance');
    expect(plan(10.7)).toBe('singer2');
    expect(plan(13)).toBe('dance');
    expect(plan(10)).toBe('dance');
    expect(vocalPlan(source,empty,'male')(11)).toBe('singer');
    expect(vocalPlan({...plain,stems:[{name:'vocals',buffer:tone(135)}]},empty)(2)).toBe('singer');
  });
  it('holds a singer through a breath and switches to dance in a long break',()=>{
    const source=tone(135);
    const copy=source.copyFromChannel;
    source.copyFromChannel=(out,ch,idx=0)=>{
      if(idx<1800 || (idx>=16000 && idx<19000)) copy(out,ch,8000);
    };
    const plan=vocalPlan({...plain,stems:[{name:'vocals',buffer:source}]},empty);
    for(let i=0;i<22;i++) expect(plan(i*.11)).toBe('singer');
    for(let i=22;i<40;i++) plan(i*.11);
    expect(plan(4.5)).toBe('dance');
  });
  it('uses MIDI register or alternates separate karaoke passages',()=>{
    const midi=vocalPlan(plain,{...empty,vocalNotes:[{time:1,end:3,pitch:52},{time:7,end:9,pitch:68}]});
    expect([2,5,8].map(midi)).toEqual(['singer','dance','singer2']);
    const chart={...empty,lyrics:[{time:2,end:4,words:[]},{time:10,end:12,words:[]}]};
    expect([0,2,6,11].map(vocalPlan(plain,chart))).toEqual(['dance','singer','dance','singer2']);
    expect(vocalPlan(plain,chart,'duet')(2)).toBe('both');
  });
});

it('uses song credits across lyrics, without guessing covers or overriding chart tags',()=>{
  const lyrics=[{time:2,end:4,words:[]},{time:10,end:12,words:[]}];
  const plan=vocalPlan(plain,{...empty,lyrics},stageCast(' Avril Lavigne ','COMPLICATED'));
  expect([2,6,11].map(plan)).toEqual(['singer2','dance','singer2']);
  expect(stageCast('Avril Lavigne','Complicated','male')).toBe('male');
  expect(stageCast('Other','Complicated')).toBe('');
  expect(stageCast('Avril Lavigne','Other')).toBe('');
  expect(stageCast('Alice Cooper','School’s Out')).toBe('male');
  expect(stageCast('Evanescence','Bring Me to Life')).toBe('duet');
  expect(vocalPlan(plain,empty,stageCast('Lady Gaga','Poker Face'))(1)).toBe('dance');
});

it('keeps covers separate and silences spurious lyric events in instrumentals',()=>{
  expect(stageCast('Angra','Wuthering Heights (Kate Bush Cover)')).toBe('male');
  expect(stageCast('The Rolling Stones','Gimme Shelter')).toBe('duet');
  expect(stageCast('Unknown','Gimme Shelter')).toBe('');
  const cast=stageCast('Joe Satriani','Satch Boogie');
  expect(vocalPlan(plain,{...empty,lyrics:[{time:0,end:3,words:[]}]},cast)(1)).toBe('dance');
  expect(stageCast('Joe Satriani','Satch Boogie','female')).toBe('female');
});
