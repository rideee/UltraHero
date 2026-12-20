import * as T from 'three';
import { clone } from 'three/addons/utils/SkeletonUtils.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import female from '../../assets/stage/female.glb?url';
import male from '../../assets/stage/male.glb?url';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { verticalFovFor } from '../render/viewport';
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

// Pose in model coordinates so the same targets work with both skeletons.
function pose(source:T.Group,style:number,motion=0) {
  const root=clone(source);
  const bone=(name:string)=>root.getObjectByName(name) as T.Bone;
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
      if(style===4 || (raised && (finger==='index'||finger==='pinky'))) continue;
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
  skin.material=new T.MeshStandardMaterial({vertexColors:true,roughness:.79});
  return {root,skin,bone,point,aim};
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

function guitarist(scene:T.Scene,side:number,source:T.Group) {
  const {root,skin,bone,point,aim}=pose(source,-1);
  const lead=side<0, ivory=0xf7dfbf,leather=0x14131e;
  const head=bone('Head'),body=bone('spine_01'),chest=bone('spine_03');
  const hair=new T.Mesh(hairdo(lead?0:1),skin.material);
  hair.position.copy(point('Head'));
  head.attach(hair);
  const guitar=new T.Group();
  guitar.position.set(-.154,1.015,.185);
  guitar.rotation.z=.33;
  const outfit=buildSet(guitar);
  const strap=[[-.063,.115,-.041],[.24,.249,.018],[.406,.344,-.025],[.419,.362,-.17]];
  for(let i=1;i<strap.length;i++){
    const a=strap[i-1],b=strap[i];
    outfit.bar(leather,a,b,.027);
    outfit.bar(0xbd8d50,[a[0],a[1],a[2]+.026],[b[0],b[1],b[2]+.026],.003);
  }
  outfit.finish();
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
  body.attach(guitar);
  const rest=[body,chest,head,guitar].map(o=>o.quaternion.clone());
  const base=guitar.position.clone();
  const pivot=bone('pelvis'), hips=pivot.position.clone();
  const hipSpace=pivot.parent!.getWorldQuaternion(new T.Quaternion()).invert();
  root.position.set(side*3.48,.88,.74);
  root.rotation.y=-side*.26;
  root.scale.setScalar(1.19);
  scene.add(root);

  // Solve the elbow/knee on a circle around the shoulder-target axis.
  // Keep the feet planted while the hips shift. Hand targets follow the strings.
  function limb(a:string,b:string,c:string,pole:T.Vector3){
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
  const limbs=['l','r'].map((suffix,i)=>{
    const k=i?-1:1, hand='hand_'+suffix,foot='foot_'+suffix;
    const planted=point(foot), flat=bone(foot).getWorldQuaternion(new T.Quaternion());
    const leg=limb('thigh_'+suffix,'calf_'+suffix,foot,new T.Vector3(k*.4,0,1));
    const arm=limb('upperarm_'+suffix,'lowerarm_'+suffix,hand,new T.Vector3(k*.84,-1,i?.31:-.36));
    const wrist=bone(hand),neutral=wrist.quaternion.clone();
    return (target:T.Vector3,fingers:T.Vector3)=>{
      leg(planted);
      bone(foot).quaternion.copy(bone('calf_'+suffix).getWorldQuaternion(new T.Quaternion()).invert().multiply(flat));
      arm(guitar.localToWorld(target));
      wrist.quaternion.copy(neutral);
      const direction=guitar.localToWorld(fingers).sub(point(hand));
      aim(hand,'middle_01_'+suffix,direction.x,direction.y,direction.z);
    };
  });
  return (beat:number,energy:number)=>{
    const phase=beat*Math.PI, pulse=phase*2+(lead?0:.45);
    const force=.32+.68*energy;
    const rock=Math.sin(phase*.5+side), dip=(1-Math.cos(pulse*(lead?.5:1)))*.5*force;
    const shift=.058*rock*force;
    pivot.position.copy(hips).add(new T.Vector3(shift,-.054*dip,0).applyQuaternion(hipSpace));
    body.quaternion.copy(rest[0]);
    body.rotateX(.08+.14*dip);
    body.rotateZ(-shift*1.6);
    chest.quaternion.copy(rest[1]);
    chest.rotateY(.15*Math.sin(phase*.5+side*.8)*force);
    head.quaternion.copy(rest[2]);
    head.rotateX(-.06+.21*force*Math.sin(pulse-.4));
    head.rotateY(-side*.24+.27*Math.sin(phase*.25));
    guitar.position.copy(base);
    guitar.quaternion.copy(rest[3]);
    guitar.rotateZ(.09*rock+.074*dip);
    const stroke=Math.sin(pulse*(lead?2:1)+.3)*(.033+.032*force);
    const fret=.56+.093*Math.tanh(2*Math.sin(phase*.5+side))+.026*Math.sin(phase);
    limbs[0](new T.Vector3(fret,-.06,.002),new T.Vector3(fret+.01,.018,.064));
    limbs[1](new T.Vector3(-.052,.084+stroke,.124),new T.Vector3(.025,stroke,.064));
  };
}

// Bake posed vertices once. Each group in the audience costs one draw call.
function audiencePose(source:T.Group,style:number,motion:number) {
  const {skin,point}=pose(source,style,motion);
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
  readonly scene=new T.Scene();
  readonly camera=new T.PerspectiveCamera(42,16/9,.05,60);
  private fixtures:ReturnType<typeof fixture>[]=[];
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
      light.position.set(side*4,2.6,-1.1);light.distance=7;scene.add(light);
      for(const u of [2.28,5.73,9.2,12.67]){
        const x=u*side, z=-2.6;
        for(const dx of [-.18,.18]) bar(steel,[x+dx,.85,z],[x+dx,5.74,z],.042);
        for(let i=0;i<12;i++){
          const dx=i%2?.18:-.18;
          bar(steel,[x+dx,.85+i*.4,z],[x-dx,1.25+i*.4,z],.022);
        }
        box(side>0?-0xbc63ff:-0x41d8ff,x+.24*side,3.08,z,.022,4.35,.03);
      }
      // Recessed bass reflex cabinets with rolled surrounds and two flared ports.
      for(const column of [4.85,6.18,10.36]){
        const x=side*column;
        for(let i=0;i<2;i++){
          const y=1.48+1.24*i;
          box(0x10121a,x,y,-.55,1.08,1.2,.72);
          box(0x242735,x,y,-.18,1.014,1.124,.025);
          for(const k of [-1,1]){
            box(0x10121a,x+k*.518,y,-.155,.044,1.17,.09);
            box(0x10121a,x,y+k*.567,-.155,1.06,.062,.09);
            for(const l of [-1,1]){
              box(steel,x+k*.498,y+l*.561,-.106,.084,.065,.017);
              ball(dark,x+k*.497,y+l*.561,-.093,.014,.014,.008);
            }
            box(0x05060c,x+k*.286,y-.439,-.161,.325,.104,.026);
          }
          const h=y+.078;
          put(flange,0x10121a,x,h,-.151,1,1,1);
          put(trim,0x505568,x,h,-.117,1,1,1);
          put(surround,0x191b25,x,h,-.125,1,1,1);
          put(cone,0x414758,x,h,-.153,1,1,1);
          ball(0x131520,x,h,-.128,.134,.134,.065);
          for(let j=0;j<8;j++){
            const a=j*Math.PI/4;
            ball(steel,x+.419*Math.cos(a),h+.419*Math.sin(a),-.114,.012,.012,.008);
          }
          box(steel,x,y-.445,-.144,.109,.039,.014);
          box(-0xd58745,x,y-.445,-.133,.06,.009,.008);
        }
      }
      for(const row of [0,1]){
        const x=side*(7.5+row*.55);
        box(-0xff6a37,x,3,-4.74,.07,3.7,.06);
      }
      // Guitars feed a pair of tube heads and a floor monitor on each wing.
      for (const column of [4.85,6.18,10.36]){
        const x=side*column;
        box(dark,x,3.54,-.58,1.04,.36,.63);
        box(0x966948,x,3.49,-.246,.94,.096,.021);
        for(let i=-4;i<=4;i++) ball(i===4?-0xff7140:steel,x+i*.096,3.49,-.228,.024,.024,.017);
        for(let i=0;i<4;i++) box(0x303443,x,3.59+i*.025,-.235,.87,.008,.01);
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
      // Microphone stands.
      const x=side*2.54;
      bar(steel,[x,.86,1.14],[x,2.5,1.14],.015);
      bar(steel,[x,2.46,1.14],[x+.205*side,2.62,1.05],.014);
      ball(dark,x+.205*side,2.62,1.05,.067,.033,.036);
      for(const d of [-1,1]) bar(steel,[x,1,1.14],[x+d*.235,.87,1.14],.018);

    }
    // Drum riser, chrome rims, toms and hammered brass cymbals.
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
    box(dark,0,3.21,-4.65,4.72,3.74,.14);
    finish();
    const logo=new T.TextureLoader().load(logoUrl);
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
    Promise.all([loader.loadAsync(female),loader.loadAsync(male)]).then(([a,b])=>{
      this.musicians.push(guitarist(scene,-1,a.scene),guitarist(scene,1,b.scene));
      this.people=Array.from({length:6},(_,i)=>spectator(i%2?b.scene:a.scene,i,this.guest.length));
      for(const {mesh} of this.people){
        mesh.count=0;
        mesh.frustumCulled=false;
        mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
        scene.add(mesh);
      }
    }).catch(error=>console.error('Underground models',error));
    this.bars.frustumCulled=false;
  }

  update(time:number,state:StageState,width:number,height:number) {
    const {camera,accent,swing}=this;
    const {beat,energy,ultra}=state;
    camera.aspect=width/height;
    camera.fov=verticalFovFor(43,width,height);
    camera.updateProjectionMatrix();
    camera.position.set(Math.sin(time*.17)*.72,3.63+.13*Math.cos(time*.21),9.78+.38*Math.cos(time*.2));
    camera.lookAt(0,2.41,0);
    accent.setRGB(...ultraBeam(state.ultraLook,time*1000),T.SRGBColorSpace);
    const hit=Math.exp(-5*(beat-Math.floor(beat)));
    const color=(i:number)=>ultra?accent:i%2?cyan:violet;
    this.fills.forEach((light,i)=>{
      this.pools[i].material.color.copy(color(i));
      this.pools[i].material.opacity=.33+hit*.17;
      light.color.copy(color(i));light.intensity=31+energy*16+hit*12+(ultra?38:0);
    });
    this.fixtures.forEach((set,i)=>set(.48*Math.sin(.63*time+i*1.83),color(i),.48+hit*.18+(ultra?.23:0)));
    for(const move of this.musicians) move(beat,energy);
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
      const style=(i+Math.floor(i/7)*3+Math.floor(i/37))%this.people.length;
      const {mesh,weights}=this.people[style];
      const rhythm=beat*Math.PI*(style===4 || i%4===0 ? 2 : 1);
      const delay=.46*Math.sin(phase)+.23*Math.sin(beat*.41+phase);
      const pulse=.5+.5*Math.cos(rhythm-delay);
      const burst=T.MathUtils.smoothstep(Math.sin(beat*.42+phase),-.86,.32);
      const drive=cheer*(.36+.64*burst);
      const motion=style===4 ? T.MathUtils.smoothstep(drive,0,.54)*(1-Math.pow(1-pulse,3)) : drive*pulse;
      const sway=Math.sin(beat*Math.PI*.5+phase)*drive;
      const jump=i%3===0 ? Math.max(0,1.9*pulse-.9)*.145*drive : 0;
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
