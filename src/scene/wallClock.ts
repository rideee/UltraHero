import { CanvasTexture, Mesh, MeshBasicMaterial, PlaneGeometry, SRGBColorSpace } from 'three';

// Segments of a digit: top, upper right, lower right, bottom, lower left, upper left, middle.
const DIGITS = [0x3f, 0x06, 0x5b, 0x4f, 0x66, 0x6d, 0x7d, 0x07, 0x7f, 0x6f];

/** Display of the clock on the wall of the stage: the time of day, the colon blinks every second. */
export class WallClock {
  readonly mesh: Mesh;
  private readonly g: CanvasRenderingContext2D;
  private readonly texture: CanvasTexture;
  private shown = '';

  constructor(width: number, height: number) {
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = Math.round(512 * height / width);
    this.g = canvas.getContext('2d')!;
    this.texture = new CanvasTexture(canvas);
    this.texture.colorSpace = SRGBColorSpace;
    this.mesh = new Mesh(new PlaneGeometry(width, height), new MeshBasicMaterial({ map: this.texture }));
  }

  show(now = new Date()) {
    const text = `${String(now.getHours()).padStart(2, '0')}${String(now.getMinutes()).padStart(2, '0')}`;
    const key = `${text}${now.getSeconds() % 2}`;
    if (key === this.shown) return;
    this.shown = key;
    const { g } = this, { width: w, height: h } = g.canvas;
    g.fillStyle = '#05070c';
    g.fillRect(0, 0, w, h);
    const tall = h * .82, wide = tall * .68, gap = wide * .36, colon = wide * .5;
    const total = wide * 4 + gap * 4 + colon, top = (h - tall) / 2;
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
    let x = (w - total) / 2;
    for (let i = 0; i < 4; i++) {
      digit(Number(text[i]), x);
      x += wide + gap;
      if (i === 1) {
        const on = now.getSeconds() % 2 === 0;
        for (const at of [.32, .68]) line(on, x + colon / 2 - gap / 2, top + tall * at, x + colon / 2 - gap / 2, top + tall * at + .1);
        x += colon;
      }
    }
    this.texture.needsUpdate = true;
  }
}
