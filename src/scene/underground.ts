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

function guitarist(scene:T.Scene,side:number) {
  const root=new T.Group(),body=new T.Group(),head=new T.Group();
  scene.add(root);root.add(body);body.add(head);
  root.position.set(side*3.48,.86,.74);
  root.rotation.y=-side*.26;
  root.scale.setScalar(1.16);
  body.position.y=.84;
  head.position.set(0,.745,.021);
  const lead=side<0;
  const skin=lead?0xe5a185:0xad6446, hair=lead?0x792414:0x160f1c;
  const denim=lead?0x272d47:0x141629, leather=0x14131e, ivory=0xf7dfbf;
  const legs=buildSet(root);
  for(const k of [-1,1]){
    const x=k*.31, z=k*side*.084;
    legs.form(denim,[[.09,.083,.086,x,z],[.23,.073,.079,x*.94,z],
      [.39,.09,.092,k*.245,.056],[.46,.092,.098,k*.23,.078],
      [.51,.085,.09,k*.204,.063],[.75,.12,.132,k*.12],[.91,.099,.105,k*.09]]);
    legs.form(leather,[[0,.106,.174,x,z+.061],[.065,.104,.177,x,z+.062],
      [.115,.096,.105,x,z],[.23,.092,.098,x*.94,z]]);
    legs.box(steel,x,.167,z+.095,.042,.024,.01);
    for(const y of [.435,.47]) legs.box(lead?0x626080:0x46425c,k*.23,y,.17,.101,.009,.006);
  }
  legs.finish();
  const b=buildSet(body), jacket=lead?0x1e2337:0x821837;
  b.form(jacket,[[-.024,.199,.135],[.14,.168,.126],[.32,.194,.136],
    [.49,.245,.153],[.572,.267,.129],[.631,.202,.095],[.66,.08,.08]]);
  b.form(lead?ivory:leather,[[.03,.095,.026,0,.115],[.38,.092,.03,0,.123],
    [.55,.135,.034,0,.115],[.626,.09,.041,0,.074]]);
  b.form(skin,[[.56,.024,.034,0,.124],[.635,.093,.092],[.799,.066,.077,0,.02]]);
  b.form(leather,[[.034,.192,.141],[.093,.184,.139]]);
  b.box(steel,0,.068,.14,.085,.049,.016);
  for(const k of [-1,1]){
    b.form(jacket,[[.28,.006,.014,.078*k,.156],[.51,.05,.024,k*.135,.142],
      [.588,.035,.027,k*.119,.13],[.669,.013,.024,k*.099,.066]]);
    b.bar(steel,[.077*k,.29,.166],[k*.165,.52,.159],.005);
    b.bar(steel,[k*.079,.632,.121],[0,.465,.17],.004);
    b.ball(steel,k*.149,.518,.168,.012,.012,.012);
    b.form(lead?jacket:skin,[[.259,.059,.062,k*.328,.154],[.343,.073,.078,k*.309,.1],
      [.48,.081,.09,k*.264,.037],[.56,.079,.094,k*.244],[.615,.035,.062,k*.213]]);
    b.ball(lead?jacket:skin,k*.328,.267,.155,.06,.062,.062);
    if(!lead) b.bar(leather,[k*.288,.422,.065],[k*.297,.394,.078],.083);
  }
  b.ball(steel,0,.46,.17,.018,.024,.01);
  b.bar(leather,[.14,.627,.123],[-.186,.099,.21],.032);
  b.bar(0xc89359,[.126,.603,.162],[-.162,.126,.239],.005);
  b.bar(skin,[.328,.267,.155],[.464,.337,.289],.056);
  b.bar(leather,[.378,.295,.205],[.429,.322,.255],.062);
  b.finish();

  const f=buildSet(head);
  f.form(skin,[[-.044,.045,.056,0,.067],[-.002,.097,.097,0,.035],
    [.096,.126,.137,0,.011],[.201,.122,.133],[.257,.073,.083]]);
  f.form(skin,[[.041,.026,.023,0,.144],[.066,.017,.031,0,.139],[.119,.01,.009,0,.14]]);
  f.bar(0x53242b,[-.035,.014,.134],[.03,.013,.134],.006);
  f.form(hair,[[.102,.139,.118,0,-.038],[.193,.15,.156,0,-.012],
    [.255,.125,.133],[.295,.066,.079,-.027]]);
  for(const k of [-1,1]){
    f.ball(skin,.123*k,.074,0,.021,.039,.023);
    f.ball(steel,.133*k,.037,.012,.012,.019,.008);
    f.bar(hair,[k*.017,.115,.149],[k*.092,.133,.119],.012);
    if(lead){
      f.ball(ivory,k*.055,.09,.139,.028,.011,.008);
      f.ball(leather,k*.053,.09,.146,.011,.012,.006);
      for(let j=0;j<4;j++){
        const z=.096-j*.064;
        f.form(j%2?hair:0xad4222,[[-.24+j*.023,.005,.006,k*(.158+j*.017),z+.11],
          [-.085,.054,.045,k*.157,z+.025],[.079,.039,.054,k*.131,z],
          [.193,.051,.056,k*.114,z],[.264,.045,.061,k*.071,z-.009]],8);
      }
    } else {
      f.ball(steel,.057*k,.089,.142,.059,.043,.01);
      f.ball(0x101326,.057*k,.09,.15,.054,.038,.012);
      f.bar(leather,[k*.102,.1,.146],[k*.127,.103,0],.008);
      f.bar(hair,[k*.103,.053,.085],[k*.06,-.022,.119],.016);
    }
  }
  if(lead){
    f.form(hair,[[.03,.004,.01,-.128,.134],[.155,.076,.044,-.072,.124],
      [.212,.106,.056,-.015,.104],[.281,.073,.057,.032,.056]]);
  } else {
    f.box(leather,0,.097,.148,.046,.014,.013);
    f.form(hair,[[-.075,.029,.03,0,.091],[-.029,.079,.049,0,.088],[.001,.051,.018,0,.128]]);
    for(let i=0;i<6;i++) f.form(i%2?0x75253b:0xaf3046,[
      [.207,.055,.049,0,.116-i*.048],[.307,.043,.039,.012,.123-i*.051],
      [.397-i*.014,.003,.006,.042,.067-i*.052]],7);
  }
  f.finish();

  const guitar=new T.Group();body.add(guitar);
  guitar.position.set(-.17,.12,.246);guitar.rotation.z=.33;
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
  inst.ball(skin,.665,0,-.023,.078,.074,.051);
  for(let j=0;j<4;j++) inst.bar(skin,[.621+j*.03,-.051,.004],[.61+j*.03,.005,.071],.015);
  inst.finish();
  const arm=new T.Group();body.add(arm);arm.position.set(-.328,.267,.155);
  const fore=buildSet(arm);
  fore.bar(skin,[0,0,0],[.18,-.103,.166],.054);
  fore.bar(leather,[.104,-.061,.096],[.153,-.088,.141],.06);
  fore.ball(skin,.194,-.117,.18,.059,.052,.034);
  for(let j=0;j<4;j++) fore.ball(skin,.169+.018*j,-.141,.196,.012,.028,.016);
  fore.finish();
  return (beat:number,energy:number)=>{
    const phase=beat*Math.PI;
    body.rotation.z=.065*Math.sin(phase+side);
    body.rotation.x=.102+.073*Math.cos(phase*2)*energy;
    head.rotation.set(.16+.14*Math.sin(phase*2+side)*energy,-side*.22+.19*Math.sin(phase*.5),.09*Math.cos(phase));
    arm.rotation.z=-.12+.31*Math.cos(phase*4);
  };
}

// Each variant shares its full vertex-coloured mesh across the room.
function spectator(style:number,count:number,arm=false) {
  const b=buildSet();
  const skin=[0x724b43,0x523439,0x453031,0x805241][style%4];
  const shirt=[0x17121e,0x342245,0x182338,0x432236,0x171622,0x25212b][style];
  const hair=[0x21141d,0x5e3028,0x16131e,0x755041,0x14111a,0x362439][style];
  if(arm){
    b.form(shirt,[[-.035,.069,.076],[.08,.089,.092,.019],[.19,.069,.07,.051]],8);
    b.form(skin,[[.16,.065,.063,.045],[.29,.06,.062,.091,-.04],
      [.388,.065,.06,.079,-.04],[.58,.038,.041,.039]],8);
    b.form(0x171324,[[.467,.061,.061,.064,-.023],[.538,.049,.05,.046,-.009]],8);
    b.form(style?0x97466b:0x448290,[[.513,.055,.055,.053,-.013],[.529,.052,.052,.05,-.012]],8);
    b.form(skin,[[.566,.041,.039,.037],[.636,.067,.042,.032],[.68,.056,.031,.035]],8);
    for(let i=0;i<4;i++){
      const x=-.009+i*.028;
      const extended=style===0 ? i===0||i===3 : style===1;
      b.form(skin,[[.652,.016,.026,x],[.69,.016,.026,x],[extended?.78:.71,.009,.012,x+(i-1.5)*(extended?.019:.005),-.015]],6);
    }
    b.form(skin,[[.599,.023,.022,.079],[.668,.017,.021,.111]],6);
  }else{
    b.form(shirt,[[0,.274,.175],[.81,.214,.14],[1.14,.278,.175],[1.255,.304,.151],[1.335,.239,.131],[1.383,.111,.097]]);
    for(const k of [-1,1]){
      b.form(shirt,[[.82,.069,.083,k*.309],[1.161,.094,.111,k*.274],[1.291,.066,.094,k*.25]],8);
      b.form(skin,[[1.46,.018,.021,k*.129],[1.56,.024,.032,k*.133]],6);
    }
    b.form(skin,[[1.33,.102,.107],[1.446,.084,.085],[1.523,.136,.143],[1.65,.135,.141],[1.72,.092,.097]]);
    b.form(hair,[[1.46,.085,.064,0,.048],[1.529,.147,.14,0,.024],
      [1.655,.159,.171],[1.742,.126,.133],[1.78,.057,.063]]);
    if(style===1||style===3||style===5){
      const end=style===3?1.27:style===5?1.39:1.04;
      const sweep=style===5?-.07:.035;
      b.form(hair,[[end,.091,.022,sweep,.178],[end+.048,.169,.052,sweep,.17],
        [1.476,.166,.099,0,.097],[1.61,.156,.132,0,.056],[1.716,.121,.094,0,.047]]);
      for(const k of [-1,1]){
        b.form(hair,[[end+k*.042,.005,.009,sweep+.179*k,.158],
          [1.456,.041,.087,k*.144,.09],[1.617,.031,.083,k*.125,.023]],7);
      }
    }else if(style===2){
      b.form(0x503358,[[1.567,.166,.178],[1.628,.177,.183],[1.767,.149,.136],[1.836,.068,.066,0,.056]]);
      b.form(0x281e32,[[1.562,.171,.179],[1.641,.18,.189]]);
    }else if(style===0){
      b.form(shirt,[[1.118,.128,.045,0,.153],[1.263,.221,.102,0,.135],[1.382,.149,.062,0,.099]]);
    }else if(style===4){
      b.form(hair,[[1.66,.076,.085,0,.117],[1.743,.102,.097,0,.167],[1.817,.043,.05,0,.167]]);
    }
  }
  return new T.InstancedMesh(b.colored(),new T.MeshStandardMaterial({vertexColors:true}),count);
}

export class Underground {
  readonly scene=new T.Scene();
  readonly camera=new T.PerspectiveCamera(42,16/9,.05,60);
  private fixtures:ReturnType<typeof fixture>[]=[];
  private musicians:ReturnType<typeof guitarist>[]=[];
  private people:T.InstancedMesh[]=[];
  private hands:T.InstancedMesh[]=[];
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
    const {box,bar,ball,finish,put}=buildSet(scene);
    const trim=new T.TorusGeometry(.449,.009,6,40);
    const surround=new T.TorusGeometry(.37,.042,10,40);
    const cone=new T.LatheGeometry([
      new T.Vector2(.343,.067),new T.Vector2(.29,.042),new T.Vector2(.123,.018)
    ],40).rotateX(Math.PI/2);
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
          bar(0x10121a,[x,h,-.169],[x,h,-.136],.457);
          put(trim,0x515668,x,h,-.13,1,1,1);
          put(surround,0x191b25,x,h,-.125,1,1,1);
          put(cone,0x414758,x,h,-.153,1,1,1);
          ball(0x131520,x,h,-.128,.134,.134,.065);
          for(let j=0;j<8;j++){
            const a=j*Math.PI/4;
            ball(steel,x+.435*Math.cos(a),h+.435*Math.sin(a),-.114,.012,.012,.008);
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
      const x=side*2.99;
      bar(steel,[x,.86,1.14],[x,2.5,1.14],.015);
      bar(steel,[x,2.46,1.14],[x+.205*side,2.62,1.05],.014);
      ball(dark,x+.205*side,2.62,1.05,.067,.033,.036);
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

    for(let row=0;row<4;row++) for(let i=-18;i<=18;i++){
      const phase=i*97.1+row*79.7;
      this.guest.push({x:i*.666+(row%2)*.31,y:-.04+.07*Math.sin(phase),z:2.55+row*.75+.09*Math.sin(i),phase,size:.93+.1*Math.cos(phase)});
    }
    this.people=Array.from({length:6},(_,i)=>spectator(i,this.guest.length));
    this.hands=Array.from({length:3},(_,i)=>spectator(i,this.guest.length,true));
    for(const mesh of [...this.people,...this.hands]){
      mesh.frustumCulled=false;
      mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
      scene.add(mesh);
    }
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
    for(const mesh of this.people) mesh.count=0;
    for(const mesh of this.hands) mesh.count=0;
    this.guest.forEach(({x,y,z,phase,size},i)=>{
      const sway=Math.sin(beat*Math.PI+phase);
      const px=x+.049*sway;
      const py=y+energy*.18*Math.max(0,sway);
      const yaw=-.32*Math.sin(phase)+Math.atan2(x,z+3);
      swing.position.set(px,py,z);
      swing.scale.setScalar(size);
      swing.rotation.set(-.054,yaw,.027*sway,'YXZ');
      swing.updateMatrix();
      const person=this.people[Math.floor(Math.abs(Math.cos(i*17.31))*173)%this.people.length];
      person.setMatrixAt(person.count++,swing.matrix);
      if(i%3===1 || i%7===0){
        const side=i%2?1:-1;
        const lift=.48+.37*energy+.23*Math.cos(beat*Math.PI+phase);
        swing.position.set(side*.24,1.235,0).applyMatrix4(swing.matrix);
        swing.rotation.set(-.45+.16*sway,yaw,side*(lift-1.08)+.18*sway,'YXZ');
        if(side<0) swing.rotateY(Math.PI);
        swing.updateMatrix();
        const hand=this.hands[Math.floor(i/2)%3];
        hand.setMatrixAt(hand.count++,swing.matrix);
      }
    });
    for(const mesh of this.people) mesh.instanceMatrix.needsUpdate=true;
    for(const mesh of this.hands) mesh.instanceMatrix.needsUpdate=true;
  }
}
