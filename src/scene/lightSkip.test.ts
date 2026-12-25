import { expect, it } from 'vitest';
import { ShaderChunk } from 'three';
import './lightSkip';

it('w tej wersji three pomija reflektory i lampy punktowe tam, gdzie nie świecą', () => {
  const at = ShaderChunk.lights_fragment_begin;
  // Po zmianie three ta liczba mówi, czy podmiana nadal trafia.
  expect(at.match(/if \( directLight\.visible \) \{ RE_Direct/g)).toHaveLength(2);
  expect(at.match(/RE_Direct\( directLight/g)!.length).toBeGreaterThan(2);
});
