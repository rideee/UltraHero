import { describe, expect, it } from 'vitest';
import { defaultControlProfiles, MIN_CONTROL_PROFILES, newControlProfile, normalizeControlProfiles, toggleBinding } from './controlProfiles';
import { GAME_ACTIONS, STICK } from './input';
import { loadSettings } from '../settings';

describe('profile sterowania', () => {
  it('domyślnie są 4 profile, pierwszy: strum Spacja, whammy Q', () => {
    const list = defaultControlProfiles();
    expect(list.map((p) => p.id)).toEqual(['kb1', 'kb2', 'pad1', 'pad2']);
    expect(list[1].bindings.keyboard.fret0).toEqual(['Numpad7']);
    expect(list[0].bindings.keyboard.strumDown).toEqual(['Space']);
    expect(list[0].bindings.keyboard.whammy).toEqual(['KeyQ']);
    // Profile klawiatury nie dzielą klawiszy progów.
    const frets = (i: number) => list[i].bindings.keyboard.fret0.concat(list[i].bindings.keyboard.fret4);
    expect(frets(0).some((k) => frets(1).includes(k))).toBe(false);
  });

  it('pierwsza wersja profili: numpad = Klawiatura 2, prawa strona znika, pad = Pad 1', () => {
    const old = defaultControlProfiles().map((p) => ({ ...p }));
    const first = [
      { ...old[0] },
      { ...old[0], id: 'kb2', template: 'kb2' },
      { ...old[1], id: 'numpad', template: 'numpad', gamepadMode: false },
      { ...old[2], id: 'pad', template: 'pad' },
    ];
    const list = normalizeControlProfiles(first);
    expect(list.map((p) => p.id)).toEqual(['kb1', 'kb2', 'pad1', 'pad2']);
    expect(list[1].gamepadMode).toBe(false);
    expect(list[1].bindings.keyboard.fret0).toEqual(['Numpad7']);
  });

  it('nowy profil jest pusty, pad domyślnie ma strum i whammy na gałkach', () => {
    const p = newControlProfile('custom');
    expect(GAME_ACTIONS.every((a) => p.bindings.keyboard[a].length === 0 && p.bindings.gamepad[a].length === 0)).toBe(true);
    const pad = defaultControlProfiles()[2].bindings.gamepad;
    expect(pad.strumUp).toEqual([12, STICK.lsUp, STICK.rsUp]);
    expect(pad.whammy).toEqual([STICK.lsLeft, STICK.lsRight, STICK.rsLeft, STICK.rsRight]);
  });

  it('uzupełnia brakujące profile do minimum', () => {
    expect(normalizeControlProfiles([]).length).toBe(MIN_CONTROL_PROFILES);
    expect(normalizeControlProfiles('x').length).toBe(MIN_CONTROL_PROFILES);
  });

  it('akcja może mieć kilka klawiszy, ten sam klawisz zdejmuje, inna akcja traci klawisz', () => {
    const b = defaultControlProfiles()[0].bindings;
    expect(toggleBinding(b, 'keyboard', 'strumDown', 'Enter')).toBe('added');
    expect(b.keyboard.strumDown).toEqual(['Space', 'Enter']);
    toggleBinding(b, 'keyboard', 'strumUp', 'Space');
    expect(b.keyboard.strumDown).toEqual(['Enter']);
    expect(toggleBinding(b, 'keyboard', 'strumUp', 'Space')).toBe('removed');
    expect(b.keyboard.strumUp).toEqual([]);
  });

  it('stary zapis: domyślne przypisania przechodzą na nowe, tryb gry do pierwszego profilu', () => {
    const store = new Map<string, string>();
    (globalThis as { localStorage?: unknown }).localStorage = {
      getItem: (k: string) => store.get(k) ?? null,
      setItem: (k: string, v: string) => store.set(k, v),
    };
    store.set(
      'ultrahero.settings',
      JSON.stringify({
        keyLayout: 4,
        padLayout: 2,
        gamepadMode: false,
        bindings: { keyboard: { strumUp: ['ArrowUp'], strumDown: ['ArrowDown', 'Enter', 'KeyQ'], whammy: ['Space'], fret0: ['KeyZ'] } },
      }),
    );
    const s = loadSettings();
    const first = s.controlProfiles[0];
    expect(first.gamepadMode).toBe(false);
    expect(first.bindings.keyboard.strumDown).toEqual(['Space']);
    expect(first.bindings.keyboard.whammy).toEqual(['KeyQ']);
    expect(first.bindings.keyboard.fret0).toEqual(['KeyZ']);
    expect(s.controlProfiles.length).toBe(MIN_CONTROL_PROFILES);
    expect('bindings' in s).toBe(false);
  });
});
