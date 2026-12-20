// Follow the beat at half or quarter time on fast tracks. Hysteresis keeps
// small timing variations near the boundary from switching every frame.
export class PerformerClock {
  private last?: { time: number; beat: number };
  private phase = 0;
  private stride = 1;
  private tempo = 0;

  advance(time: number, beat: number): number {
    const prev = this.last;
    this.last = { time, beat };
    const dt = prev ? time - prev.time : 0;
    const delta = prev ? beat - prev.beat : 0;
    if (!prev || dt > .5 || dt < 0 || delta < 0 || delta > dt * 14 + .25) {
      this.tempo = 0;
      this.stride = 1;
      return this.phase = beat;
    }
    if (!dt) return this.phase;
    const rate = delta / dt;
    this.tempo += (rate - this.tempo) * (this.tempo ? 1 - Math.exp(-dt * 6) : 1);
    while (this.tempo > 2.5 * this.stride) this.stride *= 2;
    while (this.stride > 1 && this.tempo < 1.13 * this.stride) this.stride /= 2;
    this.phase += Math.min(delta / this.stride, dt * 2.5);
    return this.phase;
  }
}
