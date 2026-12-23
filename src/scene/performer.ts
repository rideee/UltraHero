export type Act = 'play' | 'sing' | 'dance' | 'wait' | 'wave';
export const cast = ['rhythm','singer2','singer','drums','lead'] as const;
export type Artist = typeof cast[number];

/** What the free camera panel needs from a performer. */
export interface Deck {
  readonly status: {kind:Act; index:number; count:number; manual:boolean; paused:boolean; time:number; duration:number};
  control(code:string):void;
  reset():void;
}
