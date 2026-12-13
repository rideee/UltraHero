// Gitary Xbox One z aplikacji na komputer (autor 2026-12-13).
//
// Gitary Rock Band 4 / Guitar Hero Live na Xbox One (np. PDP Jaguar przez adapter Xbox) Windows podaje
// tylko przez GameInput i tylko aktywnemu oknu, więc przeglądarka ich nie widzi. Aplikacja (Electron)
// czyta je modułem natywnym (`native/gameinput`) i przysyła stan; tu robimy z nich obiekty jak `Gamepad`,
// które `InputManager` łączy z padami przeglądarki. Kreator gitary i profile sterowania działają bez zmian.
// SPDX-License-Identifier: GPL-3.0-or-later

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

/** Przechył gitary jako przycisk: stan z histerezą na urządzenie. */
const tiltDown = new Map<string, boolean>();

/**
 * Gitara Rock Band 4 (raport GIP 0x20, 10 bajtów; sprawdzone na PDP Jaguar 2026-12-13):
 * bajty 0–1 przyciski (0x04 Menu, 0x08 View, 0x10 A, 0x20 B, 0x40 X, 0x80 Y, 0x100–0x800 krzyżak / strum góra, dół,
 * lewo, prawo, 0x1000 LB, 0x4000 dolne progi), bajt 2 przechył, bajt 3 whammy, bajt 4 przełącznik efektów,
 * bajt 5 progi górne, bajt 6 progi dolne (zielony 1, czerwony 2, żółty 4, niebieski 8, pomarańczowy 16).
 */
/** Ostatni pełny raport gitary (GameInput w spoczynku podaje raport pusty). */
const lastReport = new Map<string, number[]>();

function rb4Report(g: DesktopGuitar): number[] | null {
  if (g.vid !== 0x0e6f && g.vid !== 0x0738) return null; // PDP, Mad Catz
  const [id, hex = ''] = (g.raw ?? '').split(':');
  if (id !== '32') return null;
  if (hex.length >= 20) lastReport.set(g.id, [...Array(10)].map((_, i) => parseInt(hex.slice(i * 2, i * 2 + 2), 16)));
  return lastReport.get(g.id) ?? Array<number>(10).fill(0);
}

/**
 * Gitara RB4 jako standardowy pad, jak gitary Xbox 360 w przeglądarce: zielony A, czerwony B, żółty Y, niebieski X,
 * pomarańczowy LB, strum krzyżak góra / dół, Menu Start, View Back, whammy oś 2, przechył oś 4 (-1..1) i przycisk 17.
 * Dolne progi (solo) dają te same przyciski co górne, plus LS.
 */
function rb4Gamepad(g: DesktopGuitar, b: number[], index: number): Gamepad {
  const btn = b[0] | (b[1] << 8);
  const frets = b[5] | b[6];
  const tilt = b[2] / 255;
  const wasTilted = tiltDown.get(g.id) ?? false;
  const tilted = wasTilted ? tilt > 0.4 : tilt > 0.6;
  tiltDown.set(g.id, tilted);
  const pressed = [
    !!(frets & 1), // 0 A zielony
    !!(frets & 2), // 1 B czerwony
    !!(frets & 8), // 2 X niebieski
    !!(frets & 4), // 3 Y żółty
    !!(frets & 16), // 4 LB pomarańczowy
    !!(btn & 0x2000), // 5 RB
    false, // 6 LT
    false, // 7 RT
    !!(btn & 0x08), // 8 View
    !!(btn & 0x04), // 9 Menu
    !!(btn & 0x4000), // 10 LS: dolne progi
    !!(btn & 0x8000), // 11 RS
    !!(btn & 0x100), // 12 góra / strum w górę
    !!(btn & 0x200), // 13 dół / strum w dół
    !!(btn & 0x400), // 14 lewo
    !!(btn & 0x800), // 15 prawo
    false, // 16 Xbox
    tilted, // 17 przechył
  ];
  const pad = {
    id: `Rock Band 4 Guitar (Ultra Hero GameInput, Vendor: ${hex4(g.vid)} Product: ${hex4(g.pid)})`,
    index,
    connected: true,
    mapping: 'standard' as GamepadMappingType,
    timestamp: performance.now(),
    buttons: pressed.map((x) => button(x)),
    // Whammy i przechył jak w gitarach w przeglądarce: spoczynek -1, do końca 1.
    axes: [0, 0, (b[3] / 255) * 2 - 1, 0, tilt * 2 - 1],
    vibrationActuator: null,
    hapticActuators: [],
  };
  return pad as unknown as Gamepad;
}

function toGamepad(g: DesktopGuitar, index: number): Gamepad {
  const rb4 = rb4Report(g);
  if (rb4) return rb4Gamepad(g, rb4, index);
  const bits = [...(g.buttons ?? '')].map((c) => c === '1');
  for (const s of g.switches ?? []) bits.push(...switchButtons(s));
  const label = g.name || 'Xbox One guitar';
  const pad = {
    id: `${label} (Ultra Hero GameInput guitar, Vendor: ${hex4(g.vid)} Product: ${hex4(g.pid)})`,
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
  for (const id of [...pads.keys()]) if (!seen.has(id)) (pads.delete(id), tiltDown.delete(id), lastReport.delete(id));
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

/** Wszystkie pady: przeglądarki i z aplikacji. */
export function allGamepads(): (Gamepad | null)[] {
  const browser = navigator.getGamepads?.() ?? [];
  return pads.size ? [...browser, ...pads.values()] : [...browser];
}
