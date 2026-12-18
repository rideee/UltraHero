import { describe, expect, it } from 'vitest';
import { zipSync } from 'fflate';
import { buildSng } from '../formats/sngTestUtil';
import { loadArt, loadPackage, FileIndex, memoryFiles, scanFiles, zipLookup, type ScanFile } from './scan';

const enc = new TextEncoder();
const chart = (lane: number) => `[Song]
{
  Resolution = 192
}
[SyncTrack]
{
  0 = B 120000
}
[ExpertSingle]
{
  0 = N ${lane} 0
}
[HardDoubleBass]
{
  0 = N 1 0
}
`;
const ini = (name: string) => enc.encode(`[song]\nname = ${name}\nartist = Band\n`);
const audio = new Uint8Array(1000).fill(7);

/** Pliki w pamięci, które liczą odczyty (sprawdzamy, że skan nie czyta audio). */
function trackedFiles(entries: Record<string, Uint8Array>, mtime = 1) {
  const reads: string[] = [];
  const files: ScanFile[] = memoryFiles(new Map(Object.entries(entries)), mtime).map((f) => ({
    ...f,
    read: async () => (reads.push(f.path), f.read()),
    readRange: async (a, b) => (reads.push(`${f.path}[${a}-${b}]`), f.readRange(a, b)),
  }));
  return { files, reads };
}

describe('skan', () => {
  it('folder: czyta tylko chart i song.ini, zna partie i ścieżki audio', async () => {
    const { files, reads } = trackedFiles({
      'Songs/A/notes.chart': enc.encode(chart(0)),
      'Songs/A/song.ini': ini('Alpha'),
      'Songs/A/guitar.ogg': audio,
      'Songs/A/song.ogg': audio,
      'Songs/A/album.jpg': new Uint8Array([1]),
      'Songs/readme.txt': enc.encode('x'),
    });
    const { songs, errors } = await scanFiles(files);
    expect(errors).toEqual([]);
    expect(songs).toHaveLength(1);
    const s = songs[0];
    expect(s.meta.name).toBe('Alpha');
    expect(s.parts.map(({ instrument, difficulty }) => ({ instrument, difficulty }))).toEqual([
      { instrument: 'guitar', difficulty: 'expert' },
      { instrument: 'bass', difficulty: 'hard' },
    ]);
    // Trudność partii z chartu (0.4.48, kampania): liczba przy każdej partii.
    expect(s.parts.every((p) => typeof p.rating === 'number')).toBe(true);
    expect(s.audio.map((a) => a.stem).sort()).toEqual(['guitar', 'song']);
    expect(s.art).toBe('album.jpg');
    expect(reads.sort()).toEqual(['Songs/A/notes.chart', 'Songs/A/song.ini']);
  });

  it('długość: dobra z song.ini zostaje, brakująca, za krótka i absurdalna liczy się z chartu', async () => {
    const lengthWith = async (line: string) => {
      const { files } = trackedFiles({ 'S/A/notes.chart': enc.encode(chart(0).replace('0 = N 1 0', '0 = N 1 0\n  19200 = N 1 0')), 'S/A/song.ini': enc.encode(`[song]\nname = A\n${line}\n`), 'S/A/song.ogg': audio });
      return (await scanFiles(files)).songs[0].meta.songLengthMs!;
    };
    const fromChart = await lengthWith('');
    expect(fromChart).toBeGreaterThan(10000);
    expect(await lengthWith('song_length = 25500507')).toBe(fromChart);
    expect(await lengthWith('song_length = 1000')).toBe(fromChart);
    expect(await lengthWith(`song_length = ${fromChart + 4000}`)).toBe(fromChart + 4000);
  });

  it('.sng: czyta nagłówek i chart wycinkami, nie całe audio', async () => {
    const big = new Uint8Array(200_000).fill(3);
    const sng = buildSng({ name: 'Sng Song' }, { 'song.opus': big, 'notes.chart': enc.encode(chart(2)) });
    const { files, reads } = trackedFiles({ 'Songs/x.sng': sng });
    const { songs, errors } = await scanFiles(files);
    expect(errors).toEqual([]);
    expect(songs[0].meta.name).toBe('Sng Song');
    expect(songs[0].kind).toBe('sng');
    expect(reads.every((r) => r.includes('['))).toBe(true);
    // Pełna paczka ma audio.
    const pkg = await loadPackage(songs[0], new FileIndex(files));
    expect(pkg.audio[0].data).toEqual(big);
  });

  it('ZIP z kilkoma utworami: każdy folder osobno', async () => {
    const zip = zipSync({
      A: { 'notes.chart': enc.encode(chart(0)), 'song.ogg': audio, 'song.ini': ini('Jeden') },
      B: { 'notes.chart': enc.encode(chart(1)), 'song.ogg': audio, 'song.ini': ini('Dwa') },
    });
    const { files } = trackedFiles({ 'pack.zip': zip });
    const { songs } = await scanFiles(files);
    expect(songs.map((s) => s.meta.name).sort()).toEqual(['Dwa', 'Jeden']);
    const pkg = await loadPackage(songs.find((s) => s.meta.name === 'Dwa')!, new FileIndex(files));
    expect(pkg.chart.tracks.guitar?.expert?.notes[0].lane).toBe(1);
  });

  it('pamięć skanu: niezmieniony utwór nie jest czytany ponownie', async () => {
    const entries = { 'S/notes.chart': enc.encode(chart(0)), 'S/song.ogg': audio };
    const first = await scanFiles(trackedFiles(entries, 5).files);
    const cache = new Map(first.songs.map((s) => [s.key, s]));
    const again = trackedFiles(entries, 5);
    await scanFiles(again.files, { cached: (k) => cache.get(k) });
    expect(again.reads).toEqual([]);
    const changed = trackedFiles(entries, 6);
    await scanFiles(changed.files, { cached: (k) => cache.get(k) });
    expect(changed.reads).toContain('S/notes.chart');
  });

  it('pamięć skanu: niezmieniony ZIP nie jest pobierany ani rozpakowywany', async () => {
    const zip = zipSync({
      A: { 'notes.chart': enc.encode(chart(0)), 'song.ogg': audio },
      B: { 'notes.chart': enc.encode(chart(1)), 'song.ogg': audio },
    });
    const first = await scanFiles(trackedFiles({ 'pack.zip': zip }, 5).files);
    expect(first.songs).toHaveLength(2);
    const again = trackedFiles({ 'pack.zip': zip }, 5);
    const r = await scanFiles(again.files, { cachedZip: zipLookup(first.songs) });
    expect(again.reads).toEqual([]);
    expect(r.songs.map((x) => x.key).sort()).toEqual(first.songs.map((x) => x.key).sort());
    const changed = trackedFiles({ 'pack.zip': zip }, 6);
    await scanFiles(changed.files, { cachedZip: zipLookup(first.songs) });
    expect(changed.reads).toContain('pack.zip');
  });

  it('błędy nie zatrzymują skanu', async () => {
    const { files } = trackedFiles({
      'Bad/notes.chart': enc.encode(chart(0)),
      'Good/notes.chart': enc.encode(chart(0)),
      'Good/song.mp3': audio,
      'broken.sng': enc.encode('SNGPKG'),
    });
    const { songs, errors } = await scanFiles(files);
    expect(songs.map((s) => s.key)).toEqual(['Good']);
    expect(errors).toHaveLength(2);
  });

  it('utwór bez gitary i basu na 5 progów (sama perkusja, GHL) trafia do błędów, nie na listę', async () => {
    const drumsOnly = `[Song]\n{\n  Resolution = 192\n}\n[SyncTrack]\n{\n  0 = B 120000\n}\n[HardSingle]\n{\n}\n[ExpertDrums]\n{\n  0 = N 1 0\n}\n[ExpertGHLGuitar]\n{\n  0 = N 0 0\n}\n`;
    const { files } = trackedFiles({
      'Drums/notes.chart': enc.encode(drumsOnly),
      'Drums/song.ogg': audio,
      'Good/notes.chart': enc.encode(chart(0)),
      'Good/song.ogg': audio,
    });
    const { songs, errors, issues } = await scanFiles(files);
    expect(songs.map((s) => s.key)).toEqual(['Good']);
    expect(errors).toHaveLength(1);
    expect(errors[0]).toContain('brak partii');
    expect(issues).toEqual([{ path: 'Drums', message: expect.stringMatching(/^brak partii/) }]);
  });

  it('okładka bez audio: folder, .sng i ZIP', async () => {
    const png = new Uint8Array([137, 80, 78, 71, 1, 2, 3]);
    const files = memoryFiles(
      new Map<string, Uint8Array>([
        ['A/notes.chart', enc.encode(chart(2))],
        ['A/song.ogg', new Uint8Array(4)],
        ['A/album.png', png],
        ['b.sng', buildSng({ name: 'B' }, { 'song.opus': new Uint8Array(8), 'notes.chart': enc.encode(chart(2)), 'album.png': png })],
        ['c.zip', zipSync({ 'C/notes.chart': enc.encode(chart(2)), 'C/song.ogg': new Uint8Array(4), 'C/album.png': png })],
      ]),
    );
    const index = new FileIndex(files);
    const { songs } = await scanFiles(files);
    expect(songs.map((s) => s.kind).sort()).toEqual(['folder', 'sng', 'zip']);
    for (const s of songs) {
      const blob = await loadArt(s, index);
      expect(blob?.type).toBe('image/png');
      expect(new Uint8Array(await blob!.arrayBuffer())).toEqual(png);
    }
  });
});
