// Zapis pól opisu utworu (Chart Forge 1.1): song.ini w folderze albo metadane w nagłówku .sng. Reszta pliku bajt w bajt.
// SPDX-License-Identifier: GPL-3.0-or-later
import { SngParseError } from '../formats/sng';

/** Bajty ↔ tekst jeden do jednego, więc każde kodowanie zgodne z ASCII wraca bez zmian. */
const toText = (b: Uint8Array): string => {
  let s = '';
  for (let i = 0; i < b.length; i += 8192) s += String.fromCharCode(...b.subarray(i, i + 8192));
  return s;
};
const toBytes = (s: string): Uint8Array => Uint8Array.from(s, (c) => c.charCodeAt(0));

/** Zmienia albo dopisuje pola w sekcji [song]; brak pliku = nowy. Wartości to same liczby. */
export function setIniValues(bytes: Uint8Array | null, values: Record<string, number>): Uint8Array {
  const wide = bytes && ((bytes[0] === 0xff && bytes[1] === 0xfe) || (bytes[0] === 0xfe && bytes[1] === 0xff));
  if (bytes && wide) {
    // UTF-16: te same bajty czytane parami.
    const le = bytes[0] === 0xff;
    const units = Array.from({ length: (bytes.length - 2) >> 1 }, (_, i) => (le ? bytes[2 + i * 2]! | (bytes[3 + i * 2]! << 8) : (bytes[2 + i * 2]! << 8) | bytes[3 + i * 2]!));
    const text = edit(units.map((u) => String.fromCharCode(u)).join(''), values);
    const out = new Uint8Array(2 + text.length * 2);
    out.set(bytes.subarray(0, 2));
    for (let i = 0; i < text.length; i++) {
      const u = text.charCodeAt(i);
      out[2 + i * 2] = le ? u & 255 : u >> 8;
      out[3 + i * 2] = le ? u >> 8 : u & 255;
    }
    return out;
  }
  return toBytes(edit(bytes ? toText(bytes) : '[song]\r\n', values));
}

function edit(text: string, values: Record<string, number>): string {
  const eol = text.includes('\r\n') || !text.includes('\n') ? '\r\n' : '\n';
  const lines = text.split(/(?<=\n)/);
  const left = new Map(Object.entries(values));
  let inSong = true;
  let end = -1;
  lines.forEach((line, i) => {
    const bare = line.replace(/^(?:\u00ef\u00bb\u00bf|\ufeff)/, '').trim();
    const section = /^\[(.+)\]$/.exec(bare);
    if (section) {
      inSong = section[1]!.trim().toLowerCase() === 'song';
      if (inSong) end = i;
      return;
    }
    if (!inSong || !bare) return;
    end = i;
    const m = /^(\s*)([^=;#]+?)(\s*=\s*)(.*?)(\s*)$/s.exec(line);
    const key = m?.[2]!.toLowerCase();
    if (!m || !key || !(key in values)) return;
    // Powtórzony wpis: gry czytają ostatni, więc zmieniamy każdy.
    lines[i] = `${m[1]}${m[2]}${m[3]}${values[key]}${m[5]}`;
    left.delete(key);
  });
  if (left.size) {
    if (end >= 0 && !/\n$/.test(lines[end]!)) lines[end] += eol;
    lines.splice(end + 1, 0, ...[...left].map(([k, v]) => `${k} = ${v}${eol}`));
  }
  return lines.join('');
}

/** Metadane .sng: zmienia wartości podanych kluczy, brakujące dopisuje na końcu; pliki w środku zostają bez zmian. */
export function setSngMeta(data: Uint8Array, values: Record<string, number>): Uint8Array {
  if (toText(data.subarray(0, 6)) !== 'SNGPKG') throw new SngParseError('To nie jest plik .sng.');
  const view = new DataView(data.buffer, data.byteOffset, data.byteLength);
  const u64 = (p: number) => Number(view.getBigUint64(p, true));
  const metaEnd = 34 + u64(26);
  const enc = new TextEncoder();
  const left = new Map(Object.entries(values));
  const parts: Uint8Array[] = [];
  const str = (b: Uint8Array) => {
    const len = new Uint8Array(4);
    new DataView(len.buffer).setInt32(0, b.length, true);
    parts.push(len, b);
  };
  const count = u64(34);
  let pos = 42;
  for (let i = 0; i < count; i++) {
    const read = () => {
      const n = view.getInt32(pos, true);
      const b = data.subarray(pos + 4, pos + 4 + n);
      pos += 4 + n;
      return b;
    };
    const key = read(), value = read(), name = toText(key).toLowerCase();
    str(key);
    str(name in values ? enc.encode(String(values[name])) : value);
    left.delete(name);
  }
  for (const [k, v] of left) str(enc.encode(k)), str(enc.encode(String(v)));
  const size = parts.reduce((s, p) => s + p.length, 0);
  const shift = 42 + size - metaEnd;
  const out = new Uint8Array(data.length + shift);
  const ov = new DataView(out.buffer);
  out.set(data.subarray(0, 26));
  ov.setBigUint64(26, BigInt(size + 8), true);
  ov.setBigUint64(34, BigInt(count + left.size), true);
  let at = 42;
  for (const p of parts) out.set(p, at), (at += p.length);
  out.set(data.subarray(metaEnd), at);
  // Położenia plików liczą się od początku .sng, więc przesuwają się razem z dłuższym nagłówkiem.
  let p = at + 16;
  for (let i = 0, n = Number(ov.getBigUint64(at + 8, true)); i < n; i++) {
    p += 1 + out[p]! + 8;
    ov.setBigUint64(p, ov.getBigUint64(p, true) + BigInt(shift), true);
    p += 8;
  }
  return out;
}
