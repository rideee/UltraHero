import { CanvasTexture, Mesh, PlaneGeometry, ShaderMaterial, SRGBColorSpace, Vector4 } from 'three';

// Segments of a digit: top, upper right, lower right, bottom, lower left, upper left, middle.
const DIGITS = [0x3f, 0x06, 0x5b, 0x4f, 0x66, 0x6d, 0x7d, 0x07, 0x7f, 0x6f];
const W = 512;
/** Pictures in a row: ten digits, the colon dark and lit. */
const CELLS = 12;

/**
 * Display of the clock on the wall of the stage: the time of day, the colon blinks every second.
 * All digits are drawn once (0.6.10): a new picture every second stopped the card in the middle of a song.
 */
export class WallClock {
  readonly mesh: Mesh;
  private readonly material: ShaderMaterial;
  private shown = -1;

  constructor(width: number, height: number) {
    const h = Math.round(W * height / width);
    const tall = h * .82, wide = tall * .68, gap = wide * .36, colon = wide * .5, top = (h - tall) / 2;
    // Room for the glow on both sides of a digit.
    const cell = Math.ceil(wide + 2 * 20), left = (cell - wide) / 2;
    const canvas = document.createElement('canvas');
    canvas.width = cell * CELLS;
    canvas.height = h;
    const g = canvas.getContext('2d')!;
    g.fillStyle = '#05070c';
    g.fillRect(0, 0, canvas.width, h);
    g.lineWidth = tall * .125;
    g.lineCap = 'round';
    const line = (on: boolean, x1: number, y1: number, x2: number, y2: number) => {
      g.strokeStyle = on ? '#8fe9ff' : '#0b1a24';
      g.shadowColor = '#19a8ff';
      g.shadowBlur = on ? 14 : 0;
      g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.stroke();
    };
    const pad = g.lineWidth / 2, cut = pad * 1.25;
    const digit = (n: number, x: number) => {
      const a = x + pad, b = x + wide - pad, y0 = top + pad, y1 = top + tall / 2, y2 = top + tall - pad;
      const parts = [[a, y0, b, y0, 1], [b, y0, b, y1, 0], [b, y1, b, y2, 0], [a, y2, b, y2, 1], [a, y1, a, y2, 0], [a, y0, a, y1, 0], [a, y1, b, y1, 1]];
      // Dark segments first, the light of the others lies over them.
      for (const lit of [false, true]) parts.forEach(([x1, y1_, x2, y2_, flat], i) => {
        if (Boolean(DIGITS[n] >> i & 1) !== lit) return;
        if (flat) line(lit, x1 + cut, y1_, x2 - cut, y2_);
        else line(lit, x1, y1_ + cut, x2, y2_ - cut);
      });
    };
    for (let i = 0; i < CELLS; i++) {
      g.save();
      g.beginPath();
      g.rect(i * cell, 0, cell, h);
      g.clip();
      if (i < 10) digit(i, i * cell + left);
      else for (const at of [.32, .68]) line(i === 11, (i + .5) * cell, top + tall * at, (i + .5) * cell, top + tall * at + .1);
      g.restore();
    }
    const texture = new CanvasTexture(canvas);
    texture.colorSpace = SRGBColorSpace;
    const start = (W - (wide * 4 + gap * 4 + colon)) / 2;
    const middles = [0, 1, 2, 3].map((i) => start + i * (wide + gap) + (i > 1 ? colon : 0) + wide / 2);
    this.material = new ShaderMaterial({
      uniforms: { cells: { value: texture }, digits: { value: new Vector4() }, middles: { value: new Vector4(...middles) }, lit: { value: 0 } },
      vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
      fragmentShader: `
uniform sampler2D cells;
uniform vec4 digits, middles;
uniform float lit;
varying vec2 vUv;
vec3 one(float which, float middle, vec2 dx, vec2 dy) {
  float x = (vUv.x * ${W}. - middle) / ${cell}. + .5;
  return x > 0. && x < 1. ? textureGrad(cells, vec2((which + x) / ${CELLS}., vUv.y), dx, dy).rgb : vec3(0.);
}
void main() {
  vec2 size = vec2(${(W / (cell * CELLS)).toFixed(6)}, 1.), dx = dFdx(vUv) * size, dy = dFdy(vUv) * size;
  vec3 c = vec3(.0015, .0021, .0037);
  for (int i = 0; i < 4; i++) c = max(c, one(digits[i], middles[i], dx, dy));
  c = max(c, one(10. + lit, ${(start + 2 * (wide + gap) + colon / 2 - gap / 2).toFixed(2)}, dx, dy));
  gl_FragColor = vec4(c, 1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`,
    });
    this.mesh = new Mesh(new PlaneGeometry(width, height), this.material);
  }

  show(now = new Date()) {
    const h = now.getHours(), m = now.getMinutes(), lit = 1 - now.getSeconds() % 2, key = (h * 60 + m) * 2 + lit;
    if (key === this.shown) return;
    this.shown = key;
    this.material.uniforms.digits.value.set(Math.floor(h / 10), h % 10, Math.floor(m / 10), m % 10);
    this.material.uniforms.lit.value = lit;
  }
}
