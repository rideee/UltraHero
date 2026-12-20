import { PerformerClock } from './performerClock';
import * as T from 'three';
import { clone } from 'three/addons/utils/SkeletonUtils.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import female from '../../assets/stage/female.glb?url';
import male from '../../assets/stage/male.glb?url';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { ConcertDirector, bandMarks, dancerMark, type ConcertCue } from './venueCamera';
import { ultraBeam } from '../game/shopLook';
import type { StageState } from './stage';
import logoUrl from '../../assets/ui/neon.webp';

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

function fixture(scene:T.Scene,x:number,y:number,z:number,halo:T.Texture) {
  const head=new T.Group();
  scene.add(head);
  head.position.set(x,y,z);
  const lens=new T.Mesh(new T.CylinderGeometry(.13,.14,.25,18),new T.MeshStandardMaterial({color:dark}));
  head.add(lens);
  const glow=new T.Sprite(new T.SpriteMaterial({map:halo,transparent:true,blending:T.AdditiveBlending,depthWrite:false}));
  head.add(glow);glow.position.y=-.19;glow.scale.setScalar(1.65);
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
  cone.position.y=-3.13;
  head.add(cone);
  return (angle:number,color:T.Color,level:number)=>{
    head.rotation.set(-.31,0,angle);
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

const localBand = import.meta.env.MODE === 'stage';
const roles:string[] = import.meta.env.STAGE_ROLES ?? [];
const quartet = roles.includes('prs');
const localDrums = roles.includes('drums');

// Claire's CC hair cards and lash masks need cutouts. The underlying eye
// already has an iris, so keep the separate corneal shell transparent.
function prepareClaire(root:T.Object3D){
  root.traverse(o=>{
    if(!(o instanceof T.SkinnedMesh)) return;
    const mat=o.material as T.MeshStandardMaterial;
    if(mat.name.includes('Cornea')) o.visible=false;
    if(/Hair|Scalp|Eyelash|Camisole|Jeans/.test(mat.name)){
      mat.transparent=false;
      mat.alphaTest=/Hair|Scalp/.test(mat.name) ? .18 : .4;
      mat.side=T.DoubleSide;
      mat.depthWrite=true;
    }
  });
}

// Project prints in the bind pose, so the ink follows the animated mesh.
function wardrobe(root:T.Object3D){
  root.updateMatrixWorld(true);
  root.traverse(o=>{
    if(!(o instanceof T.SkinnedMesh)) return;
    const mat=o.material as T.MeshStandardMaterial;
    const beard=mat.name==='Head_map';
    if(!beard && mat.name!=='StageShirt' && mat.name!=='StageSkin') return;
    if(mat.name==='StageSkin' && o.name!=='Body') return;

    const shirt=mat.name==='StageShirt';
    const print=shirt && !mat.map;
    const geo=o.geometry;
    const pos=geo.getAttribute('position');
    const local=new T.BufferAttribute(new Float32Array(pos.count*3),3);
    const v=new T.Vector3();
    for(let i=0;i<pos.count;i++){
      v.fromBufferAttribute(pos,i);
      local.setXYZ(i,v.x,v.y,v.z);
    }
    geo.setAttribute('stagePoint',local);
    if(print){
      const canvas=document.createElement('canvas');
      canvas.width=canvas.height=512;
      const ctx=canvas.getContext('2d')!;
      ctx.fillStyle='#151522';ctx.fillRect(0,0,512,512);
      ctx.translate(256,256);ctx.transform(1,-.06,-.12,1,0,0);
      ctx.font='1000 130px Arial';ctx.textAlign='center';
      ctx.fillStyle='#f9ffff';ctx.fillText('ULTRA',0,-2,445);
      ctx.fillStyle='#66e6ff';ctx.fillText('HERO',0,107,435);
      mat.map=new T.CanvasTexture(canvas);mat.map.colorSpace=T.SRGBColorSpace;
      mat.color.set(0xffffff);
      const uv=geo.getAttribute('uv');
      for(let i=0;i<pos.count;i++)
        uv.setXY(i,.5+local.getX(i)/.35,.5+(local.getY(i)-1.31)/.35);
      return;
    }
    const ink=beard?
      'vec2 q=vec2(abs(stage.x+.015),stage.y-1.583);float grain=fract(sin(dot(floor(stage.xy*840.),vec2(12.99,78.23)))*43758.54);float edge=.013+.49*q.x; float mask=smoothstep(.02,.04,stage.z)*(1.-smoothstep(edge-.012,edge+.004,q.y))*smoothstep(-.07,-.038,q.y);diffuseColor.rgb*=mix(1.,.25+.36*grain,mask);':
      shirt?
      'diffuseColor.rgb*=stage.y>.91?vec3(.022,.023,.032):vec3(.19,.21,.26);':
      'float x=abs(stage.x); if(x>.35 && x<.69){float a=atan(stage.z+.06,stage.y-1.42);float line=abs(sin(x*49.+1.8*sin(a*3.+x*14.)));if(line<.6 || abs(x-.65)<.023 || abs(x-.38)<.014) diffuseColor.rgb*=vec3(.08,.11,.17);}';
    mat.customProgramCacheKey=()=>ink;
    mat.onBeforeCompile=shader=>{
      shader.vertexShader='attribute vec3 stagePoint; varying vec3 stage;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nstage=stagePoint;');
      shader.fragmentShader='varying vec3 stage;\n'+shader.fragmentShader.replace('#include <map_fragment>','#include <map_fragment>\n'+ink);
    };
  });
}

// Map the optional pack to the joints used by our animation code.
function stageBones(root:T.Object3D) {
  const names:Record<string,string>={
    pelvis:'pelvis', spine_01:'stomach_lower', spine_02:'stomach_upper', spine_03:'chest',
    neck_01:'neck', Head:'head',
  };
  for(const s of ['l','r']){
    for(const [key,value] of Object.entries({thigh:'thigh',calf:'knee',foot:'ankle',upperarm:'bicep',lowerarm:'forearm',hand:'palm'})){
      names[key+'_'+s]=value+'_'+s;
    }
    for(const digit of ['index','middle','ring','pinky','thumb']){
      ['base','mid','top'].forEach((part,i)=>{
        names[digit+'_0'+(i+1)+'_'+s]='hand_'+(digit==='pinky'?'pinkey':digit)+'_'+part+'_'+s;
      });
    }
  }
  const mix:Record<string,string>={pelvis:'Hips',spine_01:'Spine',spine_02:'Spine1',spine_03:'Spine2',neck_01:'Neck',Head:'Head'};
  for(const s of ['l','r']){
    const side=s==='l'?'Left':'Right';
    for(const [key,value] of Object.entries({thigh:'UpLeg',calf:'Leg',foot:'Foot',upperarm:'Arm',lowerarm:'ForeArm',hand:'Hand'}))
      mix[key+'_'+s]=side+value;
    for(const digit of ['Index','Middle','Ring','Pinky','Thumb']) for(const j of [1,2,3])
      mix[digit.toLowerCase()+'_0'+j+'_'+s]=side+'Hand'+digit+j;
  }
  const bones=new Map<string,T.Bone>();
  root.traverse(o=>{
    if(o instanceof T.Bone) bones.set(o.name.toLowerCase(),o);
    if(o instanceof T.SkinnedMesh) o.frustumCulled=false;
  });
  return (key:string)=>{
    const joint=bones.get(key.toLowerCase()) ?? bones.get('bone_'+names[key]) ?? bones.get('mixamorig'+mix[key]?.toLowerCase());
    if(!joint) throw new Error('Missing stage joint: '+key);
    return joint;
  };
}

// Pose in model coordinates so the same targets work with both skeletons.
function pose(source:T.Group,style:number,motion=0) {
  const root=clone(source);
  const claire=!!root.getObjectByName('cc_base_pelvis');
  if(claire) prepareClaire(root);
  const custom=localBand && (claire || !!root.getObjectByName('bone_pelvis') || !!root.getObjectByName('mixamorigHips'));
  if(custom && root.getObjectByName('mixamorigHips')) wardrobe(root);
  const bone=custom ? stageBones(root) : (name:string)=>root.getObjectByName(name) as T.Bone;
  const point=(name:string)=>bone(name).getWorldPosition(new T.Vector3());
  function aim(from:string,to:string,x:number,y:number,z:number){
    const joint=bone(from);
    const dir=point(to).sub(point(from)).normalize();
    const turn=new T.Quaternion().setFromUnitVectors(dir,new T.Vector3(x,y,z).normalize());
    const parent=joint.parent!.getWorldQuaternion(new T.Quaternion());
    joint.quaternion.premultiply(parent.clone().invert().multiply(turn).multiply(parent));
  }
  for(const s of ['l','r']){
    const k=s==='l'?1:-1;
    const raised=(style===1 && k>0) || (style===3 && k<0);
    const arm='upperarm_'+s, elbow='lowerarm_'+s, wrist='hand_'+s;
    if(style<0){
      aim('thigh_'+s,'calf_'+s,k*.33,-1,.29);
      aim('calf_'+s,'foot_'+s,k*.19,-1,-.28);
    }else if(style===4){
      // Hands meet above the head, elbows stay outside the face.
      aim(arm,elbow,k*.37,1,.33);
      aim(elbow,wrist,-k*(.42+.59*motion),1,.18);
      aim(wrist,'middle_01_'+s,-k*(.19+.45*motion),1,.1);
    }else if(raised){
      aim(arm,elbow,k*(.61-.29*motion),.37+.65*motion,.38);
      aim(elbow,wrist,-k*.36,1,.04+.18*motion);
      aim(wrist,'middle_01_'+s,k*(motion-.5),1,.08);
    }else if(style===2 || (style===5 && k<0)){
      aim(arm,elbow,k*.36,-.84+.7*motion,.58);
      aim(elbow,wrist,-k*.26,.25+.75*motion,.76-.55*motion);
      aim(wrist,'middle_01_'+s,0,1,.35);
    }else{
      aim(arm,elbow,k*.24,-1,.13+.42*motion);
      aim(elbow,wrist,-k*.07,-.92+.48*motion,.47);
    }
    for(const finger of ['index','middle','ring','pinky']){
      if((quartet && custom) || style===4 || (raised && (finger==='index'||finger==='pinky'))) continue;
      for(const i of [1,2,3]) bone(finger+'_0'+i+'_'+s).rotateX(.54);
    }
  }
  if(style>=0){
    const nod=style===0 || style===5;
    aim('spine_01','spine_02',.07*(style%2?1:-1)*motion,1,(nod?.32:.12)*motion);
    aim('neck_01','Head',0,1,(nod?.68:.27)*motion);
  }
  root.updateMatrixWorld(true);
  let skin!:T.SkinnedMesh;
  root.traverse(o=>{if(o instanceof T.SkinnedMesh) skin=o;});
  if(!custom) skin.material=new T.MeshStandardMaterial({vertexColors:true,roughness:.79});
  return {root,skin,bone,point,aim,custom};
}

function hairdo(style:number){
  const b=buildSet();
  const color=[0x782713,0x15101d,0x9c6636,0x2d1914,0x191624,0x56263b][style];
  b.form(color,[[.036,.086,.076,0,-.038],[.116,.099,.099,0,-.021],
    [.181,.09,.107],[.225,.057,.071],[.235,.01,.023]]);
  if(style===0 || style===2 || style===5){
    const length=[.19,0,.085,0,0,.245][style];
    b.form(color,[[-length,.113,.039,0,-.135],[-.07,.116,.067,0,-.091],
      [.1,.106,.08,0,-.08],[.18,.086,.084,0,-.056],[.221,.056,.059,0,-.033]]);
    for(let i=-2;i<=2;i++){
      const x=i*.037,z=-.162+.007*i*i;
      b.form(color,[[-length-.048+.014*Math.abs(i),.004,.003,x*1.21,z-.018],
        [-.045,.033,.021,x*1.14,z],[.105,.031,.023,x,z+.013],[.176,.016,.018,x*.7,z+.04]],8);
    }
    for(const k of [-1,1]){
      for(let j=0;j<3;j++){
        const z=.072-j*.057;
        b.form(j===0 && style===0?0xaa4420:color,[
          [-.237+j*.047,.003,.008,k*(.145+j*.016),z+.095],
          [-.069,.037,.047,k*.113,z+.012],[.074,.027,.049,k*.093,z],
          [.16,.036,.051,k*.079,z],[.209,.033,.058,k*.046,z-.02]],8);
      }
    }
    b.form(color,[[.11,.002,.009,-.094,.10],[.171,.043,.022,-.067,.084],
      [.185,.077,.037,-.015,.082],[.224,.052,.044,.02,.048]]);
  }else if(style===1){
    for(let i=0;i<6;i++) b.form(i%2?0x75253b:0xaf3046,[
      [.149,.044,.04,0,.088-i*.039],[.235,.031,.034,.012,.091-i*.041],
      [.327-i*.012,.004,.006,.036,.055-i*.043]],7);
    for(const k of [-1,1]){
      b.ball(steel,.04*k,.065,.114,.044,.028,.01);
      b.ball(0x101326,.04*k,.065,.12,.041,.025,.012);
      b.bar(dark,[k*.074,.077,.114],[k*.094,.079,0],.006);
    }
    b.box(dark,0,.07,.111,.044,.009,.012);
  }else if(style===4){
    b.form(0x432d4b,[[.077,.107,.133],[.16,.114,.139],[.248,.092,.098],[.295,.041,.051,0,-.048]]);
  }
  return b.colored();
}

function limbSolver({root,point,bone,aim}:Pick<ReturnType<typeof pose>,'root'|'point'|'bone'|'aim'>){
  // Solve the elbow/knee on a circle around the shoulder-target axis.
  // Keep the feet planted while the hips shift. Hand targets follow the strings.
  return function limb(a:string,b:string,c:string,pole:T.Vector3){
    const first=bone(a),second=bone(b);
    const q1=first.quaternion.clone(),q2=second.quaternion.clone();
    const u=point(a).distanceTo(point(b)),v=point(b).distanceTo(point(c));
    pole.applyQuaternion(root.quaternion);
    return (target:T.Vector3)=>{
      first.quaternion.copy(q1);
      second.quaternion.copy(q2);
      const axis=target.clone().sub(point(a));
      const d=T.MathUtils.clamp(axis.length(),Math.abs(u-v)+.001,u+v-.001);
      const along=(u*u-v*v+d*d)/(2*d);
      axis.normalize();
      const bend=pole.clone().addScaledVector(axis,-pole.dot(axis)).setLength(Math.sqrt(Math.max(0,u*u-along*along)));
      const upper=axis.multiplyScalar(along).add(bend);
      aim(a,b,upper.x,upper.y,upper.z);
      const lower=target.clone().sub(point(b));
      aim(b,c,lower.x,lower.y,lower.z);
    };
  }
}

// A raised, offset kit keeps the drummer in view beside the highway.
function drummer(scene:T.Scene,source:T.Group){
  const rig=pose(source,-1);
  const {root,aim,bone,point}=rig;
  const kit=new T.Group();
  if(quartet) kit.position.set(bandMarks.drums.x,1.56,bandMarks.drums.z);
  else kit.position.set(-2.58,1.56,-2.16);
  kit.rotation.y=.18;
  kit.scale.setScalar(1.19);
  const {bar,ball,box,finish}=buildSet(kit);
  box(dark,0,-.3,.24,2.1,.6,1.76);
  box(steel,0,-.026,.24,2.12,.04,1.78);
  for(let i=0;i<5;i++) box(0x080d19,0,-.11-i*.095,1.124,2.04,.053,.012);
  for(let i=0;i<12;i++){
    const a=i*Math.PI/6;
    ball(steel,.316*Math.sin(a),.347+.316*Math.cos(a),1.05,.014,.014,.012);
  }
  bar(dark,[0,.02,0],[0,.58,0],.04);
  bar(0x302235,[0,.54,0],[0,.61,0],.2);
  bar(steel,[0,.347,.44],[0,.347,1.02],.343);
  bar(0x161225,[0,.347,1.016],[0,.347,1.047],.316);
  bar(0x070817,[.13,.25,1.048],[.13,.25,1.06],.059);
  for(const k of [-1,1]){
    const x=k*.24;
    bar(0x831836,[x,.61,.63],[x,.865,.63],.213);
    for(let i=0;i<8;i++){
      const a=i*Math.PI/4,px=x+.211*Math.sin(a),pz=.63+.211*Math.cos(a);
      bar(steel,[px,.635,pz],[px,.85,pz],.009);
    }
    for(const y of [.625,.853]) bar(steel,[x,y,.63],[x,y+.02,.63],.222);
    for(const j of [0,1]){
      const cx=k*(.637+.14*j),z=.28+.38*j,h=1.16-.24*j;
      bar(steel,[cx,0,z],[cx,h+.058,z],.013);
      ball(0xc68629,cx,h,z,.231,.018,.231);
      ball(0xfac95b,cx,h+.01,z,.068,.025,.068);
    }
    aim('thigh_'+(k>0?'l':'r'),'calf_'+(k>0?'l':'r'),k*.51,-.14,1);
    aim('calf_'+(k>0?'l':'r'),'foot_'+(k>0?'l':'r'),k*.18,-1,.16);
  }
  finish();
  root.position.y=-.418;
  kit.add(root);
  const chest=bone('spine_03'),head=bone('Head');
  const rest=chest.quaternion.clone(),neutral=head.quaternion.clone();
  const limb=limbSolver(rig);
  const arms=['l','r'].map((suffix,i)=>{
    const k=i?-1:1;
    const hand='hand_'+suffix;
    const solve=limb('upperarm_'+suffix,'lowerarm_'+suffix,hand,new T.Vector3(k*(quartet?.48:1),-1,-.5).applyQuaternion(kit.quaternion));
    // Palm space: +Y runs to the knuckles, +Z from little finger to index.
    // Seat the shaft across the closed fingers and oppose the thumb.
    const palm=bone(hand);
    for(const [d,digit] of ['index','middle','ring','pinky'].entries()){
      [1.32+.045*d,1.67,1.08].forEach((angle,j)=>{
        bone(digit+'_0'+(j+1)+'_'+suffix).rotation.set(0,0,-k*angle);
      });
    }
    bone('thumb_01_'+suffix).quaternion.setFromUnitVectors(up,new T.Vector3(k*.65,.69,.32).normalize());
    bone('thumb_02_'+suffix).rotation.set(0,0,k*.73);
    bone('thumb_03_'+suffix).rotation.set(0,0,k*.74);
    if(quartet){
      // Mixamo palms use -/+X across the fingers, with centimeter units.
      for(const digit of ['index','middle','ring','pinky']) for(const j of [1,2,3])
        bone(digit+'_0'+j+'_'+suffix).rotation.set(j===2?1.55:1.15,0,0);
      bone('thumb_01_'+suffix).rotation.set(.64,0,k*.46);
      bone('thumb_02_'+suffix).rotation.set(.38,0,-k*.68);
      bone('thumb_03_'+suffix).rotation.set(.6,0,-k*.43);
    }
    const stick=new T.Mesh(new T.CylinderGeometry(.008,.012,.352,12),new T.MeshStandardMaterial({color:0xffd69a}));
    stick.rotation.x=Math.PI/2;
    stick.position.set(k*.016,.071,.104);
    if(quartet){
      stick.scale.setScalar(100);
      stick.rotation.set(0,0,k*1.04);
      stick.position.set(-k*8.6,15.55,2.1);
    }
    palm.add(stick);
    const basis=new T.Matrix4(), parent=new T.Quaternion();
    return (beat:number,power:number)=>{
      const cycle=beat+i*.5;
      const lift=.5-.5*Math.cos(cycle*2*Math.PI);
      const crash=Math.pow(.5+.5*Math.cos(cycle*Math.PI*.5),6);
      const wrist=new T.Vector3(k*(.236+.16*crash),.963+lift*.19*power+crash*.153,.345-.12*crash);
      const tip=new T.Vector3(k*(.24+.38*crash),.88+.29*crash+lift*.59*power,.625-.35*crash-.18*lift*power);
      if(quartet){
        wrist.set(k*(.215+.116*crash),.969+.114*lift*power+.1*crash,.389-.04*crash);
        tip.set(k*(.14+.41*crash),.88+.27*crash+.43*lift*power,.655-.125*crash-.035*lift);
      }
      solve(kit.localToWorld(wrist.clone()));
      const axis=tip.sub(kit.worldToLocal(point(hand))).normalize().applyQuaternion(kit.quaternion);
      const across=new T.Vector3(-k,-.28,0).applyQuaternion(kit.quaternion);
      if(quartet){
        // Roll the grip towards the forearm instead of holding the palm sideways.
        const forearm=point(hand).sub(point('lowerarm_'+suffix)).normalize();
        across.lerp(forearm,.75);
      }
      const normal=across.cross(axis).normalize();
      basis.makeBasis(normal,axis.clone().cross(normal),axis);
      if(quartet) basis.multiply(new T.Matrix4().makeRotationY(k*Math.PI/2)).multiply(new T.Matrix4().makeRotationZ(k*(Math.PI/2-1.04)));
      palm.quaternion.setFromRotationMatrix(basis).premultiply(palm.parent!.getWorldQuaternion(parent).invert());
    };
  });
  scene.add(kit);
  return (beat:number,energy:number)=>{
    const phase=beat*Math.PI*2;
    chest.quaternion.copy(rest);
    chest.rotateY(.14*Math.sin(phase));
    head.quaternion.copy(neutral);
    head.rotateX(.13+.17*Math.sin(phase-.45));
    for(const play of arms) play(beat,.53+.47*energy);
  };
}

function guitarist(scene:T.Scene,side:number,source:T.Group,instrument?:T.Group) {
  const {root,skin,bone,point,aim,custom}=pose(source,-1);
  const lead=side<0, ivory=0xf7dfbf,leather=0x14131e;
  const head=bone('Head'),body=bone('spine_01'),chest=bone('spine_03');
  if(!custom){
    const hair=new T.Mesh(hairdo(lead?0:1),skin.material);
    hair.position.copy(point('Head'));
    head.attach(hair);
  }
  const guitar=new T.Group();
  if(quartet && !lead) guitar.position.set(-.246,1.034,.215);
  else if(custom && !lead) guitar.position.set(-.201,1.01,.285);
  else guitar.position.set(-.154,1.015,.185);
  guitar.rotation.z=.33;
  // The upper end follows the shoulder even when the neck is lifted for a solo.
  const straps=Array.from({length:3},()=>{
    const band=new T.Mesh(roundGeo,new T.MeshStandardMaterial({color:leather,roughness:.72}));
    root.add(band);
    return band;
  });
  const shoulder=bone('upperarm_l'),neck=bone('neck_01');
  function fasten(){
    const anchor=root.worldToLocal(guitar.localToWorld(new T.Vector3(.025,.075,0)));
    const top=root.worldToLocal(neck.getWorldPosition(new T.Vector3()).lerp(shoulder.getWorldPosition(new T.Vector3()),.6));
    top.y+=.076;
    const front=top.clone();
    front.z=custom && !lead?.218:.161;
    front.y-=.151;
    const points=[anchor,front,top,top.clone().add(new T.Vector3(0,-.17,-.118))];
    for(let i=0;i<straps.length;i++){
      const segment=straps[i],axis=points[i+1].clone().sub(points[i]);
      segment.position.copy(points[i]).lerp(points[i+1],.5);
      segment.scale.set(.026,axis.length()+.017,.017);
      segment.quaternion.setFromUnitVectors(up,axis.normalize());
    }
  }
  if(instrument){
    // Align the bridge and strings with the origin used by the hand solver.
    const size=quartet?1:lead?.86:.95;
    instrument.scale.setScalar(size);
    if(!quartet) instrument.position.set(-.35*size,-.422*size,.038);
    guitar.add(instrument);
  }else{
    const inst=buildSet(guitar), lacquer=lead?0x04aabc:0xf09325;
    const outline=new T.Shape();
    outline.moveTo(-.25,0);
    outline.bezierCurveTo(-.25,.25,-.1,.22,.02,.157);
    outline.bezierCurveTo(.12,.106,.166,.232,.287,.164);
    outline.bezierCurveTo(.198,.13,.165,.082,.231,.034);
    outline.lineTo(.226,-.043);
    outline.bezierCurveTo(.098,-.128,.295,-.162,.182,-.185);
    outline.bezierCurveTo(.04,-.211,.113,-.096,-.064,-.18);
    outline.bezierCurveTo(-.201,-.232,-.25,-.111,-.25,0);
    const shell=new T.ExtrudeGeometry(outline,{depth:.054,bevelThickness:.012,bevelSize:.009,bevelSegments:3});
    inst.put(shell,lacquer,0,0,-.027,1,1,1);
    inst.ball(lead?ivory:leather,.049,-.025,.038,.144,.101,.009);
    inst.box(0x372328,.54,0,.023,.82,.078,.036);
    inst.box(0xc38946,1.023,.011,.02,.18,.09,.035);
    for(let i=0;i<19;i++) inst.box(steel,.161+i*.023+i*i*.001,0,.043,.004,.076,.004);
    for(let i=0;i<6;i++){
      inst.box(ivory,.46,-.024+i*.0096,.058,1.1,.002,.003);
      inst.ball(steel,.966+(i%3)*.052,i<3?.067:-.045,.021,.014,.018,.014);
    }
    for(const x of [-.094,.012,.106]) inst.box(x<0?steel:0x231e21,x,0,.05,.034,.098,.012);
    for(const x of [-.105,-.061]) inst.ball(steel,x,-.107,.046,.016,.016,.009);
    inst.finish();
  }
  body.attach(guitar);

  if(custom && !lead && !quartet){
    // Fill the sleeve-to-hand seam when the wrist bends around the neck.
    for(const suffix of ['l','r']){
      const cuff=new T.Mesh(new T.CylinderGeometry(.063,.075,.09,24),
        new T.MeshStandardMaterial({color:0x241d1c,roughness:.65}));
      const arm=bone('lowerarm_'+suffix);
      cuff.position.copy(bone('hand_'+suffix).position).multiplyScalar(.93);
      arm.add(cuff);
    }
  }
  const rest=[body,chest,head,guitar].map(o=>o.quaternion.clone());
  const base=guitar.position.clone();
  const pivot=bone('pelvis'), hips=pivot.position.clone();
  const hipSpace=pivot.parent!.getWorldQuaternion(new T.Quaternion()).invert();
  const hipUnit=1/pivot.parent!.getWorldScale(new T.Vector3()).x;
  const mark=lead?bandMarks.lead:bandMarks.rhythm;
  if(quartet) root.position.set(mark.x,.88,mark.z);
  else root.position.set(side*(custom && lead ? 3.78 : 3.48),.88,.74);
  if(quartet) side=Math.sign(mark.x);
  root.rotation.y=-side*.26;
  root.scale.setScalar(1.19);
  scene.add(root);

  const limb=limbSolver({root,point,bone,aim});
  // The optional skeletons have different hand spans and rolls. Align the
  // knuckles along the fretboard, then curl the finger segments toward the strings.
  function grip(s:string){
    const hand=bone('hand_'+s);
    const fretting=s==='l';
    const rotation=guitar.getWorldQuaternion(new T.Quaternion());
    const axis=point('middle_01_'+s).sub(point('hand_'+s)).normalize();
    const across=point('index_01_'+s).sub(point('pinky_01_'+s)).normalize();
    const desired=new T.Vector3(1,fretting?0:1,0).applyQuaternion(rotation);
    across.addScaledVector(axis,-axis.dot(across)).normalize();
    desired.addScaledVector(axis,-axis.dot(desired)).normalize();
    const cosine=across.dot(desired);
    const angle=Math.atan2(axis.dot(across.cross(desired)),cosine);
    const local=axis.applyQuaternion(hand.getWorldQuaternion(new T.Quaternion()).invert());
    hand.rotateOnAxis(local,angle);
    const directions=fretting ? [[0,1,.26],[0,.41,-1]] : [[.1,-1,-.38],[-.65,-.08,-1]];
    for(const digit of ['index','middle','ring','pinky']){
      for(let j=0;j<2;j++){
        const d=new T.Vector3(...directions[j]).applyQuaternion(rotation);
        aim(digit+'_0'+(j+1)+'_'+s,digit+'_0'+(j+2)+'_'+s,d.x,d.y,d.z);
      }
    }
  }
  const limbs=['l','r'].map((suffix,i)=>{
    const k=i?-1:1, hand='hand_'+suffix,foot='foot_'+suffix;
    const planted=point(foot), flat=bone(foot).getWorldQuaternion(new T.Quaternion());
    const leg=limb('thigh_'+suffix,'calf_'+suffix,foot,new T.Vector3(k*.4,0,1));
    const arm=limb('upperarm_'+suffix,'lowerarm_'+suffix,hand,lead && i ? new T.Vector3(-.84,-.63,-.52) : new T.Vector3(k*.84,-1,i?.31:-.36));
    const wrist=bone(hand),neutral=wrist.quaternion.clone();
    const fingersAtRest=custom && (!quartet || lead || !!root.getObjectByName('cc_base_pelvis')) ? ['index','middle','ring','pinky'].flatMap(digit=>[1,2].map(j=>{
      const joint=bone(digit+'_0'+j+'_'+suffix);
      return {joint,rest:joint.quaternion.clone()};
    })) : [];
    return (target:T.Vector3,fingers:T.Vector3)=>{
      leg(planted);
      bone(foot).quaternion.copy(bone('calf_'+suffix).getWorldQuaternion(new T.Quaternion()).invert().multiply(flat));
      arm(guitar.localToWorld(target));
      wrist.quaternion.copy(neutral);
      const direction=guitar.localToWorld(fingers).sub(point(hand));
      aim(hand,'middle_01_'+suffix,direction.x,direction.y,direction.z);
      if(fingersAtRest.length){
        for(const {joint,rest} of fingersAtRest) joint.quaternion.copy(rest);
        grip(suffix);
      }
    };
  });
  return (_beat:number,energy:number,soloSide=0,beat=_beat)=>{
    const solo=soloSide===side;
    const phase=beat*Math.PI, pulse=phase*2+(lead?0:.45);
    const force=.32+.68*energy;
    const rock=Math.sin(phase*.5+side), dip=(1-Math.cos(pulse*(lead?.5:1)))*.5*force;
    const flourish=solo?.5+.5*Math.sin(phase*.47):0;
    const shift=.058*rock*force+side*.046*flourish;
    pivot.position.copy(hips).add(new T.Vector3(shift,-.054*dip,0).applyQuaternion(hipSpace).multiplyScalar(hipUnit));
    body.quaternion.copy(rest[0]);
    body.rotateX(.08+.14*dip-(quartet && !lead?.13:.22)*flourish);
    body.rotateZ(-shift*1.6);
    chest.quaternion.copy(rest[1]);
    chest.rotateY(.15*Math.sin(phase*.5+side*.8)*force);
    head.quaternion.copy(rest[2]);
    head.rotateX(-.06+.21*force*Math.sin(pulse-.4)+(solo?(quartet && !lead?.12:.25)*Math.sin(phase):0));
    head.rotateY(-side*.24+.27*Math.sin(phase*.25));
    guitar.position.copy(base);
    guitar.quaternion.copy(rest[3]);
    guitar.rotateZ(.09*rock+.074*dip+.31*flourish);
    fasten();
    const stroke=Math.sin(pulse+.3)*(lead ? .026+.012*force : .033+.032*force);
    const fret=solo ? .305+.09*Math.sin(phase*.7)+.018*Math.sin(pulse)
      : (instrument && lead?.465:.56)+.093*Math.tanh(2*Math.sin(phase*.5+side))+.026*Math.sin(phase);
    if(quartet && !lead){
      const slide=T.MathUtils.clamp(fret,.36,.57);
      limbs[0](new T.Vector3(slide-.048,-.092,-.008),new T.Vector3(slide,.019,.062));
      limbs[1](new T.Vector3(-.052,.101+stroke*.43,.092),new T.Vector3(.035,-.02+stroke*.5,.051));
      return;
    }
    const large=custom && !lead;
    const wristZ=custom && lead ? .025 : .002;
    limbs[0](new T.Vector3(fret,large?-.104:-.06,wristZ),new T.Vector3(fret+.01,large?-.023:.018,custom?.091:.064));
    if(lead){
      // Keep the forearm near the bridge, pick mainly from the wrist.
      limbs[1](new T.Vector3(-.052,.084+stroke*.28,.124),new T.Vector3(.025,stroke,.064));
      return;
    }
    limbs[1](new T.Vector3(large?-.084:-.052,.084+stroke,large?.167:.124),new T.Vector3(.025,stroke,.064));
  };
}

// WSE is a scan with one bone per leg. Solve the stances once
// in model space, using the centres of the boots, knees and hips in metres.
function singerLeg(left:boolean,amount:number){
  const ankle=left ? new T.Vector3(.296,.16,-.075) : new T.Vector3(-.26,.16,-.012);
  const knee=left ? new T.Vector3(.268,.535,-.022) : new T.Vector3(-.205,.505,.022);
  const hip=left ? new T.Vector3(.133,.83,-.068) : new T.Vector3(-.104,.85,-.014);
  const top=hip.clone();
  top.addScaledVector(new T.Vector3(.117,left ? .031 : -.055,0),amount);
  const axis=top.clone().sub(ankle);
  const length=axis.length();
  axis.normalize();
  const shin=knee.distanceTo(ankle), thigh=knee.distanceTo(hip);
  const along=(shin*shin-thigh*thigh+length*length)/(2*length);
  // Project the toe direction onto the knee's circle of possible positions.
  const forward=new T.Vector3(left ? .04 : -.10,0,1);
  forward.addScaledVector(axis,-forward.dot(axis)).normalize();
  const bent=ankle.clone().addScaledVector(axis,along)
    .addScaledVector(forward,Math.sqrt(Math.max(0,shin*shin-along*along)));
  const turn=(from:T.Vector3,to:T.Vector3)=>new T.Quaternion().setFromUnitVectors(
    from.clone().sub(knee).normalize(),to.clone().sub(bent).normalize());
  const lower=turn(ankle,ankle), upper=turn(hip,top);
  const q=new T.Quaternion();
  return (v:T.Vector3)=>{
    q.copy(lower).slerp(upper,T.MathUtils.smoothstep(v.y,knee.y-.055,knee.y+.055));
    return v.sub(knee).applyQuaternion(q).add(bent);
  };
}

function singerWeightTransfer(source:T.Group){
  const targets:T.SkinnedMesh[]=[];
  // The scan starts off-centre. Only use the middle half of the transfer.
  const stances=[.25,.5,.75].map(amount=>({
    left:singerLeg(true,amount),right:singerLeg(false,amount),amount
  }));
  const leg=new T.Vector3(), waist=new T.Vector3();
  source.traverse(mesh=>{
    if(!(mesh instanceof T.SkinnedMesh)) return;
    const geometry=mesh.geometry.clone();
    const pos=geometry.getAttribute('position');
    const poses=stances.map(()=>pos.clone());
    const skin=geometry.getAttribute('skinIndex');
    const smooth=T.MathUtils.smoothstep;
    for(let i=0;i<pos.count;i++){
      const x=pos.getX(i), y=pos.getY(i);
      if(y<=.12 || y>=1.32 || /bicep|forearm|palm/.test(mesh.skeleton.bones[skin.getX(i)].name)) continue;
      const z=pos.getZ(i);
      // Rotate the belt and abdomen together about the waist. Fade the
      // rotation along the scan's tilted spine, outside the waistline.
      const height=y+.35*x;
      const weight=smooth(height,.55,.90)*(1-smooth(height,1.10,1.30));
      const blend=smooth(y,.16,.29), skirt=Math.max(smooth(y,.66,.85),1-smooth(Math.abs(x-.03),.02,.09));
      for(let j=0;j<stances.length;j++){
        const stance=stances[j];
        leg.set(x,y,z);
        const solve=x>.03 ? stance.left : stance.right;
        solve(leg);
        const angle=.74*stance.amount*weight;
        const c=Math.cos(angle), s=Math.sin(angle), dy=y-1.16;
        const rotatedX=c*x-s*dy;
        const hipX=x+.133*stance.amount*smooth(y,.52,.87);
        waist.set(T.MathUtils.lerp(hipX,rotatedX,smooth(height,.89,1.035)),1.16+s*x+c*dy,z);
        leg.lerp(waist,skirt);
        poses[j].setXYZ(i,x+(leg.x-x)*blend,y+(leg.y-y)*blend,z+(leg.z-z)*blend);
      }
    }
    geometry.morphTargetsRelative=false;
    geometry.morphAttributes.position=poses;
    mesh.geometry=geometry;
    mesh.updateMorphTargets();
    targets.push(mesh);
  });
  return (shift:number)=>{
    for(const mesh of targets){
      mesh.morphTargetInfluences![0]=Math.max(0,-shift);
      mesh.morphTargetInfluences![1]=1-Math.abs(shift);
      mesh.morphTargetInfluences![2]=Math.max(0,shift);
    }
  };
}

function performer(scene:T.Scene,source:T.Group,role:string){
  if(quartet && role==='singer'){
    const handMic=!!source.getObjectByName('bone_palm_r');
    source.traverse(o=>{if(o instanceof T.SkinnedMesh) o.material.roughness=.76;});
    const bone=stageBones(source);
    const joints=['spine_01','spine_02','spine_03','Head'].map(bone);
    if(handMic) joints.push(...['upperarm_r','lowerarm_r','hand_r','upperarm_l','lowerarm_l'].map(bone));
    const neutral=joints.map(j=>j.quaternion.clone());
    source.position.set(bandMarks.singer.x,.88,bandMarks.singer.z);
    source.rotation.y=-.31;
    source.scale.setScalar(1.17);
    scene.add(source);
    const transfer=handMic ? singerWeightTransfer(source) : null;
    return (_beat:number,energy:number,_solo=0,beat=_beat)=>{
      const t=beat*Math.PI, power=.46+.54*energy;
      joints.forEach((j,i)=>j.quaternion.copy(neutral[i]));

      const shift=Math.sin(t*.5)*power;
      transfer?.(shift);
      joints[0].rotateZ((handMic ? .075 : .09)*shift);
      joints[1].rotateZ((handMic ? -.065 : -.135)*shift);
      if(handMic) joints[1].rotateY(.12*power*Math.cos(t*.5));
      joints[2].rotateY(.13*Math.sin(.5*t+.6));
      joints[2].rotateX(.04*power*Math.sin(t));
      joints[3].rotateY(-.21*shift);
      joints[3].rotateX((handMic?-.08:.15)+.085*power*Math.sin(2*t-.6));
      joints[3].rotateZ(.105*Math.sin(.25*t));
      if(handMic){
        const lift=.5+.5*Math.cos(t*.25);
        const sing=T.MathUtils.smoothstep(lift,.08,.51);
        const gesture=.5+.5*Math.sin(.25*t+.4);
        joints[4].rotateX(-.37*sing);
        joints[5].rotateZ(-.62*sing);
        joints[6].rotateX(.35*sing);
        joints[7].rotateZ(.35*gesture*power);
        joints[8].rotateX(.31*shift);
      }
    };
  }
  const rig=pose(source,-1);
  const {root,bone,point,aim}=rig;
  const vocal=role==='singer', side=role==='dance'?-1:1;
  root.position.set(vocal?2.16:side*dancerMark.x,.88,vocal?.43:dancerMark.z);
  root.rotation.y=vocal?-.27:-side*.52;
  root.scale.setScalar(vocal?1.17:1.09);
  scene.add(root);
  const solve=limbSolver(rig);
  const head=bone('Head'),chest=bone('spine_03'),waist=bone('spine_01'),hips=bone('pelvis');
  const rest=[head,chest,waist].map(o=>o.quaternion.clone());
  const home=hips.position.clone();
  const space=hips.parent!.getWorldQuaternion(new T.Quaternion()).invert().multiply(root.quaternion);
  const jaw=root.getObjectByName('Bone_Jaw'), closed=jaw?.quaternion.clone();
  const mic=new T.Group();
  if(vocal){
    const b=buildSet(mic);
    b.bar(0x161b23,[0,-.205,0],[0,.028,0],.022);
    b.bar(steel,[0,-.016,0],[0,.015,0],.025);
    b.ball(0x919ba6,0,.048,0,.042,.049,.042);
    b.finish(); scene.add(mic);
  }
  const arms=['l','r'].map((s,i)=>{
    const hand='hand_'+s,foot='foot_'+s,k=i?-1:1;
    const arm=solve('upperarm_'+s,'lowerarm_'+s,hand,new T.Vector3(k,-1,.1));
    const leg=solve('thigh_'+s,'calf_'+s,foot,new T.Vector3(k*.4,0,1));
    const ankle=point(foot),grip=bone(hand).quaternion.clone();
    return (t:number,drive:number)=>{
      leg(ankle);
      bone(hand).quaternion.copy(grip);
      if(vocal && i){
        const mouth=head.localToWorld(mouthLocal.clone());
        const direction=new T.Vector3(.29,.64,-.71).applyQuaternion(root.quaternion).normalize();
        arm(mouth.clone().addScaledVector(direction,-.23));
        const start=point(hand);
        const dir=mouth.sub(start).normalize();
        aim(hand,'middle_01_'+s,dir.x,dir.y,dir.z);
        mic.position.copy(start).addScaledVector(dir,.135);
        mic.quaternion.setFromUnitVectors(up,dir);
      }else{
        const reach=.5+.5*Math.sin(t*.5+k*1.6);
        const y=vocal?1.16+.75*reach:1.25+.68*reach;
        const x=vocal?.49:.38+.18*Math.cos(t*.5);
        arm(root.localToWorld(new T.Vector3(k*x,y+.07*drive,.26+.16*Math.sin(t+k))));
        aim(hand,'middle_01_'+s,k*.16,y-1.42,.24);
      }
    };
  });
  const mouthLocal=head.worldToLocal(point('Head').add(new T.Vector3(0,.045,.195).applyQuaternion(root.quaternion)));
  return (beat:number,energy:number)=>{
    const t=beat*Math.PI+side*1.7, drive=.52+.48*energy;
    const sway=Math.sin(t)*drive;
    hips.position.copy(home).add(new T.Vector3((vocal?.055:.115)*sway,-.075*Math.pow(Math.sin(t),2)*drive,0).applyQuaternion(space));
    waist.quaternion.copy(rest[2]);waist.rotateZ(-.14*sway);
    chest.quaternion.copy(rest[1]);chest.rotateY(.24*Math.sin(t*.5));chest.rotateX(.08+.09*Math.sin(t*2));
    head.quaternion.copy(rest[0]);head.rotateX(.13*Math.sin(t*2));head.rotateY(-.22*Math.cos(t*.5));
    if(vocal && jaw && closed){jaw.quaternion.copy(closed);jaw.rotateX(.13+.12*Math.sin(t*3));}
    for(const move of arms) move(t,drive);
  };
}

function photographer(scene:T.Scene,model:T.Group,halo:T.Texture){
  // OBJ glass and hair masks arrive as physical transmission. Avoid a second
  // scene pass for tiny transparent details in the audience.
  model.traverse(o=>{
    if(!(o instanceof T.Mesh)) return;
    const m=o.material;
    o.material=new T.MeshStandardMaterial({map:m.map,color:m.color,roughness:.83,
      side:T.DoubleSide,alphaTest:m.transparent?.33:0});
  });
  const pivot=new T.Group();
  const bounds=new T.Box3().setFromObject(model);
  const center=bounds.getCenter(new T.Vector3());
  model.position.set(-center.x,-bounds.min.y,-center.z);
  pivot.add(model);
  pivot.position.set(-6.25,0,2.01);
  pivot.scale.setScalar(1.05/bounds.getSize(new T.Vector3()).y);
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const flash=new T.Sprite(new T.SpriteMaterial({map:halo,transparent:true,depthWrite:false,blending:T.AdditiveBlending}));
  flash.position.set(-.05,.78,1.49).add(model.position);
  flash.scale.setScalar(.85);
  pivot.add(flash);
  scene.add(pivot);
  return (beat:number)=>{
    pivot.rotation.y=1.89+.22*Math.sin(beat*.41);
    flash.material.opacity=reduced.matches?0:Math.exp(-15*(beat-12*Math.floor(beat/12)));
  };
}

const samples=new WeakMap<T.Texture,Uint8ClampedArray>();
function swatch(map:T.Texture){
  const cached=samples.get(map);
  if(cached) return cached;
  const canvas=document.createElement('canvas');
  canvas.width=canvas.height=256;
  const ctx=canvas.getContext('2d')!;
  ctx.drawImage(map.image as CanvasImageSource,0,0,256,256);
  const data=ctx.getImageData(0,0,256,256).data;
  samples.set(map,data);
  return data;
}

// Bake posed vertices once. Each group in the audience costs one draw call.
function audiencePose(source:T.Group,style:number,motion:number) {
  const {root,skin,point,custom}=pose(source,style,motion);
  if(custom){
    // Bake the multipart rig into one mesh; sample its textures only for the base pose.
    const parts:T.BufferGeometry[]=[];
    root.traverse(o=>{
      if(!(o instanceof T.SkinnedMesh)) return;
      const pos=o.geometry.attributes.position,uv=o.geometry.attributes.uv;
      const vertices=new Float32Array(pos.count*3),rgb=new Float32Array(vertices.length);
      const map=o.material.map as T.Texture|undefined;
      const image=motion===0 && map ? swatch(map) : undefined;
      const v=new T.Vector3(),color=new T.Color();
      for(let i=0;i<pos.count;i++){
        o.applyBoneTransform(i,v.fromBufferAttribute(pos,i)).toArray(vertices,i*3);
        if(image){
          const u=Math.floor(uv.getX(i)*256)&255,y=Math.floor(uv.getY(i)*256)&255;
          const j=(y*256+u)*4;
          color.setRGB(image[j]/255,image[j+1]/255,image[j+2]/255,T.SRGBColorSpace).toArray(rgb,i*3);
        }else if(!motion) o.material.color.toArray(rgb,i*3);
      }
      const part=new T.BufferGeometry();
      part.setAttribute('position',new T.BufferAttribute(vertices,3));
      part.setAttribute('color',new T.BufferAttribute(rgb,3));
      part.setIndex(o.geometry.index);
      part.computeVertexNormals();
      parts.push(part);
    });
    return mergeGeometries(parts);
  }
  const geo=skin.geometry;
  const pos=geo.getAttribute('position'),colors=geo.getAttribute('color');
  const vertices=new Float32Array(pos.count*3),rgb=new Float32Array(vertices.length);
  const p=new T.Vector3();
  for(let i=0;i<pos.count;i++){
    skin.applyBoneTransform(i,p.fromBufferAttribute(pos,i)).toArray(vertices,i*3);
    const r=colors.getX(i),g=colors.getY(i),b=colors.getZ(i);
    const shirt=r>.18 && g<.02 && b<.06;
    if(shirt && style===3) rgb.set([.024,.048,.095],i*3);
    else if(shirt && style===5) rgb.set([.038,.033,.042],i*3);
    else rgb.set([r,g,b],i*3);
  }
  const body=new T.BufferGeometry();
  body.setAttribute('position',new T.BufferAttribute(vertices,3));
  body.setAttribute('color',new T.BufferAttribute(rgb,3));
  const indices=geo.getIndex()!, visible:number[]=[];
  // The floor and lower legs are outside the field of view.
  for(let i=0;i<indices.count;i+=3){
    const a=indices.getX(i),b=indices.getX(i+1),c=indices.getX(i+2);
    if(Math.max(vertices[a*3+1],vertices[b*3+1],vertices[c*3+1])>.55) visible.push(a,b,c);
  }
  body.setIndex(visible);
  body.computeVertexNormals();
  const h=point('Head');
  const hair=hairdo(style).translate(h.x,h.y,h.z);
  return mergeGeometries([body,hair]);
}

function spectator(source:T.Group,style:number,count:number) {
  const geo=audiencePose(source,style,0);
  const mid=audiencePose(source,style,.5),end=audiencePose(source,style,1);
  // Identical topology lets the GPU blend the two phases per spectator, including hair.
  geo.morphAttributes.position=[mid.attributes.position,end.attributes.position];
  geo.morphAttributes.normal=[mid.attributes.normal,end.attributes.normal];
  const material=new T.MeshStandardMaterial({vertexColors:true,color:0x888096,roughness:.87});
  const mesh=new T.InstancedMesh(geo,material,count);
  const weights=new T.Mesh(geo,material);
  // Allocate for full capacity before frustum culling changes mesh.count.
  mesh.setMorphAt(0,weights);
  return {mesh,weights};
}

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
  private readonly performerClock = new PerformerClock();
  private musicians:ReturnType<typeof guitarist>[]=[];
  private people:ReturnType<typeof spectator>[]=[];
  private pools:T.Mesh<T.PlaneGeometry,T.MeshBasicMaterial>[]=[];
  private swing=new T.Object3D();
  private view=new T.Frustum();
  private viewProjection=new T.Matrix4();
  private guestBounds=new T.Sphere(new T.Vector3(),1.35);
  private fills=[new T.PointLight(),new T.PointLight()];
  private accent=new T.Color();
  private bars=new T.InstancedMesh(boxGeo,new T.MeshBasicMaterial(),80);
  private guest:{x:number;y:number;z:number;phase:number;size:number}[]=[];

  constructor(){
    const scene=this.scene;
    scene.background=new T.Color(0x070b15);
    scene.fog=new T.FogExp2(0x0d1021,.034);
    scene.add(new T.HemisphereLight(0xbabdeb,0x211032,1.2));
    const key=new T.DirectionalLight(0xffe6c6,1.3);
    key.position.set(-3,6,4);scene.add(key);
    const front=new T.DirectionalLight(0xffeadb,1.08);
    front.position.set(1,2,7);
    scene.add(front);
    const wall=new T.Mesh(new T.PlaneGeometry(62,8),new T.MeshStandardMaterial({map:masonry()}));
    wall.position.set(0,3.6,-4.9);scene.add(wall);
    const {box,bar,ball,finish,put}=buildSet(scene);
    const flange=new T.CylinderGeometry(.459,.459,.028,80).rotateX(Math.PI/2);
    const trim=new T.TorusGeometry(.443,.014,12,80);
    const surround=new T.TorusGeometry(.37,.042,16,80);
    const cone=new T.LatheGeometry([
      new T.Vector2(.343,.067),new T.Vector2(.29,.042),new T.Vector2(.123,.018)
    ],80).rotateX(Math.PI/2);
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
      light.position.set(side*(quartet?5.4:4),2.6,-1.1);light.distance=7;scene.add(light);
      for(const u of [2.28,5.73,9.2,12.67]){
        const x=u*side, z=localDrums && x===-2.28 ? -4.25 : -2.6;
        for(const dx of [-.18,.18]) bar(steel,[x+dx,.85,z],[x+dx,5.74,z],.042);
        for(let i=0;i<12;i++){
          const dx=i%2?.18:-.18;
          bar(steel,[x+dx,.85+i*.4,z],[x-dx,1.25+i*.4,z],.022);
        }
        box(side>0?-0xbc63ff:-0x41d8ff,x+.24*side,3.08,z,.022,4.35,.03);
      }
      const rear = -3.72;
      // Recessed bass reflex cabinets with rolled surrounds and two flared ports.
      for(const column of [6.58,7.91,10.36]){
        const x=side*column;
        for(let i=0;i<2;i++){
          const y=1.48+1.24*i;
          box(0x10121a,x,y,rear-.55,1.08,1.2,.72);
          box(0x242735,x,y,rear-.18,1.014,1.124,.025);
          for(const k of [-1,1]){
            box(0x10121a,x+k*.518,y,rear-.155,.044,1.17,.09);
            box(0x10121a,x,y+k*.567,rear-.155,1.06,.062,.09);
            for(const l of [-1,1]){
              box(steel,x+k*.498,y+l*.561,rear-.106,.084,.065,.017);
              ball(dark,x+k*.497,y+l*.561,rear-.093,.014,.014,.008);
            }
            box(0x05060c,x+k*.286,y-.439,rear-.161,.325,.104,.026);
          }
          const h=y+.078;
          put(flange,0x10121a,x,h,rear-.151,1,1,1);
          put(trim,0x505568,x,h,rear-.117,1,1,1);
          put(surround,0x191b25,x,h,rear-.125,1,1,1);
          put(cone,0x414758,x,h,rear-.153,1,1,1);
          ball(0x131520,x,h,rear-.128,.134,.134,.065);
          for(let j=0;j<8;j++){
            const a=j*Math.PI/4;
            ball(steel,x+.419*Math.cos(a),h+.419*Math.sin(a),rear-.114,.012,.012,.008);
          }
          box(steel,x,y-.445,rear-.144,.109,.039,.014);
          box(-0xd58745,x,y-.445,rear-.133,.06,.009,.008);
        }
      }
      for(const row of [0,1]){
        const x=side*(7.5+row*.55);
        box(-0xff6a37,x,3,-4.74,.07,3.7,.06);
      }
      // Guitars feed a pair of tube heads and a floor monitor on each wing.
      for (const column of [6.58,7.91,10.36]){
        const x=side*column;
        box(dark,x,3.54,rear-.58,1.04,.36,.63);
        box(0x966948,x,3.49,rear-.246,.94,.096,.021);
        for(let i=-4;i<=4;i++) ball(i===4?-0xff7140:steel,x+i*.096,3.49,rear-.228,.024,.024,.017);
        for(let i=0;i<4;i++) box(0x303443,x,3.59+i*.025,rear-.235,.87,.008,.01);
      }
      for(const x of [side*4.05,side*2.35]){
        box(dark,x,1.035,1.42,.84,.35,.42);
        for (let i=0;i<6;i++) box(0x3c4353,x,.92+i*.045,1.64,.72,.01,.006);
        ball(-0x4eeeea,x+.36,1.155,1.64,.012,.012,.01);
      }
      // Suspended light strips on both wings extend past the ultrawide frame.
      for(let j=0;j<20;j++){
        const x=side*(9.7+j*.55);
        box(dark,x,3.15,-3.9,.26,4.35,.17);
        const h=1.5+1.6*Math.abs(Math.sin(j*.36));
        box(j%4===0?-0x4470ac:-0x76397f,x,3.16,-3.79,.038,h,.03);
      }
      // The quartet has its own microphone and stand.
      if(quartet) continue;
      const x=localDrums && side<0 ? -2.63 : side*2.54;
      bar(steel,[x,.86,1.14],[x,2.5,1.14],.015);
      bar(steel,[x,2.46,1.14],[x+.205*side,2.62,1.05],.014);
      ball(dark,x+.205*side,2.62,1.05,.067,.033,.036);
      for(const d of [-1,1]) bar(steel,[x,1,1.14],[x+d*.235,.87,1.14],.018);

    }
    // Drum riser, chrome rims, toms and hammered brass cymbals.
    if(!localDrums){
      box(dark,0,1,-1.35,3.45,.38,2.6);
      bar(steel,[0,1.73,-1.3],[0,1.73,-.45],.55);
      bar(0x110e1a,[0,1.73,-.46],[0,1.73,-.43],.505);
      for(const k of [-1,1]){
        bar(0x621630,[k*.34,2.13,-1],[k*.34,2.47,-1],.265);
        bar(steel,[k*.34,2.46,-1],[k*.34,2.49,-1],.27);
        for(const j of [0,1]){
          const x=k*(.89+j*.43),y=2.92-j*.32,z=-1.52+j*.75;
          bar(steel,[x,1.2,z],[x,y+.09,z],.018);
          ball(0xe6a13d,x,y,z,.374,.043,.374);
        }
      }
    }
    box(dark,0,3.21,-4.65,4.72,3.74,.14);
    finish();
    // Count files once, including optional instruments. A failed transfer must
    // settle without inserting a late model after the first visible frame.
    this.total=3+roles.length;
    const track=async<A>(url:string,request:Promise<A>)=>{
      try { return await request; }
      catch(error){ console.warn('Stage asset',url,error); }
      finally { this.completed++; }
    };
    const logo=new T.Texture();
    const signReady=track(logoUrl,new T.TextureLoader().loadAsync(logoUrl)).then(texture=>{
      if(!texture) return;
      logo.image=texture.image;
      logo.needsUpdate=true;
    });
    logo.colorSpace=T.SRGBColorSpace;
    const sign=new T.Mesh(new T.PlaneGeometry(3.41,2.46),new T.MeshBasicMaterial({map:logo,transparent:true,depthWrite:false}));
    sign.position.set(0,3.82,-4.45);scene.add(sign);
    scene.add(this.bars);
    const halo=haloTexture();
    for(const side of [-1,1]){
      const pool=new T.Mesh(new T.PlaneGeometry(5.2,3.1),new T.MeshBasicMaterial({
        map:halo,transparent:true,opacity:.35,depthWrite:false,blending:T.AdditiveBlending
      }));
      pool.rotation.x=-Math.PI*.5;pool.position.set(side*3.5,.87,.3);
      this.pools.push(pool); scene.add(pool);
    }
    for(const x of [-10,-8,-6,-4.8,-3.3,-1.5,1.5,3.3,4.8,6,8,10])
      this.fixtures.push(fixture(scene,x,5.19,Math.abs(x)>4?-1.42:.18,halo));

    for(let row=0;row<4;row++) for(let i=-18;i<=18;i++){
      const phase=i*97.1+row*79.7;
      this.guest.push({x:i*.666+(row%2)*.31,y:-.04+.07*Math.sin(phase),z:2.55+row*.75+.09*Math.sin(i),phase,size:.93+.1*Math.cos(phase)});
    }
    const loader=new GLTFLoader();
    const models=new Map<string,T.Group>();
    const load=async(name:string,url:string)=>{
      const file=await track(url,loader.loadAsync(url));
      if(file) models.set(name,file.scene);
    };
    const files=[load('female',female),load('male',male),...roles.map(role=>load(role,'./stage/'+role+'.glb'))];
    Promise.all([...files,signReady]).then(()=>{
      const addPlayer=(side:number,role:string,fallback?:T.Group)=>{
        const model=models.get(role);
        const guitar=quartet?(side<0?'prs':'bass'):(side<0?'marauder':'flying');
        const instrument=models.get(guitar);
        if(model){
          try{
            this.musicians.push(guitarist(scene,side,model,instrument));
            this.ready.add(role);
            if(instrument) this.ready.add(guitar);
            return;
          }catch(error){ console.warn('Stage fallback',role,error); }
        }
        if(!fallback) return;
        this.musicians.push(guitarist(scene,side,fallback));
        this.ready.add(role);
      };
      const a=models.get('female'), b=models.get('male');
      addPlayer(-1,'lead',a??b);
      addPlayer(1,'rhythm',b??a);
      const crowd=a??b;
      if(crowd) this.people=Array.from({length:6},(_,i)=>spectator((i%2?b:a)??crowd,i,this.guest.length));
      for(const role of ['drums','singer','dance','dance2','photo','fan','fan2','fan3']){
        const model=models.get(role);
        if(!model) continue;
        try{
          if(role.startsWith('fan')){
            const style=role==='fan'?1:role==='fan2'?3:4;
            this.people.push(spectator(model,style,this.guest.length));
          }else{
            this.musicians.push(role==='drums'?drummer(scene,model):
              role==='photo'?photographer(scene,model,halo):performer(scene,model,role));
            this.ready.add(role);
          }
        }catch(error){ console.warn('Stage role',role,error); }
      }
      for(const {mesh} of this.people){
        mesh.count=0;
        mesh.frustumCulled=false;
        mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
        scene.add(mesh);
      }
    }).catch(error=>console.error('Underground models',error))
      .finally(()=>{this.assetsReady=true;});
    this.bars.frustumCulled=false;
  }

  update(time:number,state:StageState,width:number,height:number,cue?:ConcertCue) {
    const {camera,accent,swing}=this;
    const {beat,energy,ultra}=state;
    const live=cue && !this.reduced.matches && this.ready.has('lead') && this.ready.has('rhythm');
    const soloSide=this.director.frame(camera,time,beat,width,height,live?cue:{playing:false,seconds:0});
    accent.setRGB(...ultraBeam(state.ultraLook,time*1000),T.SRGBColorSpace);
    const hit=Math.exp(-5*(beat-Math.floor(beat)));
    const color=(i:number)=>ultra?accent:i%2?cyan:violet;
    this.fills.forEach((light,i)=>{
      this.pools[i].material.color.copy(color(i));
      this.pools[i].material.opacity=.33+hit*.17;
      light.color.copy(color(i));light.intensity=31+energy*16+hit*12+(ultra?38:0);
    });
    this.fixtures.forEach((set,i)=>set(.48*Math.sin(.63*time+i*1.83),color(i),.48+hit*.18+(ultra?.23:0)));
    const movement=this.performerClock.advance(time,beat);
    for(const move of this.musicians) move(beat,energy,soloSide,movement);
    swing.rotation.set(0,0,0);
    for(let i=0;i<80;i++){
      const side=i<40?-1:1;
      const k=i%40;
      const level=(.62+.3*Math.sin(k*.7+beat*2)+.18*Math.cos(beat+k*.35))*(.8+energy+.24*hit);
      swing.position.set(side*(2.67+k*.152),3.05,-4.56);
      swing.scale.set(.075,Math.max(.06,level),.02);
      swing.updateMatrix();
      this.bars.setMatrixAt(i,swing.matrix);
      this.bars.setColorAt(i,ultra?accent:k%6<3?cyan:violet);
    }
    this.bars.instanceMatrix.needsUpdate=this.bars.instanceColor!.needsUpdate=true;
    for(const {mesh} of this.people) mesh.count=0;
    if(!this.people.length) return;
    camera.updateMatrixWorld();
    this.view.setFromProjectionMatrix(this.viewProjection.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
    const cheer=T.MathUtils.smoothstep(energy,.08,.72);
    this.guest.forEach(({x,y,z,phase,size},i)=>{
      this.guestBounds.center.set(x,y+1.4,z);
      if(!this.view.intersectsSphere(this.guestBounds)) return;
      const style=Math.floor(Math.abs(Math.sin(phase*13.16+4.3))*1657)%this.people.length;
      const {mesh,weights}=this.people[style];
      const rhythm=beat*Math.PI*(style===4 || i%4===0 ? 2 : 1);
      const delay=1.26*Math.sin(phase)+.48*Math.sin(beat*.41+phase);
      const pulse=.5+.5*Math.cos(rhythm-delay);
      const burst=T.MathUtils.smoothstep(Math.sin(beat*.42+phase),-.86,.32);
      const drive=cheer*(.36+.64*burst);
      const motion=style===4 ? T.MathUtils.smoothstep(drive,0,.54)*(1-Math.pow(1-pulse,3)) : drive*pulse;
      const sway=Math.sin(beat*Math.PI*.5+phase)*drive;
      const jump=i%3===0 ? Math.max(0,1.9*pulse-.9)*.21*drive : 0;
      const yaw=Math.PI-.19*Math.sin(phase)+Math.atan2(x,z+3)+.089*sway;
      swing.position.set(x+.047*sway,y+jump-.046*drive*(1-pulse),z);
      swing.scale.setScalar(size);
      swing.rotation.set(-.054+.055*drive*Math.sin(rhythm-delay),yaw,.067*sway,'YXZ');
      swing.updateMatrix();
      weights.morphTargetInfluences![0]=2*motion*(1-motion);
      weights.morphTargetInfluences![1]=motion*motion;
      mesh.setMorphAt(mesh.count,weights);
      mesh.setMatrixAt(mesh.count++,swing.matrix);
    });
    for(const {mesh} of this.people){
      mesh.instanceMatrix.needsUpdate=true;
      mesh.morphTexture!.needsUpdate=true;
    }
  }
}
