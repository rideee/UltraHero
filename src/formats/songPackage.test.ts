import { describe, expect, it } from 'vitest';
import { zipSync } from 'fflate';
import { parseSng } from './sng';
import { loadSongs } from './songPackage';

const enc = new TextEncoder();
const CHART = `[Song]
{
  Resolution = 192
}
[SyncTrack]
{
  0 = B 120000
}
[ExpertSingle]
{
  0 = N 0 0
  192 = N 1 0
}
`;

/** Buduje .sng zgodnie ze specyfikacją (do testów). */
function buildSng(meta: Record<string, string>, files: Record<string, Uint8Array>): Uint8Array {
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

describe('.sng', () => {
  const audio = Uint8Array.from({ length: 300 }, (_, i) => i & 255);
  const sng = buildSng({ name: 'Sng Song', artist: 'Tester', delay: '25' }, { 'notes.chart': enc.encode(CHART), 'song.opus': audio });

  it('odmaskowuje pliki i czyta metadane', () => {
    const parsed = parseSng(sng);
    expect(parsed.metadata.name).toBe('Sng Song');
    expect(parsed.files.get('song.opus')).toEqual(audio);
    expect(new TextDecoder().decode(parsed.files.get('notes.chart'))).toBe(CHART);
  });

  it('daje kompletną paczkę utworu', () => {
    const { songs, errors } = loadSongs(new Map([['Sng Song.sng', sng]]));
    expect(errors).toEqual([]);
    expect(songs[0].meta).toMatchObject({ name: 'Sng Song', artist: 'Tester', delayMs: 25 });
    expect(songs[0].audio.map((a) => a.stem)).toEqual(['song']);
    expect(songs[0].chart.tracks.guitar?.expert?.notes).toHaveLength(2);
  });
});

describe('foldery i ZIP', () => {
  const files = {
    'song.ini': enc.encode('[song]\nname = Folder Song\nartist = Band\n'),
    'notes.chart': enc.encode(CHART),
    'guitar.ogg': new Uint8Array([1, 2, 3]),
    'song.ogg': new Uint8Array([4, 5]),
    'preview.ogg': new Uint8Array([9]),
    'album.png': new Uint8Array([7]),
  };

  it('folder z podfolderami: każdy folder z chartem to utwór', () => {
    const entries = new Map<string, Uint8Array>();
    for (const [n, d] of Object.entries(files)) entries.set(`Songs/Folder Song/${n}`, d);
    entries.set('Songs/readme.txt', enc.encode('x'));
    const { songs, errors } = loadSongs(entries);
    expect(errors).toEqual([]);
    expect(songs).toHaveLength(1);
    expect(songs[0].meta.name).toBe('Folder Song');
    expect(songs[0].audio.map((a) => a.stem).sort()).toEqual(['guitar', 'song']);
    expect(songs[0].albumArt?.mime).toBe('image/png');
  });

  it('ZIP z utworem w środku', () => {
    const zip = zipSync({ 'Folder Song': Object.fromEntries(Object.entries(files)) });
    const { songs, errors } = loadSongs(new Map([['pack.zip', zip]]));
    expect(errors).toEqual([]);
    expect(songs[0].meta.artist).toBe('Band');
  });

  it('brak audio to czytelny błąd', () => {
    const { songs, errors } = loadSongs(new Map([['X/notes.chart', enc.encode(CHART)]]));
    expect(songs).toHaveLength(0);
    expect(errors[0]).toMatch(/brak plików audio/);
  });
});
