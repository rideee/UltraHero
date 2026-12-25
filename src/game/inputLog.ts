/**
 * Zapis naciśnięć gry (0.6.4, autor 2026-12-25): co dostał silnik i kiedy, więc grę da się obejrzeć jeszcze raz, a po zmianie
 * zasad przeliczyć. Zdarzenie = różnica czasu w ms i (wartość × 8 + rodzaj), oba jako liczby zmiennej długości; całość base64.
 * Pierwszy znak to wersja: 2 (od 0.6.18) odtwarza się co do punktu, 1 tylko w przybliżeniu.
 */
export const LOG_KIND = { strum: 0, frets: 1, tap: 2, open: 3, ultra: 4, whammy: 5, late: 6, held: 7 } as const;
export type LogKind = keyof typeof LOG_KIND;
/** Dłuższy zapis (bardzo długi utwór) nie idzie na serwer. */
export const MAX_LOG = 300_000;

export class InputLog {
  private bytes: number[] = [];
  private last = 0;

  private num(v: number): void {
    while (v > 127) {
      this.bytes.push((v & 127) | 128);
      v = Math.floor(v / 128);
    }
    this.bytes.push(v);
  }

  /** `ms` = pełne milisekundy czasu utworu. */
  add(kind: LogKind, ms: number, value = 0): void {
    const d = ms - this.last;
    this.last = ms;
    this.num(d >= 0 ? d * 2 : -d * 2 - 1);
    this.num(value * 8 + LOG_KIND[kind]);
  }

  get empty(): boolean {
    return this.bytes.length === 0;
  }

  toString(): string {
    let bin = '';
    for (const b of this.bytes) bin += String.fromCharCode(b);
    return `2${btoa(bin)}`;
  }
}

export interface LoggedInput {
  ms: number;
  /** Klatka silnika (co 4 ms), po której zdarzenie zaszło. */
  tick: number;
  kind: LogKind;
  value: number;
}

export function readLog(text: string): LoggedInput[] {
  if (text[0] !== '1' && text[0] !== '2') return [];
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
      if (b < 128 || i >= bin.length) return v;
      m *= 128;
    }
  };
  let ms = 0;
  let late = 0;
  while (i < bin.length) {
    const d = num();
    ms += d % 2 ? -(d + 1) / 2 : d / 2;
    const x = num();
    const kind = names[x & 7]!;
    const value = Math.floor(x / 8);
    if (kind === 'late') {
      late = value;
      continue;
    }
    // W wersji 1 whammy miało samo 0 / 1, bez mnożnika Ultra.
    out.push({ ms, tick: Math.floor(ms / 4) + late, kind, value: kind === 'whammy' && text[0] === '1' ? 4 + value : value });
    late = 0;
  }
  return out;
}
