import { recordingCredits } from './recordingCredits';
import { singingIn, sungParts } from './voiceMix';
import type { SongPlayer } from '../audio/songPlayer';
import type { Chart } from '../game/chart';

export type VocalRole = 'singer' | 'singer2' | 'both' | 'dance';
type Source = Pick<SongPlayer, 'stems' | 'offset' | 'rate'>;
type Phrase = { start:number; end:number; role:VocalRole };

// Recording-specific stage casting. Do not assign an entire artist's
// catalogue (covers, guest singers and lineup changes). Keep timing separate.
const normalize=(s:string)=>s.trim().toLowerCase().replaceAll('’',"'").replace(/\s+/g,' ');
const credits=new Map<string,string>();
for(const [role,artist,...songs] of recordingCredits){
  for(const title of songs) credits.set(normalize(artist+'|'+title),role);
}
export function stageCast(artist:string,title:string,tag=''){
  const hint=tag.trim().toLowerCase();
  if(['male','female','both','duet','instrumental'].includes(hint)) return hint;
  return credits.get(normalize(artist.trim()+'|'+title.trim())) ?? '';
}

/** What the server knows about the artist (MusicBrainz): `sings` true = the band has a vocalist. */
export interface Singer { role: '' | 'male' | 'female' | 'both'; sings: boolean | null }

// Estimate register only on isolated vocals. A full mix would detect guitars too.
function pitchHz(samples: Float32Array, rate:number):number {
  const stride = Math.max(1, Math.round(rate / 8000));
  const hz = rate / stride;
  let best = .65, pitch = 0;
  for(let lag=Math.ceil(hz/650); lag<=hz/75; lag++){
    let aa=0, bb=0, ab=0;
    for(let i=0; i<200; i++){
      const a=samples[i*stride] ?? 0, b=samples[(i+lag)*stride] ?? 0;
      aa+=a*a; bb+=b*b; ab+=a*b;
    }
    const match=2*ab/(aa+bb+1e-10);
    if(match>best+.015){ best=match; pitch=hz/lag; }
    else if(best>.85 && match<best-.08) break;
  }
  return pitch;
}

function phrases(chart:Chart):Phrase[] {
  const spans=chart.vocalNotes?.length ? chart.vocalNotes : chart.lyrics ?? [];
  const result:Phrase[]=[];
  let pitches:number[]=[];
  for(const span of spans){
    const prev=result.at(-1);
    if(!prev || span.time-prev.end>1.25){
      pitches=[];
      result.push({start:span.time,end:span.end,role:result.length%2?'singer2':'singer'});
    }
    const current=result[result.length-1];
    current.end=Math.max(current.end,span.end);
    if('pitch' in span){
      pitches.push(span.pitch);
      if(pitches.length<=16){
        const sorted=[...pitches].sort((a,b)=>a-b);
        current.role=sorted[Math.floor(sorted.length/2)]>=60?'singer2':'singer';
      }
    }
  }
  return result;
}

// Without a vocal track, vocal notes and lyrics only the whole mix is left (Immigrant Song, Wishmaster).
// The mix tells when; whether anybody sings comes from the table, the tag or the server, and only a very clear
// voice is believed without them, because a lead guitar sounds much like singing.
const heardIn=new WeakMap<Source,ReturnType<typeof sungParts>>();
function mixPhrases(player:Source,sings:boolean):Phrase[]{
  if(!player.stems.length) return [];
  let heard=heardIn.get(player);
  if(!heard){heard=sungParts(singingIn(player.stems));heardIn.set(player,heard);}
  if(!sings && !heard.sure) return [];
  return heard.parts.map((p,i)=>({start:p.start*player.rate+player.offset,end:p.end*player.rate+player.offset,role:i%2?'singer2':'singer'}));
}

const BREATH=2.6;
export function vocalPlan(player:Source,chart:Chart,tag='',singer?:Singer){
  let cue=phrases(chart);
  const named=tag.trim().toLowerCase();
  const hint=named||singer?.role||'';
  if(hint==='instrumental') return ():VocalRole=>'dance';
  const fixed=hint==='female'?'singer2':hint==='male'?'singer':
    hint==='both'||hint==='duet'?'both':undefined;
  const channels=player.stems.filter(s=>/^vocals(_[0-9]+)?$/i.test(s.name))
    .flatMap(({buffer})=>Array.from({length:buffer.numberOfChannels},(_,i)=>({
      buffer,index:i,rate:buffer.sampleRate
    })));
  if(!channels.length && !cue.length) cue=mixPhrases(player,!!named||singer?.sings===true);
  // A breath between two lines is not a rest: going to the waiting clip and back within a second looks like a twitch.
  cue=cue.map((p,i)=>{
    const next=cue[i+1];
    return next && next.start-p.end<BREATH && (fixed || next.role===p.role) ? {...p,end:Math.max(p.end,next.start)} : p;
  });
  // Reuse a short window. Playback can detach arrays returned by getChannelData.
  const window=new Float32Array(4096);
  let last=-Infinity, heard=-Infinity, role:VocalRole='dance';
  // Cast once per recording. Individual high notes and backing parts should
  // not replace a performer in the middle of a verse.
  let cast:VocalRole|undefined;
  function register(channel:typeof channels[number],start:number,fallback:VocalRole){
    const votes:number[]=[];
    const count=Math.min(96,Math.ceil(channel.buffer.duration*8)||24);
    for(let i=0;i<count;i++){
      const index=i===0?start:Math.floor(i*channel.buffer.length/count);
      window.fill(0);
      channel.buffer.copyFromChannel(window,channel.index,index);
      let energy=0;
      for(let j=0;j<128;j++) energy+=window[j*13]**2;
      if(energy/128<.000025) continue;
      const hz=pitchHz(window,channel.rate);
      if(hz) votes.push(hz);
    }
    if(!votes.length) return fallback;
    votes.sort((a,b)=>a-b);
    const low=votes[Math.floor(votes.length*.25)];
    const median=votes[Math.floor(votes.length*.5)];
    return median>=260 && low>=205?'singer2':'singer';
  }
  return (time:number):VocalRole=>{
    if(time>=last && time-last<.1) return role;
    if(time<last || time-last>1){ heard=-Infinity; role='dance'; }
    last=time;
    const phrase=cue.find(p=>time>=p.start-.32 && time<=p.end+.22);
    if(!channels.length){
      role=phrase ? fixed ?? phrase.role : 'dance';
      return role;
    }
    const pos=(time-player.offset)/player.rate;
    let peak=.000025, sample:typeof channels[number]|undefined, start=0;
    // Bridge short breaths instead of cutting to a fraction of a dance step.
    const bridge=role!=='dance' && time-heard>1.25;
    const offsets=bridge ? [0,.12,.24,.36,.48,.60,.72,.84,.96,1.08,1.2] : [0,.12,.24];
    for(const channel of channels){
      for(const dt of offsets){
        const idx=Math.floor((pos+dt)*channel.rate);
        if(idx<0 || idx>=channel.buffer.length) continue;
        window.fill(0);
        channel.buffer.copyFromChannel(window,channel.index,idx);
        let energy=0;
        for(let i=0;i<128;i++) energy+=window[i*13]**2;
        if(energy/128>peak){ peak=energy/128; sample=channel; start=idx; }
      }
    }
    if(sample){
      if(role==='dance') role=cast ??= fixed ?? register(sample,start,phrase?.role ?? 'singer');
      heard=time;
    }else if(bridge) role='dance';
    return role;
  };
}

const plans=new WeakMap<Source,{key:string; plan:ReturnType<typeof vocalPlan>}>();
export function vocalAt(player:Source,chart:Chart,time:number,tag?:string,artist='',title='',singer?:Singer){
  const cast=stageCast(artist,title,tag), key=cast+'|'+(singer?.role??'')+'|'+singer?.sings;
  let known=plans.get(player);
  // The answer of the server may come after the song has started.
  if(known?.key!==key){known={key,plan:vocalPlan(player,chart,cast,singer)};plans.set(player,known);}
  return known.plan(time);
}

const starts=new WeakMap<Source,number>();
const introSamples=new Float32Array(1024);

// Only gate the intro. Once music has started, later rests do not reset the band.
export function musicStarted(player:Source,time:number){
  const pos=(time-player.offset)/player.rate;
  if(pos<0) return false;
  const start=starts.get(player);
  if(start!==undefined && pos>=start) return true;
  for(const {buffer} of player.stems){
    const from=Math.floor(pos*buffer.sampleRate);
    if(from>=buffer.length) continue;
    for(let i=0;i<buffer.numberOfChannels;i++){
      introSamples.fill(0);
      buffer.copyFromChannel(introSamples,i,from);
      for(let j=0;j<introSamples.length;j+=4){
        if(Math.abs(introSamples[j])>.002){
          starts.set(player,pos);
          return true;
        }
      }
    }
  }
  return false;
}
