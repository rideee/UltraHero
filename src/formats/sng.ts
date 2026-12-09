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

export interface SngEntry {
  /** Nazwa pliku (małe litery). */
  name: string;
  size: number;
  /** Położenie od początku pliku .sng. */
  offset: number;
}

export interface SngHeader {
  version: number;
  metadata: Record<string, string>;
  mask: Uint8Array;
  entries: SngEntry[];
}

/** Nagłówek nie mieści się w podanych bajtach: trzeba doczytać co najmniej `needed` bajtów. */
export class SngNeedMoreError extends Error {
  constructor(readonly needed: number) {
    super(`Za mało danych nagłówka .sng (potrzeba ${needed} B).`);
  }
}

/**
 * Czyta nagłówek .sng (metadane i spis plików) z początku pliku. Nie wymaga całego pliku:
 * przy zbyt krótkim wycinku rzuca `SngNeedMoreError` z liczbą potrzebnych bajtów.
 */
export function parseSngHeader(data: Uint8Array): SngHeader {
  if (data.length < 6) throw new SngNeedMoreError(64);
  if (!isSng(data)) throw new SngParseError('To nie jest plik .sng (brak nagłówka SNGPKG).');
  const view = new DataView(data.buffer, data.byteOffset, data.byteLength);
  let pos = 6;
  const need = (n: number) => {
    if (pos + n > data.length) throw new SngNeedMoreError(Math.max(pos + n, data.length * 2));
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
    const out = utf8.decode(data.subarray(pos, pos + len));
    pos += len;
    return out;
  };

  const version = u32();
  need(16);
  const mask = data.slice(pos, pos + 16);
  pos += 16;

  const metaLen = u64();
  const metaEnd = pos + metaLen;
  need(metaLen);
  const metaCount = u64();
  const metadata: Record<string, string> = {};
  for (let i = 0; i < metaCount; i++) {
    const key = str(i32());
    metadata[key.toLowerCase()] = str(i32());
  }
  pos = metaEnd;

  const indexLen = u64();
  const indexEnd = pos + indexLen;
  need(indexLen);
  const fileCount = u64();
  const entries: SngEntry[] = [];
  for (let i = 0; i < fileCount; i++) {
    need(1);
    const nameLen = data[pos++];
    const name = str(nameLen).toLowerCase();
    entries.push({ name, size: u64(), offset: u64() });
  }
  pos = indexEnd;
  return { version, metadata, mask, entries };
}

/** Odmaskowuje bajty jednego pliku z .sng (licznik `i` od początku tego pliku). */
export function unmaskSngFile(bytes: Uint8Array, mask: Uint8Array): Uint8Array {
  const out = bytes.slice();
  for (let i = 0; i < out.length; i++) out[i] ^= mask[i & 15] ^ (i & 0xff);
  return out;
}

export function parseSng(input: ArrayBuffer | Uint8Array): SngContents {
  const data = input instanceof Uint8Array ? input : new Uint8Array(input);
  let header: SngHeader;
  try {
    header = parseSngHeader(data);
  } catch (e) {
    if (e instanceof SngNeedMoreError) throw new SngParseError('Plik .sng jest ucięty.');
    throw e;
  }
  const files = new Map<string, Uint8Array>();
  for (const e of header.entries) {
    if (e.offset + e.size > data.length) throw new SngParseError(`Plik ${e.name} wychodzi poza .sng.`);
    files.set(e.name, unmaskSngFile(data.subarray(e.offset, e.offset + e.size), header.mask));
  }
  return { version: header.version, metadata: header.metadata, files };
}
