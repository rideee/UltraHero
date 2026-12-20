import { MathUtils, PerspectiveCamera, Vector3 } from 'three';

export class FreeCamera {
  readonly camera = new PerspectiveCamera(50, 1, .015, 150);
  readonly keys = new Set<string>();
  private motion = new Vector3();

  constructor() {
    this.camera.position.set(0, 3.2, 9.8);
    this.camera.rotation.set(-.1, 0, 0, 'YXZ');
  }

  look(dx: number, dy: number): void {
    const r = this.camera.rotation;
    r.y -= dx * .002;
    r.x = MathUtils.clamp(r.x - dy * .002, -1.56, 1.56);
  }

  update(dt: number, aspect: number): void {
    const c = this.camera;
    if (aspect !== c.aspect) {
      c.aspect = aspect;
      c.updateProjectionMatrix();
    }
    const held = (...codes: string[]) => Number(codes.some(code => this.keys.has(code)));
    this.motion.set(held('KeyD') - held('KeyA'), 0, held('KeyS') - held('KeyW')).applyQuaternion(c.quaternion);
    this.motion.y += held('Space') - held('ControlLeft', 'ControlRight', 'KeyC');
    const speed = held('ShiftLeft', 'ShiftRight') ? 7 : 2.6;
    c.position.addScaledVector(this.motion.normalize(), speed * Math.min(dt, .08));
  }
}
