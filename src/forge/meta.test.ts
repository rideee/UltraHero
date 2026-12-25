import { describe, expect, it } from 'vitest';
import { parseSng } from '../formats/sng';
import { buildSng } from '../formats/sngTestUtil';
import { audioMs, type ReadAt } from './audioLength';
import { setIniValues, setSngMeta } from './meta';

const enc = new TextEncoder(), dec = new TextDecoder();
const ini = (s: string, v: Record<string, number>): string => dec.decode(setIniValues(enc.encode(s), v));

describe('pola opisu utworu', () => {
  it('song.ini: zmienia wartości i dopisuje brakujące w sekcji [song]', () => {
    expect(ini('[song]\r\nname = Żółw\r\ndiff_bass=-1\r\n\r\n[inne]\r\na = 1\r\n', { diff_bass: 3, diff_guitar: 4 })).toBe('[song]\r\nname = Żółw\r\ndiff_bass=3\r\ndiff_guitar = 4\r\n\r\n[inne]\r\na = 1\r\n');
    expect(ini('[Song]\nname = A', { song_length: 5000 })).toBe('[Song]\nname = A\nsong_length = 5000\n');
    expect(ini('﻿[song]\nSong_Length = 1 \n; koniec\n', { song_length: 7 })).toBe('﻿[song]\nSong_Length = 7 \n; koniec\n'.replace('﻿', ''));
    expect(dec.decode(setIniValues(null, { diff_band: 2 }))).toBe('[song]\r\ndiff_band = 2\r\n');
  });
  it('song.ini: UTF-16 i Windows-1250 zostają w swoim kodowaniu', () => {
    const wide = (s: string) => new Uint8Array([0xff, 0xfe, ...[...s].flatMap((c) => [c.charCodeAt(0) & 255, c.charCodeAt(0) >> 8])]);
    expect(setIniValues(wide('[song]\nname = Żuk\n'), { diff_keys: 1 })).toEqual(wide('[song]\nname = Żuk\ndiff_keys = 1\r\n'.replace('\r', '')));
    const old = new Uint8Array([...enc.encode('[song]\nname = '), 0xaf, ...enc.encode('\n')]);
    expect(setIniValues(old, { diff_band: 1 })).toEqual(new Uint8Array([...old, ...enc.encode('diff_band = 1\n')]));
  });
  it('.sng: nowe metadane, pliki w środku bez zmian', () => {
    const files = { 'notes.chart': enc.encode('[Song]'), 'song.opus': Uint8Array.from({ length: 700 }, (_, i) => i & 255) };
    const a = buildSng({ name: 'Ą', song_length: '1' }, files);
    const b = parseSng(setSngMeta(a, { song_length: 201000, diff_guitar: 5 }));
    expect(b.metadata).toEqual({ name: 'Ą', song_length: '201000', diff_guitar: '5' });
    for (const [k, v] of Object.entries(files)) expect(b.files.get(k)).toEqual(v);
  });
});

describe('długość nagrania', () => {
  const at = (b: Uint8Array): ReadAt => async (o, s) => b.slice(o, o + s);
  const page = (granule: bigint, body: number[]): Uint8Array => {
    const b = new Uint8Array(28 + body.length);
    b.set(enc.encode('OggS'));
    new DataView(b.buffer).setBigInt64(6, granule, true);
    b[14] = 9;
    b[26] = 1;
    b[27] = body.length;
    b.set(body, 28);
    return b;
  };
  const join = (...p: Uint8Array[]): Uint8Array => new Uint8Array(p.flatMap((x) => [...x]));
  it('Opus, Vorbis, WAV i MP3', async () => {
    const opus = join(page(0n, [...enc.encode('OpusHead'), 1, 2, 0x38, 1, 0x80, 0xbb, 0, 0, 0, 0, 0]), page(48000n * 100n + 312n, new Array(200).fill(7)));
    expect(await audioMs(at(opus), opus.length)).toBe(100000);
    const vorbis = join(page(0n, [1, ...enc.encode('vorbis'), 0, 0, 0, 0, 2, 0x44, 0xac, 0, 0, ...new Array(12).fill(0)]), page(44100n * 61n, [1, 2, 3]));
    expect(await audioMs(at(vorbis), vorbis.length)).toBe(61000);
    const wav = new Uint8Array(44 + 8000);
    wav.set(enc.encode('RIFF    WAVEfmt '));
    const v = new DataView(wav.buffer);
    v.setUint32(16, 16, true), v.setUint32(28, 4000, true), wav.set(enc.encode('data'), 36), v.setUint32(40, 8000, true);
    expect(await audioMs(at(wav), wav.length)).toBe(2000);
    // 128 kb/s, 44,1 kHz: ramka 417 bajtów, za znacznikiem ID3 o długości 300.
    const mp3 = new Uint8Array(310 + 417 * 400);
    mp3.set([...enc.encode('ID3'), 3, 0, 0, 0, 0, 2, 44]);
    for (let i = 0; i < 400; i++) mp3.set([0xff, 0xfb, 0x90, 0], 310 + i * 417);
    expect(await audioMs(at(mp3), mp3.length)).toBe(Math.round((417 * 400 * 8) / 128));
    expect(await audioMs(at(new Uint8Array(100)), 100)).toBe(null);
  });
});
