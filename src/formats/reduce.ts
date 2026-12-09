import { DIFFICULTIES, type Difficulty, type Instrument, type RawChart, type RawTrack, type TickFlags, type TickNote } from './model';
import { TempoMap } from './tempoMap';

/**
 * Łatwiejsze poziomy wygenerowane z trudniejszego (prośba autora: utwory często mają tylko eksperta).
 * Działa na surowych tickach, więc dalej obowiązują zwykłe reguły HOPO, sustainów i fraz z `buildPlayable`.
 *
 * Zasady (poziom → co zostaje):
 * - odstęp między nutami nie mniejszy niż `minGap` sekund; przy konflikcie wygrywa nuta na mocniejszej części taktu
 *   (bit > ósemka > szesnastka > reszta), potem akord, potem wcześniejsza;
 * - akordy: trudny maks. 2 nuty, średni maks. 2, łatwy pojedyncze nuty;
 * - progi: trudny 5, średni 4 (bez pomarańczowego), łatwy 3 (zielony, czerwony, żółty) — kształt melodii zachowany mapą progów;
 * - średni i łatwy bez HOPO i tapów (wszystko strumem); trudny zachowuje flagi źródła;
 * - sustain obcinany przed następną zostawioną nutą; frazy Ultra i solówki bez zmian.
 */

interface Rule {
  minGap: number;
  maxChord: number;
  lanes: number[];
  strumOnly: boolean;
}

const RULES: Record<Exclude<Difficulty, 'expert'>, Rule> = {
  hard: { minGap: 0.14, maxChord: 2, lanes: [0, 1, 2, 3, 4], strumOnly: false },
  medium: { minGap: 0.24, maxChord: 2, lanes: [0, 1, 2, 3, 3], strumOnly: true },
  easy: { minGap: 0.42, maxChord: 1, lanes: [0, 1, 1, 2, 2], strumOnly: true },
};

const OPEN = 5;

/** Siła miejsca w takcie: 3 = na bit, 2 = ósemka, 1 = szesnastka, 0 = reszta. */
function strength(tick: number, resolution: number): number {
  if (tick % resolution === 0) return 3;
  if (tick % (resolution / 2) === 0) return 2;
  if (tick % (resolution / 4) === 0) return 1;
  return 0;
}

/** Najtrudniejszy prawdziwy poziom danego instrumentu, z którego można generować. */
export function reductionSource(raw: RawChart, instrument: Instrument): Difficulty | null {
  for (const d of DIFFICULTIES) if ((raw.tracks[instrument]?.[d]?.notes.length ?? 0) > 0) return d;
  return null;
}

/** Poziomy, których brakuje, a które można wygenerować (łatwiejsze od najtrudniejszego istniejącego). */
export function missingDifficulties(present: Difficulty[]): Difficulty[] {
  const hardest = DIFFICULTIES.findIndex((d) => present.includes(d));
  if (hardest < 0) return [];
  return DIFFICULTIES.slice(hardest + 1).filter((d) => !present.includes(d));
}

/** Uproszczony tor na poziom `target` z toru `source` (który musi być trudniejszy). */
export function reduceTrack(raw: RawChart, source: RawTrack, target: Exclude<Difficulty, 'expert'>): RawTrack {
  const rule = RULES[target];
  const tempo = new TempoMap(raw.resolution, raw.tempos);
  const byTick = new Map<number, TickNote[]>();
  for (const n of source.notes) {
    const list = byTick.get(n.tick) ?? [];
    list.push(n);
    byTick.set(n.tick, list);
  }
  const groups = [...byTick.entries()].map(([tick, notes]) => ({ tick, notes, time: tempo.toSeconds(tick) }));
  groups.sort((a, b) => a.tick - b.tick);

  // Wybór grup: najpierw mocne miejsca taktu, potem akordy, potem kolejność; odrzucamy zbyt bliskie już wybranym.
  const order = groups
    .map((g, i) => ({ g, i, s: strength(g.tick, raw.resolution) }))
    .sort((a, b) => b.s - a.s || b.g.notes.length - a.g.notes.length || a.i - b.i);
  const keptTimes: number[] = [];
  const kept = new Set<number>();
  const tooClose = (t: number) => {
    let lo = 0;
    let hi = keptTimes.length;
    while (lo < hi) {
      const mid = (lo + hi) >> 1;
      if (keptTimes[mid] < t) lo = mid + 1;
      else hi = mid;
    }
    const eps = 1e-6;
    return (lo < keptTimes.length && keptTimes[lo] - t < rule.minGap - eps) || (lo > 0 && t - keptTimes[lo - 1] < rule.minGap - eps);
  };
  for (const { g, i } of order) {
    if (tooClose(g.time)) continue;
    kept.add(i);
    let lo = 0;
    while (lo < keptTimes.length && keptTimes[lo] < g.time) lo++;
    keptTimes.splice(lo, 0, g.time);
  }

  const chosen = groups.filter((_, i) => kept.has(i));
  const notes: TickNote[] = [];
  const flags = new Map<number, TickFlags>();
  chosen.forEach((g, k) => {
    const next = chosen[k + 1];
    // Progi po mapie poziomu, bez powtórzeń; akord przycięty do skrajnych nut (zachowuje „rozpiętość”).
    let lanes = [...new Set(g.notes.map((n) => (n.lane === OPEN ? OPEN : rule.lanes[n.lane])))].sort((a, b) => a - b);
    if (lanes.length > 1) lanes = lanes.filter((l) => l !== OPEN);
    if (lanes.length > rule.maxChord) lanes = rule.maxChord === 1 ? [lanes[0]] : [lanes[0], lanes[lanes.length - 1]];
    const longest = Math.max(...g.notes.map((n) => n.length));
    // Sustain kończy się przed następną nutą (z oddechem 1/8 ćwierćnuty).
    const room = next ? next.tick - g.tick - raw.resolution / 8 : Infinity;
    const length = longest > 0 ? Math.max(0, Math.min(longest, room)) : 0;
    for (const lane of lanes) notes.push({ tick: g.tick, lane, length });
    const f = source.flags.get(g.tick);
    if (rule.strumOnly) flags.set(g.tick, { forceStrum: true });
    else if (f) flags.set(g.tick, { ...f });
  });

  return { notes, flags, ultra: source.ultra.map((s) => ({ ...s })), solos: source.solos.map((s) => ({ ...s })) };
}

/** Kopia chartu z wygenerowanym poziomem `target` dla instrumentu (źródło: najtrudniejszy istniejący poziom). */
export function withReducedTrack(raw: RawChart, instrument: Instrument, target: Difficulty): RawChart {
  if (target === 'expert') return raw;
  const from = reductionSource(raw, instrument);
  const source = from ? raw.tracks[instrument]?.[from] : undefined;
  if (!source || !from || DIFFICULTIES.indexOf(from) >= DIFFICULTIES.indexOf(target)) return raw;
  const tracks = { ...raw.tracks, [instrument]: { ...raw.tracks[instrument], [target]: reduceTrack(raw, source, target) } };
  return { ...raw, tracks };
}
