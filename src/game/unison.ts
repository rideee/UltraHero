// Wspólne frazy Ultra w kooperacji (autor 2026-12-25, 0.6.20): gdy wszyscy zagrają tę samą frazę, każdy dostaje premię.
// SPDX-License-Identifier: GPL-3.0-or-later

/** Frazy zaczynające się w tym odstępie (s) to ta sama fraza na różnych partiach. */
export const UNISON_GAP = 0.15;
/** Premia do wskaźnika Ultra każdego gracza. */
export const UNISON_GAIN = 0.25;

export class Unison {
  /** Dla każdego toru: numer wspólnej frazy według numeru frazy w jego partii; -1 = tylko jego. */
  private readonly groupOf: number[][];
  private readonly hits: Set<number>[];
  readonly count: number;

  constructor(phrases: readonly (readonly { time: number }[])[]) {
    this.groupOf = phrases.map((p) => p.map(() => -1));
    let groups = 0;
    (phrases[0] ?? []).forEach((first, i) => {
      const same = phrases.map((p) => p.findIndex((x) => Math.abs(x.time - first.time) <= UNISON_GAP));
      if (phrases.length < 2 || same.some((k) => k < 0)) return;
      same.forEach((k, lane) => (this.groupOf[lane][k] = groups));
      this.groupOf[0][i] = groups++;
    });
    this.count = groups;
    this.hits = Array.from({ length: groups }, () => new Set<number>());
  }

  /** Tor zagrał frazę; `true`, gdy zagrali ją już wszyscy z `alive` (co najmniej dwóch). */
  hit(lane: number, phrase: number, alive: readonly number[]): boolean {
    const g = this.groupOf[lane]?.[phrase] ?? -1;
    if (g < 0 || this.hits[g].has(lane)) return false;
    this.hits[g].add(lane);
    return alive.length > 1 && alive.every((l) => this.hits[g].has(l));
  }
}
