/// <reference lib="webworker" />
import { stretchStems } from './timeStretch';

/** Wątek roboczy rozciągania dźwięku: interfejs nie zamarza przy dłuższym fragmencie. */
self.onmessage = (e: MessageEvent<{ id: number; stems: Float32Array[][]; sampleRate: number; rate: number }>) => {
  const { id, stems, sampleRate, rate } = e.data;
  const out = stretchStems(stems, sampleRate, rate);
  (self as unknown as Worker).postMessage({ id, stems: out }, out.flatMap((ch) => ch.map((c) => c.buffer)));
};
