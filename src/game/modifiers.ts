/**
 * Modyfikatory rozgrywki (autor 2026-12-17, plan 0.5 krok 2): wybierane w „Kto gra?” i na karcie gracza w lobby,
 * zapamiętane w profilu gracza. Każdy zestaw ma osobne wyniki (zapis `modsKey` przy wyniku).
 * Bez ukrytych i nagłych nut (autor: niefajne).
 */
export interface Mods {
  /** Węższe okna trafień (`PRECISION_SCALE`). */
  precision?: boolean;
  /** Nagła śmierć: jedno pudło kończy utwór. */
  sudden?: boolean;
  /** Wszystko strumem: HOPO i tapy trzeba strumować (tylko tryb ze strumem). */
  allStrum?: boolean;
  /** Tempo utworu (1 = bez zmian), bez zmiany wysokości dźwięku. */
  tempo?: number;
}

export const TEMPOS = [1, 1.1, 1.25, 1.5] as const;
/** Precyzja: okna Perfect / Good / OK razy tyle (±27 / ±54 / ±84 ms). */
export const PRECISION_SCALE = 0.6;

export type ModFlag = 'precision' | 'sudden' | 'allStrum';
export const MOD_FLAGS: ModFlag[] = ['precision', 'sudden', 'allStrum'];

export function cleanMods(v: unknown): Mods {
  const o = (v && typeof v === 'object' ? v : {}) as Record<string, unknown>;
  const out: Mods = {};
  for (const f of MOD_FLAGS) if (o[f] === true) out[f] = true;
  if (typeof o.tempo === 'number' && (TEMPOS as readonly number[]).includes(o.tempo) && o.tempo !== 1) out.tempo = o.tempo;
  return out;
}

/** Modyfikatory, które naprawdę działają w danym trybie (Wszystko strumem nic nie zmienia bez strumu). */
export function activeMods(m: Mods, strum: boolean): Mods {
  const out = cleanMods(m);
  if (!strum) delete out.allStrum;
  return out;
}

/**
 * Klucz zestawu do wyników: posortowane nazwy, tempo jako `t110` itd.; pusty = bez modyfikatorów.
 * Ten sam zapis sprawdza serwer (`cleanModsKey`).
 */
export function modsKey(m: Mods): string {
  const c = cleanMods(m);
  const parts: string[] = MOD_FLAGS.filter((f) => c[f]);
  if (c.tempo) parts.push(`t${Math.round(c.tempo * 100)}`);
  return parts.join('+');
}

export function hasMods(m: Mods): boolean {
  return modsKey(m) !== '';
}

export function tempoOf(m: Mods | null | undefined): number {
  return m ? (cleanMods(m).tempo ?? 1) : 1;
}

/** Skrót w wierszu MODYFIKATORY: BRAK, nazwa jedynego albo liczba aktywnych. */
export function modsSummary(m: Mods, strum: boolean, label: (key: string, vars?: Record<string, string | number>) => string): string {
  const c = activeMods(m, strum);
  const names: string[] = MOD_FLAGS.filter((f) => c[f]).map((f) => label(`mods.${f}`));
  if (c.tempo) names.push(`${Math.round(c.tempo * 100)}%`);
  if (names.length === 0) return label('mods.none');
  return names.length === 1 ? names[0] : label('mods.count', { n: names.length });
}
