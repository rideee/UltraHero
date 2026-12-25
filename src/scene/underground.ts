import './lightSkip';
import * as T from 'three';
import type { Act, Artist, Deck } from './performer';
import { BASS_BEATS, GUITAR_BEATS, BeatPerformer, type Mood } from './beatPerformer';
import { AfterSinging, BeforeSinging, HER_STYLE, HIS_STYLE, VocalPerformer } from './vocalPerformer';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { ConcertDirector, bandMarks, type ConcertCue, type Shot } from './venueCamera';
import { warmUp } from './warmUp';
import { ultraBeam } from '../game/shopLook';
import type { StageState } from './stage';
import { addHall, HALL } from './clubHall';
import { HallLamps } from './hallLamps';
import type { Graphics } from '../render/quality';
import { SCREEN_RATIO, StageScreen } from './stageScreen';
import { WallClock } from './wallClock';
import { LedTubes } from './ledTubes';
import { LENS, MovingHeads, inFront } from './movingHeads';
import { Crowd } from './crowd';
import { MODELS, PODIUM } from './crowdPlan';

const white = new T.Color(0xffffff);
const up = new T.Vector3(0,1,0);
const cyan = new T.Color(0x43deff), violet = new T.Color(0xc15aff);
const dark = 0x141923, steel = 0x738095;
const boxGeo = new T.BoxGeometry();
const roundGeo = new T.CylinderGeometry(1,1,1,20);
const ballGeo = new T.SphereGeometry(1,16,12);

// Static scenery is baked into a handful of draw calls. Moving rigs stay independent.
function buildSet(group?: T.Object3D) {
  const batches = new Map<number,T.BufferGeometry[]>();
  function put(shape:T.BufferGeometry, color:number, x:number,y:number,z:number,
    w:number,h:number,d:number, rotation = new T.Quaternion()) {
    const geo = shape.clone();
    geo.deleteAttribute('uv');
    if(!geo.index) geo.setIndex(Array.from({length:geo.attributes.position.count},(_,i)=>i));
    geo.scale(w,h,d).applyQuaternion(rotation).translate(x,y,z);
    if(!batches.has(color)) batches.set(color,[]);
    batches.get(color)!.push(geo);
  }
  function bar(color:number, a:number[], b:number[], radius:number) {
    const start=new T.Vector3(...a), end=new T.Vector3(...b);
    const mid=start.clone().lerp(end,.5), axis=end.sub(start);
    const length=axis.length();
    put(roundGeo,color,mid.x,mid.y,mid.z,radius,length,radius,new T.Quaternion().setFromUnitVectors(up,axis.normalize()));
  }
  function box(color:number,x:number,y:number,z:number,w:number,h:number,d:number) {
    put(boxGeo,color,x,y,z,w,h,d);
  }
  function ball(color:number,x:number,y:number,z:number,w:number,h:number,d:number) {
    put(ballGeo,color,x,y,z,w,h,d);
  }
  function finish() {
    if(!group) throw new Error('Missing scenery group');
    if(!(group instanceof T.Scene)){
      group.add(new T.Mesh(colored(),new T.MeshStandardMaterial({vertexColors:true,roughness:.62})));
      return;
    }
    for(const [color,parts] of batches) {
      const mat = color < 0 ? new T.MeshBasicMaterial({color:-color}) :
        new T.MeshStandardMaterial({color,roughness:color===steel?.33:.69,metalness:color===steel?.54:.06});
      group.add(new T.Mesh(mergeGeometries(parts),mat));
      parts.forEach(part=>part.dispose());
    }
  }
  function form(color:number,rows:Ring[],segments=12) {
    put(contour(rows,segments),color,0,0,0,1,1,1);
  }
  function colored() {
    const all:T.BufferGeometry[]=[];
    for(const [color,parts] of batches){
      const tint=new T.Color(color);
      for(const geo of parts){
        const rgb=new Float32Array(geo.attributes.position.count*3);
        for(let i=0;i<rgb.length;i+=3) tint.toArray(rgb,i);
        geo.setAttribute('color',new T.BufferAttribute(rgb,3));
        all.push(geo);
      }
    }
    return mergeGeometries(all);
  }
  return {box,bar,ball,finish,put,form,colored};
}

function masonry() {
  const canvas=document.createElement('canvas');
  canvas.width=canvas.height=512;
  const g=canvas.getContext('2d')!;
  g.fillStyle='#322933'; g.fillRect(0,0,512,512);
  let seed=339;
  const random=()=> (seed=seed*16807%2147483647)/2147483647;
  for(let row=0;row<16;row++) for(let col=-1;col<6;col++){
    const x=(col+(row%2)*.5)*85.333, y=row*32;
    const c=48+random()*54;
    g.fillStyle=`rgb(${c+32},${c},${c+7})`;
    g.fillRect(x+1,y+1,83,29);
    g.fillStyle='#e7bdaa38'; g.fillRect(x+2,y,81,1);
    g.fillStyle='#0a031844'; g.fillRect(x,y+28,85,3);
  }
  for(let i=0;i<43000;i++){
    g.fillStyle=random()>.5?'#07031e33':'#ffbfa810';
    g.fillRect(random()*512,random()*512,random()*5,2);
  }
  const map=new T.CanvasTexture(canvas);
  map.wrapS=map.wrapT=T.RepeatWrapping;
  map.repeat.set(12,1.55);
  map.colorSpace=T.SRGBColorSpace;
  return map;
}

function haloTexture() {
  const c=document.createElement('canvas');
  c.width=c.height=128;
  const g=c.getContext('2d')!;
  const fade=g.createRadialGradient(64,64,0,64,64,64);
  for(const [at,a] of [[0,1],[.09,.75],[.28,.26],[.6,.06],[1,0]]) fade.addColorStop(at,`rgba(255,255,255,${a})`);
  g.fillStyle=fade;g.fillRect(0,0,128,128);
  return new T.CanvasTexture(c);
}

/** A moving head on the pipe at this point, with its beam. */
function fixture(scene:T.Scene,heads:MovingHeads,x:number,pipe:number,z:number,halo:T.Texture) {
  const head=new T.Group(),lamp=heads.add(x,pipe,z),way=new T.Vector3();
  scene.add(head);
  head.position.copy(heads.pivot(lamp));
  const glow=new T.Sprite(new T.SpriteMaterial({map:halo,transparent:true,blending:T.AdditiveBlending,depthWrite:false}));
  head.add(glow);glow.position.y=-LENS-.05;glow.scale.setScalar(1.45);
  inFront(glow.material);
  const cone=new T.Mesh(new T.CylinderGeometry(.1,1.12,6,36,1,true),new T.ShaderMaterial({
    transparent:true,blending:T.AdditiveBlending,depthWrite:false,side:T.FrontSide,
    uniforms:{tint:{value:new T.Color()},level:{value:1}},
    vertexShader:`varying vec2 v; varying vec3 normalView, eye;
      void main(){
        v=uv; vec4 p=modelViewMatrix*vec4(position,1.);
        normalView=normalMatrix*normal; eye=-p.xyz;
        gl_Position=projectionMatrix*p;
      }`,
    fragmentShader:`uniform vec3 tint;uniform float level;varying vec2 v;varying vec3 normalView,eye;
      void main(){
        float rim=smoothstep(.03,.94,dot(normalize(eye),normalize(normalView)));
        float haze=pow(v.y,1.6)*rim*(.85+.15*sin(v.x*120.));
        gl_FragColor=vec4(tint,level*haze);
        #include <colorspace_fragment>
      }`
  }));
  cone.position.y=-LENS-3;
  head.add(cone);
  return (angle:number,color:T.Color,level:number)=>{
    head.rotation.set(-.31,0,angle);
    heads.aim(lamp,way.set(0,-1,0).applyQuaternion(head.quaternion),color,level);
    glow.material.color.copy(color).lerp(white,.24);
    glow.material.opacity=.67+.3*level;
    cone.material.uniforms.tint.value.copy(color);
    cone.material.uniforms.level.value=level;
  };
}

// Elliptical sections, from the bottom up. Offsets allow bent limbs and swept hair.
type Ring = [number,number,number,number?,number?];
function contour(rows:Ring[], n=12) {
  const pos:number[]=[], indices:number[]=[];
  rows.forEach(([y,w,d,x=0,z=0],r)=>{
    for(let i=0;i<n;i++){
      const a=i*Math.PI*2/n;
      pos.push(x+w*Math.cos(a),y,z+d*Math.sin(a));
      const j=r*n+i,k=r*n+(i+1)%n;
      if(r) indices.push(j-n,j,k-n,k-n,j,k);
    }
  });
  for(let i=1,end=(rows.length-1)*n;i<n-1;i++)
    indices.push(0,i,i+1,end,end+i+1,end+i);
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

type Decks=Partial<Record<Artist,Deck>>;

/** Own rig and clips (tools/drummer.py). The model is saved in the kit's space with the sticks in its hands. */
function addDrummer(decks:Decks,scene:T.Scene,model:T.Group,clips:T.AnimationClip[],kit:T.Group){
  const root=new T.Group();
  root.position.set(bandMarks.drums.x,bandMarks.drums.y,bandMarks.drums.z);
  root.rotation.y=-.22;
  const set=new T.Group();
  // The rest of the band is 2.17 m tall. Keep the drummer and the kit in the same scale.
  const scale=1.16;
  set.rotation.y=Math.PI;
  set.scale.setScalar(scale);
  set.position.set(-.12,.656*scale,.33);
  set.add(kit,model);
  root.add(set);
  // Bounds come from the standing pose.
  model.traverse(node=>{node.frustumCulled=false;});
  const mixer=new T.AnimationMixer(model);
  const deck=decks.drums=new BeatPerformer(mixer,clips.map(clip=>mixer.clipAction(clip)));
  scene.add(root);
  let last=0;
  return (time:number,beat:number,waiting:boolean,mood:Mood)=>{
    deck.update(last?T.MathUtils.clamp(time-last,0,.1):0,beat,waiting,mood);
    last=time;
  };
}

// The instrument, its strap and both hands are part of the clips, so nothing is solved here.
function addStringPlayer(decks:Decks,scene:T.Scene,model:T.Group,clips:T.AnimationClip[],role:'lead'|'rhythm'){
  const root=new T.Group(),lead=role==='lead';
  root.position.set(bandMarks[role].x,.86,bandMarks[role].z);
  root.rotation.y=lead?-.42:.4;
  model.scale.setScalar(1.14);
  root.add(model);
  model.traverse(node=>{node.frustumCulled=false;});
  scene.add(root);
  const mixer=new T.AnimationMixer(model);
  const deck=decks[role]=new BeatPerformer(mixer,clips.map(clip=>mixer.clipAction(clip)),lead?GUITAR_BEATS:BASS_BEATS,lead?1:2);
  let last=0;
  return (time:number,beat:number,waiting:boolean,mood:Mood)=>{
    deck.update(last?T.MathUtils.clamp(time-last,0,.1):0,beat,waiting,mood);
    last=time;
  };
}

// Clips and microphones from tools/vocalist.py and tools/frontman.py: feet at zero, the mic stays in the hand.
function addSinger(decks:Decks,scene:T.Scene,model:T.Group,clips:T.AnimationClip[],role:'singer'|'singer2'){
  const root=new T.Group(),mark=bandMarks[role],she=role==='singer2';
  root.position.set(mark.x,.86,mark.z);
  root.rotation.y=she?-.24:.24;
  model.scale.setScalar(she?1.06:1.14);
  root.add(model);
  model.traverse(node=>{node.frustumCulled=false;});
  scene.add(root);
  const mixer=new T.AnimationMixer(model);
  const deck=decks[role]=new VocalPerformer(mixer,clips.map(clip=>mixer.clipAction(clip)),she?HER_STYLE:HIS_STYLE);
  let last=0;
  const move=(time:number,mode:Act,beat:number,mood:Mood)=>{
    deck.update(last?T.MathUtils.clamp(time-last,0,.1):0,beat,mode,mood);
    last=time;
  };
  return {deck,move};
}

// The whole band is part of every build (assets/band/README.md).
const files=import.meta.glob<string>('../../assets/band/live/*.glb',{query:'?url',import:'default',eager:true});
const roles=['rockstar','guitarist','drummer','kit','singer','singer2','amp','clock','monitor','movinghead','barrier','sconce',...MODELS.map(m=>`crowd-${m.name}`)];

// Floor monitors at the edge of the stage, their speakers towards the musicians: x and turn.
const MONITOR_SCALE=.44;
const monitors=[[-4.05,Math.PI+.42],[-2.35,Math.PI-.3],[2.35,Math.PI+.3],[4.05,Math.PI-.42]];

const SCREEN_WIDTH=4.36;
/** The clock hangs on the back wall, above the lights left of the screen. */
const CLOCK_SCALE=1.38, CLOCK_AT=[-4.13,4.4,-4.68];

// Amplifier stacks: x, z and turn. The last pair stands in the back corners of the hall.
const AMP_SCALE=1.5, SCONCE=.31;
/** Height of the pipes on which the lamps of the stage hang. */
const PIPE=5.36;
const stacks=[-1,1].flatMap(side=>[...[6.6,7.96,10.36].map(x=>[side*x,.85,-4.32,0]),[side*18.6,HALL.floor,HALL.back-1.1,Math.PI+side*.55]]);

const WIDE_POWER=70;
export class Underground {
  assetsReady=false;
  completed=0;
  total=0;
  readonly scene=new T.Scene();
  private ready=new Set<string>();
  private director=new ConcertDirector(this.ready);
  private reduced=matchMedia('(prefers-reduced-motion: reduce)');
  readonly camera=new T.PerspectiveCamera(42,16/9,.05,60);
  private fixtures:ReturnType<typeof fixture>[]=[];
  readonly performers:Decks={};
  private beforeSinging=new BeforeSinging();
  private afterSinging=[new AfterSinging(),new AfterSinging()];
  private animateDrums?: ReturnType<typeof addDrummer>;
  private vocalists: ((time:number,mode:Act,beat:number,mood:Mood)=>void)[]=[];
  get hasVocals(){return this.vocalists.length===2;}
  private animateLead?: ReturnType<typeof addStringPlayer>;
  private animateBass?: ReturnType<typeof addStringPlayer>;
  private pools:T.Mesh<T.PlaneGeometry,T.MeshBasicMaterial>[]=[];
  private fills=[new T.PointLight(),new T.PointLight()];
  private spots:T.SpotLight[]=[];
  /** Two wide lamps instead of one for each musician: every lamp costs time on every pixel of the stage. */
  private wide:T.SpotLight[]=[];
  private options='';
  private screen=new StageScreen(SCREEN_WIDTH);
  private clock=new WallClock(1.56*CLOCK_SCALE,.34*CLOCK_SCALE);
  private crowd?: Crowd;
  private podiums:ReturnType<typeof fixture>[]=[];
  private hall=new T.Color();
  private hallLamps:HallLamps;
  private accent=new T.Color();
  private tubes:LedTubes;
  private heads=new MovingHeads();
  constructor(){
    const scene=this.scene;
    scene.background=new T.Color(0x070b15);
    scene.fog=new T.FogExp2(0x0d1021,.034);
    scene.add(new T.HemisphereLight(0xaebee8,0x23152f,.29));
    const key=new T.DirectionalLight(0xffe6c6,.18);
    key.position.set(-3,6,4);scene.add(key);
    // Focus the front truss on the performers. Soft cones keep the
    // brick wall dark and leave a warm key on faces during Ultra.
    for(const [role,mark] of Object.entries(bandMarks)){
      const drums=role==='drums';
      const spot=new T.SpotLight(0xffeadc,drums?40:54,9,drums?.36:.43,.76,2);
      spot.position.set(mark.x*.8,5.25,drums?-.48:2.85);
      spot.target.position.set(mark.x,drums?2.45:1.75,mark.z);
      this.spots.push(spot);
      scene.add(spot,spot.target);
    }
    for(const side of [-1,1]){
      const spot=new T.SpotLight(0xffeadc,WIDE_POWER,11,.62,.7,2);
      spot.position.set(side*4,5.25,2.85);
      spot.target.position.set(side*4.2,1.7,-.2);
      spot.visible=false;
      this.wide.push(spot);
      scene.add(spot,spot.target);
    }
    const brick=masonry();
    const wall=new T.Mesh(new T.PlaneGeometry(62,8),new T.MeshStandardMaterial({map:brick}));
    wall.position.set(0,3.6,-4.9);scene.add(wall);
    const {box,bar,ball,finish}=buildSet(scene);
    const halo=haloTexture();
    const sconces=addHall(scene,{box,bar,ball},brick,halo);
    this.hallLamps=new HallLamps(scene,halo,this.heads);
    this.tubes=new LedTubes(scene,box,halo);
    box(dark,0,.4,-1.56,36,.84,6.6);
    box(0x282f41,0,.835,-1.56,52,.03,6.6);
    for(let i=-16;i<=16;i++) {
      box(0x090d19,i,.852,-1.56,.013,.003,6.6);
      if (i%2===0) box(-0x455b91,i,.855,-1.72,.016,.006,5.4);
    }
    for (let i=0;i<5;i++) box(0x090d19,0,.852,1.55-i*1.35,40,.002,.013);
    for (let i=-32;i<32;i++) box(-0x9062bb,i*.49,.854,1.66,.35,.006,.029);
    box(-0x58ddff,0,.717,1.751,30,.028,.012);
    box(dark,0,6.53,0,40,.34,15);
    for(let i=-16;i<=16;i++) box(0x292c3c,i,6.22,-1,.12,.23,10);
    for(const z of [-3.6,.23]){
      for(const y of [5.36,5.75]) bar(steel,[-16,y,z],[16,y,z],.042);
      for(let i=-40;i<40;i++) bar(steel,[i*.4,i%2?5.36:5.75,z],[(i+1)*.4,i%2?5.75:5.36,z],.024);
    }
    for (const side of [-1,1]){
      const light=this.fills[+(side>0)];
      if(side>0) light.position.set(6.32,3.98,-.52);
      else light.position.set(side*5.4,2.6,-1.1);
      light.distance=7;scene.add(light);
      // The legs stand under the rear truss, in the gaps between the amplifiers.
      for(const u of [2.3,5.35,8.9,12.67]){
        const x=u*side, z=-3.6;
        for(const dx of [-.18,.18]) bar(steel,[x+dx,.85,z],[x+dx,5.74,z],.042);
        for(let i=0;i<12;i++){
          const dx=i%2?.18:-.18;
          bar(steel,[x+dx,.85+i*.4,z],[x-dx,1.25+i*.4,z],.022);
        }
        box(side>0?-0xbc63ff:-0x41d8ff,x+.24*side,3.08,z,.022,4.35,.03);
      }
      // Pipe of the outer lamps, hung from the ceiling.
      bar(steel,[side*4.3,PIPE,-1.42],[side*10.7,PIPE,-1.42],.042);
      for(const x of [4.5,7.4,10.4]) bar(steel,[side*x,PIPE,-1.42],[side*x,6.36,-1.42],.024);
      // Suspended light strips behind the last amplifier extend past the ultrawide frame.
      for(let j=4;j<20;j++){
        const x=side*(9.7+j*.55);
        box(dark,x,3.15,-3.9,.26,4.35,.17);
        const h=1.5+1.6*Math.abs(Math.sin(j*.36));
        box(j%4===0?-0x4470ac:-0x76397f,x,3.16,-3.79,.038,h,.03);
      }
    }
    {
      const {x,y,z}=bandMarks.drums;
      const front=z+1.41, rise=(y-.85)/4;
      const deck=(cx:number,edge:number,top:number,w:number,d:number)=>{
        const h=top-.85;
        box(dark,cx,.85+h/2,edge-d/2,w,h-.04,d);
        box(0x33394d,cx,top-.024,edge-d/2,w,.048,d);
        box(steel,cx,top-.054,edge+.003,w,.018,.012);
        box(-0x7ab5d9,cx,top-.084,edge+.005,w-.09,.009,.012);
      };
      deck(x,front,y,2.92,2.43);
      for(let i=1;i<=3;i++) deck(x+.91,front+i*.32,y-i*rise,.94,.32);
    }
    box(dark,0,3.21,-4.65,4.72,3.74,.14);
    finish();
    // Count files once, including optional instruments. A failed transfer must
    // settle without inserting a late model after the first visible frame.
    this.total=roles.length;
    const track=async<A>(url:string,request:Promise<A>)=>{
      try { return await request; }
      catch(error){ console.warn('Stage asset',url,error); }
      finally { this.completed++; }
    };
    this.screen.mesh.position.set(0,4.93-SCREEN_WIDTH/SCREEN_RATIO/2,-4.57);scene.add(this.screen.mesh);
    for(const side of [-1,1]){
      const pool=new T.Mesh(new T.PlaneGeometry(5.2,3.1),new T.MeshBasicMaterial({
        map:halo,transparent:true,opacity:.35,depthWrite:false,blending:T.AdditiveBlending
      }));
      pool.rotation.x=-Math.PI*.5;pool.position.set(side*4.8,.87,-.04);
      this.pools.push(pool); scene.add(pool);
    }
    for(const x of [-10,-8,-6,-4.8,-3.3,-1.5,1.5,3.3,4.8,6,8,10])
      this.fixtures.push(fixture(scene,this.heads,x,PIPE,Math.abs(x)>4?-1.42:.23,halo));
    // The lamps are tilted, so they hang a little in front of the podiums.
    for(const x of [-PODIUM.x,PODIUM.x]) this.podiums.push(fixture(scene,this.heads,x,HALL.top,PODIUM.z-1.62,halo));

    const loader=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
    const models=roles.map(role=>{
      const url=files[`../../assets/band/live/${role}.glb`];
      return track(url,loader.loadAsync(url));
    });
    Promise.all(models).then(assets=>{
      const asset=(name:string)=>assets[roles.indexOf(name)];
      const player=asset('rockstar');
      const drummer=asset('drummer'),kit=asset('kit');
      const guitarist=asset('guitarist');
      const singer=asset('singer'),singer2=asset('singer2');
      /** The same thing in many places (x, y, z, turn): one draw call. */
      const many=(name:string,places:number[][],size:T.Vector3)=>{
        const model=asset(name)?.scene, part=model?.getObjectByProperty('isMesh',true) as T.Mesh<T.BufferGeometry,T.MeshStandardMaterial>|undefined;
        if(!model || !part) return;
        model.updateMatrixWorld(true);
        const row=new T.InstancedMesh(part.geometry,part.material,places.length);
        places.forEach(([x,y,z,turn],i)=>row.setMatrixAt(i,new T.Matrix4().compose(new T.Vector3(x,y,z),
          new T.Quaternion().setFromAxisAngle(up,turn),size).multiply(part.matrixWorld)));
        scene.add(row);
        return part.material;
      };
      const even=(size:number)=>new T.Vector3().setScalar(size);
      many('amp',stacks,even(AMP_SCALE));
      many('monitor',monitors.map(([x,turn])=>[x,.85,1.3,turn]),even(MONITOR_SCALE));
      // Twenty sections side by side, 1.1 high; the plate lies on the side of the audience.
      const rail=many('barrier',Array.from({length:20},(_,i)=>[-12.35+i*1.3,0,HALL.barrier,0]),new T.Vector3(1.3/1.905,1.1/1.606,.62));
      if(rail){ rail.emissive.setRGB(.012,.013,.018); rail.emissiveMap=rail.map; }
      const shade=many('sconce',sconces.map(([x,z,turn])=>[x+Math.sin(turn)*.18,3.02-.951*SCONCE,z+Math.cos(turn)*.18,turn]),even(SCONCE));
      if(shade){
        // The picture itself says what shines: only the frosted glass is bright.
        shade.emissive.set(0xffa95c).multiplyScalar(1.5);
        shade.emissiveMap=shade.map;
      }
      const lamps=asset('movinghead');
      if(lamps) this.heads.build(scene,lamps);
      // Their own colours glow a little: hardly any light reaches these places.
      const own=(name:string,glow:number)=>{
        const thing=asset(name)?.scene;
        thing?.traverse(node=>{
          if(!(node instanceof T.Mesh)) return;
          const mat=node.material as T.MeshStandardMaterial;
          mat.emissive.setScalar(glow);
          mat.emissiveMap=mat.map;
        });
        return thing;
      };
      const wallClock=own('clock',.85);
      if(wallClock){
        const [x,y,z]=CLOCK_AT;
        wallClock.scale.setScalar(CLOCK_SCALE);
        wallClock.position.set(x,y-.255*CLOCK_SCALE,z);
        this.clock.mesh.position.set(x,y,z+.124*CLOCK_SCALE);
        scene.add(wallClock,this.clock.mesh);
      }
      this.crowd=new Crowd(scene,MODELS.map(m=>asset(`crowd-${m.name}`)));
      // FBX defaults differ by exporter, including a metallic singer and
      // doubled specular tint. Preserve authored roughness and normal maps.
      for(const actor of [player,guitarist,drummer,singer,singer2]){
        actor?.scene.traverse(node=>{
          if(!(node instanceof T.SkinnedMesh)) return;
          for(const mat of Array.isArray(node.material)?node.material:[node.material]){
            if(!(mat instanceof T.MeshStandardMaterial)) continue;
            if((actor===singer || actor===singer2) && mat.map){
              // The lamps hang above: without light from below the nose, lips
              // and chin had pure black patches that changed with every nod.
              mat.emissive.set(0xffffff);
              mat.emissiveMap=mat.map;
              mat.emissiveIntensity=.11;
            }
            // Keep the packed occlusion, roughness and metalness of the newer models.
            if(mat.name==='VocalistBustier' || mat.name==='GothicBassist') continue;
            mat.metalness=0;
            mat.roughness=mat.roughnessMap?1:.65;
            if(mat instanceof T.MeshPhysicalMaterial){
              mat.specularColor.set(0xffffff);
              mat.specularIntensity=1;
            }
          }
        });
      }
      if(singer && singer2){
        const him=addSinger(this.performers,scene,singer.scene,singer.animations,'singer');
        const her=addSinger(this.performers,scene,singer2.scene,singer2.animations,'singer2');
        him.deck.partner=her.deck;
        her.deck.partner=him.deck;
        this.vocalists=[him.move,her.move];
        this.ready.add('singer');
        this.ready.add('singer2');
      }
      if(guitarist){
        this.animateLead=addStringPlayer(this.performers,scene,guitarist.scene,guitarist.animations,'lead');
        this.ready.add('lead');
      }
      if(player){
        this.animateBass=addStringPlayer(this.performers,scene,player.scene,player.animations,'rhythm');
        this.ready.add('bass');
        this.ready.add('rhythm');
      }
      if(drummer && kit){
        this.animateDrums=addDrummer(this.performers,scene,drummer.scene,drummer.animations,kit.scene);
        this.ready.add('drums');
      }
    }).catch(error=>console.error('Stage models',error))
      .finally(()=>{this.assetsReady=true;});
  }

  /** Options of the picture on this computer. True when the stage has to go to the graphics card again (`warm`). */
  configure({crowd,dancers,backShots,stageLights}:Graphics):boolean {
    this.director.backShots=backShots;
    const options=[crowd,dancers,stageLights,!!this.crowd].join();
    if(options===this.options) return false;
    this.options=options;
    this.crowd?.invite(crowd,dancers);
    const few=stageLights==='few', other=this.wide[0].visible!==few;
    for(const spot of this.wide) spot.visible=few;
    for(const spot of this.spots) spot.visible=!few;
    return other;
  }

  /** Everything goes to the graphics card before the song, seen from the front and from behind the band. */
  warm(gl:T.WebGLRenderer,width:number,height:number) {
    const {camera,director}=this;
    warmUp(gl,this.scene,(function*(){
      for(const shot of ['back','backSide','drums','wide'] as const){
        director.frame(camera,0,0,width,height,{playing:false,seconds:0},shot);
        yield camera;
      }
    })());
  }

  /** Holds one shot (the performance test); nothing gives the cuts back. */
  hold(shot?:Shot):void { this.director.only=shot; }
  /** Curvature of the monitor in millimetres, 0 = flat. */
  set curve(radius:number) { this.director.curve=radius; }
  get shot():Shot { return this.director.now; }
  /** How the picture of the last shot is bent on a wide screen. */
  get lens():readonly number[] { return this.director.lens; }

  update(time:number,state:StageState,width:number,height:number,cue?:ConcertCue,view:T.Camera=this.camera) {
    const {camera,accent}=this;
    const {beat,energy,ultra}=state;
    const live=cue && !this.reduced.matches && this.ready.has('rhythm');
    this.director.frame(camera,time,beat,width,height,live?cue:{playing:false,seconds:0});
    accent.setRGB(...ultraBeam(state.ultraLook,time*1000),T.SRGBColorSpace);
    const hit=state.calm ? .25 : Math.exp(-5*(beat-Math.floor(beat)));
    const color=(i:number)=>ultra?accent:i%2?cyan:violet;
    this.spots.forEach((spot,i)=>{
      spot.color.set(0xffeadc).lerp(accent,ultra?.46:0);
      spot.target.position.x=spot.position.x/.8+.16*Math.sin(time*.7+i);
    });
    for(const spot of this.wide) spot.color.copy(this.spots[0].color);
    const sweep=(i:number)=>.48*Math.sin(.63*time+i*1.83);
    this.fills.forEach((light,i)=>{
      // Project each outer beam onto the deck instead of leaving the glow
      // at a fixed point while the lamp swings away.
      const lamp=i?8:3, angle=sweep(lamp);
      this.pools[i].position.x=(i?4.8:-4.8)+4.32*Math.tan(angle)/Math.cos(.31);
      this.pools[i].material.color.copy(color(lamp));
      this.pools[i].material.opacity=.18+hit*.12;
      light.color.copy(color(lamp)).lerp(white,ultra?.08:.36);
      light.intensity=12+energy*7+hit*5+(ultra?16:0);
    });
    this.fixtures.forEach((set,i)=>set(sweep(i),color(i),.48+hit*.18+(ultra?.23:0)));
    const waiting=cue?.waiting ?? false;
    const mood={energy,ultra,solo:Boolean(cue?.solo)};
    this.screen.show(cue?.song,state.calm?0:beat,waiting?.12:.34+energy*.5+(ultra?.25:0),accent);
    this.clock.show();
    this.podiums.forEach((set,i)=>set(0,ultra?accent:i?violet:cyan,.2+hit*.08+(ultra?.12:0)));
    // The hall sees the lamps of the stage: the two colours in turns, in Ultra the bought one.
    this.hall.copy(cyan).lerp(violet,.5+.5*Math.sin(time*.45)).lerp(white,.25);
    if(ultra) this.hall.copy(accent).multiplyScalar(1.25);
    const resting=waiting || Boolean(cue?.farewell && !cue.playing);
    this.hallLamps.update(time,resting?.3:.55+.3*energy+(ultra?.25:0),hit,color,view);
    this.heads.update();
    this.crowd?.update(time,beat,resting,mood,this.hall,this.hallLamps.light,view);
    this.animateBass?.(time,beat,resting,mood);
    this.animateLead?.(time,beat,resting,mood);
    this.animateDrums?.(time,beat,resting,mood);
    if(this.hasVocals){
      // In free camera mode demonstrate the roles without loading a song.
      const vocal=cue ? cue.vocal : (['singer','dance','singer2','both'] as const)[Math.floor(beat/16)%4];
      const intro=cue ? this.beforeSinging.next(!!vocal && vocal!=='dance',cue.seconds,waiting) : 'free';
      const feeling={...mood,calm:intro==='calm'};
      (['singer','singer2'] as const).forEach((role,i)=>{
        const act=cue?.farewell?'wave':intro==='wait'?'wait':vocal===role || vocal==='both'?'sing':'dance';
        this.vocalists[i](time,this.afterSinging[i].next(act,time),beat,feeling);
      });
    }
    this.tubes.update(state.calm?beat/8:beat,energy,hit,k=>ultra?accent:k%6<3?cyan:violet);
  }
}
