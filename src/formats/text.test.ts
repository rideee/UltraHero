import { describe, expect, it } from 'vitest';
import { decodeText } from './text';
import { parseSongIni } from './songIni';

const INI = '[song]\r\nartist = Mötley Crüe\r\nname = Kickstart\r\n';
const utf16 = (s: string, little: boolean) => {
  const out = new Uint8Array(2 + s.length * 2);
  const v = new DataView(out.buffer);
  v.setUint16(0, 0xfeff, little);
  for (let i = 0; i < s.length; i++) v.setUint16(2 + i * 2, s.charCodeAt(i), little);
  return out;
};

describe('decodeText', () => {
  it('czyta UTF-8 (także ze znacznikiem) i oba układy UTF-16', () => {
    for (const bytes of [new TextEncoder().encode(INI), new TextEncoder().encode('\ufeff' + INI), utf16(INI, true), utf16(INI, false)]) {
      expect(decodeText(bytes)).toBe(INI);
      expect(parseSongIni(decodeText(bytes))).toMatchObject({ artist: 'Mötley Crüe', name: 'Kickstart' });
    }
  });
});
