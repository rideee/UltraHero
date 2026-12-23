// Foldery launchera. `--data <folder>` przenosi wszystko w jedno miejsce (próby), bez ruszania danych gracza.
// SPDX-License-Identifier: GPL-3.0-or-later
import { app } from 'electron';
import { join } from 'node:path';

const i = process.argv.indexOf('--data');
const test = i > 0 ? process.argv[i + 1] : null;
export const dataArgs = test ? ['--data', test] : [];

/** Dane gry: ten sam folder, co w osobnym .exe gry (`name` z package.json). */
export const dataDir = () => (test ? join(test, 'game') : join(app.getPath('appData'), 'ultra-hero'));
/** Własne dane launchera (język). */
export const ownDir = () => (test ? join(test, 'launcher') : join(app.getPath('appData'), 'ultra-hero-launcher'));
/** Pobrane wersje: duże i do odtworzenia, więc nie w folderze, który Windows przenosi z kontem. */
export const gamesDir = () => (test ? join(test, 'games') : join(process.env.LOCALAPPDATA ?? app.getPath('appData'), 'UltraHero', 'games'));
/** Folder z plikiem .exe launchera: paczka położona obok też się liczy. */
export const besideDir = () => process.env.PORTABLE_EXECUTABLE_DIR ?? null;
