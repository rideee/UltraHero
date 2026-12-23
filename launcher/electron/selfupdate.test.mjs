import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { launcherPack, readLauncher, sortReleases } from './packs.mjs';
import { clean, gone, prepare, swap } from './selfupdate.mjs';

let dir, home, fresh;
const put = (at, files) => {
  for (const [name, text] of Object.entries(files)) {
    mkdirSync(dirname(join(at, name)), { recursive: true });
    writeFileSync(join(at, name), text);
  }
};
const read = (name) => readFileSync(join(home, name), 'utf8');
beforeEach(() => {
  dir = mkdtempSync(join(tmpdir(), 'uh-self-'));
  home = join(dir, 'launcher');
  fresh = join(dir, 'new');
  put(home, { 'L.exe': 'stary', 'resources/app.asar': 'stary', 'games/0.5.67.asar': 'gra', 'moje.txt': 'moje' });
  put(fresh, { 'L.exe': 'nowy', 'resources/app.asar': 'nowy', 'nowe.dll': 'nowe' });
});
afterEach(() => rmSync(dir, { recursive: true, force: true }));

it('podmienia launcher, a gry i pliki gracza zostawia', async () => {
  await swap(fresh, home);
  expect([read('L.exe'), read('resources/app.asar'), read('nowe.dll')]).toEqual(['nowy', 'nowy', 'nowe']);
  expect([read('games/0.5.67.asar'), read('moje.txt')]).toEqual(['gra', 'moje']);
  expect(readdirSync(home, { recursive: true }).filter((f) => /\.(new|old)$/.test(f))).toEqual([]);
});

it('gdy pliku nie da się podmienić, wraca cała poprzednia wersja', async () => {
  // Folder o nazwie kopii zapasowej: zmiana nazwy `app.asar` się nie uda.
  put(home, { 'resources/app.asar.old/x': 'x' });
  await expect(swap(fresh, home)).rejects.toThrow();
  expect([read('L.exe'), read('resources/app.asar')]).toEqual(['stary', 'stary']);
  expect(existsSync(join(home, 'nowe.dll'))).toBe(false);
  expect(readdirSync(home, { recursive: true }).filter((f) => /\.new$/.test(f))).toEqual([]);
});

it('przyjmuje tylko sprawdzoną paczkę z programem w środku', async () => {
  const zip = join(dir, 'a.zip'), signal = new AbortController().signal;
  writeFileSync(zip, 'paczka');
  const pack = { version: '1.3.0', path: zip, size: 6, sha256: createHash('sha256').update('paczka').digest('hex') };
  const unpack = vi.fn(async (_z, to) => put(to, { 'L.exe': 'nowy' }));
  const exe = await prepare(pack, home, 'C:/x/L.exe', () => {}, signal, unpack);
  expect(exe).toBe(join(home, 'update', 'new', 'L.exe'));
  await clean(home);
  expect(existsSync(join(home, 'update'))).toBe(false);
  await expect(prepare({ ...pack, sha256: 'a'.repeat(64) }, home, 'L.exe', () => {}, signal, unpack)).rejects.toMatchObject({ code: 'damaged' });
  expect(unpack).toHaveBeenCalledTimes(1);
  await expect(prepare(pack, home, 'L.exe', () => {}, signal, async () => {})).rejects.toMatchObject({ code: 'damaged' });
});

it('czeka na koniec starego launchera', async () => {
  expect(await gone(process.pid, 200)).toBe(false);
  expect(await gone(2 ** 30, 200)).toBe(true);
});

it('znajduje paczkę launchera w wydaniu, a bez niej zostaje strona', async () => {
  const m = { app: 'ultrahero-launcher', version: '1.3.0', size: 5, sha256: 'b'.repeat(64), file: 'UltraHero-Launcher-1.3.0.zip' };
  const release = (assets) => sortReleases([{ tag_name: 'launcher-v1.3.0', html_url: 'strona', assets }]).launcher;
  const assets = [{ name: 'UltraHero-Launcher-1.3.0.launcher.json', browser_download_url: 'opis' }, { name: m.file, browser_download_url: 'zip' }];
  expect(await launcherPack(release(assets), async () => m)).toMatchObject({ version: '1.3.0', url: 'zip' });
  expect(await launcherPack(release([]), async () => m)).toBeNull();
  expect(await launcherPack(release(assets), async () => ({ ...m, version: '9.0.0' }))).toBeNull();
  expect(readLauncher({ ...m, file: '../x.zip' })).toBeNull();
});
