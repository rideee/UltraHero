// Głośność części zespołu (autor 2026-12-25, 0.6.20); działa w utworach z osobnymi plikami instrumentów.
// SPDX-License-Identifier: GPL-3.0-or-later
export const MIX_PARTS = ['mine', 'vocals', 'drums', 'band'] as const;
export type MixPart = (typeof MIX_PARTS)[number];
export type StemMix = Record<MixPart, number>;
export const FULL_MIX: StemMix = { mine: 1, vocals: 1, drums: 1, band: 1 };

export function mixPartOf(stem: string, mine: readonly string[]): MixPart {
  if (mine.includes(stem)) return 'mine';
  if (stem.startsWith('vocals')) return 'vocals';
  if (stem.startsWith('drums')) return 'drums';
  return 'band';
}

/** Głośność ścieżki; utwór z jednym plikiem gra zawsze cały. */
export function stemVolume(stem: string, count: number, mine: readonly string[], mix: StemMix): number {
  return count < 2 ? 1 : mix[mixPartOf(stem, mine)];
}

export function cleanMix(v: unknown): StemMix {
  const o = (v && typeof v === 'object' ? v : {}) as Record<string, unknown>;
  const out = { ...FULL_MIX };
  for (const p of MIX_PARTS) if (typeof o[p] === 'number') out[p] = Math.round(Math.max(0, Math.min(1, o[p] as number)) * 10) / 10;
  return out;
}
