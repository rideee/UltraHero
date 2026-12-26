import { MIX_PARTS } from '../audio/stemMix';
import { RULESETS } from '../game/ruleset';
import { LANGUAGES, t, type TKey } from '../i18n';
import { BACKGROUNDS, CURVES, FPS_PLACES, SCENE_RATES, SCENES_HERE, HIGHWAY_SCALES, TRACK_ANGLES, TRACK_LENGTHS, backgroundHere, defaultSettings, graphicsOf, highwayScaleLabel, useLevel, type Settings } from '../settings';
import { CROWD_SIZES, qualityOf, SMOOTHINGS, STAGE_LIGHTS, type Quality } from '../render/quality';
import { limits, MIN_LIMIT, SCENE_DETAILS, stepLimit } from '../render/pace';
import { frameText, savedFrames } from '../render/frameLog';
import { NOTE_SPEEDS } from '../scene/highway';
import { GAME_ACTIONS, keyLabel, padLabel, type GameAction, type InputManager } from '../input/input';
import {
  controlName,
  defaultControlProfiles,
  fretSummary,
  MAX_CONTROL_PROFILES,
  guitarProfileName,
  MIN_CONTROL_PROFILES,
  NAME_MAX,
  newControlProfile,
  templateBindings,
  TILTS,
  toggleBinding,
  type ControlProfile,
} from '../input/controlProfiles';
import { esc, Screen, type Nav } from './screens';
import { allGamepads, desktopRaw } from '../input/desktopPads';
import { hidAvailable, hidRaw, requestHidGuitar } from '../input/hidGuitars';
import { guitarOf, isGuitarId } from '../input/knownGuitars';
import { profileDevice } from '../game/playStyle';
import { applyWizard, detectInput, isAtRest, restOf, WIZARD_STEPS, type PadRest } from '../input/guitarWizard';
import { fullscreenSupported, isFullscreen, onFullscreenChange, setFullscreen } from '../fullscreen';
import { MAX_CALIB_SETS, type PrefsManager } from '../playerPrefs';
import { desktopBridge } from '../library/server';

/** Ustawienia gry (makieta `ustawienia`): ↑ ↓ wybór, ← → zmiana, Enter otwiera, Del przywraca domyślne. */

/** Ustawienia będące listą klawiszy (globalna głośność, ulubiony utwór). */
const KEY_LIST_SETTINGS = ['volumeUpKeys', 'volumeDownKeys', 'favoriteKeys'] as const;
type KeyListSetting = (typeof KEY_LIST_SETTINGS)[number];

export interface SettingsActions {
  /** Ustawienia się zmieniły: zastosuj i zapisz. */
  changed(): void;
  /** Kalibracja automatyczna dla właściciela ustawień (gracz albo null = przeglądarka). */
  calibrate(owner: string | null): void;
  /** Kalibracja obrazu (autor 2026-12-16). */
  calibrateVideo(owner: string | null): void;
  controls(): void;
  /** Czeka na jeden klawisz (code null = przycisk pada); done null przerywa czekanie. */
  captureKey(done: ((code: string | null) => void) | null): void;
  back(): void;
  /** Uruchamia test wydajności; null, gdy teraz się nie da (pauza w utworze). */
  test(): (() => void) | null;
  /** Zmierzone odświeżanie monitora (Hz). */
  refreshRate(): number;
  sfx(kind: 'move' | 'confirm' | 'back' | 'error'): void;
}

interface Row {
  label: TKey;
  desc: TKey;
  /** Ustawienie gracza (0.2.14): zmienia ustawienia osoby z wiersza GRACZ. */
  player?: boolean;
  /** Wiersz widoczny tylko czasem (np. GRACZ przy zalogowanych). */
  visible?(): boolean;
  value(): string;
  adjust?(step: number): void;
  open?(): void;
  /** Wiersz z listą wartości: Enter pokazuje je wszystkie (autor 2026-12-17, wygląd jak menu sortowania). */
  list?(): { labels: string[]; cur: number; apply(i: number): void };
  /** Kliknięcie w sam środek wartości też otwiera listę (brzegi zmieniają o krok). */
  clickList?: boolean;
  /** Wartości do wstawienia w opis. */
  vars?(): Record<string, string | number>;
  /** Wiersz otwiera kalibrator (inna podpowiedź i przycisk). */
  calibrator?: boolean;
  /** Del na pozycji otwartej listy (np. usunięcie zestawu sprzętu) i podpowiedź listy. */
  pickDel?(i: number): boolean;
  pickHint?: TKey;
  reset(): void;
}

/** Głośność: pasek w okienku i procent (0.4.11, styl „Kto gra?”). */
function bar(v: number): string {
  const p = Math.round(v * 100);
  return `<span class="set-meter"><i style="width:${p}%"></i></span><span class="set-pct">${p}%</span>`;
}

/** Wybór z listy: w okienku tylko bieżąca wartość (← → zmienia), jak w „Kto gra?” i lobby. */
function choice<T>(_options: T[], current: T, label: (o: T) => string): string {
  return esc(label(current));
}

/** Włączone / wyłączone: ✔ albo ✖ i napis. */
function onOff(on: boolean): string {
  return `<span class="set-tick${on ? ' on' : ''}">${on ? '✔' : '✖'}</span>${esc(t(on ? 'set.on' : 'set.off'))}`;
}

/** Przycisk w okienku (AUTO, OTWÓRZ). */
function btn(text: string): string {
  return `<span class="set-btn">${esc(text)}</span>`;
}

/** Lista klawiszy po nazwach; pusta = kreska. */
function keyList(codes: string[]): string {
  return codes.length ? codes.map((c) => `<span class="set-key">${esc(keyLabel(c))}</span>`).join(' ') : '—';
}

/** Zakładki (autor 2026-12-23, 0.5.73): lista była za długa. Co nie jest obrazem, należy do gry. */
const TABS = ['game', 'sound', 'picture'] as const;
const SOUND = new Set<TKey>(['set.master', 'set.music', 'set.evenVolume', 'set.sfx', 'set.missMute', 'set.missSound', 'set.volUp', 'set.volDown', ...MIX_PARTS.map((p): TKey => `set.mix.${p}`)]);
const PICTURE = new Set<TKey>([
  'set.fullscreen', 'set.background', 'set.quality', 'set.test', 'set.scene', 'set.crowd', 'set.dancers', 'set.backShots', 'set.stageLights',
  'set.smoothing', 'set.models3D', 'set.curve', 'set.detail', 'set.half', 'set.limit', 'set.fps', 'set.fpsPlace', 'set.frames', 'set.videoBg', 'set.calm',
]);
const tabOf = (label: TKey): (typeof TABS)[number] => (PICTURE.has(label) ? 'picture' : SOUND.has(label) ? 'sound' : 'game');

/** Aplikacja ma numer z portalu Discorda; pytana raz, bo odpowiedź czeka na jej główny proces. */
const discordHere = desktopBridge()?.discordAvailable?.() === true;

const rateText = (v: number): string => (v > 0 ? t('set.half.max', { n: v }) : t(v === -2 ? 'set.half.two' : v ? 'set.half.all' : 'set.half.auto'));

export class SettingsScreen extends Screen {
  private tab: (typeof TABS)[number] = 'game';
  /** Pierwszy wiersz to zakładki, więc zaczynamy od drugiego. */
  private selected = 1;
  /** Otwarta lista wartości (indeks podświetlonej pozycji) albo null. */
  private pick: number | null = null;
  /** Wpisywanie nazwy zestawu sprzętu: nowy albo zmiana nazwy aktywnego. */
  private nameEdit: 'new' | 'rename' | null = null;
  private allRows: Row[];
  /** Czyje ustawienia gry zmieniamy (gracz albo null = przeglądarka / goście). */
  private owner: string | null = null;
  /** Osoba wybrana w tej wizycie w ustawieniach (powrót ze sterowania jej nie zmienia). */
  private ownerSet = false;
  /** Wiersz klawiszy głośności czekający na klawisz. */
  private waiting: number | null = null;
  /** Wpisywanie adresu serwera gry (aplikacja na komputer): komunikat pod polem albo null = zamknięte. */
  private serverEdit: { note: string; busy: boolean; draft?: string } | null = null;

  /** Raporty klatek trafiły już do schowka. */
  private framesCopied = false;
  /** Wpisywanie własnego limitu klatek. */
  private limitEdit = false;
  /** Limit na tym monitorze; równy jego odświeżaniu albo wyższy nic nie ogranicza. */
  private limitNow = () => (this.settings.frameLimit < this.actions.refreshRate() ? this.settings.frameLimit : 0);
  private limitText = (v: number) => (v ? `${v} FPS` : t('set.limit.monitor', { hz: this.actions.refreshRate() }));

  constructor(
    parent: HTMLElement,
    private settings: Settings,
    private actions: SettingsActions,
    private prefs: PrefsManager,
  ) {
    super(parent, 'settings');
    this.repeatAdjust = true;
    const s = settings;
    const d = defaultSettings();
    // Ustawienia gracza wybranego w wierszu GRACZ albo przeglądarki (te same nazwy pól).
    const sceneHere = () => desktopBridge()?.getScene?.() ?? s.scene;
    const setSceneHere = (v: Settings['scene']) => {
      s.scene = v;
      void desktopBridge()?.setScene?.(v);
    };
    const g = (): { background: Settings['background']; noteSpeed: number; highwayScale: number; trackAngle: number; trackLength: number; colorblind: boolean; autoUltra: boolean; missMute: boolean } => prefs.prefs(this.owner) ?? s;
    const calib = () => prefs.calibration(this.owner);
    const clamp = (v: number) => Math.round(Math.max(0, Math.min(1, v)) * 20) / 20;
    const cycle = <T>(list: T[], cur: T, step: number) => list[(list.indexOf(cur) + step + list.length) % list.length];
    const QUALITIES: Quality[] = ['auto', 'high', 'medium', 'low'];
    const setQuality = (q: Quality) => {
      s.quality = q;
      s.tested = '';
      if (q !== 'own') setSceneHere(useLevel(s, q === 'auto' ? 'high' : q, sceneHere()));
    };
    const qualityText = (q: Quality) => (q === 'auto' ? t('set.quality.autoNow', { level: t(s.tested ? `set.quality.${s.tested}` : 'set.quality.later') }) : t(`set.quality.${q}`));
    const own = (change: () => void) => {
      change();
      s.quality = qualityOf(graphicsOf(s), s.scene);
    };
    const concert = () => backgroundHere(g().background, sceneHere()) === 'underground';
    this.allRows = [
      {
        label: 'set.tabs',
        desc: 'set.desc.tabs',
        value: () => '',
        adjust: (st) => (this.tab = cycle([...TABS], this.tab, st)),
        reset: () => undefined,
      },
      {
        label: 'set.owner',
        desc: 'set.desc.owner',
        visible: () => prefs.perPlayer,
        value: () => esc(this.ownerName()),
        adjust: (st) => {
          const people = prefs.people();
          const i = Math.max(0, people.findIndex((x) => x.owner === this.owner));
          this.owner = people[(i + st + people.length) % people.length].owner;
        },
        list: () => {
          const people = prefs.people();
          return {
            labels: people.map((x) => x.name),
            cur: Math.max(0, people.findIndex((x) => x.owner === this.owner)),
            apply: (i) => (this.owner = people[i].owner),
          };
        },
        reset: () => (this.owner = prefs.people()[0].owner),
      },
      {
        label: 'set.controls',
        desc: 'set.desc.controls',
        value: () => btn(t('set.controls.value')),
        open: () => actions.controls(),
        reset: () => {
          // Del przy STEROWANIU przywraca domyślne profile osoby z wiersza GRACZ.
          const p = prefs.prefs(this.owner);
          if (p) p.controlProfiles = defaultControlProfiles();
          else s.controlProfiles = defaultControlProfiles();
        },
        player: true,
      },
      {
        label: 'set.calibSet',
        desc: 'set.desc.calibSet',
        player: true,
        value: () => esc(prefs.calibSet(this.owner).name),
        adjust: (st) => {
          const sets = prefs.calibSets(this.owner);
          const i = sets.indexOf(prefs.calibSet(this.owner));
          prefs.selectCalibSet(this.owner, sets[(i + st + sets.length) % sets.length].id);
        },
        list: () => {
          const sets = prefs.calibSets(this.owner);
          const full = sets.length >= MAX_CALIB_SETS;
          return {
            labels: [...sets.map((c) => `${c.name}  ·  ${c.audio} / ${c.video} ms`), ...(full ? [] : [t('cal.new')]), t('cal.rename')],
            cur: sets.indexOf(prefs.calibSet(this.owner)),
            apply: (i) => {
              if (i < sets.length) return prefs.selectCalibSet(this.owner, sets[i].id);
              if (!full && i === sets.length) return this.openNameEdit('new');
              this.openNameEdit('rename');
            },
          };
        },
        pickDel: (i) => {
          const sets = prefs.calibSets(this.owner);
          return i < sets.length && prefs.deleteCalibSet(this.owner, sets[i].id);
        },
        pickHint: 'cal.pickHint',
        reset: () => {},
      },
      {
        label: 'set.calibration',
        desc: 'set.desc.calibration',
        player: true,
        calibrator: true,
        value: () => `<span class="set-calv">${calib()} ms</span>${btn(t('set.calibrator'))}`,
        adjust: (st) => prefs.setCalibration(this.owner, Math.max(-300, Math.min(300, calib() + st))),
        open: () => actions.calibrate(this.owner),
        reset: () => prefs.setCalibration(this.owner, d.calibrationMs),
      },
      {
        label: 'set.video',
        desc: 'set.desc.video',
        player: true,
        calibrator: true,
        value: () => `<span class="set-calv">${prefs.videoOffset(this.owner)} ms</span>${btn(t('set.calibrator'))}`,
        adjust: (st) => prefs.setVideoOffset(this.owner, prefs.videoOffset(this.owner) + st),
        open: () => actions.calibrateVideo(this.owner),
        reset: () => prefs.setVideoOffset(this.owner, d.videoOffset),
      },
      {
        label: 'set.master',
        desc: 'set.desc.master',
        value: () => bar(s.masterVolume),
        adjust: (st) => {
          s.masterVolume = clamp(s.masterVolume + st * 0.1);
          if (s.masterVolume > 0) s.muted = false;
        },
        reset: () => (s.masterVolume = d.masterVolume),
      },
      {
        label: 'set.music',
        desc: 'set.desc.music',
        value: () => bar(s.musicVolume),
        adjust: (st) => {
          s.musicVolume = clamp(s.musicVolume + st * 0.1);
          if (s.musicVolume > 0) s.muted = false;
        },
        reset: () => (s.musicVolume = d.musicVolume),
      },
      {
        label: 'set.evenVolume',
        desc: 'set.desc.evenVolume',
        value: () => onOff(s.evenVolume),
        adjust: () => (s.evenVolume = !s.evenVolume),
        reset: () => (s.evenVolume = d.evenVolume),
      },
      ...MIX_PARTS.map((p): Row => ({
        label: `set.mix.${p}`,
        desc: 'set.desc.mix',
        value: () => bar(s.stemMix[p]),
        adjust: (st) => (s.stemMix[p] = clamp(s.stemMix[p] + st * 0.1)),
        reset: () => (s.stemMix[p] = 1),
      })),
      {
        label: 'set.sfx',
        desc: 'set.desc.sfx',
        value: () => bar(s.sfxVolume),
        adjust: (st) => (s.sfxVolume = clamp(s.sfxVolume + st * 0.1)),
        reset: () => (s.sfxVolume = d.sfxVolume),
      },
      // Globalne klawisze głośności (autor 2026-12-10): Enter i klawisz dokłada, ten sam klawisz zdejmuje.
      {
        label: 'set.volUp',
        desc: 'set.desc.volKeys',
        value: () => keyList(s.volumeUpKeys),
        open: () => this.captureVolumeKey('volumeUpKeys'),
        reset: () => (s.volumeUpKeys = [...d.volumeUpKeys]),
      },
      {
        label: 'set.volDown',
        desc: 'set.desc.volKeys',
        value: () => keyList(s.volumeDownKeys),
        open: () => this.captureVolumeKey('volumeDownKeys'),
        reset: () => (s.volumeDownKeys = [...d.volumeDownKeys]),
      },
      // Ulubiony utwór w wyborze utworu (autor 2026-12-11: domyślnie F4, do zmiany).
      {
        label: 'set.favKey',
        desc: 'set.desc.favKey',
        value: () => keyList(s.favoriteKeys),
        open: () => this.captureVolumeKey('favoriteKeys'),
        reset: () => (s.favoriteKeys = [...d.favoriteKeys]),
      },
      {
        label: 'set.speed',
        desc: 'set.desc.speed',
        player: true,
        value: () => choice(NOTE_SPEEDS, g().noteSpeed, (v) => `${v}×`),
        adjust: (st) => {
          const i = Math.max(0, NOTE_SPEEDS.indexOf(g().noteSpeed));
          g().noteSpeed = NOTE_SPEEDS[Math.max(0, Math.min(NOTE_SPEEDS.length - 1, i + st))];
        },
        list: () => ({
          labels: NOTE_SPEEDS.map((v) => `${v}×`),
          cur: NOTE_SPEEDS.indexOf(g().noteSpeed),
          apply: (i) => (g().noteSpeed = NOTE_SPEEDS[i]),
        }),
        reset: () => (g().noteSpeed = d.noteSpeed),
      },
      {
        label: 'set.hwScale',
        desc: 'set.desc.hwScale',
        player: true,
        value: () => choice(HIGHWAY_SCALES, g().highwayScale, highwayScaleLabel),
        adjust: (st) => {
          const i = Math.max(0, HIGHWAY_SCALES.indexOf(g().highwayScale));
          g().highwayScale = HIGHWAY_SCALES[Math.max(0, Math.min(HIGHWAY_SCALES.length - 1, i + st))];
        },
        list: () => ({
          labels: HIGHWAY_SCALES.map(highwayScaleLabel),
          cur: HIGHWAY_SCALES.indexOf(g().highwayScale),
          apply: (i) => (g().highwayScale = HIGHWAY_SCALES[i]),
        }),
        reset: () => (g().highwayScale = d.highwayScale),
      },
      {
        label: 'set.trackAngle',
        desc: 'set.desc.trackAngle',
        player: true,
        value: () => choice(TRACK_ANGLES, g().trackAngle, (v) => `${v}°`),
        adjust: (st) => {
          const i = Math.max(0, TRACK_ANGLES.indexOf(g().trackAngle));
          g().trackAngle = TRACK_ANGLES[Math.max(0, Math.min(TRACK_ANGLES.length - 1, i + st))];
        },
        list: () => ({
          labels: TRACK_ANGLES.map((v) => `${v}°`),
          cur: TRACK_ANGLES.indexOf(g().trackAngle),
          apply: (i) => (g().trackAngle = TRACK_ANGLES[i]),
        }),
        reset: () => (g().trackAngle = d.trackAngle),
      },
      {
        label: 'set.trackLength',
        desc: 'set.desc.trackLength',
        player: true,
        value: () => choice(TRACK_LENGTHS, g().trackLength, (v) => `${Math.round(v * 100)}%`),
        adjust: (st) => {
          const i = Math.max(0, TRACK_LENGTHS.indexOf(g().trackLength));
          g().trackLength = TRACK_LENGTHS[Math.max(0, Math.min(TRACK_LENGTHS.length - 1, i + st))];
        },
        list: () => ({
          labels: TRACK_LENGTHS.map((v) => `${Math.round(v * 100)}%`),
          cur: TRACK_LENGTHS.indexOf(g().trackLength),
          apply: (i) => (g().trackLength = TRACK_LENGTHS[i]),
        }),
        reset: () => (g().trackLength = d.trackLength),
      },
      {
        label: 'set.autoUltra',
        desc: 'set.desc.autoUltra',
        player: true,
        value: () => onOff(g().autoUltra),
        adjust: () => (g().autoUltra = !g().autoUltra),
        reset: () => (g().autoUltra = d.autoUltra),
      },
      {
        label: 'set.missMute',
        desc: 'set.desc.missMute',
        player: true,
        value: () => onOff(g().missMute),
        adjust: () => (g().missMute = !g().missMute),
        reset: () => (g().missMute = d.missMute),
      },
      {
        label: 'set.missSound',
        desc: 'set.desc.missSound',
        player: true,
        value: () => onOff(prefs.missSound(this.owner)),
        adjust: () => {
          const p = prefs.prefs(this.owner);
          if (p) p.missSound = !prefs.missSound(this.owner);
          else s.missSound = !s.missSound;
        },
        reset: () => {
          const p = prefs.prefs(this.owner);
          if (p) p.missSound = d.missSound;
          else s.missSound = d.missSound;
        },
      },
      {
        // Lustro (autor 2026-12-17, 0.4.21): opcja gracza, nie modyfikator (nie daje przewagi).
        label: 'rules.row',
        desc: 'rules.desc',
        player: true,
        value: () => choice(RULESETS, prefs.rules(this.owner), (x) => t(`rules.${x}`)),
        adjust: () => prefs.setRules(this.owner, prefs.rules(this.owner) === 'classic' ? 'simple' : 'classic'),
        reset: () => prefs.setRules(this.owner, 'classic'),
      },
      {
        label: 'set.goals',
        desc: 'set.desc.goals',
        player: true,
        value: () => onOff(prefs.goals(this.owner)),
        adjust: () => prefs.setGoals(this.owner, !prefs.goals(this.owner)),
        reset: () => prefs.setGoals(this.owner, true),
      },
      {
        label: 'set.mirror',
        desc: 'set.desc.mirror',
        player: true,
        value: () => onOff(prefs.mirror(this.owner)),
        adjust: () => {
          const p = prefs.prefs(this.owner);
          if (p) p.mirror = !prefs.mirror(this.owner);
          else s.mirror = !s.mirror;
        },
        reset: () => {
          const p = prefs.prefs(this.owner);
          if (p) p.mirror = false;
          else s.mirror = false;
        },
      },
      {
        label: 'set.language',
        desc: 'set.desc.language',
        value: () => choice(LANGUAGES, s.language, (l) => (l === 'pl' ? 'POLSKI' : 'ENGLISH')),
        adjust: (st) => (s.language = cycle(LANGUAGES, s.language, st)),
        list: () => ({
          labels: LANGUAGES.map((l) => (l === 'pl' ? 'POLSKI' : 'ENGLISH')),
          cur: LANGUAGES.indexOf(s.language),
          apply: (i) => (s.language = LANGUAGES[i]),
        }),
        reset: () => (s.language = d.language),
      },
      ...(fullscreenSupported()
        ? [
            {
              label: 'set.fullscreen' as TKey,
              desc: 'set.desc.fullscreen' as TKey,
              value: () => onOff(isFullscreen()),
              adjust: () => void setFullscreen(!isFullscreen()),
              reset: () => void setFullscreen(false),
            },
          ]
        : []),
      {
        label: 'set.server',
        desc: 'set.desc.server',
        visible: () => !!desktopBridge()?.getServer,
        value: () => {
          const st = desktopBridge()!.getServer!();
          return esc(st.server ? new URL(st.server).host : t('set.server.local'));
        },
        open: () => this.openServerEdit(),
        reset: () => void desktopBridge()?.setServer?.(null),
      },
      {
        // Skąd brać grę (0.5.64): cała z serwera albo z aplikacji, a z serwera tylko utwory, profile i wyniki.
        label: 'set.play',
        get desc(): TKey {
          const refused = desktopBridge()?.getServer?.().refused;
          return refused ? `set.play.refused.${refused}` : 'set.desc.play';
        },
        visible: () => !!desktopBridge()?.setPlay && !!desktopBridge()?.getServer?.().server,
        value: () => esc(t(desktopBridge()?.getServer?.().play === 'local' ? 'set.play.local' : 'set.play.server')),
        adjust: () => {
          const bridge = desktopBridge();
          void bridge?.setPlay?.(bridge.getServer?.().play === 'local' ? 'server' : 'local');
        },
        reset: () => void desktopBridge()?.setPlay?.('server'),
      },
      {
        label: 'set.background',
        player: true,
        desc: 'set.desc.background',
        value: () => choice(BACKGROUNDS, g().background, (b) => t(`set.bg.${b}` as TKey)),
        adjust: (st) => (g().background = cycle(BACKGROUNDS, g().background, st)),
        list: () => ({
          labels: BACKGROUNDS.map((b) => t(`set.bg.${b}` as TKey)),
          cur: BACKGROUNDS.indexOf(g().background),
          apply: (i) => (g().background = BACKGROUNDS[i]),
        }),
        reset: () => (g().background = d.background),
      },
      {
        // Jedno ustawienie zamiast ośmiu (0.5.72); ręczna zmiana którejkolwiek opcji pokazuje „Własna”.
        label: 'set.quality',
        desc: 'set.desc.quality',
        value: () => esc(qualityText(s.quality)),
        adjust: (st) => setQuality(s.quality === 'own' ? (st > 0 ? 'auto' : 'low') : cycle(QUALITIES, s.quality, st)),
        list: () => ({ labels: QUALITIES.map((q) => t(`set.quality.${q}` as TKey)), cur: QUALITIES.indexOf(s.quality), apply: (i) => {
          setQuality(QUALITIES[i]!);
          // Wybór „automatycznej” z listy od razu ją sprawdza (autor 2026-12-23): wcześniej nic nie było widać.
          if (s.quality === 'auto') queueMicrotask(() => actions.test()?.());
        } }),
        reset: () => setQuality('auto'),
      },
      {
        label: 'set.test',
        desc: 'set.desc.test',
        visible: () => !!actions.test(),
        value: () => btn(t('set.test.run')),
        open: () => actions.test()?.(),
        reset: () => undefined,
      },
      {
        label: 'set.scene',
        desc: 'set.desc.scene',
        value: () => choice(SCENES_HERE, sceneHere(), (v) => t(`set.scene.${v}` as TKey)),
        adjust: (st) => own(() => setSceneHere(cycle(SCENES_HERE, sceneHere(), st))),
        reset: () => own(() => setSceneHere(d.scene)),
      },
      {
        label: 'set.crowd',
        desc: 'set.desc.crowd',
        visible: concert,
        value: () => choice(CROWD_SIZES, s.crowd, (v) => t(`set.crowd.${v}` as TKey)),
        adjust: (st) => own(() => (s.crowd = cycle(CROWD_SIZES, s.crowd, st))),
        reset: () => own(() => (s.crowd = d.crowd)),
      },
      {
        label: 'set.dancers',
        desc: 'set.desc.dancers',
        visible: concert,
        value: () => onOff(s.dancers),
        adjust: () => own(() => (s.dancers = !s.dancers)),
        reset: () => own(() => (s.dancers = d.dancers)),
      },
      {
        label: 'set.backShots',
        desc: 'set.desc.backShots',
        visible: concert,
        value: () => onOff(s.backShots),
        adjust: () => own(() => (s.backShots = !s.backShots)),
        reset: () => own(() => (s.backShots = d.backShots)),
      },
      {
        label: 'set.stageLights',
        desc: 'set.desc.stageLights',
        visible: concert,
        value: () => choice(STAGE_LIGHTS, s.stageLights, (v) => t(`set.stageLights.${v}` as TKey)),
        adjust: (st) => own(() => (s.stageLights = cycle(STAGE_LIGHTS, s.stageLights, st))),
        reset: () => own(() => (s.stageLights = d.stageLights)),
      },
      {
        label: 'set.smoothing',
        desc: 'set.desc.smoothing',
        visible: concert,
        value: () => choice(SMOOTHINGS, s.smoothing, (v) => (v ? `×${v}` : t('set.off'))),
        adjust: (st) => own(() => (s.smoothing = cycle(SMOOTHINGS, s.smoothing, st))),
        reset: () => own(() => (s.smoothing = d.smoothing)),
      },
      {
        label: 'set.models3D',
        desc: 'set.desc.models3D',
        value: () => s.models3D ? '3D' : '2D',
        adjust: () => own(() => (s.models3D = !s.models3D)),
        reset: () => own(() => (s.models3D = d.models3D)),
      },
      {
        // Tylko tam, gdzie widać różnicę: ekran szerszy niż 16:9.
        label: 'set.curve',
        desc: 'set.desc.curve',
        visible: () => concert() && window.innerWidth / window.innerHeight > 1.85,
        value: () => choice(CURVES, s.curve, (v) => (v ? `${v}R` : t('set.curve.flat'))),
        adjust: (st) => (s.curve = cycle(CURVES, s.curve, st)),
        reset: () => (s.curve = d.curve),
      },
      {
        label: 'set.detail',
        desc: 'set.desc.detail',
        value: () => choice(SCENE_DETAILS, s.sceneDetail, (v) => t(`set.detail.${v}` as TKey)),
        adjust: (st) => (s.sceneDetail = cycle(SCENE_DETAILS, s.sceneDetail, st)),
        reset: () => (s.sceneDetail = d.sceneDetail),
      },
      {
        label: 'set.half',
        desc: 'set.desc.half',
        visible: concert,
        value: () => choice(SCENE_RATES, s.sceneRate, rateText),
        adjust: (st) => (s.sceneRate = cycle(SCENE_RATES, s.sceneRate, st)),
        clickList: true,
        list: () => ({ labels: SCENE_RATES.map(rateText), cur: SCENE_RATES.indexOf(s.sceneRate), apply: (i) => (s.sceneRate = SCENE_RATES[i]!) }),
        reset: () => (s.sceneRate = d.sceneRate),
      },
      {
        // ← → co 5 FPS, Enter: lista tego, co monitor pokaże równo, i dowolna liczba (autor 2026-12-23).
        label: 'set.limit',
        desc: 'set.desc.limit',
        vars: () => ({ even: [actions.refreshRate(), ...limits(actions.refreshRate()).slice(1)].join(', ') }),
        value: () => esc(this.limitText(this.limitNow())),
        adjust: (st) => (s.frameLimit = stepLimit(actions.refreshRate(), this.limitNow(), st)),
        clickList: true,
        list: () => {
          const even = limits(actions.refreshRate());
          return {
            labels: [...even.map(this.limitText), t('set.limit.own')],
            cur: even.indexOf(this.limitNow()),
            apply: (i) => (even[i] === undefined ? (this.limitEdit = true) : (s.frameLimit = even[i]!)),
          };
        },
        reset: () => (s.frameLimit = d.frameLimit),
      },
      {
        label: 'set.fps',
        desc: 'set.desc.fps',
        value: () => onOff(s.showFps),
        adjust: () => (s.showFps = !s.showFps),
        reset: () => (s.showFps = d.showFps),
      },
      {
        label: 'set.fpsPlace',
        desc: 'set.desc.fpsPlace',
        visible: () => s.showFps,
        value: () => choice(FPS_PLACES, s.fpsPlace, (v) => t(`set.fpsPlace.${v}` as TKey)),
        adjust: (st) => (s.fpsPlace = cycle(FPS_PLACES, s.fpsPlace, st)),
        list: () => ({
          labels: FPS_PLACES.map((v) => t(`set.fpsPlace.${v}` as TKey)),
          cur: FPS_PLACES.indexOf(s.fpsPlace),
          apply: (i) => (s.fpsPlace = FPS_PLACES[i]!),
        }),
        reset: () => (s.fpsPlace = d.fpsPlace),
      },
      {
        // Zapis zgubionych klatek (autor 2026-12-25, 0.6.10): raport z ostatniego utworu do wklejenia w rozmowie.
        label: 'set.frames',
        desc: 'set.desc.frames',
        visible: () => savedFrames().length > 0,
        value: () => btn(t(this.framesCopied ? 'frames.copied' : 'frames.copyShort')),
        vars: () => {
          const r = savedFrames()[0];
          return { song: r?.title ?? '', lost: r?.lost ?? 0, longest: r?.longest ?? 0 };
        },
        open: () => {
          actions.sfx('confirm');
          void copyText(savedFrames().map(frameText).join('\n\n')).then((ok) => {
            this.framesCopied = ok;
            this.render();
          });
        },
        reset: () => undefined,
      },
      {
        label: 'set.calm',
        desc: 'set.desc.calm',
        value: () => onOff(s.calmLights),
        adjust: () => (s.calmLights = !s.calmLights),
        reset: () => (s.calmLights = d.calmLights),
      },
      {
        label: 'set.inputs',
        desc: 'set.desc.inputs',
        value: () => onOff(s.showInputs),
        adjust: () => (s.showInputs = !s.showInputs),
        reset: () => (s.showInputs = d.showInputs),
      },
      {
        label: 'set.discord',
        desc: 'set.desc.discord',
        visible: () => discordHere,
        value: () => onOff(s.discord),
        adjust: () => (s.discord = !s.discord),
        reset: () => (s.discord = d.discord),
      },
      {
        label: 'set.colorblind',
        desc: 'set.desc.colorblind',
        player: true,
        value: () => onOff(g().colorblind),
        adjust: () => (g().colorblind = !g().colorblind),
        reset: () => (g().colorblind = d.colorblind),
      },
      {
        label: 'set.sharedCalib',
        desc: 'set.desc.sharedCalib',
        value: () => onOff(s.sharedCalib),
        adjust: () => (s.sharedCalib = !s.sharedCalib),
        reset: () => (s.sharedCalib = d.sharedCalib),
      },
      {
        label: 'set.live',
        desc: 'set.desc.live',
        value: () => onOff(s.liveNotices),
        adjust: () => (s.liveNotices = !s.liveNotices),
        reset: () => (s.liveNotices = d.liveNotices),
      },
      {
        label: 'set.karaoke',
        desc: 'set.desc.karaoke',
        value: () => onOff(s.karaoke),
        adjust: () => (s.karaoke = !s.karaoke),
        reset: () => (s.karaoke = d.karaoke),
      },
      {
        label: 'set.videoBg',
        desc: 'set.desc.videoBg',
        value: () => onOff(s.videoBg),
        adjust: () => (s.videoBg = !s.videoBg),
        reset: () => (s.videoBg = d.videoBg),
      },
    ];
    // Opis idzie za myszką (autor 2026-12-23). Przewinięcie listy klawiszami też wysyła mousemove, stąd pozycja.
    let mouse = '';
    this.el.addEventListener('mousemove', (e) => {
      const at = `${e.clientX},${e.clientY}`;
      if (at === mouse) return;
      mouse = at;
      if (this.nameEdit || this.limitEdit || this.serverEdit || this.pick !== null || this.waiting !== null) return;
      const row = (e.target as HTMLElement).closest<HTMLElement>('.set-row[data-i]');
      const i = Number(row?.dataset.i);
      if (!row || i === this.selected) return;
      this.el.querySelector('.set-row.sel')?.classList.remove('sel');
      row.classList.add('sel');
      this.selected = i;
      this.el.querySelector('.set-desc')!.innerHTML = this.descHtml(this.rows[i]);
      this.el.querySelector('.screen-hint > span')!.textContent = this.hintText(this.rows[i]);
    });
    this.el.addEventListener('click', (e) => {
      if (this.nameEdit || this.limitEdit || this.serverEdit) return;
      if (this.pick !== null) {
        const item = (e.target as HTMLElement).closest<HTMLElement>('[data-pick]');
        if (item) this.applyPick(Number(item.dataset.pick));
        else this.closePick();
        return;
      }
      const tab = (e.target as HTMLElement).closest<HTMLElement>('[data-tab]')?.dataset.tab as typeof this.tab | undefined;
      if (tab) return this.openTab(tab);
      const row = (e.target as HTMLElement).closest<HTMLElement>('[data-i]');
      if (row) {
        const i = Number(row.dataset.i);
        const r = this.rows[i];
        this.selected = i;
        if (r.open) this.nav('confirm');
        else if (r.adjust) {
          // Kliknięcie w lewą połowę okienka wartości zmniejsza, w prawą zwiększa; w podpis = zwiększa.
          const rect = (row.querySelector('.set-value') ?? row).getBoundingClientRect();
          const at = ((e as MouseEvent).clientX - rect.left) / rect.width;
          if (r.clickList && at > 0.25 && at < 0.75) this.nav('confirm');
          else this.change(r, at < 0.5 ? -1 : 1);
        }
        return;
      }
    });
    onFullscreenChange(() => this.el.isConnected && this.render());
  }

  /** Wiersze widoczne teraz (GRACZ tylko przy zalogowanych). Kolejność (autor 2026-12-17): GRACZ, potem ustawienia
   * gracza (z kropką), niżej ustawienia przy komputerze; w każdej grupie kolejność z `allRows`. */
  private get rows(): Row[] {
    const top = (r: Row) => r.label === 'set.tabs' || r.label === 'set.owner';
    const shown = this.allRows.filter((r) => (top(r) || tabOf(r.label) === this.tab) && (!r.visible || r.visible()));
    const owner = shown.filter(top);
    // WSPÓLNA KALIBRACJA (przy komputerze) stoi pod ZESTAWEM SPRZĘTU, nad kalibracjami (autor 2026-12-17, 0.4.26).
    const shared = shown.filter((r) => r.label === 'set.sharedCalib');
    const player = shown.filter((r) => r.player && !top(r));
    const at = player.findIndex((r) => r.label === 'set.calibSet');
    if (at >= 0) player.splice(at + 1, 0, ...shared);
    else player.unshift(...shared);
    return [...owner, ...player, ...shown.filter((r) => !r.player && !top(r) && r.label !== 'set.sharedCalib')];
  }

  private openTab(tab: (typeof TABS)[number]): void {
    if (tab === this.tab) return;
    this.tab = tab;
    this.selected = 1;
    this.actions.sfx('move');
    this.render();
    this.el.querySelector('.set-list')!.scrollTop = 0;
  }

  private ownerName(): string {
    // Ustawienia przeglądarki mają goście (i gra bez logowania).
    if (!this.owner) return t('set.owner.guests');
    return this.prefs.people().find((x) => x.owner === this.owner)?.name ?? t('set.owner.guests');
  }

  show(): void {
    // Domyślnie ustawienia profilu głównego (albo przeglądarki bez zalogowanych).
    if (!this.ownerSet || !this.prefs.people().some((x) => x.owner === this.owner)) this.owner = this.prefs.people()[0].owner;
    this.ownerSet = true;
    this.selected = Math.min(this.selected, this.rows.length - 1);
    super.show();
  }

  private captureVolumeKey(which: KeyListSetting): void {
    const row = this.selected;
    this.waiting = row;
    this.render();
    // Po chwili, żeby Enter, który otworzył zmianę, nie został od razu przypisany.
    setTimeout(() => {
      if (this.waiting !== row) return;
      this.actions.captureKey((code) => {
        this.waiting = null;
        if (code && code !== 'Escape') {
          const s = this.settings;
          const list = s[which];
          const i = list.indexOf(code);
          if (i >= 0) list.splice(i, 1);
          else {
            list.push(code);
            // Jeden klawisz = jedna rzecz: zdejmujemy go z pozostałych list.
            for (const other of KEY_LIST_SETTINGS) if (other !== which) s[other] = s[other].filter((c) => c !== code);
          }
          this.actions.sfx(i >= 0 ? 'back' : 'confirm');
          this.actions.changed();
        } else this.actions.sfx('back');
        this.render();
      });
    }, 150);
  }

  private openServerEdit(): void {
    this.serverEdit = { note: t('set.server.hint'), busy: false };
    this.render();
  }

  private openNameEdit(mode: 'new' | 'rename'): void {
    this.nameEdit = mode;
  }

  /** Enter w polu nazwy zestawu. */
  private submitName(): void {
    const name = this.el.querySelector<HTMLInputElement>('.set-name-input')?.value.trim() ?? '';
    const mode = this.nameEdit;
    this.nameEdit = null;
    if (mode === 'new') this.prefs.addCalibSet(this.owner, name);
    else if (name) this.prefs.renameCalibSet(this.owner, this.prefs.calibSet(this.owner).id, name);
    this.actions.sfx('confirm');
    this.actions.changed();
    this.render();
  }

  /** Klawiatura w polu adresu serwera: Enter łączy, Esc zamyka, reszta to pisanie. */
  key(e: KeyboardEvent): boolean {
    if (this.limitEdit) {
      if (e.type !== 'keydown') return true;
      const ok = e.key === 'Enter' || e.key === 'NumpadEnter';
      if (!ok && e.key !== 'Escape') return true;
      e.preventDefault();
      const n = Math.round(Number(this.el.querySelector<HTMLInputElement>('.set-name-input')?.value));
      if (ok && !(n === 0 || (n >= MIN_LIMIT && n <= 1000))) {
        this.actions.sfx('error');
        return true;
      }
      this.limitEdit = false;
      if (ok) {
        this.settings.frameLimit = n;
        this.actions.changed();
      }
      this.actions.sfx(ok ? 'confirm' : 'back');
      this.render();
      return true;
    }
    if (this.nameEdit) {
      if (e.type !== 'keydown') return true;
      if (e.key === 'Escape') {
        e.preventDefault();
        this.nameEdit = null;
        this.actions.sfx('back');
        this.render();
      } else if (e.key === 'Enter' || e.key === 'NumpadEnter') {
        e.preventDefault();
        this.submitName();
      }
      return true;
    }
    if (!this.serverEdit) return false;
    if (e.type !== 'keydown') return true;
    if (e.key === 'Escape') {
      e.preventDefault();
      this.serverEdit = null;
      this.actions.sfx('back');
      this.render();
    } else if (e.key === 'Enter' && !this.serverEdit.busy) {
      e.preventDefault();
      const field = this.el.querySelector<HTMLInputElement>('.set-server-input');
      void this.connect(field?.value ?? '');
    }
    return true;
  }

  private async connect(raw: string): Promise<void> {
    const bridge = desktopBridge();
    if (!bridge?.setServer || !this.serverEdit) return;
    this.serverEdit = { note: t('set.server.connecting'), busy: true, draft: raw };
    this.render();
    const r = await bridge.setServer(raw.trim() || null);
    if (!this.serverEdit) return;
    if (r.ok) {
      this.actions.sfx('confirm');
      return; // aplikacja wczytuje grę z nowego serwera
    }
    this.actions.sfx('error');
    this.serverEdit = { note: t('set.server.error', { error: r.error ?? '?' }), busy: false, draft: raw };
    this.render();
  }

  hide(): void {
    super.hide();
    this.serverEdit = null;
    this.pick = null;
    this.nameEdit = null;
    this.limitEdit = false;
    if (this.waiting !== null) {
      this.waiting = null;
      this.actions.captureKey(null);
    }
  }

  private change(r: Row, step: number): void {
    r.adjust!(step);
    this.actions.sfx('move');
    this.saved(r);
    this.render();
  }

  /** Zapis po zmianie: ustawienie gracza idzie do jego profilu na serwerze, reszta do przeglądarki. */
  private saved(r: Row): void {
    if (r.player) this.prefs.save(this.owner);
    this.actions.changed();
  }

  render(): void {
    const sel = this.rows[this.selected];
    // Lista przewija się, gdy opcji jest więcej niż miejsca (autor 2026-12-10); pozycja przewinięcia zostaje.
    const scroll = this.el.querySelector('.set-list')?.scrollTop ?? 0;
    this.el.innerHTML =
      `<div class="hx-frame set-frame"><div class="hx-title">${esc(t('set.title'))}</div>` +
      `<div class="cmp-tabs set-tabs${this.selected === 0 ? ' sel' : ''}">${TABS.map((k) => `<span data-tab="${k}" class="${k === this.tab ? 'on' : ''}">${esc(t(`set.tab.${k}`))}</span>`).join('')}</div>` +
      '<div class="set-body"><div class="set-list">' +
      this.rows
        .map(
          (r, i) =>
            r.label === 'set.tabs' ? '' :
            `<div class="set-row${i === this.selected ? ' sel' : ''}${r.player && this.prefs.perPlayer ? ' pl' : ''}" data-i="${i}"><span class="set-label">${esc(t(r.label))}</span>` +
            `<span class="set-value">${i === this.waiting ? `<span class="set-wait">${esc(t('set.pressKey'))}</span>` : r.value()}</span></div>`,
        )
        .join('') +
      `</div><div class="set-desc">${this.descHtml(sel)}</div></div></div>` +
      this.pickHtml() +
      `<div class="screen-hint"><span>${esc(this.hintText(sel))}</span></div>`;
    const list = this.el.querySelector<HTMLElement>('.set-list')!;
    list.scrollTop = scroll;
    list.querySelector('.set-row.sel')?.scrollIntoView({ block: 'nearest' });
    if (this.serverEdit) {
      const st = desktopBridge()?.getServer?.();
      const box = document.createElement('div');
      box.className = 'ctl-wait set-server-box';
      box.innerHTML =
        `<div>${esc(t('set.server'))}</div>` +
        `<input class="set-server-input ss-search" maxlength="200" spellcheck="false" autocomplete="off" placeholder="${esc(t('set.server.placeholder'))}">` +
        `<div class="set-server-note">${esc(this.serverEdit.note)}</div>`;
      this.el.appendChild(box);
      const f = box.querySelector<HTMLInputElement>('.set-server-input')!;
      f.value = this.serverEdit.draft ?? st?.server ?? '';
      f.disabled = this.serverEdit.busy;
      f.focus({ preventScroll: true });
      f.select();
    }
    if (this.limitEdit) {
      const box = document.createElement('div');
      box.className = 'ctl-wait set-server-box';
      box.innerHTML =
        `<div>${esc(t('set.limit'))}</div>` +
        `<input class="set-name-input ss-search" type="number" min="${MIN_LIMIT}" max="1000" autocomplete="off">` +
        `<div class="set-server-note">${esc(t('set.limit.hint', { min: MIN_LIMIT }))}</div>`;
      this.el.appendChild(box);
      const f = box.querySelector<HTMLInputElement>('.set-name-input')!;
      f.value = String(this.limitNow() || this.actions.refreshRate());
      f.focus({ preventScroll: true });
      f.select();
    }
    if (this.nameEdit) {
      const box = document.createElement('div');
      box.className = 'ctl-wait set-server-box';
      box.innerHTML =
        `<div>${esc(t(this.nameEdit === 'new' ? 'cal.newTitle' : 'cal.renameTitle'))}</div>` +
        `<input class="set-name-input ss-search" maxlength="24" spellcheck="false" autocomplete="off" placeholder="${esc(t('cal.placeholder'))}">` +
        `<div class="set-server-note">${esc(t('cal.nameHint'))}</div>`;
      this.el.appendChild(box);
      const f = box.querySelector<HTMLInputElement>('.set-name-input')!;
      if (this.nameEdit === 'rename') f.value = this.prefs.calibSet(this.owner).name;
      f.focus({ preventScroll: true });
      f.select();
    }
  }

  private descHtml(r: Row): string {
    return `<div class="set-desc-title">${esc(t(r.label))}</div><div class="set-desc-text">${esc(t(r.desc, r.vars?.()))}</div>${this.ownerNote(r)}`;
  }

  private hintText(r: Row): string {
    return t('set.hint', { okDo: t(this.okDo(r)) });
  }

  /** Pod opisem ustawienia gracza: czyje to ustawienie. */
  private ownerNote(r: Row): string {
    if (!r.player || !this.prefs.perPlayer) return '';
    const text = this.owner ? t('set.playerNote', { nick: this.ownerName() }) : t('set.guestNote');
    return `<div class="set-owner-note">${esc(text)}</div>`;
  }

  /** Właściciel ustawień wybrany w wierszu GRACZ (np. dla ekranu sterowania). */
  get currentOwner(): string | null {
    return this.prefs.perPlayer ? this.owner : null;
  }

  /** Co robi Enter na wierszu (podpowiedź w stopce). */
  private okDo(r: Row): TKey {
    if (r.list) return 'set.okList';
    if (r.calibrator) return 'set.okCalib';
    if (r.open) return 'set.okOpen';
    return 'set.okChange';
  }

  // --- Lista wartości (jak menu sortowania w wyborze utworu i lista w lobby) ---------

  private openPick(r: Row): void {
    const o = r.list!();
    this.pick = Math.max(0, o.cur);
    this.actions.sfx('confirm');
    this.render();
  }

  private closePick(): void {
    this.pick = null;
    this.actions.sfx('back');
    this.render();
  }

  private applyPick(i: number): void {
    const r = this.rows[this.selected];
    const o = r.list?.();
    this.pick = null;
    if (o && o.labels[i] !== undefined && i !== o.cur) {
      o.apply(i);
      this.saved(r);
    }
    this.actions.sfx('confirm');
    this.render();
  }

  private navPick(n: Nav): void {
    const o = this.rows[this.selected].list?.();
    if (!o) return this.closePick();
    switch (n) {
      case 'up':
      case 'down':
      case 'pageUp':
      case 'pageDown': {
        const step = n === 'up' ? -1 : n === 'down' ? 1 : n === 'pageUp' ? -99 : 99;
        const next = Math.max(0, Math.min(o.labels.length - 1, this.pick! + step));
        if (next === this.pick) return;
        this.pick = next;
        this.actions.sfx('move');
        return this.render();
      }
      case 'confirm':
      case 'right':
        return this.applyPick(this.pick!);
      case 'back':
      case 'left':
        return this.closePick();
      case 'del': {
        const r = this.rows[this.selected];
        if (!r.pickDel?.(this.pick!)) return this.actions.sfx('error');
        this.actions.sfx('back');
        this.actions.changed();
        const n = r.list!().labels.length;
        this.pick = Math.min(this.pick!, n - 1);
        return this.render();
      }
    }
  }

  private pickHtml(): string {
    if (this.pick === null) return '';
    const r = this.rows[this.selected];
    const o = r.list?.();
    if (!o) return '';
    const items = o.labels
      .map((v, i) => `<div class="ss-sortitem${i === this.pick ? ' on' : ''}${i === o.cur ? ' cur' : ''}" data-pick="${i}"><span class="ss-sortmark"></span>${esc(v)}</div>`)
      .join('');
    return `<div class="ss-sortbox set-pick"><div class="ss-sorttitle">${esc(t(r.label))}</div>${items}<div class="ss-sorthint">${esc(t(r.pickHint ?? 'mp.pickHint'))}</div></div>`;
  }

  nav(n: Nav): void {
    if (this.pick !== null) return this.navPick(n);
    const r = this.rows[this.selected];
    switch (n) {
      case 'up':
      case 'down':
        this.selected = (this.selected + (n === 'up' ? -1 : 1) + this.rows.length) % this.rows.length;
        this.actions.sfx('move');
        return this.render();
      case 'pageUp':
      case 'pageDown':
        return this.openTab(n === 'pageUp' ? 'game' : 'picture');
      case 'left':
      case 'right':
        if (r.adjust) this.change(r, n === 'left' ? -1 : 1);
        return;
      case 'confirm':
        if (r.list) return this.openPick(r);
        if (r.open) {
          this.actions.sfx('confirm');
          r.open();
        } else if (r.adjust) this.change(r, 1);
        return;
      case 'del':
        r.reset();
        this.actions.sfx('back');
        this.saved(r);
        return this.render();
      case 'back':
        this.actions.sfx('back');
        this.ownerSet = false;
        return this.actions.back();
    }
  }
}

/** Zmiana klawiszy i przycisków pada dla akcji gry. */
/**
 * Profile sterowania (autor 2026-12-10). Lista profili → edycja jednego: nazwa, tryb gry i przypisania
 * (kilka klawiszy na akcję: Enter i klawisz dokłada, ten sam klawisz zdejmuje; Del przywraca domyślne akcji).
 */
export class ControlsScreen extends Screen {
  private selected = 0;
  /** Edytowany profil; null = lista profili. */
  private editing: ControlProfile | null = null;
  /** Czyje profile (0.2.14): gracz albo null = przeglądarka. */
  private owner: string | null = null;
  /** Lista osób przed listą profili (przy zalogowanych graczach, decyzja autora). */
  private picking = false;
  private peopleSel = 0;
  private listSelected = 0;
  /** Czekamy na klawisz dla tej akcji. */
  private waiting: GameAction | null = null;
  /** Wpisywanie nazwy profilu. */
  private naming = false;
  private info = '';
  /** Kreator gitary USB (autor 2026-12-10, 0.3): krok, spoczynek padów, wybrany pad, rozpoznane kody. */
  private wizard: {
    step: number;
    rests: Map<number, PadRest>;
    pad: number | null;
    found: Partial<Record<GameAction, number>>;
    /** Czekamy, aż gracz wszystko puści, zanim weźmiemy następną rzecz. */
    release: boolean;
  } | null = null;

  constructor(
    parent: HTMLElement,
    private input: InputManager,
    private actions: { changed(): void; back(): void; sfx(kind: 'move' | 'confirm' | 'back' | 'error'): void; owner?(): string | null },
    private prefs: PrefsManager,
  ) {
    super(parent, 'controls');
    this.el.addEventListener('click', (e) => {
      if (this.naming || this.wizard) return;
      const row = (e.target as HTMLElement).closest<HTMLElement>('[data-i]');
      if (row) {
        if (this.picking) this.peopleSel = Number(row.dataset.i);
        else this.selected = Number(row.dataset.i);
        this.nav('confirm');
      }
    });
  }

  show(): void {
    this.editing = null;
    this.selected = this.listSelected = 0;
    this.info = '';
    // Przy zalogowanych najpierw wybór osoby; zaznaczona ta z wiersza GRACZ w ustawieniach.
    this.picking = this.prefs.perPlayer;
    const people = this.prefs.people();
    const want = this.actions.owner?.() ?? people[0].owner;
    this.peopleSel = Math.max(0, people.findIndex((x) => x.owner === want));
    this.owner = null;
    super.show();
  }

  /** Zapis po zmianie profili: gracz na serwer, przeglądarka lokalnie. */
  private changed(): void {
    this.prefs.save(this.owner);
    this.actions.changed();
  }

  hide(): void {
    super.hide();
    if (this.waiting) this.input.captureNext(null);
    this.waiting = null;
    this.naming = false;
    if (this.wizard) this.input.padMonitor = null;
    this.wizard = null;
  }

  private get list(): ControlProfile[] {
    return this.prefs.controlsOf(this.owner);
  }

  private ownerName(): string {
    return this.prefs.people().find((x) => x.owner === this.owner)?.name ?? '';
  }

  /**
   * Wiersze edycji: nazwa, akcje gry, „przywróć domyślne”, kreator gitary. Trybu gry tu nie ma (autor 2026-12-11:
   * zmiana trybu w ustawieniach w trakcie gry psuła strum na padzie); wybiera się go tylko w „Kto gra?” i w lobby.
   */
  private get editCount(): number {
    return this.resetRow + 1;
  }
  // Kolejność (autor 2026-12-17, 0.4.20): nazwa, kreator gitary, wibracja, akcje gry, „przywróć domyślne”.
  private get wizardRow(): number {
    return 1;
  }
  private get rumbleRow(): number {
    return 2;
  }
  /** Przechył (tylko profil gitary); −1 = nie ma wiersza. */
  private get tiltRow(): number {
    return this.editing && profileDevice(this.editing) === 'guitar' ? 3 : -1;
  }
  private get firstAction(): number {
    return this.tiltRow > 0 ? 4 : 3;
  }
  private stepTilt(step: number): void {
    const p = this.editing!;
    const i = (TILTS.indexOf(p.tilt ?? TILTS[1]) + step + TILTS.length) % TILTS.length;
    if (i === 1) delete p.tilt;
    else p.tilt = TILTS[i];
    this.actions.sfx('move');
    this.changed();
    this.render();
  }
  /** Wiersze pod listą profili: nowy profil i gitara PS4 / PS5 (przeglądarka musi o nią zapytać gracza). */
  /** Dane pada do zgłoszenia (0.6.3): zawsze ostatni wiersz listy profili. */
  private get copyRow(): number {
    return this.listCount - 1;
  }

  private get hidRow(): number {
    return hidAvailable() && !desktopBridge() ? this.list.length + (this.list.length < MAX_CONTROL_PROFILES ? 1 : 0) : -1;
  }
  private get resetRow(): number {
    return this.firstAction + GAME_ACTIONS.length;
  }

  private toggleRumble(): void {
    const p = this.editing!;
    if (p.rumble === false) delete p.rumble;
    else p.rumble = false;
    this.actions.sfx('move');
    this.changed();
    this.render();
  }

  private get listCount(): number {
    return this.list.length + (this.list.length < MAX_CONTROL_PROFILES ? 1 : 0) + (this.hidRow >= 0 ? 1 : 0) + 1;
  }

  key(e: KeyboardEvent): boolean {
    if (this.wizard) {
      e.preventDefault();
      if (e.repeat) return true;
      if (e.code === 'Enter' || e.code === 'NumpadEnter') {
        if (this.wizard.step >= WIZARD_STEPS.length) this.finishWizard(true);
        else {
          // Pominięty krok: akcja zostaje przy dawnych przyciskach (bez gałek i osi).
          this.wizard.step++;
          this.actions.sfx('move');
          this.render();
        }
      } else if (e.code === 'Escape' || e.code === 'Backspace') this.finishWizard(false);
      return true;
    }
    if (!this.naming) return false;
    const field = this.el.querySelector<HTMLInputElement>('.cp-name-input');
    if (e.code === 'Enter' || e.code === 'NumpadEnter' || e.code === 'Escape') {
      e.preventDefault();
      if (e.code !== 'Escape' && this.editing && field) {
        this.editing.name = field.value.trim().slice(0, NAME_MAX) || null;
        this.changed();
        this.actions.sfx('confirm');
      } else this.actions.sfx('back');
      this.naming = false;
      this.render();
      return true;
    }
    // Pozostałe klawisze (litery, Backspace, strzałki w polu) idą do pola nazwy.
    return true;
  }

  render(): void {
    if (this.picking) return this.renderPeople();
    if (!this.editing) return this.renderList();
    const p = this.editing;
    const b = p.bindings;
    const sel = (i: number) => (i === this.selected ? ' sel' : '');
    const name = this.naming
      ? `<input class="cp-name-input ss-search" maxlength="24" spellcheck="false" autocomplete="off" value="${esc(p.name ?? controlName(p, this.list))}">`
      : esc(controlName(p, this.list));
    // Od 0.4.19 (autor 2026-12-17) w stylu ustawień: wiersze-panele, wartości w okienkach (.ctl-v).
    const head =
      `<div class="ctl-row cp-row${sel(0)}" data-i="0"><span>${esc(t('cp.name'))}</span><span class="ctl-v cp-wide">${name}</span></div>`;
    const rows = GAME_ACTIONS.map((a, i) => {
      const keys = b.keyboard[a].map(keyLabel).join(', ');
      const pad = b.gamepad[a].map(padLabel).join(', ');
      const v = (s: string) => `<span class="ctl-v${s ? '' : ' none'}">${esc(s || t('ctl.none'))}</span>`;
      const r = i + this.firstAction;
      return `<div class="ctl-row${sel(r)}${this.waiting === a ? ' wait' : ''}" data-i="${r}"><span>${esc(t(`act.${a}` as TKey))}</span>${v(keys)}${v(pad)}</div>`;
    }).join('');
    const last = this.resetRow;
    const on = p.rumble !== false;
    const top =
      `<div class="ctl-row ctl-reset ctl-wizrow${sel(this.wizardRow)}" data-i="${this.wizardRow}"><span>${esc(t('wiz.row'))}</span></div>` +
      `<div class="ctl-row ctl-opt${sel(this.rumbleRow)}" data-i="${this.rumbleRow}"><span>${esc(t('cp.rumble'))}</span><span class="ctl-v cp-wide"><span class="set-tick${on ? ' on' : ''}">${on ? '✔' : '✖'}</span> ${esc(t(on ? 'set.on' : 'set.off'))}</span></div>` +
      (this.tiltRow > 0 ? `<div class="ctl-row ctl-opt${sel(this.tiltRow)}" data-i="${this.tiltRow}"><span>${esc(t('cp.tilt'))}</span><span class="ctl-v cp-wide">${esc(t(`cp.tilt.${TILTS.indexOf(p.tilt ?? TILTS[1])}` as TKey))}</span></div>` : '');
    const reset = `<div class="ctl-row ctl-reset${sel(last)}" data-i="${last}"><span>${esc(t('ctl.reset'))}</span></div>`;
    const wait = this.wizard
      ? this.wizardHtml()
      : this.waiting
      ? `<div class="ctl-wait">${esc(t('cp.press', { action: t(`act.${this.waiting}` as TKey) }))}</div>`
      : this.naming
        ? `<div class="ctl-wait">${esc(t('cp.nameHint'))}</div>`
        : '';
    this.el.innerHTML =
      `<div class="hx-frame ctl-frame"><div class="hx-title">${esc(controlName(p, this.list))}</div>` +
      `<div class="ctl-list">${head}${top}<div class="ctl-row ctl-head"><span></span><span>${esc(t('ctl.keyboard'))}</span><span>${esc(t('ctl.gamepad'))}</span></div>${rows}${reset}</div></div>` +
      wait +
      `<div class="screen-hint"><span>${esc(t('cp.editHint'))}</span></div>`;
    this.el.querySelector<HTMLElement>('.ctl-row.sel')?.scrollIntoView({ block: 'nearest' });
    if (this.naming) {
      const f = this.el.querySelector<HTMLInputElement>('.cp-name-input')!;
      f.focus({ preventScroll: true });
      f.select();
    }
  }

  /** Lista osób: zalogowani gracze i przeglądarka (goście bez logowania). */
  private renderPeople(): void {
    const rows = this.prefs
      .people()
      .map(
        (x, i) =>
          `<div class="ctl-row cp-item${i === this.peopleSel ? ' sel' : ''}" data-i="${i}"><span>${esc(x.name)}</span>` +
          `<span class="ctl-v">${esc(t('cp.people.count', { n: this.prefs.controlsOf(x.owner).length }))}</span></div>`,
      )
      .join('');
    this.el.innerHTML =
      `<div class="hx-frame ctl-frame"><div class="hx-title">${esc(t('cp.people.title'))}</div>` +
      `<div class="ctl-list cp-list cp-people">${rows}<div class="cp-people-info">${esc(t('cp.people.info'))}</div></div></div>` +
      `<div class="screen-hint"><span>${esc(t('cp.people.hint'))}</span></div>`;
  }

  private navPeople(n: Nav): void {
    const people = this.prefs.people();
    switch (n) {
      case 'up':
      case 'down':
        this.peopleSel = (this.peopleSel + (n === 'up' ? -1 : 1) + people.length) % people.length;
        this.actions.sfx('move');
        return this.render();
      case 'confirm':
        this.owner = people[this.peopleSel]?.owner ?? null;
        this.picking = false;
        this.selected = this.listSelected = 0;
        this.actions.sfx('confirm');
        return this.render();
      case 'back':
        this.actions.sfx('back');
        return this.actions.back();
    }
  }

  private renderList(): void {
    const rows = this.list
      .map(
        (p, i) =>
          `<div class="ctl-row cp-item${i === this.selected ? ' sel' : ''}" data-i="${i}"><span>${esc(controlName(p, this.list))}</span>` +
          `<span class="ctl-v">${esc(fretSummary(p))}</span></div>`,
      )
      .join('');
    const add =
      this.list.length < MAX_CONTROL_PROFILES
        ? `<div class="ctl-row ctl-reset${this.selected === this.list.length ? ' sel' : ''}" data-i="${this.list.length}"><span>${esc(t('cp.new'))}</span></div>`
        : '';
    const hid = this.hidRow < 0 ? '' : `<div class="ctl-row ctl-reset${this.selected === this.hidRow ? ' sel' : ''}" data-i="${this.hidRow}"><span>${esc(t('cp.hid'))}</span></div>`;
    const copy = `<div class="ctl-row ctl-reset${this.selected === this.copyRow ? ' sel' : ''}" data-i="${this.copyRow}"><span>${esc(t('cp.copy'))}</span></div>`;
    const whose = this.prefs.perPlayer ? ` · ${this.ownerName()}` : '';
    this.el.innerHTML =
      `<div class="hx-frame ctl-frame"><div class="hx-title">${esc(t('cp.title') + whose)}</div>` +
      `<div class="ctl-list cp-list"><div class="ctl-row ctl-head"><span></span><span>${esc(t('cp.keys'))}</span></div>${rows}${add}${hid}${copy}</div></div>` +
      (this.info ? `<div class="ctl-wait">${esc(this.info)}</div>` : '') +
      `<div class="screen-hint"><span>${esc(t('cp.listHint'))}</span></div>`;
  }

  nav(n: Nav): void {
    if (this.waiting || this.naming || this.wizard) return;
    if (this.picking) return this.navPeople(n);
    if (!this.editing) return this.navList(n);
    const p = this.editing;
    switch (n) {
      case 'up':
      case 'down':
        this.selected = (this.selected + (n === 'up' ? -1 : 1) + this.editCount) % this.editCount;
        this.actions.sfx('move');
        return this.render();
      case 'confirm':
        if (this.selected === 0) {
          this.naming = true;
          this.actions.sfx('confirm');
          return this.render();
        }
        if (this.selected === this.resetRow) return this.resetAll();
        if (this.selected === this.wizardRow) return this.startWizard();
        if (this.selected === this.rumbleRow) return this.toggleRumble();
        if (this.selected === this.tiltRow) return this.stepTilt(1);
        return this.startCapture(GAME_ACTIONS[this.selected - this.firstAction]);
      case 'del':
        if (this.selected === 0) {
          p.name = null;
        } else if (this.selected === this.resetRow) {
          return this.resetAll();
        } else if (this.selected === this.wizardRow) {
          return;
        } else if (this.selected === this.rumbleRow) {
          delete p.rumble;
        } else if (this.selected === this.tiltRow) {
          delete p.tilt;
        } else {
          const a = GAME_ACTIONS[this.selected - this.firstAction];
          const d = templateBindings(p.template);
          p.bindings.keyboard[a] = d.keyboard[a];
          p.bindings.gamepad[a] = d.gamepad[a];
        }
        this.actions.sfx('back');
        this.changed();
        return this.render();
      case 'left':
      case 'right':
        if (this.selected === this.rumbleRow) return this.toggleRumble();
        if (this.selected === this.tiltRow) return this.stepTilt(n === 'left' ? -1 : 1);
        return;
      case 'back':
        this.actions.sfx('back');
        this.editing = null;
        this.selected = this.listSelected;
        return this.render();
    }
  }

  private navList(n: Nav): void {
    this.info = '';
    switch (n) {
      case 'up':
      case 'down':
        this.selected = (this.selected + (n === 'up' ? -1 : 1) + this.listCount) % this.listCount;
        this.actions.sfx('move');
        return this.render();
      case 'confirm':
        if (this.selected === this.copyRow) {
          const text = padReport();
          this.actions.sfx(text ? 'confirm' : 'error');
          void (text ? copyText(text) : Promise.resolve(false)).then((ok) => {
            this.info = t(ok ? 'cp.copyOk' : 'cp.copyNo');
            this.render();
          });
          return;
        }
        if (this.selected === this.hidRow) {
          this.actions.sfx('confirm');
          void requestHidGuitar().then((ok) => {
            this.info = t(ok ? 'cp.hidOk' : 'cp.hidNo');
            this.render();
          });
          return;
        }
        if (this.selected === this.list.length) {
          // Nowy profil: kopia zaznaczonego wcześniej układu klawiatury nie ma sensu, więc czysty układ pierwszego wzoru.
          // Przy podłączonej gitarze nowy profil jest od razu gotowym profilem gitary.
          const guitar = allGamepads().find((g) => g && isGuitarId(g.id));
          const cp = newControlProfile(guitar ? 'guitar' : 'custom');
          if (guitar) cp.name = guitarProfileName(guitarOf(guitar.id));
          this.list.push(cp);
          this.changed();
        }
        this.listSelected = this.selected;
        this.editing = this.list[this.selected];
        this.selected = 0;
        this.actions.sfx('confirm');
        return this.render();
      case 'del':
        if (this.selected >= this.list.length) return;
        if (this.list.length <= MIN_CONTROL_PROFILES) {
          this.info = t('cp.minInfo', { n: MIN_CONTROL_PROFILES });
          this.actions.sfx('error');
          return this.render();
        }
        {
          const [gone] = this.list.splice(this.selected, 1);
          this.prefs.forget(this.owner, gone.id);
          this.selected = Math.min(this.selected, this.listCount - 1);
          this.actions.sfx('back');
          this.changed();
          return this.render();
        }
      case 'back':
        this.actions.sfx('back');
        // Przy zalogowanych wracamy do listy osób.
        if (this.prefs.perPlayer) {
          this.picking = true;
          return this.render();
        }
        return this.actions.back();
    }
  }

  private resetAll(): void {
    if (!this.editing) return;
    this.editing.bindings = templateBindings(this.editing.template);
    this.actions.sfx('confirm');
    this.changed();
    this.render();
  }

  private startWizard(): void {
    this.wizard = { step: 0, rests: new Map(), pad: null, found: {}, release: true };
    this.actions.sfx('confirm');
    this.input.padMonitor = (pads) => this.onWizardPads(pads);
    this.render();
  }

  /** Co odczyt padów (co 4 ms): czekamy na puszczenie, potem bierzemy pierwszą rozpoznaną rzecz. */
  private onWizardPads(pads: Gamepad[]): void {
    const w = this.wizard;
    if (!w) return;
    // Spoczynek osi pada zapamiętujemy, gdy pierwszy raz go widać (przeglądarka pokazuje pad dopiero po naciśnięciu).
    for (const gp of pads) if (!w.rests.has(gp.index)) w.rests.set(gp.index, restOf(gp));
    const list = w.pad === null ? pads : pads.filter((g) => g.index === w.pad);
    if (w.release) {
      if (list.every((g) => isAtRest(w.rests.get(g.index)!, g))) w.release = false;
      return;
    }
    const done = w.step >= WIZARD_STEPS.length;
    for (const gp of list) {
      const code = detectInput(w.rests.get(gp.index)!, gp);
      if (code === null) continue;
      w.release = true;
      if (done) {
        // Na końcu: zielony próg zapisuje, czerwony anuluje (jak w grach na gitarę).
        if (code === w.found.fret0) this.finishWizard(true);
        else if (code === w.found.fret1) this.finishWizard(false);
        return;
      }
      if (Object.values(w.found).includes(code)) {
        this.actions.sfx('error');
        return;
      }
      w.found[WIZARD_STEPS[w.step]] = code;
      w.pad = gp.index;
      w.step++;
      this.actions.sfx('confirm');
      this.render();
      return;
    }
  }

  private finishWizard(save: boolean): void {
    const w = this.wizard;
    if (!w) return;
    this.wizard = null;
    this.input.padMonitor = null;
    const p = this.editing;
    if (save && p && Object.keys(w.found).length) {
      applyWizard(p.bindings, w.found);
      this.actions.sfx('confirm');
      this.changed();
    } else this.actions.sfx('back');
    this.render();
  }

  private wizardHtml(): string {
    const w = this.wizard!;
    const total = WIZARD_STEPS.length;
    const done = w.step >= total;
    const got = WIZARD_STEPS.slice(0, w.step)
      .map((a) => {
        const c = w.found[a];
        return `<span class="wiz-got${c === undefined ? ' skip' : ''}">${esc(t(`act.${a}` as TKey))}: ${esc(c === undefined ? t('wiz.skipped') : padLabel(c))}</span>`;
      })
      .join('');
    const action = WIZARD_STEPS[w.step];
    const prompt = done
      ? `<div class="wiz-prompt">${esc(t('wiz.done'))}</div>`
      : `<div class="wiz-step">${esc(t('wiz.progress', { n: w.step + 1, total }))}</div><div class="wiz-prompt wiz-${action}">${esc(t(`wiz.step.${action}` as TKey))}</div>`;
    const note = w.step === 0 ? `<div class="wiz-note">${esc(t('wiz.note'))}</div>` : '';
    return (
      `<div class="ctl-wait ctl-wiz"><div class="wiz-title">${esc(t('wiz.title'))}</div>${prompt}${note}` +
      (got ? `<div class="wiz-list">${got}</div>` : '') +
      `<div class="wiz-hint">${esc(t(done ? 'wiz.doneHint' : 'wiz.hint'))}</div></div>`
    );
  }

  private startCapture(action: GameAction): void {
    const p = this.editing;
    if (!p) return;
    this.waiting = action;
    this.actions.sfx('confirm');
    this.render();
    // Po klatce, żeby Enter / A, które otworzyły zmianę, nie zostały od razu przypisane.
    setTimeout(() => {
      if (this.waiting !== action) return;
      this.input.captureNext((device, code) => {
        this.waiting = null;
        if (device === 'keyboard' && code === 'Escape' && action !== 'pause') {
          this.actions.sfx('back');
        } else {
          const r = device === 'keyboard' ? toggleBinding(p.bindings, 'keyboard', action, code as string) : toggleBinding(p.bindings, 'gamepad', action, code as number);
          this.actions.sfx(r === 'added' ? 'confirm' : 'back');
          this.changed();
        }
        this.render();
      });
    }, 150);
  }
}

/** Co widzi gra: nazwa, przyciski, osie i surowe raporty (bez danych gracza). */
function padReport(): string {
  const pads = [...(navigator.getGamepads?.() ?? []), ...allGamepads().filter((g) => g && g.index >= 16)].filter((g): g is Gamepad => !!g && g.connected);
  if (!pads.length && !hidRaw().length) return '';
  return [
    `Ultra Hero ${__APP_VERSION__}`,
    ...pads.map((g) => `${g.id} [${g.mapping || '-'}]\n  B: ${g.buttons.map((b, i) => (b.value ? `${i}=${b.value.toFixed(2)}` : '')).filter(Boolean).join(' ') || '-'} / ${g.buttons.length}\n  A: ${g.axes.map((a) => a.toFixed(2)).join(' ')}`),
    ...Object.values(desktopRaw()).map((r) => `GI: ${r}`),
    ...hidRaw().map((r) => `HID: ${r}`),
  ].join('\n');
}

/** Schowek; na stronie po http nie ma `clipboard`, wtedy przez pole tekstowe. */
export async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    const el = document.createElement('textarea');
    el.value = text;
    document.body.appendChild(el);
    el.select();
    const ok = document.execCommand('copy');
    el.remove();
    return ok;
  }
}
