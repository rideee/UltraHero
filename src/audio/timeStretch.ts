/**
 * Rozciąganie dźwięku w czasie bez zmiany wysokości (tryb ćwiczeń, autor 2026-12-11): WSOLA, ten sam
 * pomysł co w SoundTouch. Dźwięk jest składany z krótkich kawałków (ok. 80 ms) wyjętych z oryginału w
 * wolniejszym tempie; każdy kawałek dobieramy w małym oknie tak, żeby jak najlepiej pasował do poprzedniego,
 * i łączymy je krótkim przenikaniem.
 *
 * Przesunięcia liczymy raz, z sumy wszystkich ścieżek i kanałów, i stosujemy do każdej ścieżki: ścieżki
 * (gitara, bas, reszta) zostają ze sobą zgrane.
 */

export interface StretchParams {
  /** Długość kawałka (s). */
  sequence?: number;
  /** Zakładka między kawałkami (s). */
  overlap?: number;
  /** Okno szukania najlepszego dopasowania (s, w obie strony). */
  seek?: number;
}

/** Przesunięcia (początki kawałków w oryginale) dla danego tempa; `rate` < 1 zwalnia. */
export function stretchPlan(mix: Float32Array, sampleRate: number, rate: number, p: StretchParams = {}): { starts: Int32Array; seq: number; ov: number; outLength: number } {
  const seq = Math.round((p.sequence ?? 0.082) * sampleRate);
  const ov = Math.round((p.overlap ?? 0.012) * sampleRate);
  const seek = Math.round((p.seek ?? 0.028) * sampleRate);
  const hop = seq - ov;
  const n = mix.length;
  const outLength = Math.ceil(n / rate);
  const count = Math.max(1, Math.ceil(outLength / hop));
  const starts = new Int32Array(count);
  // Korelację liczymy na co drugiej / czwartej próbce: wystarczy do dopasowania, a jest kilka razy szybciej.
  const step = sampleRate > 30000 ? 4 : 2;
  let cont = hop; // gdzie w oryginale leży naturalna kontynuacja ostatniego kawałka
  for (let k = 1; k < count; k++) {
    const nominal = Math.round(k * hop * rate);
    let best = nominal;
    let bestScore = -Infinity;
    const lo = Math.max(0, nominal - seek);
    const hi = Math.min(n - ov - 1, nominal + seek);
    if (cont + ov < n && hi > lo) {
      for (let s = lo; s <= hi; s += step) {
        let dot = 0;
        let energy = 1e-9;
        for (let i = 0; i < ov; i += step) {
          const a = mix[s + i];
          dot += a * mix[cont + i];
          energy += a * a;
        }
        const score = dot / Math.sqrt(energy);
        if (score > bestScore) {
          bestScore = score;
          best = s;
        }
      }
    } else best = Math.min(Math.max(0, nominal), Math.max(0, n - 1));
    starts[k] = best;
    cont = best + hop;
  }
  return { starts, seq, ov, outLength };
}

/** Składa jeden kanał według planu. */
export function applyPlan(input: Float32Array, plan: { starts: Int32Array; seq: number; ov: number; outLength: number }): Float32Array {
  const { starts, seq, ov, outLength } = plan;
  const hop = seq - ov;
  const out = new Float32Array(outLength);
  const n = input.length;
  const read = (i: number) => (i >= 0 && i < n ? input[i] : 0);
  for (let k = 0; k < starts.length; k++) {
    const src = starts[k];
    const dst = k * hop;
    for (let i = 0; i < seq; i++) {
      const o = dst + i;
      if (o >= outLength) break;
      const v = read(src + i);
      if (k > 0 && i < ov) {
        // Przenikanie z końcówką poprzedniego kawałka (już zapisaną w `out`).
        const w = i / ov;
        out[o] = out[o] * (1 - w) + v * w;
      } else out[o] = v;
    }
  }
  return out;
}

/**
 * Rozciąga kilka ścieżek (każda: lista kanałów) jednym, wspólnym planem. Zwraca kanały w tej samej kolejności.
 * Dla `rate` = 1 zwraca kopie.
 */
export function stretchStems(stems: Float32Array[][], sampleRate: number, rate: number, p: StretchParams = {}): Float32Array[][] {
  if (Math.abs(rate - 1) < 1e-6) return stems.map((ch) => ch.map((c) => c.slice()));
  const n = Math.max(0, ...stems.flatMap((ch) => ch.map((c) => c.length)));
  const mix = new Float32Array(n);
  for (const ch of stems) for (const c of ch) for (let i = 0; i < c.length; i++) mix[i] += c[i];
  const plan = stretchPlan(mix, sampleRate, rate, p);
  return stems.map((ch) => ch.map((c) => applyPlan(c, plan)));
}
