/**
 * Znane gitary (0.6.0–0.6.3, autor 2026-12-25): rozpoznanie po VID:PID albo nazwie i przełożenie na jeden wspólny
 * układ, ten sam, w którym przeglądarka pokazuje gitary Xbox 360. Dzięki temu wystarcza jeden gotowy profil:
 * zielony A 0, czerwony B 1, niebieski X 2, żółty Y 3, pomarańczowy LB 4, wybór 8, start 9, dolne progi / gałka 10,
 * strum 12 i 13, lewo 14, prawo 15, przechył 17 (wartość 0–1), whammy oś 2 (spoczynek −1, do końca 1).
 *
 * Układy danych: PlasticBand (opisy sprzętu, TheNathannator) i kod PlasticBand-Unity (MIT), patrz ASSETS.md.
 * Sprawdzona na sprzęcie jest tylko PDP Jaguar przez aplikację; reszta na raportach z opisów.
 * SPDX-License-Identifier: GPL-3.0-or-later
 */
import { AXIS_FULL, AXIS_HALF, hatPosition } from './padCodes';

export type GuitarKind = 'xboxOne' | 'xbox360' | 'ps3gh' | 'ps3rb' | 'ps4' | 'ps5';

export interface GuitarModel {
  /** `vid:pid` małymi literami; '' = rozpoznana po nazwie. */
  key: string;
  name: string;
  kind: GuitarKind;
  /** Ma gałkę, która może sterować menu. */
  stick?: boolean;
}

const LIST: [string, string, GuitarKind, boolean?][] = [
  ['0738:4161', 'Mad Catz Stratocaster (Xbox One)', 'xboxOne'],
  ['0e6f:0170', 'PDP Jaguar (Xbox One)', 'xboxOne'],
  ['0e6f:0248', 'PDP Riffmaster (Xbox)', 'xboxOne', true],
  ['3651:4161', 'CRKD (Xbox)', 'xboxOne', true],
  ['3958:4161', 'CRKD (Xbox)', 'xboxOne', true],
  ['0738:8261', 'Mad Catz Stratocaster (PS4)', 'ps4'],
  ['0e6f:0173', 'PDP Jaguar (PS4)', 'ps4'],
  ['0e6f:024a', 'PDP Riffmaster (PS4)', 'ps4', true],
  ['3651:1500', 'CRKD Gibson SG (PS4)', 'ps4', true],
  ['3651:5500', 'CRKD Gibson SG (PS4)', 'ps4', true],
  ['0e6f:0249', 'PDP Riffmaster (PS5)', 'ps5', true],
  ['3651:1600', 'CRKD Gibson SG (PS5)', 'ps5', true],
  ['3651:5600', 'CRKD Gibson SG (PS5)', 'ps5', true],
  ['12ba:0100', 'Guitar Hero (PS3)', 'ps3gh'],
  ['1430:474c', 'Guitar Hero World Tour (PC)', 'ps3gh'],
  ['12ba:0200', 'Rock Band (PS3)', 'ps3rb'],
  ['1bad:0004', 'Rock Band (Wii)', 'ps3rb'],
  ['1bad:3010', 'Rock Band (Wii)', 'ps3rb'],
];
export const KNOWN_GUITARS: GuitarModel[] = LIST.map(([key, name, kind, stick]) => ({ key, name, kind, ...(stick ? { stick } : {}) }));

const hex4 = (n: number) => n.toString(16).padStart(4, '0');
export const guitarByIds = (vid: number, pid: number): GuitarModel | null => KNOWN_GUITARS.find((g) => g.key === `${hex4(vid)}:${hex4(pid)}`) ?? null;

/** VID:PID z `Gamepad.id` (Chrome „Vendor: 12ba Product: 0200”, Firefox „12ba-0200-…”). */
export function idsOf(id: string): string {
  const m = /vendor:\s*([0-9a-f]{4}).*product:\s*([0-9a-f]{4})/i.exec(id) ?? /^([0-9a-f]{1,4})-([0-9a-f]{1,4})-/i.exec(id);
  return m ? `${m[1].padStart(4, '0')}:${m[2].padStart(4, '0')}`.toLowerCase() : '';
}

const NAME = /guitar|redoctane|rock ?band|clone ?hero|\bgh\d?\b|\bxplorer\b|harmonix/i;
const DRUMS = /drum|perkus/i;
const DRUM_IDS = ['0e6f:0171', '0738:4262'];

/** Model gitary z `Gamepad.id`; null = to nie gitara (zwykły pad, perkusja). */
export function guitarOf(id: string): GuitarModel | null {
  const key = idsOf(id);
  if (DRUMS.test(id) || DRUM_IDS.includes(key)) return null;
  const known = KNOWN_GUITARS.find((g) => g.key === key);
  if (known) return known;
  // Chrome i Electron podają rodzaj z XInput: „Xbox 360 Controller (XInput STANDARD GUITAR)”.
  const x = /XInput STANDARD GUITAR(_\w+)?/.exec(id);
  if (x) return { key: '', name: x[1] === '_ALTERNATE' ? 'Guitar Hero (Xbox 360)' : x[1] === '_BASS' ? 'Rock Band bas (Xbox 360)' : 'Rock Band (Xbox 360)', kind: 'xbox360' };
  return null;
}
/** Czy pad jest gitarą (znaną albo tylko z nazwy). */
export const isGuitarId = (id: string): boolean => guitarOf(id) !== null || (NAME.test(id) && !DRUMS.test(id) && !DRUM_IDS.includes(idsOf(id)));

/** Zwykły pad, który w spoczynku trzyma prawą gałkę na końcu: tak wygląda whammy gitary bez rozpoznanej nazwy. */
export function looksLikeGuitar(gp: { mapping: string; id: string; axes: readonly number[]; buttons: readonly { pressed: boolean }[] }): boolean {
  return gp.mapping === 'standard' && !isGuitarId(gp.id) && (gp.axes[2] ?? 0) < -0.95 && gp.buttons.length >= 16 && Math.abs(gp.axes[1] ?? 0) < 0.3;
}

/** Stan gitary w jednym układzie, niezależnie od sprzętu. */
export interface GuitarState {
  /** Progi górne i dolne razem: zielony 1, czerwony 2, żółty 4, niebieski 8, pomarańczowy 16. */
  frets: number;
  lower: boolean;
  up: boolean;
  down: boolean;
  left: boolean;
  right: boolean;
  select: boolean;
  start: boolean;
  /** 0–1. */
  whammy: number;
  tilt: number;
  stick?: [number, number];
  click?: boolean;
}

/** Domyślny próg przechyłu (0–1). */
export const TILT_DEFAULT = 0.6;

export function guitarPad(s: GuitarState, base: { id: string; index: number; timestamp: number }): Gamepad {
  const b = (pressed: boolean, value = pressed ? 1 : 0): GamepadButton => ({ pressed, touched: pressed, value });
  const f = (bit: number) => b((s.frets & bit) !== 0);
  return {
    id: base.id,
    index: base.index,
    connected: true,
    mapping: 'standard' as GamepadMappingType,
    timestamp: base.timestamp,
    buttons: [
      f(1), f(2), f(8), f(4), f(16), b(false), b(false), b(false), b(s.select), b(s.start), b(s.lower || !!s.click), b(false),
      b(s.up), b(s.down), b(s.left), b(s.right), b(false), b(s.tilt > TILT_DEFAULT, s.tilt),
    ],
    axes: [s.stick?.[0] ?? 0, s.stick?.[1] ?? 0, s.whammy * 2 - 1, 0],
    vibrationActuator: null,
    hapticActuators: [],
  } as unknown as Gamepad;
}

const hatDirs = (pos: number | null) => ({
  up: pos === 7 || pos === 0 || pos === 1,
  right: pos === 1 || pos === 2 || pos === 3,
  down: pos === 3 || pos === 4 || pos === 5,
  left: pos === 5 || pos === 6 || pos === 7,
});
const clamp = (v: number) => Math.max(0, Math.min(1, v));

/**
 * Raport gitary Xbox One (GIP 0x20): 0–1 przyciski, 2 przechył, 3 whammy, 5 progi górne, 6 dolne; Riffmaster i CRKD
 * dokładają gałkę w bajtach 10–13 (int16). Krótszy raport = null.
 */
export function xboxOneState(d: ArrayLike<number>, stick = false): GuitarState | null {
  if (d.length < 7) return null;
  const btn = d[0] | (d[1] << 8);
  const i16 = (i: number) => (((d[i] | (d[i + 1] << 8)) << 16) >> 16) / 32768;
  const click = !!(btn & 0x4000) && !d[6];
  return {
    frets: (d[5] | d[6]) & 31, lower: d[6] > 0, up: !!(btn & 0x100), down: !!(btn & 0x200), left: !!(btn & 0x400), right: !!(btn & 0x800),
    select: !!(btn & 8), start: !!(btn & 4), whammy: d[3] / 255, tilt: d[2] / 255,
    ...(stick && d.length >= 14 ? { stick: [i16(10), -i16(12)] as [number, number], click } : {}),
  };
}

/** Raport PS4 / PS5 z WebHID (bez bajtu z numerem raportu). */
export function psState(kind: 'ps4' | 'ps5', d: ArrayLike<number>, stick = false): GuitarState | null {
  const p = kind === 'ps4' ? { btn: 4, whammy: 43, tilt: 44, up: 45, low: 46 } : { btn: 7, whammy: 40, tilt: 41, up: 42, low: 43 };
  if (d.length <= p.low) return null;
  const hat = d[p.btn] & 15;
  const more = d[p.btn + 1];
  return {
    frets: (d[p.up] | d[p.low]) & 31, lower: d[p.low] > 0, ...hatDirs(hat < 8 ? hat : null), select: !!(more & 0x10), start: !!(more & 0x20),
    whammy: d[p.whammy] / 255, tilt: d[p.tilt] / 255,
    ...(stick ? { stick: [d[0] / 127.5 - 1, d[1] / 127.5 - 1] as [number, number], click: !!(more & 0x40) && !d[p.low] } : {}),
  };
}

/**
 * Gitara PlayStation albo Wii widziana przez przeglądarkę jako pad bez układu: kwadrat 0, krzyżyk 1, kółko 2,
 * trójkąt 3, L1 4, R1 5, select 8, start 9, strum na osi kierunków 9. PS4 i PS5 nie pokazują tędy whammy i przechyłu.
 */
function rawState(m: GuitarModel, gp: Gamepad): GuitarState | null {
  if (gp.mapping === 'standard' || gp.buttons.length < 10) return null;
  const on = (i: number) => gp.buttons[i]?.pressed ?? false;
  const gh = m.kind === 'ps3gh';
  const v = gp.axes[2] ?? 0;
  const ps3 = gh || m.kind === 'ps3rb';
  return {
    frets: (on(1) ? 1 : 0) | (on(2) ? 2 : 0) | (on(gh ? 0 : 3) ? 4 : 0) | (on(gh ? 3 : 0) ? 8 : 0) | (on(4) ? 16 : 0),
    lower: m.kind === 'ps3rb' && on(6), ...hatDirs(hatPosition(gp.axes[9] ?? 2)), select: on(8), start: on(9),
    // Guitar Hero: spoczynek w środku osi; Rock Band: od końca, a po chwili bezruchu wraca na środek.
    whammy: !ps3 || Math.abs(v) < 0.02 ? 0 : gh ? clamp(v) : clamp((v + 1) / 2),
    tilt: m.kind === 'ps3rb' && on(5) ? 1 : 0,
  };
}

/** Pad przeglądarki w układzie gry: gitary PlayStation i Wii przełożone, reszta bez zmian. */
export function normalizeGuitar(gp: Gamepad): Gamepad {
  if (gp.mapping === 'standard') return gp;
  const m = guitarOf(gp.id);
  if (!m || m.kind === 'xbox360' || m.kind === 'xboxOne') return gp;
  const s = rawState(m, gp);
  return s ? guitarPad(s, gp) : gp;
}

/** Kody gotowego profilu: przechył to przycisk 17 albo (Xbox 360) prawa gałka w górę. */
export const TILT_CODES = [17, AXIS_HALF + 6];
export const WHAMMY_CODE = AXIS_FULL + 5;
