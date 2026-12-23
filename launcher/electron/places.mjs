// Foldery launchera. `--data <folder>` przenosi wszystko w jedno miejsce (próby), bez ruszania danych gracza.
// SPDX-License-Identifier: GPL-3.0-or-later
import { app } from 'electron';
import { closeSync, mkdirSync, openSync, rmSync } from 'node:fs';
import { dirname, join } from 'node:path';

const i = process.argv.indexOf('--data');
const test = i > 0 ? process.argv[i + 1] : null;
export const dataArgs = test ? ['--data', test] : [];

/** Dane gry: ten sam folder, co w osobnym .exe gry (`name` z package.json). */
export const dataDir = () => (test ? join(test, 'game') : join(app.getPath('appData'), 'ultra-hero'));
/** Własne dane launchera (język). */
export const ownDir = () => (test ? join(test, 'launcher') : join(app.getPath('appData'), 'ultra-hero-launcher'));
/** Folder z plikiem .exe launchera: paczka położona obok też się liczy. */
export const besideDir = () => (app.isPackaged ? dirname(process.execPath) : null);

export function writable(dir) {
  try {
    mkdirSync(dir, { recursive: true });
    const probe = join(dir, '.zapis');
    closeSync(openSync(probe, 'w'));
    rmSync(probe);
    return true;
  } catch {
    return false;
  }
}
let games = null;
/** Pobrane wersje: obok launchera (autor 2026-12-23), a gdy nie da się tam pisać (np. Program Files), w danych użytkownika. */
export function gamesDir() {
  if (games) return games;
  if (test) return (games = join(test, 'games'));
  const own = besideDir() && join(besideDir(), 'games');
  return (games = own && writable(own) ? own : join(process.env.LOCALAPPDATA ?? app.getPath('appData'), 'UltraHero', 'games'));
}

/** Skróty: pulpit i menu Start. */
export const linkFile = (where) =>
  join(test ? join(test, where) : where === 'desktop' ? app.getPath('desktop') : join(app.getPath('appData'), 'Microsoft', 'Windows', 'Start Menu', 'Programs'), 'Ultra Hero Launcher.lnk');
