import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterAll, beforeAll, expect, it } from 'vitest';
import { addFolder, foldersConfig, foldersOf, rootOf, songFile, songRoots } from './folders.mjs';
import { startServer } from './server.mjs';

let dir, a, b, srv, base;
const song = (at, name) => {
  mkdirSync(join(at, name), { recursive: true });
  writeFileSync(join(at, name, 'notes.chart'), name);
};
beforeAll(async () => {
  dir = mkdtempSync(join(tmpdir(), 'uh-folders-'));
  a = join(dir, 'Songs');
  b = join(dir, 'Inne');
  song(a, 'Jeden');
  song(b, join('Rock', 'Lata 80', 'Dwa'));
  writeFileSync(join(dir, 'tajne.chart'), 'nie');
  srv = await startServer({ mode: 'local', songsDir: () => [a, b, join(dir, 'Odlaczony')], distDir: dir, port: 0, host: '127.0.0.1' });
  base = `http://127.0.0.1:${srv.port}`;
});
afterAll(async () => {
  await srv.close();
  rmSync(dir, { recursive: true, force: true });
});

it('łączy foldery w jedną bibliotekę, z podfolderami', async () => {
  const { files } = await (await fetch(`${base}/api/songs`)).json();
  const [one, two] = files.map((f) => f.path);
  expect(files).toHaveLength(2);
  expect(one).toBe('Jeden/notes.chart');
  expect(two).toMatch(/^@Inne~[0-9a-f]{8}\/Rock\/Lata 80\/Dwa\/notes\.chart$/);
  const text = async (p) => (await fetch(`${base}/api/songs/file?p=${encodeURIComponent(p)}`)).text();
  expect(await text(one)).toBe('Jeden');
  expect(await text(two)).toBe(join('Rock', 'Lata 80', 'Dwa'));
  expect((await (await fetch(`${base}/api/info`)).json()).folder).toBe('Songs, Inne, Odlaczony');
});

it('nie wychodzi poza żaden z folderów', async () => {
  const roots = songRoots([a, b]);
  expect(songFile(roots, '../tajne.chart')).toBeNull();
  expect(songFile(roots, `${roots[1].prefix}/../tajne.chart`)).toBeNull();
  expect(songFile(roots, '')).toBeNull();
  expect(songFile([], 'Jeden/notes.chart')).toBeNull();
  expect((await fetch(`${base}/api/songs/file?p=${encodeURIComponent(`${roots[1].prefix}/../tajne.chart`)}`)).status).toBe(404);
});

it('ścieżki następnych folderów nie zależą od kolejności, a powtórki i podfoldery odpadają', () => {
  const c = join(dir, 'Trzy');
  expect(songRoots([a, b, c])[2].prefix).toBe(songRoots([a, c, b])[1].prefix);
  expect(songRoots([a, a, join(a, 'Jeden')]).map((r) => r.dir)).toEqual([a]);
  expect(addFolder([a, b], dir)).toEqual([dir]);
  expect(songRoots(a)).toEqual([{ dir: a, prefix: '' }]);
  expect(songRoots(null)).toEqual([]);
  expect(rootOf(songRoots([a, b]), 'Jeden/x').root.dir).toBe(a);
});

it('ustawienia sprzed kilku folderów i zmienione przez starszą grę', () => {
  expect(foldersOf({ songsDir: a })).toEqual([a]);
  expect(foldersOf({ ...foldersConfig([a, b]) })).toEqual([a, b]);
  expect(foldersOf({ songsDir: null, songsDirs: [a, b] })).toEqual([]);
  expect(foldersOf({ songsDir: b, songsDirs: [a, b] })).toEqual([b, a]);
});
