import type { Chart, ChartNote } from './chart';
import { plainMods, rulesetOf } from './ruleset';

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
  /** Wszystkie nuty jako HOPO (tylko tryb ze strumem). */
  allHopo?: boolean;
  /** Wszystkie nuty jako tap (tylko tryb ze strumem). */
  allTap?: boolean;
  /** Nuty bez progu grane zielonym. */
  openGreen?: boolean;
  /** Tempo utworu (1 = bez zmian), bez zmiany wysokości dźwięku. */
  tempo?: number;
}

/** Tempo od 50% do 150% co 5% (0.6.19); wolniejsze nie płaci UC. */
export const TEMPOS: readonly number[] = Array.from({ length: 21 }, (_, i) => (50 + i * 5) / 100);
export const stepTempo = (tempo: number, step: number): number => TEMPOS[Math.max(0, Math.min(TEMPOS.length - 1, Math.max(0, TEMPOS.indexOf(tempo)) + step))];
/** Precyzja: okna Perfect / Good / OK razy tyle (±27 / ±54 / ±84 ms). */
export const PRECISION_SCALE = 0.6;

export type ModFlag = 'precision' | 'sudden' | 'allStrum' | 'allHopo' | 'allTap' | 'openGreen';
export const MOD_FLAGS: ModFlag[] = ['precision', 'sudden', 'allStrum', 'allHopo', 'allTap', 'openGreen'];
/** Rodzaj nut: naraz działa jeden, i tylko w grze ze strumem. */
export const KIND_MODS: ModFlag[] = ['allStrum', 'allHopo', 'allTap'];

/** Włącza albo wyłącza modyfikator; nowy rodzaj nut wyłącza poprzedni. */
export function toggleMod(m: Mods, f: ModFlag): Mods {
  const out = cleanMods(m);
  const on = !out[f];
  if (KIND_MODS.includes(f)) for (const k of KIND_MODS) delete out[k];
  if (on) out[f] = true;
  else delete out[f];
  return out;
}

const variants = new WeakMap<Chart, Map<string, Chart>>();
const originals = new WeakMap<Chart, Chart>();
/** Nuty zmienione modyfikatorem. Bez modyfikatora oddaje oryginał, także dla nut już zmienionych. */
export function modChart(chart: Chart, m: Mods): Chart {
  const base = originals.get(chart) ?? chart;
  const c = cleanMods(m);
  const kind = c.allTap ? 'tap' : c.allHopo ? 'hopo' : null;
  if (!kind && !c.openGreen) return base;
  const key = `${kind}|${c.openGreen === true}`;
  const known = variants.get(base) ?? new Map<string, Chart>();
  variants.set(base, known);
  let out = known.get(key);
  if (!out) {
    const notes = base.notes.map((n): ChartNote => ({ ...n, kind: kind ?? n.kind, lane: c.openGreen && n.lane === 5 ? 0 : n.lane }));
    known.set(key, (out = { ...base, notes }));
    originals.set(out, base);
  }
  return out;
}

export function cleanMods(v: unknown): Mods {
  const o = (v && typeof v === 'object' ? v : {}) as Record<string, unknown>;
  const out: Mods = {};
  for (const f of MOD_FLAGS) if (o[f] === true && !(KIND_MODS.includes(f) && KIND_MODS.some((k) => out[k]))) out[f] = true;
  if (typeof o.tempo === 'number' && TEMPOS.includes(o.tempo) && o.tempo !== 1) out.tempo = o.tempo;
  return out;
}

/** Modyfikatory, które naprawdę działają w danym trybie (Wszystko strumem nic nie zmienia bez strumu). */
export function activeMods(m: Mods, strum: boolean): Mods {
  const out = cleanMods(m);
  if (!strum) for (const f of KIND_MODS) delete out[f];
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

/** Zestaw z klucza wyniku (`precision+t125`); nazwa zasad na początku nie przeszkadza. */
export function modsOfKey(key: string | undefined): Mods {
  const parts = (key ?? '').split('+');
  const out: Mods = {};
  for (const f of MOD_FLAGS) if (parts.includes(f)) out[f] = true;
  const tempo = parts.find((p) => /^t\d+$/.test(p));
  if (tempo) out.tempo = Number(tempo.slice(1)) / 100;
  return cleanMods(out);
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

type Label = (key: string, vars?: Record<string, string | number>) => string;

/** Nazwy części klucza zestawu (`modsKey`): pełne albo krótkie (do wierszy tabel). */
function modParts(mods: string, label: Label, short: boolean): string[] {
  return plainMods(mods)
    .split('+')
    .filter(Boolean)
    .map((p) => (/^t\d+$/.test(p) ? `${p.slice(1)}%` : label(short ? `tbl.short.${p}` : `mods.${p}`)));
}

/** Nazwa tabeli (`tableOf`): tryb, potem modyfikatory, np. „ZE STRUMEM · PRECYZJA · 125%”. */
export function tableLabel(id: string, label: Label): string {
  const [mode, mods = ''] = id.split('|');
  return [label(mode === 'strum' ? 'tbl.strum' : 'tbl.pad'), label(`rules.${rulesetOf(mods)}`).toUpperCase(), ...modParts(mods, label, false)].join(' · ');
}

/** Krótki znaczek przy wyniku: Uproszczony i modyfikatory, np. „UPR · PREC · 125%” (Klasyczny bez modyfikatorów = pusty). */
export function modsTag(mods: string | undefined, label: Label): string {
  return [...(rulesetOf(mods) === 'simple' ? [label('rules.short.simple')] : []), ...modParts(mods ?? '', label, true)].join(' · ');
}
