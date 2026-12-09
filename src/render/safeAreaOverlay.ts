import * as THREE from 'three';
import { SAFE_H, SAFE_W, type Viewport } from './viewport';

/**
 * Nakładka debugowa rysowana w pikselach sztuki: ramka obszaru gry 16:9
 * i przyciemnienie pasów, które są wyłącznie dekoracją (ultrawide / 16:10).
 */
export class SafeAreaOverlay {
  readonly scene = new THREE.Scene();
  readonly camera = new THREE.OrthographicCamera(0, 1, 1, 0, -1, 1);
  visible = true;

  private frame: THREE.LineLoop;
  private shade: THREE.Mesh[] = [];

  constructor() {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(new Array(12).fill(0), 3));
    this.frame = new THREE.LineLoop(geo, new THREE.LineBasicMaterial({ color: 0xff3bd4 }));
    this.scene.add(this.frame);
    for (let i = 0; i < 4; i++) {
      const m = new THREE.Mesh(
        new THREE.PlaneGeometry(1, 1),
        new THREE.MeshBasicMaterial({ color: 0xff3bd4, transparent: true, opacity: 0.06, depthTest: false }),
      );
      this.scene.add(m);
      this.shade.push(m);
    }
  }

  setViewport(v: Viewport): void {
    this.camera.right = v.renderW;
    this.camera.top = v.renderH;
    this.camera.updateProjectionMatrix();

    // Środki pikseli, żeby linia miała dokładnie 1 piksel sztuki.
    const x0 = v.safeX + 0.5;
    const y0 = v.safeY + 0.5;
    const x1 = v.safeX + SAFE_W - 0.5;
    const y1 = v.safeY + SAFE_H - 0.5;
    const pos = this.frame.geometry.getAttribute('position') as THREE.BufferAttribute;
    pos.setXYZ(0, x0, y0, 0);
    pos.setXYZ(1, x1, y0, 0);
    pos.setXYZ(2, x1, y1, 0);
    pos.setXYZ(3, x0, y1, 0);
    pos.needsUpdate = true;

    const rects = [
      [0, 0, v.safeX, v.renderH],
      [v.safeX + SAFE_W, 0, v.safeX, v.renderH],
      [v.safeX, 0, SAFE_W, v.safeY],
      [v.safeX, v.safeY + SAFE_H, SAFE_W, v.safeY],
    ];
    rects.forEach(([x, y, w, h], i) => {
      const m = this.shade[i];
      m.visible = w > 0 && h > 0;
      m.scale.set(Math.max(w, 1e-3), Math.max(h, 1e-3), 1);
      m.position.set(x + w / 2, y + h / 2, 0);
    });
  }

  render(gl: THREE.WebGLRenderer): void {
    if (!this.visible) return;
    gl.clearDepth();
    gl.render(this.scene, this.camera);
  }
}
