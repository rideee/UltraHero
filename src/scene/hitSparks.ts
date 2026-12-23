import * as THREE from 'three';
import { drawSpark, SPARK_DEFAULT, type SparkLook, type SparkShape } from '../game/shopLook';
import { Particles } from './particles';
import style from '../../tools/gems/style.json';
import { BLAZE_LIFE, drawBlaze } from '../game/blaze';

function flame() {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 192;
  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace;
  map.generateMipmaps = false;
  map.minFilter = THREE.LinearFilter;
  const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map, depthWrite: false, depthTest: false }));
  sprite.scale.set(.49, .744, 1);
  sprite.center.set(.5,.25);
  sprite.renderOrder = 5;
  const foot = new THREE.Mesh(new THREE.PlaneGeometry(.31,.31), new THREE.ShaderMaterial({
    transparent: true, depthTest: false, depthWrite: false,
    uniforms: { tint: {value: new THREE.Color()}, strength: {value: 0} },
    vertexShader: `
      varying vec2 coord;
      void main(){
        coord = uv*2.-1.;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.);
      }`,
    fragmentShader: `
      varying vec2 coord;
      uniform vec3 tint;
      uniform float strength;
      void main(){
        float r = length(coord);
        vec3 light = mix(vec3(1.), tint, smoothstep(.08,.72,r));
        gl_FragColor = vec4(light, strength*(1.-smoothstep(.08,1.,r)));
        #include <colorspace_fragment>
      }`,
  }));
  foot.rotation.x = -Math.PI/2;
  foot.renderOrder = 4;
  // Drawn by the processor: on the graphics card the first glow of a song took two pictures of 200 ms.
  return { foot, sprite, map, ctx: c.getContext('2d', { willReadFrequently: true })!, age: 0, tint: undefined as string | undefined };
}

const white = new THREE.Color(0xffffff);
const textures = new Map<SparkShape, THREE.Texture>();

function texture(shape: SparkShape): THREE.Texture | null {
  if (shape === 'dot' || shape === 'square') return null;
  let tex = textures.get(shape);
  if (!tex) {
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 32;
    const g = canvas.getContext('2d')!;
    g.fillStyle = '#fff';
    drawSpark(g, shape, 16, 16, 30);
    tex = new THREE.CanvasTexture(canvas);
    textures.set(shape, tex);
  }
  return tex;
}

/** Wspólny efekt trafienia dla toru gry i podglądu modeli. */
export class HitSparks extends Particles {
  private color = new THREE.Color();
  private style = SPARK_DEFAULT;
  private scale = 1;
  private flames = new Map<number, ReturnType<typeof flame>>();

  get usesFlame(): boolean {
    return !!this.style.flame;
  }

  followKey(x: number, key?: THREE.Object3D): void {
    const f = this.flames.get(x);
    if (!f?.sprite.visible) return;
    if (key) {
      // The press node inherits the actual travel from the model's parent.
      key.getWorldPosition(f.sprite.position);
      f.sprite.position.y += .068;
    } else f.sprite.position.set(x,.04,0);
    f.foot.position.copy(f.sprite.position);
  }

  override update(dt: number, t: number): void {
    super.update(dt,t);
    for (const f of this.flames.values()) {
      if (!f.sprite.visible) continue;
      f.age += dt;
      f.foot.visible = f.sprite.visible = f.age < (this.style.flame ? BLAZE_LIFE : .21);
      if (!f.sprite.visible) continue;
      f.ctx.clearRect(0,0,128,192);
      if (this.style.flame) drawBlaze(f.ctx, f.age, f.tint, f.sprite.position.x * 7, false);
      f.foot.material.uniforms.strength.value = .98*Math.min(1, (1-f.age/BLAZE_LIFE)*2);
      if (!this.style.flame) {
        const p = f.age/.21;
        f.foot.scale.setScalar(.85+1.5*Math.sqrt(p));
        f.foot.material.uniforms.strength.value = 1-p*p;
        const glow = f.ctx.createRadialGradient(64,144,0,64,144,56);
        glow.addColorStop(0,'white');
        glow.addColorStop(.4,f.tint!);
        glow.addColorStop(1,'transparent');
        f.ctx.globalAlpha = (1-p)**2;
        f.ctx.fillStyle = glow;
        f.ctx.fillRect(0,0,128,192);
        f.ctx.globalAlpha = 1;
      }
      f.map.needsUpdate = true;
    }
  }

  constructor() {
    super({ capacity: 960, size: 2, additive: true, gravity: -9, drag: 1.5, fade: true });
  }

  setPixelScale(scale: number): void {
    this.scale = scale;
    (this.points.material as THREE.PointsMaterial).size = 2 * scale * this.style.size;
  }

  setStyle(style: SparkLook): void {
    this.style = style;
    for (const f of this.flames.values()) f.foot.visible = f.sprite.visible = false;
    const pts = this.points.material as THREE.PointsMaterial;
    const map = texture(style.shape);
    if (pts.map !== map) {
      pts.map = map;
      pts.needsUpdate = true;
    }
    this.setPixelScale(this.scale);
  }

  private flameAt(x: number): ReturnType<typeof flame> {
    let f = this.flames.get(x);
    if (!f) {
      f = flame();
      this.flames.set(x, f);
      f.sprite.position.set(x,.04,0);
      f.foot.visible = f.sprite.visible = false;
      this.points.add(f.sprite, f.foot);
    }
    return f;
  }

  /** Flames of all buttons, before the first hit. */
  prepare(xs: number[]): void {
    for (const x of xs) this.flameAt(x);
  }

  burst(x: number, laneColor: number, perfect: boolean, ultra?: THREE.Color, raised = true): void {
    const height = raised ? .068+3.05*style.travel : .04;
    {
      const f = this.flameAt(x);
      f.age = 0;
      f.foot.scale.setScalar(1);
      f.sprite.position.set(x,height,0);
      f.foot.position.copy(f.sprite.position);
      f.tint = ultra ? '#' + ultra.getHexString() : this.style.flame ? undefined
        : '#' + this.color.setHex(this.style.colors?.[0] ?? laneColor).getHexString();
      f.foot.material.uniforms.tint.value.set(f.tint ?? '#ffb411');
      f.foot.visible = f.sprite.visible = true;
    }
    const n = (this.style.flame ? 5 : perfect ? 22 : 13) * (ultra ? 2 : 1);
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI;
      const v = 1.5 + Math.random() * 2.5;
      const own = this.style.colors;
      if (own) this.color.setHex(own[Math.floor(Math.random() * own.length)]);
      else {
        if (ultra) this.color.copy(ultra);
        else this.color.setHex(this.style.flame ? 0xff9218 : laneColor);
        this.color.lerp(white, Math.random() * 0.6);
      }
      this.emit({
        x: x + (Math.random() - 0.5) * 0.2,
        y: height,
        z: (Math.random() - 0.5) * 0.15,
        vx: Math.cos(a) * v * 0.6,
        vy: Math.sin(a) * v,
        vz: -Math.random() * 0.8,
        life: 0.25 + Math.random() * 0.25,
        color: this.color,
      });
    }
  }
}
