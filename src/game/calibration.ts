/**
 * Kalibracja opóźnienia: gracz uderza strumem w rytm słyszanych klików, a my liczymy,
 * o ile średnio się spóźnia względem bitu. To opóźnienie (dźwięk niezgłoszony przez przeglądarkę,
 * np. Bluetooth, plus opóźnienie kontrolera) odejmujemy potem od czasu każdego uderzenia.
 */

export const CALIBRATION_TAPS = 16;
export const MIN_TAPS = 8;
/** Uderzenia dalej niż tyle od bitu traktujemy jako przypadkowe. */
const OUTLIER = 0.25;

/** Przesunięcie każdego uderzenia względem najbliższego bitu (s, dodatnie = spóźnione). */
export function offsetsToBeats(taps: number[], beatInterval: number, firstBeat = 0): number[] {
  return taps.map((t) => {
    const k = Math.round((t - firstBeat) / beatInterval);
    return t - (firstBeat + k * beatInterval);
  });
}

/** Wynik kalibracji w milisekundach (mediana), albo null, gdy za mało sensownych uderzeń. */
export function calibrationMs(taps: number[], beatInterval: number, firstBeat = 0): number | null {
  const offsets = offsetsToBeats(taps, beatInterval, firstBeat).filter((o) => Math.abs(o) <= OUTLIER);
  if (offsets.length < MIN_TAPS) return null;
  const sorted = [...offsets].sort((a, b) => a - b);
  const mid = sorted.length >> 1;
  const median = sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
  return Math.round(median * 1000);
}
