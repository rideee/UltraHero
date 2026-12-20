import * as T from 'three';
import { verticalFovFor } from '../render/viewport';

export const dancerMark = { x: 5.96, z: -1.32 };

export type Shot = 'wide' | 'crane' | 'lead' | 'rhythm' | 'singer' | 'drums' | 'dance' | 'dance2';
export interface ConcertCue {
  playing: boolean;
  solo?: {time:number; end:number};
  seconds: number;
}

// The same section keeps its guitarist through all frames and camera cuts.
export class ConcertDirector {
  private section?: ConcertCue['solo'];
  private soloist: Shot = 'lead';
  private sequence: Shot[];

  constructor(private guests: ReadonlySet<string>, private random = Math.random) {
    this.sequence = ['wide','singer','crane','drums','wide','dance','rhythm','wide','dance2','singer','lead','crane'];
  }

  shot(cue:ConcertCue, beat:number):Shot {
    if (!cue.playing) return 'wide';
    if (this.section !== cue.solo) {
      this.section=cue.solo;
      if (cue.solo) this.soloist=this.random()<.5?'lead':'rhythm';
    }
    if (cue.solo) return this.soloist;
    const slot=Math.max(0, Math.floor(beat/12));
    const shot=this.sequence[slot % this.sequence.length];
    if (shot==='wide'||shot==='crane'||this.guests.has(shot)) return shot;
    return 'wide';
  }

  frame(camera:T.PerspectiveCamera,time:number,beat:number,w:number,h:number,cue:ConcertCue) {
    const shot=this.shot(cue,beat);
    const solo=cue.playing && !!cue.solo;
    const side=shot==='lead' || shot==='drums' || shot==='dance' ? -1 : 1;
    const drift=Math.sin(time*.51);
    camera.aspect=w/h;
    camera.clearViewOffset();
    camera.fov=verticalFovFor(43,w,h);
    if(shot==='wide'){
      camera.position.set(Math.sin(time*.17)*.72,3.63+.13*Math.cos(time*.21),9.78+.38*Math.cos(time*.2));
      camera.lookAt(0,2.41,0);
    }else if(shot==='crane'){
      camera.position.set(1.7*drift,4.78+.21*drift,8.48);
      camera.lookAt(0,2.26,0);
    }else{
      // Optical shift leaves the middle free for the highway without distorting the model.
      const alternate=solo && cue.solo && Math.floor((cue.seconds-cue.solo.time)/3)%2===1;
      const x=shot==='lead'?((this.guests.has('marauder')||this.guests.has('prs'))?-3.78:-3.48)
        :shot==='rhythm'?3.48:shot==='drums'?-2.58:shot==='singer'?(this.guests.has('standMic')?1.97:2.16):side*dancerMark.x;
      const y=shot==='drums'?2.83:shot==='singer'?2.44:shot.startsWith('dance')?2.16:2.31;
      const z=shot==='drums'?-2.16:shot==='singer'?(this.guests.has('standMic')?.65:.43):shot.startsWith('dance')?dancerMark.z:.74;
      const distance=shot==='drums'?2.36:shot.startsWith('dance')?2.95:
        shot==='rhythm'?(solo?3.47:3.68):solo?3.05:3.42;
      const angle=(shot.startsWith('dance')?-.46:alternate?-.51:.38)+drift*.12;
      camera.position.set(x-side*angle*distance,y+(alternate?-.32:.41)+.13*drift,z+distance+.15*drift);
      camera.lookAt(x,y,z);
      // Keep the torso above the flared bottom half of the highway.
      camera.setViewOffset(w,h,-side*w*.318,h*.067,w,h);
    }
    camera.updateProjectionMatrix();
    return solo ? side : 0;
  }
}
