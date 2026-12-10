import { describe, expect, it } from 'vitest';
import { deviceOf, emptyUse } from './playStyle';
import { defaultControlProfiles } from '../input/controlProfiles';

describe('czym grał', () => {
  const [kb, , pad] = defaultControlProfiles();
  it('bez zdarzeń i przy przewadze klawiatury: klawiatura', () => {
    expect(deviceOf(emptyUse(), kb)).toBe('keyboard');
    expect(deviceOf({ keyboard: 10, gamepad: 3, padId: 'Xbox 360 Controller' }, kb)).toBe('keyboard');
  });
  it('pad, a gitara po nazwie z przeglądarki albo po profilu z kreatora gitary', () => {
    expect(deviceOf({ keyboard: 0, gamepad: 40, padId: 'Xbox 360 Controller (XInput STANDARD GAMEPAD)' }, pad)).toBe('gamepad');
    expect(deviceOf({ keyboard: 0, gamepad: 40, padId: 'Harmonix Guitar for Nintendo Wii (Vendor: 1bad Product: 3010)' }, pad)).toBe('guitar');
    const wizard = { ...pad, bindings: { ...pad.bindings, gamepad: { ...pad.bindings.gamepad, strumDown: [401] } } };
    expect(deviceOf({ keyboard: 0, gamepad: 40, padId: 'USB Gamepad' }, wizard)).toBe('guitar');
  });
});
