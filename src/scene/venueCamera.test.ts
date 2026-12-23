import { describe, expect, it, vi } from 'vitest';
import { PerspectiveCamera, Vector3 } from 'three';
import { ConcertDirector } from './venueCamera';

const cue={playing:true,seconds:10};
describe('The Underground cameras',()=>{
  it('frames the active vocalist on their side of the highway',()=>{
    const director=new ConcertDirector(new Set(['bass','lead','singer','singer2']));
    const camera=new PerspectiveCamera();
    for(const vocal of ['singer','singer2'] as const){
      const side=vocal==='singer'?-1:1;
      expect(director.shot({...cue,vocal},12)).toBe(vocal);
      director.frame(camera,1,12,1280,720,{...cue,vocal});
      camera.updateMatrixWorld();
      expect(new Vector3(side<0?-3.18:3.03,2.44,side<0?.08:.52).project(camera).x).toBeCloseTo(side*.636);
    }
  });
  it('looks into the hall from behind the whole band only',()=>{
    const director=new ConcertDirector(new Set(['bass','rhythm','lead','drums','singer','singer2']));
    const camera=new PerspectiveCamera();
    expect([60,96].map(b=>director.shot(cue,b))).toEqual(['back','backSide']);
    for(const beat of [60,96,240]) for(const time of [0,3,7]){
      director.frame(camera,time,beat,1280,720,cue);
      camera.updateMatrixWorld();
      expect(camera.position.z).toBeGreaterThan(-4.5);
      expect(camera.position.z).toBeLessThan(-2);
      expect(new Vector3(0,0,-1).transformDirection(camera.matrixWorld).z).toBeGreaterThan(.8);
    }
  });
  it('only frames the bassist on the single-player stage',()=>{
    const director=new ConcertDirector(new Set(['bass','rhythm']));
    expect(director.shot({...cue,solo:{time:9,end:16}},10)).toBe('rhythm');
    expect(new Set(Array.from({length:24},(_,i)=>director.shot(cue,i*12)))).toEqual(new Set(['wide','crane','rhythm']));
  });
  it('shows the drummer beside the highway and keeps solos on bass',()=>{
    const director=new ConcertDirector(new Set(['bass','rhythm','drums']));
    const camera=new PerspectiveCamera();
    expect(director.shot(cue,36)).toBe('drums');
    director.frame(camera,1,36,1280,720,cue);
    camera.updateMatrixWorld();
    expect(new Vector3(4.04,2.82,-3.32).project(camera).x).toBeCloseTo(.636);
    expect(director.shot({...cue,solo:{time:9,end:16}},36)).toBe('rhythm');
  });
  it('includes the Explorer player in the trio and frames his solo on the right',()=>{
    const director=new ConcertDirector(new Set(['bass','rhythm','drums','lead']),()=>.1);
    expect([36,72,120].map(beat=>director.shot(cue,beat))).toEqual(['drums','rhythm','lead']);
    const camera=new PerspectiveCamera();
    const solo={...cue,solo:{time:9,end:16}};
    for(const seconds of [10,14]){
      expect(director.frame(camera,seconds,24,1280,720,{...solo,seconds})).toBe(1);
      camera.updateMatrixWorld();
      expect(new Vector3(5.27,2.31,.42).project(camera).x).toBeCloseTo(.572);
    }
  });
  it('picks once per solo, including a reverse angle and pause',()=>{
    const pick=vi.fn().mockReturnValueOnce(.1).mockReturnValueOnce(.9);
    const director=new ConcertDirector(new Set(['lead','rhythm']),pick);
    const solo={time:9,end:16};
    expect(director.shot({...cue,solo},10)).toBe('lead');
    expect(director.shot({...cue,playing:false},22)).toBe('wide');
    expect(director.shot({...cue,solo,seconds:14},24)).toBe('lead');
    expect(director.shot({...cue,solo:{time:17,end:22},seconds:18},31)).toBe('rhythm');
    expect(pick).toHaveBeenCalledTimes(2);
  });

  it('skips the dancers and frames the quartet singer with the stand',()=>{
    const director=new ConcertDirector(new Set(['lead','rhythm','prs','singer','standMic','drums']));
    expect([60,96].map(b=>director.shot(cue,b))).toEqual(['wide','wide']);
    const camera=new PerspectiveCamera();
    director.frame(camera,1,12,1280,720,cue);
    camera.updateMatrixWorld();
    expect(new Vector3(-3.18,2.44,.08).project(camera).x).toBeCloseTo(-.636);
  });

  it('keeps quartet members outside the highway and follows the swapped soloists',()=>{
    for(const pick of [.1,.9]){
      const director=new ConcertDirector(new Set(['lead','rhythm','prs','bass','singer','drums']),()=>pick);
      const camera=new PerspectiveCamera();
      for(const time of [0,9,26,41]){
        director.frame(camera,time,0,1280,720,cue);
        camera.updateMatrixWorld();
        for(const [x,y,z] of [[5.27,1.96,.42],[-5.32,1.96,.53],[-3.18,1.98,.08],[3.03,1.98,.52],[4.04,3.16,-3.32]]){
          const p=new Vector3(x,y,z).project(camera);
          expect(Math.abs(p.x)).toBeGreaterThan(.42);
          expect(Math.abs(p.x)).toBeLessThan(.88);
        }
      }
      expect(director.frame(camera,1,1,1280,720,{...cue,solo:{time:9,end:16}})).toBe(pick<.5?1:-1);
    }
  });

  it('only cuts to performers available in this pack',()=>{
    const director=new ConcertDirector(new Set(['singer','drums']));
    expect([0,12,24,36,60].map(b=>director.shot(cue,b))).toEqual(['wide','singer','crane','drums','wide']);
  });

  it.each([4/3,16/9,32/9])('frames the featured performer outside the highway at %s',aspect=>{
    const director=new ConcertDirector(new Set(['lead','rhythm','singer','drums','marauder']));
    const camera=new PerspectiveCamera();
    // Chest and face must stay in the outer quarters throughout the camera sway.
    for(const [beat,x,y,z] of [[12,2.16,2.44,.43],[36,-2.58,2.83,-2.16],
        [72,3.48,2.31,.74],[120,-3.78,2.31,.74]]){
      for(const time of [-3,0,3]){
        director.frame(camera,time,beat,aspect*720,720,cue);
        camera.updateMatrixWorld();
        for(const offset of [0,.28]){
          const p=new Vector3(x,y+offset,z).project(camera);
          expect(p.x*Math.sign(x)).toBeGreaterThan(.5);
          expect(Math.abs(p.x)).toBeLessThan(.95);
          expect(Math.abs(p.y)).toBeLessThan(.8);
        }
      }
    }
  });

  it('keeps the body of the Flying V clear of the highway in both angles',()=>{
    const director=new ConcertDirector(new Set(['lead','rhythm']),()=>.99);
    const camera=new PerspectiveCamera();
    const solo={time:9,end:16};
    for (const seconds of [10,14]){
      expect(director.frame(camera,seconds,20,1280,720,{...cue,seconds,solo})).toBe(1);
      camera.updateMatrixWorld();
      expect(new Vector3(3.2,2.1,1.05).project(camera).x).toBeGreaterThan(.31);
    }
  });

  it.each([4/3,16/9,32/9])('keeps the solo to the side and resets the wide shot at %s',aspect=>{
    const camera=new PerspectiveCamera();
    const director=new ConcertDirector(new Set(['lead','rhythm','marauder']),()=>.1);
    const solo={time:9,end:16};
    expect(director.frame(camera,10,12,aspect*720,720,{...cue,solo})).toBe(-1);
    camera.updateMatrixWorld();
    expect(new Vector3(-3.78,2.31,.74).project(camera).x).toBeLessThan(-.5);
    director.frame(camera,10,0,aspect*720,720,cue);
    expect(camera.view?.enabled).toBe(false);
  });
});
