import * as T from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { rawLaneX } from './trackSurface';
import style from '../../tools/gems/style.json';
import standard from '../../tools/gems/standard.glb?url';
import special from '../../tools/gems/special.glb?url';

let ready: Promise<void> | undefined;
export function loadGems() {
  return ready ??= (async () => {
    const files = await Promise.all([loader.loadAsync(standard),loader.loadAsync(special)]);
    for(const file of files) for(const root of file.scene.children) templates.set(root.name,root);
    for(const prefix of ['', 'Open_', 'Ultra_', 'Ultra_Open_']) {
      for(const kind of ['STRUM','HOPO','TAP']) {
        if(!templates.has('UH_'+prefix+kind)) throw new Error('Missing model: '+prefix+kind);
      }
    }
    if(!templates.get('UH_FRET')?.getObjectByName('Press')) throw new Error('Missing fret');
  })();
}

const environments = new WeakMap<T.WebGLRenderer,T.Texture>();
export function lightGems(scene:T.Scene, renderer:T.WebGLRenderer){
  let map = environments.get(renderer);
  if (!map) {
    const room = new RoomEnvironment(), pmrem = new T.PMREMGenerator(renderer);
    map = pmrem.fromScene(room,.03).texture;
    environments.set(renderer,map);
    room.dispose();
    pmrem.dispose();
  }
  scene.environment=map;
  scene.environmentIntensity = .46;
  const light = new T.DirectionalLight(0xfffaff,1.65);
  light.position.set(-3,6,3);
  scene.add(light);
}

export const palette = [0x26df45,0xff293a,0xffd214,0x2584ff,0xff7910,0xb45aff];
export const paint = [style.green,style.red,style.yellow,style.blue,style.orange];
const loader = new GLTFLoader();
export const templates = new Map<string,T.Object3D>();
const pos = (lane:number)=>lane===5?0:rawLaneX(lane);
// Transparent halo and a narrow polished highlight above the white HOPO cap.
let haloMap:T.CanvasTexture|undefined;
function createHalo(){
  const canvas=document.createElement('canvas');
  canvas.width=canvas.height=128;
  const ctx=canvas.getContext('2d')!;
  const radial=ctx.createRadialGradient(64,64,0,64,64,64);
  radial.addColorStop(0,'white');
  radial.addColorStop(.4,'rgba(226,244,255,.62)');
  radial.addColorStop(1,'rgba(205,228,255,0)');
  ctx.fillStyle=radial;
  ctx.fillRect(0,0,128,128);
  return new T.CanvasTexture(canvas);
}
export function shine(parent:T.Object3D, open:boolean){
  haloMap??=createHalo();
  const glow=new T.Sprite(new T.SpriteMaterial({map:haloMap,blending:T.AdditiveBlending,depthWrite:false}));
  glow.position.y=open?.068:.125;
  glow.scale.set(open?2.38:.54,open?.17:.38,1);
  parent.add(glow);
  const glint=glow.clone();
  glint.material=glow.material.clone();
  glint.scale.set(.34,.056,1);
  glint.position.set(.085,open?.068:.132,open?.024:.064);
  parent.add(glint);
  return (time:number)=>{
    const phase=time*4;
    glow.material.opacity=.64+.13*Math.cos(phase);
    glint.position.x=(open?.87:.108)*Math.sin(phase);
    glint.material.opacity=.44+.55*Math.pow(Math.sin(phase),6);
  };
}
export function model(scene:T.Object3D,id:string,lane:number) {
  const root = templates.get('UH_'+id)!.clone();
  root.position.x = pos(lane);
  root.traverse(ob=>{
    if (!(ob instanceof T.Mesh)) return;
    const mat = ob.material as T.MeshStandardMaterial;
    if (lane<5 && (mat.name==='Candy'||mat.name==='LED')) {
      const m = ob.material = mat.clone();
      const [r,g,b] = paint[lane];
      m.color.setRGB(r,g,b);
      if(mat.name==='LED'){
        m.color.multiplyScalar(1.4).addScalar(.04);
        m.emissive.copy(m.color);
      } else m.emissive.setHex(0);
    }
  });
  scene.add(root);
  return root;
}

// Local UV runs from the hit end to the free end. Never stretch the wave with length.
export function sustain(scene:T.Object3D,lane:number) {
  const uniform = {
    tint:{value:new T.Color(palette[lane])}, lengthZ:{value:1}, clock:{value:0},
    held:{value:0}, wave:{value:0}, broken:{value:0}, headZ:{value:0}, halfW:{value:lane===5?1.08:.125}
  };
  const mesh = new T.Mesh(new T.PlaneGeometry(lane===5?2.48:.52,1,1,192),
    new T.ShaderMaterial({uniforms:uniform,defines:lane===5?{OPEN_TAIL:1}:{},transparent:true,depthWrite:false,
      vertexShader:`
        varying vec2 v; uniform float lengthZ,clock,wave,halfW;
        void main(){
          v=vec2(position.x/halfW,uv.y);
          float z=uv.y*lengthZ;
          float bend=sin(z*8.-clock*15.)*wave*.046*smoothstep(0.,.22,z);
          gl_Position=projectionMatrix*modelViewMatrix*vec4(position.x+bend,.014,-z,1.);
        }`,
      fragmentShader:`
        varying vec2 v; uniform vec3 tint; uniform float lengthZ,clock,held,broken,headZ,halfW;
        void main(){
          float d=abs(v.x);
          float z=v.y*lengthZ;
          float pulse=.5+.5*cos(z*11.+clock*18.);
          float core=1.-smoothstep(.06,.32+.1*pulse,d);
          float edge=1.-smoothstep(.62,.85,d);
          // Compensate for perspective so the cap reads as a semicircle on screen.
          float stretch=clamp(abs(dFdy(z))/max(abs(dFdx(v.x))*halfW,1e-5),1.,7.);
          float radius=min(min(halfW*.80,.18),lengthZ*.5/stretch);
          vec2 corner=max(vec2((d-.80)*halfW+radius,radius-min(z,lengthZ-z)/stretch),0.);
          float sdf=length(corner)-radius;
          float aa=max(.001,fwidth(sdf)*.65);
          float cap=1.-smoothstep(-aa,aa,sdf);
          #ifdef OPEN_TAIL
            // Fade only the free end over ten screen pixels regardless of perspective.
            cap*=smoothstep(0.,10.*max(fwidth(z),1e-6),lengthZ-z);
          #endif
          float hot=held*(.65+.35*pulse);
          float flare=held*exp(-z*3.);
          vec3 c=mix(tint*(.62+hot*.92),vec3(1.),core*(.14+held*.78)+flare*.07);
          c=mix(c,vec3(.038,.041,.048)*(.58+.42*core),broken);
          float body=cap*(edge*.84+.16*max(0.,1.-d));
          float halo=(.40*hot+.52*flare)*exp(-max(0.,sdf)*19.)*
            smoothstep(0.,.16,lengthZ-z)*(1.-smoothstep(.11,.15,sdf));
          float opacity=max(body,halo);
          c=mix(tint*1.35,c,body/max(.001,opacity));
          gl_FragColor=vec4(c,opacity*(1.-smoothstep(6.,10.,z-headZ)));
          #include <colorspace_fragment>
        }`
    }));
  mesh.frustumCulled=false;
  mesh.renderOrder=1;
  mesh.position.x=pos(lane);
  scene.add(mesh);
  return {mesh,uniform};
}
