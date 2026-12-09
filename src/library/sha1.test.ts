import { describe, expect, it } from 'vitest';
import { sha1Js } from './sha1';

const hex = (b: Uint8Array) => [...b].map((x) => x.toString(16).padStart(2, '0')).join('');
const text = (s: string) => new TextEncoder().encode(s);

describe('SHA-1 bez crypto.subtle', () => {
  it('wektory testowe FIPS', () => {
    expect(hex(sha1Js(text('')))).toBe('da39a3ee5e6b4b0d3255bfef95601890afd80709');
    expect(hex(sha1Js(text('abc')))).toBe('a9993e364706816aba3e25717850c26c9cd0d89d');
    expect(hex(sha1Js(text('abcdbcdecdefdefgefghfghighijhijkijkljklmklmnlmnomnopnopq')))).toBe('84983e441c3bd26ebaae4aa1f95129e5e54670f1');
    expect(hex(sha1Js(new Uint8Array(1_000_000).fill(97)))).toBe('34aa973cd4c4daa4f61eeb2bdbad27316534016f');
  });

  it('zgadza się z crypto.subtle na granicach bloków', async () => {
    for (const n of [1, 55, 56, 63, 64, 65, 119, 120, 70000]) {
      const data = new Uint8Array(n).map((_, i) => (i * 31 + n) & 0xff);
      const ref = hex(new Uint8Array(await crypto.subtle.digest('SHA-1', data)));
      expect(hex(sha1Js(data))).toBe(ref);
    }
  });
});
