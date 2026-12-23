/** Seamless, seeded rock and ice tiles. Generated once per selected theme. */
export function mineralTile(lava: boolean): HTMLCanvasElement {
  const size = 384;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const image = ctx.createImageData(size, size);
  let seed = lava ? 413 : 937;
  const random = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  const field = Float32Array.from({ length: 256 * 256 }, random);
  const mix = (a: number,b: number,t: number) => a+(b-a)*t;
  function noise(x: number,y: number,n: number) {
    x *= n; y *= n;
    const i=Math.floor(x), j=Math.floor(y), u=x-i, v=y-j;
    const a=i&(n-1), b=(i+1)&(n-1), c=(j&(n-1))*256, d=((j+1)&(n-1))*256;
    const t=u*u*(3-2*u);
    return mix(mix(field[a+c],field[b+c],t),mix(field[a+d],field[b+d],t),v*v*(3-2*v));
  }
  // Nearest two jittered cells define the cracks between adjacent plates.
  const count = lava ? 5 : 4;
  for (let py=0, k=0;py<size;py++) for (let px=0;px<size;px++,k+=4) {
    const u=px/size,v=py/size;
    const grain=noise(u,v,128)*.6+noise(u,v,256)*.4;
    const clouds=noise(u,v,4)*.5+noise(u,v,8)*.3+noise(u,v,16)*.2;
    const warp=lava?.13:.028;
    const x=(u+warp*(clouds+.14*noise(u,v,32)+.06*grain))*count;
    const y=(v+warp*(.6*noise(v,u,4)+.4*noise(v,u,16)+.14*noise(v,u,32)+.07*grain))*count;
    let first=10, second=10, plate=0;
    for(let j=Math.floor(y)-1;j<=Math.floor(y)+1;j++) for(let i=Math.floor(x)-1;i<=Math.floor(x)+1;i++){
      const p=((j+count)%count*count+(i+count)%count)*3;
      const dx=x-i-.12-.76*field[p],dy=y-j-.12-.76*field[p+1];
      const distance=dx*dx+dy*dy;
      if(distance<first){second=first;first=distance;plate=field[p+2];}
      else if(distance<second) second=distance;
    }
    const gap=Math.sqrt(second)-Math.sqrt(first);
    const out=image.data;
    if(lava){
      const heat=Math.exp(-gap*(35+32*clouds));
      const ember=Math.exp(-gap*6)*(.35+clouds);
      const stone=7+16*plate+16*grain+7*noise(u,v,64);
      out[k]=stone+58*ember;
      out[k+1]=230*heat;
    }else{
      const crack=Math.exp(-gap*67);
      const facet=Math.exp(-gap*13)*(plate-.35);
      const frost=15+36*clouds+15*grain+23*plate+37*facet;
      const vein=Math.exp(-Math.abs(noise(u,v,8)-.5)*75)*clouds;
      const shine=crack*115+vein*54;
      out[k]=frost*1.05;
      out[k+1]=shine*1.75;
    }
    // Blue above red = the second colour (glowing cracks).
    out[k+2]=Math.min(255,out[k]+out[k+1]);
    out[k+1]=out[k];
    out[k+3]=255;
  }
  ctx.putImageData(image,0,0);
  return canvas;
}
