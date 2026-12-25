import * as THREE from 'three';
import { SPARK_DEFAULT, type SparkLook } from '../game/shopLook';
import { drawHitFx, FX_H, FX_LIFE, FX_W, FX_X, FX_Y, warmHitFx } from '../game/hitFx';
import { Particles } from './particles';
import style from '../../tools/gems/style.json';
import { BLAZE_LIFE, drawBlaze } from '../game/blaze';

/** Drawn by the processor: on the graphics card the first glow of a song took two pictures of 200 ms. */
function drawing(w: number, h: number) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace;
  map.generateMipmaps = false;
  map.minFilter = THREE.LinearFilter;
  return { map, ctx: c.getContext('2d', { willReadFrequently: true })! };
}
/**
 * Soft border of the effect canvas: a glow wider than the canvas used to end in a hard line between the frets.
 * One picture for all, multiplied over every frame.
 */
let border: HTMLCanvasElement | null = null;
function soften(ctx: CanvasRenderingContext2D): void {
  if (!border) {
    border = document.createElement('canvas');
    border.width = FX_W;
    border.height = FX_H;
    const g = border.getContext('2d', { willReadFrequently: true })!;
    const img = g.createImageData(FX_W, FX_H);
    const ease = (d: number, w: number) => { const k = Math.min(1, d / w); return k * k * (3 - 2 * k); };
    for (let y = 0; y < FX_H; y++) for (let x = 0; x < FX_W; x++)
      img.data[(y * FX_W + x) * 4 + 3] = 255 * ease(Math.min(x, FX_W - 1 - x), 44) * ease(y, 30) * ease(FX_H - 1 - y, 34);
    g.putImageData(img, 0, 0);
  }
  ctx.globalCompositeOperation = 'destination-in';
  ctx.globalAlpha = 1;
  ctx.drawImage(border, 0, 0);
  ctx.globalCompositeOperation = 'source-over';
}
/** World width of one canvas pixel of the shop effects. */
const FX_SCALE = .0042;

function flame() {
  // Two canvases of one sprite: the flame (and the plain flash), and the larger shop effect.
  const fire = drawing(128, 192);
  const fx = drawing(FX_W, FX_H);
  const { map } = fire;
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
  return { foot, sprite, fire, fx, age: 0, seed: 0, color: 0xffffff, tint: undefined as string | undefined };
}

const white = new THREE.Color(0xffffff);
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
      f.foot.visible = f.sprite.visible = f.age < (this.style.fx ? FX_LIFE : this.style.flame ? BLAZE_LIFE : .21);
      if (!f.sprite.visible) continue;
      if (this.style.fx) {
        const { ctx, map } = f.fx;
        ctx.clearRect(0,0,FX_W,FX_H);
        ctx.save();
        ctx.translate(FX_X,FX_Y);
        drawHitFx(ctx, this.style.fx, f.age, f.color, f.seed);
        ctx.restore();
        soften(ctx);
        map.needsUpdate = true;
        f.foot.material.uniforms.strength.value = .9*(1-f.age/FX_LIFE)**2;
        continue;
      }
      const { ctx, map } = f.fire;
      ctx.clearRect(0,0,128,192);
      if (this.style.flame) drawBlaze(ctx, f.age, f.tint, f.sprite.position.x * 7, false);
      f.foot.material.uniforms.strength.value = .98*Math.min(1, (1-f.age/BLAZE_LIFE)*2);
      if (!this.style.flame) {
        const p = f.age/.21;
        f.foot.scale.setScalar(.85+1.5*Math.sqrt(p));
        f.foot.material.uniforms.strength.value = 1-p*p;
        const glow = ctx.createRadialGradient(64,144,0,64,144,56);
        glow.addColorStop(0,'white');
        glow.addColorStop(.4,f.tint!);
        glow.addColorStop(1,'transparent');
        ctx.globalAlpha = (1-p)**2;
        ctx.fillStyle = glow;
        ctx.fillRect(0,0,128,192);
        ctx.globalAlpha = 1;
      }
      map.needsUpdate = true;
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
    pts.map = null;
    for (const f of this.flames.values()) this.dress(f);
    this.setPixelScale(this.scale);
  }

  /** The canvas and size of the sprite for the chosen effect. Both canvases exist, so nothing is compiled again. */
  private dress(f: ReturnType<typeof flame>): void {
    const { fx } = this.style;
    f.sprite.material.map = (fx ? f.fx : f.fire).map;
    f.sprite.scale.set(fx ? FX_W*FX_SCALE : .49, fx ? FX_H*FX_SCALE : .744, 1);
    f.sprite.center.set(.5, fx ? 1-FX_Y/FX_H : .25);
  }

  private flameAt(x: number): ReturnType<typeof flame> {
    let f = this.flames.get(x);
    if (!f) {
      f = flame();
      this.dress(f);
      this.flames.set(x, f);
      f.sprite.position.set(x,.04,0);
      f.foot.visible = f.sprite.visible = false;
      this.points.add(f.sprite, f.foot);
    }
    return f;
  }

  /** Flames of all buttons, before the first hit. */
  prepare(xs: number[], colors: number[] = []): void {
    for (const x of xs) this.flameAt(x);
    if (this.style.fx) {
      warmHitFx(this.style.fx, colors);
      for (const f of this.flames.values()) if (!f.sprite.visible) soften(f.fx.ctx);
    }
  }

  burst(x: number, laneColor: number, perfect: boolean, ultra?: THREE.Color, raised = true): void {
    const height = raised ? .068+3.05*style.travel : .04;
    {
      const f = this.flameAt(x);
      f.age = 0;
      f.seed = Math.random()*100;
      f.color = ultra ? ultra.getHex(THREE.SRGBColorSpace) : laneColor;
      f.foot.scale.setScalar(1);
      f.sprite.position.set(x,height,0);
      f.foot.position.copy(f.sprite.position);
      f.tint = ultra ? '#' + ultra.getHexString() : this.style.flame ? undefined
        : '#' + this.color.setHex(this.style.colors?.[0] ?? laneColor).getHexString();
      f.foot.material.uniforms.tint.value.set(f.tint ?? '#ffb411');
      f.foot.visible = f.sprite.visible = true;
    }
    const n = (this.style.flame || this.style.fx ? 5 : perfect ? 22 : 13) * (ultra ? 2 : 1);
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
