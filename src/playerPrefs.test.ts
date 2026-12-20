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
  it('starts on The Underground independently of device and other players', () => {
    const { prefs, settings } = setup(['A', 'B']);
    settings.background = 'club';
    prefs.prefs('id-A')!.background = 'black';
    expect(prefs.prefs('id-B')!.background).toBe('underground');
    expect(normalizePrefs(prefs.prefs('id-A')).background).toBe('black');
    expect(normalizePrefs({ background: 'unknown' }).background).toBe('underground');
  });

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

  it('kalibracja gracza leży w zestawie sprzętu; pierwszy zestaw powstaje z wartości przeglądarki', () => {
    vi.useFakeTimers();
    const { prefs, sessions, profiles } = setup(['Ania']);
    expect(prefs.calibration('id-Ania')).toBe(20);
    prefs.setCalibration('id-Ania', 35);
    const p = sessions[0].prefs!;
    expect(p.calibSets).toHaveLength(1);
    expect(p.calibSets![0].audio).toBe(35);
    expect(p.calibActive).toEqual({ [prefs.device]: p.calibSets![0].id });
    vi.advanceTimersByTime(500);
    expect(profiles.savePrefs).toHaveBeenCalled();
    vi.useRealTimers();
  });

  it('dawna kalibracja urządzenia przechodzi do zestawu (dźwięk z gracza, obraz z przeglądarki)', () => {
    vi.useFakeTimers();
    const { prefs, sessions, settings } = setup(['Ania']);
    settings.videoOffset = 40;
    sessions[0].prefs!.calibration = { [prefs.device]: -15, 'dev-inny': 5 };
    expect(prefs.calibration('id-Ania')).toBe(-15);
    expect(prefs.videoOffset('id-Ania')).toBe(40);
    expect(sessions[0].prefs!.calibration).toEqual({ 'dev-inny': 5 });
    vi.useRealTimers();
  });

  it('zestawy: nowy kopiuje aktywny i staje się aktywny, wybór przełącza, ostatniego nie da się usunąć', () => {
    vi.useFakeTimers();
    const { prefs } = setup(['Ania']);
    prefs.setCalibration('id-Ania', 30);
    prefs.setVideoOffset('id-Ania', 60);
    const salon = prefs.addCalibSet('id-Ania', 'Salon')!;
    expect(prefs.calibSet('id-Ania').name).toBe('Salon');
    expect([salon.audio, salon.video]).toEqual([30, 60]);
    prefs.setVideoOffset('id-Ania', 120);
    const first = prefs.calibSets('id-Ania')[0];
    prefs.selectCalibSet('id-Ania', first.id);
    expect(prefs.videoOffset('id-Ania')).toBe(60);
    prefs.selectCalibSet('id-Ania', salon.id);
    expect(prefs.videoOffset('id-Ania')).toBe(120);
    prefs.renameCalibSet('id-Ania', salon.id, 'Salon – TV');
    expect(prefs.calibSet('id-Ania').name).toBe('Salon – TV');
    expect(prefs.deleteCalibSet('id-Ania', salon.id)).toBe(true);
    expect(prefs.calibSet('id-Ania').id).toBe(first.id);
    expect(prefs.deleteCalibSet('id-Ania', first.id)).toBe(false);
    vi.useRealTimers();
  });

  it('bez gracza zestawy ma przeglądarka', () => {
    const { prefs, settings, saveLocal } = setup([]);
    prefs.setVideoOffset(null, 25);
    expect(settings.calibSets).toHaveLength(1);
    expect(settings.calibSets![0]).toMatchObject({ audio: 20, video: 25 });
    expect(settings.calibSet).toBe(settings.calibSets![0].id);
    expect(saveLocal).toHaveBeenCalled();
    const tv = prefs.addCalibSet(null, 'TV')!;
    expect(settings.calibSets!.map((c) => c.name)).toEqual(['ZESTAW 1', 'TV']);
    expect(prefs.calibSet(null).id).toBe(tv.id);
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
