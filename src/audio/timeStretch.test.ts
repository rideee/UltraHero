import { describe, expect, it } from 'vitest';
import { stretchStems } from './timeStretch';

const SR = 22050;

function sine(freq: number, seconds: number, amp = 0.5): Float32Array {
  const out = new Float32Array(Math.round(SR * seconds));
  for (let i = 0; i < out.length; i++) out[i] = amp * Math.sin((2 * Math.PI * freq * i) / SR);
  return out;
}

/** Częstotliwość z liczby przejść przez zero (środek sygnału, bez brzegów). */
function freqOf(x: Float32Array): number {
  const a = Math.floor(x.length * 0.2);
  const b = Math.floor(x.length * 0.8);
  let crossings = 0;
  for (let i = a + 1; i < b; i++) if ((x[i - 1] < 0) !== (x[i] < 0)) crossings++;
  return crossings / 2 / ((b - a) / SR);
}

describe('rozciąganie dźwięku w czasie', () => {
  it('wolniejsze tempo wydłuża dźwięk, ale nie zmienia wysokości', () => {
    const src = sine(440, 2);
    for (const rate of [0.5, 0.75, 0.9]) {
      const [[out]] = stretchStems([[src]], SR, rate);
      expect(out.length).toBe(Math.ceil(src.length / rate));
      expect(freqOf(out)).toBeGreaterThan(430);
      expect(freqOf(out)).toBeLessThan(450);
    }
  });

  it('ścieżki zostają zgrane: ta sama ścieżka dwa razy daje identyczny wynik', () => {
    const a = sine(220, 1);
    const [[x], [y]] = stretchStems([[a], [a.slice()]], SR, 0.6);
    expect(x).toEqual(y);
  });

  it('tempo 1 zwraca kopię bez zmian', () => {
    const a = sine(300, 0.5);
    const [[x]] = stretchStems([[a]], SR, 1);
    expect(x).toEqual(a);
    expect(x).not.toBe(a);
  });

  it('nie wprowadza trzasków: sąsiednie próbki sinusa nie skaczą', () => {
    const src = sine(330, 2);
    const [[out]] = stretchStems([[src]], SR, 0.5);
    const maxStep = (2 * Math.PI * 330) / SR * 0.5;
    let worst = 0;
    for (let i = SR; i < out.length - SR; i++) worst = Math.max(worst, Math.abs(out[i] - out[i - 1]));
    expect(worst).toBeLessThan(maxStep * 1.6);
  });
});
