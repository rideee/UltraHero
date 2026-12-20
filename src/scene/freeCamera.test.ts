import { expect, it } from 'vitest';
import { FreeCamera } from './freeCamera';

it('flies relative to mouse heading and keeps vertical motion world-aligned', () => {
  const view = new FreeCamera();
  const p = view.camera.position;
  const start = p.clone();
  view.look(Math.PI * 250, -50);
  view.keys.add('KeyW');
  view.update(.05, 2);
  expect(p.x - start.x).toBeCloseTo(.13);
  expect(p.z).toBeCloseTo(start.z);
  expect(view.camera.aspect).toBe(2);
  const y = p.y;
  view.keys.clear();
  view.keys.add('Space');
  view.update(.05, 2);
  expect(p.y).toBeCloseTo(y + .13);
  view.keys.clear();
  view.keys.add('ControlRight');
  view.update(.05, 2);
  expect(p.y).toBeCloseTo(y);
});

it('limits diagonal speed, pitch and displacement after tab suspension', () => {
  const view = new FreeCamera();
  const start = view.camera.position.clone();
  view.look(0, 100000);
  view.keys.add('KeyD');
  view.keys.add('KeyS');
  view.update(5, 1);
  expect(view.camera.position.distanceTo(start)).toBeCloseTo(.208);
  expect(view.camera.rotation.x).toBeGreaterThan(-Math.PI / 2);
});
