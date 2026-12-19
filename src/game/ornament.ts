/** Linear masks, tiled along the neck. The material supplies light and colour. */
export type Ornament = 'scroll' | 'wing' | 'leaf' | 'tide' | 'rose' | 'bloom' | 'prism'
  | 'cathedral' | 'knot' | 'rune' | 'scan' | 'grid' | 'waves' | 'sun' | 'stars';

export function ornament(theme: Ornament) {
  const tile = document.createElement('canvas');
  tile.width = tile.height = 512;
  const g = tile.getContext('2d')!;
  g.fillStyle = '#090909';
  g.fillRect(0,0,512,512);
  g.translate(256,256);
  g.lineJoin = g.lineCap = 'round';
  function stroke(d: string, w = 3, ink = '#aaa') {
    g.strokeStyle = ink;
    g.lineWidth = w;
    g.stroke(new Path2D(d));
  }
  function leaf(d: string, ink = '#ddd') {
    g.fillStyle = ink;
    g.fill(new Path2D(d));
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
        for(let i=0;i<8;i++){
          g.save();
          g.translate(13,135-i*33);
          g.rotate(-.08*i);
          leaf('M8 96 Q66 8 222 -94 Q210 -40 151 -24 Q174 -43 183 -58 Q66 22 8 96',i%2?'#898989':'#ddd');
          stroke('M22 89 Q112 8 193 -21',3,'#666');
          g.restore();
        }
        flower(48,181,54,9);
        break;
      case 'leaf':
      case 'rose':
        stroke('M132 -259 C-90 -64 354 65 132 259',7);
        for(let j=-2;j<=2;j++){
          g.save();
          g.translate(132+61*Math.sin(j*1.22),j*99);
          g.scale(j%2?-1:1,1);
          if(theme==='rose'){
            flower(25,0,56,7,'#ddd');
            leaf('M-16 -46 L-76 -75 Q-39 -44 -26 -12');
          } else {
            leaf('M0 0 Q28 -76 100 -84 Q82 -21 16 -9 L79 -69Z');
            stroke('M6 4 Q58 12 104 -63',2);
          }
          g.restore();
        }
        break;
      case 'tide':
        for(let i=-1;i<=1;i++) {
          g.save();
          g.translate(0,171*i+35);
          g.scale(1,.54);
          curl();
          g.restore();
        }
        break;
      case 'bloom':
        flower(151,0,110,9,'#ddd');
        for(const y of [-173,173]) flower(79,y,74,6);
        break;
      case 'prism':
        for (const y of [-133,123]) {
          g.save();
          g.translate(190,y);
          stroke('M44 -117 L-47 -40 L-25 34 L50 99 M8 -70 L-86 3 L21 98',5,'#777');
          stroke('M0 -36 L32 4 L-6 39 L-32 -9Z M-6 39 L0 -36 L-32 -9 L32 4',3,'#aaa');
          g.restore();
        }
        break;
      case 'cathedral':
        // Pointed tracery around a rose window, flanked by pinnacles.
        stroke('M9 262 V-45 Q9 -145 125 -239 Q241 -145 241 -45 V262',10,'#999');
        stroke('M23 262 V-44 Q23 -143 125 -222 Q227 -143 227 -44 V262',3,'#eee');
        flower(125,-70,104,12,'#ccc');
        flower(125,-70,53,6,'#eee');
        for (const x of [62,125,188]) {
          g.save();
          g.translate(x,0);
          g.translate(0,x===125?22:0);
          stroke('M-29 258 V83 Q-29 43 0 15 Q29 43 29 83 V258',6,'#999');
          flower(0,84,29,4,'#eee');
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
          if (j%2) flower(0,64,49,6);
          for (const strand of [-1,1]) {
            g.save();
            g.scale(strand*(j%2?-1:1),1);
            for (const [w,c] of [[26,'#050505'],[17,'#ddd'],[8,'#444']] as const)
              stroke('M-80 -64 C-80 -10 -4 -49 0 0 C4 49 80 10 80 64',w,c);
            g.restore();
          }
          g.restore();
        }
        break;
      case 'rune':
        stroke('M61 -256 V256 M215 -256 V256',3,'#777');
        for(let j=-2;j<=2;j++){
          g.save();
          g.translate(138,j*104);
          stroke('M0 -46 L63 0 L0 46 L-63 0Z',3,'#777');
          stroke(['M0 -30 V30 M-20 -13 L0 6 L20 -13','M0 29 V-28 L23 -7 L0 9','M-21 -15 L21 15 M21 -15 L-21 15'][Math.abs(j)],7,'#eee');
          g.restore();
        }
        break;
      case 'scan':
      case 'grid':
        for(let y=-256;y<256;y+=theme==='scan'?8:64)
          stroke('M0 '+y+'h256',2,'#444');
        if(theme==='scan') for(let j=0;j<6;j++){
          g.translate(33,0);
          stroke('M0 -256 V-87 L29 -58 V26 M29 57 V83 L0 112 V256',4);
          flower(29,42,12,4,'#fff');
        } else for(let j=1;j<=2;j++) {
          g.translate(95,0);
          stroke('M0 -256 V256',4);
          for(let y=-256;y<=256;y+=64) flower(0,y,16,4,'#fff');
        }
        break;
      case 'waves':
        for (let i=0;i<9;i++){
          g.save();
          g.translate(15+i*3,34+i*9);
          g.scale(.94,.9);
          stroke('M244 -235 C218 -80 45 -231 44 -54 C42 101 235 -56 203 -112 C164 -178 5 -67 60 113 Q88 187 237 88',i%3?3:6,i%3?'#777':'#ddd');
          g.restore();
        }
        break;
      case 'sun':
        g.save(); g.scale(.96,.96); curl(); g.restore();
        flower(0,0,210,18,'#aaa');
        flower(0,0,115,9,'#eee');
        for(const y of [-182,182]) flower(183,y,70,8);
        break;
      case 'stars':
        // Spiral nebula and the orbit of a ringed planet.
        g.save();
        g.translate(148,35);
        g.rotate(-.6);
        g.scale(1,.62);
        for(let i=0;i<5;i++){
          g.rotate(2*Math.PI/5);
          leaf('M5 0 C65 7 28 111 -126 129 C6 103 58 22 5 0','#999');
          for(let j=0;j<90;j++){
            const r=18+j*1.72, a=j*.025+.17*Math.sin(j*23);
            g.fillRect(r*Math.cos(a),r*Math.sin(a),3,3);
          }
        }
        g.restore();
        stroke('M49 -137 a31 31 0 1 1 62 0 a31 31 0 1 1 -62 0 M21 -108 Q60 -105 140 -168 Q106 -170 21 -108',5,'#ccc');
        stroke('M14 -203 L180 -121 L104 0 L224 119 L63 166 L104 0 L14 -203',2,'#666');
        for(const [x,y] of [[14,-203],[180,-121],[104,0],[224,119],[63,166]]) flower(x,y,25,4,'#fff');
        for(let i=0;i<240;i++) g.fillRect((i*179)%251,(i*i*31)%509-255,3,3);
    }
    g.restore();
  }
  // Blend free-form motifs into the dark ground across the tile boundary.
  if (['scroll','wing','leaf','rose','tide','cathedral','stars'].includes(theme)) {
    const fade = g.createLinearGradient(0,-256,0,256);
    for(const t of [0,1]) fade.addColorStop(t,'#090909');
    for(const t of [.09,.91]) fade.addColorStop(t,'rgba(9,9,9,0)');
    g.fillStyle = fade;
    g.fillRect(-256,-256,512,512);
  }
  return tile;
}
