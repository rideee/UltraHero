export type SpiderTheme = 'weaver' | 'widow' | 'venom';

/** Monochrome relief. The track material supplies the pigment, including during Ultra. */
export function spiderTile(theme: SpiderTheme): HTMLCanvasElement {
  const tile = document.createElement('canvas');
  tile.width = tile.height = 512;
  const g = tile.getContext('2d')!;
  const widow = theme === 'widow', venom = theme === 'venom';
  const base = g.createLinearGradient(0, 0, 512, 0);
  for (const [at, shade] of [[0, '#191919'], [.23, '#393939'], [.5, '#494949'], [.77, '#393939'], [1, '#191919']] as const)
    base.addColorStop(at, shade);
  g.fillStyle = base;
  g.fillRect(0, 0, 512, 512);
  g.translate(256, 256);
  g.lineJoin = 'round';
  g.lineCap = 'round';
  // Suspended silk between radial threads.
  const count = widow ? 12 : venom ? 8 : 16;
  const angle = 2 * Math.PI / count;
  g.save();
  for (let i = 0; i < count; i++) {
    g.beginPath();
    g.moveTo(0, 0);
    g.lineTo(252, 0);
    for (let r = 62; r < 256; r += widow ? 46 : 31) {
      g.moveTo(r, 0);
      g.quadraticCurveTo(.83*r*Math.cos(angle/2), .83*r*Math.sin(angle/2), r*Math.cos(angle), r*Math.sin(angle));
    }
    g.strokeStyle = theme === 'weaver' ? '#626262' : '#535353';
    g.lineWidth = 1.6;
    g.stroke();
    g.rotate(angle);
  }
  g.restore();

  function emboss(path: Path2D, color: string | CanvasGradient) {
    g.lineWidth = 9;
    g.strokeStyle = '#141414';
    g.stroke(path);
    g.lineWidth = 3;
    g.strokeStyle = '#a8a8a8';
    g.stroke(path);
    g.fillStyle = color;
    g.fill(path);
  }
  function shell(y: number, xRadius: number, yRadius: number) {
    const p = new Path2D();
    p.ellipse(0, y, xRadius, yRadius, 0, 0, 2*Math.PI);
    const metal = g.createRadialGradient(-23, y-25, 2, 0, y, yRadius);
    metal.addColorStop(0, '#555');
    metal.addColorStop(.5, '#202020');
    metal.addColorStop(1, '#090909');
    emboss(p, metal);
  }
  function spider() {
    for (const side of [-1, 1]) {
      g.save();
      g.scale(side, 1);
      const joints = [[117,-82,100,-216],[175,-34,212,-155],[178,64,223,10],[131,113,102,226]];
      joints.forEach(([x,y,tx,ty],i) => {
        const a = i*19-10;
        const knee = venom ? x*.86 : x;
        const leg = new Path2D();
        leg.moveTo(25,a);
        leg.lineTo(knee,y-10);
        leg.lineTo(tx,ty);
        leg.lineTo(knee+12,y+7);
        leg.lineTo(34,a+19);
        leg.closePath();
        emboss(leg, '#191919');
      });
      emboss(new Path2D('M 8 79 L 36 94 L 17 141 L 19 108 L 6 99 Z'), '#151515');
      g.restore();
    }
    shell(43, 49, 55);
    shell(-51, widow ? 85 : 72, 94);
    g.fillStyle = '#0000f0';
    g.fill(new Path2D(widow ? 'M-39 -105 L39 -105 L-31 0 L31 0 Z'
      : venom ? 'M0 -105 L46 -65 L0 4 L-46 -65 Z M0 -80 L-20 -61 L0 -29 L20 -61 Z'
      : 'M0 -118 L15 -62 L40 -53 L15 -44 L0 7 L-15 -44 L-40 -53 L-15 -62 Z'));
    for (const x of [-19,19]) {
      g.beginPath();
      g.ellipse(x,68,9,5,Math.sign(x)*-.4,0,Math.PI*2);
      g.fill();
    }
  }
  if (venom) {
    for (const side of [-1,1]) {
      g.save();
      g.translate(side*99, side*105);
      g.rotate(side*.52);
      g.scale(.49,.49);
      spider();
      g.restore();
    }
  } else spider();

  // Bright silk and dew catch the travelling highlights of the board shader.
  for (const side of [-1,1]) {
    g.save();
    g.scale(side,1);
    g.strokeStyle = '#0000c8';
    g.lineWidth = 6;
    g.stroke(new Path2D('M244 -256 C237 -156 96 -210 135 -125 C162 -79 226 -143 171 -152 M244 256 C237 156 96 210 135 125 C162 79 226 143 171 152'));
    for (let j=0;j<12;j++) {
      g.rotate(Math.PI/6);
      g.fillStyle = '#0000e0';
      g.beginPath();
      g.arc(j%2?184:213,0,4,0,Math.PI*2);
      g.fill();
    }
    g.restore();
  }
  const pixels = g.getImageData(0,0,512,512);
  let seed = 8723;
  for (let i=0; i<pixels.data.length; i+=4) {
    seed = (seed * 16807) % 2147483647;
    const value = pixels.data[i] + (seed / 2147483647 - .5) * 13;
    // Blue above red stays: that is the second colour of the track.
    pixels.data[i+2] = value + Math.max(0, pixels.data[i+2] - pixels.data[i]);
    pixels.data[i] = pixels.data[i+1] = value;
  }
  g.putImageData(pixels,0,0);
  return tile;
}
