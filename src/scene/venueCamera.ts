import * as T from 'three';
import type { StageSong } from './stageScreen';
import type { VocalRole } from './vocalCue';
import { bendFor, bendProjection, bent, verticalFovFor } from '../render/viewport';

// Shared marks keep the physical side, camera and solo animation in sync.
export const bandMarks = {
  lead: {x:5.27,z:.42}, rhythm: {x:-5.32,z:.53},
  drums: {x:4.04,y:1.65,z:-3.32}, singer: {x:-3.18,z:.08}, singer2: {x:3.03,z:.52}
};

export type Shot = 'wide' | 'lead' | 'rhythm' | 'singer' | 'singer2' | 'drums' | 'back' | 'backSide';
export interface ConcertCue {
  playing: boolean;
  solo?: {time:number; end:number};
  seconds: number;
  vocal?: VocalRole;
  waiting?: boolean;
  farewell?: boolean;
  /** Shown on the screen behind the band. */
  song?: StageSong;
}

// The same section keeps its guitarist through all frames and camera cuts.
/** The camera sees more to the sides, the shader of `PixelRenderer` presses it back with what this returns. */
export function bendLens(camera:T.PerspectiveCamera,bend:number):number[] {
  const e=camera.projectionMatrix.elements,[scale,moved]=bendProjection(e[0],e[8],bend),lens=[bend,e[0],e[8],scale,moved];
  e[0]=scale; e[8]=moved;
  camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
  return lens;
}

export class ConcertDirector {
  private section?: ConcertCue['solo'];
  private soloist: Shot = 'lead';
  private sequence: Shot[];
  /** Shots from behind the band, an option of the picture on this computer. */
  backShots = true;
  /** Curvature of the monitor in millimetres (1000R), 0 = flat. */
  curve = 0;

  constructor(private guests: ReadonlySet<string>, private random = Math.random) {
    // A cut has to show something else: a shot close to the usual one only looks as if the game had stuttered.
    this.sequence = ['wide','singer','drums','wide','back','rhythm','wide','backSide','singer','lead'];
  }

  /** One shot kept for the performance test. */
  only?: Shot;
  /** The shot of the last picture. */
  now: Shot = 'wide';
  /** How the picture is bent on its way to a wide screen: strength, then scale and shift of the flat and of the wider projection. */
  readonly lens = [0, 1, 0, 1, 0];

  shot(cue:ConcertCue, beat:number):Shot {
    if (this.only) return this.only;
    if (!cue.playing || cue.farewell) return 'wide';
    if (this.guests.has('bass') && !this.guests.has('lead')) {
      if (cue.solo) return 'rhythm';
      const cycle = this.guests.has('drums')
        ? ['wide','rhythm','wide','drums','rhythm','drums'] as const
        : ['wide','rhythm'] as const;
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
    // From behind the artists into the hall, once the whole band is on stage.
    if ((shot==='back'||shot==='backSide') && this.backShots && this.guests.has('singer2') && this.guests.has('drums')) return shot;
    if (shot==='wide'||this.guests.has(shot)) return shot;
    return 'wide';
  }

  frame(camera:T.PerspectiveCamera,time:number,beat:number,w:number,h:number,cue:ConcertCue,shot=this.shot(cue,beat)) {
    this.now=shot;
    const solo=cue.playing && !!cue.solo;
    const band=this.guests.has('prs') || this.guests.has('bass');
    const mark=band && (shot==='lead'||shot==='rhythm'||shot==='singer'||shot==='singer2'||shot==='drums')?bandMarks[shot]:null;
    const side=mark?Math.sign(mark.x):shot==='lead' || shot==='drums' ? -1 : 1;
    const drift=Math.sin(time*.51);
    camera.aspect=w/h;
    // How much wider than 16:9 the picture is: there the camera steps aside or turns, on a flat monitor too.
    const wide=.85*T.MathUtils.clamp((w/h-16/9)/1.1,0,1);
    const bend=bendFor(w/h,this.curve,shot==='back'?50:shot==='backSide'?46:43);
    camera.clearViewOffset();
    camera.fov=verticalFovFor(43,w,h);
    if(shot==='wide'){
      if(band) camera.position.set(.26*Math.sin(time*.17),3.41+.09*Math.cos(time*.21),9.82+.14*Math.cos(time*.2));
      else camera.position.set(Math.sin(time*.17)*.72,3.63+.13*Math.cos(time*.21),9.78+.38*Math.cos(time*.2));
      camera.lookAt(0,2.41,0);
    }else if(shot==='back'){
      // Between the singers, low under the rear truss, moving slowly sideways.
      camera.fov=verticalFovFor(50,w,h);
      // A wide screen sees more to the sides: a step away from the cymbals.
      const aside=wide*.7;
      camera.position.set((.75-aside*.4)*drift-aside,3.02+.1*Math.cos(time*.33),-3.95+aside*.6);
      camera.lookAt(.2*drift-aside*.5,1.92,6);
    }else if(shot==='backSide'){
      // Over the shoulder of the guitarist or the bassist, another side every time.
      const turn=Math.floor(beat/12/this.sequence.length)%2 ? 1 : -1;
      camera.fov=verticalFovFor(46,w,h);
      camera.position.set(turn*(7+.3*drift),2.95,-2.15);
      camera.lookAt(turn*(1.9+.3*drift),1.78,6);
    }else{
      // Optical shift leaves the middle free for the highway without distorting the model.
      const alternate=solo && cue.solo && Math.floor((cue.seconds-cue.solo.time)/3)%2===1;
      const x=mark?.x ?? (shot==='lead'?(this.guests.has('marauder')?-3.78:-3.48)
        :shot==='rhythm'?3.48:shot==='drums'?-2.58:2.16);
      const y=shot==='drums' && band?bandMarks.drums.y+1.17:shot==='drums'?2.83:shot.startsWith('singer')?2.44:2.31;
      const z=mark?.z ?? (shot==='drums'?-2.16:shot==='singer'?.43:.74);
      // The musician stands beside the middle. On a wide screen the camera turns for a part of it: all of it by
      // the optical shift would stretch the other side of the picture to twice its width.
      const shift=band && shot==='lead'?.286:.318, kept=shift-wide*.2;
      const half=Math.tan(T.MathUtils.degToRad(camera.fov/2))*camera.aspect, turned=Math.atan(bent(2*(shift-kept)*half,bend));
      const distance=(shot==='drums' && band?3.12:shot==='drums'?2.36:
        shot==='rhythm'?(solo?3.47:3.68):solo?3.05:3.42)/(shot==='drums'?1:Math.cos(turned));
      const angle=(band && shot==='drums'?-.26:alternate?-.51:.38)+drift*.12;
      camera.position.set(x-side*angle*distance,y+(band && shot==='drums'?1.04:alternate?-.32:.41)+.13*drift,z+distance+.15*drift);
      camera.lookAt(x,y,z);
      // Keep the torso above the flared bottom half of the highway.
      camera.rotateOnWorldAxis(camera.up,side*turned);
      camera.setViewOffset(w,h,-side*w*kept,h*.067,w,h);
    }
    camera.updateProjectionMatrix();
    this.lens.splice(0,5,...bendLens(camera,bend));
    return solo ? side : 0;
  }
}
