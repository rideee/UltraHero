import { createHash, randomBytes } from 'node:crypto';
import { mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { gzipSync } from 'node:zlib';
import { afterEach, beforeEach, expect, it } from 'vitest';
import { findPack, install, installed, newer, packBeside, readManifest, remove, sortReleases } from './packs.mjs';

const body = randomBytes(300000), gz = gzipSync(body);
const manifest = (version, more = {}) => ({
  app: 'ultrahero-game', version, engine: 1, file: `UltraHero-${version}.game.gz`, size: gz.length, unpacked: body.length,
  sha256: createHash('sha256').update(gz).digest('hex'), compat: { api: 1, apiMin: 1, rules: 1 }, ...more,
});
const signal = () => new AbortController().signal;

let dir, server, base, asked, serve;
beforeEach(async () => {
  dir = mkdtempSync(join(tmpdir(), 'uh-packs-'));
  asked = [];
  serve = (_q, r) => r.end(gz);
  server = createServer((q, r) => (asked.push(q.headers.range ?? null), serve(q, r)));
  await new Promise((ok) => server.listen(0, '127.0.0.1', ok));
  base = `http://127.0.0.1:${server.address().port}/`;
});
afterEach(() => {
  server.closeAllConnections();
  server.close();
  rmSync(dir, { recursive: true, force: true });
});
const pack = (version, more) => ({ ...readManifest(manifest(version, more)), url: base });

it('porównuje wersje liczbami, a nie literami', () => {
  expect(newer('0.5.10', '0.5.9')).toBeGreaterThan(0);
  expect(newer('0.5.9', '0.6.0')).toBeLessThan(0);
  expect(newer('1.0.0', '1.0.0')).toBe(0);
});

it('odrzuca opis z obcą nazwą pliku albo bez skrótu', () => {
  expect(readManifest(manifest('0.5.66'))?.version).toBe('0.5.66');
  for (const bad of [{ file: '../zly.game.gz' }, { sha256: 'x' }, { version: '../1' }, { app: 'inne' }, { size: 0 }]) expect(readManifest(manifest('0.5.66', bad))).toBeNull();
});

it('rozdziela wydania gry i launchera, a za wysoki engine czeka na nowy launcher', async () => {
  const release = (tag, v, more) => ({ tag_name: tag, html_url: `s/${tag}`, assets: v ? [{ name: `UltraHero-${v}.game.json`, browser_download_url: v }, { name: `UltraHero-${v}.game.gz`, browser_download_url: `gz${v}` }] : [], ...more });
  const { games, launcher } = sortReleases([
    release('v0.5.9', '0.5.9'), release('v0.5.70', '0.5.70'), release('v0.5.10', '0.5.10'), release('v0.5.8', null), release('v0.5.71', '0.5.71', { prerelease: true }),
    release('launcher-v1.0.0'), release('launcher-v1.2.0'), release('forge-v3.0.0'),
  ]);
  expect(games.map((g) => g.version)).toEqual(['0.5.70', '0.5.10', '0.5.9']);
  expect(launcher.version).toBe('1.2.0');
  const got = await findPack(games, 1, async (v) => manifest(v, { engine: v === '0.5.70' ? 2 : 1 }));
  expect(got.blocked).toBe('0.5.70');
  expect(got.pack).toMatchObject({ version: '0.5.10', url: 'gz0.5.10' });
});

it('instaluje, zostawia poprzednią wersję i usuwa starsze', async () => {
  for (const v of ['0.5.9', '0.5.10', '0.5.11']) await install(pack(v), dir, () => {}, signal());
  expect((await installed(dir)).map((g) => g.version)).toEqual(['0.5.11', '0.5.10']);
  expect(readFileSync(join(dir, '0.5.11.asar')).equals(body)).toBe(true);
  expect(readdirSync(dir).sort()).toEqual(['0.5.10.asar', '0.5.10.json', '0.5.11.asar', '0.5.11.json']);
});

it('zerwane pobieranie zaczyna od miejsca, w którym stanęło', async () => {
  serve = (_q, r) => {
    r.writeHead(200, { 'content-length': gz.length });
    r.write(gz.subarray(0, 100000), () => setTimeout(() => r.destroy(), 50));
  };
  await expect(install(pack('0.5.9'), dir, () => {}, signal())).rejects.toThrow();
  expect(await installed(dir)).toEqual([]);
  serve = (q, r) => {
    const from = Number(/bytes=(\d+)-/.exec(q.headers.range)[1]);
    r.writeHead(206);
    r.end(gz.subarray(from));
  };
  await install(pack('0.5.9'), dir, () => {}, signal());
  expect(asked[1]).toMatch(/^bytes=[1-9]\d*-$/);
  expect(readFileSync(join(dir, '0.5.9.asar')).equals(body)).toBe(true);
});

it('serwer bez wznawiania: plik od początku', async () => {
  writeFileSync(join(dir, '0.5.9.part'), gz.subarray(0, 5000));
  await install(pack('0.5.9'), dir, () => {}, signal());
  expect(readFileSync(join(dir, '0.5.9.asar')).equals(body)).toBe(true);
});

it('uszkodzona paczka znika, a poprzednia wersja zostaje', async () => {
  await install(pack('0.5.9'), dir, () => {}, signal());
  const bad = Buffer.from(gz);
  bad[1000] ^= 1;
  serve = (_q, r) => r.end(bad);
  await expect(install(pack('0.5.10'), dir, () => {}, signal())).rejects.toMatchObject({ code: 'damaged' });
  serve = (_q, r) => r.end(Buffer.concat([gz, gz]));
  await expect(install(pack('0.5.10'), dir, () => {}, signal())).rejects.toMatchObject({ code: 'damaged' });
  expect((await installed(dir)).map((g) => g.version)).toEqual(['0.5.9']);
});

it('anulowanie i brak wydania nie zmieniają zainstalowanej gry', async () => {
  const stop = new AbortController();
  serve = (_q, r) => r.write(gz.subarray(0, 1000));
  await expect(install(pack('0.5.10'), dir, () => stop.abort(), stop.signal)).rejects.toThrow();
  serve = (_q, r) => r.writeHead(404).end();
  await expect(install(pack('0.5.11'), dir, () => {}, signal())).rejects.toMatchObject({ code: 'http' });
  expect(await installed(dir)).toEqual([]);
});

it('znajduje paczkę obok launchera', async () => {
  expect(await packBeside(null, 1)).toBeNull();
  writeFileSync(join(dir, 'a.game.json'), JSON.stringify(manifest('0.5.9')));
  expect(await packBeside(dir, 1)).toBeNull();
  writeFileSync(join(dir, 'UltraHero-0.5.9.game.gz'), gz);
  const found = await packBeside(dir, 1), games = join(dir, 'games');
  await install(found, games, () => {}, signal());
  expect((await installed(games))[0].version).toBe('0.5.9');
});

it('usuwa tylko wskazaną wersję', async () => {
  await install(pack('0.5.66'), dir, () => {}, signal());
  await install(pack('0.5.67'), dir, () => {}, signal());
  await remove(dir, '../0.5.67');
  await remove(dir, '0.5.67');
  expect((await installed(dir)).map((g) => g.version)).toEqual(['0.5.66']);
  expect(readdirSync(dir).sort()).toEqual(['0.5.66.asar', '0.5.66.json']);
});
