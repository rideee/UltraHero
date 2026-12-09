/**
 * Kontener .sng (Clone Hero / YARG, specyfikacja: github.com/mdsitton/SngFileFormat).
 * Little-endian:
 *   nagłówek: "SNGPKG" (6) · wersja uint32 · xorMask 16 B
 *   metadane: długość uint64 · liczba uint64 · pary (int32 dł. klucza, klucz, int32 dł. wartości, wartość)
 *   indeks plików: długość uint64 · liczba uint64 · wpisy (uint8 dł. nazwy, nazwa, uint64 rozmiar, uint64 offset od początku pliku)
 *   dane: długość uint64 · zamaskowane bajty
 * Odmaskowanie: bajt[i] ^= xorMask[i % 16] ^ (i & 0xFF), gdzie i liczy się od początku każdego pliku.
 * Metadane zastępują song.ini.
 */

export interface SngContents {
  version: number;
  metadata: Record<string, string>;
  /** Nazwa pliku (małe litery) → zawartość. */
  files: Map<string, Uint8Array>;
}

export class SngParseError extends Error {}

const MAGIC = 'SNGPKG';
const utf8 = new TextDecoder('utf-8');

export function isSng(data: Uint8Array): boolean {
  return data.length >= 6 && String.fromCharCode(...data.subarray(0, 6)) === MAGIC;
}

export function parseSng(input: ArrayBuffer | Uint8Array): SngContents {
  const data = input instanceof Uint8Array ? input : new Uint8Array(input);
  if (!isSng(data)) throw new SngParseError('To nie jest plik .sng (brak nagłówka SNGPKG).');
  const view = new DataView(data.buffer, data.byteOffset, data.byteLength);
  let pos = 6;

  const need = (n: number) => {
    if (pos + n > data.length) throw new SngParseError('Plik .sng jest ucięty.');
  };
  const u32 = () => (need(4), (pos += 4), view.getUint32(pos - 4, true));
  const i32 = () => (need(4), (pos += 4), view.getInt32(pos - 4, true));
  const u64 = () => {
    need(8);
    const v = view.getBigUint64(pos, true);
    pos += 8;
    if (v > BigInt(Number.MAX_SAFE_INTEGER)) throw new SngParseError('Za duża wartość w pliku .sng.');
    return Number(v);
  };
  const str = (len: number) => {
    if (len < 0) throw new SngParseError('Ujemna długość tekstu w pliku .sng.');
    need(len);
    const s = utf8.decode(data.subarray(pos, pos + len));
    pos += len;
    return s;
  };

  const version = u32();
  need(16);
  const mask = data.slice(pos, pos + 16);
  pos += 16;

  const metaLen = u64();
  const metaEnd = pos + metaLen;
  const metaCount = u64();
  const metadata: Record<string, string> = {};
  for (let i = 0; i < metaCount; i++) {
    const key = str(i32());
    metadata[key.toLowerCase()] = str(i32());
  }
  pos = metaEnd;

  const indexLen = u64();
  const indexEnd = pos + indexLen;
  const fileCount = u64();
  const entries: { name: string; size: number; offset: number }[] = [];
  for (let i = 0; i < fileCount; i++) {
    need(1);
    const nameLen = data[pos++];
    const name = str(nameLen);
    entries.push({ name, size: u64(), offset: u64() });
  }
  pos = indexEnd;

  const files = new Map<string, Uint8Array>();
  for (const e of entries) {
    if (e.offset + e.size > data.length) throw new SngParseError(`Plik ${e.name} wychodzi poza .sng.`);
    const bytes = data.slice(e.offset, e.offset + e.size);
    for (let i = 0; i < bytes.length; i++) bytes[i] ^= mask[i & 15] ^ (i & 0xff);
    files.set(e.name.toLowerCase(), bytes);
  }
  return { version, metadata, files };
}
