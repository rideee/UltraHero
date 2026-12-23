import { chooseLevel, type Level } from './quality';
import { limits } from './pace';

/** Test wydajności na żądanie (0.5.73): koncert w Ultra w dwóch poziomach jakości i dwóch ujęciach. Same obliczenia, bez karty. */
export type TestShot = 'wide' | 'back';
export interface TestStep {
  level: 'high' | 'medium';
  shot: TestShot;
}
export const TEST_STEPS: TestStep[] = [
  { level: 'high', shot: 'wide' },
  { level: 'high', shot: 'back' },
  { level: 'medium', shot: 'wide' },
  { level: 'medium', shot: 'back' },
];
/** Ile trwa ujęcie (ms) i ile z niego się nie liczy, bo karta dopiero się rozpędza. */
export const STEP_MS = 3000;
const WARM_MS = 500;

export interface TestResult {
  /** Średnia i najmniej klatek na sekundę w każdym poziomie. */
  levels: Record<'high' | 'medium', { avg: number; low: number }>;
  best: Level;
  /** Najwyższy limit, który ten monitor pokaże równo i który komputer utrzyma z zapasem; null = nawet najniższy to za dużo. */
  limit: number | null;
}

const mean = (list: number[]) => list.reduce((a, b) => a + b, 0) / Math.max(1, list.length);
/** Najwolniejsza klatka ze stu: pojedyncza bywa winą systemu. */
const slowest = (list: number[]) => [...list].sort((a, b) => a - b)[Math.max(0, Math.ceil(list.length * 0.99) - 1)] ?? 0;

export class Benchmark {
  private at = 0;
  private spent = 0;
  private repeats = 0;
  private costs: number[][] = TEST_STEPS.map(() => []);

  get step(): TestStep | null {
    return TEST_STEPS[this.at] ?? null;
  }

  get done(): boolean {
    return this.at >= TEST_STEPS.length;
  }

  get progress(): number {
    return Math.min(1, (this.at + Math.min(1, this.spent / STEP_MS)) / TEST_STEPS.length);
  }

  /** Klatki na sekundę w tym ujęciu do tej pory; null, gdy jeszcze nic nie wiadomo. */
  get fps(): number | null {
    const list = this.costs[this.at]?.slice(-60);
    return list?.length ? 1000 / mean(list) : null;
  }

  /** Jedna narysowana klatka i jej czas (ms). */
  frame(cost: number): void {
    if (this.done || cost <= 0) return;
    this.spent += cost;
    // Bardzo wolny komputer: rozgrzewka mogłaby zjeść wszystkie klatki, więc ostatnia zawsze się liczy.
    if (this.spent > WARM_MS || this.spent >= STEP_MS) this.costs[this.at]!.push(cost);
    if (this.spent < STEP_MS) return;
    this.at++;
    this.spent = 0;
  }

  /** To ujęcie od nowa: okno było zasłonięte, karta zwolniła i liczby nic nie mówią. Kilka razy, żeby test zawsze się skończył. */
  again(): void {
    if (this.done || ++this.repeats > 5) return;
    this.costs[this.at] = [];
    this.spent = 0;
  }

  result(hz: number): TestResult {
    const of = (level: 'high' | 'medium') => this.costs.filter((_, i) => TEST_STEPS[i]!.level === level);
    const sum = (level: 'high' | 'medium') => {
      const [wide, back] = of(level) as [number[], number[]];
      // Ujęcie zza zespołu trwa w koncercie krócej niż reszta, ale najniższa wartość liczy się z obu.
      return { avg: 1000 / mean([mean(wide), mean(wide), mean(back)]), low: 1000 / Math.max(slowest(wide), slowest(back)) };
    };
    const levels = { high: sum('high'), medium: sum('medium') };
    const best = chooseLevel((l) => mean(of(l)[0]!));
    const room = best === 'low' ? Infinity : levels[best].low * 0.95;
    const limit = [hz, ...limits(hz).slice(1)].find((n) => n <= room) ?? null;
    return { levels, best, limit };
  }
}
