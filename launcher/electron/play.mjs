// Tryb gry: dane gracza w tym samym folderze, którego używa osobny .exe gry, więc profile, wyniki i ustawienia
// są wspólne i zostają po każdej aktualizacji.
// SPDX-License-Identifier: GPL-3.0-or-later
import { app } from 'electron';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { dataDir } from './places.mjs';

/** Launcher chowa się, gdy zobaczy tę linijkę na wyjściu gry. */
export const SHOWN = 'ultrahero:window';

export async function play(pack) {
  process.stdout.on('error', () => {}); // launcher zamknięty w trakcie gry
  app.setPath('userData', dataDir());
  app.once('browser-window-created', () => console.log(SHOWN));
  await import(pathToFileURL(join(pack, 'electron', 'main.mjs')).href);
}
