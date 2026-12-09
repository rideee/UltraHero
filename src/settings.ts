import { defaultLanguage, LANGUAGES, type Language } from './i18n';
import { normalizeBindings, type Bindings } from './input/input';

export type Background = 'stage' | 'static' | 'dark';
export const BACKGROUNDS: Background[] = ['stage', 'static', 'dark'];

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
  /** Głośność ogólna 0–1 (mnoży muzykę i efekty); pod ręką w menu pauzy. */
  masterVolume: number;
  musicVolume: number;
  /** Głośność dźwięków menu 0…1. */
  sfxVolume: number;
  language: Language;
  background: Background;
  colorblind: boolean;
  /** Ultra włącza się samo, gdy pasek się zapełni (domyślnie tak, decyzja autora); wyłączone = przycisk. */
  autoUltra: boolean;
  bindings: Bindings;
  /** Ostatnio grany utwór i partia (GRAJ w menu głównym, domyślna partia w wyborze utworu). */
  lastSong: string | null;
  lastInstrument: string;
  lastDifficulty: string;
  /** Wersja domyślnych przypisań pada (zmiana układu resetuje zapisany układ pada). */
  padLayout: number;
  /** Wersja domyślnych przypisań klawiatury. */
  keyLayout: number;
}

/**
 * 2: Spacja = strum, X = Ultra (wcześniej Spacja = Ultra). 3: whammy H (wcześniej prawy Shift; autor 2026-12-09).
 * 4: whammy Spacja, strum w dół Q zamiast Spacji (autor 2026-12-09).
 */
const KEY_LAYOUT = 4;

/** 2: progi na LT LB RB RT A (wcześniej A B Y X LB). */
const PAD_LAYOUT = 2;

const KEY = 'ultrahero.settings';
function defaults(): Settings {
  return {
    calibrationMs: 0,
    noteSpeed: 1.5,
    gamepadMode: true,
    muted: false,
    masterVolume: 1,
    musicVolume: 0.8,
    sfxVolume: 0.6,
    language: defaultLanguage(),
    background: 'stage',
    colorblind: false,
    autoUltra: true,
    bindings: normalizeBindings(undefined),
    lastSong: null,
    lastInstrument: 'guitar',
    lastDifficulty: 'expert',
    padLayout: PAD_LAYOUT,
    keyLayout: KEY_LAYOUT,
  };
}

/** Domyślne wartości jednego ustawienia (Del w ekranie ustawień). */
export function defaultSettings(): Settings {
  return defaults();
}

export function loadSettings(): Settings {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) {
      const saved = JSON.parse(raw) as Partial<Settings>;
      const s = { ...defaults(), ...saved, bindings: normalizeBindings(saved.bindings) };
      if (!LANGUAGES.includes(s.language)) s.language = defaultLanguage();
      if (!BACKGROUNDS.includes(s.background)) s.background = 'stage';
      if ((saved.keyLayout ?? 1) < KEY_LAYOUT) {
        // Przestawiamy tylko to, co się zmieniło; reszta własnych przypisań zostaje.
        const k = s.bindings.keyboard;
        const used = (code: string) => Object.values(k).some((list) => list.includes(code));
        if ((saved.keyLayout ?? 1) < 2) {
          k.ultra = k.ultra.filter((c) => c !== 'Space');
          if (!used('KeyX')) k.ultra.push('KeyX');
          if (!used('Space')) k.strumDown.push('Space');
        }
        // Whammy: domyślny prawy Shift zamieniamy na H (własne przypisanie zostaje).
        if (k.whammy.length === 1 && k.whammy[0] === 'ShiftRight' && !used('KeyH')) k.whammy = ['KeyH'];
        // Whammy na Spację, strum w dół na Q (tylko przy domyślnym whammy; własne przypisania zostają).
        if ((saved.keyLayout ?? 1) < 4 && k.whammy.length === 1 && k.whammy[0] === 'KeyH') {
          k.strumDown = k.strumDown.filter((c) => c !== 'Space');
          if (!used('Space')) k.whammy = ['Space'];
          if (!used('KeyQ')) k.strumDown.push('KeyQ');
        }
        s.keyLayout = KEY_LAYOUT;
      }
      if ((saved.padLayout ?? 1) < PAD_LAYOUT) {
        s.bindings.gamepad = normalizeBindings(undefined).gamepad;
        s.padLayout = PAD_LAYOUT;
      }
      return s;
    }
  } catch {
    // brak dostępu do pamięci przeglądarki: zostają domyślne
  }
  return defaults();
}

export function saveSettings(s: Settings): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(s));
  } catch {
    // zapis się nie udał: ustawienia działają do końca sesji
  }
}
