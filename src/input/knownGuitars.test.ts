import { describe, expect, it } from 'vitest';
import { guitarOf, guitarPad, idsOf, isGuitarId, looksLikeGuitar, normalizeGuitar, psState, xboxOneState } from './knownGuitars';
import { templateBindings } from './controlProfiles';
import { padCodeValue } from './padCodes';

const bytes = (n: number, set: Record<number, number>) => Uint8Array.from({ length: n }, (_, i) => set[i] ?? 0);
const base = { id: 'x', index: 0, timestamp: 1 };
/** Progi wciśnięte według gotowego profilu (kolejność gry: zielony … pomarańczowy). */
const played = (gp: Gamepad) => {
  const b = templateBindings('guitar').gamepad;
  return ([0, 1, 2, 3, 4] as const).map((i) => (b[`fret${i}`].some((c) => gp.buttons[c]?.pressed) ? 1 : 0)).join('');
};
const raw = (id: string, down: number[], axes: Record<number, number> = {}) =>
  ({ id, index: 0, connected: true, mapping: '', timestamp: 1, buttons: [...Array(13)].map((_, i) => ({ pressed: down.includes(i), touched: false, value: down.includes(i) ? 1 : 0 })), axes: [...Array(10)].map((_, i) => axes[i] ?? (i === 9 ? 3.28 : 0)) }) as unknown as Gamepad;

describe('znane gitary (0.6.0)', () => {
  it('rozpoznaje model po VID:PID i nazwie z XInput, a perkusji nie bierze za gitarę', () => {
    expect(idsOf('Foo (Vendor: 0e6f Product: 0248)')).toBe('0e6f:0248');
    expect(idsOf('12ba-0200-Harmonix')).toBe('12ba:0200');
    expect(guitarOf('CRKD (Vendor: 3651 Product: 4161)')?.kind).toBe('xboxOne');
    expect(guitarOf('Xbox 360 Controller (XInput STANDARD GUITAR_ALTERNATE)')?.kind).toBe('xbox360');
    for (const id of ['Xbox 360 Controller (XInput STANDARD GAMEPAD)', 'Xbox 360 Controller (XInput STANDARD DRUM_KIT)', 'PDP (Vendor: 0e6f Product: 0171)', 'Mad Catz (Vendor: 0738 Product: 4262)', 'Harmonix Drum Kit'])
      expect(isGuitarId(id)).toBe(false);
  });

  it('każdy próg raportu Xbox One trafia do właściwej akcji, dolne tak samo', () => {
    for (const at of [5, 6])
      [1, 2, 4, 8, 16].forEach((bit, i) => {
        const s = xboxOneState(bytes(10, { [at]: bit }))!;
        expect(played(guitarPad(s, base))).toBe('00000'.replace(/./g, (_, k) => (k === i ? '1' : '0')));
      });
    const s = xboxOneState(bytes(10, { 0: 4, 1: 2, 2: 200, 3: 255 }))!;
    expect(s).toMatchObject({ start: true, down: true, up: false, whammy: 1 });
    const pad = guitarPad(s, base);
    expect(pad.buttons[17].pressed).toBe(true);
    expect(padCodeValue(pad, templateBindings('guitar').gamepad.whammy[0])).toBe(1);
  });

  it('gałka Riffmastera: znak osi i kliknięcie tylko bez dolnych progów', () => {
    const d = bytes(28, { 1: 0x40, 10: 0xff, 11: 0x7f, 12: 0xff, 13: 0x7f });
    const s = xboxOneState(d, true)!;
    expect(s.stick![0]).toBeCloseTo(1, 2);
    expect(s.stick![1]).toBeCloseTo(-1, 2);
    expect(s.click).toBe(true);
    d[6] = 1;
    expect(xboxOneState(d, true)!.click).toBe(false);
    expect(xboxOneState(bytes(4, {}))).toBeNull();
  });

  it('raporty PS4 i PS5 (bez numeru raportu)', () => {
    const p4 = psState('ps4', bytes(63, { 4: 4, 5: 0x20, 43: 255, 44: 255, 45: 16, 46: 1 }))!;
    expect(p4).toMatchObject({ frets: 17, down: true, start: true, whammy: 1, tilt: 1, lower: true });
    const p5 = psState('ps5', bytes(63, { 7: 15, 8: 0x10, 40: 51, 42: 4 }))!;
    expect(p5).toMatchObject({ frets: 4, up: false, down: false, select: true, whammy: 0.2 });
  });

  it('gitary PS3 i Wii ze zwykłego API: żółty i niebieski zależą od marki', () => {
    const rb = '(Vendor: 12ba Product: 0200)';
    const gh = '(Vendor: 12ba Product: 0100)';
    expect(played(normalizeGuitar(raw(rb, [3])))).toBe('00100');
    expect(played(normalizeGuitar(raw(gh, [3])))).toBe('00010');
    expect(played(normalizeGuitar(raw(gh, [1, 4])))).toBe('10001');
    const strum = normalizeGuitar(raw(rb, [5], { 9: 1 / 7, 2: 1 }));
    expect([strum.buttons[12].pressed, strum.buttons[13].pressed, strum.buttons[17].pressed, strum.axes[2]]).toEqual([false, true, true, 1]);
    expect(normalizeGuitar(raw(rb, [])).axes[2]).toBe(-1);
    const other = raw('Pad (Vendor: 1234 Product: 5678)', [3]);
    expect(normalizeGuitar(other)).toBe(other);
  });

  it('nieznany pad z whammy w spoczynku wygląda na gitarę, zwykły nie', () => {
    const p = (x: number) => ({ id: 'xinput', mapping: 'standard', axes: [0, 0, x, 0], buttons: Array(17).fill({ pressed: false }) });
    expect([looksLikeGuitar(p(-1)), looksLikeGuitar(p(0))]).toEqual([true, false]);
  });
});
