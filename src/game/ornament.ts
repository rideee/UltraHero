/**
 * Linear masks, tiled along the neck. The material supplies light and colour. Ink `#…` is the first colour of the
 * track (red channel), `~…` the second one (blue channel); `trackTile` adds the relief in green (0.5.77).
 */
export type Ornament = 'scroll' | 'wing' | 'leaf' | 'tide' | 'rose' | 'bloom' | 'prism'
  | 'cathedral' | 'knot' | 'rune' | 'scan' | 'grid' | 'waves' | 'sun' | 'stars'
  | 'inferno' | 'dragon' | 'skulls' | 'music' | 'peacock';

type Point = [number, number];
const GROOVE = '#030303';
/** `#aaa` → first colour, `~aaa` → second colour. */
function tone(ink: string): string {
  const h = ink.slice(1);
  const v = parseInt(h.length === 3 ? h[0]! + h[0]! : h.slice(0, 2), 16);
  return ink[0] === '~' ? `rgb(0,0,${v})` : `rgb(${v},0,0)`;
}

export function ornament(theme: Ornament) {
  const tile = document.createElement('canvas');
  tile.width = tile.height = 512;
  const g = tile.getContext('2d')!;
  g.fillStyle = tone('#090909');
  g.fillRect(0,0,512,512);
  g.translate(256,256);
  g.lineJoin = g.lineCap = 'round';
  function stroke(d: string, w = 3, ink = '#aaa') {
    g.strokeStyle = tone(ink);
    g.lineWidth = w;
    g.stroke(new Path2D(d));
  }
  function leaf(d: string, ink = '#ddd') {
    g.fillStyle = tone(ink);
    g.fill(new Path2D(d));
  }
  /** A shape with a dark groove around it, so overlapping parts read as separate pieces. */
  function piece(d: string, ink = '#ddd', groove = 7) {
    stroke(d,groove,GROOVE);
    leaf(d,ink);
  }
  function disc(x: number, y: number, r: number, ink: string, groove = 5) {
    g.beginPath();
    g.arc(x,y,r,0,Math.PI*2);
    if (groove) {
      g.strokeStyle = tone(GROOVE);
      g.lineWidth = groove;
      g.stroke();
    }
    g.fillStyle = tone(ink);
    g.fill();
  }
  /** A brush stroke through the points: thick where `profile` is 1, thin where it is 0. */
  function brush(points: Point[], w: number, ink = '#ddd', profile = (t: number) => Math.pow(Math.sin(Math.PI*t),.7), groove = 6) {
    const at = (i: number) => points[Math.max(0,Math.min(points.length-1,i))]!;
    const line: Point[] = [];
    for (let i=0;i<points.length-1;i++) for (let j=0;j<14;j++) {
      const t=j/14, [a,b,c,d]=[at(i-1),at(i),at(i+1),at(i+2)];
      line.push([0,1].map(k => .5*(2*b[k]! + (c[k]!-a[k]!)*t + (2*a[k]!-5*b[k]!+4*c[k]!-d[k]!)*t*t
        + (3*b[k]!-a[k]!-3*c[k]!+d[k]!)*t*t*t)) as Point);
    }
    line.push(at(points.length-1));
    const left: Point[] = [], right: Point[] = [];
    line.forEach(([x,y],i) => {
      const a=line[Math.max(0,i-1)]!, b=line[Math.min(line.length-1,i+1)]!;
      const len=Math.hypot(b[0]-a[0],b[1]-a[1])||1, h=w/2*profile(i/(line.length-1));
      const nx=-(b[1]-a[1])/len*h, ny=(b[0]-a[0])/len*h;
      left.push([x+nx,y+ny]);
      right.unshift([x-nx,y-ny]);
    });
    g.beginPath();
    for (const [x,y] of [...left,...right]) g.lineTo(x,y);
    g.closePath();
    if (groove) {
      g.strokeStyle = tone(GROOVE);
      g.lineWidth = groove;
      g.stroke();
    }
    g.fillStyle = tone(ink);
    g.fill();
  }
  const taper = (t: number) => Math.pow(1-t,.75);
  /** A spiral that thins towards its centre and ends with a drop. */
  function volute(x: number, y: number, r: number, from: number, turns: number, w: number, ink = '#ddd') {
    const pts: Point[] = [];
    for (let i=0;i<=16;i++) {
      const t=i/16, a=from+t*turns*Math.PI*2, q=r*Math.pow(1-t,.85)+r*.1;
      pts.push([x+q*Math.cos(a),y+q*Math.sin(a)]);
    }
    brush(pts,w,ink,t => .35+.65*Math.sin(Math.PI*Math.min(1,.25+t*.62)));
    disc(...pts.at(-1)!,w*.42,ink,0);
  }
  /** A pointed leaf with a rib, growing from (x, y) at `angle` (0 = up). */
  function blade(x: number, y: number, angle: number, length: number, width: number, ink = '#ddd', bend = .25) {
    g.save();
    g.translate(x,y);
    g.rotate(angle);
    g.scale(width/100,length/100);
    piece(`M0 0 C-62 -26 ${-50+bend*60} -72 ${bend*80} -100 C${50+bend*60} -66 54 -24 0 0Z`,ink,6);
    stroke(`M0 -6 Q${bend*12} -58 ${bend*68} -90`,4,GROOVE);
    g.restore();
  }
  function rose(x: number, y: number, r: number) {
    g.save();
    g.translate(x,y);
    g.scale(r/100,r/100);
    for (const [ring,n,size] of [[70,6,52],[45,5,45],[22,4,34]] as const) {
      for (let i=0;i<n;i++) {
        const a=2*Math.PI*i/n+ring;
        disc(ring*Math.cos(a),ring*Math.sin(a),size,ring===70?'#6d6d6d':ring===45?'#999':'#ccc',7);
      }
    }
    volute(0,0,30,0,1.6,13,'#f2f2f2');
    g.restore();
  }
  function flower(x: number, y: number, r: number, n: number, ink = '#888') {
    g.save();
    g.translate(x,y);
    g.scale(r/100,r/100);
    for (let i=0;i<n;i++) {
      stroke('M0 10 Q-34 60 0 96 Q34 60 0 10Z',5,ink);
      leaf('M0 29 Q-14 64 0 76 Q14 64 0 29',ink);
      g.rotate(2*Math.PI/n);
    }
    g.restore();
  }
  function curl() {
    leaf('M256 -245 C230 -87 50 -184 53 -41 C55 53 198 61 199 -25 C200 -91 99 -96 104 -35 C107 -6 157 -3 151 -37 C174 -4 102 18 93 -33 C79 -115 221 -105 216 -21 C210 89 36 70 35 -40 C33 -201 218 -106 256 -245');
    stroke('M249 -189 C203 -106 8 -165 22 -21 Q32 42 100 59',3,'#777');
    leaf('M242 -145 Q227 -98 142 -99 Q190 -108 242 -145','#888');
  }
  // An underlay visible between the brighter inlays.
  for (let i=-3;i<=3;i++) for(let j=-2;j<=2;j++)
    flower(i*90,j*128+(i%2)*64,54,8,'#191919');

  for (const sign of [-1,1]) {
    g.save();
    g.scale(sign,1);
    switch(theme) {
      case 'scroll':
        curl();
        g.translate(270,96);
        g.rotate(Math.PI);
        g.scale(.83,.82);
        curl();
        break;
      case 'wing':
        // Three layers of feathers, longest at the back.
        for (const [n,length,width,ink,y] of [[8,252,44,'#8c8c8c',150],[7,176,36,'#d8d8d8',128],[5,104,31,'~e4e4e4',104]] as const)
          for (let i=0;i<n;i++) {
            const t=i/(n-1);
            blade(16+t*22,y+t*58,.22+t*1.32,length*(1-t*.36),width,ink,-.35);
          }
        disc(0,150,34,'#777');
        disc(0,150,21,'~eee');
        brush([[0,206],[38,226],[92,214],[128,236]],15,'#bbb',taper);
        break;
      case 'leaf':
        brush([[118,-300],[58,-196],[96,-84],[182,0],[176,104],[74,186],[78,300]],15,'#8a8a8a',() => 1);
        for (const [x,y,a,l,w] of [[72,-196,-.9,86,58],[80,-150,1.15,138,74],[132,-60,-1.25,118,68],[176,-18,.75,96,60],
          [186,46,-1.5,132,76],[172,112,1.9,92,58],[116,152,-.7,104,64],[78,196,1.25,140,72]] as const)
          blade(x,y,a,l,w,'#cfcfcf');
        volute(206,-196,34,Math.PI,1.3,9,'#999');
        volute(34,62,28,0,-1.3,9,'#999');
        for (const [x,y] of [[222,126],[238,146],[214,152],[24,-86],[42,-70],[22,-60]] as const) disc(x,y,10,'~ddd',4);
        break;
      case 'rose':
        brush([[214,-300],[150,-196],[64,-120],[60,-10],[150,72],[208,150],[214,300]],14,'#777',() => 1);
        for (const [x,y,a] of [[166,-220,-.9],[92,-150,2.2],[52,-60,-1.6],[92,24,2.2],[182,108,-1],[218,206,1.5]] as const)
          blade(x,y,a,38,20,'#aaa',0);
        for (const [x,y,a,l] of [[92,-150,-1.1,74],[58,-20,1.2,92],[176,98,1.5,84],[206,170,-1.2,96]] as const) blade(x,y,a,l,50,'~c8c8c8');
        rose(176,-126,64);
        rose(82,136,74);
        break;
      case 'tide':
        // Two breakers per tile: a crest that rolls into a curl, with spray and lines of swell.
        for (const y of [-128,128]) {
          g.save();
          g.translate(0,y);
          for (let i=0;i<3;i++) brush([[-6,96+i*17],[70,74+i*17],[164,98+i*15],[262,58+i*17]],8-i,'#6f6f6f',() => 1,3);
          brush([[256,86],[176,70],[112,16],[112,-54],[176,-98],[238,-74]],62,'#b8b8b8',t => .25+.75*Math.sin(Math.PI*(.12+.8*t)));
          volute(184,-34,52,-1.9,1.25,20,'#eee');
          brush([[250,64],[186,48],[140,8],[136,-42]],9,'~ddd');
          brush([[0,64],[44,44],[84,56],[122,86]],22,'#999');
          for (const [x,yy,r] of [[104,-96,9],[78,-70,6],[84,-112,5],[126,-116,7],[60,-94,4],[92,-40,5]] as const) disc(x,yy,r,'~eee',0);
          g.restore();
        }
        break;
      case 'bloom': {
        // Swirl lollipops and wrapped sweets.
        const swirl = (x: number, y: number, r: number) => {
          disc(x,y,r,'#c9c9c9',9);
          for (let i=0;i<6;i++) {
            g.save();
            g.translate(x,y);
            g.rotate(i*Math.PI/3);
            leaf(`M0 0 C${r*.1} ${-r*.5} ${r*.42} ${-r*.8} ${r*.86} ${-r*.5} A${r} ${r} 0 0 1 ${r} 0 C${r*.7} ${-r*.34} ${r*.4} ${-r*.24} 0 0Z`,'~e8e8e8');
            g.restore();
          }
        };
        brush([[160,-70],[164,20],[156,100]],14,'#888',() => 1);
        swirl(160,-100,82);
        for (const [x,y,a] of [[60,60,-.5],[196,176,.6]] as const) {
          g.save();
          g.translate(x,y);
          g.rotate(a);
          for (const e of [-1,1]) piece(`M${e*24} 0 L${e*66} -28 L${e*56} 0 L${e*66} 28Z`,'~bbb',5);
          disc(0,0,31,'#ddd',7);
          stroke('M-15 -20 Q2 0 -15 20 M9 -24 Q26 0 9 24',7,'~e8e8e8');
          g.restore();
        }
        for (const [x,y,r] of [[42,-196,13],[84,206,11],[230,56,12],[32,-24,8],[222,-222,9]] as const) flower(x,y,r*2.1,5,'~ccc');
        break;
      }
      case 'prism': {
        // Neon tubes: a soft halo, the coloured glass and a bright core.
        const tube = (d: string, second = false) => {
          stroke(d,24,second?'~242424':'#242424');
          stroke(d,11,second?'~8a8a8a':'#8a8a8a');
          stroke(d,4,second?'~fff':'#fff');
        };
        tube('M128 -226 L226 -64 H30Z');
        tube('M128 -178 L186 -84 H70Z',true);
        tube('M-10 26 L58 -14 L58 58 L128 14 L128 86 L198 42 L198 114 L266 74',true);
        tube('M196 176 a44 44 0 1 1 -88 0 a44 44 0 1 1 88 0');
        tube('M24 134 L72 176 L24 218');
        break;
      }
      case 'cathedral':
        // Pointed tracery around a rose window, flanked by pinnacles.
        stroke('M9 262 V-45 Q9 -145 125 -239 Q241 -145 241 -45 V262',10,'#999');
        stroke('M23 262 V-44 Q23 -143 125 -222 Q227 -143 227 -44 V262',3,'#eee');
        flower(125,-70,104,12,'~ccc');
        flower(125,-70,53,6,'#eee');
        for (const x of [62,125,188]) {
          g.save();
          g.translate(x,0);
          g.translate(0,x===125?22:0);
          stroke('M-29 258 V83 Q-29 43 0 15 Q29 43 29 83 V258',6,'#999');
          flower(0,84,29,4,'~eee');
          stroke('M-18 237 V146 L0 115 L18 146 V237 M0 132 V255',3);
          g.restore();
        }
        leaf('M125 -211 L139 -185 L125 -170 L111 -185Z');
        break;
      case 'knot':
        // Alternate the overpass at each crossing of the two continuous ribbons.
        for(let j=-2;j<=2;j++) {
          g.save();
          g.translate(130,j*128);
          if (j%2) flower(0,64,49,6,'#aaa');
          for (const strand of [-1,1]) {
            g.save();
            g.scale(strand*(j%2?-1:1),1);
            for (const [w,c] of [[34,GROOVE],[24,strand<0?'#ccc':'~ccc'],[9,strand<0?'#444':'~444']] as const)
              stroke('M-80 -64 C-80 -10 -4 -49 0 0 C4 49 80 10 80 64',w,c);
            g.restore();
          }
          g.restore();
        }
        break;
      case 'rune':
        // Round shields with a rune, joined by braided cords.
        for (const e of [-1,1]) for (let i=0;i<8;i++)
          brush([[222-e*12,-262+i*64],[222+e*14,-230+i*64],[222-e*12,-198+i*64]],11,e<0?'#8a8a8a':'~8a8a8a',() => 1,4);
        [-170,0,170].forEach((y,j) => {
          disc(112,y,78,'#4a4a4a',9);
          disc(112,y,66,GROOVE,0);
          for (let i=0;i<12;i++) disc(112+72*Math.cos(i*Math.PI/6),y+72*Math.sin(i*Math.PI/6),5,'~ddd',0);
          g.save();
          g.translate(112,y);
          stroke(['M0 -44 V44 M-29 -20 L0 8 L29 -20','M-6 46 V-42 L30 -12 L-6 14','M-28 -34 L28 34 M28 -34 L-28 34'][j]!,15,'#e8e8e8');
          g.restore();
        });
        break;
      case 'scan':
        // A circuit board: thick buses, chips and solder points.
        for (let y=-256;y<256;y+=8) stroke(`M0 ${y}h256`,1.5,'#1f1f1f');
        for (const [d,second] of [['M22 -256 V-150 L58 -112 V-10 L22 26 V256',0],['M52 -256 V-168 L88 -130 V10 L52 46 V256',1],
          ['M226 -256 V-196 L196 -166 M226 256 V186 L196 156',0],['M250 -256 V-120 L236 -106 V116 L250 130 V256',1]] as const) {
          stroke(d,13,GROOVE);
          stroke(d,7,second?'~bbb':'#bbb');
        }
        for (const [x,y,w,h] of [[150,-90,88,118],[146,110,76,82]] as const) {
          for (let i=0;i<5;i++) stroke(`M${x-w/2-14} ${y-h*.36+i*h*.18}h${w+28}`,5,'~ddd');
          piece(`M${x-w/2} ${y-h/2}h${w}v${h}h${-w}Z`,'#5c5c5c',8);
          stroke(`M${x-w/2+11} ${y-h/2+11}h${w-22}v${h-22}h${22-w}Z`,3,'#eee');
          disc(x-w/2+22,y+h/2-22,5,'~fff',0);
        }
        for (const [x,y] of [[40,-60],[70,76],[196,-166],[196,156],[106,18],[106,188]] as const) {
          disc(x,y,11,'#ddd');
          disc(x,y,4,GROOVE,0);
        }
        break;
      case 'grid':
        // Synthwave: a striped sun over peaks, on a glowing grid.
        for (let y=-256;y<256;y+=64) stroke(`M0 ${y}h256`,3,'#777');
        for (let x=0;x<=256;x+=64) stroke(`M${x} -256V256`,3,'#777');
        if (sign>0) {
          g.save();
          g.beginPath();
          g.arc(0,-36,128,0,Math.PI*2);
          g.strokeStyle = tone(GROOVE);
          g.lineWidth = 14;
          g.stroke();
          g.clip();
          for (let i=0;i<16;i++) {
            g.fillStyle = tone(i<7 ? '~f0f0f0' : '~c4c4c4');
            g.fillRect(-130,-164+i*16,260,i<7?17:15-(i-6)*1.25);
          }
          g.restore();
        }
        piece('M0 196 L30 116 L62 158 L112 62 L164 142 L196 104 L262 196Z','#2c2c2c',9);
        stroke('M0 196 L30 116 L62 158 L112 62 L164 142 L196 104 L262 196 M112 62 L104 128 L124 196 M30 116 L34 196 M196 104 L190 156 L206 196',4,'#eee');
        break;
      case 'waves':
        // Long ribbons that cross and overlap like silk.
        for (let i=0;i<4;i++) {
          const x=38+i*62, k=i%2?-1:1;
          brush([[x,-320],[x+34*k,-256],[x+66*k,-128],[x,0],[x-66*k,128],[x-34*k,192],[x+34*k,256],[x+60*k,320]].map(([a,b]) =>
            [a!,b!] as Point),i%2?26:38,i%2?'~b4b4b4':'#b4b4b4',t => .55+.45*Math.sin(t*Math.PI*5),7);
          brush([[x-8,-256],[x+58*k-8,-128],[x-8,0],[x-58*k-8,128],[x-8,256]],5,i%2?'~fff':'#fff',() => 1,0);
        }
        break;
      case 'sun':
        g.save(); g.scale(.96,.96); curl(); g.restore();
        for(let i=0;i<9;i++) blade(0,0,i*Math.PI/8,i%2?214:246,i%2?34:46,i%2?'~cfcfcf':'#999',0);
        disc(0,0,98,'#6c6c6c',9);
        flower(0,0,96,12,'~e8e8e8');
        disc(0,0,25,'#eee');
        for(const y of [-190,190]) flower(196,y,58,8,'~ccc');
        break;
      case 'stars':
        // A spiral galaxy, a ringed planet, a comet and a drawn constellation.
        for (let i=0;i<150;i++) disc((i*179)%256,(i*i*31)%512-256,i%9?1.6:3.2,i%2?'#999':'~bbb',0);
        g.save();
        g.translate(112,96);
        g.rotate(-.45);
        g.scale(1,.68);
        for (let arm=0;arm<4;arm++) {
          const pts: Point[] = [];
          for (let i=0;i<=12;i++) {
            const a=arm*Math.PI/2+i*.3, r=14+i*9.6;
            pts.push([r*Math.cos(a),r*Math.sin(a)]);
          }
          brush(pts,42,arm%2?'~8f8f8f':'#8f8f8f',t => Math.sin(Math.PI*Math.min(1,t*.85+.15)),0);
          brush(pts.map(([x,y]) => [x*.93,y*.93] as Point),8,'#fff',t => Math.sin(Math.PI*t),0);
        }
        disc(0,0,19,'~fff',0);
        g.restore();
        g.save();
        g.translate(168,-122);
        g.rotate(-.42);
        for (const [w,ink] of [[20,GROOVE],[11,'~e4e4e4']] as const) stroke('M-82 0 A82 25 0 0 1 82 0',w,ink);
        disc(0,0,46,'#a8a8a8',9);
        stroke('M-41 -17 Q0 -4 41 -17 M-36 25 Q0 38 36 25',6,'#666');
        for (const [w,ink] of [[20,GROOVE],[11,'~e4e4e4']] as const) stroke('M-82 0 A82 25 0 0 0 82 0',w,ink);
        g.restore();
        brush([[20,-232],[52,-196],[98,-168]],17,'~999',taper,0);
        disc(20,-232,9,'~fff',0);
        break;
      case 'inferno':
        // Hot-rod flames licking up from both edges.
        for (const [dy,ink,k] of [[0,'#8a8a8a',1],[256,'#8a8a8a',1],[-256,'#8a8a8a',1],[128,'~d8d8d8',.72],[-128,'~d8d8d8',.72],[384,'~d8d8d8',.72]] as const) {
          g.save();
          g.translate(256,dy);
          g.scale(-1,1);
          brush([[-20,120],[70*k,96],[136*k,24],[118*k,-62],[164*k,-150]],82*k,ink,taper,8);
          brush([[-20,150],[104*k,142],[206*k,86],[204*k,22],[236*k,-34]],52*k,ink,taper,8);
          brush([[-20,40],[48*k,4],[66*k,-68],[36*k,-132]],50*k,ink,taper,8);
          brush([[-16,112],[66*k,84],[118*k,18],[112*k,-40]],15*k,'~fff',taper,0);
          g.restore();
        }
        break;
      case 'dragon':
        // Overlapping scales with a ridge and a row of spines along the middle.
        // From the bottom up, so every row covers the roots of the one below it.
        for (let row=5;row>=-6;row--) for (let i=-1;i<4;i++) {
          const x=i*85.33+(row&1?42.67:0), y=row*64;
          g.save();
          g.translate(x,y);
          piece('M-45 -66 C-50 10 -20 44 0 66 C20 44 50 10 45 -66Z',(row+i)%3?'#5a5a5a':'#767676',9);
          stroke('M-31 6 C-24 30 -9 42 0 53 C9 42 24 30 31 6',5,(row+i)%3?'#c4c4c4':'~e8e8e8');
          stroke('M0 -20 V30',4,'#8a8a8a');
          g.restore();
        }
        if (sign>0) for (let j=2;j>=-3;j--) piece(`M0 ${j*128-10} L30 ${j*128+82} Q13 ${j*128+68} 0 ${j*128+96} Q-13 ${j*128+68} -30 ${j*128+82}Z`,'~d0d0d0',9);
        break;
      case 'skulls': {
        const skull = (x: number, y: number, k: number, a: number, ink: string) => {
          g.save();
          g.translate(x,y);
          g.rotate(a);
          g.scale(k,k);
          piece('M0 -72 C46 -72 66 -40 62 -4 C60 16 48 24 42 32 L40 58 Q20 72 0 72 Q-20 72 -40 58 L-42 32 C-48 24 -60 16 -62 -4 C-66 -40 -46 -72 0 -72Z',ink,10);
          for (const e of [-1,1]) {
            leaf(`M${e*10} 2 C${e*14} -20 ${e*42} -24 ${e*46} -4 C${e*46} 18 ${e*18} 24 ${e*10} 2Z`,GROOVE);
            disc(e*27,0,5,'~fff',0);
          }
          leaf('M0 12 L9 32 L0 27 L-9 32Z',GROOVE);
          stroke('M-26 46 H26 M-17 38 V60 M-6 38 V64 M6 38 V64 M17 38 V60',4,GROOVE);
          g.restore();
        };
        for (const [x,y,a] of [[60,-196,.7],[206,-10,-.7],[60,168,.7]] as const) {
          g.save();
          g.translate(x,y);
          g.rotate(a);
          for (const e of [-1,1]) disc(e*52,-8,11,'~999'), disc(e*52,8,11,'~999');
          stroke('M-50 0H50',17,GROOVE);
          stroke('M-50 0H50',11,'~999');
          g.restore();
        }
        skull(170,-146,.98,.12,'#cfcfcf');
        skull(82,14,.78,-.14,'#a4a4a4');
        skull(178,142,.9,.1,'#cfcfcf');
        break;
      }
      case 'music': {
        const wave = (y: number) => 26*Math.sin(y/256*Math.PI);
        for (let i=0;i<5;i++) {
          const pts: Point[] = [];
          for (let y=-320;y<=320;y+=32) pts.push([72+i*30+wave(y),y]);
          brush(pts,5,'#888',() => 1,3);
        }
        for (const [x,y,two] of [[102,-198,1],[176,-116,0],[118,-22,1],[190,70,0],[100,140,1],[176,226,0]] as const) {
          g.save();
          g.translate(x+wave(y),y);
          const ink = two ? '~eee' : '#eee';
          if (two) {
            stroke('M15 0V-62L73 -76V-14 M15 -50L73 -64',16,GROOVE);
            stroke('M15 0V-62L73 -76V-14 M15 -58L73 -72 M15 -48L73 -62',7,ink);
          } else {
            stroke('M15 0V-68C20 -46 46 -44 36 -14',14,GROOVE);
            stroke('M15 0V-68C20 -46 46 -44 36 -14',7,ink);
          }
          for (const [hx,hy] of two ? [[0,2],[58,-12]] : [[0,2]]) {
            g.save();
            g.translate(hx!,hy!);
            g.rotate(-.35);
            g.scale(1,.72);
            disc(0,0,18,ink,6);
            g.restore();
          }
          g.restore();
        }
        for (const [x,y] of [[28,-120],[238,-214],[24,60],[240,150],[36,214]] as const) flower(x,y,17,4,'#ccc');
        break;
      }
      case 'peacock':
        // A fan of eyed feathers.
        for (const dy of [256,0,-256]) for (const [a,l,x] of [[1.12,232,0],[.62,250,0],[.12,240,0]] as const) {
          g.save();
          g.translate(x,232+dy);
          g.rotate(a);
          brush([[0,0],[6,-l*.5],[0,-l+40]],7,'#8a8a8a',() => 1,4);
          for (let i=0;i<7;i++) for (const e of [-1,1])
            brush([[2,-l*.18-i*17],[e*18,-l*.24-i*18],[e*(24+i*3),-l*.34-i*18]],6,'#666',taper,0);
          g.translate(0,-l+34);
          piece('M0 -58 C40 -40 44 14 0 46 C-44 14 -40 -40 0 -58Z','#9a9a9a',9);
          piece('M0 -36 C28 -24 28 12 0 32 C-28 12 -28 -24 0 -36Z','~e4e4e4',5);
          leaf('M0 -14 C16 -10 16 10 0 20 C-16 10 -16 -10 0 -14Z','#2a2a2a');
          disc(0,0,5,'#fff',0);
          g.restore();
        }
        break;
    }
    g.restore();
  }
  // Blend free-form motifs into the dark ground across the tile boundary.
  if (['scroll','wing','cathedral','stars','sun','bloom','prism'].includes(theme)) {
    const fade = g.createLinearGradient(0,-256,0,256);
    for(const t of [0,1]) fade.addColorStop(t,tone('#090909'));
    for(const t of [.09,.91]) fade.addColorStop(t,'rgba(9,0,0,0)');
    g.fillStyle = fade;
    g.fillRect(-256,-256,512,512);
  }
  return tile;
}
