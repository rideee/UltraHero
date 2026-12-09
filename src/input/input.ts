/**
 * Wspólna warstwa akcji dla klawiatury i pada. Gra nie wie, skąd przyszło uderzenie:
 * dostaje akcję, stan (wciśnięta / puszczona) i dokładny czas zdarzenia w skali `performance.now()`.
 *
 * Czas zdarzenia (a nie czas klatki) jest kluczowy: uderzenie oceniamy co do milisekundy,
 * nawet jeśli klatka narysuje się 16 ms później.
 */

export type Action =
  | 'fret0'
  | 'fret1'
  | 'fret2'
  | 'fret3'
  | 'fret4'
  | 'strumUp'
  | 'strumDown'
  | 'ultra'
  | 'whammy'
  | 'pause'
  | 'up'
  | 'down'
  | 'left'
  | 'right'
  | 'confirm'
  | 'back';

export interface InputEvent {
  action: Action;
  pressed: boolean;
  /** Chwila zdarzenia w ms skali `performance.now()`. */
  time: number;
  source: 'keyboard' | 'gamepad';
  /** Maska progów wciśniętych w chwili zdarzenia (po jego uwzględnieniu). */
  held: number;
}

export const FRET_ACTIONS: Action[] = ['fret0', 'fret1', 'fret2', 'fret3', 'fret4'];

/** Domyślne klawisze: lewa ręka na progach A S D F G, prawa strumuje strzałkami lub Enterem. */
export const DEFAULT_KEYBOARD: Record<string, Action[]> = {
  KeyA: ['fret0'],
  KeyS: ['fret1'],
  KeyD: ['fret2'],
  KeyF: ['fret3'],
  KeyG: ['fret4'],
  ArrowUp: ['strumUp', 'up'],
  ArrowDown: ['strumDown', 'down'],
  ArrowLeft: ['left'],
  ArrowRight: ['right'],
  Enter: ['strumDown', 'confirm'],
  Space: ['ultra'],
  // Whammy z klawiatury: prawy Shift (obok Entera i strzałek, pod prawą ręką).
  ShiftRight: ['whammy'],
  Escape: ['pause', 'back'],
};

/** Pad w standardowym układzie (Xbox/PlayStation): numery przycisków Gamepad API. */
export const DEFAULT_GAMEPAD: Record<number, Action[]> = {
  0: ['fret0', 'confirm'], // A / ✕
  1: ['fret1', 'back'], // B / ○
  3: ['fret2'], // Y / △
  2: ['fret3'], // X / □
  4: ['fret4'], // LB / L1
  5: ['ultra'], // RB / R1
  8: ['ultra'], // Back / Share
  9: ['pause'], // Start / Options
  12: ['strumUp', 'up'],
  13: ['strumDown', 'down'],
  14: ['left'],
  15: ['right'],
};
const WHAMMY_BUTTON = 7; // RT / R2 (analogowy)

export class InputManager {
  /** Maska wciśniętych progów (bit 0 = zielony). */
  held = 0;
  /** Wychylenie whammy 0–1: analogowy spust pada albo klawisz (wtedy 1). */
  get whammy(): number {
    return Math.max(this.padWhammy, this.keyWhammy ? 1 : 0);
  }
  private padWhammy = 0;
  private keyWhammy = false;

  private queue: InputEvent[] = [];
  private keysDown = new Set<string>();
  private padButtons = new Map<number, boolean[]>();
  /** Liczniki wciśnięć progów z różnych źródeł (klawiatura i pad naraz). */
  private fretCount = [0, 0, 0, 0, 0];
  private pollTimer: number;

  constructor(
    private keyboard: Record<string, Action[]> = DEFAULT_KEYBOARD,
    private gamepad: Record<number, Action[]> = DEFAULT_GAMEPAD,
  ) {
    window.addEventListener('keydown', (e) => this.onKey(e, true));
    window.addEventListener('keyup', (e) => this.onKey(e, false));
    window.addEventListener('blur', () => this.releaseAll());
    // Pad czytamy częściej niż raz na klatkę, żeby nie tracić precyzji przy 60 Hz.
    this.pollTimer = window.setInterval(() => this.pollGamepads(), 4);
  }

  /** Zdarzenia od ostatniego wywołania, w kolejności czasu. */
  drain(): InputEvent[] {
    this.pollGamepads();
    const events = this.queue.sort((a, b) => a.time - b.time);
    this.queue = [];
    return events;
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
    for (const action of actions) this.emit(action, pressed, e.timeStamp, 'keyboard');
  }

  private pollGamepads(): void {
    const pads = navigator.getGamepads?.() ?? [];
    for (const gp of pads) {
      if (!gp || !gp.connected) continue;
      const prev = this.padButtons.get(gp.index) ?? [];
      const now = gp.buttons.map((b) => b.pressed);
      // Znacznik czasu pada mówi, kiedy urządzenie zgłosiło zmianę; lepszy niż chwila odczytu.
      const time = gp.timestamp > 0 && gp.timestamp <= performance.now() ? gp.timestamp : performance.now();
      now.forEach((pressed, i) => {
        if (pressed === (prev[i] ?? false)) return;
        for (const action of this.gamepad[i] ?? []) this.emit(action, pressed, time, 'gamepad');
      });
      this.padButtons.set(gp.index, now);
      this.padWhammy = gp.buttons[WHAMMY_BUTTON]?.value ?? 0;
    }
  }

  private emit(action: Action, pressed: boolean, time: number, source: InputEvent['source']): void {
    if (action === 'whammy') this.keyWhammy = pressed;
    const fret = FRET_ACTIONS.indexOf(action);
    if (fret >= 0) {
      this.fretCount[fret] = Math.max(0, this.fretCount[fret] + (pressed ? 1 : -1));
      this.held = this.fretCount.reduce((m, c, i) => (c > 0 ? m | (1 << i) : m), 0);
    }
    this.queue.push({ action, pressed, time, source, held: this.held });
  }

  private releaseAll(): void {
    const t = performance.now();
    for (const code of this.keysDown) {
      for (const action of this.keyboard[code] ?? []) this.emit(action, false, t, 'keyboard');
    }
    this.keysDown.clear();
  }
}
