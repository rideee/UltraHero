/** Efekty dźwiękowe generowane kodem (zastępcze). */

/** Głuche „brzdęknięcie” przy pudle i overstrumie: krótki, filtrowany szum. */
export function createDudBuffer(ctx: BaseAudioContext): AudioBuffer {
  const length = Math.floor(ctx.sampleRate * 0.14);
  const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  let low = 0;
  let seed = 12345;
  for (let i = 0; i < length; i++) {
    seed = (seed * 1103515245 + 12345) & 0x7fffffff;
    const noise = seed / 0x3fffffff - 1;
    low += (noise - low) * 0.08; // prosty filtr dolnoprzepustowy
    const env = Math.exp((-i / ctx.sampleRate) * 28);
    data[i] = low * env * 1.6 + Math.sin((2 * Math.PI * 82 * i) / ctx.sampleRate) * env * 0.25;
  }
  return buffer;
}

export class Sfx {
  private dud: AudioBuffer;
  private gain: GainNode;

  constructor(
    private ctx: AudioContext,
    destination: AudioNode,
  ) {
    this.dud = createDudBuffer(ctx);
    this.gain = ctx.createGain();
    this.gain.gain.value = 0.5;
    this.gain.connect(destination);
  }

  miss(): void {
    const src = this.ctx.createBufferSource();
    src.buffer = this.dud;
    src.playbackRate.value = 0.9 + Math.random() * 0.2;
    src.connect(this.gain);
    src.start();
  }
}
