import * as THREE from 'three';
import { TRACK_DEFAULT, trackLook, trackTile, ultraAt, type TrackPattern, type UltraLook, type Worn } from '../game/shopLook';

export const LANE_W = 0.5;
export const LANES = 5;
export const HALF = (LANE_W * LANES) / 2;
export const NEAR_Z = 0.9;
/** Koniec toru. Wyznacza, jak daleko widać nuty, niezależnie od ekranu. */
export const FAR_Z = -10;
/** Kolory deski i krawędzi; Ultra i motywy ze sklepu: `src/game/shopLook.ts`. */
const BOARD_COLOR = TRACK_DEFAULT.board;
const EDGE_COLOR = TRACK_DEFAULT.edge;
/** Ile kafli wzoru (kwadrat o boku deski) mieści się na długości toru. */
const PATTERN_REPEAT = (NEAR_Z - FAR_Z) / (HALF * 2 + 0.2);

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

/** Wspólna deska gry i podglądu modeli, z osobnym przesunięciem wzoru na każdym torze. */
export class TrackSurface {
  readonly board: THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial>;
  readonly edges: THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial>[];
  private readonly strings: THREE.Mesh<THREE.PlaneGeometry, THREE.ShaderMaterial>;
  private readonly patterns = new Map<TrackPattern, THREE.Texture>();
  private track = TRACK_DEFAULT;
  preset?: string;

  constructor(scene: THREE.Scene) {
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
      new THREE.MeshBasicMaterial({ color: BOARD_COLOR }),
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
    this.edges = [strip(-HALF - 0.08, 0.06, EDGE_COLOR, 0.9), strip(HALF + 0.08, 0.06, EDGE_COLOR, 0.9)];
  }

  get apronColor() {
    const color=this.board.material.color.getHex();
    if(color!==0xffffff) return color;
    return this.track.pattern==='ice' ? 0x15344a : this.track.pattern==='lava' ? 0x281414 : color;
  }

  setLook(worn: Worn): void {
    this.preset = worn.track;
    this.track = trackLook(worn);
    this.strings.material.uniforms.ink.value.setHex(this.track.lines);
    const board = this.board.material;
    const scan = this.track.pattern ? this.patternTexture(this.track.pattern) : null;
    if (board.map !== scan) {
      board.map = scan;
      board.needsUpdate = true;
    }
  }

  update(t: number, ups: number, ultra: UltraLook | null, out: boolean, ms: number): void {
    const pattern = this.board.material.map;
    if (pattern) pattern.offset.y = this.track.still ? 0 : ((t * ups) / (HALF * 2 + 0.2)) % 1;
    this.board.material.color.setHex(out ? 0x1c1c22 : ultra?.board ?? this.track.board);
    const glow = ultra && !out ? ultraAt(ultra, ms) : null;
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
      if (p === 'ice' || p === 'lava') tex.colorSpace = THREE.SRGBColorSpace;
      tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
      tex.repeat.set(1, PATTERN_REPEAT);
      if (p === 'grid') {
        // The two margins are outside the five lanes. Align the texture with the fret centres.
        tex.repeat.x = (HALF + .1) / HALF;
        tex.offset.x = (1 - tex.repeat.x) / 2;
      }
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
