import { expect, it } from 'vitest';
import { Unison } from './unison';

const at = (...t: number[]) => t.map((time) => ({ time }));
it('premia dopiero, gdy frazę zagrają wszyscy, i tylko za wspólne frazy', () => {
  const u = new Unison([at(5, 12, 20), at(5.1, 20), at(4.95, 12, 20)]);
  expect(u.count).toBe(2);
  expect([u.hit(0, 0, [0, 1, 2]), u.hit(1, 0, [0, 1, 2]), u.hit(2, 0, [0, 1, 2]), u.hit(2, 0, [0, 1, 2])]).toEqual([false, false, true, false]);
  expect([u.hit(0, 1, [0, 1, 2]), u.hit(2, 1, [0, 1, 2])]).toEqual([false, false]);
  // Kto odpadł, nie blokuje reszty.
  expect([u.hit(0, 2, [0, 1]), u.hit(1, 1, [0, 1])]).toEqual([false, true]);
  expect(new Unison([at(5)]).hit(0, 0, [0])).toBe(false);
});
