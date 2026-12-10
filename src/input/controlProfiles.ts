/**
 * Profile sterowania (prośba autora 2026-12-10): nazwane zestawy przypisań klawiatury i pada razem z trybem gry
 * (gamepad mode albo ze strumem). Pod grę wieloosobową jest ich co najmniej 4; gracz wybiera profil tuż przed grą,
 * także solo (ktoś inny siada do gry i woli swoje przyciski albo tryb).
 */
import { GAME_ACTIONS, defaultBindings, keyLabel, normalizeBindings, padLabel, type Bindings, type GameAction } from './input';
import { t, type Key } from '../i18n';

/** Wzór, z którego profil powstał: od niego zależą domyślne przypisania i nazwa (gdy gracz jej nie zmienił). */
export type ControlTemplate = 'kb1' | 'kb2' | 'numpad' | 'pad' | 'custom';

export interface ControlProfile {
  id: string;
  template: ControlTemplate;
  /** Własna nazwa; `null` = nazwa domyślna wzoru w bieżącym języku. */
  name: string | null;
  /** true = gamepad mode (nutę gra wciśnięcie progu), false = ze strumem. */
  gamepadMode: boolean;
  bindings: Bindings;
}

/** Najmniej profili (4 graczy przy jednym komputerze); więcej można dodać w ustawieniach. */
export const MIN_CONTROL_PROFILES = 4;
export const MAX_CONTROL_PROFILES = 8;

const keys = (frets: string[], rest: Partial<Record<GameAction, string[]>>): Record<GameAction, string[]> => {
  const k = {} as Record<GameAction, string[]>;
  for (const a of GAME_ACTIONS) k[a] = [];
  frets.forEach((code, i) => (k[`fret${i}` as GameAction] = [code]));
  return { ...k, ...rest };
};

/** Domyślne przypisania wzoru. Pad jest wszędzie ten sam, więc każdy profil działa też na padzie. */
export function templateBindings(template: ControlTemplate): Bindings {
  const pad = defaultBindings().gamepad;
  switch (template) {
    case 'kb2':
      // Drugi gracz po prawej stronie klawiatury (działa też na laptopie bez klawiatury numerycznej).
      return {
        keyboard: keys(['KeyH', 'KeyJ', 'KeyK', 'KeyL', 'Semicolon'], {
          strumUp: ['ArrowUp'],
          strumDown: ['ArrowDown'],
          ultra: ['Slash'],
          whammy: ['ShiftRight'],
          pause: ['Escape'],
        }),
        gamepad: pad,
      };
    case 'numpad':
      // Klawiatura numeryczna: progi 7 8 9 − +, strum kciukiem na 0.
      return {
        keyboard: keys(['Numpad7', 'Numpad8', 'Numpad9', 'NumpadSubtract', 'NumpadAdd'], {
          strumUp: ['NumpadDecimal'],
          strumDown: ['Numpad0'],
          ultra: ['NumpadEnter'],
          whammy: ['Numpad1'],
          pause: ['Escape'],
        }),
        gamepad: pad,
      };
    case 'pad':
      return { keyboard: keys([], { pause: ['Escape'] }), gamepad: pad };
    default:
      return defaultBindings();
  }
}

export function newControlProfile(template: ControlTemplate, id = `cp-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`): ControlProfile {
  return { id, template, name: null, gamepadMode: true, bindings: templateBindings(template) };
}

/** Cztery profile na start: klawiatura, prawa strona klawiatury, numpad, pad. */
export function defaultControlProfiles(): ControlProfile[] {
  return (['kb1', 'kb2', 'numpad', 'pad'] as const).map((tpl) => newControlProfile(tpl, tpl));
}

const TEMPLATES: ControlTemplate[] = ['kb1', 'kb2', 'numpad', 'pad', 'custom'];

/** Sprawdza zapisane profile i uzupełnia brakujące (co najmniej `MIN_CONTROL_PROFILES`). */
export function normalizeControlProfiles(saved: unknown): ControlProfile[] {
  const list: ControlProfile[] = [];
  if (Array.isArray(saved)) {
    for (const p of saved as Partial<ControlProfile>[]) {
      if (!p || typeof p.id !== 'string' || list.some((q) => q.id === p.id)) continue;
      const template = TEMPLATES.includes(p.template as ControlTemplate) ? (p.template as ControlTemplate) : 'custom';
      list.push({
        id: p.id,
        template,
        name: typeof p.name === 'string' && p.name.trim() ? p.name.trim().slice(0, 24) : null,
        gamepadMode: p.gamepadMode !== false,
        bindings: normalizeBindingsFor(template, p.bindings),
      });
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
