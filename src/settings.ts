/**
 * Ustawienia gracza zapisywane w przeglądarce. Odczyt i zapis mogą się nie udać
 * (tryb prywatny, zablokowane dane), więc wszystko jest w try/catch i gra działa na domyślnych.
 */

export interface Settings {
  /** Opóźnienie odejmowane od czasu każdego uderzenia (ms). Ustawiane kalibracją. */
  calibrationMs: number;
  /** Mnożnik prędkości nut. */
  noteSpeed: number;
  /**
   * Gamepad mode: samo wciśnięcie progu jest uderzeniem (bez strumu). Domyślnie włączony,
   * bo tak gra się na klawiaturze i padzie; tryb ze strumem jest dla gitar.
   */
  gamepadMode: boolean;
  /** Wyciszony cały dźwięk gry. */
  muted: boolean;
  /** Głośność muzyki 0…1. */
  musicVolume: number;
}

const KEY = 'ultrahero.settings';
const DEFAULTS: Settings = { calibrationMs: 0, noteSpeed: 1.5, gamepadMode: true, muted: false, musicVolume: 0.8 };

export function loadSettings(): Settings {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) return { ...DEFAULTS, ...(JSON.parse(raw) as Partial<Settings>) };
  } catch {
    // brak dostępu do pamięci przeglądarki: zostają domyślne
  }
  return { ...DEFAULTS };
}

export function saveSettings(s: Settings): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(s));
  } catch {
    // zapis się nie udał: ustawienia działają do końca sesji
  }
}
