/**
 * Profile sterowania (prośba autora 2026-12-10): nazwane zestawy przypisań klawiatury i pada razem z trybem gry
 * (gamepad mode albo ze strumem). Pod grę wieloosobową jest ich co najmniej 4; gracz wybiera profil tuż przed grą,
 * także solo (ktoś inny siada do gry i woli swoje przyciski albo tryb).
 */
import { GAME_ACTIONS, defaultBindings, keyLabel, normalizeBindings, padLabel, type Bindings, type GameAction } from './input';
import { TILT_CODES, WHAMMY_CODE } from './knownGuitars';
import { t, type Key } from '../i18n';

/**
 * Wzór, z którego profil powstał: od niego zależą domyślne przypisania i nazwa (gdy gracz jej nie zmienił).
 * Autor 2026-12-10: dwa profile klawiatury (Klawiatura 1 = główna, Klawiatura 2 = klawiatura numeryczna) i dwa pada.
 */
export type ControlTemplate = 'kb1' | 'kb2' | 'pad1' | 'pad2' | 'guitar' | 'custom';

export interface ControlProfile {
  id: string;
  template: ControlTemplate;
  /** Własna nazwa; `null` = nazwa domyślna wzoru w bieżącym języku. */
  name: string | null;
  /** true = gamepad mode (nutę gra wciśnięcie progu), false = ze strumem. */
  gamepadMode: boolean;
  /** Wibracja pada przy pudle (autor 2026-12-16); brak = włączona. */
  rumble?: boolean;
  /** Próg przechyłu gitary (0–1); brak = zwykły. */
  tilt?: number;
  bindings: Bindings;
  /** Wersja domyślnych przypisań wzoru, z którą profil był zapisany (`DEFAULTS_VERSION`). */
  defaults?: number;
}

/**
 * 2 (autor 2026-12-10, 0.2.15): Klawiatura 1 i 2 bez pada; Klawiatura 2 na . / Num 1 2 3 (strum Num Enter / Num 9,
 * Ultra Num 0, whammy prawy Shift); Pad 2 = „Pad XBOX - A w środku” (progi LT LB A RB RT).
 */
export const DEFAULTS_VERSION = 2;

/** Najmniej profili (4 graczy przy jednym komputerze); więcej można dodać w ustawieniach. */
export const MIN_CONTROL_PROFILES = 4;
export const MAX_CONTROL_PROFILES = 8;

/** Progi przechyłu do wyboru: lekki, zwykły, mocny. */
export const TILTS = [0.4, 0.6, 0.8];

const keys = (frets: string[], rest: Partial<Record<GameAction, string[]>>): Record<GameAction, string[]> => {
  const k = {} as Record<GameAction, string[]>;
  for (const a of GAME_ACTIONS) k[a] = [];
  frets.forEach((code, i) => (k[`fret${i}` as GameAction] = [code]));
  return { ...k, ...rest };
};

function emptyPad(): Record<GameAction, number[]> {
  const empty = {} as Record<GameAction, number[]>;
  for (const a of GAME_ACTIONS) empty[a] = [];
  return empty;
}

/** Przypisania Klawiatury 2 sprzed 0.2.15 (do rozpoznania niezmienionych profili). */
const OLD_KB2 = keys(['Numpad7', 'Numpad8', 'Numpad9', 'NumpadSubtract', 'NumpadAdd'], {
  strumUp: ['NumpadDecimal'],
  strumDown: ['Numpad0'],
  ultra: ['NumpadEnter'],
  whammy: ['Numpad1'],
  pause: ['Escape'],
});

/**
 * Domyślne przypisania wzoru (autor 2026-12-10, 0.2.15): profile klawiatury mają tylko klawiaturę,
 * profile pada tylko pada (i Esc do pauzy).
 */
export function templateBindings(template: ControlTemplate): Bindings {
  const pad = defaultBindings().gamepad;
  switch (template) {
    case 'kb1':
      return { keyboard: defaultBindings().keyboard, gamepad: emptyPad() };
    case 'kb2':
      // Prawa strona klawiatury: progi . / Num 1 Num 2 Num 3, strum Num Enter / Num 9, Ultra Num 0, whammy prawy Shift.
      return {
        keyboard: keys(['Period', 'Slash', 'Numpad1', 'Numpad2', 'Numpad3'], {
          strumUp: ['Numpad9'],
          strumDown: ['NumpadEnter'],
          ultra: ['Numpad0'],
          whammy: ['ShiftRight'],
          pause: ['Escape'],
        }),
        gamepad: emptyPad(),
      };
    case 'pad1':
      return { keyboard: keys([], { pause: ['Escape'] }), gamepad: pad };
    case 'pad2':
      // „Pad XBOX - A w środku”: żółty na A, niebieski RB, pomarańczowy RT.
      return { keyboard: keys([], { pause: ['Escape'] }), gamepad: { ...pad, fret2: [0], fret3: [5], fret4: [7] } };
    case 'guitar':
      // Gotowy profil każdej znanej gitary (0.6.1): jeden układ z `knownGuitars.ts`, Ultra przechyłem albo Select / View.
      return {
        keyboard: keys([], { pause: ['Escape'] }),
        gamepad: { ...emptyPad(), fret0: [0], fret1: [1], fret2: [3], fret3: [2], fret4: [4], strumUp: [12], strumDown: [13], ultra: [...TILT_CODES, 8], whammy: [WHAMMY_CODE], pause: [9] },
      };
    case 'custom':
      // Nowy profil jest pusty (autor 2026-12-10): gracz sam przypisuje klawisze i przyciski.
      return { keyboard: keys([], {}), gamepad: emptyPad() };
    default:
      return defaultBindings();
  }
}

/** Te same przypisania (kolejność kodów bez znaczenia). */
function sameMap<T>(a: Record<GameAction, T[]>, b: Record<GameAction, T[]>): boolean {
  return GAME_ACTIONS.every((x) => a[x].length === b[x].length && a[x].every((c) => b[x].includes(c)));
}

/**
 * Profile zapisane przed nowymi domyślnymi (wersja < 2): niezmienione przypisania wzoru przechodzą na nowe,
 * zmienione przez gracza zostają.
 */
function migrateDefaults(p: ControlProfile): ControlProfile {
  if ((p.defaults ?? 1) >= DEFAULTS_VERSION || p.template === 'custom') return { ...p, defaults: DEFAULTS_VERSION };
  const oldPad = defaultBindings().gamepad;
  const now = templateBindings(p.template);
  const b = p.bindings;
  if ((p.template === 'kb1' || p.template === 'kb2') && sameMap(b.gamepad, oldPad)) b.gamepad = now.gamepad;
  if (p.template === 'kb2' && sameMap(b.keyboard, OLD_KB2)) b.keyboard = now.keyboard;
  if (p.template === 'pad2' && sameMap(b.gamepad, oldPad)) b.gamepad = now.gamepad;
  return { ...p, defaults: DEFAULTS_VERSION };
}

/** Najdłuższa nazwa profilu sterowania. */
export const NAME_MAX = 40;
/** Nazwa profilu dla rozpoznanej gitary, np. „Gitara PDP Jaguar” (autor 2026-12-25); null = model nieznany. */
export const guitarProfileName = (model: { name: string } | null | undefined): string | null =>
  model ? `${t('cp.default.guitar')} ${model.name}`.slice(0, NAME_MAX).trim() : null;

export function newControlProfile(template: ControlTemplate, id = `cp-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`): ControlProfile {
  return { id, template, name: null, gamepadMode: template !== 'guitar', bindings: templateBindings(template), defaults: DEFAULTS_VERSION };
}

/** Cztery profile na start: Klawiatura 1, Klawiatura 2 (numeryczna), Pad 1, Pad 2. */
export function defaultControlProfiles(): ControlProfile[] {
  return (['kb1', 'kb2', 'pad1', 'pad2'] as const).map((tpl) => newControlProfile(tpl, tpl));
}

const TEMPLATES: ControlTemplate[] = ['kb1', 'kb2', 'pad1', 'pad2', 'guitar', 'custom'];

/**
 * Pierwsza wersja profili (kb1, kb2 = prawa strona klawiatury, numpad, pad) → obecna: nieprzemianowana „prawa
 * strona” znika, numpad staje się Klawiaturą 2, pad Padem 1 (własne przypisania zostają).
 */
function migrateFirstLayout(list: Partial<ControlProfile>[]): Partial<ControlProfile>[] {
  if (!list.some((p) => (p?.template as string) === 'numpad' || (p?.template as string) === 'pad')) return list;
  const out: Partial<ControlProfile>[] = [];
  for (const p of list) {
    if (!p) continue;
    const tpl = p.template as string;
    if (tpl === 'kb2') {
      if (p.name) out.push({ ...p, id: `cp-${p.id}`, template: 'custom' });
    } else if (tpl === 'numpad') out.push({ ...p, id: p.id === 'numpad' ? 'kb2' : p.id, template: 'kb2' });
    else if (tpl === 'pad') out.push({ ...p, id: p.id === 'pad' ? 'pad1' : p.id, template: 'pad1' });
    else out.push(p);
  }
  const order = ['kb1', 'kb2', 'pad1'];
  return out.sort((a, b) => (order.indexOf(a.id!) + 1 || 99) - (order.indexOf(b.id!) + 1 || 99));
}

/** Sprawdza zapisane profile i uzupełnia brakujące (co najmniej `MIN_CONTROL_PROFILES`). */
export function normalizeControlProfiles(saved: unknown): ControlProfile[] {
  const list: ControlProfile[] = [];
  if (Array.isArray(saved)) {
    for (const p of migrateFirstLayout(saved as Partial<ControlProfile>[])) {
      if (!p || typeof p.id !== 'string' || list.some((q) => q.id === p.id)) continue;
      const template = TEMPLATES.includes(p.template as ControlTemplate) ? (p.template as ControlTemplate) : 'custom';
      list.push(
        migrateDefaults({
          id: p.id,
          template,
          name: typeof p.name === 'string' && p.name.trim() ? p.name.trim().slice(0, NAME_MAX) : null,
          gamepadMode: p.gamepadMode !== false,
          ...(p.rumble === false ? { rumble: false } : {}),
          ...(TILTS.includes(p.tilt as number) ? { tilt: p.tilt } : {}),
          bindings: normalizeBindingsFor(template, p.bindings),
          defaults: typeof p.defaults === 'number' ? p.defaults : 1,
        }),
      );
      if (list.length >= MAX_CONTROL_PROFILES) break;
    }
  }
  for (const d of defaultControlProfiles()) {
    if (list.length >= MIN_CONTROL_PROFILES) break;
    if (!list.some((p) => p.id === d.id)) list.push(d);
  }
  while (list.length < MIN_CONTROL_PROFILES) list.push(newControlProfile('custom'));
  return list;
}

/** Jak `normalizeBindings`, ale braki uzupełnia z wzoru profilu. */
function normalizeBindingsFor(template: ControlTemplate, saved: Partial<Bindings> | undefined): Bindings {
  const base = templateBindings(template);
  const n = normalizeBindings(saved);
  for (const a of GAME_ACTIONS) {
    if (!Array.isArray(saved?.keyboard?.[a])) n.keyboard[a] = base.keyboard[a];
    if (!Array.isArray(saved?.gamepad?.[a])) n.gamepad[a] = base.gamepad[a];
  }
  return n;
}

/**
 * Dokłada albo zabiera klawisz akcji (prośba autora: akcja może mieć kilka klawiszy). Klawisz, który już był
 * przy tej akcji, jest zdejmowany; nowy zabieramy innym akcjom tego profilu (jeden klawisz = jedna akcja).
 */
export function toggleBinding<D extends 'keyboard' | 'gamepad'>(b: Bindings, device: D, action: GameAction, code: Bindings[D][GameAction][number]): 'added' | 'removed' {
  const map = b[device] as Record<GameAction, (string | number)[]>;
  if (map[action].includes(code)) {
    map[action] = map[action].filter((c) => c !== code);
    return 'removed';
  }
  for (const a of GAME_ACTIONS) map[a] = map[a].filter((c) => c !== code);
  map[action] = [...map[action], code];
  return 'added';
}

/** Nazwa do pokazania: własna albo domyślna wzoru w bieżącym języku. */
export function controlName(p: ControlProfile, list: readonly ControlProfile[]): string {
  if (p.name) return p.name;
  if (p.template === 'custom') return t('cp.default.custom', { n: list.indexOf(p) + 1 });
  return t(`cp.default.${p.template}` as Key);
}

/** Krótki opis progów profilu (klawiatura, a bez klawiatury pad), np. „A S D F G”. */
export function fretSummary(p: ControlProfile): string {
  const frets = (['fret0', 'fret1', 'fret2', 'fret3', 'fret4'] as const);
  const kb = frets.map((a) => p.bindings.keyboard[a][0]);
  if (kb.some(Boolean)) return kb.map((c) => (c ? keyLabel(c) : '—')).join(' ');
  return frets.map((a) => (p.bindings.gamepad[a][0] !== undefined ? padLabel(p.bindings.gamepad[a][0]) : '—')).join(' ');
}
