import { Quaternion, Vector3 } from 'three';
import { describe, expect, it } from 'vitest';
import { headTurn } from './movingHeads';

describe('ruchoma lampa', () => {
  it('głowica patrzy dokładnie tam, gdzie świeci snop', () => {
    for (const v of [[.3, -.9, .3], [-.4, -.8, .2], [.1, -.5, -.8], [0, -1, 0], [-.6, -.2, -.5]]) {
      const way = new Vector3(...v).normalize(), { pan, tilt } = headTurn(way.x, way.y, way.z);
      const turn = new Quaternion().setFromAxisAngle(new Vector3(0, 1, 0), pan).multiply(new Quaternion().setFromAxisAngle(new Vector3(1, 0, 0), tilt));
      expect(new Vector3(0, -1, 0).applyQuaternion(turn).distanceTo(way)).toBeLessThan(1e-6);
    }
  });
});
