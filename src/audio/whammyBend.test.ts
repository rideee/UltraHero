import { describe, expect, it } from 'vitest';
import { WhammyBend } from './whammyBend.js';

const RATE = 48000;
/** Gra ton `hz`, `amount(t)` = dźwignia; oddaje dźwięk wyjściowy. */
function play(hz: number, seconds: number, amount: (t: number) => number): Float32Array {
  const b = new WhammyBend(RATE);
  const out = new Float32Array(Math.floor((RATE * seconds) / 128) * 128);
  for (let at = 0; at < out.length; at += 128) {
    const x = Float32Array.from({ length: 128 }, (_, i) => 0.5 * Math.sin((2 * Math.PI * hz * (at + i)) / RATE));
    const y = new Float32Array(128);
    b.process([x], [y], amount(at / RATE));
    out.set(y, at);
  }
  return out;
}
const slice = (a: Float32Array, from: number, to: number) => a.subarray(from * RATE, to * RATE);
/** Wysokość z liczby przejść przez zero w górę. */
function pitch(a: Float32Array): number {
  let n = 0;
  for (let i = 1; i < a.length; i++) if (a[i - 1]! < 0 && a[i]! >= 0) n++;
  return (n * RATE) / a.length;
}
/** Największy skok między próbkami; trzask to skok większy, niż daje sam ton. */
const jump = (a: Float32Array) => a.reduce((m, v, i) => (i ? Math.max(m, Math.abs(v - a[i - 1]!)) : 0), 0);

describe('whammy (0.6.8)', () => {
  it('bez dźwigni przepuszcza dźwięk bez zmian', () => {
    const y = play(220, 0.5, () => 0);
    for (let i = 0; i < y.length; i += 97) expect(y[i]).toBeCloseTo(0.5 * Math.sin((2 * Math.PI * 220 * i) / RATE), 5);
  });

  it('trzymana dźwignia obniża ton prawie o półton, a po puszczeniu wraca dokładnie w to samo miejsce', () => {
    const y = play(440, 4, (t) => (t > 0.5 && t < 2.5 ? 1 : 0));
    const low = pitch(slice(y, 1, 2.4));
    expect(low).toBeLessThan(440 * 2 ** (-0.7 / 12));
    expect(low).toBeGreaterThan(440 * 2 ** (-1.05 / 12));
    const back = slice(y, 3, 4);
    for (let i = 0; i < back.length; i += 91) expect(back[i]).toBeCloseTo(0.5 * Math.sin((2 * Math.PI * 440 * (i + 3 * RATE)) / RATE), 4);
  });

  it('drżąca dźwignia gitary i szybkie puszczanie nie dają trzasków', () => {
    const clean = 0.5 * 2 * Math.PI * (330 / RATE);
    const y = play(330, 6, (t) => (Math.floor(t * 3) % 2 ? 0 : 0.5 + 0.5 * Math.sin(t * 40) * Math.cos(t * 171)));
    expect(jump(y)).toBeLessThan(clean * 1.25);
    expect(y.every((v) => Math.abs(v) <= 0.55)).toBe(true);
  });
});
