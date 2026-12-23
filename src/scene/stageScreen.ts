import { CanvasTexture, SRGBColorSpace } from 'three';

// The lower part of the screen is behind the band and the highway, so the text stays in the upper part.
const W = 1024, H = 800;
export const SCREEN_RATIO = W / H;
export interface StageSong { title: string; artist: string }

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

/** LED screen behind the band: the time of day at the top, the song and its artist below. */
export class StageScreen {
  readonly texture: CanvasTexture;
  private readonly g: CanvasRenderingContext2D;
  private shown = '';

  constructor() {
    const canvas = document.createElement('canvas');
    canvas.width = W;
    canvas.height = H;
    this.g = canvas.getContext('2d')!;
    this.texture = new CanvasTexture(canvas);
    this.texture.colorSpace = SRGBColorSpace;
    // Drawn once more when the font of the game is ready.
    void document.fonts?.load('700 90px "Exo 2"').then(() => { this.shown = ''; });
  }

  show(song?: StageSong, now = new Date()) {
    const time = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
    const key = JSON.stringify([time, song?.title, song?.artist]);
    if (key === this.shown) return;
    this.shown = key;
    const { g } = this;
    g.fillStyle = '#04060f';
    g.fillRect(0, 0, W, H);
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    const font = (size: number) => { g.font = `700 ${size}px "Exo 2", sans-serif`; };
    const glow = (text: string, y: number, color: string, light: string) => {
      g.shadowColor = light;
      g.shadowBlur = 26;
      g.fillStyle = color;
      g.fillText(text, W / 2, y);
      g.shadowBlur = 0;
      g.fillText(text, W / 2, y);
    };
    const width = (s: string) => g.measureText(s).width;
    font(150);
    glow(time, 104, '#d9fbff', '#28c8ff');
    const line = g.createLinearGradient(140, 0, W - 140, 0);
    line.addColorStop(0, '#28c8ff00');
    line.addColorStop(.3, '#28c8ff');
    line.addColorStop(.7, '#c15aff');
    line.addColorStop(1, '#c15aff00');
    g.fillStyle = line;
    g.fillRect(140, 194, W - 280, 5);
    if (song?.title) {
      const room = W - 90;
      let size = 104, lines: string[] = [];
      for (; size >= 60; size -= 8) {
        font(size);
        lines = wrapLines(song.title, width, room, 2);
        if (lines.length === 1 || size <= 84 && !lines.some((l) => l.endsWith('…'))) break;
      }
      size = Math.max(size, 60);
      font(size);
      const middle = song.artist ? 315 : 380;
      lines.forEach((l, i) => glow(l, middle + (i - (lines.length - 1) / 2) * size * 1.08, '#ffffff', '#a45cff'));
      if (song.artist) {
        font(62);
        glow(wrapLines(song.artist, width, room, 1)[0], 492, '#d9a8ff', '#a03cff');
      }
    } else {
      font(104);
      glow('ULTRA HERO', 380, '#ffffff', '#a45cff');
    }
    // Rows of LEDs.
    g.fillStyle = '#00000038';
    for (let y = 0; y < H; y += 6) g.fillRect(0, y, W, 2);
    this.texture.needsUpdate = true;
  }
}
