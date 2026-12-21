import * as T from 'three';
import { Performer, type Act, type Artist } from './performer';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { ConcertDirector, bandMarks, type ConcertCue } from './venueCamera';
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

// Solve in instrument-local metres. X runs across the strings (downwards),
// Y along the neck and Z out of the soundboard.
function stringArm(model:T.Group,instrument:T.Group,left:boolean,lead:boolean){
  const bone=(part:string)=>model.getObjectByName('mixamorig'+(left?'Left':'Right')+part)!;
  const arm=bone('Arm'), elbow=bone('ForeArm'), wrist=bone('Hand');
  const digit=(name:string)=>[1,2,3,4].map(i=>bone('Hand'+name+i));
  const fingers=digit('Index'), thumb=digit('Thumb');
  const others=lead?['Middle','Ring','Pinky'].map(digit):[];
  const bones=[arm,elbow,wrist,...fingers,...thumb,...others.flat()];
  const saved=bones.map(b=>b.quaternion.clone());
  let applied=false;
  const point=(b:T.Object3D)=>instrument.worldToLocal(b.getWorldPosition(new T.Vector3())).multiplyScalar(instrument.scale.x);
  const orient=(b:T.Object3D,end:T.Object3D,dir:T.Vector3)=>{
    const from=point(end).sub(point(b)).normalize();
    const local=b.getWorldQuaternion(new T.Quaternion()).invert().multiply(instrument.getWorldQuaternion(new T.Quaternion()));
    b.quaternion.multiply(new T.Quaternion().setFromUnitVectors(
      from.applyQuaternion(local),dir.normalize().applyQuaternion(local)));
  };
  return {
    restore(){
      if(applied) bones.forEach((b,i)=>b.quaternion.copy(saved[i]));
    },
    solve(){
      bones.forEach((b,i)=>saved[i].copy(b.quaternion));
      applied=true;
      const handRotation=wrist.getWorldQuaternion(new T.Quaternion());
      const shoulder=point(arm), bend=point(elbow), hand=point(wrist), palm=point(fingers[0]);
      const u=shoulder.distanceTo(bend), v=bend.distanceTo(hand);
      const slide=T.MathUtils.clamp(palm.y,lead?.17:.105,lead?.335:.385);
      const stroke=T.MathUtils.clamp(palm.x,-.032,.032);
      const target=left ? new T.Vector3(lead?.085:.062,slide,lead?-.094:-.036)
        : new T.Vector3((lead?-.117:-.085)+stroke*.5,lead?-.33:-.415,.123);
      const axis=target.clone().sub(shoulder);
      const d=T.MathUtils.clamp(axis.length(),Math.abs(u-v)+.002,u+v-.002);
      axis.normalize();
      const along=(u*u-v*v+d*d)/(2*d);
      const pole=left ? new T.Vector3(.7,.5,-1) : new T.Vector3(-.42,-1.45,.38);
      pole.addScaledVector(axis,-pole.dot(axis)).setLength(Math.sqrt(Math.max(0,u*u-along*along)));
      orient(arm,elbow,axis.multiplyScalar(along).add(pole));
      orient(elbow,wrist,target.clone().sub(point(elbow)));
      wrist.quaternion.copy(wrist.parent!.getWorldQuaternion(new T.Quaternion()).invert().multiply(handRotation));
      const knuckle=left ? new T.Vector3(.048,slide,.054) : new T.Vector3(-.026+stroke,-.355,.085);
      if(lead){
        if(left) knuckle.set(.052,slide,.063);
        else knuckle.set(-.008+stroke,-.23,.079);
      }
      orient(wrist,fingers[0],knuckle.sub(point(wrist)));
      if(lead && left){
        // Roll the fretting hand around the index metacarpal so the other
        // fingers follow the neck instead of fanning out below the strings.
        const axis=point(fingers[0]).sub(point(wrist)).normalize();
        const span=point(others[2][0]).sub(point(fingers[0])).projectOnPlane(axis).normalize();
        const along=new T.Vector3(0,-1,0).projectOnPlane(axis).normalize();
        const roll=Math.atan2(axis.dot(span.clone().cross(along)),span.dot(along));
        const local=wrist.getWorldQuaternion(new T.Quaternion()).invert().multiply(instrument.getWorldQuaternion(new T.Quaternion()));
        wrist.rotateOnAxis(axis.applyQuaternion(local),roll);
      }
      const curl=lead && left ? [[-1,-.05,.06],[-1,0,-.25],[-.5,0,-.9]] : left ? [[-.78,-.46,.04],[-.83,-.35,-.06],[-.54,-.27,-.42]]
        : [[.67,.61,-.14],[.2,.35,-.36],[-.57,-.72,.24]];
      const brace=lead && left ? [[-.8,.12,.48],[-.91,.16,.28],[-.75,.2,.39]] : left ? [[-1,.24,-1.45],[-.8,.65,-.03],[-.42,.9,.32]]
        : [[.35,.8,-.25],[.72,.3,-.24],[.78,-.3,-.19]];
      brace.forEach((dir,i)=>orient(thumb[i],thumb[i+1],new T.Vector3(...dir)));
      [fingers,...others].forEach((chain,j)=>{
        // Shorter fingers start farther behind the fretboard.
        const reach=left && j ? [[-1,0,.24*j],[-1,0,-.12],[-.65,0,-.68]] : curl;
        reach.forEach((dir,i)=>orient(chain[i],chain[i+1],new T.Vector3(...dir)));
      });
    }
  };
}

type Decks=Partial<Record<Artist,Performer>>;

function addStringPlayer(decks:Decks,scene:T.Scene,model:T.Group,clips:T.AnimationClip[],instrument:T.Group,role: "lead"|"rhythm"){
  const root=new T.Group();
  scene.add(root);
  const lead=role==='lead';
  const mark=bandMarks[role];
  root.position.set(mark.x,.86,mark.z);
  root.rotation.y=lead?-.42:.4;
  root.add(model,instrument);
  model.scale.setScalar(114);
  instrument.scale.setScalar(lead?.63:.68);
  const arms=[stringArm(model,instrument,false,lead),stringArm(model,instrument,true,lead)];
  const mixer=new T.AnimationMixer(model);
  // Alternate upright takes with bends, dance steps and the longer finale.
  const order=lead?[1,4,0,6,2,7,3,5]:[0,5,2,7,1,6,3,8,4];
  const actions=order.map(i=>{
    const clip=T.AnimationClip.findByName(clips,'play0'+i);
    if(!clip) throw new Error('Missing instrument animation '+i);
    return mixer.clipAction(clip);
  });
  const deck=decks[role]=new Performer(mixer,actions,.68);
  let last=0;
  const joint=(name:string)=>model.getObjectByName('mixamorig'+name)!;
  const hands=['RightHandIndex1','LeftHandIndex1','LeftFoot','RightFoot','Hips'].map(joint);
  const [pick,fret,l,r,hips]=hands.map(()=>new T.Vector3());
  const points=[pick,fret,l,r,hips];
  const neck=new T.Vector3(),across=new T.Vector3(),face=new T.Vector3(),basis=new T.Matrix4();
  const right=joint('RightArm'),left=joint('LeftArm');
  const lateral=new T.Vector3(),front=new T.Vector3(),waist=new T.Vector3();
  const thighs=['RightUpLeg','LeftUpLeg','RightLeg','LeftLeg'].map(joint);
  const legs=thighs.map(()=>new T.Vector3());
  const bridge=new T.Vector3(),origin=new T.Vector3(),rotation=new T.Quaternion();
  return (time:number,waiting=false)=>{
    for(const arm of arms) arm.restore();
    const dt=deck.update(last?T.MathUtils.clamp(time-last,0,.1):0,waiting?'wait':'play');
    last=time;
    model.position.set(0,0,0);
    model.updateWorldMatrix(true,true);
    hands.forEach((hand,i)=>root.worldToLocal(hand.getWorldPosition(points[i])));
    // Retain the steps and pelvic motion, limiting drift towards the highway.
    model.position.set(T.MathUtils.clamp(hips.x,-.32,.32)-hips.x,.14-Math.min(l.y,r.y),
      T.MathUtils.clamp(hips.z,-.24,.24)-hips.z);
    pick.add(model.position);
    fret.add(model.position);
    if(lead){
      // During turns the hands can cross the torso. Anchor the Explorer to
      // the waist, retaining the take's neck lift in the player's own frame.
      root.worldToLocal(left.getWorldPosition(lateral));
      lateral.sub(root.worldToLocal(right.getWorldPosition(origin)));
      lateral.y=0;
      lateral.normalize();
      front.set(-lateral.z,0,lateral.x);
      waist.copy(hips).add(model.position);
      const height=T.MathUtils.clamp(pick.y-waist.y,-.06,.22);
      const lift=T.MathUtils.clamp(fret.y-pick.y,.04,.56);
      pick.copy(waist).addScaledVector(lateral,-.15).addScaledVector(front,.307);
      pick.y+=height;
      fret.copy(pick).addScaledVector(lateral,.55).addScaledVector(front,.065);
      fret.y+=lift;
    }else{
      // The bass hangs from a strap. Follow the pelvis and shoulders,
      // not the picking wrist, which can cross the body during a strum.
      thighs.forEach((j,i)=>root.worldToLocal(j.getWorldPosition(legs[i])).add(model.position));
      lateral.subVectors(legs[1],legs[0]);
      const shoulders=root.worldToLocal(left.getWorldPosition(origin))
        .sub(root.worldToLocal(right.getWorldPosition(front)));
      lateral.normalize().lerp(shoulders.normalize(),.36);
      lateral.y=0;
      lateral.normalize();
      front.set(-lateral.z,0,lateral.x);
      waist.copy(hips).add(model.position);
      const lift=T.MathUtils.clamp((fret.y-pick.y)*.65,.06,.42);
      const height=T.MathUtils.clamp((pick.y-waist.y)*.35,.04,.14);
      pick.copy(waist).addScaledVector(lateral,-.15).addScaledVector(front,.335);
      pick.y+=height;
      fret.copy(pick).addScaledVector(lateral,.6).addScaledVector(front,.075);
      fret.y+=lift;
    }
    // Filter the picking hand independently so a strum does not swing the neck.
    if(!dt || !lead) bridge.copy(pick);
    else bridge.lerp(pick,1-Math.exp(-dt*8));
    neck.subVectors(fret,bridge).normalize();
    face.copy(front);
    across.crossVectors(neck,face).normalize();
    face.crossVectors(across,neck);
    // Tilt the top edge back towards the chest when the picking shoulder
    // recedes. Leave the fretting hand on the same neck axis.
    const shoulder=root.worldToLocal(right.getWorldPosition(origin)).sub(bridge);
    const tilt=T.MathUtils.clamp(Math.atan2(-shoulder.dot(face),-shoulder.dot(across))-.11,0,lead?.28:.19);
    across.applyAxisAngle(neck,-tilt);
    face.crossVectors(across,neck);
    rotation.setFromRotationMatrix(basis.makeBasis(across,neck,face));
    origin.copy(bridge).addScaledVector(neck,lead?.265:.35).addScaledVector(face,-.069);
    const blend=dt ? 1-Math.exp(-dt*(lead?32:13)) : 1;
    instrument.position.lerp(origin,blend);
    instrument.quaternion.slerp(rotation,blend);
    if(!lead){
      // Check the actual smoothed plane against both upper thighs.
      face.set(0,0,1).applyQuaternion(instrument.quaternion);
      let push=0;
      for(let i=0;i<2;i++){
        const thigh=legs[i].lerp(legs[i+2],.22);
        push=Math.max(push,.165+thigh.sub(instrument.position).dot(face));
      }
      instrument.position.addScaledVector(face,push);
    }
    for(const arm of arms) arm.solve();
  };
}

function addDrummer(decks:Decks,scene:T.Scene,model:T.Group,clips:T.AnimationClip[],kit:T.Group,stick:T.Group){
  const root=new T.Group();
  root.position.set(bandMarks.drums.x,bandMarks.drums.y,bandMarks.drums.z);
  root.rotation.y=-.22;
  model.scale.setScalar(114);
  model.rotation.y=-.3;
  kit.rotation.y=Math.PI;
  kit.scale.set(.88,.98,.98);
  kit.position.set(-.21,.643,.47);
  root.add(model,kit);
  const mixer=new T.AnimationMixer(model);
  const actions=clips.map(clip=>mixer.clipAction(clip));
  const deck=decks.drums=new Performer(mixer,actions,.22);
  let last=0;
  const joint=(name:string)=>model.getObjectByName('mixamorig'+name)!;
  const point=(bone:T.Object3D,v:T.Vector3)=>root.worldToLocal(bone.getWorldPosition(v));
  const hips=joint('Hips'),seat=new T.Vector3();
  const hands=['Right','Left'].map((side,i)=>{
    const baton=i?stick.clone():stick;
    baton.scale.set(.28,.31,.31);
    root.add(baton);
    const thumb=joint(side+'HandThumb3'),indexFinger=joint(side+'HandIndex2');
    const base=joint(side+'HandIndex1'),tip=joint(side+'HandIndex3');
    const knuckle=new T.Vector3(),finger=new T.Vector3();
    const wrist=joint(side+'Hand');
    const saved=indexFinger.quaternion.clone(), savedWrist=wrist.quaternion.clone();
    const axis=new T.Vector3(),adjust=new T.Quaternion(),space=new T.Quaternion();
    const fingertip=joint(side+'HandIndex4');
    const x=new T.Vector3(1,0,0),a=new T.Vector3(),b=new T.Vector3(),dir=new T.Vector3();
    // In this kit the crossed right arm plays the hi-hat and the left the snare.
    // Use wrist height for the backswing, pivoting between the thumb and index finger.
    const strike=i?new T.Vector3(.13,.77,.53):new T.Vector3(.41,.97,.51);
    return {restore(){
      indexFinger.quaternion.copy(saved);
      wrist.quaternion.copy(savedWrist);
    },solve(){
      savedWrist.copy(wrist.quaternion);
      saved.copy(indexFinger.quaternion);
      point(thumb,a);
      point(indexFinger,b);
      point(base,knuckle);
      point(tip,finger);
      // Centre the shaft in the opening, slightly behind the thumb pad.
      const grip=baton.position.lerpVectors(a,b,.52).lerp(knuckle,.22).lerp(finger,.22);
      const lift=T.MathUtils.clamp((grip.y-(i?.82:1.02))*2.2,0,.37);
      dir.subVectors(strike,grip);
      // Solve elevation for a fixed tip reach, instead of pushing the stick
      // through the head as the hand moves closer to it.
      const rise=T.MathUtils.clamp((dir.y+lift)/.401,-.9,.94);
      dir.y=0;
      dir.setLength(Math.sqrt(1-rise*rise));
      dir.y=rise;
      // Rotate the palm towards the shaft before finding its final centre.
      // Preserve the animated wrist when the fingers are already aligned.
      axis.subVectors(b,knuckle).cross(finger.clone().sub(b)).normalize();
      if(axis.dot(dir)<0) axis.negate();
      wrist.getWorldQuaternion(space).invert().multiply(root.getWorldQuaternion(adjust));
      adjust.setFromUnitVectors(axis.applyQuaternion(space),dir.clone().applyQuaternion(space));
      wrist.quaternion.multiply(new T.Quaternion().rotateTowards(adjust,.55));
      point(thumb,a);
      point(indexFinger,b);
      point(tip,finger);
      point(base,knuckle);
      grip.lerpVectors(b,finger,.66).lerp(knuckle,.18).lerp(a,.28);
      grip.addScaledVector(dir,.135);
      baton.quaternion.setFromUnitVectors(x,dir);
      // Close the index chain round the shaft rather than the fingertip.
      const end=point(fingertip,finger);
      const radial=end.clone().sub(grip).projectOnPlane(dir);
      const correction=radial.clone().setLength(Math.max(0,radial.length()-.025)*.95);
      const local=indexFinger.getWorldQuaternion(new T.Quaternion()).invert().multiply(root.getWorldQuaternion(new T.Quaternion()));
      const from=end.sub(b);
      const to=from.clone().sub(correction).normalize().applyQuaternion(local);
      indexFinger.quaternion.multiply(new T.Quaternion().setFromUnitVectors(from.normalize().applyQuaternion(local),to));
    }};
  });
  scene.add(root);
  return (time:number,waiting=false)=>{
    for(const hand of hands) hand.restore();
    deck.update(last?T.MathUtils.clamp(time-last,0,.1):0,waiting?'wait':'play');
    last=time;
    model.position.set(0,0,0);
    point(hips,seat);
    model.position.set(.055-seat.x,-.05,.075-seat.z);
    for(const hand of hands) hand.solve();
  };
}

// Sample the support hull of each boot in bind space once. At runtime
// skin just those points, including the toe joint, in the singer's frame.
function bootFloor(model:T.Group,root:T.Group){
  const skin=model.getObjectByProperty('isSkinnedMesh',true) as T.SkinnedMesh|undefined;
  if(!skin) return;
  const pos=skin.geometry.getAttribute('position');
  skin.geometry.computeBoundingBox();
  const bounds=skin.geometry.boundingBox!;
  const cutoff=bounds.min.y+(bounds.max.y-bounds.min.y)*.10;
  const support=new Set<number>();
  for(const sign of [-1,1]){
    for(let i=0;i<16;i++){
      const dx=Math.cos(i*Math.PI/8),dz=Math.sin(i*Math.PI/8);
      for(const dy of [-4,-1,-.3,0]){
        let best=-Infinity,index=-1;
        for(let j=0;j<pos.count;j++){
          if(pos.getY(j)>cutoff || pos.getX(j)*sign<0) continue;
          const projection=dx*pos.getX(j)+dy*pos.getY(j)+dz*pos.getZ(j);
          if(projection>best){best=projection;index=j;}
        }
        if(index>=0) support.add(index);
      }
    }
  }
  const v=new T.Vector3(), local=new T.Matrix4();
  return ()=>{
    skin.updateMatrixWorld(true);
    local.copy(root.matrixWorld).invert().multiply(skin.matrixWorld);
    let floor=Infinity;
    for(const i of support) floor=Math.min(floor,skin.getVertexPosition(i,v).applyMatrix4(local).y);
    return floor;
  };
}

function addVocalist(decks:Decks,scene:T.Scene,model:T.Group,clips:T.AnimationClip[],mic:T.Group,role:'singer'|'singer2'){
  const root=new T.Group();
  const mark=bandMarks[role], second=role==='singer2';
  root.position.set(mark.x,.86,mark.z);
  root.rotation.y=second?-.24:.24;
  model.scale.setScalar(second?106:114);
  root.add(model,mic);
  const mixer=new T.AnimationMixer(model);
  const takes=(prefix:string)=>clips.filter(c=>c.name.startsWith(prefix)).map(c=>mixer.clipAction(c));
  const vocals=takes('sing'),dances=takes('dance');
  const idle3=second?undefined:takes('idle')[2];
  const rest=second?{name:'dance7',time:6.924}:{name:'dance5',time:15.52};
  const deck=decks[role]=new Performer(mixer,[...vocals,...dances,...takes('idle'),...takes('wave')],.37,rest,second?1.02:1.18);
  let last=0;
  const bone=(name:string)=>model.getObjectByName('mixamorig'+name)!;
  const joints=['Hips','LeftFoot','RightFoot','RightHandIndex1','RightHandIndex3','Head'].map(bone);
  // The female rig has one shared finger chain on each hand. Limit
  // its rotation relative to bind pose instead of twisting all fingers.
  const fingers=second?['Left','Right'].flatMap(side=>[1,2,3].map(i=>{
    const joint=bone(side+'HandIndex'+i);
    return {joint,rest:joint.quaternion.clone(),right:side==='Right'};
  })):[];
  const arms=['Right','Left'].map(side=>{
    const elbow=bone(side+'ForeArm'), upper=bone(side+'Arm'), wrist=bone(side+'Hand');
    return {elbow,upper,wrist};
  });
  const corrected=[joints[0],...arms.flatMap(a=>[a.upper,a.elbow]),...fingers.map(f=>f.joint)];
  const saved=corrected.map(j=>j.quaternion.clone());
  const previousHip=joints[0].quaternion.clone();
  let turning=false;
  const point=(j:T.Object3D)=>root.worldToLocal(j.getWorldPosition(new T.Vector3()));
  const turn=(joint:T.Object3D,end:T.Object3D,delta:T.Vector3)=>{
    const from=point(end).sub(point(joint));
    const local=joint.getWorldQuaternion(new T.Quaternion()).invert().multiply(root.getWorldQuaternion(new T.Quaternion()));
    const to=from.clone().add(delta).normalize().applyQuaternion(local);
    joint.quaternion.multiply(new T.Quaternion().setFromUnitVectors(from.normalize().applyQuaternion(local),to));
  };
  const thumb=second?undefined:bone('RightHandThumb3');
  // Read every grip landmark in the same model frame, before correcting
  // root motion. Otherwise the thumb receives the hip offset twice.
  if(thumb) joints.push(thumb);
  const points=joints.map(()=>new T.Vector3());
  const [hip,l,r,index,tip,head]=points;
  const axis=new T.Vector3(0,1,0),dir=new T.Vector3();
  const headRotation=new T.Quaternion(), inverse=new T.Quaternion();
  const sole=second?undefined:bootFloor(model,root);
  scene.add(root);
  return (time:number,mode:Act)=>{
    corrected.forEach((j,i)=>j.quaternion.copy(saved[i]));
    const elapsed=deck.update(last?T.MathUtils.clamp(time-last,0,.1):0,mode);
    corrected.forEach((j,i)=>saved[i].copy(j.quaternion));
    // Bound the change of pelvis orientation through a turn, including
    // transitions whose two source clips face opposite directions.
    if(!second && !elapsed && turning && deck.paused){
      joints[0].quaternion.copy(previousHip);
    }else if(!second && elapsed && (mode==='dance' || turning)){
      previousHip.rotateTowards(joints[0].quaternion,elapsed*4.6);
      turning=previousHip.angleTo(joints[0].quaternion)>.001;
      joints[0].quaternion.copy(previousHip);
    }else{
      previousHip.copy(joints[0].quaternion);
      turning=false;
    }
    const weight=vocals.reduce((sum,a)=>sum+(a.isRunning()?a.getEffectiveWeight():0),0);
    for(const {joint,rest,right} of fingers){
      const angle=joint.quaternion.angleTo(rest);
      const limit=right?.38+weight*.65:.38;
      if(angle>limit) joint.quaternion.slerp(rest,1-limit/angle);
    }
    last=time;
    model.position.set(0,0,0);
    model.updateWorldMatrix(true,true);
    const relax=second?0:(idle3?.isRunning()?idle3.getEffectiveWeight():0);
    if(relax>0) arms.forEach(({upper,wrist},i)=>turn(upper,wrist,new T.Vector3((i?1:-1)*.034*relax,0,0)));
    joints.forEach((j,i)=>root.worldToLocal(j.getWorldPosition(points[i])));
    const offset=new T.Vector3(T.MathUtils.clamp(hip.x,-.28,.28)-hip.x,.13-Math.min(l.y,r.y),
      T.MathUtils.clamp(hip.z,-.2,.2)-hip.z);
    if(sole){
      const bottom=sole();
      if(Number.isFinite(bottom)) offset.y=-.001-bottom;
    }
    mic.visible=weight>.05;
    if(!mic.visible){model.position.copy(offset);return;}
    const grip=mic.position.lerpVectors(index,tip,.5);
    if(thumb) grip.lerp(points[6],.44);
    else grip.lerp(point(arms[0].wrist),.22);
    // Track the mouth in head space, even when the performer turns sideways.
    joints[5].getWorldQuaternion(headRotation);
    root.getWorldQuaternion(inverse).invert();
    const forward=new T.Vector3(0,0,1).applyQuaternion(headRotation).applyQuaternion(inverse);
    const mouth=new T.Vector3(0,.045,second?.15:.166).applyQuaternion(headRotation).applyQuaternion(inverse).add(head);
    // Keep the grille outside the lips. Move the arm with the handle.
    const {upper,elbow,wrist}=arms[0];
    const clearance=second?.158:.164;
    const push=clearance-grip.clone().sub(mouth).dot(forward);
    if(push>0){
      const delta=forward.multiplyScalar(Math.min(.16,push)*weight);
      turn(upper,wrist,delta.clone().multiplyScalar(.64));
      turn(elbow,wrist,delta.multiplyScalar(.36));
      grip.lerpVectors(point(joints[3]),point(joints[4]),.5);
      if(thumb) grip.lerp(point(thumb),.44);
      else grip.lerp(point(wrist),.22);
    }
    dir.subVectors(mouth,grip);
    const distance=dir.length();
    dir.normalize();
    if(second){
      // Fold the shared fingertips around the handle, leaving the
      // knuckles in place so they remain aligned with the thumb.
      const mid=fingers[4].joint, end=fingers[5].joint;
      const inward=grip.clone().sub(point(mid)).projectOnPlane(dir);
      turn(mid,end,inward.multiplyScalar(.94*weight));
      turn(end,bone('RightHandIndex4'),point(wrist).sub(point(end)).projectOnPlane(dir).multiplyScalar(.33*weight));
    }
    const scale=second?.14:.133;
    mic.scale.setScalar(scale*Math.min(1,weight*2));
    mic.quaternion.setFromUnitVectors(axis,dir);
    model.position.copy(offset);
    grip.addScaledVector(dir,T.MathUtils.clamp(distance-scale*.96-.012,-.025,.04)).add(model.position);
  };
}

const roles:string[] = import.meta.env.STAGE_ROLES ?? [];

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
  private sung=false;
  private animateDrums?: ReturnType<typeof addDrummer>;
  private vocalists: ReturnType<typeof addVocalist>[]=[];
  get hasVocals(){return this.vocalists.length===2;}
  private animateLead?: ReturnType<typeof addStringPlayer>;
  private animateBass?: ReturnType<typeof addStringPlayer>;
  private pools:T.Mesh<T.PlaneGeometry,T.MeshBasicMaterial>[]=[];
  private swing=new T.Object3D();
  private fills=[new T.PointLight(),new T.PointLight()];
  private spots:T.SpotLight[]=[];
  private accent=new T.Color();
  private bars=new T.InstancedMesh(boxGeo,new T.MeshBasicMaterial(),80);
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
      if(side>0 && roles.includes('kit')) light.position.set(6.32,3.98,-.52);
      else light.position.set(side*5.4,2.6,-1.1);
      light.distance=7;scene.add(light);
      for(const u of [2.28,5.73,9.2,12.67]){
        const x=u*side, z=-2.6;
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
    }
    if(roles.includes('kit')){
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
    }else{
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
    this.total=1+roles.length;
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
      pool.rotation.x=-Math.PI*.5;pool.position.set(side*4.8,.87,-.04);
      this.pools.push(pool); scene.add(pool);
    }
    for(const x of [-10,-8,-6,-4.8,-3.3,-1.5,1.5,3.3,4.8,6,8,10])
      this.fixtures.push(fixture(scene,x,5.19,Math.abs(x)>4?-1.42:.18,halo));

    const loader=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
    const files=roles.map(role=>{
      const url='./'+(import.meta.env.STAGE_FILES?.[role] ?? 'stage/'+role+'.glb');
      return track(url,loader.loadAsync(url));
    });
    Promise.all([signReady,...files] as const).then(([, ...assets])=>{
      const asset=(name:string)=>assets[roles.indexOf(name)];
      const player=asset('rockstar'),bass=asset('instrument');
      const drummer=asset('drummer'),kit=asset('kit'),stick=asset('stick');
      const guitarist=asset('guitarist'),guitar=asset('explorer');
      const singer=asset('singer'),singer2=asset('singer2'),mic=asset('mic');
      // FBX defaults differ by exporter, including a metallic singer and
      // doubled specular tint. Preserve authored roughness and normal maps.
      for(const actor of [player,guitarist,drummer,singer,singer2]){
        actor?.scene.traverse(node=>{
          if(!(node instanceof T.SkinnedMesh)) return;
          for(const mat of Array.isArray(node.material)?node.material:[node.material]){
            if(!(mat instanceof T.MeshStandardMaterial)) continue;
            // Keep the new singer's packed occlusion, roughness and metalness
            // and skip the forehead patch specific to the old face UVs.
            if((actor===singer2 && mat.name==='VocalistBustier') || (actor===player && mat.name==='GothicBassist')) continue;
            mat.metalness=0;
            mat.roughness=mat.roughnessMap?1:.65;
            if(actor===singer2 && mat.normalMap){
              mat.normalScale.set(.16,.16);
              // Soften the baked seam on the forehead in bind coordinates.
              mat.onBeforeCompile=shader=>{
                shader.vertexShader='varying vec3 restPosition;\n'+shader.vertexShader.replace(
                  '#include <begin_vertex>', '#include <begin_vertex>\nrestPosition=position*100.;');
                shader.fragmentShader='varying vec3 restPosition;\n'+shader.fragmentShader.replace(
                  '#include <map_fragment>', `#include <map_fragment>
                  float brow=smoothstep(.807,.824,restPosition.y)*(1.-smoothstep(.858,.878,restPosition.y));
                  brow*=smoothstep(.074,.091,restPosition.z)*(1.-smoothstep(.053,.07,abs(restPosition.x)));
                  brow*=smoothstep(.08,.26,diffuseColor.r);
                  diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.46,.312,.25),.8*brow);`);
              };
            }
            if(mat instanceof T.MeshPhysicalMaterial){
              mat.specularColor.set(0xffffff);
              mat.specularIntensity=1;
            }
          }
        });
      }
      if(singer && singer2 && mic){
        this.vocalists=[
          addVocalist(this.performers,scene,singer.scene,singer.animations,mic.scene,'singer'),
          addVocalist(this.performers,scene,singer2.scene,singer2.animations,mic.scene.clone(),'singer2')
        ];
        this.ready.add('singer');
        this.ready.add('singer2');
      }
      if(guitarist && guitar){
        this.animateLead=addStringPlayer(this.performers,scene,guitarist.scene,guitarist.animations,guitar.scene,'lead');
        this.ready.add('lead');
      }
      if(player && bass){
        this.animateBass=addStringPlayer(this.performers,scene,player.scene,player.animations,bass.scene,'rhythm');
        this.ready.add('bass');
        this.ready.add('rhythm');
      }
      if(drummer && kit && stick){
        this.animateDrums=addDrummer(this.performers,scene,drummer.scene,drummer.animations,kit.scene,stick.scene);
        this.ready.add('drums');
      }
    }).catch(error=>console.error('Stage models',error))
      .finally(()=>{this.assetsReady=true;});
    this.bars.frustumCulled=false;
  }

  update(time:number,state:StageState,width:number,height:number,cue?:ConcertCue) {
    const {camera,accent,swing}=this;
    const {beat,energy,ultra}=state;
    const live=cue && !this.reduced.matches && this.ready.has('rhythm');
    this.director.frame(camera,time,beat,width,height,live?cue:{playing:false,seconds:0});
    accent.setRGB(...ultraBeam(state.ultraLook,time*1000),T.SRGBColorSpace);
    const hit=Math.exp(-5*(beat-Math.floor(beat)));
    const color=(i:number)=>ultra?accent:i%2?cyan:violet;
    this.spots.forEach((spot,i)=>{
      spot.color.set(0xffeadc).lerp(accent,ultra?.46:0);
      spot.target.position.x=spot.position.x/.8+.16*Math.sin(time*.7+i);
    });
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
    this.animateBass?.(time,waiting);
    this.animateLead?.(time,waiting);
    this.animateDrums?.(time,waiting);
    if(this.hasVocals){
      // In free camera mode demonstrate the roles without loading a song.
      const vocal=cue ? cue.vocal : (['singer','dance','singer2','both'] as const)[Math.floor(beat/16)%4];
      if(!cue || waiting) this.sung=false;
      else if(vocal && vocal!=='dance') this.sung=true;
      const idle=cue && !this.sung;
      this.vocalists[0](time,cue?.farewell?'wave':idle?'wait':vocal==='singer' || vocal==='both'?'sing':'dance');
      this.vocalists[1](time,cue?.farewell?'wave':idle?'wait':vocal==='singer2' || vocal==='both'?'sing':'dance');
    }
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
  }
}
