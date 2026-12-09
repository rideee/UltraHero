import { describe, expect, it } from 'vitest';
import { calibrationMs, offsetsToBeats } from './calibration';

describe('kalibracja', () => {
  it('liczy przesunięcie względem najbliższego bitu', () => {
    expect(offsetsToBeats([0.54, 0.98, 1.5], 0.5).map((o) => Math.round(o * 1000))).toEqual([40, -20, 0]);
  });

  it('mediana odporna na pojedyncze pomyłki', () => {
    const taps = [0.04, 0.55, 1.03, 1.56, 2.05, 2.54, 3.04, 3.55, 4.2, 4.54];
    expect(calibrationMs(taps, 0.5)).toBe(45);
  });

  it('za mało uderzeń daje null', () => {
    expect(calibrationMs([0.04, 0.55, 1.03], 0.5)).toBeNull();
  });
});
