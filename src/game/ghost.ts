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
  /** Szczegóły do tabeli wyboru (od 0.4.29; starsze lokalne duchy ich nie mają). */
  accuracy?: number;
  stars?: number;
  rank?: string;
  maxCombo?: number;
  device?: 'keyboard' | 'gamepad' | 'guitar';
}

/**
 * Wybór rywala: brak, mój rekord, rekord albo konkretny duch `nick:<nick>\t<tabela>` (starsze `nick:<nick>` bez tabeli).
 * Od 0.4.28 (autor 2026-12-17) duch może grać w innym trybie strumu niż gracz; modyfikatory muszą się zgadzać.
 */
export type GhostChoice = 'none' | 'mine' | 'top' | `nick:${string}`;

export function cleanGhostChoice(v: unknown): GhostChoice {
  if (v === 'mine' || v === 'top' || v === 'none') return v;
  if (typeof v === 'string' && v.startsWith('nick:') && v.length > 5 && v.length <= 160) return v as GhostChoice;
  return 'none';
}

/** Modyfikatory tabeli (bez trybu strumu): `strum|precision` → `precision`. */
export function tableMods(table: string): string {
  const i = table.indexOf('|');
  return i < 0 ? '' : table.slice(i + 1);
}

/** Tryb strumu tabeli. */
export const tableStrum = (table: string): boolean => table.startsWith('strum');

/** Duchy dla tabeli gracza: te same modyfikatory, oba tryby strumu; każdy wynik (od 0.4.29), od najlepszego. */
export function ghostsIn(list: readonly Ghost[], table: string): Ghost[] {
  const mods = tableMods(table);
  return list.filter((g) => tableMods(g.table) === mods && g.timeline.length).sort((a, b) => b.score - a.score || a.date - b.date);
}

/** Wybór konkretnego ducha: nick, tabela i data wyniku. */
export const ghostChoiceOf = (g: Ghost): GhostChoice => `nick:${g.nick}\t${g.table}\t${g.date}`;

/** Opcje wiersza RYWAL: brak, mój rekord (jeśli jest), rekord (jeśli jest), potem każdy duch od najlepszego. */
export function ghostOptions(list: readonly Ghost[], me: string | null, table: string): GhostChoice[] {
  const g = ghostsIn(list, table);
  const out: GhostChoice[] = ['none'];
  if (me && g.some((x) => x.nick === me)) out.push('mine');
  if (g.length) out.push('top');
  for (const x of g) out.push(ghostChoiceOf(x));
  return out;
}

/** Duch dla wyboru albo null. Mój rekord i rekord: najpierw w trybie gracza, potem w drugim. */
export function pickGhost(list: readonly Ghost[], choice: GhostChoice, me: string | null, table: string): Ghost | null {
  const g = ghostsIn(list, table);
  const same = g.filter((x) => x.table === table);
  if (choice === 'none') return null;
  if (choice === 'top') return same[0] ?? g[0] ?? null;
  if (choice === 'mine') return (me && (same.find((x) => x.nick === me) ?? g.find((x) => x.nick === me))) || null;
  // `nick:<nick>[\t<tabela>[\t<data>]]` (0.4.27 bez tabeli, 0.4.28 bez daty).
  const [nick, tbl, date] = choice.slice(5).split('\t');
  return g.find((x) => x.nick === nick && (!tbl || x.table === tbl) && (!date || x.date === Number(date))) ?? null;
}

/** Wychylenie paska przewagi nad duchem: −1…1 (pełne przy ~8% wyniku ducha, najmniej 1500 pkt). */
export function ghostLean(diff: number, ghostNow: number): number {
  const span = Math.max(1500, ghostNow * 0.08);
  return Math.max(-1, Math.min(1, diff / span));
}

/** Przebieg z bazy albo z sieci: tablica liczb całkowitych 0–1e9, najwyżej `TIMELINE_MAX`; zły = null. */
export function cleanTimeline(v: unknown): number[] | null {
  if (!Array.isArray(v) || v.length === 0 || v.length > TIMELINE_MAX) return null;
  return v.every((x) => Number.isInteger(x) && x >= 0 && x <= 1e9) ? (v as number[]) : null;
}
