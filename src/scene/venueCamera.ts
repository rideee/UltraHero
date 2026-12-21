import * as T from 'three';
import type { VocalRole } from './vocalCue';
import { verticalFovFor } from '../render/viewport';

// Shared marks keep the physical side, camera and solo animation in sync.
export const bandMarks = {
  lead: {x:5.27,z:.42}, rhythm: {x:-5.32,z:.53},
  drums: {x:4.04,y:1.65,z:-3.32}, singer: {x:-3.18,z:.08}, singer2: {x:3.03,z:.52}
};
export const dancerMark = { x: 5.96, z: -1.32 };

export type Shot = 'wide' | 'crane' | 'lead' | 'rhythm' | 'singer' | 'singer2' | 'drums' | 'dance' | 'dance2';
export interface ConcertCue {
  playing: boolean;
  solo?: {time:number; end:number};
  seconds: number;
  vocal?: VocalRole;
  waiting?: boolean;
  farewell?: boolean;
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
    if (!cue.playing || cue.farewell) return 'wide';
    if (this.guests.has('bass') && !this.guests.has('lead')) {
      if (cue.solo) return 'rhythm';
      const cycle = this.guests.has('drums')
        ? ['wide','rhythm','wide','drums','crane','rhythm','drums'] as const
        : ['wide','rhythm','wide','crane','rhythm'] as const;
      return cycle[Math.floor(Math.max(0,beat)/12)%cycle.length];
    }
    if (this.section !== cue.solo) {
      this.section=cue.solo;
      if (cue.solo) this.soloist=this.random()<.5?'lead':'rhythm';
    }
    if (cue.solo) return this.soloist;
    const slot=Math.max(0, Math.floor(beat/12));
    const shot=this.sequence[slot % this.sequence.length];
    if (shot==='singer' && this.guests.has('singer2')) {
      if(cue.vocal==='singer2' || cue.vocal==='singer') return cue.vocal;
      return slot%2 ? 'singer2' : 'singer';
    }
    if (shot==='wide'||shot==='crane'||this.guests.has(shot)) return shot;
    return 'wide';
  }

  frame(camera:T.PerspectiveCamera,time:number,beat:number,w:number,h:number,cue:ConcertCue) {
    const shot=this.shot(cue,beat);
    const solo=cue.playing && !!cue.solo;
    const band=this.guests.has('prs') || this.guests.has('bass');
    const mark=band && (shot==='lead'||shot==='rhythm'||shot==='singer'||shot==='singer2'||shot==='drums')?bandMarks[shot]:null;
    const side=mark?Math.sign(mark.x):shot==='lead' || shot==='drums' || shot==='dance' ? -1 : 1;
    const drift=Math.sin(time*.51);
    camera.aspect=w/h;
    camera.clearViewOffset();
    camera.fov=verticalFovFor(43,w,h);
    if(shot==='wide'){
      if(band) camera.position.set(.26*Math.sin(time*.17),3.41+.09*Math.cos(time*.21),9.82+.14*Math.cos(time*.2));
      else camera.position.set(Math.sin(time*.17)*.72,3.63+.13*Math.cos(time*.21),9.78+.38*Math.cos(time*.2));
      camera.lookAt(0,2.41,0);
    }else if(shot==='crane'){
      camera.position.set((band?.46:1.7)*drift,4.78+.21*drift,band?9.56:8.48);
      camera.lookAt(0,2.26,0);
    }else{
      // Optical shift leaves the middle free for the highway without distorting the model.
      const alternate=solo && cue.solo && Math.floor((cue.seconds-cue.solo.time)/3)%2===1;
      const x=mark?.x ?? (shot==='lead'?(this.guests.has('marauder')?-3.78:-3.48)
        :shot==='rhythm'?3.48:shot==='drums'?-2.58:shot==='singer'?2.16:side*dancerMark.x);
      const y=shot==='drums' && band?bandMarks.drums.y+1.17:shot==='drums'?2.83:shot.startsWith('singer')?2.44:shot.startsWith('dance')?2.16:2.31;
      const z=mark?.z ?? (shot==='drums'?-2.16:shot==='singer'?.43:shot.startsWith('dance')?dancerMark.z:.74);
      const distance=shot==='drums' && band?3.12:shot==='drums'?2.36:shot.startsWith('dance')?2.95:
        shot==='rhythm'?(solo?3.47:3.68):solo?3.05:3.42;
      const angle=(band && shot==='drums'?-.26:shot.startsWith('dance')?-.46:alternate?-.51:.38)+drift*.12;
      camera.position.set(x-side*angle*distance,y+(band && shot==='drums'?1.04:alternate?-.32:.41)+.13*drift,z+distance+.15*drift);
      camera.lookAt(x,y,z);
      // Keep the torso above the flared bottom half of the highway.
      camera.setViewOffset(w,h,-side*w*(band && shot==='lead'?.286:.318),h*.067,w,h);
    }
    camera.updateProjectionMatrix();
    return solo ? side : 0;
  }
}
