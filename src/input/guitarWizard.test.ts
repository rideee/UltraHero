import { describe, expect, it } from 'vitest';
import { applyWizard, detectInput, isAtRest, restOf } from './guitarWizard';
import { AXIS_FULL, AXIS_HALF, HAT, defaultBindings, padCodePressed, padCodeValue, padLabel } from './input';

/** Udawany pad: `pressed` = numery wciśniętych przycisków, osie podane wprost. */
const pad = (axes: number[], pressed: number[] = [], n = 17) => ({
  buttons: Array.from({ length: n }, (_, i) => ({ pressed: pressed.includes(i), value: pressed.includes(i) ? 1 : 0 })),
  axes,
});
// Chrome: przełącznik kierunków jako oś, wolny = 1,2857, góra = −1, dół = 1/7.
const HAT_FREE = 9 / 7;
const HAT_UP = -1;
const HAT_DOWN = 1 / 7;

describe('kreator gitary', () => {
  it('rozpoznaje przycisk progu', () => {
    const rest = restOf(pad([0, 0, -1, 0]));
    expect(detectInput(rest, pad([0, 0, -1, 0]))).toBeNull();
    expect(detectInput(rest, pad([0, 0, -1, 0], [3]))).toBe(3);
  });

  it('whammy leżące na −1 dostaje cały zakres osi, przechył wychylenie od środka', () => {
    const rest = restOf(pad([0, 0, -1, 0]));
    const whammy = detectInput(rest, pad([0, 0, 0.9, 0]));
    expect(whammy).toBe(AXIS_FULL + 2 * 2 + 1);
    // Cały ruch dźwigni daje płynnie 0–1.
    expect(padCodeValue(pad([0, 0, -1, 0]), whammy!)).toBeCloseTo(0);
    expect(padCodeValue(pad([0, 0, 0, 0]), whammy!)).toBeCloseTo(0.5);
    expect(padCodeValue(pad([0, 0, 1, 0]), whammy!)).toBeCloseTo(1);
    const tilt = detectInput(rest, pad([0, 0, -1, -0.95]));
    expect(tilt).toBe(AXIS_HALF + 3 * 2 + 0);
    expect(padCodePressed(pad([0, 0, -1, -0.95]), tilt!, false)).toBe(true);
    expect(padCodePressed(pad([0, 0, -1, -0.2]), tilt!, false)).toBe(false);
  });

  it('strum na przełączniku kierunków (oś 9 w Chrome)', () => {
    const axes = (h: number) => [0, 0, 0, 0, 0, 0, 0, 0, 0, h];
    const rest = restOf(pad(axes(HAT_FREE)));
    const down = detectInput(rest, pad(axes(HAT_DOWN)));
    const up = detectInput(rest, pad(axes(HAT_UP)));
    expect(down).toBe(HAT + 9 * 4 + 1);
    expect(up).toBe(HAT + 9 * 4 + 0);
    expect(padCodePressed(pad(axes(HAT_DOWN)), down!, false)).toBe(true);
    expect(padCodePressed(pad(axes(HAT_FREE)), down!, true)).toBe(false);
    expect(padCodePressed(pad(axes(HAT_UP)), down!, false)).toBe(false);
    expect(padLabel(down!)).toBe('H9↓');
  });

  it('czeka na powrót do spoczynku', () => {
    const rest = restOf(pad([0, 0, -1, 0]));
    expect(isAtRest(rest, pad([0.1, 0, -0.9, 0]))).toBe(true);
    expect(isAtRest(rest, pad([0, 0, -1, 0], [0]))).toBe(false);
    expect(isAtRest(rest, pad([0, 0, 0.2, 0]))).toBe(false);
  });

  it('zapisuje rozpoznane i czyści pominięte z gałek i zajętych przycisków', () => {
    const b = defaultBindings();
    applyWizard(b, { fret0: 0, fret1: 1, fret2: 3, fret3: 2, fret4: 4, strumDown: 13, strumUp: 12, whammy: AXIS_FULL + 5 });
    expect(b.gamepad.fret2).toEqual([3]);
    expect(b.gamepad.whammy).toEqual([AXIS_FULL + 5]);
    // Ultra (pominięte) traci Y, bo to teraz żółty próg; Start zostaje przy pauzie.
    expect(b.gamepad.ultra).not.toContain(3);
    expect(b.gamepad.ultra.every((c) => c < 100)).toBe(true);
    expect(b.gamepad.pause).toContain(9);
  });
});
