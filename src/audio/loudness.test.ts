import { describe, expect, it } from 'vitest';
import { gainFor, MAX_GAIN, measure, MIN_GAIN, TARGET_RMS } from './loudness';

const wave = (amp: number, sec = 4, silent = 0) => {
  const a = new Float32Array(48000 * (sec + silent));
  for (let i = 0; i < 48000 * sec; i++) a[i] = Math.sin(i * 0.05) * amp;
  return a;
};
describe('Równa głośność', () => {
  it('ciche i głośne nagrania wychodzą równo', () => {
    for (const amp of [0.15, 0.21, 0.4]) {
      const m = measure([[wave(amp)]], 48000);
      expect(m.rms).toBeCloseTo(amp / Math.SQRT2, 2);
      expect(m.rms * gainFor(m.rms, m.peak)).toBeCloseTo(TARGET_RMS, 2);
    }
  });
  it('cisza nie zaniża pomiaru, a ścieżki się sumują', () => {
    expect(measure([[wave(0.3, 4, 8)]], 48000).rms).toBeCloseTo(measure([[wave(0.3)]], 48000).rms, 2);
    expect(measure([[wave(0.1)], [wave(0.2), wave(0.2)]], 48000).rms).toBeCloseTo(0.3 / Math.SQRT2, 2);
  });
  it('trzyma granice i nie przesterowuje', () => {
    expect(gainFor(0, 0)).toBe(1);
    expect(gainFor(0.01, 0.1)).toBe(MAX_GAIN);
    expect(gainFor(0.9, 1)).toBe(MIN_GAIN);
    expect(gainFor(0.1, 0.9)).toBeCloseTo(0.98 / 0.9, 5);
    expect(gainFor(0.1, 1)).toBe(1);
  });
});
