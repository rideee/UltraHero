/**
 * Whammy (0.6.8): obniża ton ścieżki najwyżej o półton, jak w YARG, w osobnym wątku dźwięku (AudioWorklet).
 * Wcześniej dźwignia przesuwała opóźnienie (DelayNode): przy każdym drgnięciu gitary zmieniało się nagle tempo
 * odczytu i było słychać trzaski. Tutaj odczyt zwalnia płynnie, a gdy zostanie za daleko w tyle, przeskakuje do
 * miejsca o najbardziej podobnym przebiegu i tam się przenika. Bez whammy dźwięk przechodzi bez zmian i opóźnienia.
 * Zwykły JavaScript: plik trafia do wątku dźwięku bez kompilacji.
 * SPDX-License-Identifier: GPL-3.0-or-later
 */
const SIZE = 16384;
const MASK = SIZE - 1;

export class WhammyBend {
  constructor(rate) {
    this.rate = rate;
    /** Najdalej w tyle, zakres szukania przeskoku i długość przenikania (próbki). */
    this.far = Math.round(rate * 0.035);
    this.near = Math.round(rate * 0.018);
    this.fadeLen = Math.round(rate * 0.012);
    this.smooth = 1 - Math.exp(-1 / (rate * 0.03));
    this.buffers = [];
    this.pos = 0;
    this.delay = 0;
    this.from = 0;
    this.fade = 0;
    this.semis = 0;
    this.phase = 0;
  }

  get idle() {
    return this.semis === 0 && this.delay === 0 && this.fade === 0;
  }

  /** Opóźnienie w [0, near] najbardziej podobne do bieżącego miejsca odczytu. */
  similar() {
    const b = this.buffers[0];
    const at = this.pos - Math.round(this.delay);
    const score = (d) => {
      let dot = 0;
      let e = 1e-9;
      for (let j = 0; j < 640; j += 4) {
        const x = b[(at - j) & MASK];
        const y = b[(this.pos - d - j) & MASK];
        dot += x * y;
        e += y * y;
      }
      return dot / Math.sqrt(e);
    };
    let best = 0;
    let top = -Infinity;
    const look = (d) => {
      const s = score(d);
      if (s > top) {
        top = s;
        best = d;
      }
    };
    for (let d = 0; d <= this.near; d += 4) look(d);
    const mid = best;
    for (let d = Math.max(0, mid - 3); d <= mid + 3; d++) look(d);
    return best;
  }

  read(b, delay) {
    const p = this.pos - delay;
    const i = Math.floor(p);
    const f = p - i;
    const a = b[i & MASK];
    return a + (b[(i + 1) & MASK] - a) * f;
  }

  /** `amount` 0–1 = najwyżej półton w dół. */
  process(input, output, amount) {
    const n = output[0].length;
    while (this.buffers.length < output.length) this.buffers.push(new Float32Array(SIZE));
    const quiet = amount <= 0 && this.idle;
    for (let i = 0; i < n; i++) {
      this.pos = (this.pos + 1) & MASK;
      for (let c = 0; c < output.length; c++) this.buffers[c][this.pos] = input[c] ? input[c][i] : input[0] ? input[0][i] : 0;
      if (quiet) {
        for (let c = 0; c < output.length; c++) output[c][i] = this.buffers[c][this.pos];
        continue;
      }
      // Lekkie vibrato tylko w dół od nuty.
      this.phase = (this.phase + 5.5 / this.rate) % 1;
      const want = amount * (0.86 + 0.14 * Math.sin(this.phase * 2 * Math.PI));
      this.semis += (want - this.semis) * this.smooth;
      const drift = 1 - Math.exp((-this.semis * Math.LN2) / 12);
      this.delay += drift;
      if (this.fade > 0) {
        this.from += drift;
        this.fade--;
      } else if (amount <= 0 && this.semis < 0.01) {
        // Koniec whammy: z powrotem do dźwięku bez opóźnienia.
        if (this.delay > 0) {
          this.from = this.delay;
          this.fade = this.fadeLen;
        }
        this.delay = 0;
        this.semis = 0;
      } else if (this.delay > this.far) {
        const to = this.similar();
        this.from = this.delay;
        this.delay = to;
        this.fade = this.fadeLen;
      }
      const k = this.fade / this.fadeLen;
      for (let c = 0; c < output.length; c++) {
        const b = this.buffers[c];
        // Odczyt z ułamkiem potrzebuje następnej próbki, której przy zerowym opóźnieniu jeszcze nie ma.
        const x = this.delay < 1 ? b[this.pos] * (1 - this.delay) + b[(this.pos - 1) & MASK] * this.delay : this.read(b, this.delay);
        output[c][i] = k > 0 ? x * (1 - k) + this.read(b, Math.max(1, this.from)) * k : x;
      }
    }
  }
}

if (typeof registerProcessor === 'function') {
  registerProcessor(
    'whammy-bend',
    class extends AudioWorkletProcessor {
      static get parameterDescriptors() {
        return [{ name: 'amount', defaultValue: 0, minValue: 0, maxValue: 1, automationRate: 'k-rate' }];
      }
      constructor() {
        super();
        this.bend = new WhammyBend(sampleRate);
        this.alive = true;
        this.port.onmessage = () => (this.alive = false);
      }
      process(inputs, outputs, params) {
        this.bend.process(inputs[0], outputs[0], params.amount[0]);
        return this.alive;
      }
    },
  );
}
