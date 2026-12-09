import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { mkdtempSync, mkdirSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { safeJoin, startServer } from './server.mjs';

describe('serwer gry', () => {
  const root = mkdtempSync(join(tmpdir(), 'uh-'));
  const songs = join(root, 'songs');
  const dist = join(root, 'dist');
  let srv;
  let base;
  beforeAll(async () => {
    mkdirSync(join(songs, 'Band - Song'), { recursive: true });
    mkdirSync(dist);
    writeFileSync(join(songs, 'Band - Song', 'notes.chart'), '0123456789');
    writeFileSync(join(songs, 'Band - Song', 'song.ogg'), 'OGG');
    writeFileSync(join(songs, 'Band - Song', 'readme.txt'), 'nie utwór');
    writeFileSync(join(songs, 'pack.sng'), 'SNG');
    writeFileSync(join(root, 'secret.ogg'), 'tajne');
    writeFileSync(join(dist, 'index.html'), '<html>gra</html>');
    srv = await startServer({ mode: 'home', songsDir: () => songs, distDir: dist, port: 0, host: '127.0.0.1', version: '1.2.3' });
    base = `http://127.0.0.1:${srv.port}`;
  });
  afterAll(async () => {
    await srv.close();
    rmSync(root, { recursive: true, force: true });
  });

  it('podaje informacje i listę plików utworów (bez innych plików)', async () => {
    expect(await (await fetch(`${base}/api/info`)).json()).toEqual({ app: 'ultrahero', version: '1.2.3', mode: 'home', folder: 'songs' });
    const { files } = await (await fetch(`${base}/api/songs`)).json();
    expect(files.map((f) => f.path)).toEqual(['Band - Song/notes.chart', 'Band - Song/song.ogg', 'pack.sng']);
    expect(files[0].size).toBe(10);
  });

  it('czyta pliki i wycinki (Range)', async () => {
    const p = encodeURIComponent('Band - Song/notes.chart');
    expect(await (await fetch(`${base}/api/songs/file?p=${p}`)).text()).toBe('0123456789');
    const part = await fetch(`${base}/api/songs/file?p=${p}`, { headers: { Range: 'bytes=2-5' } });
    expect(part.status).toBe(206);
    expect(await part.text()).toBe('2345');
  });

  it('nie wypuszcza poza folder utworów', async () => {
    expect(safeJoin(songs, '../secret.ogg')).toBeNull();
    expect((await fetch(`${base}/api/songs/file?p=${encodeURIComponent('../secret.ogg')}`)).status).toBe(404);
    expect((await fetch(`${base}/api/songs/file?p=${encodeURIComponent('Band - Song/readme.txt')}`)).status).toBe(404);
  });

  it('podaje grę, a nieznane adresy kieruje do index.html', async () => {
    expect(await (await fetch(`${base}/`)).text()).toContain('gra');
    expect(await (await fetch(`${base}/cos/innego`)).text()).toContain('gra');
  });
});
