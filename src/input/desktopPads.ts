// Gitary Xbox One z aplikacji na komputer (autor 2026-12-13).
//
// Gitary Rock Band 4 / Guitar Hero Live na Xbox One (np. PDP Jaguar przez adapter Xbox) Windows podaje
// tylko przez GameInput i tylko aktywnemu oknu, więc przeglądarka ich nie widzi. Aplikacja (Electron)
// czyta je modułem natywnym (`native/gameinput`) i przysyła stan; tu robimy z nich obiekty jak `Gamepad`,
// które `InputManager` łączy z padami przeglądarki. Kreator gitary i profile sterowania działają bez zmian.
// SPDX-License-Identifier: GPL-3.0-or-later

import { guitarByIds, guitarPad, idsOf, normalizeGuitar, xboxOneState } from './knownGuitars';
import { hidGuitarKeys, hidPads } from './hidGuitars';

/** Stan kontrolera z aplikacji (`native/gameinput` → `electron/main.mjs`). */
interface DesktopGuitar {
  id: string;
  name: string;
  vid: number;
  pid: number;
  /** Przyciski jako "0101…". */
  buttons?: string;
  /** Osie GameInput 0..1. */
  axes?: number[];
  /** Pozycje przełączników kierunków (GameInputSwitchPosition: 0 środek, 1 góra, 2 góra-prawo … 8 góra-lewo). */
  switches?: number[];
  /** Surowy raport urządzenia: "id:hex". */
  raw?: string;
}

interface Bridge {
  guitarsAvailable?: () => boolean;
  onGuitars?: (cb: (json: string) => void) => void;
}

/** Numery padów z aplikacji zaczynają się dalej niż pady przeglądarki (Gamepad.index 0–3). */
const FIRST_INDEX = 16;

const pads = new Map<string, Gamepad>();
const indexOf = new Map<string, number>();
let lastRaw: Record<string, string> = {};

const button = (pressed: boolean, value = pressed ? 1 : 0): GamepadButton => ({ pressed, touched: pressed, value });

/** Przełącznik kierunków jako 4 przyciski (góra, prawo, dół, lewo). */
function switchButtons(pos: number): boolean[] {
  return [pos === 8 || pos === 1 || pos === 2, pos >= 2 && pos <= 4, pos >= 4 && pos <= 6, pos >= 6 && pos <= 8];
}

const hex4 = (n: number) => n.toString(16).padStart(4, '0');

/** Ostatni pełny raport gitary (GameInput w spoczynku podaje raport pusty). */
const lastReport = new Map<string, number[]>();

/** Znana gitara Xbox One (raport GIP 0x20): układ w `xboxOneState`, sprawdzony na PDP Jaguar 2026-12-13. */
function knownGuitar(g: DesktopGuitar, index: number): Gamepad | null {
  const model = guitarByIds(g.vid, g.pid);
  if (!model) return null;
  const [id, hex = ''] = (g.raw ?? '').split(':');
  if (id !== '32') return null;
  if (hex.length >= 20) lastReport.set(g.id, [...Array(hex.length >> 1)].map((_, i) => parseInt(hex.slice(i * 2, i * 2 + 2), 16)));
  const s = xboxOneState(lastReport.get(g.id) ?? Array<number>(10).fill(0), model.stick);
  return s && guitarPad(s, { id: `${model.name} Guitar (Ultra Hero GameInput, Vendor: ${hex4(g.vid)} Product: ${hex4(g.pid)})`, index, timestamp: performance.now() });
}

function toGamepad(g: DesktopGuitar, index: number): Gamepad {
  const known = knownGuitar(g, index);
  if (known) return known;
  const bits = [...(g.buttons ?? '')].map((c) => c === '1');
  for (const s of g.switches ?? []) bits.push(...switchButtons(s));
  const label = g.name || 'Xbox One controller';
  const pad = {
    id: `${label} (Ultra Hero GameInput, Vendor: ${hex4(g.vid)} Product: ${hex4(g.pid)})`,
    index,
    connected: true,
    mapping: '' as GamepadMappingType,
    timestamp: performance.now(),
    buttons: bits.map((b) => button(b)),
    // GameInput podaje osie 0..1, Gamepad API -1..1.
    axes: (g.axes ?? []).map((a) => a * 2 - 1),
    vibrationActuator: null,
    hapticActuators: [],
  };
  return pad as unknown as Gamepad;
}

function update(json: string): void {
  let list: DesktopGuitar[];
  try {
    list = JSON.parse(json) as DesktopGuitar[];
  } catch {
    return;
  }
  const seen = new Set<string>();
  const raw: Record<string, string> = {};
  for (const g of list) {
    seen.add(g.id);
    if (!indexOf.has(g.id)) {
      const used = new Set(indexOf.values());
      let i = FIRST_INDEX;
      while (used.has(i)) i++;
      indexOf.set(g.id, i);
    }
    pads.set(g.id, toGamepad(g, indexOf.get(g.id)!));
    if (g.raw) raw[g.id] = g.raw;
  }
  for (const id of [...pads.keys()]) if (!seen.has(id)) (pads.delete(id), lastReport.delete(id));
  lastRaw = raw;
}

let started = false;

/** Podłącza gitary z aplikacji (bez aplikacji nic nie robi). */
export function startDesktopPads(): boolean {
  if (started) return true;
  const bridge = (window as unknown as { ultraHeroDesktop?: Bridge }).ultraHeroDesktop;
  if (!bridge?.onGuitars || !bridge.guitarsAvailable?.()) return false;
  started = true;
  bridge.onGuitars(update);
  return true;
}

/** Wirtualne pady z gitar aplikacji (puste bez aplikacji). */
export function desktopPads(): Gamepad[] {
  return [...pads.values()];
}

/** Surowe raporty gitar (do nakładki F3 i dopasowania whammy / przechyłu). */
export function desktopRaw(): Record<string, string> {
  return lastRaw;
}

/** Wszystkie pady: przeglądarki (gitary PlayStation i Wii w układzie gry), z aplikacji i z WebHID. */
export function allGamepads(): (Gamepad | null)[] {
  const hid = hidPads();
  const taken = hidGuitarKeys();
  const browser = [...(navigator.getGamepads?.() ?? [])].map((g) => (g ? (taken.size && taken.has(idsOf(g.id)) ? null : normalizeGuitar(g)) : null));
  return pads.size || hid.length ? [...browser, ...pads.values(), ...hid] : browser;
}
