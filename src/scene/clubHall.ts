import * as T from 'three';
import logoUrl from '../../assets/ui/neon.webp';
import posterUrl from '../../assets/stage/posters.webp';
import { PODIUM } from './crowdPlan';

/** Tools of the static scenery in underground.ts: everything ends up in a few shared meshes. */
interface Set {
  box(color: number, x: number, y: number, z: number, w: number, h: number, d: number): void;
  bar(color: number, a: number[], b: number[], radius: number): void;
  ball(color: number, x: number, y: number, z: number, w: number, h: number, d: number): void;
}

/** Hall in front of the stage. The audience (crowdPlan.ts) stands between the barrier and the bar. */
export const HALL = { side: 21, back: 19, floor: 0, top: 6.36, barrier: 3.1 };
const black = 0x0b0d14, metal = 0x353c4b, warm = 0xffb066;

function exitSign() {
  const c = document.createElement('canvas');
  c.width = 256; c.height = 128;
  const g = c.getContext('2d')!;
  g.scale(2, 2);
  g.fillStyle = '#0fae5c'; g.fillRect(0, 0, 128, 64);
  g.strokeStyle = '#ffffff'; g.lineWidth = 2; g.strokeRect(2.5, 2.5, 123, 59);
  g.fillStyle = g.strokeStyle = '#ffffff';
  // A door and a running figure, so that no language is needed.
  g.fillRect(84, 8, 30, 48);
  g.lineWidth = 7; g.lineCap = 'round'; g.lineJoin = 'round';
  g.beginPath(); g.arc(58, 14, 6, 0, 7); g.fill();
  g.beginPath(); g.moveTo(53, 26); g.lineTo(45, 40); g.lineTo(54, 47); g.lineTo(47, 57); g.stroke();
  g.beginPath(); g.moveTo(45, 40); g.lineTo(34, 50); g.lineTo(24, 47); g.stroke();
  g.beginPath(); g.moveTo(36, 26); g.lineTo(53, 25); g.lineTo(62, 33); g.lineTo(71, 29); g.stroke();
  const map = new T.CanvasTexture(c);
  map.colorSpace = T.SRGBColorSpace;
  return map;
}

/** Closed double door in the wall at z, seen from the hall. */
function door({ box, bar }: Set, place: (x: number, y: number, z: number) => [number, number, number], turned: boolean) {
  const part = (color: number, x: number, y: number, z: number, w: number, h: number, d: number) => {
    const [px, py, pz] = place(x, y, z);
    box(color, px, py, pz, turned ? d : w, h, turned ? w : d);
  };
  for (const side of [-1, 1]) {
    part(0x1a1e29, side * 1.29, 1.42, .06, .12, 2.96, .2);
    // Plain dark steel leaves without windows.
    part(-0x0d0f16, side * .61, 1.38, .06, 1.2, 2.74, .09);
    for (const y of [.74, 2.02]) part(-0x12151e, side * .61, y, .112, .96, y > 1 ? .98 : 1.06, .016);
    const a = place(side * .16, 1.2, .2), b = place(side * 1.06, 1.2, .2);
    bar(0x8b94a5, a, b, .028);
    for (const at of [.2, 1.02]) part(0x59606e, side * at, 1.2, .15, .06, .1, .12);
  }
  part(0x1a1e29, 0, 2.86, .06, 2.7, .12, .2);
  part(black, 0, .02, .1, 2.6, .05, .3);
}

/** Walls, door, podiums, posters and lamps. Everything but the glow is part of the static set. */
export function addHall(scene: T.Scene, set: Set, brick: T.Texture, halo: T.Texture) {
  const { box, bar, ball } = set;
  const { side, back, floor, top, barrier } = HALL;
  const depth = back + 5, middle = back - depth / 2;

  const wallMap = brick.clone();
  wallMap.repeat.set(5, 1.55);
  // No lamp of the stage reaches these walls, so a little of their own light keeps the bricks visible.
  const bricks = (map: T.Texture) => new T.MeshStandardMaterial({ map, emissive: 0x8d7fb5, emissiveMap: map, emissiveIntensity: .17 });
  const wall = bricks(brick), sideWall = bricks(wallMap);
  const rear = new T.Mesh(new T.PlaneGeometry(62, 8), wall);
  rear.position.set(0, 3.6, back);
  rear.rotation.y = Math.PI;
  scene.add(rear);
  for (const k of [-1, 1]) {
    const w = new T.Mesh(new T.PlaneGeometry(depth, 8), sideWall);
    w.position.set(k * side, 3.6, middle);
    w.rotation.y = -k * Math.PI / 2;
    scene.add(w);
  }
  box(black, 0, floor - .06, (back + 1.7) / 2, side * 2, .12, back - 1.7);
  for (let z = 2.6; z < back; z += .9) box(0x12151f, 0, floor + .002, z, side * 2, .004, .02);
  // Front of the stage, black ceiling with beams and ducts.
  for (let x = -20; x <= 20; x += 2) box(0x1a1f2d, x, .4, 1.755, .04, .74, .02);
  box(0x141923, 0, top + .17, 13.3, side * 2, .34, 11.7);
  for (const z of [6, 9.4, 12.8, 16.2]) box(0x1a1d29, 0, top - .16, z, side * 2, .32, .3);
  for (const x of [-14, 14]) bar(0x232837, [x, top - .55, 3], [x, top - .55, back - .2], .3);

  // Crowd barrier.
  for (const y of [.12, 1.08]) bar(metal, [-13, y, barrier], [13, y, barrier], .032);
  for (let x = -13; x <= 13; x += 1.3) {
    bar(metal, [x, 0, barrier], [x, 1.08, barrier], .026);
    bar(metal, [x, .9, barrier], [x, .02, barrier - .62], .02);
  }
  for (let x = -12.35; x < 13; x += 1.3) box(0x171b26, x, .6, barrier, 1.22, .86, .02);

  // Pillars with a strip of light.
  for (const x of [-13.2, 13.2]) for (const z of [7.6, 13.4]) {
    box(0x181b26, x, 3.2, z, .62, 6.4, .62);
    box(metal, x, .3, z, .72, .6, .72);
    box(x < 0 ? -0x1c6f8c : -0x6a3490, x - Math.sign(x) * .32, 3.3, z, .015, 3.6, .05);
  }

  // Podiums of the dancers with a ring of light, a rail behind and a step.
  for (const side_ of [-1, 1]) {
    const x = side_ * PODIUM.x, { z, radius, height } = PODIUM, light = side_ < 0 ? 0x41d8ff : 0xbc63ff;
    bar(0x141823, [x, 0, z], [x, height, z], radius);
    bar(0x2a3042, [x, height - .04, z], [x, height, z], radius + .05);
    bar(-light, [x, height - .1, z], [x, height - .07, z], radius + .035);
    bar(-light, [x, .05, z], [x, .08, z], radius + .02);
    box(0x20242f, x, .2, z + radius + .28, .9, .4, .62);
    for (let i = -3; i <= 3; i++) {
      const at = (a: number) => [x + Math.sin(a) * (radius - .06), z + Math.cos(a) * (radius - .06)];
      const [px, pz] = at(i * .36);
      bar(metal, [px, height, pz], [px, height + 1.02, pz], .02);
      if (i < 3) { const [qx, qz] = at((i + 1) * .36); bar(metal, [px, height + 1.02, pz], [qx, height + 1.02, qz], .026); }
    }
  }

  // Stools at the bar (the bar itself is a model, underground.ts).
  for (const x of [-3.9, -.25, .55, 3.4]) {
    bar(metal, [x, 0, 14.95], [x, .92, 14.95], .035);
    bar(metal, [x, .02, 14.95], [x, .05, 14.95], .22);
    bar(0x40202a, [x, .92, 14.95], [x, 1.02, 14.95], .2);
  }

  // Fire exit in the side wall, on the right when seen from the stage.
  door(set, (x, y, z) => [-side + z, y, 10.6 - x], true);
  const sign = new T.Mesh(new T.PlaneGeometry(1.5, .75), new T.MeshBasicMaterial({ map: exitSign(), fog: false }));
  sign.position.set(-side + .2, 3.44, 10.6);
  sign.rotation.y = Math.PI / 2;
  scene.add(sign);
  box(0x11151d, -side + .1, 3.44, 10.6, .18, .84, 1.6);

  // Posters and lamps on the walls. The light itself is painted, so it costs nothing.
  const glow = (color: number, opacity: number) => new T.MeshBasicMaterial({ map: halo, color, opacity, transparent: true, depthWrite: false, blending: T.AdditiveBlending });
  const wash = glow(0xff9a4a, .62), lampGlow = glow(warm, .8), green = glow(0x2fe08a, .5);
  const patch = (material: T.Material, x: number, y: number, z: number, turn: number, w: number, h: number) => {
    const m = new T.Mesh(new T.PlaneGeometry(w, h), material);
    m.position.set(x, y, z);
    m.rotation.y = turn;
    scene.add(m);
  };
  const lamp = (x: number, z: number, turn: number) => {
    const nx = Math.sin(turn), nz = Math.cos(turn);
    box(0x2a2430, x + nx * .06, 3.02, z + nz * .06, .16, .34, .16);
    ball(-warm, x + nx * .16, 3.24, z + nz * .16, .07, .05, .07);
    ball(-warm, x + nx * .16, 2.8, z + nz * .16, .07, .05, .07);
    patch(wash, x + nx * .03, 3.02, z + nz * .03, turn, 3.4, 5.2);
    patch(lampGlow, x + nx * .26, 3.02, z + nz * .26, turn, .8, 1.1);
  };
  for (const x of [-16.4, -10.8, -5.4, 5.4, 10.8, 16.4]) lamp(x, back, Math.PI);
  for (const k of [-1, 1]) for (const z of [4.4, 8.2, 13.6, 17]) lamp(k * side, z, -k * Math.PI / 2);
  patch(green, -side + .04, 3.3, 10.6, Math.PI / 2, 4.4, 3.6);
  patch(wash, 0, 2.1, back - .05, Math.PI, 11.5, 5);
  // Four posters of the band, side by side in one picture.
  const print = new T.Texture();
  print.colorSpace = T.SRGBColorSpace;
  new T.TextureLoader().load(posterUrl, (t) => { print.image = t.image; print.needsUpdate = true; });
  const paper = new T.MeshBasicMaterial({ map: print, color: 0xa09a98 });
  [[-1, 6.3], [-1, 15.3], [1, 6.3], [1, 15.3]].forEach(([k, z], i) => {
    const h = 2.7, w = h * 2 / 3, sheet = new T.PlaneGeometry(w, h), uv = sheet.attributes.uv;
    for (let j = 0; j < 4; j++) uv.setX(j, (i + uv.getX(j)) / 4);
    const poster = new T.Mesh(sheet, paper);
    poster.position.set(k * (side - .1), 2.95, z);
    poster.rotation.y = -k * Math.PI / 2;
    scene.add(poster);
    box(0x0d0e14, k * (side - .04), 2.95, z, .08, h + .14, w + .14);
  });

  // Light lines where the walls meet the ceiling, and the neon sign above the bar.
  box(-0x5a2f86, 0, top - .12, back - .06, side * 2, .05, .05);
  for (const k of [-1, 1]) box(k < 0 ? -0x1d5f7a : -0x5a2f86, k * (side - .06), top - .12, middle + 1.5, .05, .05, depth - 3);
  const logo = new T.Texture();
  logo.colorSpace = T.SRGBColorSpace;
  new T.TextureLoader().load(logoUrl, (t) => { logo.image = t.image; logo.needsUpdate = true; });
  const neon = new T.Mesh(new T.PlaneGeometry(4.5, 3.25), new T.MeshBasicMaterial({ map: logo, transparent: true, depthWrite: false, color: 0xc8c8d8 }));
  neon.position.set(0, 4.28, back - .1);
  neon.rotation.y = Math.PI;
  scene.add(neon);
  patch(glow(0x7a4cff, .34), 0, 4.3, back - .06, Math.PI, 9, 5);

  // Small lamps under the ceiling, switched low during the concert.
  for (const z of [7.6, 11.1, 14.5]) {
    bar(0x353c4b, [-12, top - .5, z], [12, top - .5, z], .035);
    for (const x of [-10.5, -6.3, -2.1, 2.1, 6.3, 10.5]) {
      bar(black, [x, top - .5, z], [x, top - .82, z - .16], .12);
      const color = (x + z * 2 | 0) % 2 ? 0x4a78a8 : 0x7a4a9c;
      ball(-color, x, top - .84, z - .17, .085, .03, .085);
      const s = new T.Sprite(new T.SpriteMaterial({ map: halo, color, opacity: .7, transparent: true, depthWrite: false, blending: T.AdditiveBlending }));
      s.position.set(x, top - .88, z - .2);
      s.scale.setScalar(.95);
      scene.add(s);
    }
  }
}
