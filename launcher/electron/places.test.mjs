import { existsSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';

vi.mock('electron', () => ({ app: { isPackaged: true, getPath: () => 'nieuzywane' } }));

const { execPath } = process;
let dir;
beforeEach(() => {
  dir = mkdtempSync(join(tmpdir(), 'uh-places-'));
  vi.resetModules();
  vi.stubEnv('LOCALAPPDATA', join(dir, 'local'));
  Object.defineProperty(process, 'execPath', { value: join(dir, 'Ultra Hero Launcher.exe'), configurable: true, writable: true });
});
afterEach(() => {
  Object.defineProperty(process, 'execPath', { value: execPath, configurable: true, writable: true });
  vi.unstubAllEnvs();
  rmSync(dir, { recursive: true, force: true });
});

it('trzyma pobrane wersje obok launchera', async () => {
  const { gamesDir } = await import('./places.mjs');
  expect(gamesDir()).toBe(join(dir, 'games'));
  expect(existsSync(join(dir, 'games', '.zapis'))).toBe(false);
});

it('bez prawa zapisu obok launchera używa danych użytkownika', async () => {
  writeFileSync(join(dir, 'games'), 'plik zamiast folderu');
  const { gamesDir } = await import('./places.mjs');
  expect(gamesDir()).toBe(join(dir, 'local', 'UltraHero', 'games'));
});
