import { expect, it } from 'vitest';
import { dazzle } from './hallLamps';

it('dazzles only those who stand in the light and look at the lamp', () => {
  expect(dazzle(1, 1)).toBe(1);
  // The usual picture: the camera in front of the lamps looks at the stage like they do.
  expect(dazzle(.5, -.95)).toBe(0);
  expect(dazzle(-.5, 1)).toBe(0);
  expect(dazzle(.6, .5)).toBeGreaterThan(.2);
});
