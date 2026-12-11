import { describe, expect, it, vi } from 'vitest';
import { choiceKey, normalizePrefs, PrefsManager } from './playerPrefs';
import { defaultControlProfiles } from './input/controlProfiles';
import type { ProfileClient, Session } from './profiles';
import type { Settings } from './settings';

function setup(nicks: string[]) {
  const sessions: Session[] = nicks.map((n) => ({ token: `t-${n}`, profile: { id: `id-${n}`, nick: n }, scores: {}, prefs: normalizePrefs(null) }));
  const profiles = { available: nicks.length > 0, sessions, session: (id: string) => sessions.find((s) => s.profile.id === id), savePrefs: vi.fn(async () => undefined) };
  const settings = { controlProfiles: defaultControlProfiles(), controlProfile: 'kb1', playerControls: {}, noteSpeed: 1.5, colorblind: false, autoUltra: true, calibrationMs: 20 } as unknown as Settings;
  const saveLocal = vi.fn();
  return { prefs: new PrefsManager(settings, profiles as unknown as ProfileClient, saveLocal), sessions, settings, saveLocal, profiles };
}

describe('ustawienia graczy', () => {
  it('bez zalogowanych wszystko jest z przeglądarki', () => {
    const { prefs, settings } = setup([]);
    expect(prefs.perPlayer).toBe(false);
    expect(prefs.choicesFor(null).map((c) => c.owner)).toEqual([null, null, null, null]);
    expect(prefs.calibration(null)).toBe(20);
    expect(prefs.controlsOf(null)).toBe(settings.controlProfiles);
  });

  it('gracz ma swoje profile, gość wybiera z profili zalogowanych', () => {
    const { prefs, sessions } = setup(['Ania', 'Bartek']);
    sessions[1].prefs!.controlProfiles[0].name = 'Bartka';
    expect(prefs.choicesFor('id-Ania').every((c) => c.owner === 'id-Ania')).toBe(true);
    const guest = prefs.choicesFor(null);
    expect(guest).toHaveLength(8);
    const bartka = guest.find((c) => c.cp.name === 'Bartka')!;
    expect(choiceKey(bartka)).toBe('id-Bartek/kb1');
    expect(prefs.resolve('id-Bartek/kb1')?.cp.name).toBe('Bartka');
    expect(prefs.label(bartka, null)).toBe('Bartek: Bartka');
    expect(prefs.label(bartka, 'id-Bartek')).toBe('Bartka');
  });

  it('kalibracja gracza jest osobno dla urządzenia, a bez własnej bierze tę z przeglądarki', () => {
    vi.useFakeTimers();
    const { prefs, sessions, profiles } = setup(['Ania']);
    expect(prefs.calibration('id-Ania')).toBe(20);
    prefs.setCalibration('id-Ania', 35);
    expect(sessions[0].prefs!.calibration).toEqual({ [prefs.device]: 35 });
    vi.advanceTimersByTime(500);
    expect(profiles.savePrefs).toHaveBeenCalledTimes(1);
    vi.useRealTimers();
  });

  it('pamięta ostatni profil sterowania gracza', () => {
    vi.useFakeTimers();
    const { prefs } = setup(['Ania']);
    const kb2 = prefs.choicesFor('id-Ania')[1];
    prefs.remember('id-Ania', kb2);
    expect(prefs.lastChoice('id-Ania').cp.id).toBe('kb2');
    vi.useRealTimers();
  });
});

describe('wyciszanie przy pudle', () => {
  it('jest domyślnie włączone, także w zapisach sprzed 0.2.21; wyłączenie po zmianie zostaje', () => {
    expect(normalizePrefs(undefined).missMute).toBe(true);
    expect(normalizePrefs({ missMute: false }).missMute).toBe(true);
    expect(normalizePrefs({ missMute: false, missMuteV: 2 }).missMute).toBe(false);
    expect(normalizePrefs({ missMute: true, missMuteV: 2 }).missMute).toBe(true);
  });

  it('ulubione należą do gracza, a bez zalogowanych do przeglądarki', () => {
    vi.useFakeTimers();
    const { prefs, settings, saveLocal, profiles } = setup(['Ania']);
    (settings as { favorites: string[] }).favorites = ['b'];
    expect(prefs.toggleFavorite('id-Ania', 'a')).toBe(true);
    expect([...prefs.favorites('id-Ania')]).toEqual(['a']);
    vi.runAllTimers();
    expect(profiles.savePrefs).toHaveBeenCalled();
    expect(prefs.toggleFavorite('id-Ania', 'a')).toBe(false);
    expect(prefs.favorites('id-Ania').size).toBe(0);
    expect([...prefs.favorites(null)]).toEqual(['b']);
    prefs.toggleFavorite(null, 'c');
    expect(saveLocal).toHaveBeenCalled();
    expect([...prefs.favorites(null)]).toEqual(['b', 'c']);
    expect(normalizePrefs({ favorites: ['x', 3] }).favorites).toEqual(['x']);
    vi.useRealTimers();
  });
});
