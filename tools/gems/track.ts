import '@fontsource/exo-2/latin-ext-500.css';
import '@fontsource/exo-2/latin-500.css';
import '@fontsource/jersey-10/latin-400.css';
import * as T from 'three';
import { lightKey, approachWhammy, loadGems, lightGems, model, shine, sustain, palette } from '../../src/scene/gemAssets';
import { verticalFovFor } from '../../src/render/viewport';
import { ULTRA_DEFAULT, ULTRA_LOOKS, ultraBeam, ultraAt, SPARK_LOOKS, sparkLook, TRACK_LOOKS } from '../../src/game/shopLook';
import { TrackSurface, rawLaneX, HALF, NEAR_Z, FAR_Z, beatLine } from '../../src/scene/trackSurface';
import { HitSparks } from '../../src/scene/hitSparks';
import { t as translate, setLanguage, type Key } from '../../src/i18n';

const $ = <E extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as E;
const seek = $<HTMLInputElement>('seek'), speed = $<HTMLSelectElement>('speed');
const theme = $<HTMLSelectElement>('theme');
const sparkSelect = $<HTMLSelectElement>('sparks');
const trackSelect = $<HTMLSelectElement>('track');
setLanguage('pl');
for (const id of Object.keys(TRACK_LOOKS)) {
  trackSelect.add(new Option('Tor · '+translate(('shop.'+id) as Key),id));
}
let equippedTrack = 'default';
for (const id of Object.keys(SPARK_LOOKS)) {
  sparkSelect.add(new Option('Iskry · '+translate(('shop.'+id) as Key),id));
}
let equippedSparks = 'default';
const themes = {default: ULTRA_DEFAULT, ...ULTRA_LOOKS} as Record<string,typeof ULTRA_DEFAULT>;
for(const id of Object.keys(themes)) theme.add(new Option('Ultra · '+(id==='default'?'niebieski':id.slice(5)),id));
let equipped = ULTRA_DEFAULT;
const channel = new BroadcastChannel('uh-preview-ultra');
channel.onmessage = ({data})=>{
  if(!data?.theme) return;
  if ('track' in data) equippedTrack = Object.hasOwn(TRACK_LOOKS,data.track) ? data.track : 'default';
  if ('sparks' in data) equippedSparks = Object.hasOwn(SPARK_LOOKS,data.sparks) ? data.sparks : 'default';
  equipped = Object.values(themes).find(u=>u.fill===data.theme.fill && u.light===data.theme.light) ?? ULTRA_DEFAULT;
};
channel.postMessage('request');
const scene = new T.Scene(), camera = new T.PerspectiveCamera(45, 1, .05, 32);
camera.position.set(0, 1.8, 3);
camera.lookAt(0, 0, -3.5);
scene.fog = new T.Fog(0x282949, 8.5, 13);
const renderer = new T.WebGLRenderer({ antialias:true, alpha:true });
const sparks = new HitSparks();
sparks.points.renderOrder=3;
scene.add(sparks.points);
document.body.append(renderer.domElement);
function resize() {
  renderer.setPixelRatio(Math.min(2, devicePixelRatio));
  renderer.setSize(innerWidth, innerHeight);
  sparks.setPixelScale(renderer.getPixelRatio()*Math.min(innerWidth/640,innerHeight/360));
  camera.aspect = innerWidth/innerHeight;
  camera.fov = verticalFovFor(45, innerWidth, innerHeight);
  camera.updateProjectionMatrix();
}
window.addEventListener('resize',resize);
resize();
lightGems(scene,renderer);

function strip(x:number, y:number, z:number, w:number, d:number, color:number) {
  const mesh = new T.Mesh(new T.PlaneGeometry(w,d),new T.MeshBasicMaterial({color}));
  mesh.rotation.x = -Math.PI/2;
  mesh.position.set(x,y,z);
  scene.add(mesh);
  return mesh;
}
const surface = new TrackSurface(scene);
const apron = new T.Mesh(new T.PlaneGeometry(HALF*2+.2,2),surface.deck);
apron.rotation.x = -Math.PI/2;
apron.position.z = NEAR_Z+1;
scene.add(apron);
const combo = document.querySelector<HTMLSelectElement>('#combo')!;
const activeUltra = ()=>enabled('power') ? themes[theme.value]??equipped : null;
function updateTrack(time:number){
  const id=trackSelect.value||equippedTrack;
  if(surface.preset!==id) surface.setLook({track:id});
  surface.update(time,5,activeUltra(),false,performance.now(),Number(combo.value),Math.max(0,1-time%.5/.12));
  document.body.dataset.charge=String(surface.deck.uniforms.charge.value);
  document.body.dataset.track=id;
  document.body.dataset.scroll=String(surface.deck.uniforms.scroll.value);
}
strip(0,.004,0,2.5,.018,0xfdeabe);
const beats = Array.from({length:10},(_,i)=>{
  const line=beatLine(scene);
  line.material.uniforms.strong.value=i%2 ? 0 : 1;
  return line;
});
const pos = (lane:number)=>lane===5?0:rawLaneX(lane);

const duration = 24;
let t = 0, running = true;
const enabled = (id:string)=>$(id).getAttribute('aria-pressed')==='true';
for(const id of ['wave','hit','power']) $(id).onclick=()=>$(id).setAttribute('aria-pressed',String(!enabled(id)));
function play(on:boolean) {
  running=on;
  $('play').textContent=on?'Pauza':'Odtwórz';
}
$('play').onclick=()=>play(!running);
$('sample').onclick=()=>{
  $('hit').setAttribute('aria-pressed','true');
  play(false);
  t=21.43;
};
seek.oninput=()=>{ play(false); t=Number(seek.value); };
window.addEventListener('keydown',e=>{
  if(e.code==='Space' && !e.repeat){e.preventDefault();play(!running);}
  if(e.code==='ArrowLeft'||e.code==='ArrowRight'){
    e.preventDefault(); play(false); t=(t+duration+(e.code==='ArrowLeft'?-.025:.025))%duration;
  }
});

async function start(){
  await loadGems();
  const keys = palette.slice(0,5).map((_,lane)=>model(scene,'FRET',lane).getObjectByName('Press')!);
  const rows = ['STRUM','HOPO','TAP'];
  const notes: {at:number; lane:number; label:string; len:number; ultra:boolean; glow?:ReturnType<typeof shine>; gem:T.Object3D; tail?:ReturnType<typeof sustain>}[]=[];
  function add(at:number,lane:number,kind:number,ultra=false,len=0){
    const id = (ultra?'Ultra_':'')+(lane===5?'Open_':'')+rows[kind];
    const gem = model(scene,id,lane);
    notes.push({at,lane,label:id.replaceAll('_',' ').toUpperCase(),len,gem,ultra,
      glow:kind===1?shine(gem,lane===5):undefined,tail:len?sustain(scene,lane):undefined});
  }
  // Every shape and lane appears once, followed by a chord and a deliberately dropped hold.
  for(let block=0;block<6;block++) for(let i=0;i<5;i++)
    add(.25+block*2.5+i*.38,block%2?4-i:i,block%3,block>=3,i===0?1.42:0);
  for(let i=0;i<6;i++) add(15.25+i,5,i%3,i>=3,i%3===0?.73:0);
  for(const lane of [0,2,4]) add(21.3,lane,0,false,1.98);
  // Replay only the last half-second after a seek or a preset change.
  let wave=0, prev=performance.now(), lastTime=-1, lastPreset='', lastPower:ReturnType<typeof activeUltra>=null;
  const sparkTint=new T.Color();
  function updateSparks(auto:boolean){
    const preset=auto?(sparkSelect.value||equippedSparks):'off';
    const power=activeUltra();
    const rebuild=preset!==lastPreset || power!==lastPower || t<lastTime || t-lastTime>.16;
    if(rebuild){
      sparks.update(1,t);
      sparks.setStyle(sparkLook({sparks:preset}));
      lastPreset=preset;
      lastPower=power;
      lastTime=t-.5;
    }
    if(auto && t>lastTime){
      let cursor=lastTime;
      function advance(end:number){
        while(cursor<end){
          const step=Math.min(end-cursor,1/60);
          cursor+=step;
          sparks.update(step,cursor);
        }
      }
      for(const {at,lane} of notes){
        if(at<=lastTime || at>t) continue;
        advance(at);
        const colorAt = sparks.usesFlame ? ultraBeam : ultraAt;
        const tint=power?sparkTint.setRGB(...colorAt(power,at*1000),T.SRGBColorSpace):undefined;
        for(let i=0;i<5;i++) if(i===lane||lane===5) sparks.burst(pos(i),palette[i],true,tint);
      }
      advance(t);
      if(notes.some(n=>n.at===t)) sparks.update(.00001,t);
    }
    lastTime=t;
    document.body.dataset.sparks=preset;
    document.body.dataset.particles=String(sparks.count);
  }
  renderer.setAnimationLoop(now=>{
    if(running) t=(t+Math.max(0,Math.min(.1,(now-prev)/1000))*Number(speed.value))%duration;
    wave=approachWhammy(wave,+enabled('wave'),(now-prev)/1000);
    prev=now;
    seek.value=String(t);
    $('time').textContent=t.toFixed(1).replace('.',',')+' / 24 s';
    const auto=enabled('hit');
    updateTrack(t);
    updateSparks(auto);
    let nearest=Infinity, label='', detail='';
    keys.forEach((key,i)=>lightKey(key,new T.Color(palette[i]),false,0));
    beats.forEach((b,i)=>{
      b.position.z=1-((1+i*1.25-t*5+125)%12.5);
      b.visible=b.position.z>=FAR_Z && b.position.z<=NEAR_Z;
    });
    const ultraColor=ultraBeam(themes[theme.value]??equipped,t*1000);
    for(const {at,lane,len,gem,tail,label:name,ultra,glow} of notes){
      const dt=(t-at+duration+3)%duration-3;
      const drop=at===21.3 && lane===2 && dt>.85;
      const held=auto && dt>=0 && dt<len && !drop;
      const z=5*dt;
      gem.visible=z>=-10 && (auto?dt<0:z<2.1);
      if(gem.visible){
        gem.position.z=z;
        if(ultra && lane!==5) gem.rotation.y=dt*.78;
        glow?.(t+at);
      }
      if(auto && !drop && dt>=0 && dt<len+.14){
        const press=Math.min(1,(len+.14-dt)/.09);
        keys.forEach((key,i)=>{if(i===lane||lane===5) lightKey(key,new T.Color(palette[i]),press>0,Math.max(0,1-dt/.15),held && lane!==5);});
      }
      const distance=held?0:Math.abs(dt);
      if(distance<nearest){
        nearest=distance;
        label=at===21.3?'AKORD':name;
        detail=!auto && dt>=0?'Pudło':at===21.3?(dt>.85?'Zerwanie środka':'Sustain'):len?'Sustain':'';
      }
      if(!tail) continue;
      // Misses keep the entire tail attached. Released tails depart from the release point.
      const head=!auto?z:drop?z-.85*5:Math.min(0,z);
      const lengthZ=Math.min(10+head,len*5+head-z);
      tail.mesh.visible=lengthZ>.001;
      if(!tail.mesh.visible) continue;
      tail.mesh.position.z=tail.uniform.headZ.value=head;
      const u=tail.uniform;
      u.lengthZ.value=lengthZ; u.clock.value=t;
      u.held.value=+held; u.wave.value=held?wave:0; u.broken.value=+(dt>=0&&!held);
      if(ultra && u.wave.value) u.tint.value.setRGB(...ultraColor,T.SRGBColorSpace);
      else u.tint.value.setHex(palette[lane]);
      if(ultra && held) document.body.dataset.whammyColor=u.tint.value.getHexString();
    }
    keys.forEach((key,i)=>sparks.followKey(pos(i),key));
    $('kind').textContent=label;
    $('detail').textContent=detail;
    renderer.render(scene,camera);
    document.body.dataset.ready='true';
  });
}
start().catch(e=>{ $('kind').textContent='Błąd GLB'; $('detail').textContent=String(e); console.error(e); });
