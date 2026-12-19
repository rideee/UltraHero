import { expect, it } from 'vitest';
import { Color, Mesh, MeshStandardMaterial } from 'three';
import { lightKey } from './gemAssets';

it('keeps a sustained fret raised after the flash and lowers it on release or drop', () => {
  const cap = new MeshStandardMaterial();
  cap.name = 'Black steel';
  const key = new Mesh(undefined, cap);
  const color = new Color(0x2196ff);
  lightKey(key, color, true, 1);
  const raised = key.position.y;
  const peak = cap.emissive.b;
  lightKey(key, color, true, 0, true);
  expect(key.position.y).toBe(raised);
  expect(cap.emissive.b).toBeLessThan(peak);
  lightKey(key, color, false, 0, true);
  expect(key.position.y).toBe(0);
  lightKey(key, color, true, 0, false);
  expect(key.position.y).toBeLessThan(0);
});
