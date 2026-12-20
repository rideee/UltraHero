import { describe, expect, it, vi } from 'vitest';
import { PerspectiveCamera, Vector3 } from 'three';
import { ConcertDirector } from './venueCamera';

const cue={playing:true,seconds:10};
describe('The Underground cameras',()=>{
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

  it('only cuts to performers available in this pack',()=>{
    const director=new ConcertDirector(new Set(['singer','drums']));
    expect([0,12,24,36,60].map(b=>director.shot(cue,b))).toEqual(['wide','singer','crane','drums','wide']);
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
