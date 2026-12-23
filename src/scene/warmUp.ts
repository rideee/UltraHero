import type * as T from 'three';

/**
 * Draws a scene once with everything in it, also what is hidden or out of the picture. The graphics card gets shapes,
 * pictures and programs when they are drawn for the first time, and in the middle of a song that stops the game
 * for a moment. Lights keep their state: another number of them would need other programs.
 */
export function warmUp(gl: T.WebGLRenderer, scene: T.Scene, cameras: Iterable<T.Camera>): void {
  const before: [T.Object3D, boolean, boolean][] = [];
  const hidden = new Set<T.Material>();
  scene.traverse((o) => {
    if ((o as T.Light).isLight) return;
    before.push([o, o.visible, o.frustumCulled]);
    o.visible = true;
    o.frustumCulled = false;
    for (const m of [(o as T.Mesh).material ?? []].flat()) if (!m.visible) {
      m.visible = true;
      hidden.add(m);
    }
  });
  try {
    for (const camera of cameras) gl.render(scene, camera);
  } finally {
    for (const m of hidden) m.visible = false;
    for (const [o, visible, culled] of before) {
      o.visible = visible;
      o.frustumCulled = culled;
    }
  }
}
