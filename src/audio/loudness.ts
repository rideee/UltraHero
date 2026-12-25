// Równa głośność utworów (autor 2026-12-25, 0.6.17): jedna stała na utwór, policzona przed graniem.
// SPDX-License-Identifier: GPL-3.0-or-later

/** Docelowa głośność skuteczna całego nagrania i granice poprawki. */
export const TARGET_RMS = 0.15;
export const MIN_GAIN = 0.4;
export const MAX_GAIN = 1.8;
/** Co która próbka: do pomiaru głośności wystarczy ułamek nagrania. */
const STRIDE = 23;

/** Mnożnik z głośności skutecznej i szczytu; podgłośnienie nigdy nie wprowadza przesterowania. */
export function gainFor(rms: number, peak: number): number {
  if (!(rms > 1e-4)) return 1;
  const want = TARGET_RMS / rms;
  const safe = want > 1 ? Math.max(1, Math.min(want, 0.98 / Math.max(peak, 1e-4))) : want;
  return Math.max(MIN_GAIN, Math.min(MAX_GAIN, safe));
}

/** Głośność sumy ścieżek; ciche miejsca (przerwy, wstęp) nie zaniżają wyniku. */
export function measure(stems: readonly (readonly Float32Array[])[], sampleRate: number): { rms: number; peak: number } {
  const length = Math.max(0, ...stems.map((s) => s[0]?.length ?? 0));
  const block = Math.max(STRIDE, Math.round(sampleRate * 0.4));
  const levels: number[] = [];
  let peak = 0;
  for (let from = 0; from < length; from += block) {
    const to = Math.min(length, from + block);
    let sum = 0, n = 0;
    for (let i = from; i < to; i += STRIDE) {
      let v = 0;
      for (const ch of stems) {
        if (!ch.length || i >= ch[0].length) continue;
        v += ch.length > 1 ? (ch[0][i] + ch[1][i]) / 2 : ch[0][i];
      }
      sum += v * v;
      n++;
      if (v > peak) peak = v;
      else if (-v > peak) peak = -v;
    }
    levels.push(sum / Math.max(1, n));
  }
  const loud = levels.length ? Math.max(...levels) * 0.01 : 0;
  const kept = levels.filter((x) => x > loud);
  return { rms: kept.length ? Math.sqrt(kept.reduce((a, b) => a + b, 0) / kept.length) : 0, peak };
}

const cache = new WeakMap<object, number>();
/** Przełącznik z ustawień (RÓWNA GŁOŚNOŚĆ UTWORÓW). */
export const loudness = { on: true };

/** Poprawka głośności utworu; liczona raz, w ułamku sekundy przed graniem. */
export function evenGain(stems: readonly { buffer: AudioBuffer }[] | undefined): number {
  if (!loudness.on || !stems?.length) return 1;
  let g = cache.get(stems);
  if (g === undefined) {
    const m = measure(stems.map((s) => Array.from({ length: Math.min(2, s.buffer.numberOfChannels) }, (_, c) => s.buffer.getChannelData(c))), stems[0].buffer.sampleRate);
    g = gainFor(m.rms, m.peak);
    cache.set(stems, g);
  }
  return g;
}
