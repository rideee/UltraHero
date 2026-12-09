import type { ChartNote } from './chart';

/**
 * Ocena trafień. Czysta logika bez przeglądarki: dostaje czas uderzenia (sekundy utworu,
 * już po kalibracji) i maskę wciśniętych progów, oddaje ocenę.
 *
 * Etap 3: nuty strumowane (pojedyncze i akordy). HOPO, tap, open, sustain i Ultra dochodzą w etapie 5.
 */

export type Grade = 'perfect' | 'good' | 'ok' | 'miss';

/** Połowy okien czasowych (s): uderzenie w ±perfect to Perfect itd. */
export const WINDOWS = { perfect: 0.035, good: 0.07, ok: 0.11 } as const;

export const NoteState = { Pending: 0, Hit: 1, Missed: 2 } as const;
export type NoteState = (typeof NoteState)[keyof typeof NoteState];

/** Nuty o tym samym czasie tworzą jedną grupę (akord albo pojedyncza nuta). */
export interface NoteGroup {
  time: number;
  /** Maska progów: bit 0 = zielony … bit 4 = pomarańczowy. */
  mask: number;
  /** Indeksy nut w `chart.notes`. */
  notes: number[];
  state: NoteState;
}

export type JudgeEvent =
  | { kind: 'hit'; grade: Exclude<Grade, 'miss'>; offset: number; group: NoteGroup }
  | { kind: 'miss'; group: NoteGroup }
  | { kind: 'overstrum'; time: number };

export interface JudgeStats {
  perfect: number;
  good: number;
  ok: number;
  miss: number;
  overstrum: number;
  combo: number;
  maxCombo: number;
}

/** Tolerancja przy grupowaniu nut w akord (s). */
const CHORD_EPSILON = 0.002;

export function gradeFor(offset: number): Exclude<Grade, 'miss'> | null {
  const a = Math.abs(offset);
  if (a <= WINDOWS.perfect) return 'perfect';
  if (a <= WINDOWS.good) return 'good';
  if (a <= WINDOWS.ok) return 'ok';
  return null;
}

function highestBit(mask: number): number {
  return mask === 0 ? -1 : 31 - Math.clz32(mask);
}

/**
 * Czy wciśnięte progi pasują do grupy. Pojedyncza nuta: najwyższy wciśnięty próg musi być tym progiem,
 * niższe mogą być trzymane („kotwiczenie”). Akord: dokładnie te progi.
 */
export function fretsMatch(groupMask: number, held: number): boolean {
  if ((groupMask & (groupMask - 1)) === 0) return highestBit(held) === highestBit(groupMask);
  return held === groupMask;
}

export function buildGroups(notes: ChartNote[]): NoteGroup[] {
  const groups: NoteGroup[] = [];
  notes.forEach((n, i) => {
    const last = groups[groups.length - 1];
    if (last && Math.abs(n.time - last.time) <= CHORD_EPSILON) {
      last.mask |= 1 << n.lane;
      last.notes.push(i);
    } else {
      groups.push({ time: n.time, mask: 1 << n.lane, notes: [i], state: NoteState.Pending });
    }
  });
  return groups;
}

export class Judge {
  readonly groups: NoteGroup[];
  /** Stan każdej nuty z chartu (do rysowania toru). */
  readonly noteState: Uint8Array;
  stats: JudgeStats = Judge.emptyStats();
  /** Indeks pierwszej grupy, która może być jeszcze nieoceniona. */
  private next = 0;

  constructor(notes: ChartNote[]) {
    this.groups = buildGroups(notes);
    this.noteState = new Uint8Array(notes.length);
  }

  static emptyStats(): JudgeStats {
    return { perfect: 0, good: 0, ok: 0, miss: 0, overstrum: 0, combo: 0, maxCombo: 0 };
  }

  reset(): void {
    for (const g of this.groups) g.state = NoteState.Pending;
    this.noteState.fill(NoteState.Pending);
    this.stats = Judge.emptyStats();
    this.next = 0;
  }

  /** Strum w chwili `t` z wciśniętymi progami `held`. */
  strum(t: number, held: number): JudgeEvent[] {
    const events = this.advance(t);
    for (let i = this.next; i < this.groups.length; i++) {
      const g = this.groups[i];
      if (g.time - t > WINDOWS.ok) break;
      if (g.state !== NoteState.Pending) continue;
      const grade = gradeFor(t - g.time);
      if (!grade || !fretsMatch(g.mask, held)) continue;
      // Trafienie późniejszej grupy oznacza, że wcześniejsze nieoceniane zostały pominięte.
      for (let j = this.next; j < i; j++) {
        if (this.groups[j].state === NoteState.Pending) events.push(this.miss(this.groups[j]));
      }
      events.push(this.hit(g, grade, t - g.time));
      this.skipJudged();
      return events;
    }
    this.stats.overstrum++;
    this.breakCombo();
    events.push({ kind: 'overstrum', time: t });
    return events;
  }

  /** Oznacza jako chybione grupy, których okno już minęło. Wołane co klatkę. */
  advance(t: number): JudgeEvent[] {
    const events: JudgeEvent[] = [];
    while (this.next < this.groups.length) {
      const g = this.groups[this.next];
      if (g.state === NoteState.Pending) {
        if (t - g.time <= WINDOWS.ok) break;
        events.push(this.miss(g));
      }
      this.next++;
    }
    return events;
  }

  /** Tryb automatyczny (debug): trafia idealnie każdą grupę, której czas minął. */
  autoplay(t: number): JudgeEvent[] {
    const events: JudgeEvent[] = [];
    while (this.next < this.groups.length && this.groups[this.next].time <= t) {
      const g = this.groups[this.next];
      if (g.state === NoteState.Pending) events.push(this.hit(g, 'perfect', 0));
      this.next++;
    }
    return events;
  }

  private hit(g: NoteGroup, grade: Exclude<Grade, 'miss'>, offset: number): JudgeEvent {
    g.state = NoteState.Hit;
    for (const n of g.notes) this.noteState[n] = NoteState.Hit;
    this.stats[grade]++;
    this.stats.combo++;
    this.stats.maxCombo = Math.max(this.stats.maxCombo, this.stats.combo);
    return { kind: 'hit', grade, offset, group: g };
  }

  private miss(g: NoteGroup): JudgeEvent {
    g.state = NoteState.Missed;
    for (const n of g.notes) this.noteState[n] = NoteState.Missed;
    this.stats.miss++;
    this.breakCombo();
    return { kind: 'miss', group: g };
  }

  private breakCombo(): void {
    this.stats.combo = 0;
  }

  private skipJudged(): void {
    while (this.next < this.groups.length && this.groups[this.next].state !== NoteState.Pending) this.next++;
  }
}
