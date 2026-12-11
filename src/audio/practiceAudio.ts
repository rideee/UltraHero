import type { Stem } from './songPlayer';
import { stretchStems } from './timeStretch';

/**
 * Ścieżki do trybu ćwiczeń: wycinek utworu [from, to) w sekundach, rozciągnięty do tempa `rate`
 * (1 = bez zmian, 0,5 = dwa razy wolniej) bez zmiany wysokości. Liczy w wątku roboczym.
 */
export async function practiceStems(ctx: BaseAudioContext, stems: Stem[], from: number, to: number, rate: number): Promise<Stem[]> {
  const sr = stems[0]?.buffer.sampleRate ?? ctx.sampleRate;
  const a = Math.max(0, Math.floor(from * sr));
  const cut = stems.map((s) => {
    const b = Math.min(s.buffer.length, Math.ceil(to * s.buffer.sampleRate));
    return Array.from({ length: s.buffer.numberOfChannels }, (_, c) => s.buffer.getChannelData(c).slice(Math.min(a, b), b));
  });
  const out = await runStretch(cut, sr, rate);
  return stems.map((s, i) => {
    const ch = out[i];
    const len = Math.max(1, ch[0]?.length ?? 0);
    const buf = ctx.createBuffer(Math.max(1, ch.length), len, sr);
    ch.forEach((data, c) => buf.copyToChannel(data as Float32Array<ArrayBuffer>, c));
    return { name: s.name, buffer: buf };
  });
}

let worker: Worker | null | undefined;
let nextId = 1;

function runStretch(stems: Float32Array[][], sampleRate: number, rate: number): Promise<Float32Array[][]> {
  if (Math.abs(rate - 1) < 1e-6) return Promise.resolve(stems);
  if (worker === undefined) {
    try {
      worker = new Worker(new URL('./timeStretch.worker.ts', import.meta.url), { type: 'module' });
    } catch {
      worker = null;
    }
  }
  if (!worker) return Promise.resolve(stretchStems(stems, sampleRate, rate));
  const w = worker;
  const id = nextId++;
  return new Promise((resolve, reject) => {
    const onMsg = (e: MessageEvent<{ id: number; stems: Float32Array[][] }>) => {
      if (e.data.id !== id) return;
      w.removeEventListener('message', onMsg);
      w.removeEventListener('error', onErr);
      resolve(e.data.stems);
    };
    const onErr = (e: ErrorEvent) => {
      w.removeEventListener('message', onMsg);
      w.removeEventListener('error', onErr);
      // Wątek nie ruszył (np. stara przeglądarka): liczymy na miejscu.
      worker = null;
      try {
        resolve(stretchStems(stems, sampleRate, rate));
      } catch (err) {
        reject(err instanceof Error ? err : new Error(e.message));
      }
    };
    w.addEventListener('message', onMsg);
    w.addEventListener('error', onErr);
    w.postMessage({ id, stems, sampleRate, rate }, stems.flatMap((ch) => ch.map((c) => c.buffer)));
  });
}
