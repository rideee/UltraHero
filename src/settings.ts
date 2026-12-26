import { FULL_MIX, type StemMix } from './audio/stemMix';
import { DEFAULT_RULESET, type RulesetId } from './game/ruleset';
import type { CalibSet } from './playerPrefs';
import type { Mods } from './game/modifiers';
import { SONG_SORTS, type SongSort } from './library/songSort';
import { defaultLanguage, LANGUAGES, type Language } from './i18n';
import { normalizeBindings, type Bindings } from './input/input';
import { MIN_LIMIT, SCENE_DETAILS, type SceneDetail } from './render/pace';
import { CROWD_SIZES, PRESETS, sceneFor, settled, SMOOTHINGS, STAGE_LIGHTS, type Graphics, type Level, type Quality } from './render/quality';
import type { LobbyMemory } from './ui/lobby';
import { defaultControlProfiles, normalizeControlProfiles, templateBindings, type ControlProfile } from './input/controlProfiles';

/** `club`: scena z grafik autora (0.4, na razie test). */
/** Tła (autor 2026-12-16, 0.3.47: Klub domyślny, bez sceny statycznej). */
export type Background = 'underground' | 'black' | 'house' | 'clubLive' | 'clubEmpty' | 'club' | 'stage' | 'dark';
export const DEFAULT_BACKGROUND: Background = 'underground';
/** Scena na tym komputerze (0.5.66): tło z profilu gracza, zawsze koncert 3D albo zawsze obraz (słabszy komputer). */
export type SceneHere = 'profile' | '3d' | 'still';
export const SCENES_HERE: SceneHere[] = ['profile', '3d', 'still'];
export function backgroundHere(chosen: Background, here: SceneHere): Background {
  return here === '3d' ? 'underground' : here === 'still' ? 'house' : chosen;
}
/** Gdzie stoi licznik klatek: przy dolnym prawym rogu toru albo przy brzegu ekranu. */
export type FpsPlace = 'track' | 'tl' | 'top' | 'tr' | 'bl' | 'bottom' | 'br';
export const FPS_PLACES: FpsPlace[] = ['track', 'tl', 'top', 'tr', 'bl', 'bottom', 'br'];
export const BACKGROUNDS: Background[] = ['house', 'underground', 'black', 'clubLive', 'clubEmpty', 'club', 'stage', 'dark'];
/**
 * Tła rysowane sceną KLUB (`ClubStage`): `clubEmpty` = pusta sala z samym gitarzystą (0.3.52), `club` = pełna sala,
 * `clubLive` (od 0.3.57) = w grze pełna sala. Menu ma własną panoramę.
 */
export const isClub = (b: Background): boolean => b === 'club' || b === 'clubEmpty' || b === 'clubLive';

/**
 * Ustawienia gracza zapisywane w przeglądarce. Odczyt i zapis mogą się nie udać
 * (tryb prywatny, zablokowane dane), więc wszystko jest w try/catch i gra działa na domyślnych.
 */

export interface Settings extends Graphics {
  /** Opóźnienie odejmowane od czasu każdego uderzenia (ms). Ustawiane kalibracją. */
  calibrationMs: number;
  /** Mnożnik prędkości nut. */
  noteSpeed: number;
  /** Wyciszony cały dźwięk gry. */
  muted: boolean;
  /** Głośność muzyki 0…1. */
  /** Głośność ogólna 0–1 (mnoży muzykę i efekty); pod ręką w menu pauzy. */
  masterVolume: number;
  musicVolume: number;
  /** Równa głośność utworów (0.6.17). */
  evenVolume: boolean;
  /** Głośność części zespołu w utworach z osobnymi plikami (0.6.20). */
  stemMix: StemMix;
  /** Mniej błysków i pulsowania świateł. */
  calmLights: boolean;
  /** Podgląd wciśnięć obok toru. */
  showInputs: boolean;
  /** Status w Discordzie (tylko aplikacja). */
  discord: boolean;
  /** Głośność dźwięków menu 0…1. */
  sfxVolume: number;
  language: Language;
  background: Background;
  colorblind: boolean;
  /** Ultra włącza się samo, gdy pasek się zapełni (domyślnie tak, decyzja autora); wyłączone = przycisk. */
  autoUltra: boolean;
  /** Pudło wycisza ścieżkę instrumentu do następnego trafienia (autor 2026-12-10: opcja, domyślnie wyłączona). */
  missMute: boolean;
  /** 2 = zapis po zmianie domyślnego wyciszania przy pudle na włączone (autor 2026-12-10, 0.2.21). */
  missMuteV: number;
  /** Przegrana przy pustym pasku publiczności bez zalogowanego gracza (autor 2026-12-17, domyślnie tak). */
  failOn: boolean;
  /** Modyfikatory bez zalogowanego gracza (autor 2026-12-17, 0.4.21). */
  mods?: Mods;
  /** Lustro: tor odwrócony (zielony po prawej), bez zalogowanego gracza. */
  mirror?: boolean;
  /** Cele utworu i szkoła gitary gry bez profilu (0.6.21). */
  goals?: boolean;
  lessons?: Record<string, number>;
  /** Rywal bez zalogowanego gracza (pojedynek z duchem, 0.4.27). */
  ghost?: string;
  /** Kalibracja obrazu (ms, autor 2026-12-16): o tyle wcześniej rysujemy nuty (opóźnienie ekranu); od 0.4.13 tylko do przeniesienia w zestaw. */
  videoOffset: number;
  /** Zestawy sprzętu przeglądarki (bez zalogowanego gracza, 0.4.13) i aktywny zestaw. */
  calibSets?: CalibSet[];
  calibSet?: string;
  /** Dźwięk pudła (autor 2026-12-16), domyślnie włączony. */
  missSound: boolean;
  /** Szerokość toru w grze solo 0,6–1 (autor 2026-12-16, 0.3.36: inne gry mają węższy tor); bez gracza (zalogowani mają swoją w `PlayerPrefs`). */
  highwayScale: number;
  trackAngle: number;
  trackLength: number;
  /** Dymki na żywo z serwera: ktoś się zalogował, ktoś zaczął grać (autor 2026-12-10). */
  liveNotices: boolean;
  /**
   * Wspólna kalibracja w grze wieloosobowej (autor 2026-12-17, 0.4.25): wszystkie tory biorą kalibrację dźwięku
   * i obrazu z aktywnego zestawu profilu głównego (bez zalogowanych z przeglądarki). Przy komputerze, domyślnie włączona.
   */
  sharedCalib: boolean;
  /** Karaoke u góry w grze solo (autor 2026-12-11), domyślnie włączone. */
  karaoke: boolean;
  /** Teledysk utworu w tle zamiast sceny, gdy utwór go ma (video.* w folderze lub .sng). */
  videoBg: boolean;
  /** Scena na tym komputerze (0.5.66); aplikacja trzyma ją u siebie (`DesktopBridge.getScene`), bo ustawia ją też launcher. */
  scene: SceneHere;
  /** Jakość obrazu na tym komputerze (0.5.72); `tested`: poziom dobrany przy `auto`, pusty = próba przed następnym koncertem. */
  quality: Quality;
  tested: Level | '';
  /** Płynność na tym komputerze (0.5.70): ostrość sceny, limit klatek (0 = jak monitor) i licznik klatek (F3). */
  sceneDetail: SceneDetail;
  frameLimit: number;
  /** Krzywizna monitora w mm (1000R) na ekranie szerszym niż 16:9. 0 = płaski, domyślnie u każdego: obraz bez zagięcia. */
  curve: number;
  /** Najwięcej klatek koncertu na sekundę, nuty mają wszystkie (`SCENE_RATES`). */
  sceneRate: number;
  showFps: boolean;
  fpsPlace: FpsPlace;
  /** 1 = zapis po 0.3.47 (Klub domyślny, tor domyślnie 0,8 dla wszystkich). */
  defaultsV: number;
  /**
   * Profile sterowania (autor 2026-12-10): przypisania klawiatury i pada razem z trybem gry (gamepad mode
   * albo ze strumem). Co najmniej 4, pod grę wieloosobową.
   */
  controlProfiles: ControlProfile[];
  /** Profil sterowania używany teraz (ostatnio wybrany przed grą). */
  controlProfile: string;
  /** Ostatnie lobby gry wieloosobowej (gracze, urządzenia, partie, tryb), przywracane przy kolejnej grze. */
  lobby: LobbyMemory | null;
  /** Ostatni profil sterowania każdego gracza (id profilu gracza → id profilu sterowania; `_` = bez profili). */
  playerControls: Record<string, string>;
  /** Ostatnio grany utwór i partia (GRAJ w menu głównym, domyślna partia w wyborze utworu). */
  lastSong: string | null;
  lastInstrument: string;
  lastDifficulty: string;
  /** Gitary (vid:pid albo nazwa), o które gra już zapytała: gotowy profil proponujemy raz. */
  guitarsAsked: string[];
  /** Zestaw zasad trafień (0.6.7) i czy gra o nim powiedziała (bez profilu; z profilem w ustawieniach gracza). */
  rules: RulesetId;
  rulesSeen: boolean;
  /** Ulubione utwory (id), gdy nikt nie jest zalogowany (autor 2026-12-11; zalogowani mają swoje w profilu). */
  favorites: string[];
  /** Sortowanie listy utworów (przy urządzeniu). */
  songSort: SongSort;
  /** Globalne klawisze głośności ogólnej, działają wszędzie (autor 2026-12-10); konfigurowalne w ustawieniach. */
  volumeUpKeys: string[];
  volumeDownKeys: string[];
  /** Klawisze „ulubiony” w wyborze utworu (autor 2026-12-11: domyślnie F4, do zmiany w ustawieniach). */
  favoriteKeys: string[];
  /** Wersja domyślnych przypisań pada (zmiana układu resetuje zapisany układ pada). */
  padLayout: number;
  /** Wersja domyślnych przypisań klawiatury. */
  keyLayout: number;
}

/**
 * 2: Spacja = strum, X = Ultra (wcześniej Spacja = Ultra). 3: whammy H (wcześniej prawy Shift; autor 2026-12-09).
 * 4: whammy Spacja, strum w dół Q zamiast Spacji (autor 2026-12-09).
 * 5: profile sterowania; w pierwszym strum Spacja, whammy Q, strzałki wolne dla drugiego gracza (autor 2026-12-10).
 */
const KEY_LAYOUT = 5;

/** 2: progi na LT LB RB RT A (wcześniej A B Y X LB). 3: strum i whammy na gałkach (autor 2026-12-10). */
const PAD_LAYOUT = 3;

/** Domyślne klawisze głośności: + i − na numerycznej oraz = i - na głównej (bez Shifta). */
export const DEFAULT_VOLUME_UP = ['NumpadAdd', 'Equal'];
export const DEFAULT_VOLUME_DOWN = ['NumpadSubtract', 'Minus'];

/**
 * Szerokości toru w grze solo (wiersz SZEROKOŚĆ TORU). Od 0.3.47 (autor) domyślna 0,8 i pokazywana jako 100%
 * (`highwayScaleLabel`: 0,6 = 80% … 1 = 120%).
 */
export const HIGHWAY_SCALES = [0.6, 0.7, 0.8, 0.9, 1];
export const DEFAULT_HIGHWAY_SCALE = 0.8;
export const highwayScaleLabel = (v: number): string => `${Math.round((v + 0.2) * 100)}%`;

/** Kąt toru (stopnie kamery nad torem; 31 = zwykły) i długość toru (1 = zwykła; dłuższy tor = nuty widać wcześniej). */
export const TRACK_ANGLES = [21, 26, 31, 36, 41];
export const DEFAULT_ANGLE = 31;
export const TRACK_LENGTHS = [0.6, 0.8, 1, 1.2, 1.4];

const KEY = 'ultrahero.settings';
function defaults(): Settings {
  return {
    calibrationMs: 0,
    noteSpeed: 1.5,
    muted: false,
    masterVolume: 1,
    musicVolume: 0.8,
    evenVolume: true,
    stemMix: { ...FULL_MIX },
    calmLights: false,
    showInputs: false,
    discord: false,
    sfxVolume: 0.6,
    language: defaultLanguage(),
    background: DEFAULT_BACKGROUND,
    ...PRESETS.high,
    quality: 'auto',
    tested: '',
    colorblind: false,
    autoUltra: true,
    missMute: true,
    missMuteV: 2,
    failOn: true,
    missSound: true,
    highwayScale: 0.8,
    trackAngle: DEFAULT_ANGLE,
    trackLength: 1,
    videoOffset: 0,
    liveNotices: true,
    sharedCalib: true,
    karaoke: true,
    videoBg: true,
    scene: 'profile',
    sceneDetail: 'auto',
    frameLimit: 0,
    curve: 0,
    sceneRate: 0,
    showFps: false,
    fpsPlace: 'track',
    defaultsV: 3,
    controlProfiles: defaultControlProfiles(),
    controlProfile: 'kb1',
    playerControls: {},
    lobby: null,
    lastSong: null,
    lastInstrument: 'guitar',
    lastDifficulty: 'expert',
    guitarsAsked: [],
    rules: DEFAULT_RULESET,
    rulesSeen: false,
    favorites: [],
    songSort: 'artist',
    volumeUpKeys: [...DEFAULT_VOLUME_UP],
    volumeDownKeys: [...DEFAULT_VOLUME_DOWN],
    favoriteKeys: ['F4'],
    padLayout: PAD_LAYOUT,
    keyLayout: KEY_LAYOUT,
  };
}

/** Domyślne wartości jednego ustawienia (Del w ekranie ustawień). */
export function defaultSettings(): Settings {
  return defaults();
}

/** Krzywizny monitorów w sklepach: im mniejsza liczba, tym mocniej wygięty. */
export const CURVES = [0, 3800, 3000, 2300, 1800, 1500, 1000, 800];

/**
 * Najwięcej klatek koncertu (sala, zespół, publiczność) na sekundę; nuty mają zawsze wszystkie.
 * 0 = gra dobiera sama, -1 = tyle, co nuty, -2 = co druga klatka na każdym monitorze.
 */
export const SCENE_RATES = [0, -1, -2, 120, 60, 40, 30, 20];

/** Obraz na tym komputerze (0.5.71): w aplikacji leży w jej pliku, bo te same ustawienia zmienia launcher. */
export type Display = Graphics & Pick<Settings, 'quality' | 'tested' | 'sceneDetail' | 'frameLimit' | 'showFps' | 'fpsPlace' | 'curve' | 'sceneRate'>;
export const graphicsOf = ({ crowd, dancers, backShots, stageLights, smoothing, models3D }: Graphics): Graphics => ({ crowd, dancers, backShots, stageLights, smoothing, models3D });
export const displayOf = (s: Settings): Display => ({
  quality: s.quality, tested: s.tested, ...graphicsOf(s), sceneDetail: s.sceneDetail, frameLimit: s.frameLimit, showFps: s.showFps, fpsPlace: s.fpsPlace, curve: s.curve, sceneRate: s.sceneRate,
});

/** Przepisuje znane ustawienia; brakujące zostają, a złe wartości wracają do domyślnych. */
export function applyDisplay(s: Settings, from: Partial<Display>): void {
  const d = { ...displayOf(s), ...from };
  s.sceneDetail = SCENE_DETAILS.includes(d.sceneDetail) ? d.sceneDetail : 'auto';
  s.frameLimit = d.frameLimit >= MIN_LIMIT && d.frameLimit <= 1000 ? Math.round(d.frameLimit) : 0;
  s.curve = CURVES.includes(d.curve) ? d.curve : 0;
  // Do 0.6.24 był tu tylko wyłącznik „co drugą klatkę”.
  const old = (from as { halfScene?: boolean }).halfScene === false ? -1 : s.sceneRate;
  s.sceneRate = SCENE_RATES.includes(from.sceneRate ?? old) ? from.sceneRate ?? old : 0;
  s.showFps = d.showFps === true;
  s.fpsPlace = FPS_PLACES.includes(d.fpsPlace) ? d.fpsPlace : 'track';
  s.models3D = d.models3D !== false;
  s.crowd = CROWD_SIZES.includes(d.crowd) ? d.crowd : 'full';
  s.dancers = d.dancers !== false;
  s.backShots = d.backShots !== false;
  s.stageLights = STAGE_LIGHTS.includes(d.stageLights) ? d.stageLights : 'all';
  s.smoothing = SMOOTHINGS.includes(d.smoothing) ? d.smoothing : 4;
  s.quality = d.quality === 'auto' || d.quality === 'own' || d.quality in PRESETS ? d.quality : 'own';
  s.tested = d.tested in PRESETS ? d.tested : '';
  const { quality, ...rest } = settled({ quality: s.quality, tested: s.tested, ...graphicsOf(s) }, s.scene);
  Object.assign(s, graphicsOf(rest), { quality });
}

/** Ustawia cały poziom; zwraca tło dla tego komputera (aplikacja trzyma je osobno). */
export function useLevel(s: Settings, level: Level, scene: SceneHere): SceneHere {
  Object.assign(s, PRESETS[level]);
  return (s.scene = sceneFor(level, scene));
}

export function loadSettings(): Settings {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) {
      const saved = JSON.parse(raw) as Partial<Settings> & { bindings?: Partial<Bindings>; gamepadMode?: boolean };
      const s: Settings = { ...defaults(), ...saved, controlProfiles: normalizeControlProfiles(saved.controlProfiles) };
      if (!LANGUAGES.includes(s.language)) s.language = defaultLanguage();
      if (!BACKGROUNDS.includes(s.background)) s.background = defaults().background;
      if (!SCENES_HERE.includes(s.scene)) s.scene = 'profile';
      // Zapis sprzed 0.5.72: kto już coś zmieniał, zostaje przy swoim, reszta dostaje dobór do komputera.
      if (saved.quality === undefined && (saved.models3D === false || s.scene === 'still')) s.quality = 'own';
      applyDisplay(s, s);
      if (!HIGHWAY_SCALES.includes(s.highwayScale)) s.highwayScale = DEFAULT_HIGHWAY_SCALE;
      if (!TRACK_ANGLES.includes(s.trackAngle)) s.trackAngle = DEFAULT_ANGLE;
      if (!TRACK_LENGTHS.includes(s.trackLength)) s.trackLength = 1;
      // 0.3.47 (autor): Klub domyślnym tłem i tor 0,8 dla wszystkich, także w starszych zapisach (raz).
      if ((saved.defaultsV ?? 0) < 1) s.highwayScale = DEFAULT_HIGHWAY_SCALE;
      // Preserve valid saved backgrounds, including Legacy stages.
      if ((saved.defaultsV ?? 0) < 3) s.defaultsV = 3;
      // Wyciszanie przy pudle domyślnie włączone od 0.2.21 (autor): starsze zapisy dostają je włączone.
      if (saved.missMuteV !== 2) {
        s.missMute = true;
        s.missMuteV = 2;
      }
      if (!s.playerControls || typeof s.playerControls !== 'object') s.playerControls = {};
      s.favorites = Array.isArray(saved.favorites) ? saved.favorites.filter((f): f is string => typeof f === 'string') : [];
      if (!SONG_SORTS.includes(s.songSort)) s.songSort = 'artist';
      const keyList = (v: unknown, def: string[]) => (Array.isArray(v) ? v.filter((c): c is string => typeof c === 'string') : [...def]);
      s.volumeUpKeys = keyList(saved.volumeUpKeys, DEFAULT_VOLUME_UP);
      s.volumeDownKeys = keyList(saved.volumeDownKeys, DEFAULT_VOLUME_DOWN);
      s.favoriteKeys = keyList(saved.favoriteKeys, ['F4']);
      if (!Array.isArray(saved.controlProfiles)) {
        // Zapis sprzed profili sterowania: dawne przypisania i tryb gry trafiają do pierwszego profilu.
        const first = s.controlProfiles[0];
        first.bindings = migrateOldBindings(saved);
        first.gamepadMode = saved.gamepadMode !== false;
      }
      if ((saved.padLayout ?? 1) < PAD_LAYOUT) {
        // Nowy domyślny układ pada w profilach z wzoru (własne profile zostają).
        for (const p of s.controlProfiles) if (p.template !== 'custom') p.bindings.gamepad = templateBindings(p.template).gamepad;
      }
      // Identyfikatory z pierwszej wersji profili (numpad → Klawiatura 2, pad → Pad 1).
      const renamed: Record<string, string> = { numpad: 'kb2', pad: 'pad1' };
      s.controlProfile = renamed[s.controlProfile] ?? s.controlProfile;
      for (const [k, v] of Object.entries(s.playerControls)) s.playerControls[k] = renamed[v] ?? v;
      if (!s.controlProfiles.some((p) => p.id === s.controlProfile)) s.controlProfile = s.controlProfiles[0].id;
      s.keyLayout = KEY_LAYOUT;
      s.padLayout = PAD_LAYOUT;
      delete (s as { bindings?: unknown }).bindings;
      delete (s as { gamepadMode?: unknown }).gamepadMode;
      return s;
    }
  } catch {
    // brak dostępu do pamięci przeglądarki: zostają domyślne
  }
  return defaults();
}

/** Przypisania z zapisu sprzed profili, z kolejnymi zmianami domyślnych klawiszy (własne przypisania zostają). */
function migrateOldBindings(saved: { bindings?: Partial<Bindings>; keyLayout?: number }): Bindings {
  const b = normalizeBindings(saved.bindings);
  const k = b.keyboard;
  const layout = saved.keyLayout ?? 1;
  const used = (code: string) => Object.values(k).some((list) => list.includes(code));
  const same = (a: string[], c: string[]) => a.length === c.length && a.every((x) => c.includes(x));
  if (layout < 2) {
    k.ultra = k.ultra.filter((c) => c !== 'Space');
    if (!used('KeyX')) k.ultra.push('KeyX');
    if (!used('Space')) k.strumDown.push('Space');
  }
  if (k.whammy.length === 1 && k.whammy[0] === 'ShiftRight' && !used('KeyH')) k.whammy = ['KeyH'];
  if (layout < 4 && k.whammy.length === 1 && k.whammy[0] === 'KeyH') {
    k.strumDown = k.strumDown.filter((c) => c !== 'Space');
    if (!used('Space')) k.whammy = ['Space'];
    if (!used('KeyQ')) k.strumDown.push('KeyQ');
  }
  // 5: strum Spacja, whammy Q, strzałki i Enter wolne (tylko gdy strum i whammy były domyślne).
  if (same(k.whammy, ['Space']) && same(k.strumDown, ['ArrowDown', 'Enter', 'KeyQ']) && same(k.strumUp, ['ArrowUp'])) {
    k.whammy = ['KeyQ'];
    k.strumDown = ['Space'];
    k.strumUp = [];
  }
  return b;
}

/** Profil sterowania używany teraz. */
export function activeControls(s: Settings): ControlProfile {
  return s.controlProfiles.find((p) => p.id === s.controlProfile) ?? s.controlProfiles[0];
}

export function saveSettings(s: Settings): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(s));
  } catch {
    // zapis się nie udał: ustawienia działają do końca sesji
  }
}
