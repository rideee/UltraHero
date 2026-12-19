/** Draw in a 128 × 192 frame. The extra space below the key lets the glow fade out. */
export const BLAZE_LIFE = .31;
export function drawBlaze(g: CanvasRenderingContext2D, age: number, tint?: string, seed = 0, shopFoot = true) {
  const t = age / BLAZE_LIFE;
  if (t < 0 || t >= 1) return;
  const power = Math.min(1, .32 + 5*t) * Math.pow(1-t, .55);
  const gold = tint ?? '#ff660c';
  const hot = tint ?? '#ffdb28';
  g.save();
  g.translate(64,144);
  const opacity = Math.min(1,(1-t)*2.8);
  g.globalAlpha = opacity*.44;
  const glow = g.createRadialGradient(0,-14,0,0,-14,60);
  glow.addColorStop(0, hot);
  glow.addColorStop(1, 'transparent');
  g.fillStyle = glow;
  g.fillRect(-64,-80,128,128);
  const gradient = g.createLinearGradient(0,6,0,-135*power);
  gradient.addColorStop(0,'rgba(255,254,250,0)');
  gradient.addColorStop(.095,'rgba(255,254,250,.86)');
  gradient.addColorStop(.14,tint ? '#eaffff' : '#fff887');
  gradient.addColorStop(.34,hot);
  gradient.addColorStop(1,gold);
  g.fillStyle = gradient;
  for (let i=-4; i<=4; i++) {
    const phase = i*3.8 + t*17 + seed;
    const h = (127 - Math.abs(i)*16 + 28*Math.cos(phase))*power;
    const x = i*8;
    const r = (12-Math.abs(i)*1.3)*(1-t*.38);
    g.globalAlpha = opacity * (.57+.24*Math.cos(phase));
    g.beginPath();
    for (const side of [-1,1]) {
      for (let j=0; j<=24; j++) {
        const u = side<0 ? j/24 : 1-j/24;
        const drift = Math.sin(phase-u*8)*10 + Math.sin(phase*1.8-u*16)*4;
        const width = r * (1-u) * (1+.32*Math.sin(phase-u*14));
        const base = 4 * (1 - (x/36)**2);
        g.lineTo(x + drift*u + side*width, -u*h + base*(1-u));
      }
    }
    g.fill();
  }
  g.globalAlpha = opacity;
  for (let i=0; i<7; i++) {
    const p = (t*1.4 + i*.41) % 1;
    g.fillRect(Math.sin(i*12.7+seed+p)*46,-p*128*power,1.8,5*(1-p));
  }
  // In 3D the glow is a separate plane on the moving button.
  if (!shopFoot) {
    // Fade the upright tongues before they meet the horizontal glow.
    const fade = g.createLinearGradient(0,-19,0,4);
    fade.addColorStop(0,'#fff');
    fade.addColorStop(1,'transparent');
    g.globalCompositeOperation = 'destination-in';
    g.globalAlpha = 1;
    g.fillStyle = fade;
    g.fillRect(-64,-144,128,192);
    g.restore();
    return;
  }
  g.globalAlpha = opacity*.75;
  g.scale(1,.48);
  const foot = g.createRadialGradient(0,0,0,0,0,42);
  foot.addColorStop(0,'#fff');
  foot.addColorStop(.28,'#fff');
  foot.addColorStop(.55,hot);
  foot.addColorStop(1,'transparent');
  g.fillStyle = foot;
  g.fillRect(-42,-42,84,84);
  g.restore();
}
