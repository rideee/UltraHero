import * as THREE from 'three';
import { ULTRA_DEFAULT, ultraBeam, type UltraLook } from '../game/shopLook';
import { verticalFovFor } from '../render/viewport';
import { Particles } from './particles';

/** Stan gry, na który reaguje scena (co klatkę). */
export interface StageState {
  /** Pozycja w bitach utworu (ułamek = faza bitu). */
  beat: number;
  /** Zapał publiczności 0–1 (rośnie z combo, spada przy pudłach). */
  energy: number;
  ultra: boolean;
  /** Kolory Ultra gracza, który je włączył (sklep). */
  ultraLook: UltraLook;
  /** Mniej błysków (0.6.20): światła nie pulsują w rytmie. */
  calm?: boolean;
}

/**
 * Zastępcza scena koncertowa (rysowana kodem, do podmiany na grafiki autora).
 * Ciągnie się szeroko w bok, żeby ekrany ultrawide (do 32:9) widziały więcej sceny,
 * ale nie ma w niej żadnej informacji o grze: to wyłącznie dekoracja.
 */

const BASE_FOV = 45;
const HALF_WIDTH = 40; // scena musi wypełnić kadr 32:9

const FIGURE_COLORS = [0x2b2440, 0x3a2f55, 0x1f2a44, 0x40304a, 0x26334d, 0x352a3f];
const LIGHT_COLORS = [0x5ad1ff, 0xff5ad8, 0xffd35a, 0x9a6bff, 0x5affb4, 0xff7a4a];
const ULTRA_LIGHT = new THREE.Color(0x8ff0ff);
const CONFETTI_COLORS = [0xff4a6a, 0xffd23f, 0x3ddc5a, 0x3fa9ff, 0xff9a2e, 0xc86bff, 0xffffff];
const SKIN = [0xd8a888, 0xb07a5a, 0x8a5a3a, 0xf0c8a8];

interface Member {
  group: THREE.Group;
  head: THREE.Object3D;
  armR: THREE.Object3D;
  armL: THREE.Object3D;
  role: 'guitar' | 'bass' | 'drums' | 'vocals' | 'keys';
  baseY: number;
  phase: number;
}

interface Person {
  x: number;
  y: number;
  z: number;
  /** Przesunięcie skoku względem bitu (różnorodność). */
  phase: number;
  /** Od jakiego zapału podnosi ręce. */
  raise: number;
  /** Od jakiego zapału w ogóle skacze. */
  jump: number;
}

export class Stage {
  readonly scene = new THREE.Scene();
  readonly camera = new THREE.PerspectiveCamera(BASE_FOV, 16 / 9, 0.1, 200);

  private crowdBodies: THREE.InstancedMesh;
  private crowdHeads: THREE.InstancedMesh;
  private crowdArms: THREE.InstancedMesh;
  private crowd: Person[] = [];
  private spots: { mesh: THREE.Mesh; lamp: THREE.Mesh; color: THREE.Color }[] = [];
  private band: Member[] = [];
  private dummy = new THREE.Object3D();
  private ambient!: THREE.AmbientLight;
  private rims: THREE.PointLight[] = [];
  private smoke = new Particles({ capacity: 200, size: 3.2, sizeAttenuation: true, additive: true, soft: true, opacity: 0.3, fade: true });
  private confetti = new Particles({ capacity: 1400, size: 2, gravity: -2.4, drag: 0.9, flutter: 1.1 });
  private smokeTimer = 0;
  /** Błysk stroboskopu (1 → 0) po włączeniu Ultra. */
  private strobe = 0;
  /** Do kiedy (czas sceny) sypie się konfetti z wyników. */
  private rainUntil = 0;
  private time = 0;
  private tmpColor = new THREE.Color();
  private beam = new THREE.Color();

  /** Kolor światła `i` w Ultra; kolory z `cycle` płyną od lampy do lampy. */
  private ultraLight(u: UltraLook, i: number): THREE.Color {
    if (u === ULTRA_DEFAULT) return ULTRA_LIGHT;
    const [r, g, b] = ultraBeam(u, performance.now() + i * 450);
    return this.beam.setRGB(r, g, b, THREE.SRGBColorSpace);
  }

  constructor() {
    this.scene.background = new THREE.Color(0x0b0a1a);
    this.scene.fog = new THREE.Fog(0x0b0a1a, 18, 60);
    this.camera.position.set(0, 3.6, 15);
    this.camera.lookAt(0, 3.4, 0);

    this.ambient = new THREE.AmbientLight(0x6a5a9a, 1.4);
    this.scene.add(this.ambient);
    const key = new THREE.DirectionalLight(0xc8b8ff, 1.2);
    key.position.set(2, 8, 6);
    this.scene.add(key);
    const rim = new THREE.PointLight(0xff4ad0, 30, 30);
    rim.position.set(-6, 6, 0);
    this.scene.add(rim);
    this.rims.push(rim);
    const rim2 = new THREE.PointLight(0x4ad8ff, 30, 30);
    rim2.position.set(6, 6, 0);
    this.scene.add(rim2);
    this.rims.push(rim2);

    this.buildStructure();
    this.buildBand();
    const crowd = this.buildCrowd();
    this.crowdBodies = crowd.bodies;
    this.crowdHeads = crowd.heads;
    this.crowdArms = crowd.arms;
    this.scene.add(this.smoke.points, this.confetti.points);
    // Dym od razu na scenie, nie dopiero po kilku sekundach.
    for (let i = 0; i < 90; i++) this.emitSmoke(Math.random() * 10);
  }

  setAspect(renderW: number, renderH: number): void {
    this.camera.aspect = renderW / renderH;
    this.camera.fov = verticalFovFor(BASE_FOV, renderW, renderH);
    this.camera.updateProjectionMatrix();
  }

  /** Wybuch Ultra: stroboskop, chmura dymu, konfetti. */
  ultraBurst(look: UltraLook): void {
    this.strobe = 1;
    for (let i = 0; i < 400; i++) this.emitConfetti(true);
    for (let i = 0; i < 40; i++) this.emitSmoke(0, this.ultraLight(look, i));
  }

  /** Okrzyk publiczności (np. co 50 combo): garść konfetti. */
  cheer(): void {
    for (let i = 0; i < 90; i++) this.emitConfetti(true);
  }

  /** Deszcz konfetti przez `seconds` sekund (dobry wynik). */
  celebrate(seconds: number): void {
    this.rainUntil = this.time + seconds;
    for (let i = 0; i < 250; i++) this.emitConfetti(true);
  }

  update(t: number, dt: number, st: StageState): void {
    this.time = t;
    const frac = st.beat - Math.floor(st.beat);
    // Puls na każdy bit, mocniejszy przy większym zapale.
    const pulse = Math.exp(-frac * 5) * (0.35 + st.energy * 0.65);
    this.strobe = Math.max(0, this.strobe - dt * 2.2);

    this.updateCrowd(st, frac);
    this.updateBand(st);

    const sweep = st.ultra ? 1.6 : 1;
    this.spots.forEach((s, i) => {
      s.mesh.rotation.z = Math.sin(t * 0.6 * sweep + i * 1.3) * (st.ultra ? 0.5 : 0.35);
      s.mesh.rotation.x = Math.cos(t * 0.45 * sweep + i * 0.7) * 0.2;
      const mat = s.mesh.material as THREE.MeshBasicMaterial;
      mat.color.copy(s.color).lerp(this.ultraLight(st.ultraLook, i), st.ultra ? 0.75 : 0);
      // Co drugi reflektor błyska na parzyste, reszta na nieparzyste bity.
      const own = (Math.floor(st.beat) + i) % 2 === 0 ? pulse : pulse * 0.35;
      mat.opacity = 0.08 + own * 0.14 + this.strobe * 0.3;
      (s.lamp.material as THREE.MeshLambertMaterial).emissive.copy(mat.color).multiplyScalar(0.5 + own);
    });
    this.ambient.intensity = 1.2 + pulse * 0.4 + this.strobe * 3;
    this.rims.forEach((r, i) => (r.intensity = 22 + pulse * 25 * (i === Math.floor(st.beat) % 2 ? 1 : 0.5) + this.strobe * 60));

    // Dym: stała ilość, w Ultra gęściej.
    this.smokeTimer -= dt;
    while (this.smokeTimer < 0) {
      this.smokeTimer += st.ultra ? 0.05 : 0.11;
      this.emitSmoke(0);
    }
    if (t < this.rainUntil) for (let i = 0; i < 4; i++) this.emitConfetti(false);
    this.smoke.update(dt, t);
    this.confetti.update(dt, t);
  }

  private emitSmoke(age: number, color?: THREE.Color): void {
    const tint = color ?? this.tmpColor.setHex(LIGHT_COLORS[Math.floor(Math.random() * LIGHT_COLORS.length)]).lerp(new THREE.Color(0x120a24), 0.85);
    const life = 9 + Math.random() * 5;
    this.smoke.emit({
      x: (Math.random() - 0.5) * HALF_WIDTH * 1.6 + 0,
      y: 1.2 + Math.random() * 0.4 + age * 0.04,
      z: 1.5 + Math.random() * 2.5,
      vx: (Math.random() - 0.5) * 0.5,
      vy: 0.02 + Math.random() * 0.05,
      life: Math.max(0.5, life - age),
      color: color ? color.clone().multiplyScalar(0.35) : tint.clone(),
    });
  }

  private emitConfetti(burst: boolean): void {
    const x = (Math.random() - 0.5) * HALF_WIDTH * 1.3;
    this.confetti.emit({
      x,
      y: burst ? 9.2 : 10,
      z: -1 + Math.random() * 6,
      vx: burst ? (Math.random() - 0.5) * 4 : (Math.random() - 0.5) * 0.6,
      vy: burst ? Math.random() * 3 : -0.5,
      vz: (Math.random() - 0.5) * 1.5,
      life: 7,
      color: CONFETTI_COLORS[Math.floor(Math.random() * CONFETTI_COLORS.length)],
    });
  }

  private updateCrowd(st: StageState, frac: number): void {
    const d = this.dummy;
    const e = st.energy;
    this.crowd.forEach((p, i) => {
      // Skok ląduje na bit: wysokość jak odbijająca się piłka w obrębie bitu.
      const f = (frac + p.phase + 1) % 1;
      const jumping = e > p.jump;
      const hop = jumping ? Math.sin(f * Math.PI) * (0.08 + e * 0.22) : Math.sin(f * Math.PI) * 0.015;
      const sway = Math.sin((st.beat + p.phase * 4) * Math.PI * 0.5) * 0.05 * (1 - e);
      d.position.set(p.x + sway, p.y + hop, p.z);
      d.rotation.set(0, 0, sway * 1.5);
      d.scale.set(1, 1, 1);
      d.updateMatrix();
      this.crowdBodies.setMatrixAt(i, d.matrix);
      d.position.y += 0.62;
      d.updateMatrix();
      this.crowdHeads.setMatrixAt(i, d.matrix);
      // Ręce w górę przy dużym zapale; machają w rytm.
      const up = e > p.raise;
      for (let side = 0; side < 2; side++) {
        const sx = side ? 1 : -1;
        if (up) {
          const wave = Math.sin((st.beat + p.phase) * Math.PI) * 0.25;
          d.position.set(p.x + sway + sx * 0.3, p.y + hop + 0.75, p.z);
          d.rotation.set(0, 0, sx * (0.35 + wave * sx));
          d.scale.set(1, 1, 1);
        } else {
          d.scale.set(0, 0, 0);
        }
        d.updateMatrix();
        this.crowdArms.setMatrixAt(i * 2 + side, d.matrix);
      }
    });
    this.crowdBodies.instanceMatrix.needsUpdate = true;
    this.crowdHeads.instanceMatrix.needsUpdate = true;
    this.crowdArms.instanceMatrix.needsUpdate = true;
  }

  private updateBand(st: StageState): void {
    const b = st.beat;
    const frac = b - Math.floor(b);
    const bang = Math.exp(-frac * 6);
    const e = st.energy;
    for (const m of this.band) {
      const hop = m.role === 'drums' ? 0 : Math.max(0, Math.sin((b + m.phase) * Math.PI)) * 0.06 * (0.5 + e);
      m.group.position.y = m.baseY + hop + (st.ultra && m.role === 'guitar' ? Math.abs(Math.sin(b * Math.PI)) * 0.35 : 0);
      m.head.rotation.x = bang * (0.25 + e * 0.35) * (m.role === 'keys' ? 0.4 : 1);
      switch (m.role) {
        case 'guitar':
        case 'bass':
          // Prawa ręka „strumuje” na ósemki.
          m.armR.rotation.z = -0.6 + Math.abs(Math.sin(b * Math.PI * 2)) * 0.5;
          break;
        case 'drums':
          m.armR.rotation.x = -0.8 + Math.abs(Math.sin(b * Math.PI)) * 1.1;
          m.armL.rotation.x = -0.8 + Math.abs(Math.cos(b * Math.PI)) * 1.1;
          break;
        case 'vocals':
          m.armL.rotation.z = e > 0.7 ? 2.6 + Math.sin(b * Math.PI) * 0.3 : 0.4;
          break;
        case 'keys':
          m.armR.rotation.x = -1.2 + Math.abs(Math.sin(b * Math.PI * 2)) * 0.2;
          m.armL.rotation.x = -1.2 + Math.abs(Math.cos(b * Math.PI * 2)) * 0.2;
          break;
      }
    }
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
      const lamp = this.box(0.5, 0.4, 0.5, 0x222030, color);
      lamp.position.set(x, 8.75, -3.5);
      s.add(lamp);
      this.spots.push({ mesh: spot, lamp, color: new THREE.Color(color) });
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

  /** Kończyna obracana w barku: grupa w punkcie obrotu, pudełko zwisa w dół. */
  private limb(len: number, w: number, color: number): THREE.Group {
    const g = new THREE.Group();
    const m = this.box(w, len, w, color);
    m.position.y = -len / 2;
    g.add(m);
    return g;
  }

  /**
   * Zespół rozstawiony po bokach toru (środek zasłania tor): wokal i gitara po lewej,
   * bas i klawisze po prawej, perkusja na podeście z tyłu, ponad końcem toru.
   */
  private buildBand(): void {
    const members: { role: Member['role']; x: number; z: number; y: number; shirt: number; hair: number; inst: number }[] = [
      { role: 'vocals', x: -7.6, z: -0.8, y: 1.2, shirt: 0x5a1a3a, hair: 0xd8c050, inst: 0x9a9ab0 },
      { role: 'guitar', x: -4.6, z: -0.6, y: 1.2, shirt: 0x7a2a2a, hair: 0x2a1a14, inst: 0xd8442a },
      { role: 'drums', x: 0, z: -4.6, y: 2.9, shirt: 0x2a2a3a, hair: 0x6a3a1a, inst: 0xc8c8d8 },
      { role: 'bass', x: 4.6, z: -0.6, y: 1.2, shirt: 0x2a3a5a, hair: 0x101018, inst: 0x6a4ad8 },
      { role: 'keys', x: 7.6, z: -1.2, y: 1.2, shirt: 0x3a4a2a, hair: 0xa04a2a, inst: 0x30303a },
    ];
    members.forEach((m, idx) => {
      const g = new THREE.Group();
      const skin = SKIN[idx % SKIN.length];
      const seated = m.role === 'drums';
      if (!seated) {
        const legL = this.box(0.26, 0.8, 0.28, 0x1a1a2a);
        legL.position.set(-0.17, 0.4, 0);
        const legR = legL.clone();
        legR.position.x = 0.17;
        g.add(legL, legR);
      }
      const torso = this.box(0.72, 0.9, 0.42, m.shirt);
      torso.position.y = seated ? 0.75 : 1.25;
      const headPivot = new THREE.Group();
      headPivot.position.y = torso.position.y + 0.48;
      const head = this.box(0.44, 0.44, 0.4, skin);
      head.position.y = 0.22;
      const hair = this.box(0.5, 0.56, 0.22, m.hair);
      hair.position.set(0, 0.18, -0.14);
      headPivot.add(head, hair);
      const armR = this.limb(0.75, 0.2, m.shirt);
      armR.position.set(0.46, torso.position.y + 0.4, 0);
      const armL = this.limb(0.75, 0.2, m.shirt);
      armL.position.set(-0.46, torso.position.y + 0.4, 0);
      g.add(torso, headPivot, armR, armL);

      if (m.role === 'guitar' || m.role === 'bass') {
        const body = this.box(0.62, 0.42, 0.12, m.inst);
        body.position.set(0.12, torso.position.y - 0.25, 0.3);
        body.rotation.z = 0.45;
        const neck = this.box(m.role === 'bass' ? 1.15 : 0.95, 0.09, 0.08, 0x5a3a20);
        neck.position.set(-0.55, torso.position.y + 0.05, 0.3);
        neck.rotation.z = 0.45;
        g.add(body, neck);
        armL.rotation.z = -1.1;
      } else if (m.role === 'vocals') {
        const stand = this.box(0.05, 1.5, 0.05, m.inst);
        stand.position.set(0, 0.75, 0.55);
        const mic = this.box(0.1, 0.18, 0.1, 0x202028);
        mic.position.set(0, 1.55, 0.5);
        g.add(stand, mic);
      } else if (m.role === 'keys') {
        const keys = this.box(1.4, 0.12, 0.5, m.inst);
        keys.position.set(0, 1.05, 0.55);
        const white = this.box(1.3, 0.02, 0.18, 0xe8e8f0);
        white.position.set(0, 1.12, 0.68);
        const stand = this.box(0.08, 1.0, 0.08, 0x404050);
        stand.position.set(0, 0.5, 0.55);
        g.add(keys, white, stand);
      } else {
        // Perkusja przed perkusistą: bęben basowy, werbel, talerze.
        const kick = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 0.5, 14), new THREE.MeshLambertMaterial({ color: 0x8a2a3a }));
        kick.rotation.x = Math.PI / 2;
        kick.position.set(0, 0.55, 0.8);
        const snare = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.18, 12), new THREE.MeshLambertMaterial({ color: m.inst }));
        snare.position.set(-0.55, 0.95, 0.55);
        const tom = snare.clone();
        tom.position.set(0.55, 0.95, 0.55);
        const cymbal = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.03, 14), new THREE.MeshLambertMaterial({ color: 0xd8b84a, emissive: 0x3a2a00 }));
        cymbal.position.set(-0.95, 1.6, 0.3);
        const cymbal2 = cymbal.clone();
        cymbal2.position.set(0.95, 1.7, 0.3);
        g.add(kick, snare, tom, cymbal, cymbal2);
        armR.rotation.z = 0.3;
        armL.rotation.z = -0.3;
      }
      g.position.set(m.x, m.y, m.z);
      this.scene.add(g);
      this.band.push({ group: g, head: headPivot, armR, armL, role: m.role, baseY: m.y, phase: idx * 0.37 });
    });

    // Podest perkusji.
    const riser = this.box(4.2, 1.7, 2.6, 0x221c34);
    riser.position.set(0, 2.05, -4.6);
    this.scene.add(riser);
    const riserEdge = this.box(4.2, 0.06, 0.06, 0x8a5aff, 0x5a2aff);
    riserEdge.position.set(0, 2.9, -3.3);
    this.scene.add(riserEdge);
  }

  private buildCrowd(): { bodies: THREE.InstancedMesh; heads: THREE.InstancedMesh; arms: THREE.InstancedMesh } {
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
    const arms = new THREE.InstancedMesh(
      new THREE.BoxGeometry(0.14, 0.6, 0.14).translate(0, 0.3, 0),
      new THREE.MeshLambertMaterial({ color: 0xffffff }),
      count * 2,
    );
    const color = new THREE.Color();
    let i = 0;
    let seed = 7;
    const rand = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    for (let r = 0; r < rows; r++) {
      for (let k = 0; k < perRow; k++) {
        const x = -HALF_WIDTH + k * spacing + (r % 2) * spacing * 0.5 + (rand() - 0.5) * 0.2;
        const z = 4.6 + r * 1.0 + (rand() - 0.5) * 0.2;
        this.crowd.push({ x, y: 0.45 + r * 0.05, z, phase: (rand() - 0.5) * 0.25, raise: 0.45 + rand() * 0.55, jump: rand() * 0.6 });
        const shirt = FIGURE_COLORS[Math.floor(rand() * FIGURE_COLORS.length)];
        bodies.setColorAt(i, color.setHex(shirt));
        arms.setColorAt(i * 2, color.setHex(shirt));
        arms.setColorAt(i * 2 + 1, color.setHex(shirt));
        heads.setColorAt(i, color.setHex(rand() > 0.5 ? 0x5a4a5a : 0x4a3a48));
        i++;
      }
    }
    this.scene.add(bodies, heads, arms);
    return { bodies, heads, arms };
  }
}
