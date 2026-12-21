import type { AnimationAction, AnimationMixer } from 'three';

export type Act = 'play' | 'sing' | 'dance' | 'wait';
export const cast = ['rhythm','singer2','singer','drums','lead'] as const;
export type Artist = typeof cast[number];

export class Performer {
  private current: AnimationAction;
  private lastMode?: Act;
  private next = { play:0, sing:0, dance:0 };
  private dances: AnimationAction[]=[];
  private manual?: number;
  private step = false;
  private restart = false;
  paused = false;

  constructor(private mixer:AnimationMixer, private actions:AnimationAction[],
              private fade:number, private rest?:{name:string; time:number}) {
    this.current=actions[0];
  }

  private kind(a:AnimationAction):Exclude<Act,'wait'>{
    const name=a.getClip().name;
    return name.startsWith('sing')?'sing':name.startsWith('dance')?'dance':'play';
  }

  get status(){
    const a=this.current;
    const group=this.actions.filter(c=>this.kind(c)===this.kind(a));
    return {kind:this.kind(a), index:group.indexOf(a)+1, count:group.length,
      manual:this.manual!==undefined, paused:this.paused, time:a.time, duration:a.getClip().duration};
  }

  reset(){
    this.manual=undefined;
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

  private nextDance(choices:AnimationAction[]){
    if(!this.dances.length){
      this.dances=choices.slice();
      for(let i=this.dances.length-1;i>0;i--){
        const j=Math.floor(Math.random()*(i+1));
        [this.dances[i],this.dances[j]]=[this.dances[j],this.dances[i]];
      }
      if(this.dances.length>1 && this.dances.at(-1)===this.current) this.dances.reverse();
    }
    return this.dances.pop()!;
  }

  update(dt:number,mode:Act){
    const manual=this.manual===undefined?undefined:this.actions[this.manual];
    const elapsed=this.step?1/30:this.paused?0:dt;
    this.step=false;
    if(manual){
      if(manual!==this.current || this.restart){
        this.mixer.stopAllAction();
        this.current=manual.reset().play();
      }
    }else if(mode==='wait'){
      if(this.lastMode!=='wait'){
        this.mixer.stopAllAction();
        const pose=this.actions.find(a=>a.getClip().name===this.rest?.name) ?? this.actions[0];
        this.current=pose.reset().play();
        pose.time=this.rest?.time ?? 0;
        this.next={play:0,sing:0,dance:0};
      }
    }else if(this.restart || this.lastMode!==mode ||
      (!this.paused && this.current.time>=Math.min(this.current.getClip().duration,mode==='dance'?8:Infinity)-this.fade-.02)){
      const choices=this.actions.filter(a=>this.kind(a)===mode);
      const next=this.restart?this.current:mode==='dance'?this.nextDance(choices)
        :choices[this.next[mode]++%choices.length];
      const blend=this.lastMode!==undefined && !this.restart && next!==this.current;
      if(!blend) this.mixer.stopAllAction();
      next.reset().setEffectiveWeight(1).play();
      if(blend) this.current.crossFadeTo(next,this.fade,false);
      this.current=next;
    }
    this.restart=false;
    this.lastMode=mode;
    this.mixer.update(mode==='wait' && !manual ? 0 : elapsed);
    return elapsed;
  }
}
