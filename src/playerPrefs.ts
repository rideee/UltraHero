import { SONG_SORTS, type SongSort } from './library/songSort';
/**
 * Ustawienia gracza (autor 2026-12-10, 0.2.14): profile sterowania, prędkość nut, tryb dla daltonistów,
 * automatyczne Ultra i kalibracja należą do profilu gracza i leżą w bazie serwera, więc gracz ma je na każdym
 * urządzeniu. Kalibracja jest osobno dla każdego urządzenia (zależy od głośników i monitora).
 * Przy komputerze zostają głośności, pełny ekran, język, tło, muzyka w menu i powiadomienia.
 *
 * Właściciel ustawień: id profilu gracza albo null = ta przeglądarka (gra bez serwera albo nikt nie jest
 * zalogowany). Gość przy zalogowanych graczach bierze profil sterowania któregoś z nich (decyzja autora),
 * a prędkość, daltonistów i kalibrację ma z przeglądarki.
 */
import { controlName, defaultControlProfiles, normalizeControlProfiles, type ControlProfile } from './input/controlProfiles';
import type { ProfileClient } from './profiles';
import { t } from './i18n';
import { NOTE_SPEEDS } from './scene/highway';
import { DEFAULT_HIGHWAY_SCALE, HIGHWAY_SCALES, type Settings } from './settings';

export interface PlayerPrefs {
  controlProfiles: ControlProfile[];
  noteSpeed: number;
  /** Szerokość toru w grze solo (autor 2026-12-16, 0.3.37: każdy gracz ma swoją). */
  highwayScale: number;
  colorblind: boolean;
  autoUltra: boolean;
  /** Pudło wycisza ścieżkę instrumentu (domyślnie wyłączone). */
  missMute: boolean;
  /** 2 = zapis po zmianie domyślnego wyciszania przy pudle na włączone (0.2.21). */
  missMuteV: number;
  /** Przegrana przy pustym pasku publiczności (autor 2026-12-17, 0.4.1: domyślnie włączona). */
  failOn?: boolean;
  /** 1 = zapis po 0.3.47 (tor domyślnie 0,8; starsze zapisy dostają 0,8 raz). */
  highwayScaleV?: number;
  /** Kalibracja na urządzenie: id urządzenia → ms. */
  calibration: Record<string, number>;
  /** Ostatnio wybrany profil sterowania gracza. */
  lastControls: string | null;
  /** Ulubione utwory (id), autor 2026-12-11: należą do profilu domyślnego na urządzeniu. */
  favorites: string[];
  /** Wybór utworu (autor 2026-12-16): ostatnie sortowanie / filtr i ostatnio zaznaczony utwór profilu. */
  songSort?: SongSort;
  lastSong?: string | null;
}

/** Wybór profilu sterowania: właściciel (gracz albo null = przeglądarka) i profil. */
export interface ControlChoice {
  owner: string | null;
  cp: ControlProfile;
}

const DEVICE_KEY = 'ultrahero.device';

/** Stały identyfikator tej przeglądarki (do kalibracji gracza na tym urządzeniu). */
export function deviceId(): string {
  try {
    let id = localStorage.getItem(DEVICE_KEY);
    if (!id || !/^[a-z0-9-]{4,40}$/i.test(id)) {
      id = `dev-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
      localStorage.setItem(DEVICE_KEY, id);
    }
    return id;
  } catch {
    return 'dev-local';
  }
}

/** Ustawienia gracza z serwera (albo czyste domyślne dla nowego gracza, decyzja autora). */
export function normalizePrefs(saved: unknown): PlayerPrefs {
  const s = (saved && typeof saved === 'object' ? saved : {}) as Partial<PlayerPrefs>;
  const calibration: Record<string, number> = {};
  if (s.calibration && typeof s.calibration === 'object') {
    for (const [k, v] of Object.entries(s.calibration)) if (Number.isFinite(v)) calibration[k] = Math.round(v);
  }
  return {
    controlProfiles: Array.isArray(s.controlProfiles) ? normalizeControlProfiles(s.controlProfiles) : defaultControlProfiles(),
    noteSpeed: typeof s.noteSpeed === 'number' && NOTE_SPEEDS.includes(s.noteSpeed) ? s.noteSpeed : 1.5,
    highwayScale: s.highwayScaleV === 1 && typeof s.highwayScale === 'number' && HIGHWAY_SCALES.includes(s.highwayScale) ? s.highwayScale : DEFAULT_HIGHWAY_SCALE,
    highwayScaleV: 1,
    colorblind: s.colorblind === true,
    autoUltra: s.autoUltra !== false,
    // Domyślnie włączone (autor 2026-12-10, 0.2.21); zapisy sprzed tej zmiany też dostają je włączone.
    missMute: s.missMuteV === 2 ? s.missMute !== false : true,
    missMuteV: 2,
    failOn: s.failOn !== false,
    calibration,
    lastControls: typeof s.lastControls === 'string' ? s.lastControls : null,
    favorites: Array.isArray(s.favorites) ? s.favorites.filter((f): f is string => typeof f === 'string') : [],
    ...(SONG_SORTS.includes(s.songSort as SongSort) ? { songSort: s.songSort } : {}),
    ...(typeof s.lastSong === 'string' ? { lastSong: s.lastSong } : {}),
  };
}

/** Klucz wyboru sterowania (zapamiętywany w lobby): `gracz/profil` albo samo id profilu przeglądarki. */
export function choiceKey(c: ControlChoice): string {
  return c.owner ? `${c.owner}/${c.cp.id}` : c.cp.id;
}

export class PrefsManager {
  readonly device = deviceId();
  private timers = new Map<string, ReturnType<typeof setTimeout>>();

  constructor(
    private settings: Settings,
    private profiles: ProfileClient,
    /** Zapis ustawień przeglądarki. */
    private saveLocal: () => void,
  ) {}

  /** Czy ustawienia należą teraz do graczy (serwer z profilami i ktoś zalogowany). */
  get perPlayer(): boolean {
    return this.profiles.available && this.profiles.sessions.length > 0;
  }

  /** Osoby z ustawieniami: zalogowani gracze (profil główny pierwszy) i na końcu przeglądarka (goście). */
  people(): { owner: string | null; name: string }[] {
    return [...this.profiles.sessions.map((s) => ({ owner: s.profile.id as string | null, name: s.profile.nick })), { owner: null, name: t('cp.people.browser') }];
  }

  /** Właściciel ustawień dla gracza: jego profil, a bez zalogowanych przeglądarka; gość (null) = przeglądarka. */
  owner(playerId: string | null): string | null {
    return playerId && this.profiles.session(playerId) ? playerId : null;
  }

  /** Ustawienia zalogowanego gracza (null dla przeglądarki). */
  prefs(owner: string | null): PlayerPrefs | null {
    const s = owner ? this.profiles.session(owner) : null;
    if (!s) return null;
    return (s.prefs ??= normalizePrefs(null));
  }

  /** Profile sterowania właściciela. */
  controlsOf(owner: string | null): ControlProfile[] {
    return this.prefs(owner)?.controlProfiles ?? this.settings.controlProfiles;
  }

  /**
   * Profile sterowania do wyboru dla gracza: zalogowany ma swoje; gość przy zalogowanych bierze z profili
   * graczy (decyzja autora); bez zalogowanych zostają profile przeglądarki.
   */
  choicesFor(playerId: string | null): ControlChoice[] {
    const owner = this.owner(playerId);
    if (owner) return this.controlsOf(owner).map((cp) => ({ owner, cp }));
    if (this.perPlayer) return this.profiles.sessions.flatMap((s) => this.controlsOf(s.profile.id).map((cp) => ({ owner: s.profile.id, cp })));
    return this.settings.controlProfiles.map((cp) => ({ owner: null, cp }));
  }

  /** Wybór po kluczu (`gracz/profil` albo id profilu przeglądarki). */
  resolve(key: string | null | undefined): ControlChoice | null {
    if (!key) return null;
    const slash = key.indexOf('/');
    const owner = slash > 0 ? key.slice(0, slash) : null;
    const id = slash > 0 ? key.slice(slash + 1) : key;
    if (owner && !this.profiles.session(owner)) return null;
    const cp = this.controlsOf(owner).find((c) => c.id === id);
    return cp ? { owner, cp } : null;
  }

  /** Ostatni profil sterowania gracza (albo pierwszy z jego listy). */
  lastChoice(playerId: string | null): ControlChoice {
    const choices = this.choicesFor(playerId);
    const owner = this.owner(playerId);
    const want = owner ? this.prefs(owner)!.lastControls : this.settings.playerControls[playerId ?? '_'] ?? this.settings.controlProfile;
    const key = owner ? `${owner}/${want}` : want;
    return choices.find((c) => choiceKey(c) === key) ?? choices.find((c) => c.cp.id === want) ?? choices[0];
  }

  /** Profil sterowania usunięty: zapomnij go jako ostatni wybór. */
  forget(owner: string | null, id: string): void {
    const p = this.prefs(owner);
    if (p) {
      if (p.lastControls === id) p.lastControls = null;
      return;
    }
    if (this.settings.controlProfile === id) this.settings.controlProfile = this.settings.controlProfiles[0].id;
    for (const [k, v] of Object.entries(this.settings.playerControls)) if (v === id) delete this.settings.playerControls[k];
  }

  /** Zapamiętuje wybór sterowania gracza. */
  remember(playerId: string | null, c: ControlChoice): void {
    const owner = this.owner(playerId);
    if (owner && c.owner === owner) {
      this.prefs(owner)!.lastControls = c.cp.id;
      this.save(owner);
    } else if (!owner) {
      if (!c.owner) this.settings.controlProfile = c.cp.id;
      this.settings.playerControls[playerId ?? '_'] = choiceKey(c);
      this.saveLocal();
    }
  }

  /** Nazwa profilu sterowania; profil innego gracza (wybór gościa) z jego nickiem. */
  label(c: ControlChoice, forPlayer: string | null = null): string {
    const name = controlName(c.cp, this.controlsOf(c.owner));
    if (!c.owner || c.owner === this.owner(forPlayer)) return name;
    return `${this.profiles.session(c.owner)?.profile.nick ?? '?'}: ${name}`;
  }

  // --- Ustawienia gry gracza ---

  noteSpeed(owner: string | null): number {
    const v = this.prefs(owner)?.noteSpeed ?? this.settings.noteSpeed;
    return NOTE_SPEEDS.includes(v) ? v : 1.5;
  }

  highwayScale(owner: string | null): number {
    const v = this.prefs(owner)?.highwayScale ?? this.settings.highwayScale;
    return HIGHWAY_SCALES.includes(v) ? v : DEFAULT_HIGHWAY_SCALE;
  }

  colorblind(owner: string | null): boolean {
    return this.prefs(owner)?.colorblind ?? this.settings.colorblind;
  }

  autoUltra(owner: string | null): boolean {
    return this.prefs(owner)?.autoUltra ?? this.settings.autoUltra;
  }

  missMute(owner: string | null): boolean {
    return this.prefs(owner)?.missMute ?? this.settings.missMute;
  }

  /** Czy gracz może przegrać (pasek publiczności); wiersz PRZEGRANA w „Kto gra?”. */
  failOn(owner: string | null): boolean {
    return this.prefs(owner)?.failOn ?? this.settings.failOn;
  }
  setFailOn(owner: string | null, on: boolean): void {
    const p = this.prefs(owner);
    if (p) p.failOn = on;
    else this.settings.failOn = on;
    this.save(owner);
  }

  /** Kalibracja gracza na tym urządzeniu; bez własnej ta z przeglądarki. */
  calibration(owner: string | null): number {
    return this.prefs(owner)?.calibration[this.device] ?? this.settings.calibrationMs;
  }

  setCalibration(owner: string | null, ms: number): void {
    const p = this.prefs(owner);
    if (p) {
      p.calibration[this.device] = ms;
      this.save(owner);
    } else {
      this.settings.calibrationMs = ms;
      this.saveLocal();
    }
  }

  /** Sortowanie / filtr listy utworów właściciela (profil domyślny albo przeglądarka). */
  songSort(owner: string | null): SongSort {
    return this.prefs(owner)?.songSort ?? this.settings.songSort;
  }
  setSongSort(owner: string | null, sort: SongSort): void {
    const p = this.prefs(owner);
    if (p) {
      if (p.songSort === sort) return;
      p.songSort = sort;
      this.save(owner);
    } else {
      this.settings.songSort = sort;
      this.saveLocal();
    }
  }
  /** Ostatnio zaznaczony utwór właściciela (wybór utworu zaczyna od niego). */
  lastSong(owner: string | null): string | null {
    const p = this.prefs(owner);
    return p ? (p.lastSong ?? this.settings.lastSong) : this.settings.lastSong;
  }
  setLastSong(owner: string | null, id: string): void {
    const p = this.prefs(owner);
    if (p) {
      if (p.lastSong === id) return;
      p.lastSong = id;
      this.save(owner);
    } else if (this.settings.lastSong !== id) {
      this.settings.lastSong = id;
      this.saveLocal();
    }
  }

  /** Ulubione utwory właściciela (profil domyślny na urządzeniu albo przeglądarka). */
  favorites(owner: string | null): Set<string> {
    return new Set(this.prefs(owner)?.favorites ?? this.settings.favorites);
  }

  /** Dodaje albo zdejmuje gwiazdkę; zwraca nowy stan. */
  toggleFavorite(owner: string | null, id: string): boolean {
    const p = this.prefs(owner);
    const list = p ? p.favorites : this.settings.favorites;
    const i = list.indexOf(id);
    if (i >= 0) list.splice(i, 1);
    else list.push(id);
    this.save(owner);
    return i < 0;
  }

  /** Zapis ustawień właściciela: gracz na serwer (z małym opóźnieniem, zmiany idą seriami), przeglądarka lokalnie. */
  save(owner: string | null): void {
    if (!owner || !this.profiles.session(owner)) return this.saveLocal();
    clearTimeout(this.timers.get(owner));
    this.timers.set(
      owner,
      globalThis.setTimeout(() => {
        this.timers.delete(owner);
        const p = this.prefs(owner);
        if (p) void this.profiles.savePrefs(owner, p).catch(() => undefined);
      }, 400),
    );
  }
}
