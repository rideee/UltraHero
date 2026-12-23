import * as T from 'three';
import logoUrl from '../../assets/ui/neon.webp';

/** Tools of the static scenery in underground.ts: everything ends up in a few shared meshes. */
interface Set {
  box(color: number, x: number, y: number, z: number, w: number, h: number, d: number): void;
  bar(color: number, a: number[], b: number[], radius: number): void;
  ball(color: number, x: number, y: number, z: number, w: number, h: number, d: number): void;
}

/** Hall in front of the stage. The audience will stand between the barrier and the mixing desk. */
export const HALL = { side: 21, back: 19, floor: 0, top: 6.36, barrier: 3.1 };
const black = 0x0b0d14, wood = 0x1c1418, metal = 0x353c4b, warm = 0xffb066;

function exitSign() {
  const c = document.createElement('canvas');
  c.width = 128; c.height = 64;
  const g = c.getContext('2d')!;
  g.fillStyle = '#0c7a45'; g.fillRect(0, 0, 128, 64);
  g.fillStyle = g.strokeStyle = '#d8ffe9';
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
    part(metal, side * 1.29, 1.42, .06, .12, 2.96, .2);
    part(-0x1d1119, side * .61, 1.38, .06, 1.2, 2.74, .09);
    part(-0x281822, side * .61, .72, .115, .94, 1.02, .02);
    // Small wired windows with a little light from the corridor.
    part(black, side * .61, 2.06, .115, .5, .74, .02);
    part(-0x8a6238, side * .61, 2.06, .13, .4, .64, .01);
    part(black, side * .61, 2.06, .14, .02, .64, .01);
    part(black, side * .61, 2.06, .14, .4, .02, .01);
    const a = place(side * .16, 1.2, .2), b = place(side * 1.06, 1.2, .2);
    bar(0x8b94a5, a, b, .028);
    for (const at of [.2, 1.02]) part(0x59606e, side * at, 1.2, .15, .06, .1, .12);
  }
  part(metal, 0, 2.86, .06, 2.7, .12, .2);
  part(black, 0, .02, .1, 2.6, .05, .3);
}

/** Walls, doors, bar, mixing desk and lamps. Everything but the glow is part of the static set. */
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

  // Mixing desk on a low platform.
  const desk = 14.6;
  box(0x161a25, 0, .15, desk, 5.6, .3, 2.6);
  box(-0x2a5872, 0, .27, desk - 1.31, 5.4, .018, .012);
  box(0x20242f, 0, .72, desk - .55, 4.2, .86, .7);
  box(0x2c3240, 0, 1.2, desk - .5, 4.3, .1, .95);
  for (let i = -19; i <= 19; i++) {
    box(0x4c5568, i * .1, 1.256, desk - .62, .014, .012, .36);
    ball(-[0x2fbf7a, 0x3fa9d6, 0xd6893c, 0xb24fd0][Math.abs(i * 7) % 4], i * .1, 1.27, desk - .28 + (i * 3 % 5) * .02, .013, .01, .013);
  }
  for (const x of [-1.35, 0, 1.35]) {
    box(0x10131c, x, 1.62, desk - .12, .92, .56, .05);
    // The desk faces the stage, so its screens glow towards the wall behind it.
    box(-0x27506e, x, 1.62, desk - .09, .84, .48, .012);
  }
  for (const x of [-2.75, 2.75]) {
    bar(metal, [x, .3, desk - 1.2], [x, 1.2, desk - 1.2], .024);
    bar(metal, [x, 1.2, desk - 1.2], [x, 1.2, desk + 1.2], .024);
    bar(metal, [x, .3, desk + 1.2], [x, 1.2, desk + 1.2], .024);
  }
  bar(metal, [-2.75, .82, desk - 1.2], [2.75, .82, desk - 1.2], .02);

  // Bar in the right corner: counter, stools, shelves with bottles.
  box(wood, 13.6, .62, 16.4, 8.4, 1.24, .62);
  box(0x4a2c22, 13.6, 1.27, 16.4, 8.7, .08, .86);
  box(-0x7a4a20, 13.6, .1, 16.07, 8.3, .03, .012);
  for (let i = 0; i < 6; i++) {
    const x = 10.4 + i * 1.28;
    bar(metal, [x, 0, 15.5], [x, .86, 15.5], .035);
    bar(metal, [x, .02, 15.5], [x, .05, 15.5], .2);
    bar(0x40202a, [x, .86, 15.5], [x, .95, 15.5], .19);
  }
  box(0x120d12, 13.6, 2.1, back - .16, 8.2, 2.7, .26);
  const glass = [0x3f6b3c, 0x8a5a22, 0x6b2430, 0x35567d, 0x9a7a3a, 0x4d3a6d];
  for (const [row, y] of [1.3, 2, 2.7].entries()) {
    box(0x3a2620, 13.6, y, back - .38, 7.9, .05, .3);
    box(-0x9a6530, 13.6, y + .56, back - .3, 7.7, .025, .02);
    for (let i = 0; i < 26; i++) {
      const x = 9.85 + i * .3 + (i * 7 % 3) * .02, h = .28 + (i * 5 + row * 3) % 4 * .045;
      const color = glass[(i * 5 + row * 2) % 6];
      bar(color, [x, y + .025, back - .4], [x, y + .025 + h * .7, back - .4], .055);
      bar(color, [x, y + h * .7, back - .4], [x, y + h, back - .4], .02);
    }
  }

  // Doors: the main one in the back wall, a fire exit in the left wall.
  door(set, (x, y, z) => [-8.4 - x, y, back - z], false);
  door(set, (x, y, z) => [-side + z, y, 10.6 - x], true);
  const sign = new T.MeshBasicMaterial({ map: exitSign() });
  for (const [x, z, turn] of [[-8.4, back - .12, Math.PI], [-side + .12, 10.6, Math.PI / 2]]) {
    const s = new T.Mesh(new T.PlaneGeometry(.92, .46), sign);
    s.position.set(x, 3.32, z);
    s.rotation.y = turn;
    scene.add(s);
  }

  // Acoustic panels and lamps on the walls. The light itself is painted, so it costs nothing.
  const glow = (color: number, opacity: number) => new T.MeshBasicMaterial({ map: halo, color, opacity, transparent: true, depthWrite: false, blending: T.AdditiveBlending });
  const wash = glow(0xff9a4a, .62), lampGlow = glow(warm, .8), green = glow(0x2fe08a, .3);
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
  for (const x of [-18, -13.2, -4.4, 4.4, 7.9]) lamp(x, back, Math.PI);
  for (const k of [-1, 1]) for (const z of [4.4, 8.2, 13.6, 17]) lamp(k * side, z, -k * Math.PI / 2);
  patch(green, -8.4, 3.2, back - .04, Math.PI, 3, 2.4);
  patch(green, -side + .04, 3.2, 10.6, Math.PI / 2, 3, 2.4);
  patch(wash, 13.6, 2.2, back - .5, Math.PI, 11, 4.6);
  for (const k of [-1, 1]) for (const z of [6.3, 15.3]) {
    box(0x1b1722, k * (side - .06), 3, z, .1, 2.2, 1.5);
    box(0x242030, k * (side - .12), 3, z, .04, 2, 1.3);
  }

  // Light lines where the walls meet the ceiling, and the neon sign above the mixing desk.
  box(-0x5a2f86, 0, top - .12, back - .06, side * 2, .05, .05);
  for (const k of [-1, 1]) box(k < 0 ? -0x1d5f7a : -0x5a2f86, k * (side - .06), top - .12, middle + 1.5, .05, .05, depth - 3);
  const logo = new T.Texture();
  logo.colorSpace = T.SRGBColorSpace;
  new T.TextureLoader().load(logoUrl, (t) => { logo.image = t.image; logo.needsUpdate = true; });
  const neon = new T.Mesh(new T.PlaneGeometry(3.6, 2.6), new T.MeshBasicMaterial({ map: logo, transparent: true, depthWrite: false, color: 0xc8c8d8 }));
  neon.position.set(0, 4.15, back - .1);
  neon.rotation.y = Math.PI;
  scene.add(neon);
  patch(glow(0x7a4cff, .3), 0, 4.1, back - .05, Math.PI, 8, 5);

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
