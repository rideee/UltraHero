/** Kody pada: przyciski, gałki, dowolne osie i przełączniki kierunków jako jeden rodzaj numerów. */

/**
 * Gałki pada jako wirtualne przyciski (numery od 100): wychylenie w jedną stronę to „wciśnięcie”, a stopień
 * wychylenia to wartość 0–1 (whammy). Przypisuje się je jak zwykłe przyciski.
 */
export const STICK = {
  lsUp: 100,
  lsDown: 101,
  lsLeft: 102,
  lsRight: 103,
  rsUp: 104,
  rsDown: 105,
  rsLeft: 106,
  rsRight: 107,
} as const;
export const STICK_FIRST = 100;
export const STICK_COUNT = 8;
export const STICK_NAMES = ['LS↑', 'LS↓', 'LS←', 'LS→', 'RS↑', 'RS↓', 'RS←', 'RS→'];

/** Wychylenie gałki w kierunku wirtualnego przycisku `v` (0–1, z martwą strefą). */
function stickValue(gp: Gamepad, v: number): number {
  const i = v - STICK_FIRST;
  const ax = gp.axes[(i < 4 ? 0 : 2)] ?? 0;
  const ay = gp.axes[(i < 4 ? 1 : 3)] ?? 0;
  const raw = [-ay, ay, -ax, ax][i % 4];
  return Math.max(0, Math.min(1, (raw - 0.25) / 0.65));
}

/**
 * Dowolne osie pada jako wirtualne przyciski (autor 2026-12-10, 0.3: gitary USB). Przypisuje je kreator gitary:
 * - `AXIS_HALF + oś·2 + (1 = w plus, 0 = w minus)`: wychylenie od środka (jak gałki), np. przechył gitary;
 * - `AXIS_FULL + oś·2 + kierunek`: cały zakres osi, która w spoczynku stoi na drugim końcu (whammy wielu gitar
 *   leży na −1 i idzie do +1; z połową zakresu połowa ruchu dźwigni nic by nie dawała);
 * - `HAT + oś·4 + kierunek (0 góra, 1 dół, 2 lewo, 3 prawo)`: przełącznik kierunków zgłaszany jako jedna oś
 *   (gitary DirectInput w Chrome: osiem położeń od −1 do 1 co 2/7, wolny powyżej 1), tak bywa podany strum.
 */
export const AXIS_HALF = 200;
export const AXIS_FULL = 300;
export const HAT = 400;
const MAX_AXES = 16;

/** To, czego potrzebujemy z `Gamepad` (testy podają zwykły obiekt). */
export interface PadLike {
  readonly buttons: readonly { readonly pressed: boolean; readonly value: number }[];
  readonly axes: readonly number[];
}

/** Położenie przełącznika kierunków (0 góra, 1 góra-prawo … 7 góra-lewo) albo null = wolny. */
export function hatPosition(v: number): number | null {
  if (!(v >= -1.05 && v <= 1.05)) return null;
  return Math.round((v + 1) * 3.5) % 8;
}
const HAT_DIRS = [
  [7, 0, 1],
  [3, 4, 5],
  [5, 6, 7],
  [1, 2, 3],
];

/** Wartość 0–1 dowolnego kodu pada: przycisku (spust analogowy), gałki, osi albo kierunku przełącznika. */
export function padCodeValue(gp: PadLike, code: number): number {
  if (code < STICK_FIRST) return gp.buttons[code]?.value ?? 0;
  if (code < STICK_FIRST + STICK_COUNT) return stickValue(gp as Gamepad, code);
  if (code >= HAT && code < HAT + MAX_AXES * 4) {
    const pos = hatPosition(gp.axes[(code - HAT) >> 2] ?? 2);
    return pos !== null && HAT_DIRS[(code - HAT) & 3].includes(pos) ? 1 : 0;
  }
  const full = code >= AXIS_FULL;
  const i = code - (full ? AXIS_FULL : AXIS_HALF);
  if (i < 0 || i >= MAX_AXES * 2) return 0;
  const v = gp.axes[i >> 1] ?? 0;
  if (Math.abs(v) > 1.05) return 0;
  const raw = i & 1 ? v : -v;
  return Math.max(0, Math.min(1, full ? (raw + 1) / 2 : (raw - 0.25) / 0.65));
}

/** Czy kod jest „wciśnięty” (z histerezą, żeby drżąca oś nie dawała serii uderzeń). */
export function padCodePressed(gp: PadLike, code: number, was: boolean): boolean {
  if (code < STICK_FIRST) return gp.buttons[code]?.pressed ?? false;
  const v = padCodeValue(gp, code);
  if (code >= HAT) return v > 0.5;
  if (code >= AXIS_FULL) return was ? v > 0.4 : v > 0.6;
  if (code >= AXIS_HALF) return was ? v > 0.15 : v > 0.38;
  return was ? v > 0.15 : v > 0.38;
}

