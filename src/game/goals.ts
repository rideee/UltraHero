// Cele utworu (autor 2026-12-25, 0.6.21): przed każdym utworem trzy małe zadania dobrane do nut i do wyników gracza.
// SPDX-License-Identifier: GPL-3.0-or-later
import { lowerBound, type Chart } from './chart';
import type { SectionStat } from './practice';

export type Goal =
  | { kind: 'combo'; n: number }
  | { kind: 'accuracy'; p: number }
  | { kind: 'perfect'; p: number }
  | { kind: 'stars'; n: number }
  | { kind: 'phrases'; n: number }
  | { kind: 'solo' }
  | { kind: 'section'; index: number; name: string; p: number };

export interface GoalContext {
  /** Liczba uderzeń w partii (akord = jedno). */
  groups: number;
  phrases: number;
  /** Najlepsze dotąd wartości gracza na tej partii; brak = jeszcze niegrana. */
  best?: { accuracy: number; stars: number; maxCombo: number };
  sections: { name: string; time: number; end: number }[];
  /** Trafienia w sekcjach z ostatniego grania (ułamek), jeśli są. */
  last?: readonly (number | null)[];
}

export interface GoalResult {
  maxCombo: number;
  accuracy: number;
  stars: number;
  phrases: number;
  /** Odsetek ocen Perfect wśród wszystkich uderzeń. */
  perfect: number;
  soloClean: boolean;
  sections: readonly SectionStat[];
}

/** Najkrótsza solówka i sekcja, które nadają się na cel. */
const SOLO_NOTES = 10;
const SECTION_NOTES = 12;

export function hashOf(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return h >>> 0;
}
function rng(seed: number): () => number {
  return () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 2 ** 32);
}
const round5 = (n: number) => Math.round(n / 5) * 5;

/** Trzy różne cele; to samo `seed` daje te same, więc powtórka po przegranej ma dalej o co grać. */
export function goalsFor(chart: Chart, ctx: GoalContext, seed: number): Goal[] {
  const r = rng(seed);
  for (let i = 0; i < 5; i++) r();
  const { best, groups } = ctx;
  if (groups < 20) return [];
  const pool: Goal[] = [];
  const combo = Math.min(groups, Math.max(20, Math.round(Math.max((best?.maxCombo ?? 0) * 1.1, groups * 0.15) / 10) * 10));
  if (combo > (best?.maxCombo ?? 0)) pool.push({ kind: 'combo', n: combo });
  const acc = best ? Math.min(100, Math.floor(best.accuracy * 100) + (best.accuracy < 0.9 ? 3 : 1)) : 80;
  if (!best || best.accuracy < 0.995) pool.push({ kind: 'accuracy', p: acc });
  if (best && best.stars < 5) pool.push({ kind: 'stars', n: best.stars + 1 });
  pool.push({ kind: 'perfect', p: round5(best ? 45 + 30 * Math.max(0, best.accuracy - 0.7) : 40) });
  if (ctx.phrases >= 2) pool.push({ kind: 'phrases', n: Math.max(1, Math.min(ctx.phrases, Math.round(ctx.phrases * (best ? 0.8 : 0.5)))) });
  if ((chart.solos ?? []).some((s) => lowerBound(chart.notes, s.end) - lowerBound(chart.notes, s.time) >= SOLO_NOTES) && best && best.accuracy >= 0.85) pool.push({ kind: 'solo' });
  // Sekcja: najsłabsza z ostatniego grania, a bez danych losowa.
  const long = ctx.sections.map((s, index) => ({ ...s, index, notes: lowerBound(chart.notes, s.end) - lowerBound(chart.notes, s.time) })).filter((s) => s.name && s.notes >= SECTION_NOTES);
  if (long.length > 1) {
    const known = long.filter((s) => typeof ctx.last?.[s.index] === 'number').sort((a, b) => ctx.last![a.index]! - ctx.last![b.index]!)[0];
    const s = known ?? long[Math.floor(r() * long.length)]!;
    const was = known ? ctx.last![s.index]! : null;
    pool.push({ kind: 'section', index: s.index, name: s.name, p: was === null ? 90 : Math.min(100, Math.max(75, round5(was * 100 + 5))) });
  }
  const out: Goal[] = [];
  while (out.length < 3 && pool.length) out.push(pool.splice(Math.floor(r() * pool.length), 1)[0]!);
  return out;
}

export function goalDone(g: Goal, x: GoalResult): boolean {
  switch (g.kind) {
    case 'combo': return x.maxCombo >= g.n;
    case 'accuracy': return x.accuracy * 100 >= g.p - 1e-6;
    case 'perfect': return x.perfect * 100 >= g.p - 1e-6;
    case 'stars': return x.stars >= g.n;
    case 'phrases': return x.phrases >= g.n;
    case 'solo': return x.soloClean;
    case 'section': {
      const s = x.sections.find((k) => k.index === g.index);
      return !!s && s.total > 0 && (s.hit / s.total) * 100 >= g.p - 1e-6;
    }
  }
}
