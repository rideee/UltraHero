import * as THREE from 'three';
import { verticalFovFor } from '../render/viewport';

/**
 * Zastępcza scena koncertowa (rysowana kodem, do podmiany na grafiki autora).
 * Ciągnie się szeroko w bok, żeby ekrany ultrawide (do 32:9) widziały więcej sceny,
 * ale nie ma w niej żadnej informacji o grze: to wyłącznie dekoracja.
 */

const BASE_FOV = 45;
const HALF_WIDTH = 40; // scena musi wypełnić kadr 32:9

const FIGURE_COLORS = [0x2b2440, 0x3a2f55, 0x1f2a44, 0x40304a, 0x26334d, 0x352a3f];
const LIGHT_COLORS = [0x5ad1ff, 0xff5ad8, 0xffd35a, 0x9a6bff, 0x5affb4, 0xff7a4a];

export class Stage {
  readonly scene = new THREE.Scene();
  readonly camera = new THREE.PerspectiveCamera(BASE_FOV, 16 / 9, 0.1, 200);

  private crowdBodies: THREE.InstancedMesh;
  private crowdHeads: THREE.InstancedMesh;
  private crowdBase: { x: number; y: number; z: number; phase: number; arms: boolean }[] = [];
  private spots: THREE.Mesh[] = [];
  private band: THREE.Group[] = [];
  private dummy = new THREE.Object3D();

  constructor() {
    this.scene.background = new THREE.Color(0x0b0a1a);
    this.scene.fog = new THREE.Fog(0x0b0a1a, 18, 60);
    this.camera.position.set(0, 3.6, 15);
    this.camera.lookAt(0, 3.4, 0);

    this.scene.add(new THREE.AmbientLight(0x6a5a9a, 1.4));
    const key = new THREE.DirectionalLight(0xc8b8ff, 1.2);
    key.position.set(2, 8, 6);
    this.scene.add(key);
    const rim = new THREE.PointLight(0xff4ad0, 30, 30);
    rim.position.set(-6, 6, 0);
    this.scene.add(rim);
    const rim2 = new THREE.PointLight(0x4ad8ff, 30, 30);
    rim2.position.set(6, 6, 0);
    this.scene.add(rim2);

    this.buildStructure();
    this.buildBand();
    const crowd = this.buildCrowd();
    this.crowdBodies = crowd.bodies;
    this.crowdHeads = crowd.heads;
  }

  setAspect(renderW: number, renderH: number): void {
    this.camera.aspect = renderW / renderH;
    this.camera.fov = verticalFovFor(BASE_FOV, renderW, renderH);
    this.camera.updateProjectionMatrix();
  }

  update(t: number): void {
    // Publiczność podskakuje w rytmie 120 BPM (do czasu, gdy dojdzie prawdziwy zegar utworu).
    const beat = t * 2 * Math.PI * 2;
    this.crowdBase.forEach((p, i) => {
      const jump = Math.max(0, Math.sin(beat + p.phase)) * 0.18;
      this.dummy.position.set(p.x, p.y + jump, p.z);
      this.dummy.rotation.set(0, 0, 0);
      this.dummy.scale.set(1, 1, 1);
      this.dummy.updateMatrix();
      this.crowdBodies.setMatrixAt(i, this.dummy.matrix);
      this.dummy.position.y += 0.62;
      this.dummy.updateMatrix();
      this.crowdHeads.setMatrixAt(i, this.dummy.matrix);
    });
    this.crowdBodies.instanceMatrix.needsUpdate = true;
    this.crowdHeads.instanceMatrix.needsUpdate = true;

    this.spots.forEach((s, i) => {
      s.rotation.z = Math.sin(t * 0.6 + i * 1.3) * 0.35;
      s.rotation.x = Math.cos(t * 0.45 + i * 0.7) * 0.2;
    });
    this.band.forEach((m, i) => {
      m.position.y = 1.2 + Math.max(0, Math.sin(beat * 0.5 + i)) * 0.08;
      m.rotation.z = Math.sin(beat * 0.5 + i * 0.8) * 0.06;
    });
  }

  private box(w: number, h: number, d: number, color: number, emissive = 0x000000): THREE.Mesh {
    return new THREE.Mesh(
      new THREE.BoxGeometry(w, h, d),
      new THREE.MeshLambertMaterial({ color, emissive }),
    );
  }

  private buildStructure(): void {
    const s = this.scene;

    // Podest sceny i tylna ściana.
    const deck = this.box(HALF_WIDTH * 2, 1.2, 9, 0x2a2238);
    deck.position.set(0, 0.6, -1.5);
    s.add(deck);
    const edge = this.box(HALF_WIDTH * 2, 0.08, 0.1, 0x8a5aff, 0x5a2aff);
    edge.position.set(0, 1.22, 3);
    s.add(edge);
    const wall = this.box(HALF_WIDTH * 2, 14, 0.5, 0x14112a);
    wall.position.set(0, 7, -6.5);
    s.add(wall);
    const floor = this.box(HALF_WIDTH * 3, 0.2, 30, 0x0d0b18);
    floor.position.set(0, -0.1, 12);
    s.add(floor);

    // Kratownice co 6 jednostek i belka górna.
    const trussMat = new THREE.LineBasicMaterial({ color: 0x8c88a8 });
    for (let x = -HALF_WIDTH + 2; x <= HALF_WIDTH - 2; x += 6) {
      if (Math.abs(x) < 6) continue; // środek sceny zostaje dla zespołu
      s.add(this.truss(x, -4.5, 9, trussMat));
    }
    const beam = new THREE.LineSegments(
      new THREE.EdgesGeometry(new THREE.BoxGeometry(HALF_WIDTH * 2, 0.6, 0.6)),
      trussMat,
    );
    beam.position.set(0, 9, -4.5);
    s.add(beam);

    // Kolumny głośników.
    for (let x = -HALF_WIDTH + 5; x <= HALF_WIDTH - 5; x += 6) {
      if (Math.abs(x) < 5) continue;
      for (let level = 0; level < 3; level++) {
        const cab = this.box(1.6, 1.3, 1.2, 0x1a1724);
        cab.position.set(x, 1.85 + level * 1.32, -2.8);
        s.add(cab);
        const cone = new THREE.Mesh(
          new THREE.CircleGeometry(0.42, 12),
          new THREE.MeshLambertMaterial({ color: 0x3a3550 }),
        );
        cone.position.set(x, 1.85 + level * 1.32, -2.19);
        s.add(cone);
      }
    }

    // Snopy reflektorów wiszące na belce (addytywne, półprzezroczyste).
    let i = 0;
    for (let x = -HALF_WIDTH + 3; x <= HALF_WIDTH - 3; x += 5) {
      const color = LIGHT_COLORS[i++ % LIGHT_COLORS.length];
      const geo = new THREE.ConeGeometry(1.6, 9, 16, 1, true);
      geo.translate(0, -4.5, 0);
      const spot = new THREE.Mesh(
        geo,
        new THREE.MeshBasicMaterial({
          color,
          transparent: true,
          opacity: 0.13,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
          side: THREE.DoubleSide,
          fog: false,
        }),
      );
      spot.position.set(x, 8.8, -3.5);
      s.add(spot);
      this.spots.push(spot);
      const lamp = this.box(0.5, 0.4, 0.5, 0x222030, color);
      lamp.position.set(x, 8.75, -3.5);
      s.add(lamp);
    }
  }

  private truss(x: number, z: number, height: number, mat: THREE.LineBasicMaterial): THREE.Object3D {
    const g = new THREE.Group();
    const w = 0.6;
    const pts: number[] = [];
    const corners = [
      [-w / 2, -w / 2],
      [w / 2, -w / 2],
      [w / 2, w / 2],
      [-w / 2, w / 2],
    ];
    for (const [cx, cz] of corners) pts.push(cx, 0, cz, cx, height, cz);
    for (let y = 0; y < height; y += w) {
      // Zygzak na przedniej ścianie wieży.
      pts.push(-w / 2, y, w / 2, w / 2, y + w, w / 2);
      pts.push(-w / 2, y, -w / 2, w / 2, y + w, -w / 2);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
    g.add(new THREE.LineSegments(geo, mat));
    g.position.set(x, 1.2, z);
    return g;
  }

  private buildBand(): void {
    const members = [
      { x: -3.6, color: 0x7a2a2a, instrument: 0xd8442a },
      { x: -1.6, color: 0x2a2a3a, instrument: 0x8a6a3a },
      { x: 0.6, color: 0x3a2a4a, instrument: 0xc8c8d8 }, // perkusja
      { x: 2.6, color: 0x4a2a4a, instrument: 0x6a4ad8 },
      { x: 4.4, color: 0x2a3a4a, instrument: 0x4a4a6a },
    ];
    for (const m of members) {
      const g = new THREE.Group();
      const body = this.box(0.7, 1.3, 0.4, m.color);
      body.position.y = 0.65;
      const head = this.box(0.45, 0.45, 0.4, 0xd8a888);
      head.position.y = 1.55;
      const hair = this.box(0.5, 0.5, 0.2, 0x2a1a14);
      hair.position.set(0, 1.6, -0.15);
      const inst = this.box(1.0, 0.25, 0.1, m.instrument);
      inst.position.set(0.05, 0.75, 0.25);
      inst.rotation.z = 0.35;
      g.add(body, head, hair, inst);
      g.position.set(m.x, 1.2, m.x === 0.6 ? -3 : -1.2);
      this.scene.add(g);
      this.band.push(g);
    }
    const drums = this.box(2.2, 0.9, 1.2, 0x8a2a3a);
    drums.position.set(0.6, 1.65, -2.2);
    this.scene.add(drums);
  }

  private buildCrowd(): { bodies: THREE.InstancedMesh; heads: THREE.InstancedMesh } {
    const rows = 5;
    const spacing = 0.85;
    const perRow = Math.floor((HALF_WIDTH * 2) / spacing);
    const count = rows * perRow;
    const bodies = new THREE.InstancedMesh(
      new THREE.BoxGeometry(0.62, 0.9, 0.4),
      new THREE.MeshLambertMaterial({ color: 0xffffff }),
      count,
    );
    const heads = new THREE.InstancedMesh(
      new THREE.BoxGeometry(0.38, 0.38, 0.36),
      new THREE.MeshLambertMaterial({ color: 0xffffff }),
      count,
    );
    const color = new THREE.Color();
    let i = 0;
    let seed = 7;
    const rand = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    for (let r = 0; r < rows; r++) {
      for (let k = 0; k < perRow; k++) {
        const x = -HALF_WIDTH + k * spacing + (r % 2) * spacing * 0.5 + (rand() - 0.5) * 0.2;
        const z = 4.6 + r * 1.0 + (rand() - 0.5) * 0.2;
        this.crowdBase.push({ x, y: 0.45 + r * 0.05, z, phase: rand() * Math.PI * 2, arms: rand() > 0.6 });
        bodies.setColorAt(i, color.setHex(FIGURE_COLORS[Math.floor(rand() * FIGURE_COLORS.length)]));
        heads.setColorAt(i, color.setHex(rand() > 0.5 ? 0x5a4a5a : 0x4a3a48));
        i++;
      }
    }
    this.scene.add(bodies, heads);
    return { bodies, heads };
  }
}
