// Pojedynek z duchem (autor 2026-12-17, 0.4.27, plan 0.5 krok 4): przebieg wyniku w czasie zapisany przy wyniku,
// rywal wybierany w „Kto gra?” (brak, mój rekord, rekord, wybrany gracz) z tej samej tabeli (tryb strumu i modyfikatory),
// różnica na żywo przy wyniku i rozstrzygnięcie na ekranie wyników.
// SPDX-License-Identifier: GPL-3.0-or-later

/** Co ile sekund utworu zapisujemy wynik. */
export const TIMELINE_STEP = 1;
/** Najdłuższy przebieg (punkty); dłuższe utwory i tak się mieszczą (2 h). */
export const TIMELINE_MAX = 7200;

/** Zapisuje wynik co `TIMELINE_STEP` s czasu utworu. */
export class TimelineRecorder {
  private points: number[] = [];

  reset(): void {
    this.points = [];
  }

  /** Co klatkę: dopisuje punkty za każdą pełną sekundę do `t` (czas utworu) z bieżącym wynikiem. */
  sample(t: number, score: number): void {
    while (this.points.length < TIMELINE_MAX && this.points.length * TIMELINE_STEP <= t) this.points.push(Math.floor(score));
  }

  /** Przebieg z wynikiem końcowym na końcu (żeby duch kończył dokładnie swoim wynikiem). */
  finish(score: number): number[] {
    const out = this.points.slice(0, TIMELINE_MAX - 1);
    out.push(Math.floor(score));
    return out;
  }
}

/** Wynik ducha w chwili `t` (liniowo między punktami; po końcu wynik końcowy). */
export function ghostScoreAt(timeline: readonly number[], t: number): number {
  if (!timeline.length) return 0;
  if (t <= 0) return timeline[0]!;
  const x = t / TIMELINE_STEP;
  const i = Math.floor(x);
  if (i >= timeline.length - 1) return timeline[timeline.length - 1]!;
  const a = timeline[i]!;
  const b = timeline[i + 1]!;
  return Math.floor(a + (b - a) * (x - i));
}

/** Rekord, z którym można się zmierzyć. */
export interface Ghost {
  nick: string;
  score: number;
  date: number;
  /** Tabela wyniku (`tableOf`). */
  table: string;
  timeline: number[];
}

/** Wybór rywala: brak, mój rekord, rekord tabeli albo wybrany gracz (`nick:…`). */
export type GhostChoice = 'none' | 'mine' | 'top' | `nick:${string}`;

export function cleanGhostChoice(v: unknown): GhostChoice {
  if (v === 'mine' || v === 'top' || v === 'none') return v;
  if (typeof v === 'string' && v.startsWith('nick:') && v.length > 5 && v.length <= 60) return v as GhostChoice;
  return 'none';
}

/** Najlepszy wynik każdego gracza w tabeli, od najlepszego. */
export function ghostsIn(list: readonly Ghost[], table: string): Ghost[] {
  const best = new Map<string, Ghost>();
  for (const g of list) {
    if (g.table !== table || !g.timeline.length) continue;
    const cur = best.get(g.nick);
    if (!cur || g.score > cur.score || (g.score === cur.score && g.date < cur.date)) best.set(g.nick, g);
  }
  return [...best.values()].sort((a, b) => b.score - a.score || a.date - b.date);
}

/** Opcje wiersza RYWAL: zawsze „brak”, mój rekord (jeśli jest), rekord tabeli (jeśli jest), potem pozostali gracze. */
export function ghostOptions(list: readonly Ghost[], me: string | null, table: string): GhostChoice[] {
  const g = ghostsIn(list, table);
  const out: GhostChoice[] = ['none'];
  if (me && g.some((x) => x.nick === me)) out.push('mine');
  if (g.length) out.push('top');
  for (const x of g.slice(1)) if (x.nick !== me) out.push(`nick:${x.nick}`);
  return out;
}

/** Duch dla wyboru albo null (brak albo nie ma takiego rekordu w tej tabeli). */
export function pickGhost(list: readonly Ghost[], choice: GhostChoice, me: string | null, table: string): Ghost | null {
  const g = ghostsIn(list, table);
  if (choice === 'none') return null;
  if (choice === 'top') return g[0] ?? null;
  if (choice === 'mine') return (me && g.find((x) => x.nick === me)) || null;
  const nick = choice.slice(5);
  return g.find((x) => x.nick === nick) ?? null;
}

/** Przebieg z bazy albo z sieci: tablica liczb całkowitych 0–1e9, najwyżej `TIMELINE_MAX`; zły = null. */
export function cleanTimeline(v: unknown): number[] | null {
  if (!Array.isArray(v) || v.length === 0 || v.length > TIMELINE_MAX) return null;
  return v.every((x) => Number.isInteger(x) && x >= 0 && x <= 1e9) ? (v as number[]) : null;
}
