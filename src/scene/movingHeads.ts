import * as T from 'three';
import type { GLTF } from 'three/addons/loaders/GLTFLoader.js';

/** Size of the lamp against its model (tools/moving_head.py): about 0.43 wide. */
const SCALE = .4;
/** From the pipe in the clamp down to the pivot of the head, and from there to the lens. */
export const HANG = 1.165 * SCALE, LENS = .53 * SCALE;
const PARTS = ['Base', 'Yoke', 'Head'] as const;

/** Turn of the arms and tilt of the head (radians) that make the lamp look along a unit vector. */
export function headTurn(x: number, y: number, z: number): { pan: number; tilt: number } {
  return { pan: Math.atan2(x, z), tilt: -Math.acos(Math.min(1, Math.max(-1, -y))) };
}

/** A glow around the glass is a flat picture through the middle of the lamp: compare its depth as if it stood before it. */
export function inFront(glow: T.SpriteMaterial) {
  glow.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader.replace('gl_Position = projectionMatrix * mvPosition;', `gl_Position = projectionMatrix * mvPosition;
      vec4 before = projectionMatrix * (mvPosition + vec4(0., 0., .4, 0.));
      gl_Position.z = before.z / before.w * gl_Position.w;`);
  };
}

/** All moving lamps of the club: the base hangs on its pipe, the arms turn and the head tilts after the beam. */
export class MovingHeads {
  private lamps: { pivot: T.Vector3; pan: number; tilt: number; color: T.Color; moved: boolean }[] = [];
  private rows?: T.InstancedMesh[];
  private local: T.Matrix4[] = [];
  private glass?: T.InstancedMesh;
  private place = new T.Matrix4();
  private yoke = new T.Quaternion();
  private head = new T.Quaternion();
  private size = new T.Vector3().setScalar(SCALE);

  /** A lamp on the pipe at this point. Returns its number; the pivot is `HANG` lower. */
  add(x: number, pipe: number, z: number): number {
    this.lamps.push({ pivot: new T.Vector3(x, pipe - HANG, z), pan: 0, tilt: 0, color: new T.Color(0), moved: true });
    return this.lamps.length - 1;
  }

  pivot(i: number): T.Vector3 { return this.lamps[i].pivot; }

  /** `way`: unit vector of the beam, `level` 0–1: light in the glass. */
  aim(i: number, way: T.Vector3, color: T.Color, level: number) {
    const lamp = this.lamps[i];
    Object.assign(lamp, headTurn(way.x, way.y, way.z));
    lamp.color.copy(color).lerp(WHITE, .35).multiplyScalar(.25 + level);
    lamp.moved = true;
  }

  build(scene: T.Scene, model: GLTF) {
    model.scene.updateMatrixWorld(true);
    const n = this.lamps.length;
    const parts = PARTS.map((name) => {
      let mesh: T.Mesh | undefined;
      model.scene.getObjectByName(name)?.traverse((o) => { if (o instanceof T.Mesh) mesh = o; });
      if (!mesh) throw new Error(`Moving head without ${name}`);
      return mesh;
    });
    this.local = parts.map((m) => m.matrixWorld.clone());
    this.rows = parts.map((m) => new T.InstancedMesh(m.geometry, m.material, n));
    this.glass = new T.InstancedMesh(new T.CircleGeometry(.275, 20).rotateX(Math.PI / 2).translate(0, -.53, 0), new T.MeshBasicMaterial({ fog: false }), n);
    for (const row of [...this.rows, this.glass]) {
      row.frustumCulled = false;
      scene.add(row);
    }
    this.update();
  }

  update() {
    const { rows, glass } = this;
    if (!rows || !glass) return;
    this.lamps.forEach((lamp, i) => {
      if (!lamp.moved) return;
      lamp.moved = false;
      this.yoke.setFromAxisAngle(UP, lamp.pan);
      this.head.setFromAxisAngle(SIDE, lamp.tilt).premultiply(this.yoke);
      [NONE, this.yoke, this.head].forEach((turn, k) => {
        rows[k].setMatrixAt(i, this.place.compose(lamp.pivot, turn, this.size).multiply(this.local[k]));
      });
      glass.setMatrixAt(i, this.place.compose(lamp.pivot, this.head, this.size));
      glass.setColorAt(i, lamp.color);
    });
    for (const row of [...rows, glass]) row.instanceMatrix.needsUpdate = true;
    glass.instanceColor!.needsUpdate = true;
  }
}
const UP = new T.Vector3(0, 1, 0), SIDE = new T.Vector3(1, 0, 0), NONE = new T.Quaternion(), WHITE = new T.Color(0xffffff);
