/** Pomoc do testów: buduje plik .sng zgodnie ze specyfikacją. */
const enc = new TextEncoder();

/** Buduje .sng zgodnie ze specyfikacją (do testów). */
export function buildSng(meta: Record<string, string>, files: Record<string, Uint8Array>): Uint8Array {
  const mask = Uint8Array.from({ length: 16 }, (_, i) => (i * 37 + 11) & 255);
  const bytes: number[] = [];
  const u32 = (v: number) => bytes.push(v & 255, (v >> 8) & 255, (v >> 16) & 255, (v >>> 24) & 255);
  const u64 = (v: number) => (u32(v), u32(0));
  const putStr32 = (s: string) => {
    const b = enc.encode(s);
    u32(b.length);
    bytes.push(...b);
  };

  bytes.push(...enc.encode('SNGPKG'));
  u32(1);
  bytes.push(...mask);

  const metaBody: number[] = [];
  const saved = bytes.splice(0);
  for (const [k, v] of Object.entries(meta)) {
    putStr32(k);
    putStr32(v);
  }
  metaBody.push(...bytes.splice(0));
  bytes.push(...saved);
  u64(metaBody.length + 8);
  u64(Object.keys(meta).length);
  bytes.push(...metaBody);

  const names = Object.keys(files);
  const indexSize = 8 + names.reduce((s, n) => s + 1 + enc.encode(n).length + 16, 0);
  let offset = bytes.length + 8 + indexSize + 8;
  u64(indexSize);
  u64(names.length);
  for (const n of names) {
    const nb = enc.encode(n);
    bytes.push(nb.length, ...nb);
    u64(files[n].length);
    u64(offset);
    offset += files[n].length;
  }
  const total = names.reduce((s, n) => s + files[n].length, 0);
  u64(total);
  for (const n of names) {
    const f = files[n];
    for (let i = 0; i < f.length; i++) bytes.push(f[i] ^ mask[i & 15] ^ (i & 255));
  }
  return new Uint8Array(bytes);
}

