import * as T from 'three';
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
function buildSet(group: T.Object3D) {
  const batches = new Map<number,T.BufferGeometry[]>();
  function put(shape:T.BufferGeometry, color:number, x:number,y:number,z:number,
    w:number,h:number,d:number, rotation = new T.Quaternion()) {
    const geo = shape.clone();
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
    for(const [color,parts] of batches) {
      const mat = color < 0 ? new T.MeshBasicMaterial({color:-color}) :
        new T.MeshStandardMaterial({color,roughness:color===steel?.33:.69,metalness:color===steel?.54:.06});
      group.add(new T.Mesh(mergeGeometries(parts),mat));
      parts.forEach(part=>part.dispose());
    }
  }
  return {box,bar,ball,finish};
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

function guitarist(scene:T.Scene,side:number) {
  const root=new T.Group(),body=new T.Group();
  scene.add(root);root.add(body);
  root.position.set(side*3.48,.87,.74);
  root.rotation.y=-side*.26;
  root.scale.setScalar(1.12);
  const skin=0x9b624c, denim=0x202335, hair=0x160f1c;
  const legs=buildSet(root);
  for(const k of [-1,1]){
    legs.bar(denim,[k*.095,.88,0],[k*.23,.47,.06],.105);
    legs.bar(denim,[k*.23,.49,.06],[k*.31,.09,-.04],.085);
    legs.ball(dark,k*.31,.065,.028,.112,.076,.183);
  }
  legs.finish();
  body.position.y=.84;
  const b=buildSet(body);
  const shirt=side===1?0x622342:0x263344;
  b.ball(shirt,0,.345,0,.268,.416,.159);
  b.ball(shirt,0,.16,0,.21,.23,.14);
  b.bar(skin,[0,.58,0],[0,.8,.025],.075);
  b.ball(skin,0,.855,.043,.144,.188,.156);
  b.ball(hair,0,.959,.007,.158,.125,.177);
  b.ball(hair,0,.812,-.06,.166,side===1?.26:.18,.156);
  b.ball(hair,-.075,.925,.143,.096,.065,.06);
  for (const k of [-1,1]) {
    b.ball(hair,k*.058,.867,.179,.023,.013,.012);
    b.ball(shirt,k*.232,.546,0,.125,.151,.142);
    b.bar(skin,[k*.245,.53,.025],[k*.34,.28,.14],.067);
  }
  b.bar(skin,[.34,.28,.14],[.46,.325,.28],.059);
  b.ball(skin,.46,.325,.28,.06,.073,.06);
  b.bar(0x0a0c12,[.141,.665,.103],[-.17,.094,.18],.035);
  b.finish();
  const guitar=new T.Group();body.add(guitar);
  guitar.position.set(-.17,.12,.246);guitar.rotation.z=.33;
  const inst=buildSet(guitar);
  const lacquer=side===1?0xf1ad48:0x0295a8;
  inst.ball(lacquer,-.04,0,0,.227,.202,.048);
  inst.ball(lacquer,.14,-.024,0,.137,.134,.042);
  inst.ball(0xe4ddca,.058,0,.027,.154,.093,.027);
  inst.box(0x2d1f24,.55,0,.02,.78,.073,.033);
  inst.box(0xc38946,1.02,.013,.02,.18,.093,.035);
  for(let i=0;i<14;i++) inst.box(steel,.25+i*.045,0,.043,.005,.073,.006);
  for(let i=0;i<4;i++) inst.box(0xbab4ac,.46,-.019+i*.013,.055,1.1,.003,.003);
  for(let i=0;i<3;i++) inst.box(steel,0+i*.064,0,.062,.024,.1,.015);
  inst.finish();
  const arm=new T.Group();body.add(arm);arm.position.set(-.34,.28,.14);
  const fore=buildSet(arm);
  fore.bar(skin,[0,0,0],[.22,-.12,.19],.06);fore.ball(skin,.22,-.12,.19,.065,.08,.049);fore.finish();
  return (beat:number,energy:number)=>{
    body.rotation.z=.05*Math.sin(beat*Math.PI+side);
    body.rotation.x=.102+.073*Math.cos(beat*Math.PI*2)*energy;
    arm.rotation.z=-.12+.31*Math.cos(beat*Math.PI*4);
  };
}

export class Underground {
  readonly scene=new T.Scene();
  readonly camera=new T.PerspectiveCamera(42,16/9,.05,60);
  private fixtures:ReturnType<typeof fixture>[]=[];
  private musicians:ReturnType<typeof guitarist>[]=[];
  private people:T.InstancedMesh;
  private hair:T.InstancedMesh;
  private hands:T.InstancedMesh;
  private pools:T.Mesh<T.PlaneGeometry,T.MeshBasicMaterial>[]=[];
  private swing=new T.Object3D();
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
    const wall=new T.Mesh(new T.PlaneGeometry(62,8),new T.MeshStandardMaterial({map:masonry()}));
    wall.position.set(0,3.6,-4.9);scene.add(wall);
    const {box,bar,ball,finish}=buildSet(scene);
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
      for(const column of [4.85,6.18,10.36]){
        for(let i=0;i<2;i++){
          const x=side*column, y=1.48+1.24*i;
          box(0x090b10,x,y,-.55,1.08,1.2,.72);
          for(const k of [-1,1]) {
            const h=y+k*.275;
            bar(steel,[x,h,-.21],[x,h,-.169],.254);
            bar(dark,[x,h,-.165],[x,h,-.145],.234);
            ball(0x07070b,x,h,-.14,.111,.111,.047);
          }
          box(-0xff9951,x,y+.55,-.18,.48,.016,.02);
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
      const x=side*2.99;
      bar(steel,[x,.86,1.14],[x,2.5,1.14],.015);
      bar(steel,[x,2.46,1.14],[x+.31*side,2.73,1.05],.014);
      ball(dark,x+.31*side,2.73,1.05,.08,.044,.047);
      for(const d of [-1,1]) bar(steel,[x,1,1.14],[x+d*.235,.87,1.14],.018);
      this.musicians.push(guitarist(scene,side));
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

    // Silhouettes share geometry and a single instanced draw.
    const head=new T.SphereGeometry(1,12,10).scale(.15,.193,.167).translate(0,1.58,0);
    const neck=new T.CylinderGeometry(.09,.108,.27,10).translate(0,1.38,0);
    const shoulders=new T.SphereGeometry(1,12,10).scale(.342,.172,.181).translate(0,1.261,0);
    const torso=new T.CylinderGeometry(.294,.216,.86,12).scale(1,1,.6).translate(0,.84,0);
    for(let row=0;row<4;row++) for(let i=-18;i<=18;i++){
      const phase=i*97.1+row*79.7;
      this.guest.push({x:i*.666+(row%2)*.31,y:-.04+.07*Math.sin(phase),z:2.55+row*.75+.09*Math.sin(i),phase,size:.93+.1*Math.cos(phase)});
    }
    this.people=new T.InstancedMesh(mergeGeometries([head,neck,shoulders,torso]),new T.MeshStandardMaterial({roughness:.72}),this.guest.length);
    this.hair=new T.InstancedMesh(new T.SphereGeometry(1,10,9),
      new T.MeshStandardMaterial({roughness:.8}),this.guest.length);
    const arm=new T.CylinderGeometry(.043,.064,.56,8).translate(0,.27,0);
    const fist=new T.SphereGeometry(.069,8,7).translate(0,.57,0);
    const sleeve=new T.CylinderGeometry(.064,.094,.3,8).translate(0,-.15,0);
    this.hands=new T.InstancedMesh(mergeGeometries([arm,fist,sleeve]),
      new T.MeshStandardMaterial({color:0x231e30}),this.guest.length);
    const colors=[0x160e16,0x23172a,0x453132,0x12121a,0x15131e,0x362442,0x2d2338];
    this.guest.forEach((_,i)=>{
      this.people.setColorAt(i,new T.Color(colors[i%colors.length]));
      this.hair.setColorAt(i,new T.Color(colors[(i*3+1)%colors.length]));
    });
    this.people.frustumCulled=this.hands.frustumCulled=this.hair.frustumCulled=this.bars.frustumCulled=false;
    scene.add(this.people,this.hair,this.hands);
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
    let arms=0;
    this.guest.forEach(({x,y,z,phase,size},i)=>{
      swing.position.set(x+.034*Math.sin(beat+phase),y+energy*.18*Math.max(0,Math.sin(beat*Math.PI+phase)),z);
      swing.scale.setScalar(size);
      swing.rotation.set(0,.27*Math.sin(phase),0);
      swing.updateMatrix();
      this.people.setMatrixAt(i,swing.matrix);
      const h=swing.position.y;
      const length=i%5===0?.34:i%3===0?.23:.15;
      swing.position.set(x,h+size*(1.79-length),z+.069);
      swing.scale.set(.172*size,length*size,.149*size);
      swing.updateMatrix();
      this.hair.setMatrixAt(i,swing.matrix);
      if(i%3===1 || i%7===0){
        const side=i%2?1:-1;
        const lift=.48+.37*energy+.23*Math.cos(beat*Math.PI+phase);
        swing.position.set(x+side*.32,h+size*(1.16+.31*lift),z-.11);
        swing.rotation.set(-.3,0,side*(lift-1.08));
        swing.scale.setScalar(size);
        swing.updateMatrix();
        this.hands.setMatrixAt(arms++,swing.matrix);
      }
    });
    this.hands.count=arms;
    this.hands.instanceMatrix.needsUpdate=this.hair.instanceMatrix.needsUpdate=this.people.instanceMatrix.needsUpdate=true;
  }
}
