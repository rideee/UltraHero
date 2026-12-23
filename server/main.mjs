// Serwer domowy (Docker / ZimaOS): `node server/main.mjs`.
// Zmienne: PORT (8080), SONGS_DIR (folder z utworami, np. /songs), SONGS_NAME (nazwa folderu pokazywana w grze),
// DIST_DIR (zbudowana gra), DATA_DIR (profile i wyniki, np. /data), ADMIN_PASSWORD (hasło panelu administratora),
// SINGER_LOOKUP=0 wyłącza sprawdzanie w MusicBrainz, kto śpiewa u wykonawcy.
// SPDX-License-Identifier: GPL-3.0-or-later
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { startServer } from './server.mjs';

const here = dirname(fileURLToPath(import.meta.url));
const pkg = JSON.parse(readFileSync(join(here, '..', 'package.json'), 'utf8'));
const songs = process.env.SONGS_DIR || join(here, '..', 'songs');
const { port } = await startServer({
  mode: 'home',
  songsDir: () => songs,
  distDir: process.env.DIST_DIR || join(here, '..', 'dist'),
  port: Number(process.env.PORT || 8080),
  version: pkg.version,
  songsName: process.env.SONGS_NAME || undefined,
  dataDir: process.env.DATA_DIR || join(here, '..', 'data'),
  adminPassword: process.env.ADMIN_PASSWORD || undefined,
  singerLookup: process.env.SINGER_LOOKUP !== '0',
});
console.log(`Ultra Hero ${pkg.version}: http://0.0.0.0:${port}  (utwory: ${songs})`);
if (!process.env.ADMIN_PASSWORD) console.log('Panel administratora wyłączony: ustaw ADMIN_PASSWORD.');
