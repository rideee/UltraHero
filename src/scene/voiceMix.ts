/**
 * Singing in a full mix, for songs without a separate vocal track, vocal notes or lyrics.
 * A frame of 0.1 s is described by its spectrum (middle and sides of the stereo image) and a small network
 * says how much it sounds like singing. The weights come from tools/voice_mix.py.
 */
import { HIDDEN, WEIGHTS } from './voiceWeights';

type Stem = { buffer: AudioBuffer; name?: string };

export const FRAME = .1;
const N = 1024, BANDS = 24, SIDE = 8, NEAR = 5;
export const FEATURES = BANDS * 3 + SIDE + 1;

const hann = Float32Array.from({ length: N }, (_, i) => .5 - .5 * Math.cos(2 * Math.PI * i / N));
const flip = Uint16Array.from({ length: N }, (_, i) => { let r = 0; for (let b = 0; b < 10; b++) r |= (i >> b & 1) << 9 - b; return r; });
const cos = Float32Array.from({ length: N / 2 }, (_, i) => Math.cos(2 * Math.PI * i / N));
const sin = Float32Array.from({ length: N / 2 }, (_, i) => Math.sin(2 * Math.PI * i / N));

/** Two real signals in one transform: the middle in `re`, the sides in `im`. */
function fft(re: Float32Array, im: Float32Array) {
  for (let i = 0; i < N; i++) {
    const j = flip[i];
    if (j > i) { let t = re[i]; re[i] = re[j]; re[j] = t; t = im[i]; im[i] = im[j]; im[j] = t; }
  }
  for (let size = 2; size <= N; size *= 2) {
    const half = size / 2, step = N / size;
    for (let from = 0; from < N; from += size) for (let k = 0; k < half; k++) {
      const a = from + k, b = a + half, c = cos[k * step], s = -sin[k * step];
      const x = re[b] * c - im[b] * s, y = re[b] * s + im[b] * c;
      re[b] = re[a] - x; im[b] = im[a] - y; re[a] += x; im[a] += y;
    }
  }
}

const mel = (hz: number) => 2595 * Math.log10(1 + hz / 700);

/** One row of FEATURES numbers for every FRAME of the sound. */
export function mixFeatures(stems: readonly Stem[]): Float32Array[] {
  const seconds = Math.max(0, ...stems.map((s) => s.buffer.duration));
  const count = Math.floor(seconds / FRAME);
  const mid: Float32Array[] = [], side: Float32Array[] = [];
  const re = new Float32Array(N), im = new Float32Array(N);
  const longest = Math.max(1, ...stems.map((s) => Math.max(1, Math.round(s.buffer.sampleRate / 11025))));
  const raw = [new Float32Array(N * longest), new Float32Array(N * longest)];
  const low = mel(120), high = mel(5000);
  const rate = stems.length ? stems[0].buffer.sampleRate / Math.max(1, Math.round(stems[0].buffer.sampleRate / 11025)) : 11025;
  const band = Int8Array.from({ length: N / 2 }, (_, i) => {
    const hz = i * rate / N;
    return hz < 120 || hz >= 5000 ? -1 : Math.min(BANDS - 1, Math.floor((mel(hz) - low) / (high - low) * BANDS));
  });
  for (let t = 0; t < count; t++) {
    re.fill(0); im.fill(0);
    for (const { buffer } of stems) {
      const stride = Math.max(1, Math.round(buffer.sampleRate / 11025));
      const from = Math.floor(t * FRAME * buffer.sampleRate);
      if (from >= buffer.length) continue;
      const two = Math.min(2, buffer.numberOfChannels);
      for (let ch = 0; ch < two; ch++) { raw[ch].fill(0); buffer.copyFromChannel(raw[ch], ch, from); }
      const left = raw[0], right = raw[two - 1];
      for (let i = 0; i < N; i++) {
        let l = 0, r = 0;
        for (let k = i * stride, e = k + stride; k < e; k++) { l += left[k]; r += right[k]; }
        re[i] += (l + r) / (2 * stride); im[i] += (l - r) / (2 * stride);
      }
    }
    for (let i = 0; i < N; i++) { re[i] *= hann[i]; im[i] *= hann[i]; }
    fft(re, im);
    const m = new Float32Array(BANDS), s = new Float32Array(BANDS);
    for (let i = 1; i < N / 2; i++) {
      const b = band[i];
      if (b < 0) continue;
      const j = N - i;
      m[b] += ((re[i] + re[j]) ** 2 + (im[i] - im[j]) ** 2) / 4;
      s[b] += ((im[i] + im[j]) ** 2 + (re[i] - re[j]) ** 2) / 4;
    }
    for (let b = 0; b < BANDS; b++) { m[b] = Math.log10(m[b] + 1e-5); s[b] = Math.log10(s[b] + 1e-5); }
    mid.push(m); side.push(s);
  }
  const mean = (a: Float32Array) => a.reduce((x, y) => x + y, 0) / a.length;
  const loud = mid.map(mean);
  const usual = new Float32Array(BANDS);
  let usualLoud = 0;
  mid.forEach((m, t) => { usualLoud += loud[t] / count; for (let b = 0; b < BANDS; b++) usual[b] += (m[b] - loud[t]) / count; });
  return mid.map((m, t) => {
    const f = new Float32Array(FEATURES);
    for (let b = 0; b < BANDS; b++) {
      f[b] = m[b] - loud[t];
      f[BANDS + b] = f[b] - usual[b];
      let sum = 0, square = 0, n = 0;
      for (let k = Math.max(0, t - NEAR); k <= Math.min(count - 1, t + NEAR); k++) { sum += mid[k][b]; square += mid[k][b] ** 2; n++; }
      f[BANDS * 2 + b] = Math.sqrt(Math.max(0, square / n - (sum / n) ** 2));
      f[BANDS * 3 + Math.floor(b / 3)] += Math.min(4, Math.max(-2, m[b] - side[t][b])) / 3;
    }
    f[FEATURES - 1] = loud[t] - usualLoud;
    return f;
  });
}

let net: Float32Array | undefined;
/** Half floats from base64. */
function weights() {
  if (net) return net;
  const bytes = Uint8Array.from(atob(WEIGHTS), (c) => c.charCodeAt(0));
  net = Float32Array.from({ length: bytes.length / 2 }, (_, i) => {
    const v = bytes[i * 2] | bytes[i * 2 + 1] << 8, e = v >> 10 & 31, m = v & 1023;
    return (v & 32768 ? -1 : 1) * (e ? 2 ** (e - 15) * (1 + m / 1024) : 2 ** -14 * m / 1024);
  });
  return net;
}

/** How much every frame sounds like singing, 0 to 1, averaged over about a second. */
export function singingLevel(frames: readonly ArrayLike<number>[]): Float32Array {
  const w = weights(), F = FEATURES, first = F * 2, bias = first + F * HIDDEN, out = bias + HIDDEN;
  const raw = frames.map((f) => {
    let sum = w[out + HIDDEN];
    for (let h = 0; h < HIDDEN; h++) {
      let v = w[bias + h];
      for (let i = 0; i < F; i++) v += (f[i] - w[i]) / w[F + i] * w[first + i * HIDDEN + h];
      sum += Math.tanh(v) * w[out + h];
    }
    return 1 / (1 + Math.exp(-sum));
  });
  return Float32Array.from(raw, (_, t) => {
    let sum = 0, n = 0;
    for (let k = Math.max(0, t - 5); k <= Math.min(raw.length - 1, t + 5); k++) { sum += raw[k]; n++; }
    return sum / n;
  });
}

export const singingIn = (stems: readonly Stem[]) => singingLevel(mixFeatures(stems));

export interface Sung { start: number; end: number }

/** Sung passages in seconds of the recording, and `sure`: whether it sounds like a song with singing at all. */
export function sungParts(level: Float32Array): { parts: Sung[]; sure: boolean } {
  if (!level.length) return { parts: [], sure: false };
  const sorted = Float32Array.from(level).sort();
  const at = (q: number) => sorted[Math.min(sorted.length - 1, Math.floor(q * sorted.length))];
  // The border lies between the quiet and the loud frames of this song, because every mix sounds different.
  const border = Math.min(.62, Math.max(.38, (at(.12) + at(.9)) / 2));
  const parts: Sung[] = [];
  let on = false;
  level.forEach((v, t) => {
    if (on ? v < border - .06 : v > border + .04) {
      on = !on;
      if (on) parts.push({ start: t * FRAME, end: level.length * FRAME });
      else parts[parts.length - 1].end = t * FRAME;
    }
  });
  const joined: Sung[] = [];
  for (const p of parts) {
    const last = joined.at(-1);
    if (last && p.start - last.end < 1.2) last.end = p.end; else joined.push({ ...p });
  }
  return { parts: joined.filter((p) => p.end - p.start >= 1), sure: at(.9) >= .94 };
}
