import { cleanBand, type Band } from './bandLogo';
import { cleanLessons, type LessonMarks } from './game/lessons';
import { cleanGhostChoice, type GhostChoice } from './game/ghost';
import { SONG_SORTS, type SongSort } from './library/songSort';
/**
 * Ustawienia gracza (autor 2026-12-10, 0.2.14): profile sterowania, prędkość nut, tryb dla daltonistów,
 * automatyczne Ultra i kalibracja należą do profilu gracza i leżą w bazie serwera, więc gracz ma je na każdym
 * urządzeniu. Kalibracja jest osobno dla każdego urządzenia (zależy od głośników i monitora).
 * Przy komputerze zostają głośności, pełny ekran, język, muzyka w menu i powiadomienia.
 *
 * Właściciel ustawień: id profilu gracza albo null = ta przeglądarka (gra bez serwera albo nikt nie jest
 * zalogowany). Gość przy zalogowanych graczach bierze profil sterowania któregoś z nich (decyzja autora),
 * a prędkość, daltonistów i kalibrację ma z przeglądarki.
 */
import { controlName, defaultControlProfiles, normalizeControlProfiles, type ControlProfile } from './input/controlProfiles';
import type { ProfileClient } from './profiles';
import { t } from './i18n';
import { cleanMods, type Mods } from './game/modifiers';
import { cleanRuleset, type RulesetId } from './game/ruleset';
import { NOTE_SPEEDS } from './scene/highway';
import { BACKGROUNDS, DEFAULT_BACKGROUND, type Background, DEFAULT_ANGLE, DEFAULT_HIGHWAY_SCALE, HIGHWAY_SCALES, TRACK_ANGLES, TRACK_LENGTHS, type Settings } from './settings';

export interface PlayerPrefs {
  controlProfiles: ControlProfile[];
  noteSpeed: number;
  /** Szerokość toru w grze solo (autor 2026-12-16, 0.3.37: każdy gracz ma swoją). */
  background: Background;
  highwayScale: number;
  /** Kąt i długość toru. */
  trackAngle: number;
  trackLength: number;
  colorblind: boolean;
  autoUltra: boolean;
  /** Pudło wycisza ścieżkę instrumentu (domyślnie wyłączone). */
  missMute: boolean;
  /** 2 = zapis po zmianie domyślnego wyciszania przy pudle na włączone (0.2.21). */
  missMuteV: number;
  /** Dźwięk pudła (autor 2026-12-17, 0.4.14: ustawienie gracza; domyślnie włączony). */
  missSound?: boolean;
  /** Przegrana przy pustym pasku publiczności (autor 2026-12-17, 0.4.1: domyślnie włączona). */
  failOn?: boolean;
  /** Modyfikatory (autor 2026-12-17, 0.4.21: wiersz MODYFIKATORY w „Kto gra?”, osobne wyniki). */
  mods?: Mods;
  /** Zestaw zasad trafień (0.6.7): dla każdego Klasyczny, dopóki sam nie zmieni (autor 2026-12-25). */
  rules?: RulesetId;
  /** Gra powiedziała już o nowych zasadach. */
  rulesSeen?: boolean;
  /** Cele utworu (0.6.21), domyślnie włączone. */
  goals?: boolean;
  /** Szkoła gitary: zaliczone tempa lekcji. */
  lessons?: LessonMarks;
  /** Zespół gracza: nazwa, znak i kolor (0.6.22). */
  band?: Band;
  /** Lustro: tor odwrócony; opcja gracza, wyniki w zwykłych tabelach (nie daje przewagi). */
  mirror?: boolean;
  /** Rywal w pojedynku z duchem (0.4.27): brak, mój rekord, rekord tabeli albo gracz (`nick:…`). */
  ghost?: GhostChoice;
  /** 1 = zapis po 0.3.47 (tor domyślnie 0,8; starsze zapisy dostają 0,8 raz). */
  highwayScaleV?: number;
  /** Kalibracja na urządzenie: id urządzenia → ms (do 0.4.12; od 0.4.13 tylko do przeniesienia w zestawy). */
  calibration: Record<string, number>;
  /** Zestawy sprzętu (autor 2026-12-17, 0.4.13): kalibracja dźwięku i obrazu dla miejsca gry. */
  calibSets?: CalibSet[];
  /** Aktywny zestaw na każdym urządzeniu: id urządzenia → id zestawu. */
  calibActive?: Record<string, string>;
  /** Ostatnio wybrany profil sterowania gracza. */
  lastControls: string | null;
  /** Ulubione utwory (id), autor 2026-12-11: należą do profilu domyślnego na urządzeniu. */
  favorites: string[];
  /** Wybór utworu (autor 2026-12-16): ostatnie sortowanie / filtr i ostatnio zaznaczony utwór profilu. */
  songSort?: SongSort;
  lastSong?: string | null;
  /** Ostatnio wybrana partia i poziom (gra solo i wieloosobowa; kampania ma swoje). */
  lastPart?: { instrument: string; difficulty: string };
}

/** Zestaw sprzętu: nazwa (np. „Salon – głośniki”) i obie kalibracje w ms. */
export interface CalibSet {
  id: string;
  name: string;
  audio: number;
  video: number;
}

/** Najwięcej zestawów na gracza (serwer pilnuje tego samego). */
export const MAX_CALIB_SETS = 12;

const clampMs = (v: unknown, def = 0): number => (Number.isFinite(v) ? Math.max(-300, Math.min(300, Math.round(v as number))) : def);

/** Poprawne zestawy z zapisu (gra i serwer przyjmują tylko takie). */
export function normalizeCalibSets(v: unknown): CalibSet[] {
  if (!Array.isArray(v)) return [];
  const out: CalibSet[] = [];
  for (const x of v) {
    if (!x || typeof x !== 'object') continue;
    const o = x as Partial<CalibSet>;
    if (typeof o.id !== 'string' || !/^[a-z0-9-]{1,40}$/i.test(o.id) || out.some((c) => c.id === o.id)) continue;
    const name = typeof o.name === 'string' ? o.name.trim().slice(0, 24) : '';
    out.push({ id: o.id, name: name || '?', audio: clampMs(o.audio), video: clampMs(o.video) });
    if (out.length >= MAX_CALIB_SETS) break;
  }
  return out;
}

function newSetId(): string {
  return `c${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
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
    background: s.background && BACKGROUNDS.includes(s.background) ? s.background : DEFAULT_BACKGROUND,
    highwayScale: s.highwayScaleV === 1 && typeof s.highwayScale === 'number' && HIGHWAY_SCALES.includes(s.highwayScale) ? s.highwayScale : DEFAULT_HIGHWAY_SCALE,
    highwayScaleV: 1,
    trackAngle: TRACK_ANGLES.includes(s.trackAngle as number) ? s.trackAngle! : DEFAULT_ANGLE,
    trackLength: TRACK_LENGTHS.includes(s.trackLength as number) ? s.trackLength! : 1,
    colorblind: s.colorblind === true,
    autoUltra: s.autoUltra !== false,
    // Domyślnie włączone (autor 2026-12-10, 0.2.21); zapisy sprzed tej zmiany też dostają je włączone.
    missMute: s.missMuteV === 2 ? s.missMute !== false : true,
    missMuteV: 2,
    missSound: s.missSound !== false,
    failOn: s.failOn !== false,
    mods: cleanMods(s.mods),
    rules: cleanRuleset(s.rules),
    ...(s.rulesSeen === true ? { rulesSeen: true } : {}),
    mirror: s.mirror === true,
    ...(s.goals === false ? { goals: false } : {}),
    lessons: cleanLessons(s.lessons),
    band: cleanBand(s.band),
    ghost: cleanGhostChoice(s.ghost),
    calibration,
    calibSets: normalizeCalibSets(s.calibSets),
    calibActive: s.calibActive && typeof s.calibActive === 'object' ? Object.fromEntries(Object.entries(s.calibActive).filter(([k, v]) => typeof v === 'string' && /^[a-z0-9-]{1,40}$/i.test(k))) : {},
    lastControls: typeof s.lastControls === 'string' ? s.lastControls : null,
    favorites: Array.isArray(s.favorites) ? s.favorites.filter((f): f is string => typeof f === 'string') : [],
    ...(SONG_SORTS.includes(s.songSort as SongSort) ? { songSort: s.songSort } : {}),
    ...(typeof s.lastSong === 'string' ? { lastSong: s.lastSong } : {}),
    ...(typeof s.lastPart?.instrument === 'string' && typeof s.lastPart.difficulty === 'string' ? { lastPart: { instrument: s.lastPart.instrument, difficulty: s.lastPart.difficulty } } : {}),
  };
}

/** Klucz wyboru sterowania (zapamiętywany w lobby): `gracz/profil` albo samo id profilu przeglądarki. */
export function choiceKey(c: ControlChoice): string {
  return c.owner ? `${c.owner}/${c.cp.id}` : c.cp.id;
}

export class PrefsManager {
  readonly device = deviceId();
  private localSetsChecked = false;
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

  trackAngle(owner: string | null): number {
    return this.prefs(owner)?.trackAngle ?? this.settings.trackAngle;
  }
  trackLength(owner: string | null): number {
    return this.prefs(owner)?.trackLength ?? this.settings.trackLength;
  }

  /** Ostatnia partia i poziom wybrane przez gracza; bez zapisu z tej przeglądarki. */
  lastPart(owner: string | null): { instrument: string; difficulty: string } {
    return this.prefs(owner)?.lastPart ?? { instrument: this.settings.lastInstrument, difficulty: this.settings.lastDifficulty };
  }
  setLastPart(owner: string | null, part: { instrument: string; difficulty: string }): void {
    const { instrument, difficulty } = part;
    const p = this.prefs(owner);
    if (p) p.lastPart = { instrument, difficulty };
    else {
      this.settings.lastInstrument = instrument;
      this.settings.lastDifficulty = difficulty;
    }
    this.save(owner);
  }

  colorblind(owner: string | null): boolean {
    return this.prefs(owner)?.colorblind ?? this.settings.colorblind;
  }

  autoUltra(owner: string | null): boolean {
    return this.prefs(owner)?.autoUltra ?? this.settings.autoUltra;
  }

  /** Dźwięk pudła gracza; bez gracza z przeglądarki. */
  missSound(owner: string | null): boolean {
    return this.prefs(owner)?.missSound ?? this.settings.missSound;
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

  /** Modyfikatory gracza; bez gracza z przeglądarki. */
  mods(owner: string | null): Mods {
    return cleanMods(this.prefs(owner)?.mods ?? this.settings.mods);
  }
  setMods(owner: string | null, m: Mods): void {
    const p = this.prefs(owner);
    if (p) p.mods = cleanMods(m);
    else this.settings.mods = cleanMods(m);
    this.save(owner);
  }

  /** Zestaw zasad trafień gracza; bez gracza z przeglądarki. */
  rules(owner: string | null): RulesetId {
    return cleanRuleset(this.prefs(owner)?.rules ?? this.settings.rules);
  }
  setRules(owner: string | null, id: RulesetId): void {
    const p = this.prefs(owner);
    if (p) p.rules = id;
    else this.settings.rules = id;
    this.save(owner);
  }
  rulesSeen(owner: string | null): boolean {
    const p = this.prefs(owner);
    return p ? p.rulesSeen === true : this.settings.rulesSeen;
  }
  setRulesSeen(owner: string | null): void {
    const p = this.prefs(owner);
    if (p) p.rulesSeen = true;
    else this.settings.rulesSeen = true;
    this.save(owner);
  }

  /** Lustro (tor odwrócony). */
  goals(owner: string | null): boolean {
    return (this.prefs(owner)?.goals ?? this.settings.goals) !== false;
  }
  setGoals(owner: string | null, on: boolean): void {
    const p = this.prefs(owner) ?? this.settings;
    p.goals = on;
    if (this.prefs(owner)) this.save(owner);
    else this.saveLocal();
  }
  band(owner: string | null): Band | undefined {
    return this.prefs(owner)?.band;
  }
  setBand(owner: string | null, band: Band | undefined): void {
    const p = this.prefs(owner);
    if (!p) return;
    p.band = band;
    this.save(owner);
  }
  lessons(owner: string | null): LessonMarks {
    return cleanLessons((this.prefs(owner) ?? this.settings).lessons);
  }
  setLessons(owner: string | null, l: LessonMarks): void {
    (this.prefs(owner) ?? this.settings).lessons = l;
    if (this.prefs(owner)) this.save(owner);
    else this.saveLocal();
  }
  mirror(owner: string | null): boolean {
    return this.prefs(owner)?.mirror ?? this.settings.mirror === true;
  }
  setMirror(owner: string | null, on: boolean): void {
    const p = this.prefs(owner);
    if (p) p.mirror = on;
    else this.settings.mirror = on;
    this.save(owner);
  }

  /** Rywal (pojedynek z duchem, 0.4.27); wiersz RYWAL w „Kto gra?”. */
  ghost(owner: string | null): GhostChoice {
    return cleanGhostChoice(this.prefs(owner)?.ghost ?? this.settings.ghost);
  }
  setGhost(owner: string | null, g: GhostChoice): void {
    const p = this.prefs(owner);
    if (p) p.ghost = g;
    else this.settings.ghost = g;
    this.save(owner);
  }

  // --- Zestawy sprzętu (autor 2026-12-17, 0.4.13) ---------------------------------------------------
  // Gracz gra na różnym sprzęcie (salon z telewizorem, biurko w słuchawkach), więc kalibracje dźwięku i obrazu
  // leżą w nazwanych zestawach w jego profilu; każde urządzenie pamięta swój aktywny zestaw. Bez gracza
  // zestawy ma przeglądarka (`settings.calibSets`, aktywny `settings.calibSet`).

  /** Zestawy właściciela; pierwszy raz powstaje zestaw z dotychczasowych kalibracji. */
  calibSets(owner: string | null): CalibSet[] {
    const p = this.prefs(owner);
    if (p) {
      p.calibSets ??= [];
      p.calibActive ??= {};
      const old = p.calibration[this.device];
      if (!p.calibSets.length || (!p.calibActive[this.device] && old !== undefined)) {
        // Zapis sprzed zestawów: kalibracja dźwięku tego urządzenia i obraz z przeglądarki.
        const set: CalibSet = { id: newSetId(), name: t('cal.setN', { n: p.calibSets.length + 1 }), audio: clampMs(old ?? this.settings.calibrationMs), video: clampMs(this.settings.videoOffset) };
        p.calibSets.push(set);
        p.calibActive[this.device] = set.id;
        delete p.calibration[this.device];
        this.save(owner);
      }
      return p.calibSets;
    }
    const s = this.settings;
    // Zapis z przeglądarki porządkujemy raz (potem zmieniamy tę samą tablicę).
    if (!this.localSetsChecked || !Array.isArray(s.calibSets)) {
      s.calibSets = normalizeCalibSets(s.calibSets);
      this.localSetsChecked = true;
    }
    if (!s.calibSets.length) {
      s.calibSets.push({ id: newSetId(), name: t('cal.setN', { n: 1 }), audio: clampMs(s.calibrationMs), video: clampMs(s.videoOffset) });
      s.calibSet = s.calibSets[0].id;
      this.saveLocal();
    }
    return s.calibSets;
  }

  /** Aktywny zestaw właściciela na tym urządzeniu. */
  calibSet(owner: string | null): CalibSet {
    const sets = this.calibSets(owner);
    const p = this.prefs(owner);
    const id = p ? p.calibActive?.[this.device] : this.settings.calibSet;
    return sets.find((c) => c.id === id) ?? sets[0];
  }

  selectCalibSet(owner: string | null, id: string): void {
    if (!this.calibSets(owner).some((c) => c.id === id)) return;
    const p = this.prefs(owner);
    if (p) (p.calibActive ??= {})[this.device] = id;
    else this.settings.calibSet = id;
    this.saveCalib(owner);
  }

  /** Nowy zestaw z wartościami aktywnego (potem zwykle kalibratory); staje się aktywny. */
  addCalibSet(owner: string | null, name: string): CalibSet | null {
    const sets = this.calibSets(owner);
    if (sets.length >= MAX_CALIB_SETS) return null;
    const cur = this.calibSet(owner);
    const set: CalibSet = { id: newSetId(), name: name.trim().slice(0, 24) || t('cal.setN', { n: sets.length + 1 }), audio: cur.audio, video: cur.video };
    sets.push(set);
    this.selectCalibSet(owner, set.id);
    return set;
  }

  renameCalibSet(owner: string | null, id: string, name: string): void {
    const set = this.calibSets(owner).find((c) => c.id === id);
    if (!set || !name.trim()) return;
    set.name = name.trim().slice(0, 24);
    this.saveCalib(owner);
  }

  /** Usuwa zestaw (ostatni zostaje); urządzenia z nim jako aktywnym przechodzą na pierwszy. */
  deleteCalibSet(owner: string | null, id: string): boolean {
    const sets = this.calibSets(owner);
    const i = sets.findIndex((c) => c.id === id);
    if (i < 0 || sets.length <= 1) return false;
    sets.splice(i, 1);
    const p = this.prefs(owner);
    if (p) {
      for (const [dev, a] of Object.entries(p.calibActive ?? {})) if (a === id) delete p.calibActive![dev];
    } else if (this.settings.calibSet === id) this.settings.calibSet = sets[0].id;
    this.saveCalib(owner);
    return true;
  }

  private saveCalib(owner: string | null): void {
    if (this.prefs(owner)) this.save(owner);
    else this.saveLocal();
  }

  /** Kalibracja dźwięku gracza: z aktywnego zestawu na tym urządzeniu. */
  calibration(owner: string | null): number {
    return this.calibSet(owner).audio;
  }

  setCalibration(owner: string | null, ms: number): void {
    this.calibSet(owner).audio = clampMs(ms);
    this.saveCalib(owner);
  }

  /** Kalibracja obrazu gracza (od 0.4.13 w zestawie, wcześniej tylko przy przeglądarce). */
  videoOffset(owner: string | null): number {
    return this.calibSet(owner).video;
  }

  setVideoOffset(owner: string | null, ms: number): void {
    this.calibSet(owner).video = clampMs(ms);
    this.saveCalib(owner);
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
