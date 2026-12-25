// Długość nagrania bez dekodowania (Chart Forge 1.1): OGG i Opus z ostatniej strony, MP3, WAV i FLAC z nagłówków.
// SPDX-License-Identifier: GPL-3.0-or-later

/** Wycinek pliku; krótszy, gdy wychodzi poza koniec. */
export type ReadAt = (offset: number, size: number) => Promise<Uint8Array>;
const tag = (b: Uint8Array, at: number, s: string): boolean => [...s].every((c, i) => b[at + i] === c.charCodeAt(0));
const view = (b: Uint8Array): DataView => new DataView(b.buffer, b.byteOffset, b.byteLength);

/** Milisekundy albo null, gdy to nie jest znany format. */
export async function audioMs(read: ReadAt, size: number): Promise<number | null> {
  const head = await read(0, Math.min(size, 8192));
  if (head.length < 32) return null;
  const ms = tag(head, 0, 'OggS') ? await ogg(read, size, head) : tag(head, 0, 'RIFF') ? await wav(read, size) : tag(head, 0, 'fLaC') ? flac(head) : await mp3(read, size, head);
  return ms && Number.isFinite(ms) && ms > 0 ? Math.round(ms) : null;
}

async function ogg(read: ReadAt, size: number, head: Uint8Array): Promise<number | null> {
  const at = 27 + head[26]!;
  const v = view(head);
  const opus = tag(head, at, 'OpusHead');
  if (!opus && !tag(head, at, '\u0001vorbis')) return null;
  const rate = opus ? 48000 : v.getUint32(at + 12, true), skip = opus ? v.getUint16(at + 10, true) : 0;
  // Strona ma najwyżej 65 307 bajtów.
  const from = Math.max(0, size - 131072), end = await read(from, size - from), ev = view(end);
  for (let i = end.length - 27; i >= 0; i--) {
    if (end[i] !== 0x4f || !tag(end, i, 'OggS') || end[i + 4] !== 0 || ev.getUint32(i + 14, true) !== v.getUint32(14, true)) continue;
    const g = ev.getBigInt64(i + 6, true);
    if (g > 0n) return ((Number(g) - skip) / rate) * 1000;
  }
  return null;
}

async function wav(read: ReadAt, size: number): Promise<number | null> {
  let bytesPerSec = 0;
  for (let pos = 12, n = 0; pos + 8 <= size && n < 60; n++) {
    const c = await read(pos, 24);
    if (c.length < 8) break;
    const len = view(c).getUint32(4, true);
    if (tag(c, 0, 'fmt ')) bytesPerSec = view(c).getUint32(16, true);
    else if (tag(c, 0, 'data')) return bytesPerSec ? (Math.min(len, size - pos - 8) / bytesPerSec) * 1000 : null;
    pos += 8 + len + (len & 1);
  }
  return null;
}

function flac(head: Uint8Array): number | null {
  const v = view(head), bits = v.getUint32(18), rate = bits >>> 12;
  return rate ? (((head[21]! & 15) * 2 ** 32 + v.getUint32(22)) / rate) * 1000 : null;
}

const RATES = [44100, 48000, 32000];
const KBPS1 = [0, 32, 40, 48, 56, 64, 80, 96, 112, 128, 160, 192, 224, 256, 320];
const KBPS2 = [0, 8, 16, 24, 32, 40, 48, 56, 64, 80, 96, 112, 128, 144, 160];

async function mp3(read: ReadAt, size: number, head: Uint8Array): Promise<number | null> {
  let start = 0;
  // Znacznik ID3 z okładką bywa większy niż pierwszy wycinek.
  if (tag(head, 0, 'ID3')) start = 10 + ((head[6]! & 127) << 21) + ((head[7]! & 127) << 14) + ((head[8]! & 127) << 7) + (head[9]! & 127);
  const b = start ? await read(start, 8192) : head;
  for (let i = 0; i + 200 < b.length; i++) {
    if (b[i] !== 0xff || (b[i + 1]! & 0xe6) !== 0xe2) continue;
    const ver = (b[i + 1]! >> 3) & 3, r = (b[i + 2]! >> 2) & 3, k = b[i + 2]! >> 4;
    if (ver === 1 || r === 3 || k === 0 || k === 15) continue;
    const v1 = ver === 3, rate = RATES[r]! / (v1 ? 1 : ver === 2 ? 2 : 4), kbps = (v1 ? KBPS1 : KBPS2)[k]!;
    const samples = v1 ? 1152 : 576, mono = b[i + 3]! >> 6 === 3;
    // Bez nagłówka VBR przypadkowe dwa bajty mogłyby udawać ramkę: następna musi być tam, gdzie wypada.
    const len = Math.floor(((samples / 8) * kbps * 1000) / rate) + ((b[i + 2]! >> 1) & 1);
    const x = i + 4 + (v1 ? (mono ? 17 : 32) : mono ? 9 : 17);
    if ((tag(b, x, 'Xing') || tag(b, x, 'Info')) && b[x + 7]! & 1) return (view(b).getUint32(x + 8) * samples * 1000) / rate;
    if (tag(b, i + 36, 'VBRI')) return (view(b).getUint32(i + 50) * samples * 1000) / rate;
    if (i + len + 1 < b.length && (b[i + len] !== 0xff || (b[i + len + 1]! & 0xe6) !== 0xe2)) continue;
    return ((size - start - i) * 8) / kbps;
  }
  return null;
}
