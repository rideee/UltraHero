import { SngParseError } from '../formats/sng';

/**
 * Podmiana jednego pliku w kontenerze .sng (Chart Forge, autor 2026-12-16). Metadane i pozostałe pliki
 * są przepisywane bez odmaskowania (maska zależy tylko od położenia bajtu w pliku, nie w kontenerze).
 */
export function replaceSngFile(data: Uint8Array, fileName: string, content: Uint8Array): Uint8Array {
  const view = new DataView(data.buffer, data.byteOffset, data.byteLength);
  if (String.fromCharCode(...data.subarray(0, 6)) !== 'SNGPKG') throw new SngParseError('To nie jest plik .sng.');
  const u64 = (p: number) => Number(view.getBigUint64(p, true));
  const mask = data.subarray(10, 26);
  let pos = 26;
  const metaLen = u64(pos);
  const metaBlock = data.subarray(pos, pos + 8 + metaLen);
  pos += 8 + metaLen;
  pos += 8; // długość indeksu
  const count = u64(pos);
  pos += 8;
  const files: { name: Uint8Array; lower: string; bytes: Uint8Array }[] = [];
  const dec = new TextDecoder('utf-8');
  for (let i = 0; i < count; i++) {
    const nl = data[pos++];
    const name = data.subarray(pos, pos + nl);
    pos += nl;
    const size = u64(pos);
    const offset = u64(pos + 8);
    pos += 16;
    files.push({ name, lower: dec.decode(name).toLowerCase(), bytes: data.subarray(offset, offset + size) });
  }
  const target = files.find((f) => f.lower === fileName.toLowerCase());
  if (!target) throw new SngParseError(`Brak pliku ${fileName} w .sng.`);
  const masked = content.slice();
  for (let i = 0; i < masked.length; i++) masked[i] ^= mask[i & 15] ^ (i & 0xff);
  target.bytes = masked;

  const indexLen = 8 + files.reduce((s, f) => s + 1 + f.name.length + 16, 0);
  const dataLen = files.reduce((s, f) => s + f.bytes.length, 0);
  const head = 26 + metaBlock.length + 8 + indexLen + 8;
  const out = new Uint8Array(head + dataLen);
  const ov = new DataView(out.buffer);
  out.set(data.subarray(0, 26), 0);
  let o = 26;
  out.set(metaBlock, o);
  o += metaBlock.length;
  ov.setBigUint64(o, BigInt(indexLen), true);
  o += 8;
  ov.setBigUint64(o, BigInt(files.length), true);
  o += 8;
  let dataPos = head;
  for (const f of files) {
    out[o++] = f.name.length;
    out.set(f.name, o);
    o += f.name.length;
    ov.setBigUint64(o, BigInt(f.bytes.length), true);
    ov.setBigUint64(o + 8, BigInt(dataPos), true);
    o += 16;
    dataPos += f.bytes.length;
  }
  ov.setBigUint64(o, BigInt(dataLen), true);
  o += 8;
  for (const f of files) {
    out.set(f.bytes, o);
    o += f.bytes.length;
  }
  return out;
}
