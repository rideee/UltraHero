import { BAND_COLORS, BAND_LOGOS, type Band } from '../bandLogo';
import { CanvasTexture, Mesh, PlaneGeometry, ShaderMaterial, SRGBColorSpace, Color } from 'three';

// The lower part of the screen is behind the band and the highway, so the text stays in the upper part.
const W = 1024, H = 800;
export const SCREEN_RATIO = W / H;
/** `left` and `length` in seconds of the song. */
export interface StageSong {
  /** Zespół gracza (0.6.22). */
  band?: Band; title: string; artist: string; left?: number; length?: number }

/** Splits a text into at most `max` lines that fit, the last one shortened when it has to be. */
export function wrapLines(text: string, width: (s: string) => number, room: number, max: number): string[] {
  const lines: string[] = [];
  for (const word of text.trim().split(/\s+/)) {
    const last = lines.at(-1);
    if (last !== undefined && (width(`${last} ${word}`) <= room || lines.length === max)) lines[lines.length - 1] = `${last} ${word}`;
    else lines.push(word);
  }
  return lines.map((line) => {
    if (width(line) <= room) return line;
    let cut = line;
    while (cut && width(`${cut}…`) > room) cut = cut.slice(0, -1).trimEnd();
    return `${cut}…`;
  });
}

/** Time left as 3:07 or 1:02:45. The last second shows 0:01, the end 0:00. */
export function timeLeft(seconds: number): string {
  const s = Math.max(0, Math.ceil(seconds - 1e-6)), two = (n: number) => String(n).padStart(2, '0');
  return s >= 3600 ? `${Math.floor(s / 3600)}:${two(Math.floor(s / 60) % 60)}:${two(s % 60)}` : `${Math.floor(s / 60)}:${two(s % 60)}`;
}

function panel(width: number, height: number) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  const g = canvas.getContext('2d')!;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  return { g, texture };
}

function glow(g: CanvasRenderingContext2D, text: string, x: number, y: number, color: string, light: string) {
  g.shadowColor = light;
  g.shadowBlur = 26;
  g.fillStyle = color;
  g.fillText(text, x, y);
  g.shadowBlur = 0;
  g.fillText(text, x, y);
}

// Digits of the time left, side by side in one picture (0.6.10): a new picture every second stopped the card for 8 to 35 ms.
const GLYPHS = '0123456789:', CELL = 132, MOST = 7;
/** Where the letters of a time stand (middle of each, around `middle`) and which ones they are. */
export function placeDigits(text: string, widths: readonly number[], middle: number): { glyph: number; x: number }[] {
  const glyphs = [...text].map((c) => GLYPHS.indexOf(c)).filter((g) => g >= 0).slice(0, MOST);
  let x = middle - glyphs.reduce((sum, g) => sum + widths[g]!, 0) / 2;
  return glyphs.map((glyph) => {
    const w = widths[glyph]!;
    x += w;
    return { glyph, x: x - w / 2 };
  });
}

/** Bars from the bottom edge of the screen and the bar of the time that is left. Drawn by the graphics card. */
const fragment = `
uniform sampler2D words, digits;
uniform float glyphs[${MOST}], spots[${MOST}];
uniform int count;
uniform vec3 tint;
uniform float part, beat, level;
varying vec2 vUv;
float rnd(float a, float b) { return fract(sin(a * 12.9898 + b * 78.233) * 43758.5453); }
void main() {
  vec2 px = vec2(vUv.x * ${W}., (1. - vUv.y) * ${H}.);
  vec3 c = texture2D(words, vUv).rgb;
  // Every digit is already on the card, the song only changes which one is shown where.
  vec2 size = vec2(${CELL * GLYPHS.length}., 160.), dx = dFdx(px) / size, dy = dFdy(px) / size;
  float y = (px.y - 6.) / 160.;
  if (y > 0. && y < 1.) for (int i = 0; i < ${MOST}; i++) {
    if (i >= count) break;
    float x = (px.x - spots[i]) / ${CELL}. + .5;
    if (x > 0. && x < 1.) c += textureGrad(digits, vec2((glyphs[i] + x) / ${GLYPHS.length}., 1. - y), dx, dy).rgb;
  }
  if (part >= 0.) {
    float x = (px.x - 140.) / ${W - 280}.;
    float edge = smoothstep(8.5, 6.5, abs(px.y - 178.)) * step(0., x) * step(x, 1.);
    float full = smoothstep(part + .002, part, x);
    c += edge * mix(vec3(.02, .025, .06), mix(tint, vec3(1.), .25), full);
    c += full * step(0., x) * tint * .35 * exp(-abs(px.y - 178.) * .09);
  }
  // Digital equaliser: 32 columns of blocks.
  float k = floor(vUv.x * 32.), n = floor(beat), u = beat - n;
  float rise = mix(rnd(k, n - 1.) * .55, rnd(k, n), smoothstep(0., .07, u)) * mix(1., .5, smoothstep(.05, .95, u));
  float side = abs(k - 15.5) / 15.5;
  float high = level * (.16 + .84 * rise) * (.66 + .34 * side) * 24.;
  float row = (${H}. - px.y) / 17.;
  vec2 cell = vec2(fract(vUv.x * 32.), fract(row));
  float block = step(.14, cell.x) * step(cell.x, .86) * step(.2, cell.y);
  float on = step(floor(row), high - .5);
  vec3 lit = mix(tint, vec3(1.), .55 * step(high - 1.5, floor(row)));
  c += block * (on * lit * (.5 + .5 * floor(row) / 21.) + (1. - on) * tint * .012 * step(row, 21.));
  // Rows of LEDs.
  c *= 1. - .3 * step(mod(px.y, 6.), 2.);
  gl_FragColor = vec4(c, 1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;

/** LED screen behind the band: the time left, the title and the artist close together, bars that jump to the beat. */
export class StageScreen {
  private readonly words = panel(W, H);
  private readonly digits = panel(CELL * GLYPHS.length, 160);
  private widths: number[] = [];
  private readonly material = new ShaderMaterial({
    uniforms: {
      words: { value: this.words.texture }, digits: { value: this.digits.texture },
      glyphs: { value: Array<number>(MOST).fill(0) }, spots: { value: Array<number>(MOST).fill(0) }, count: { value: 0 },
      tint: { value: new Color(0x43deff) }, part: { value: -1 }, beat: { value: 0 }, level: { value: .5 },
    },
    vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: fragment,
  });
  readonly mesh: Mesh;
  private shown = '';
  private clock = '';

  constructor(width: number) {
    this.mesh = new Mesh(new PlaneGeometry(width, width / SCREEN_RATIO), this.material);
    // Drawn once more when the font of the game is ready.
    this.drawDigits();
    void document.fonts?.load('700 90px "Exo 2"').then(() => { this.shown = this.clock = ''; this.drawDigits(); });
  }

  show(song: StageSong | undefined, beat: number, level: number, tint: Color) {
    const u = this.material.uniforms;
    u.beat.value = beat;
    u.level.value = Math.min(1, level);
    u.tint.value.copy(tint);
    const timed = song?.title && song.length !== undefined && song.length > 0 && song.left !== undefined;
    u.part.value = timed ? Math.min(1, Math.max(0, song.left! / song.length!)) : -1;
    this.showTime(timed ? timeLeft(Math.min(song.left!, song.length!)) : '-');
    const key = JSON.stringify([song?.title, song?.artist, song?.band]);
    if (key === this.shown) return;
    this.shown = key;
    this.showSong(song);
  }

  private drawDigits() {
    const { g, texture } = this.digits;
    g.fillStyle = '#000';
    g.fillRect(0, 0, CELL * GLYPHS.length, 160);
    g.font = '700 132px "Exo 2", sans-serif';
    this.widths = [...GLYPHS].map((c) => g.measureText(c).width);
    [...GLYPHS].forEach((c, i) => {
      g.save();
      g.beginPath();
      g.rect(i * CELL, 0, CELL, 160);
      g.clip();
      glow(g, c, (i + .5) * CELL, 84, '#d9fbff', '#28c8ff');
      g.restore();
    });
    texture.needsUpdate = true;
  }

  private showTime(text: string) {
    if (text === this.clock) return;
    this.clock = text;
    const u = this.material.uniforms, places = placeDigits(text, this.widths, 512);
    u.count.value = places.length;
    places.forEach(({ glyph, x }, i) => {
      u.glyphs.value[i] = glyph;
      u.spots.value[i] = x;
    });
  }

  /** Znak i nazwa zespołu nad tytułem, rysowane raz przed utworem. */
  private drawBand(band: Band) {
    const { g } = this.words, color = BAND_COLORS[band.color], size = 44;
    g.save();
    g.font = `700 ${size}px "Exo 2", sans-serif`;
    g.textAlign = 'left';
    g.textBaseline = 'middle';
    const name = band.name.toUpperCase(), w = g.measureText(name).width + size + 14, x = (W - w) / 2, y = 236;
    g.fillStyle = color;
    g.shadowColor = color;
    g.shadowBlur = 18;
    g.fillText(name, x + size + 14, y + 2);
    g.translate(x, y - size / 2);
    g.scale(size / 24, size / 24);
    g.fill(new Path2D(BAND_LOGOS[band.logo]), 'evenodd');
    g.restore();
  }

  private showSong(song?: StageSong) {
    const { g, texture } = this.words;
    g.fillStyle = '#04060f';
    g.fillRect(0, 0, W, H);
    const font = (size: number) => { g.font = `700 ${size}px "Exo 2", sans-serif`; };
    const width = (s: string) => g.measureText(s).width;
    if (song?.title) {
      const room = W - 90;
      let size = 104, lines: string[] = [];
      for (; size >= 60; size -= 8) {
        font(size);
        lines = wrapLines(song.title, width, room, 2);
        if (lines.length === 1 || size <= 80 && !lines.some((l) => l.endsWith('…'))) break;
      }
      size = Math.max(size, 60);
      font(size);
      const first = (song.band ? 262 : 210) + size * .55, last = first + (lines.length - 1) * size;
      lines.forEach((l, i) => glow(g, l, W / 2, first + i * size, '#ffffff', '#a45cff'));
      if (song.artist) {
        const under = last + size * .5 + 40;
        font(66);
        glow(g, wrapLines(song.artist, width, room, 1)[0], W / 2, under, '#d9a8ff', '#a03cff');
      }
      if (song.band) this.drawBand(song.band);
    } else {
      font(118);
      glow(g, 'ULTRA HERO', W / 2, 220, '#ffffff', '#a45cff');
    }
    texture.needsUpdate = true;
  }
}
