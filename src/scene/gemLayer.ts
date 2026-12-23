import * as T from 'three';
import { OPEN_LANE, type NoteKind } from '../game/chart';
import { ultraBeam, type UltraLook } from '../game/shopLook';
import { lightKey, lightGems, model, paint, palette, shine, sustain, templates } from './gemAssets';
import { rawLaneX } from './trackSurface';

const colors = paint.map(([r,g,b])=>new T.Color(r,g,b));
const neutral = new T.Color(0xffffff);
const dim = new T.Color(0x646473);
const placement = new T.Matrix4(), matrix = new T.Matrix4(), tint = new T.Color();

/** One batch per GLB component, shared by every lane colour and simultaneous chord. */
class Batch {
  private parts: { mesh:T.InstancedMesh; local:T.Matrix4; painted:boolean }[] = [];
  constructor(parent:T.Group,id:string,capacity:number) {
    const root=templates.get('UH_'+id)!;
    root.updateMatrixWorld(true);
    root.traverse(ob=>{
      if(!(ob instanceof T.Mesh)) return;
      const mat = (ob.material as T.MeshStandardMaterial).clone();
      const painted = mat.name==='Candy' || mat.name==='LED';
      if(painted){
        mat.color.setScalar(mat.name==='LED'?1.4:1);
        mat.emissive.setHex(0);
      }
      // Fade at the far end without sorting overlapping transparent parts of a model.
      mat.onBeforeCompile=shader=>{
        shader.vertexShader='varying float gemFade;\n'+shader.vertexShader.replace(
          '#include <begin_vertex>', '#include <begin_vertex>\n gemFade=mix(.55,1.,smoothstep(-10.,-7.,instanceMatrix[3].z));');
        shader.fragmentShader='varying float gemFade;\n'+shader.fragmentShader.replace(
          '#include <clipping_planes_fragment>',`#include <clipping_planes_fragment>
          if(gemFade < 1. && gemFade <= fract(52.982 * fract(dot(gl_FragCoord.xy,vec2(.06711,.00584))))) discard;`);
      };
      const mesh=new T.InstancedMesh(ob.geometry,mat,capacity);
      mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
      mesh.frustumCulled=false;
      mesh.count=0;
      this.parts.push({mesh,local:ob.matrixWorld.clone(),painted});
      parent.add(mesh);
    });
  }
  reset(){
    for(const {mesh} of this.parts) { mesh.count=0; mesh.visible=false; }
  }
  place(x:number,z:number,rotation:number,color:T.Color,miss:boolean){
    placement.makeRotationY(rotation).setPosition(x,0,z);
    for(const {mesh,local,painted} of this.parts){
      mesh.visible=true;
      mesh.setMatrixAt(mesh.count,matrix.multiplyMatrices(placement,local));
      mesh.setColorAt(mesh.count++,miss?dim:painted?color:neutral);
      mesh.instanceMatrix.needsUpdate=true;
      mesh.instanceColor!.needsUpdate=true;
    }
  }
}

function halo(parent:T.Group,open:boolean){
  const root=new T.Group();
  const update=shine(root,open);
  parent.add(root);
  return {root,update};
}

export class GemLayer {
  readonly root=new T.Group();
  private batches=new Map<string,Batch>();
  private halos=[[],[]] as ReturnType<typeof halo>[][];
  private tails=[[],[]] as ReturnType<typeof sustain>[][];
  private haloCount=[0,0];
  private tailCount=[0,0];
  private frets: {root:T.Object3D; key:T.Object3D; paint:T.MeshStandardMaterial[]}[];
  private laneColors=colors;
  private accessible=colors.map(c=>c.clone());

  constructor(scene:T.Scene,renderer:T.WebGLRenderer,private capacity:number){
    lightGems(scene,renderer);
    scene.add(this.root);
    this.frets=colors.map((_,lane)=>{
      const root=model(this.root,'FRET',lane);
      const paint:T.MeshStandardMaterial[]=[];
      root.traverse(ob=>{if(ob instanceof T.Mesh && ob.material.name==='Candy') paint.push(ob.material);});
      return {root,key:root.getObjectByName('Press')!,paint};
    });
  }

  /** One of every kind of note, tail and glow, so that nothing is built in the middle of a song. */
  prepare(){
    for(const lane of [0,OPEN_LANE]) {
      for(const star of [false,true]) for(const kind of ['strum','hopo','tap'] as const) this.note(lane,0,-3,kind,star,false,0,0);
      this.tail(lane,0,0,1,0,false,false,0,null);
    }
  }

  begin(mirror:boolean,alternative:number[]|null){
    if(alternative) this.accessible.forEach((c,i)=>c.setHex(alternative[i]));
    this.laneColors=alternative?this.accessible:colors;
    this.frets.forEach(({root,paint},i)=>{
      root.position.x=rawLaneX(mirror?4-i:i);
      for(const m of paint) m.color.copy(this.laneColors[i]);
    });
    for(const batch of this.batches.values()) batch.reset();
    for(let i=0;i<2;i++){
      for(const h of this.halos[i]) h.root.visible=false;
      for(const tail of this.tails[i]) tail.mesh.visible=false;
      this.haloCount[i]=this.tailCount[i]=0;
    }
  }

  press(lane:number,held:boolean,flash:number,sustaining:boolean){
    return lightKey(this.frets[lane].key,this.laneColors[lane],held,flash,sustaining);
  }

  note(lane:number,x:number,z:number,kind:NoteKind,star:boolean,miss:boolean,time:number,at:number){
    const open=lane===OPEN_LANE;
    const id=(star?'Ultra_':'')+(open?'Open_':'')+kind.toUpperCase();
    let batch=this.batches.get(id);
    if(!batch){
      batch=new Batch(this.root,id,this.capacity);
      this.batches.set(id,batch);
    }
    batch.place(x,z,star&&!open?(time-at)*.78:0,this.laneColors[lane]??neutral,miss);
    if(kind==='hopo' && !miss){
      const k=+open,i=this.haloCount[k]++;
      const h=this.halos[k][i]??=halo(this.root,open);
      h.root.visible=true;
      h.root.position.set(x,0,z);
      h.update(time+at);
    }
  }

  tail(lane:number,x:number,head:number,length:number,time:number,holding:boolean,
       broken:boolean,wave:number,ultra:UltraLook|null){
    const k=+(lane===OPEN_LANE),i=this.tailCount[k]++;
    const {mesh,uniform:u}=this.tails[k][i]??=sustain(this.root,lane);
    mesh.visible=true;
    mesh.position.set(x,0,head);
    u.headZ.value=head;
    u.lengthZ.value=length;
    u.clock.value=time;
    u.held.value=+holding;
    u.broken.value=+broken;
    u.wave.value=holding?wave:0;
    if(ultra && u.wave.value>.1) tint.setRGB(...ultraBeam(ultra,performance.now()),T.SRGBColorSpace);
    else if(!k && this.laneColors===this.accessible) tint.copy(this.laneColors[lane]);
    else tint.setHex(palette[lane]);
    u.tint.value.copy(tint);
  }
}
