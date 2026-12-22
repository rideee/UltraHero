import type { AnimationAction, AnimationMixer } from 'three';

export type Act = 'play' | 'sing' | 'dance' | 'wait' | 'wave';
export const cast = ['rhythm','singer2','singer','drums','lead'] as const;
export type Artist = typeof cast[number];

/** What the free camera panel needs from a performer. */
export interface Deck {
  readonly status: {kind:Act; index:number; count:number; manual:boolean; paused:boolean; time:number; duration:number};
  control(code:string):void;
  reset():void;
}

export class Performer implements Deck {
  private current: AnimationAction;
  private lastMode?: Act;
  private next = { play:0, sing:0, dance:0 };
  private queues:Record<'dance'|'wait', AnimationAction[]>={dance:[],wait:[]};
  private hasIdle:boolean;
  private hasWave:boolean;
  private waved=false;
  private manual?: number;
  private step = false;
  private restart = false;
  paused = false;

  constructor(private mixer:AnimationMixer, private actions:AnimationAction[],
              private fade:number, private rest?:{name:string; time:number},
              private waveStart=1.18) {
    this.current=actions[0];
    this.hasWave=actions.some(a=>this.kind(a)==='wave');
    this.hasIdle=actions.some(a=>this.kind(a)==='wait');
  }

  private kind(a:AnimationAction):Act{
    const name=a.getClip().name;
    if(name==='wave') return 'wave';
    return name.startsWith('idle')?'wait':name.startsWith('sing')?'sing':name.startsWith('dance')?'dance':'play';
  }

  get status(){
    const a=this.current;
    const group=this.actions.filter(c=>this.kind(c)===this.kind(a));
    return {kind:this.kind(a), index:group.indexOf(a)+1, count:group.length,
      manual:this.manual!==undefined, paused:this.paused, time:a.time, duration:a.getClip().duration};
  }

  reset(){
    this.manual=undefined;
    this.waved=false;
    this.paused=this.step=this.restart=false;
    this.lastMode=undefined;
    this.next={play:0,sing:0,dance:0};
  }

  control(code:string){
    if(code==='KeyR') this.reset();
    if(code==='KeyP'||code==='Period'||code==='Home') this.manual ??= this.actions.indexOf(this.current);
    if(code==='KeyP') this.paused=!this.paused;
    if(code==='Period') this.step=this.paused=true;
    if(code==='Home') this.restart=true;
    if(code==='ArrowLeft'||code==='ArrowRight'){
      const i=this.manual ?? this.actions.indexOf(this.current);
      this.manual=(i+(code==='ArrowRight'?1:-1)+this.actions.length)%this.actions.length;
    }
  }

  private shuffled(mode:'dance'|'wait',choices:AnimationAction[]){
    const queue=this.queues[mode];
    if(!queue.length){
      queue.push(...choices);
      for(let i=queue.length-1;i>0;i--){
        const j=Math.floor(Math.random()*(i+1));
        [queue[i],queue[j]]=[queue[j],queue[i]];
      }
      if(queue.length>1 && queue.at(-1)===this.current) queue.reverse();
    }
    return queue.pop()!;
  }

  update(dt:number,mode:Act){
    const transition=this.lastMode==='dance' && mode==='dance'
      ? Math.min(.84,this.current.getClip().duration*.4) : this.fade;
    const manual=this.manual===undefined?undefined:this.actions[this.manual];
    if(mode!=='wave') this.waved=false;
    if(mode==='wave' && !manual){
      if(this.lastMode==='wave' && this.current.time>=this.current.getClip().duration-this.fade-.1)
        this.waved=true;
      if(!this.hasWave || this.waved) mode='wait';
    }
    const elapsed=this.step?1/30:this.paused?0:dt;
    this.step=false;
    if(manual){
      if(manual!==this.current || this.restart){
        this.mixer.stopAllAction();
        this.current=manual.reset().setEffectiveTimeScale(1).play();
      }
    }else if(mode==='wait' && !this.hasIdle){
      if(this.lastMode!=='wait'){
        this.mixer.stopAllAction();
        const pose=this.actions.find(a=>a.getClip().name===this.rest?.name) ?? this.actions[0];
        this.current=pose.reset().setEffectiveTimeScale(1).play();
        pose.time=this.rest?.time ?? 0;
        this.next={play:0,sing:0,dance:0};
      }
    }else if(this.restart || this.lastMode!==mode ||
      (!this.paused && this.current.time>=Math.min(this.current.getClip().duration,mode==='dance'?8:Infinity)-transition-.02)){
      const choices=this.actions.filter(a=>this.kind(a)===mode);
      const next=this.restart?this.current:mode==='wave'?choices[0]:mode==='dance'||mode==='wait'?this.shuffled(mode,choices)
        :choices[this.next[mode]++%choices.length];
      const blend=this.lastMode!==undefined && !this.restart && next!==this.current;
      if(!blend) this.mixer.stopAllAction();
      next.reset().setEffectiveTimeScale(1).setEffectiveWeight(1).play();
      // Skip the neutral lead-in before the hand rises.
      if(mode==='wave') next.time=Math.min(this.waveStart,next.getClip().duration*.25);
      if(blend){
        // Finish a turn without wrapping the outgoing clip back to its first pose.
        if(transition>this.fade) this.current.setEffectiveTimeScale(.74);
        this.current.crossFadeTo(next,transition,false);
      }
      this.current=next;
    }
    this.restart=false;
    this.lastMode=mode;
    this.mixer.update(mode==='wait' && !this.hasIdle && !manual ? 0 : elapsed);
    return elapsed;
  }
}
