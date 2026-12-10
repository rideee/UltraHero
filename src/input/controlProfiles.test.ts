import { describe, expect, it } from 'vitest';
import { defaultControlProfiles, MIN_CONTROL_PROFILES, newControlProfile, normalizeControlProfiles, toggleBinding } from './controlProfiles';
import { defaultBindings, GAME_ACTIONS, STICK } from './input';
import { loadSettings } from '../settings';

describe('profile sterowania', () => {
  it('domyślnie są 4 profile, pierwszy: strum Spacja, whammy Q', () => {
    const list = defaultControlProfiles();
    expect(list.map((p) => p.id)).toEqual(['kb1', 'kb2', 'pad1', 'pad2']);
    expect(list[1].bindings.keyboard.fret0).toEqual(['Period']);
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
    expect(list[1].bindings.keyboard.fret0).toEqual(['Period']);
  });

  it('0.2.15: klawiatury bez pada, Pad XBOX - A w środku; niezmienione stare profile przechodzą na nowe domyślne', () => {
    const list = defaultControlProfiles();
    expect(list[0].bindings.gamepad.fret0).toEqual([]);
    expect(list[1].bindings.gamepad.strumDown).toEqual([]);
    expect(list[1].bindings.keyboard.whammy).toEqual(['ShiftRight']);
    expect(list[2].bindings.gamepad.fret2).toEqual([5]);
    expect([0, 1, 2, 3, 4].map((i) => list[3].bindings.gamepad[`fret${i}` as 'fret0'][0])).toEqual([6, 4, 0, 5, 7]);
    // Zapis sprzed 0.2.15: kb1 z padem, kb2 na numerycznej, pad2 jak pad1; kb1 ma własny próg, pad2 własny strum.
    const pad = defaultBindings().gamepad;
    const kb = (k: Record<string, string[]>) => ({ fret0: [], fret1: [], fret2: [], fret3: [], fret4: [], strumUp: [], strumDown: [], ultra: [], whammy: [], pause: [], ...k });
    const saved = [
      { id: 'kb1', template: 'kb1', name: null, gamepadMode: true, bindings: { keyboard: kb({ fret0: ['KeyZ'] }), gamepad: pad } },
      { id: 'kb2', template: 'kb2', name: null, gamepadMode: true, bindings: { keyboard: kb({ fret0: ['Numpad7'], fret1: ['Numpad8'], fret2: ['Numpad9'], fret3: ['NumpadSubtract'], fret4: ['NumpadAdd'], strumUp: ['NumpadDecimal'], strumDown: ['Numpad0'], ultra: ['NumpadEnter'], whammy: ['Numpad1'], pause: ['Escape'] }), gamepad: pad } },
      { id: 'pad1', template: 'pad1', name: null, gamepadMode: true, bindings: { keyboard: kb({ pause: ['Escape'] }), gamepad: pad } },
      { id: 'pad2', template: 'pad2', name: null, gamepadMode: true, bindings: { keyboard: kb({ pause: ['Escape'] }), gamepad: { ...pad, strumUp: [12] } } },
    ];
    const out = normalizeControlProfiles(saved);
    expect(out[0].bindings.keyboard.fret0).toEqual(['KeyZ']);
    expect(out[0].bindings.gamepad.fret0).toEqual([]);
    expect(out[1].bindings.keyboard.fret0).toEqual(['Period']);
    expect(out[1].bindings.gamepad.fret0).toEqual([]);
    expect(out[2].bindings.gamepad.fret2).toEqual([5]);
    // Zmieniony przez gracza pad2 zostaje.
    expect(out[3].bindings.gamepad.fret2).toEqual([5]);
    expect(out.every((p) => p.defaults === 2)).toBe(true);
    // Drugi raz niczego nie zmienia.
    expect(normalizeControlProfiles(out)).toEqual(out);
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
