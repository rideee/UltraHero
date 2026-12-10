/**
 * Wspólna warstwa akcji dla klawiatury i pada. Gra nie wie, skąd przyszło uderzenie:
 * dostaje akcję, stan (wciśnięta / puszczona) i dokładny czas zdarzenia w skali `performance.now()`.
 *
 * Czas zdarzenia (a nie czas klatki) jest kluczowy: uderzenie oceniamy co do milisekundy,
 * nawet jeśli klatka narysuje się 16 ms później.
 */

/** Akcje rozgrywki: te gracz może przypisać do dowolnych klawiszy i przycisków pada. */
export type GameAction = 'fret0' | 'fret1' | 'fret2' | 'fret3' | 'fret4' | 'strumUp' | 'strumDown' | 'ultra' | 'whammy' | 'pause';
/** Nawigacja w menu: zawsze na stałych przyciskach pada (krzyżak, A, B, X, Y). Klawiaturę w menu obsługują ekrany. */
export type NavAction = 'up' | 'down' | 'left' | 'right' | 'confirm' | 'back' | 'alt' | 'del';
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
}

/**
 * Slot wejścia = jeden gracz (autor 2026-12-10). Klawiatura: przypisania profilu sterowania (dwie osoby na jednej
 * klawiaturze mają różne klawisze). Pad: przypisania profilu i numer pada (`padIndex`), `null` = każdy pad (solo).
 */
export interface InputSlot {
  keyboard: Record<GameAction, string[]> | null;
  gamepad: Record<GameAction, number[]> | null;
  padIndex: number | null;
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
const STICK_FIRST = 100;
const STICK_COUNT = 8;
const STICK_NAMES = ['LS↑', 'LS↓', 'LS←', 'LS→', 'RS↑', 'RS↓', 'RS←', 'RS→'];

/** Wychylenie gałki w kierunku wirtualnego przycisku `v` (0–1, z martwą strefą). */
function stickValue(gp: Gamepad, v: number): number {
  const i = v - STICK_FIRST;
  const ax = gp.axes[(i < 4 ? 0 : 2)] ?? 0;
  const ay = gp.axes[(i < 4 ? 1 : 3)] ?? 0;
  const raw = [-ay, ay, -ax, ax][i % 4];
  return Math.max(0, Math.min(1, (raw - 0.25) / 0.65));
}

/** Wartość przycisku (spust analogowy) albo wirtualnego przycisku gałki. */
function buttonValue(gp: Gamepad, b: number): number {
  return b >= STICK_FIRST ? stickValue(gp, b) : (gp.buttons[b]?.value ?? 0);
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
export function padLabel(button: number): string {
  if (button >= STICK_FIRST && button < STICK_FIRST + STICK_COUNT) return STICK_NAMES[button - STICK_FIRST];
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
  private keysDown = new Set<string>();
  private padButtons = new Map<number, boolean[]>();
  private pollTimer: number;
  /** Klawisz → [slot, akcja] (ten sam klawisz może należeć do kilku slotów, np. Esc). */
  private keyboard: Record<string, [number, GameAction][]> = {};
  private capture: Capture | null = null;
  /** Lobby gry wieloosobowej: surowe wciśnięcia przed grą. */
  rawListener: RawListener | null = null;

  constructor(bindings: Bindings = defaultBindings()) {
    this.setBindings(bindings);
    window.addEventListener('keydown', (e) => this.onKey(e, true));
    window.addEventListener('keyup', (e) => this.onKey(e, false));
    window.addEventListener('blur', () => this.releaseAll());
    // Pad czytamy częściej niż raz na klatkę, żeby nie tracić precyzji przy 60 Hz.
    this.pollTimer = window.setInterval(() => this.pollGamepads(), 4);
  }

  /** Solo: jeden slot z klawiaturą i każdym padem. */
  setBindings(b: Bindings): void {
    this.setSlots([{ keyboard: b.keyboard, gamepad: b.gamepad, padIndex: null }]);
  }

  /** Gra wieloosobowa: slot na gracza. */
  setSlots(slots: InputSlot[]): void {
    this.releaseAll();
    this.slots = slots;
    this.state = slots.map(() => new SlotState());
    this.keyboard = {};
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
    return [...(navigator.getGamepads?.() ?? [])].filter((g): g is Gamepad => !!g && g.connected).map((g) => ({ index: g.index, id: g.id }));
  }

  /** Nazwa pierwszego podłączonego pada (do debugowania). */
  padName(): string | null {
    for (const gp of navigator.getGamepads?.() ?? []) if (gp) return gp.id;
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
    for (const [slot, action] of actions) this.emit(slot, action, pressed, e.timeStamp, 'keyboard');
  }

  private pollGamepads(): void {
    const pads = navigator.getGamepads?.() ?? [];
    for (const gp of pads) {
      if (!gp || !gp.connected) continue;
      const prev = this.padButtons.get(gp.index) ?? [];
      // Przyciski i wirtualne przyciski gałek (z histerezą: wciśnięcie od 0,5, puszczenie poniżej 0,35).
      const now: boolean[] = new Array(STICK_FIRST + STICK_COUNT).fill(false);
      gp.buttons.forEach((b, i) => (now[i] = b.pressed));
      for (let v = STICK_FIRST; v < STICK_FIRST + STICK_COUNT; v++) {
        const i = v - STICK_FIRST;
        const raw = [-(gp.axes[i < 4 ? 1 : 3] ?? 0), gp.axes[i < 4 ? 1 : 3] ?? 0, -(gp.axes[i < 4 ? 0 : 2] ?? 0), gp.axes[i < 4 ? 0 : 2] ?? 0][i % 4];
        now[v] = prev[v] ? raw > 0.35 : raw > 0.5;
      }
      // Znacznik czasu pada mówi, kiedy urządzenie zgłosiło zmianę; lepszy niż chwila odczytu.
      const time = gp.timestamp > 0 && gp.timestamp <= performance.now() ? gp.timestamp : performance.now();
      now.forEach((pressed, i) => {
        if (pressed === (prev[i] ?? false)) return;
        if (this.capture) {
          if (pressed) {
            const fn = this.capture;
            this.capture = null;
            fn('gamepad', i);
          }
          return;
        }
        if (pressed && this.rawListener?.('gamepad', i, gp.index)) return;
        this.slots.forEach((sl, slot) => {
          if (!sl.gamepad || (sl.padIndex !== null && sl.padIndex !== gp.index)) return;
          for (const a of GAME_ACTIONS) if (sl.gamepad[a].includes(i)) this.emit(slot, a, pressed, time, 'gamepad');
        });
        const nav = MENU_GAMEPAD[i];
        if (nav) this.queue.push({ action: nav, pressed, time, source: 'gamepad', held: this.held, slot: 0 });
      });
      this.padButtons.set(gp.index, now);
      // Whammy: przypisane przyciski i gałki (spusty i gałki dają wartość 0–1).
      this.slots.forEach((sl, slot) => {
        if (!sl.gamepad || (sl.padIndex !== null && sl.padIndex !== gp.index)) return;
        this.state[slot].padWhammy = Math.max(0, ...sl.gamepad.whammy.map((b) => buttonValue(gp, b)));
      });
    }
  }

  private emit(slot: number, action: GameAction, pressed: boolean, time: number, source: InputEvent['source']): void {
    const st = this.state[slot];
    if (!st) return;
    if (action === 'whammy' && source === 'keyboard') st.keyWhammy = pressed;
    const fret = FRET_ACTIONS.indexOf(action);
    if (fret >= 0) {
      st.fretCount[fret] = Math.max(0, st.fretCount[fret] + (pressed ? 1 : -1));
      st.held = st.fretCount.reduce((m, c, i) => (c > 0 ? m | (1 << i) : m), 0);
    }
    this.queue.push({ action, pressed, time, source, held: st.held, slot });
  }

  private releaseAll(): void {
    const t = performance.now();
    for (const code of this.keysDown) {
      for (const [slot, action] of this.keyboard[code] ?? []) this.emit(slot, action, false, t, 'keyboard');
    }
    this.keysDown.clear();
  }
}
