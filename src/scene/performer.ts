export type Act = 'play' | 'sing' | 'dance' | 'wait' | 'wave';
/** From left to right on the stage, as numbered in the free camera. */
export const cast = ['rhythm','singer','singer2','drums','lead'] as const;
export type Artist = typeof cast[number];

/** What the free camera panel needs from a performer. */
export interface Deck {
  readonly status: {kind:Act; index:number; count:number; manual:boolean; paused:boolean; time:number; duration:number};
  control(code:string):void;
  reset():void;
}
