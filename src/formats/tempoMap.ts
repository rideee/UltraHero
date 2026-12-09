import type { BeatLine } from '../game/chart';
import type { TempoEvent, TimeSigEvent } from './model';

/** Zamiana ticków na sekundy przy zmiennym tempie. */
export class TempoMap {
  private segments: { tick: number; sec: number; secPerTick: number }[] = [];

  constructor(
    readonly resolution: number,
    tempos: TempoEvent[],
  ) {
    const sorted = [...tempos].sort((a, b) => a.tick - b.tick);
    if (sorted.length === 0 || sorted[0].tick > 0) sorted.unshift({ tick: 0, bpm: 120 });
    let sec = 0;
    sorted.forEach((t, i) => {
      if (i > 0) {
        const prev = this.segments[this.segments.length - 1];
        sec = prev.sec + (t.tick - prev.tick) * prev.secPerTick;
        if (t.tick === prev.tick) this.segments.pop();
      }
      this.segments.push({ tick: t.tick, sec, secPerTick: 60 / (t.bpm * resolution) });
    });
  }

  toSeconds(tick: number): number {
    const segs = this.segments;
    let lo = 0;
    let hi = segs.length - 1;
    while (lo < hi) {
      const mid = (lo + hi + 1) >> 1;
      if (segs[mid].tick <= tick) lo = mid;
      else hi = mid - 1;
    }
    const s = segs[lo];
    return s.sec + (tick - s.tick) * s.secPerTick;
  }

  /** Linie taktu od 0 do `endTick` według metrum (ćwierćnuta = resolution ticków). */
  beatLines(timeSigs: TimeSigEvent[], endTick: number, offset = 0): BeatLine[] {
    const sigs = [...timeSigs].sort((a, b) => a.tick - b.tick);
    if (sigs.length === 0 || sigs[0].tick > 0) sigs.unshift({ tick: 0, numerator: 4, denominator: 4 });
    const beats: BeatLine[] = [];
    for (let i = 0; i < sigs.length; i++) {
      const sig = sigs[i];
      const until = i + 1 < sigs.length ? sigs[i + 1].tick : endTick + 1;
      const step = (this.resolution * 4) / sig.denominator;
      let k = 0;
      for (let tick = sig.tick; tick < until; tick += step, k++) {
        beats.push({ time: this.toSeconds(tick) + offset, downbeat: k % sig.numerator === 0 });
      }
    }
    return beats;
  }
}
