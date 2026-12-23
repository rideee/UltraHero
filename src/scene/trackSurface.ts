import * as THREE from 'three';
import { TRACK_DEFAULT, trackLook, trackTile, ultraAt, ultraBeam, ultraNext, type TrackPattern, type UltraLook, type Worn } from '../game/shopLook';

export const LANE_W = 0.5;
export const LANES = 5;
export const HALF = (LANE_W * LANES) / 2;
export const NEAR_Z = 0.9;
/** Koniec toru. Wyznacza, jak daleko widać nuty, niezależnie od ekranu. */
export const FAR_Z = -10;
/** Kolory deski i krawędzi; Ultra i motywy ze sklepu: `src/game/shopLook.ts`. */

const EDGE_COLOR = TRACK_DEFAULT.edge;
const WIDTH = HALF * 2 + .2;
const WHITE = new THREE.Color(1, 1, 1);

// World coordinates keep the inlay continuous on the multiplayer extension.
function deckMaterial() {
  return new THREE.ShaderMaterial({
    uniforms: {
      mask: { value: null as THREE.Texture | null }, scroll: { value: 0 },
      base: { value: new THREE.Color() }, accent: { value: new THREE.Color() }, second: { value: new THREE.Color() },
      gain: { value: 1 },
      charge: { value: 0 }, power: { value: 0 }, flash: { value: 0 },
      pulse: { value: 0 }, seconds: { value: 0 }, outOfPlay: { value: false },
    },
    vertexShader: `
      varying vec2 deck;
      void main() {
        deck = (modelMatrix * vec4(position,1.)).xz;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.);
      }`,
    fragmentShader: `
      varying vec2 deck;
      uniform sampler2D mask;
      uniform vec3 base, accent, second;
      uniform float gain, scroll, charge, power, flash, pulse, seconds;
      uniform bool outOfPlay;
      void main() {
        vec2 st = vec2(.5,scroll) + vec2(deck.x,${NEAR_Z}-deck.y)/${WIDTH};
        vec3 inlay = texture2D(mask,st).rgb;
        float relief = inlay.r;
        float bevel = inlay.g*2.-1.;
        float along = smoothstep(-5.4-power*2.7,.28,deck.y);
        float focus = exp(-abs(deck.y-.16)*1.12);
        float side = smoothstep(.15,1.34,abs(deck.x));
        float shimmer = .5+.5*cos(deck.y*4.+abs(deck.x)*3.-seconds*4.);
        float highlight = pow(.5+.5*cos(9.*length(vec2(deck.x,fract(st.y)*2.7-1.35))-seconds*3.),4.);
        float lit = (1.+along*highlight*(.16+.21*charge+.25*power))*(1.+.8*bevel);
        relief *= lit;
        float intensity = .11 + along*(.09+charge*(.27+.055*pulse));
        intensity += power*along*(.31+.16*shimmer+.14*flash);
        // Bright inlays stay darker than the notes while Ultra is on.
        intensity *= mix(gain,.8+.2/gain,power);
        vec3 rgb = vec3(.024,.022,.032) + base*(.28+.28*along);
        rgb += (accent*relief + second*inlay.b*lit)*intensity*(.77+.23*side);
        rgb += vec3(.5)*max(bevel,0.)*intensity*along;
        rgb += accent*(focus*(.055*charge+.13*power+.1*flash) + side*along*power*.075);
        if(outOfPlay) rgb = vec3(.08+.06*max(relief,inlay.b));
        gl_FragColor = vec4(pow(clamp(rgb,0.,1.),vec3(2.2)),1.);
        #include <colorspace_fragment>
      }`,
  });
}

export function rawLaneX(lane: number): number {
  return -HALF + LANE_W * (lane + 0.5);
}

// Extra geometry around the stroke lets us smooth subpixel beats even at the horizon.
const beatGeometry = new THREE.PlaneGeometry(2 * HALF, 0.32);
export function beatLine(scene: THREE.Scene) {
  const line = new THREE.Mesh(beatGeometry, new THREE.ShaderMaterial({
    transparent: true, depthWrite: false,
    uniforms: { strong: { value: 0 } },
    vertexShader: `
      varying float offset;
      void main() {
        offset = position.y;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
      }`,
    fragmentShader: `
      uniform float strong;
      varying float offset;
      void main() {
        float px = max(fwidth(offset), .00001);
        float width = max(mix(.009, .017, strong) / px, mix(.8, 1.15, strong));
        float coverage = clamp(.5 + .5 * width - abs(offset) / px, 0., 1.);
        vec3 ink = mix(vec3(.034,.040,.085), vec3(.093,.107,.198), strong);
        gl_FragColor = vec4(ink, coverage);
        #include <colorspace_fragment>
      }`,
  }));
  line.rotation.x = -Math.PI / 2;
  line.position.y = .003;
  line.visible = false;
  scene.add(line);
  return line;
}

/** Two narrow strips. The sparks travel in track space, independently of note speed. */
function ultraRails(scene: THREE.Scene) {
  const material = new THREE.ShaderMaterial({
    uniforms: { seconds: { value: 0 }, ink: { value: new THREE.Color() }, next: { value: new THREE.Color() } },
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: `
      varying vec2 coord;
      void main() {
        coord = vec2(position.x, position.y);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.);
      }`,
    fragmentShader: `
      varying vec2 coord;
      uniform float seconds;
      uniform vec3 ink, next;
      void main() {
        float z = coord.y;
        float x = coord.x;
        float u = z + seconds * 4.7;
        float pulse = pow(.5+.5*cos(u*3.), 6.);
        float arc = .026*sin(14.*u) + .014*sin(39.*u+seconds*18.) + .009*sin(73.*u);
        float width = max(.005, fwidth(x)*.5);
        float bolt = exp(-abs(x-arc*(.4+pulse))/width);
        float glow = exp(-abs(x)*21.);
        float streaks = 0.;
        for(int i=0;i<5;i++){
          float k = float(i);
          float p = fract(z*.54+seconds*(2.+.24*k)+k*.38);
          float dx = (.018+.032*k)*(1.-p)*cos(k*9.+z*1.7+seconds*3.);
          streaks += exp(-abs(x-dx)/width)*smoothstep(.72,.98,p)*(1.-smoothstep(.97,1.,p));
        }
        float energy = glow*(.65+pulse) + bolt + streaks;
        // A flowing colour runs along the neck with its next one.
        vec3 tone = mix(ink,next,.5-.5*cos(z*.9+seconds*2.2));
        gl_FragColor = vec4(tone*energy*1.8 + vec3(.63)*(bolt+streaks), min(1.,energy*3.) * (.62+.38*smoothstep(-5.45,4.55,-z)));
        #include <colorspace_fragment>
      }`,
  });
  const geometry = new THREE.PlaneGeometry(.38, NEAR_Z-FAR_Z);
  const group = new THREE.Group();
  for (const sign of [-1,1]) {
    const mesh = new THREE.Mesh(geometry,material);
    mesh.rotation.x = -Math.PI/2;
    mesh.position.set(sign*(HALF+.08),.009,(NEAR_Z+FAR_Z)/2);
    mesh.renderOrder = 2;
    group.add(mesh);
  }
  group.visible = false;
  scene.add(group);
  return { group, uniforms: material.uniforms };
}

/** Wspólna deska gry i podglądu modeli, z osobnym przesunięciem wzoru na każdym torze. */
export class TrackSurface {
  private readonly rails: ReturnType<typeof ultraRails>;
  private lastMs = -1;
  private active = false;
  private powerColor = new THREE.Color();
  private powerLight = new THREE.Color();
  readonly deck = deckMaterial();
  readonly board: THREE.Mesh<THREE.PlaneGeometry, THREE.ShaderMaterial>;
  readonly edges: THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial>[];
  private readonly strings: THREE.Mesh<THREE.PlaneGeometry, THREE.ShaderMaterial>;
  private readonly patterns = new Map<TrackPattern, THREE.Texture>();
  private track = TRACK_DEFAULT;
  preset?: string;

  constructor(scene: THREE.Scene) {
    this.rails = ultraRails(scene);
    // Tylko krawędzie zanikają w oddali. Deska całkowicie zasłania scenę.
    const c = document.createElement('canvas');
    c.width = 1;
    c.height = 64;
    const ctx = c.getContext('2d')!;
    const grad = ctx.createLinearGradient(0, 0, 0, 64);
    grad.addColorStop(0, 'rgba(255,255,255,0)');
    grad.addColorStop(0.45, 'rgba(255,255,255,1)');
    grad.addColorStop(1, 'rgba(255,255,255,1)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 1, 64);
    const alpha = new THREE.CanvasTexture(c);

    const board = new THREE.Mesh(
      new THREE.PlaneGeometry(HALF * 2 + 0.2, NEAR_Z - FAR_Z),
      this.deck,
    );
    this.board = board;
    board.rotation.x = -Math.PI / 2;
    board.position.z = (NEAR_Z + FAR_Z) / 2;
    scene.add(board);
    const strip = (x: number, width: number, color: number, opacity: number) => {
      const m = new THREE.Mesh(
        new THREE.PlaneGeometry(width, NEAR_Z - FAR_Z),
        new THREE.MeshBasicMaterial({ color, transparent: true, alphaMap: alpha, opacity }),
      );
      m.rotation.x = -Math.PI / 2;
      m.position.set(x, 0.002, (NEAR_Z + FAR_Z) / 2);
      scene.add(m);
      return m;
    };
    this.strings = this.laneLines();
    scene.add(this.strings);
    this.setLook({});
    this.edges = [strip(-HALF - 0.08, 0.06, EDGE_COLOR, 0.9), strip(HALF + 0.08, 0.06, EDGE_COLOR, 0.9)];
  }

  /** Koniec toru w głębi (z < 0): deska, struny, krawędzie i smugi rozciągnięte od strony gracza. */
  setFar(far: number): void {
    const k = (NEAR_Z - far) / (NEAR_Z - FAR_Z);
    for (const m of [this.board, this.strings, ...this.edges, ...(this.rails.group.children as THREE.Mesh[])]) {
      m.scale.y = k;
      m.position.z = (NEAR_Z + far) / 2;
    }
  }

  reset(): void {
    this.lastMs = -1;
    this.active = false;
    this.deck.uniforms.flash.value = 0;
  }

  setLook(worn: Worn): void {
    this.preset = worn.track;
    this.track = trackLook(worn);
    this.strings.material.uniforms.ink.value.setHex(this.track.lines);
    // Wzory ze sklepu są jaśniejsze od darmowego, ale nadal ciemniejsze od nut.
    this.deck.uniforms.gain.value = this.track === TRACK_DEFAULT ? 1 : 1.5;
    this.deck.uniforms.mask.value = this.patternTexture(this.track.pattern);
    const base = this.deck.uniforms.base.value.setHex(this.track.board).convertLinearToSRGB();
    base.multiplyScalar(Math.min(.55, .13/Math.max(base.r,base.g,base.b)));
  }

  update(t: number, ups: number, ultra: UltraLook | null, out: boolean, ms: number, multiplier: number, pulse: number): void {
    const u = this.deck.uniforms;
    const dt = this.lastMs < 0 || ms < this.lastMs ? 1 : (ms-this.lastMs)/1000;
    this.lastMs = ms;
    const glow = ultra && !out ? ultraAt(ultra, ms) : null;
    u.scroll.value = this.track.still ? 0 : (t * ups / WIDTH) % 1;
    u.seconds.value = ms / 1000;
    u.outOfPlay.value = out;
    u.pulse.value = pulse;
    u.charge.value = THREE.MathUtils.damp(u.charge.value, (multiplier-1)/3, 12, dt);
    u.power.value = THREE.MathUtils.damp(u.power.value, glow ? 1 : 0, 15, dt);
    u.flash.value = glow ? (this.active ? u.flash.value*Math.exp(-dt*5) : 1) : 0;
    this.active = !!glow;
    u.accent.value.setHex(this.track.edge).convertLinearToSRGB();
    if (ultra && glow) this.powerColor.setRGB(...ultraBeam(ultra,ms));
    u.second.value.setHex(this.track.second ?? this.track.edge).convertLinearToSRGB();
    u.accent.value.lerp(this.powerColor, u.power.value);
    // W Ultra drugi kolor to jaśniejszy odcień Ultra, więc wzór zostaje dwubarwny.
    if (u.power.value > 0.001) {
      if (ultra?.cycle && glow) this.powerLight.setRGB(...ultraNext(ultra, ms));
      else if (!ultra?.cycle) this.powerLight.copy(this.powerColor).lerp(WHITE, .22);
      u.second.value.lerp(this.powerLight, u.power.value);
    }
    this.rails.group.visible = !!glow;
    if (ultra && glow) {
      this.rails.uniforms.seconds.value = ms / 1000;
      this.rails.uniforms.ink.value.setRGB(...ultraBeam(ultra,ms), THREE.SRGBColorSpace);
      if (ultra.cycle) this.rails.uniforms.next.value.setRGB(...ultraNext(ultra,ms), THREE.SRGBColorSpace);
      else this.rails.uniforms.next.value.copy(this.rails.uniforms.ink.value);
    }
    for (const edge of this.edges) {
      if (glow) edge.material.color.setRGB(...glow, THREE.SRGBColorSpace);
      else edge.material.color.setHex(out ? 0x55555c : this.track.edge);
    }
  }

  /** Wzór deski z `trackTile`: kafel o boku = szerokość deski, własna kopia na tor (jedzie z nutami tego toru). */
  private patternTexture(p: TrackPattern): THREE.Texture {
    let tex = this.patterns.get(p);
    if (!tex) {
      tex = new THREE.CanvasTexture(trackTile(p));
      tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
      tex.anisotropy = 8;
      this.patterns.set(p, tex);
    }
    return tex;
  }

  /** Wygładzone struny o stałej grubości w pikselach, także pomiędzy kolumnami pikseli. */
  private laneLines() {
    const material = new THREE.ShaderMaterial({
      uniforms: { ink: { value: new THREE.Color(TRACK_DEFAULT.lines) } },
      transparent: true, depthWrite: false,
      vertexShader: `
        varying vec2 coord;
        void main() {
          coord = uv;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
        }`,
      fragmentShader: `
        varying vec2 coord;
        uniform vec3 ink;
        void main() {
          float x = coord.x * ${LANES}.;
          float px = length(vec2(dFdx(x), dFdy(x)));
          float dist = abs(fract(x) - .5) / max(px, .00001);
          float coverage = clamp(1.1 - dist, 0., 1.);
          // Keep the original muted string tint beneath the profile colour.
          gl_FragColor = vec4(ink * vec3(.156, .144, .246), .55 * coverage * smoothstep(0., .45, 1. - coord.y));
          #include <colorspace_fragment>
        }`,
    });
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(2 * HALF, NEAR_Z - FAR_Z), material);
    mesh.rotation.x = -Math.PI / 2;
    mesh.position.set(0, .002, (NEAR_Z + FAR_Z) / 2);
    return mesh;
  }
}
