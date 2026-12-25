// Przebieg gry na stałej siatce czasu (0.6.18): silnik dostaje klatki co 4 ms niezależnie od monitora, a czasy naciśnięć
// w pełnych milisekundach. Ten sam zapis daje więc co do punktu ten sam wynik: powtórka nie zgaduje.
// SPDX-License-Identifier: GPL-3.0-or-later
import { InputLog, readLog, type LoggedInput } from './inputLog';
import { Judge, type JudgeEvent, type JudgeOptions } from './judge';
import type { ChartNote } from './chart';

/** Odstęp klatek silnika (ms). */
export const TICK_MS = 4;
/** Numer klatki silnika dla chwili w ms. */
const at = (ms: number): number => Math.floor(ms / TICK_MS);

/** Wspólna część gry na żywo i powtórki: klatki silnika i to, co gracz teraz trzyma. */
class Ticker {
  tick: number | null = null;
  held = 0;
  whammy = false;

  constructor(readonly judge: Judge) {}

  protected step(n: number, out: JudgeEvent[]): void {
    this.tick = n;
    const e = this.judge.frame((n * TICK_MS) / 1000, this.held, this.whammy ? 1 : 0);
    if (e.length) out.push(...e);
  }

  protected to(n: number, out: JudgeEvent[]): void {
    if (this.tick === null) return this.step(n, out);
    while (this.tick < n) this.step(this.tick + 1, out);
  }
}

/** Gra na żywo: przekazuje naciśnięcia do silnika i zapisuje je. */
export class Run extends Ticker {
  readonly log = new InputLog();

  /** Klatki do chwili naciśnięcia; spóźnione zdarzenie (starsze niż ostatnia klatka) dostaje w zapisie poprawkę. */
  private before(t: number, out: JudgeEvent[]): number {
    const ms = Math.round(t * 1000);
    this.to(at(ms), out);
    const late = this.tick! - at(ms);
    if (late > 0) this.log.add('late', ms, late);
    return ms;
  }

  strum(t: number, held: number): JudgeEvent[] {
    const out: JudgeEvent[] = [];
    const ms = this.before(t, out);
    this.log.add('strum', ms, held);
    this.held = held;
    out.push(...this.judge.strum(ms / 1000, held));
    return out;
  }

  fretChange(t: number, held: number): JudgeEvent[] {
    const out: JudgeEvent[] = [];
    const ms = this.before(t, out);
    this.log.add('frets', ms, held);
    this.held = held;
    out.push(...this.judge.fretChange(ms / 1000, held));
    return out;
  }

  tap(t: number, lane: number, held: number): JudgeEvent[] {
    const out: JudgeEvent[] = [];
    const ms = this.before(t, out);
    this.log.add('tap', ms, (lane << 5) | held);
    this.held = held;
    out.push(...this.judge.tap(ms / 1000, lane, held));
    return out;
  }

  openStrum(t: number): JudgeEvent[] {
    const out: JudgeEvent[] = [];
    const ms = this.before(t, out);
    this.log.add('open', ms);
    out.push(...this.judge.openStrum(ms / 1000));
    return out;
  }

  private get now(): number {
    return (this.tick ?? 0) * TICK_MS;
  }

  activateUltra(): JudgeEvent[] {
    if (this.tick === null) return [];
    const e = this.judge.activateUltra();
    if (e.length) this.log.add('ultra', this.now);
    return e;
  }

  /** Premia do wskaźnika Ultra, w pełnych procentach. */
  addUltra(gain: number): void {
    this.judge.addUltra(gain);
    this.log.add('ultra', this.now, Math.round(gain * 100));
  }

  /** Wspólne Ultra w kooperacji zależy od innych graczy, więc też trafia do zapisu. */
  setUltraFactor(f: number): void {
    if (f === this.judge.ultraFactor) return;
    this.judge.ultraFactor = f;
    this.log.add('whammy', this.now, f * 2 + (this.whammy ? 1 : 0));
  }

  /** Klatka gry: co gracz trzyma i wszystkie klatki silnika do chwili `t`. */
  frame(t: number, held: number, whammy = 0, auto = false): JudgeEvent[] {
    if (auto) return this.judge.frame(t, held, whammy, true);
    const out: JudgeEvent[] = [];
    const n = at(Math.round(t * 1000));
    if (this.tick === null) this.step(n, out);
    if (held !== this.held) this.log.add('held', this.now, (this.held = held));
    const w = whammy > 0.25;
    if (w !== this.whammy) this.log.add('whammy', this.now, this.judge.ultraFactor * 2 + ((this.whammy = w) ? 1 : 0));
    this.to(n, out);
    return out;
  }
}

/** Powtórka: te same klatki i naciśnięcia z zapisu. */
export class Playback extends Ticker {
  private k = 0;

  constructor(judge: Judge, private readonly log: LoggedInput[]) {
    super(judge);
  }

  /** Wszystko do chwili `t`. */
  advance(t: number): JudgeEvent[] {
    const out: JudgeEvent[] = [];
    const n = at(Math.round(t * 1000));
    if (this.tick === null) {
      const first = this.log[0];
      this.step(Math.min(n, first ? first.tick : n), out);
    }
    for (;;) {
      while (this.k < this.log.length && this.log[this.k].tick <= this.tick!) this.apply(this.log[this.k++], out);
      if (this.tick! >= n) return out;
      this.step(this.tick! + 1, out);
    }
  }

  private apply(e: LoggedInput, out: JudgeEvent[]): void {
    const j = this.judge;
    const t = e.ms / 1000;
    switch (e.kind) {
      case 'strum': out.push(...j.strum(t, (this.held = e.value))); break;
      case 'frets': out.push(...j.fretChange(t, (this.held = e.value))); break;
      case 'tap': out.push(...j.tap(t, e.value >> 5, (this.held = e.value & 31))); break;
      case 'open': out.push(...j.openStrum(t)); break;
      case 'ultra':
        if (e.value) j.addUltra(e.value / 100);
        else out.push(...j.activateUltra());
        break;
      case 'held': this.held = e.value; break;
      case 'whammy': j.ultraFactor = e.value >> 1; this.whammy = (e.value & 1) === 1; break;
      default: break;
    }
  }
}

/** Cała zapisana gra na podanych zasadach: sprawdzenie powtórki albo przeliczenie wyniku po zmianie zasad. */
export function replay(notes: ChartNote[], opts: JudgeOptions, text: string): Judge {
  const j = new Judge(notes, opts);
  const log = readLog(text);
  const last = j.groups.at(-1);
  new Playback(j, log).advance(Math.max((last?.time ?? 0) + (last?.length ?? 0) + 3, (log.at(-1)?.ms ?? 0) / 1000));
  return j;
}
