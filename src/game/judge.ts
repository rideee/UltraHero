import { OPEN_LANE, type BeatLine, type ChartNote, type NoteKind, type TimeSpan } from './chart';
import { SOLO_BONUS_PER_NOTE,
  BeatClock,
  baseMultiplier,
  ULTRA_FACTOR,
  NOTE_POINTS,
  SUSTAIN_POINTS_PER_BEAT,
  ULTRA_FULL_BEATS,
  ULTRA_MIN_TO_ACTIVATE,
  ULTRA_PHRASE_GAIN,
  ULTRA_WHAMMY_PER_BEAT,
} from './scoring';

/**
 * Ocena gry. Czysta logika bez przeglądarki: dostaje czasy uderzeń (sekundy utworu, już po kalibracji)
 * i maski wciśniętych progów, oddaje oceny, punkty, sustainy i stan Ultra.
 *
 * - Strum (tryb gitarowy): `strum` + `fretChange`; HOPO i tap da się zagrać samym progiem.
 * - Gamepad mode: `tap` (wciśnięcie progu = uderzenie), `openStrum` dla nut open.
 * - Co klatkę `frame`: pudła po minięciu okna, sustainy (trzymanie, punkty, whammy), zużycie Ultra.
 */

export type Grade = 'perfect' | 'good' | 'ok' | 'miss';

/** Połowy okien czasowych (s): uderzenie w ±perfect to Perfect itd. */
export const WINDOWS = { perfect: 0.045, good: 0.09, ok: 0.14 } as const;

/**
 * Ile po strumie można jeszcze docisnąć progi (s). Na klawiaturze strum i próg rzadko padają
 * w tej samej milisekundzie; bez tej tolerancji próg wciśnięty 10 ms za późno dawał overstrum.
 */
export const STRUM_LENIENCY = 0.06;
/** Strum tuż po HOPO/tapie zagranym progiem nie jest overstrumem (gracz „dobija” nutę). */
export const HOPO_STRUM_LENIENCY = 0.1;
/** Puszczenie sustaina tyle przed końcem liczy się jak dotrzymanie do końca. */
export const SUSTAIN_RELEASE_LENIENCY = 0.08;

export const NoteState = { Pending: 0, Hit: 1, Missed: 2 } as const;
export type NoteState = (typeof NoteState)[keyof typeof NoteState];

/** Stan ogona sustaina (do rysowania). */
export const TailState = { None: 0, Holding: 1, Dropped: 2 } as const;
export type TailState = (typeof TailState)[keyof typeof TailState];

const OPEN_BIT = 1 << OPEN_LANE;

/** Nuty o tym samym czasie tworzą jedną grupę (akord albo pojedyncza nuta). */
export interface NoteGroup {
  time: number;
  /** Maska progów: bit 0 = zielony … bit 4 = pomarańczowy, bit 5 = open. */
  mask: number;
  /** Indeksy nut w `chart.notes`. */
  notes: number[];
  state: NoteState;
  kind: NoteKind;
  /** Najdłuższy sustain w grupie (s); 0 = bez sustaina. */
  length: number;
  /** Indeks frazy Ultra albo -1. */
  phrase: number;
}

export type JudgeEvent =
  | { kind: 'hit'; grade: Exclude<Grade, 'miss'>; offset: number; group: NoteGroup }
  | { kind: 'miss'; group: NoteGroup }
  | { kind: 'overstrum'; time: number }
  | { kind: 'sustainDrop'; group: NoteGroup }
  | { kind: 'phrase'; group: NoteGroup }
  | { kind: 'solo'; hit: number; total: number; bonus: number }
  | { kind: 'ultraOn' }
  | { kind: 'ultraOff' };

export interface JudgeStats {
  perfect: number;
  good: number;
  ok: number;
  miss: number;
  overstrum: number;
  combo: number;
  maxCombo: number;
  score: number;
  /** Ukończone frazy Ultra. */
  phrasesHit: number;
  /** Suma bonusów za solówki (zawiera się w `score`). */
  soloBonus: number;
}

/** Tolerancja przy grupowaniu nut w akord (s). */
const CHORD_EPSILON = 0.002;

export type Windows = { perfect: number; good: number; ok: number };

export function gradeFor(offset: number, w: Windows = WINDOWS): Exclude<Grade, 'miss'> | null {
  const a = Math.abs(offset);
  if (a <= w.perfect) return 'perfect';
  if (a <= w.good) return 'good';
  if (a <= w.ok) return 'ok';
  return null;
}

function highestBit(mask: number): number {
  return mask === 0 ? -1 : 31 - Math.clz32(mask);
}

/**
 * Czy wciśnięte progi pasują do grupy. Pojedyncza nuta: najwyższy wciśnięty próg musi być tym progiem,
 * niższe mogą być trzymane („kotwiczenie”). Akord: dokładnie te progi. Open: żaden próg.
 */
export function fretsMatch(groupMask: number, held: number): boolean {
  if (groupMask === OPEN_BIT) return held === 0;
  if ((groupMask & (groupMask - 1)) === 0) return highestBit(held) === highestBit(groupMask);
  return held === groupMask;
}

/**
 * Czy progi wystarczają do trzymania sustaina. `tailMask` = progi nut akordu, których ogon jeszcze trwa:
 * te muszą być wciśnięte; puszczenie nuty akordu bez ogona (albo z krótszym, już skończonym) niczego nie zrywa
 * (autor 2026-12-17: puszczenie czerwonego zrywało ogon niebieskiego). Wyżej od ogonów wolno trzymać tylko progi
 * z tego samego akordu (`groupMask`). Open trzyma się sam.
 */
export function sustainHeld(tailMask: number, held: number, groupMask = tailMask): boolean {
  if (tailMask & OPEN_BIT) return true;
  if ((held & tailMask) !== tailMask) return false;
  return highestBit(held & ~groupMask) < highestBit(tailMask);
}

export function buildGroups(notes: ChartNote[], ultra: TimeSpan[] = []): NoteGroup[] {
  const groups: NoteGroup[] = [];
  const phraseOf = (t: number) => ultra.findIndex((p) => t >= p.time - CHORD_EPSILON && t < p.end);
  notes.forEach((n, i) => {
    const last = groups[groups.length - 1];
    const kind = n.kind ?? 'strum';
    if (last && Math.abs(n.time - last.time) <= CHORD_EPSILON) {
      last.mask |= 1 << n.lane;
      last.notes.push(i);
      last.length = Math.max(last.length, n.length ?? 0);
      if (kind === 'tap' || (kind === 'hopo' && last.kind === 'strum')) last.kind = kind;
    } else {
      groups.push({
        time: n.time,
        mask: 1 << n.lane,
        notes: [i],
        state: NoteState.Pending,
        kind,
        length: n.length ?? 0,
        phrase: phraseOf(n.time),
      });
    }
  });
  return groups;
}

interface ActiveSustain {
  group: NoteGroup;
  end: number;
  /** Do kiedy naliczone punkty. */
  last: number;
}

export interface JudgeOptions {
  ultra?: TimeSpan[];
  beats?: BeatLine[];
  /** Solówki: po końcu każdej bonus za trafione w niej nuty. */
  solos?: TimeSpan[];
  /** Modyfikator Precyzja: okna trafień razy tyle (1 = zwykłe). */
  windowScale?: number;
  /** Modyfikator Wszystko strumem: HOPO i tapy nie grają się samym progiem. */
  allStrum?: boolean;
}

export class Judge {
  readonly groups: NoteGroup[];
  /** Stan każdej nuty z chartu (do rysowania toru). */
  readonly noteState: Uint8Array;
  /** Stan ogona sustaina każdej nuty (do rysowania toru). */
  readonly tailState: Uint8Array;
  stats: JudgeStats = Judge.emptyStats();
  /** Wskaźnik Ultra 0–1. */
  ultraMeter = 0;
  ultraActive = false;
  /** Ile Ultra mnoży mnożnik; w kooperacji ustawia to gra co klatkę według liczby graczy z Ultra. */
  ultraFactor = ULTRA_FACTOR;
  /** Liczba fraz Ultra, które mają nuty. */
  readonly phraseCount: number;
  /** Okna trafień tej gry (z modyfikatorem Precyzja węższe). */
  readonly w: Windows;
  private readonly allStrum: boolean;

  private readonly clock: BeatClock;
  /** Indeks pierwszej grupy, która może być jeszcze nieoceniona. */
  private next = 0;
  /** Strum czekający na dociśnięcie progów (czas strumu) albo null. */
  private pendingStrum: number | null = null;
  /** Czas ostatniego trafienia samym progiem (HOPO/tap w trybie ze strumem). */
  private lastFretHit: number | null = null;
  private sustains: ActiveSustain[] = [];
  /** Ostatnia grupa każdej frazy i frazy przerwane pudłem. */
  private phraseLast = new Map<number, NoteGroup>();
  private phraseFailed = new Set<number>();
  private lastFrame: number | null = null;

  constructor(
    private readonly notes: ChartNote[],
    opts: JudgeOptions = {},
  ) {
    const k = opts.windowScale ?? 1;
    this.w = { perfect: WINDOWS.perfect * k, good: WINDOWS.good * k, ok: WINDOWS.ok * k };
    this.allStrum = opts.allStrum === true;
    this.groups = buildGroups(notes, opts.ultra);
    this.noteState = new Uint8Array(notes.length);
    this.tailState = new Uint8Array(notes.length);
    this.clock = new BeatClock(opts.beats ?? []);
    for (const g of this.groups) if (g.phrase >= 0) this.phraseLast.set(g.phrase, g);
    this.phraseCount = this.phraseLast.size;
    this.solos = (opts.solos ?? [])
      .map((s) => ({ end: s.end, notes: notes.flatMap((n, i) => (n.time >= s.time - CHORD_EPSILON && n.time < s.end ? [i] : [])) }))
      .filter((s) => s.notes.length > 0);
  }

  /** Solówki z indeksami nut; `next` = pierwsza jeszcze nierozliczona. */
  private readonly solos: { end: number; notes: number[] }[];
  private nextSolo = 0;

  /** Rozlicza solówki, których koniec (z oknem na ostatnią nutę) już minął. */
  private settleSolos(t: number, events: JudgeEvent[]): void {
    while (this.nextSolo < this.solos.length && t > this.solos[this.nextSolo].end + this.w.ok) {
      const s = this.solos[this.nextSolo++];
      const hit = s.notes.filter((i) => this.noteState[i] === NoteState.Hit).length;
      const bonus = hit * SOLO_BONUS_PER_NOTE;
      this.stats.score += bonus;
      this.stats.soloBonus += bonus;
      events.push({ kind: 'solo', hit, total: s.notes.length, bonus });
    }
  }

  static emptyStats(): JudgeStats {
    return { perfect: 0, good: 0, ok: 0, miss: 0, overstrum: 0, combo: 0, maxCombo: 0, score: 0, phrasesHit: 0, soloBonus: 0 };
  }

  /** Bieżący mnożnik (z Ultra). */
  get multiplier(): number {
    return baseMultiplier(this.stats.combo) * (this.ultraActive ? this.ultraFactor : 1);
  }

  /** Wynik bazowy (wszystko trafione, bez mnożnika i Ultra) do liczenia gwiazdek. */
  baseScore(): number {
    let total = 0;
    for (const g of this.groups) {
      const n = g.notes.length;
      total += NOTE_POINTS * n;
      if (g.length > 0) total += SUSTAIN_POINTS_PER_BEAT * n * this.clock.beatsBetween(g.time, g.time + g.length);
    }
    return Math.round(total);
  }

  /** Ułamek ocenionych grup, które zostały trafione. */
  accuracy(): number {
    const judged = this.stats.perfect + this.stats.good + this.stats.ok + this.stats.miss;
    return judged === 0 ? 1 : (judged - this.stats.miss) / judged;
  }

  /** Czy wszystkie grupy są już ocenione i sustainy skończone. */
  get finished(): boolean {
    return this.next >= this.groups.length && this.sustains.length === 0;
  }

  /** Czy gracz trzyma teraz jakiś sustain (whammy zmienia wtedy dźwięk). */
  get sustaining(): boolean {
    return this.sustains.length > 0;
  }

  reset(): void {
    for (const g of this.groups) g.state = NoteState.Pending;
    this.noteState.fill(NoteState.Pending);
    this.tailState.fill(TailState.None);
    this.stats = Judge.emptyStats();
    this.next = 0;
    this.nextSolo = 0;
    this.pendingStrum = null;
    this.lastFretHit = null;
    this.sustains = [];
    this.phraseFailed.clear();
    this.ultraMeter = 0;
    this.ultraActive = false;
    this.ultraFactor = ULTRA_FACTOR;
    this.lastFrame = null;
  }

  /** Strum w chwili `t` z wciśniętymi progami `held`. */
  strum(t: number, held: number): JudgeEvent[] {
    const events = this.advance(t);
    if (this.pendingStrum !== null) events.push(this.overstrum(this.pendingStrum));
    if (this.tryHit(t, (g) => fretsMatch(g.mask, held), events)) return events;
    if (this.lastFretHit !== null && t - this.lastFretHit <= HOPO_STRUM_LENIENCY) {
      // Strum „dobijający” HOPO zagrane progiem: nic nie psuje.
      this.lastFretHit = null;
      return events;
    }
    if (this.firstPendingInWindow(t) >= 0) {
      // Jest nuta w zasięgu: dajemy chwilę na dociśnięcie progów.
      this.pendingStrum = t;
      return events;
    }
    events.push(this.overstrum(t));
    return events;
  }

  /**
   * Zmiana wciśniętych progów w chwili `t` (tryb ze strumem): może dokończyć czekający strum
   * albo zagrać HOPO (przy trwającym combo) lub tap samym progiem.
   */
  fretChange(t: number, held: number): JudgeEvent[] {
    const events = this.advance(t);
    const strumTime = this.pendingStrum;
    if (strumTime !== null) {
      if (this.tryHit(strumTime, (g) => fretsMatch(g.mask, held), events)) this.pendingStrum = null;
      return events;
    }
    if (this.allStrum) return events;
    const tappable = (g: NoteGroup) =>
      (g.kind === 'tap' || (g.kind === 'hopo' && this.stats.combo > 0)) && fretsMatch(g.mask, held);
    if (this.tryHit(t, tappable, events, true)) this.lastFretHit = t;
    return events;
  }

  /**
   * Gamepad mode: wciśnięcie progu `lane` w chwili `t` jest uderzeniem.
   * Akord zalicza się, gdy dociśnięty zostanie ostatni jego próg. Wciśnięcie bez żadnej nuty
   * w zasięgu to pudło; wciśnięcie innego progu, gdy nuta jest w zasięgu, nic nie psuje (kotwiczenie).
   */
  tap(t: number, lane: number, held: number): JudgeEvent[] {
    const events = this.advance(t);
    const bit = 1 << lane;
    if (this.tryHit(t, (g) => (g.mask & bit) !== 0 && fretsMatch(g.mask, held), events)) return events;
    if (this.firstPendingInWindow(t) < 0) events.push(this.overstrum(t));
    return events;
  }

  /** Gamepad mode: strum gra nuty open (progi nie mają znaczenia); bez nuty open w zasięgu nic nie robi. */
  openStrum(t: number): JudgeEvent[] {
    const events = this.advance(t);
    this.tryHit(t, (g) => (g.mask & OPEN_BIT) !== 0, events, true);
    return events;
  }

  /** Włącza Ultra, jeśli wskaźnik jest naładowany co najmniej do połowy. */
  activateUltra(): JudgeEvent[] {
    if (this.ultraActive || this.ultraMeter < ULTRA_MIN_TO_ACTIVATE - 1e-9) return [];
    this.ultraActive = true;
    return [{ kind: 'ultraOn' }];
  }

  /**
   * Co klatkę: pudła, sustainy i Ultra. `held` = wciśnięte progi, `whammy` 0–1;
   * `auto` (autoplay) trafia nuty i trzyma sustainy sam.
   */
  frame(t: number, held: number, whammy = 0, auto = false): JudgeEvent[] {
    const events = auto ? this.autoplay(t) : this.advance(t);
    this.settleSolos(t, events);
    const prev = this.lastFrame ?? t;
    this.lastFrame = t;

    for (let i = this.sustains.length - 1; i >= 0; i--) {
      const s = this.sustains[i];
      const g = s.group;
      // Progi nut, których ogon jeszcze trwa (nuty akordu mogą mieć różne długości albo nie mieć ogona).
      let tails = 0;
      for (const n of g.notes) {
        const note = this.notes[n];
        if (note.time + (note.length ?? 0) > t + SUSTAIN_RELEASE_LENIENCY) tails |= 1 << note.lane;
      }
      // Bez trwających ogonów (ostatnie chwile) puszczenie liczy się jak dotrzymanie do końca.
      const holding = auto || (tails !== 0 && sustainHeld(tails, held, g.mask));
      if (!holding && t < s.end - SUSTAIN_RELEASE_LENIENCY) {
        this.setTail(g, TailState.Dropped);
        this.sustains.splice(i, 1);
        events.push({ kind: 'sustainDrop', group: g });
        continue;
      }
      // Puszczenie w ostatniej chwili liczy się jak dotrzymanie do końca.
      const upTo = holding ? Math.min(t, s.end) : s.end;
      if (upTo > s.last) {
        const beats = this.clock.beatsBetween(s.last, upTo);
        this.stats.score += SUSTAIN_POINTS_PER_BEAT * g.notes.length * beats * this.multiplier;
        if (g.phrase >= 0 && !this.phraseFailed.has(g.phrase) && (whammy > 0.25 || auto)) {
          this.ultraMeter = Math.min(1, this.ultraMeter + ULTRA_WHAMMY_PER_BEAT * beats);
        }
        s.last = upTo;
      }
      if (s.last >= s.end) {
        this.setTail(g, TailState.None);
        this.sustains.splice(i, 1);
      }
    }

    if (this.ultraActive && t > prev) {
      this.ultraMeter -= this.clock.beatsBetween(prev, t) / ULTRA_FULL_BEATS;
      if (this.ultraMeter <= 0) {
        this.ultraMeter = 0;
        this.ultraActive = false;
        events.push({ kind: 'ultraOff' });
      }
    }
    return events;
  }

  /** Oznacza jako chybione grupy, których okno już minęło. */
  advance(t: number): JudgeEvent[] {
    const events: JudgeEvent[] = [];
    if (this.pendingStrum !== null && t - this.pendingStrum > STRUM_LENIENCY) {
      events.push(this.overstrum(this.pendingStrum));
    }
    while (this.next < this.groups.length) {
      const g = this.groups[this.next];
      if (g.state === NoteState.Pending) {
        if (t - g.time <= this.w.ok) break;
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
      if (g.state === NoteState.Pending) this.hit(g, 'perfect', 0, events);
      this.next++;
    }
    return events;
  }

  /**
   * Trafia pierwszą nieocenioną grupę w oknie spełniającą `matches`; wcześniejsze stają się pudłami.
   * `nextOnly`: tylko najbliższa nieoceniona grupa (HOPO, tap i open nie przeskakują nut).
   */
  private tryHit(t: number, matches: (g: NoteGroup) => boolean, events: JudgeEvent[], nextOnly = false): boolean {
    for (let i = this.next; i < this.groups.length; i++) {
      const g = this.groups[i];
      if (g.time - t > this.w.ok) break;
      if (g.state !== NoteState.Pending) continue;
      const grade = gradeFor(t - g.time, this.w);
      if (!grade) continue;
      if (!matches(g)) {
        if (nextOnly) return false;
        continue;
      }
      for (let j = this.next; j < i; j++) {
        if (this.groups[j].state === NoteState.Pending) events.push(this.miss(this.groups[j]));
      }
      this.hit(g, grade, t - g.time, events);
      this.skipJudged();
      return true;
    }
    return false;
  }

  private firstPendingInWindow(t: number): number {
    for (let i = this.next; i < this.groups.length; i++) {
      const g = this.groups[i];
      if (g.time - t > this.w.ok) break;
      if (g.state === NoteState.Pending && gradeFor(t - g.time, this.w)) return i;
    }
    return -1;
  }

  private overstrum(t: number): JudgeEvent {
    this.pendingStrum = null;
    this.stats.overstrum++;
    this.breakCombo();
    return { kind: 'overstrum', time: t };
  }

  private hit(g: NoteGroup, grade: Exclude<Grade, 'miss'>, offset: number, events: JudgeEvent[]): void {
    g.state = NoteState.Hit;
    for (const n of g.notes) this.noteState[n] = NoteState.Hit;
    this.stats[grade]++;
    this.stats.combo++;
    this.stats.maxCombo = Math.max(this.stats.maxCombo, this.stats.combo);
    this.stats.score += NOTE_POINTS * g.notes.length * this.multiplier;
    events.push({ kind: 'hit', grade, offset, group: g });
    if (g.length > 0) {
      // Sustain liczy się od czasu nuty, także przy uderzeniu odrobinę wcześniej lub później.
      this.sustains.push({ group: g, end: g.time + g.length, last: g.time });
      this.setTail(g, TailState.Holding);
    }
    if (g.phrase >= 0 && this.phraseLast.get(g.phrase) === g && !this.phraseFailed.has(g.phrase)) {
      this.ultraMeter = Math.min(1, this.ultraMeter + ULTRA_PHRASE_GAIN);
      this.stats.phrasesHit++;
      events.push({ kind: 'phrase', group: g });
    }
  }

  private miss(g: NoteGroup): JudgeEvent {
    g.state = NoteState.Missed;
    for (const n of g.notes) this.noteState[n] = NoteState.Missed;
    this.stats.miss++;
    if (g.phrase >= 0) this.phraseFailed.add(g.phrase);
    this.breakCombo();
    return { kind: 'miss', group: g };
  }

  private setTail(g: NoteGroup, state: TailState): void {
    for (const n of g.notes) if ((this.notes[n].length ?? 0) > 0) this.tailState[n] = state;
  }

  private breakCombo(): void {
    this.stats.combo = 0;
  }

  private skipJudged(): void {
    while (this.next < this.groups.length && this.groups[this.next].state !== NoteState.Pending) this.next++;
  }
}
