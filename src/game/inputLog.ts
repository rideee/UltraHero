/**
 * Zapis naciśnięć gry (0.6.4, autor 2026-12-25): co dostał silnik i kiedy, więc przy następnej zmianie zasad wynik da się
 * przeliczyć. Zdarzenie = różnica czasu w ms i (wartość × 8 + rodzaj), oba jako liczby zmiennej długości; całość base64.
 */
import type { ChartNote } from './chart';
import { Judge, type JudgeOptions } from './judge';

export const LOG_KIND = { strum: 0, frets: 1, tap: 2, open: 3, ultra: 4, whammy: 5 } as const;
export type LogKind = keyof typeof LOG_KIND;
/** Dłuższy zapis (bardzo długi utwór) nie idzie na serwer. */
export const MAX_LOG = 300_000;

export class InputLog {
  private bytes: number[] = [];
  private last = 0;
  private whammy = false;

  private num(v: number): void {
    while (v > 127) {
      this.bytes.push((v & 127) | 128);
      v = Math.floor(v / 128);
    }
    this.bytes.push(v);
  }

  add(kind: LogKind, t: number, value = 0): void {
    const ms = Math.round(t * 1000);
    const d = ms - this.last;
    this.last = ms;
    this.num(d >= 0 ? d * 2 : -d * 2 - 1);
    this.num(value * 8 + LOG_KIND[kind]);
  }

  /** Whammy zapisujemy tylko przy zmianie. */
  setWhammy(t: number, on: boolean): void {
    if (on === this.whammy) return;
    this.whammy = on;
    this.add('whammy', t, on ? 1 : 0);
  }

  toString(): string {
    let s = '1';
    let bin = '';
    for (const b of this.bytes) bin += String.fromCharCode(b);
    s += btoa(bin);
    return s;
  }
}

export interface LoggedInput {
  t: number;
  kind: LogKind;
  value: number;
}

export function readLog(text: string): LoggedInput[] {
  if (text[0] !== '1') return [];
  const bin = atob(text.slice(1));
  const names = Object.keys(LOG_KIND) as LogKind[];
  const out: LoggedInput[] = [];
  let i = 0;
  const num = (): number => {
    let v = 0;
    let m = 1;
    for (;;) {
      const b = bin.charCodeAt(i++);
      v += (b & 127) * m;
      if (b < 128) return v;
      m *= 128;
    }
  };
  let ms = 0;
  while (i < bin.length) {
    const d = num();
    ms += d % 2 ? -(d + 1) / 2 : d / 2;
    const x = num();
    out.push({ t: ms / 1000, kind: names[x & 7]!, value: x >> 3 });
  }
  return out;
}

/** Odtwarza zapisaną grę na podanych zasadach (klatki co 1/120 s). */
export function replay(notes: ChartNote[], opts: JudgeOptions, log: LoggedInput[]): Judge {
  const j = new Judge(notes, opts);
  const end = (j.groups.at(-1)?.time ?? 0) + (j.groups.at(-1)?.length ?? 0) + 3;
  let k = 0;
  let held = 0;
  let whammy = 0;
  for (let t = Math.min(0, log[0]?.t ?? 0); t < end; t += 1 / 120) {
    while (k < log.length && log[k]!.t <= t) {
      const e = log[k++]!;
      if (e.kind === 'strum') j.strum(e.t, (held = e.value));
      else if (e.kind === 'frets') j.fretChange(e.t, (held = e.value));
      else if (e.kind === 'tap') j.tap(e.t, e.value >> 5, (held = e.value & 31));
      else if (e.kind === 'open') j.openStrum(e.t);
      else if (e.kind === 'ultra') j.activateUltra();
      else whammy = e.value;
    }
    j.frame(t, held, whammy);
  }
  return j;
}
