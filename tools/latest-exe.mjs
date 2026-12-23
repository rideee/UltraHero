// Po `npm run dist:win`: release/UltraHero.exe = zawsze najnowsza zbudowana aplikacja (ten sam plik pod stałą nazwą),
// żeby skrót na pulpicie nie zostawał przy starej wersji.
// SPDX-License-Identifier: GPL-3.0-or-later
import { copyFileSync, linkSync, readFileSync, rmSync } from 'node:fs';
import { join } from 'node:path';

const root = join(import.meta.dirname, '..');
const { version } = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8'));
const from = join(root, 'release', `UltraHero-${version}-portable.exe`), to = join(root, 'release', 'UltraHero.exe');
try {
  rmSync(to, { force: true });
  // Dowiązanie nie zajmuje drugi raz miejsca; na dysku bez dowiązań zwykła kopia.
  try { linkSync(from, to); } catch { copyFileSync(from, to); }
  console.log(`release/UltraHero.exe = ${version}`);
} catch (e) {
  console.warn(`release/UltraHero.exe zostaje przy poprzedniej wersji (gra jest uruchomiona?): ${e.message}`);
}
