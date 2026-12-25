/**
 * Wspólna warstwa akcji dla klawiatury i pada. Gra nie wie, skąd przyszło uderzenie:
 * dostaje akcję, stan (wciśnięta / puszczona) i dokładny czas zdarzenia w skali `performance.now()`.
 *
 * Czas zdarzenia (a nie czas klatki) jest kluczowy: uderzenie oceniamy co do milisekundy,
 * nawet jeśli klatka narysuje się 16 ms później.
 */
import { allGamepads } from './desktopPads';
import { guitarOf, isGuitarId, TILT_CODES, TILT_DEFAULT } from './knownGuitars';
import { AXIS_FULL, AXIS_HALF, HAT, padCodePressed, padCodeValue, STICK, STICK_COUNT, STICK_FIRST, STICK_NAMES } from './padCodes';
export { AXIS_FULL, AXIS_HALF, HAT, hatPosition, padCodePressed, padCodeValue, STICK, type PadLike } from './padCodes';
import { padIsGuitar, t, type TKey } from '../i18n';
import { emptyUse, type DeviceUse } from '../game/playStyle';

/** Akcje rozgrywki: te gracz może przypisać do dowolnych klawiszy i przycisków pada. */
export type GameAction = 'fret0' | 'fret1' | 'fret2' | 'fret3' | 'fret4' | 'strumUp' | 'strumDown' | 'ultra' | 'whammy' | 'pause';
/** Nawigacja w menu: zawsze na stałych przyciskach pada (krzyżak, A, B, X, Y). Klawiaturę w menu obsługują ekrany. */
export type NavAction = 'up' | 'down' | 'left' | 'right' | 'confirm' | 'back' | 'alt' | 'del' | 'fav' | 'add';
export type Action = GameAction | NavAction;

export const GAME_ACTIONS: GameAction[] = ['fret0', 'fret1', 'fret2', 'fret3', 'fret4', 'strumUp', 'strumDown', 'ultra', 'whammy', 'pause'];

export interface InputEvent {
  action: Action;
  pressed: boolean;
  /** Chwila zdarzenia w ms skali `performance.now()`. */
  time: number;
  source: 'keyboard' | 'gamepad';
  /** Maska progów wciśniętych w chwili zdarzenia (po jego uwzględnieniu), w slocie tego zdarzenia. */
  held: number;
  /** Slot gracza (gra wieloosobowa); solo i nawigacja menu = 0. */
  slot: number;
  /** Klawisz albo numer przycisku pada (do diagnostyki F3). */
  code?: string | number;
}

/**
 * Slot wejścia = jeden gracz (autor 2026-12-10). Klawiatura: przypisania profilu sterowania (dwie osoby na jednej
 * klawiaturze mają różne klawisze). Pad: przypisania profilu i numer pada (`padIndex`), `null` = każdy pad (solo).
 */
export interface InputSlot {
  keyboard: Record<GameAction, string[]> | null;
  gamepad: Record<GameAction, number[]> | null;
  padIndex: number | null;
  /** Próg przechyłu gitary 0–1 (z profilu sterowania). */
  tilt?: number;
}

/** Surowe wciśnięcie (dołączanie graczy w lobby): zwraca true, gdy zostało zużyte. */
export type RawListener = (device: 'keyboard' | 'gamepad', code: string | number, padIndex: number) => boolean;

/** Stan wciśnięć jednego slotu. */
class SlotState {
  held = 0;
  fretCount = [0, 0, 0, 0, 0];
  padWhammy = 0;
  keyWhammy = false;
  get whammy(): number {
    return Math.max(this.padWhammy, this.keyWhammy ? 1 : 0);
  }
}

export const FRET_ACTIONS: Action[] = ['fret0', 'fret1', 'fret2', 'fret3', 'fret4'];

/** Przypisania: akcja → kody klawiszy (`KeyboardEvent.code`) i numery przycisków pada. */
export interface Bindings {
  keyboard: Record<GameAction, string[]>;
  gamepad: Record<GameAction, number[]>;
}

/** Wartość przycisku (spust analogowy) albo wirtualnego przycisku gałki lub osi. */
function buttonValue(gp: Gamepad, b: number): number {
  return padCodeValue(gp, b);
}

/**
 * Domyślne (autor 2026-12-10): lewa ręka na progach A S D F G, strum Spacją (kciuk), whammy Q, Ultra X
 * (blisko progów, żeby zdążyć zareagować); pad w układzie Xbox/PlayStation. Strzałki zostają wolne dla
 * drugiego profilu klawiatury (prawa strona), żeby dwie osoby mogły grać na jednej klawiaturze.
 */
export function defaultBindings(): Bindings {
  return {
    keyboard: {
      fret0: ['KeyA'],
      fret1: ['KeyS'],
      fret2: ['KeyD'],
      fret3: ['KeyF'],
      fret4: ['KeyG'],
      strumUp: [],
      strumDown: ['Space'],
      ultra: ['KeyX'],
      whammy: ['KeyQ'],
      pause: ['Escape'],
    },
    // Pad: palce wskazujące i środkowe na spustach i bumperach (LT LB RB RT), kciuk na A, krzyżak strumuje.
    gamepad: {
      fret0: [6], // LT / L2
      fret1: [4], // LB / L1
      fret2: [5], // RB / R1
      fret3: [7], // RT / R2
      fret4: [0], // A / ✕
      // Autor 2026-12-10: strum także obiema gałkami w górę i w dół, whammy wychyleniem gałek w lewo i w prawo.
      strumUp: [12, STICK.lsUp, STICK.rsUp],
      strumDown: [13, STICK.lsDown, STICK.rsDown],
      ultra: [3, 8], // Y / △, Back / Share
      whammy: [STICK.lsLeft, STICK.lsRight, STICK.rsLeft, STICK.rsRight],
      pause: [9], // Start / Options
    },
  };
}

/** Uzupełnia zapisane przypisania domyślnymi (nowe akcje w nowszej wersji gry). */
export function normalizeBindings(saved: Partial<Bindings> | undefined): Bindings {
  const d = defaultBindings();
  for (const a of GAME_ACTIONS) {
    const k = saved?.keyboard?.[a];
    const g = saved?.gamepad?.[a];
    if (Array.isArray(k)) d.keyboard[a] = k.filter((c) => typeof c === 'string');
    if (Array.isArray(g)) d.gamepad[a] = g.filter((c) => typeof c === 'number');
  }
  return d;
}

/** Przypisuje klawisz/przycisk jednej akcji i zabiera go pozostałym (jeden klawisz = jedna akcja). */
export function rebind<D extends 'keyboard' | 'gamepad'>(b: Bindings, device: D, action: GameAction, code: Bindings[D][GameAction][number]): void {
  const map = b[device] as Record<GameAction, (string | number)[]>;
  for (const a of GAME_ACTIONS) map[a] = map[a].filter((c) => c !== code);
  map[action] = [code];
}

/** Stała nawigacja menu z pada (standardowy układ). */
const MENU_GAMEPAD: Record<number, NavAction> = {
  0: 'confirm',
  1: 'back',
  2: 'alt',
  3: 'del',
  // View / Select: ulubiony utwór w wyborze utworu (autor 2026-12-11).
  8: 'fav',
  // RB: dorzuć utwór do setlisty w wyborze utworu (autor 2026-12-17, 0.4.39).
  5: 'add',
  9: 'confirm',
  12: 'up',
  13: 'down',
  14: 'left',
  15: 'right',
  // Gałki poruszają po menu jak krzyżak (autor 2026-12-10).
  100: 'up',
  101: 'down',
  102: 'left',
  103: 'right',
  104: 'up',
  105: 'down',
  106: 'left',
  107: 'right',
};

/** Czytelna nazwa klawisza do ekranu sterowania. */
export function keyLabel(code: string): string {
  const named: Record<string, string> = {
    ArrowUp: '↑', ArrowDown: '↓', ArrowLeft: '←', ArrowRight: '→', Space: 'Space', Enter: 'Enter', Escape: 'Esc',
    ShiftLeft: 'L Shift', ShiftRight: 'P Shift', ControlLeft: 'L Ctrl', ControlRight: 'P Ctrl', AltLeft: 'L Alt', AltRight: 'P Alt',
    Backspace: '⌫', Tab: 'Tab', NumpadEnter: 'Num Enter',
    Semicolon: ';', Quote: "'", Comma: ',', Period: '.', Slash: '/', Backslash: '\\',BracketLeft: '[', BracketRight: ']',
    Minus: '-', Equal: '=', Backquote: '`', NumpadSubtract: 'Num −', NumpadAdd: 'Num +', NumpadMultiply: 'Num *',
    NumpadDivide: 'Num /', NumpadDecimal: 'Num ,',
  };
  if (named[code]) return named[code];
  if (/^Key[A-Z]$/.test(code)) return code.slice(3);
  if (/^Digit\d$/.test(code)) return code.slice(5);
  if (code.startsWith('Numpad')) return 'Num ' + code.slice(6);
  return code;
}

const PAD_NAMES = ['A', 'B', 'X', 'Y', 'LB', 'RB', 'LT', 'RT', 'Back', 'Start', 'L3', 'R3', '↑', '↓', '←', '→', 'Home'];
/** Przyciski gitary w standardowym układzie (Xbox / RB4): kolory progów zamiast liter. */
const GUITAR_NAMES: Record<number, string> = {
  0: 'pad.g.0',
  1: 'pad.g.1',
  2: 'pad.g.2',
  3: 'pad.g.3',
  4: 'pad.g.4',
  12: 'pad.g.strumUp',
  13: 'pad.g.strumDown',
  17: 'pad.g.tilt',
};
export function padLabel(button: number): string {
  if (padIsGuitar()) {
    const g = GUITAR_NAMES[button];
    if (g) return t(g as TKey);
    if (button === AXIS_FULL + 5) return t('pad.g.whammy');
  }
  if (button >= STICK_FIRST && button < STICK_FIRST + STICK_COUNT) return STICK_NAMES[button - STICK_FIRST];
  if (button >= HAT) return `H${(button - HAT) >> 2}${'↑↓←→'[(button - HAT) & 3]}`;
  if (button >= AXIS_FULL) return `A${(button - AXIS_FULL) >> 1}${(button - AXIS_FULL) & 1 ? '+' : '−'} 100%`;
  if (button >= AXIS_HALF) return `A${(button - AXIS_HALF) >> 1}${(button - AXIS_HALF) & 1 ? '+' : '−'}`;
  return PAD_NAMES[button] ?? `#${button}`;
}

export type Capture = (device: 'keyboard' | 'gamepad', code: string | number) => void;

export class InputManager {
  private slots: InputSlot[] = [];
  private state: SlotState[] = [];
  /** Maska wciśniętych progów slotu 0 (solo; bit 0 = zielony). */
  get held(): number {
    return this.state[0]?.held ?? 0;
  }
  /** Wychylenie whammy slotu 0 (0–1): analogowy spust pada albo klawisz (wtedy 1). */
  get whammy(): number {
    return this.state[0]?.whammy ?? 0;
  }
  heldOf(slot: number): number {
    return this.state[slot]?.held ?? 0;
  }
  whammyOf(slot: number): number {
    return this.state[slot]?.whammy ?? 0;
  }

  private queue: InputEvent[] = [];
  /** Z czego gracz w danym slocie grał w tym podejściu (statystyki urządzeń, autor 2026-12-10). */
  usage: DeviceUse[] = [];
  private padIdNow = '';
  /** Nazwa pada, który ostatnio coś wcisnął (gitara czy zwykły pad: podpowiedzi). */
  get padId(): string {
    return this.padIdNow;
  }
  private keysDown = new Set<string>();
  private padButtons = new Map<number, boolean[]>();
  private pollTimer: number;
  /** Klawisz → [slot, akcja] (ten sam klawisz może należeć do kilku slotów, np. Esc). */
  private keyboard: Record<string, [number, GameAction][]> = {};
  private capture: Capture | null = null;
  /** Lobby gry wieloosobowej: surowe wciśnięcia przed grą. */
  rawListener: RawListener | null = null;
  /** Kreator gitary: dostaje surowy stan padów, a gra i menu nie dostają z padów nic. */
  padMonitor: ((pads: Gamepad[]) => void) | null = null;
  /** Kody osi i przełączników (od 200) przypisane w slotach: tylko je liczymy co odczyt. */
  private extraCodes: number[] = [];
  /**
   * Diagnostyka w nakładce F3 (autor 2026-12-11: strum na padzie nie łapał): ostatnie zdarzenie gry i ile
   * znacznik czasu pada odstawał od chwili odczytu.
   */
  lastEvent: { action: GameAction; pressed: boolean; source: InputEvent['source']; code: string | number; time: number; held: number } | null = null;
  padLagMs = 0;

  constructor(bindings: Bindings = defaultBindings()) {
    this.setBindings(bindings);
    window.addEventListener('keydown', (e) => this.onKey(e, true));
    window.addEventListener('keyup', (e) => this.onKey(e, false));
    window.addEventListener('blur', () => this.releaseAll());
    // Pad czytamy częściej niż raz na klatkę, żeby nie tracić precyzji przy 60 Hz.
    this.pollTimer = window.setInterval(() => this.pollGamepads(), 4);
  }

  /** Solo: jeden slot z klawiaturą i każdym padem. */
  setBindings(b: Bindings, tilt?: number): void {
    this.setSlots([{ keyboard: b.keyboard, gamepad: b.gamepad, padIndex: null, tilt }]);
  }

  /** Gra wieloosobowa: slot na gracza. */
  /** Przyciski pada przypisane strumowi w slocie 0 (diagnostyka F3). */
  strumCodes(): number[] {
    const g = this.slots[0]?.gamepad;
    return g ? [...g.strumDown, ...g.strumUp] : [];
  }

  setSlots(slots: InputSlot[]): void {
    this.releaseAll();
    this.slots = slots;
    this.state = slots.map(() => new SlotState());
    this.keyboard = {};
    const extra = new Set<number>();
    for (const sl of slots) if (sl.gamepad) for (const a of GAME_ACTIONS) for (const c of sl.gamepad[a]) if (c >= AXIS_HALF) extra.add(c);
    this.extraCodes = [...extra];
    slots.forEach((sl, i) => {
      if (!sl.keyboard) return;
      for (const a of GAME_ACTIONS) for (const code of sl.keyboard[a]) (this.keyboard[code] ??= []).push([i, a]);
    });
  }

  get slotCount(): number {
    return this.slots.length;
  }

  /** Następny wciśnięty klawisz lub przycisk pada trafi do `fn` zamiast do gry (zmiana sterowania). */
  captureNext(fn: Capture | null): void {
    this.capture = fn;
  }

  get capturing(): boolean {
    return this.capture !== null;
  }

  /** Zdarzenia od ostatniego wywołania, w kolejności czasu. */
  drain(): InputEvent[] {
    this.pollGamepads();
    const events = this.queue.sort((a, b) => a.time - b.time);
    this.queue = [];
    return events;
  }

  /** Podłączone pady: numer i nazwa. */
  pads(): { index: number; id: string }[] {
    return [...(allGamepads())].filter((g): g is Gamepad => !!g && g.connected).map((g) => ({ index: g.index, id: g.id }));
  }

  /** Nazwa pierwszego podłączonego pada (do debugowania). */
  padName(): string | null {
    for (const gp of allGamepads()) if (gp) return gp.id;
    return null;
  }

  dispose(): void {
    window.clearInterval(this.pollTimer);
  }

  private onKey(e: KeyboardEvent, pressed: boolean): void {
    if (this.capture) {
      if (pressed && !e.repeat) {
        e.preventDefault();
        e.stopImmediatePropagation();
        const fn = this.capture;
        this.capture = null;
        fn('keyboard', e.code);
      }
      return;
    }
    if (pressed && !e.repeat && this.rawListener && !(e.target instanceof HTMLInputElement) && this.rawListener('keyboard', e.code, -1)) {
      e.preventDefault();
      e.stopImmediatePropagation();
      return;
    }
    const actions = this.keyboard[e.code];
    if (!actions) return;
    // Pisanie w polu tekstowym (np. szukanie w bibliotece) to nie gra; puszczenie klawisza przepuszczamy.
    if (pressed && (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement)) return;
    if (e.code === 'Space' || e.code.startsWith('Arrow')) e.preventDefault();
    if (pressed) {
      if (e.repeat || this.keysDown.has(e.code)) return;
      this.keysDown.add(e.code);
    } else {
      if (!this.keysDown.delete(e.code)) return;
    }
    for (const [slot, action] of actions) this.emit(slot, action, pressed, e.timeStamp, 'keyboard', e.code);
  }

  /** Czy przycisk (standardowy numer) jest wciśnięty na którymkolwiek padzie. */
  padButtonHeld(i: number): boolean {
    for (const b of this.padButtons.values()) if (b[i]) return true;
    return false;
  }

  /** Pad, którym gracz w slocie ostatnio grał (do wibracji). */
  private lastPad: (number | null)[] = [];
  /** Czym gracz w slocie grał ostatnio: tylko wtedy zniknięcie pada zatrzymuje grę. */
  private lastSource: ('keyboard' | 'gamepad')[] = [];
  private padIds = new Map<number, string>();

  /** Pad, którym gra slot, a którego już nie ma (odłączony albo rozładowany); null = wszystko podłączone. */
  lostPad(slot: number): { index: number; id: string } | null {
    const index = this.slots[slot]?.padIndex ?? (this.lastSource[slot] === 'gamepad' ? this.lastPad[slot] : null) ?? null;
    if (index === null || allGamepads().some((g) => g?.index === index && g.connected)) return null;
    return { index, id: this.padIds.get(index) ?? '' };
  }

  /** Puszcza przyciski pada, który zniknął: wciśnięty próg nie zostaje „wiszący”. */
  dropPad(index: number): void {
    const prev = this.padButtons.get(index);
    this.padButtons.delete(index);
    prev?.forEach((down, i) => {
      if (!down) return;
      this.slots.forEach((sl, slot) => {
        if (!sl.gamepad || (sl.padIndex !== null && sl.padIndex !== index)) return;
        for (const a of GAME_ACTIONS) if (sl.gamepad[a].includes(i)) this.emit(slot, a, false, performance.now(), 'gamepad', i);
      });
    });
  }

  /** Krótka wibracja pada gracza (pudło; autor 2026-12-16). Bez pada albo bez wibracji nic nie robi. */
  rumble(slot: number, strong = 0.55, ms = 90): void {
    const idx = this.lastPad[slot] ?? this.slots[slot]?.padIndex ?? null;
    if (idx === null) return;
    const gp = allGamepads().find((g) => g?.index === idx);
    const act = (gp as (Gamepad & { vibrationActuator?: { playEffect?: (t: string, p: object) => Promise<unknown> } }) | null | undefined)
      ?.vibrationActuator;
    act?.playEffect?.('dual-rumble', { duration: ms, strongMagnitude: strong, weakMagnitude: strong * 0.6 })?.catch(() => undefined);
  }

  private pollGamepads(): void {
    const pads = allGamepads();
    const monitoring = this.padMonitor !== null;
    for (const gp of pads) {
      if (!gp || !gp.connected) continue;
      const prev = this.padButtons.get(gp.index) ?? [];
      if (!this.padIds.has(gp.index) || this.padIds.get(gp.index) !== gp.id) this.padIds.set(gp.index, gp.id);
      // Przyciski i wirtualne przyciski gałek (z histerezą: wciśnięcie od 0,5, puszczenie poniżej 0,35).
      const size = Math.max(STICK_FIRST + STICK_COUNT, prev.length, ...this.extraCodes.map((c) => c + 1));
      const now: boolean[] = new Array(size).fill(false);
      gp.buttons.forEach((b, i) => (now[i] = b.pressed));
      for (let v = STICK_FIRST; v < STICK_FIRST + STICK_COUNT; v++) {
        const i = v - STICK_FIRST;
        const raw = [-(gp.axes[i < 4 ? 1 : 3] ?? 0), gp.axes[i < 4 ? 1 : 3] ?? 0, -(gp.axes[i < 4 ? 0 : 2] ?? 0), gp.axes[i < 4 ? 0 : 2] ?? 0][i % 4];
        now[v] = prev[v] ? raw > 0.35 : raw > 0.5;
      }
      for (const c of this.extraCodes) now[c] = padCodePressed(gp, c, !!prev[c]);
      const guitar = isGuitarId(gp.id);
      if (guitar) {
        // Przechył z progiem gracza (egzemplarze gitar różnią się czułością) i z zapasem przeciw drżeniu.
        const at = this.slots.find((sl) => sl.gamepad && (sl.padIndex === null || sl.padIndex === gp.index))?.tilt ?? TILT_DEFAULT;
        for (const c of TILT_CODES) {
          const v = c === 17 ? (gp.buttons[17]?.value ?? 0) : -(gp.axes[3] ?? 0);
          now[c] = v > (prev[c] ? at - 0.2 : at);
        }
      }
      // Znacznik czasu pada mówi, kiedy urządzenie zgłosiło zmianę; lepszy niż chwila odczytu.
      const time = gp.timestamp > 0 && gp.timestamp <= performance.now() ? gp.timestamp : performance.now();
      now.forEach((pressed, i) => {
        // Kreator gitary zabiera wciśnięcia, ale puszczenia przepuszczamy: próg wciśnięty przy otwieraniu kreatora
        // (zielony = A na gitarze Xbox) nie może zostać w grze „wiszący”.
        if (pressed === (prev[i] ?? false) || (monitoring && pressed)) return;
        if (this.capture) {
          if (pressed) {
            const fn = this.capture;
            this.capture = null;
            fn('gamepad', i);
          }
          return;
        }
        if (pressed && this.rawListener?.('gamepad', i, gp.index)) return;
        this.padIdNow = gp.id;
        this.padLagMs = performance.now() - time;
        this.slots.forEach((sl, slot) => {
          if (!sl.gamepad || (sl.padIndex !== null && sl.padIndex !== gp.index)) return;
          for (const a of GAME_ACTIONS)
            if (sl.gamepad[a].includes(i)) {
              this.lastPad[slot] = gp.index;
              this.emit(slot, a, pressed, time, 'gamepad', i);
            }
        });
        const nav = MENU_GAMEPAD[i];
        // Gałki gitary to whammy, przechył i pasek dotykowy: po menu chodzi tylko prawdziwa gałka na gryfie.
        if (guitar && i >= STICK_FIRST && (i >= STICK_FIRST + 4 || !guitarOf(gp.id)?.stick)) return;
        if (nav) this.queue.push({ action: nav, pressed, time, source: 'gamepad', held: this.held, slot: 0 });
      });
      this.padButtons.set(gp.index, now);
      // Whammy: przypisane przyciski i gałki (spusty i gałki dają wartość 0–1).
      this.slots.forEach((sl, slot) => {
        if (monitoring || !sl.gamepad || (sl.padIndex !== null && sl.padIndex !== gp.index)) return;
        this.state[slot].padWhammy = Math.max(0, ...sl.gamepad.whammy.map((b) => buttonValue(gp, b)));
      });
    }
    if (this.padMonitor) this.padMonitor([...pads].filter((g): g is Gamepad => !!g && g.connected));
  }

  private emit(slot: number, action: GameAction, pressed: boolean, time: number, source: InputEvent['source'], code: string | number = ''): void {
    const st = this.state[slot];
    if (!st) return;
    if (pressed) this.lastSource[slot] = source;
    if (action === 'whammy' && source === 'keyboard') st.keyWhammy = pressed;
    const fret = FRET_ACTIONS.indexOf(action);
    if (fret >= 0) {
      st.fretCount[fret] = Math.max(0, st.fretCount[fret] + (pressed ? 1 : -1));
      st.held = st.fretCount.reduce((m, c, i) => (c > 0 ? m | (1 << i) : m), 0);
    }
    if (slot === 0) this.lastEvent = { action, pressed, source, code, time, held: st.held };
    this.queue.push({ action, pressed, time, source, held: st.held, slot, code });
    if (pressed) {
      const u = (this.usage[slot] ??= emptyUse());
      u[source]++;
      if (source === 'gamepad') u.padId = this.padIdNow;
    }
  }

  /** Nowe podejście: liczenie urządzeń od zera. */
  resetUsage(): void {
    this.usage = [];
  }

  private releaseAll(): void {
    const t = performance.now();
    for (const code of this.keysDown) {
      for (const [slot, action] of this.keyboard[code] ?? []) this.emit(slot, action, false, t, 'keyboard');
    }
    this.keysDown.clear();
  }
}
