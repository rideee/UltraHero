// Serwer gry do pracy z `npm run dev` (profile, wspólne wyniki): `npm run dev:server`.
// Vite przekazuje /api na ten port (vite.config.ts). Dane w `data/dev` (poza repozytorium).
// Folder z utworami: SONGS_DIR albo `songsDir` w `local/dev.json` (prywatny, poza repozytorium), inaczej pusty `data/dev-songs`.
// Serwer tylko czyta folder z utworami.
// SPDX-License-Identifier: GPL-3.0-or-later
import { existsSync, mkdirSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const localFile = join(root, 'local', 'dev.json');
const local = existsSync(localFile) ? JSON.parse(readFileSync(localFile, 'utf8')) : {};
process.env.PORT ||= '8090';
process.env.DATA_DIR ||= join(root, 'data', 'dev');
process.env.SONGS_DIR ||= local.songsDir || join(root, 'data', 'dev-songs');
mkdirSync(process.env.DATA_DIR, { recursive: true });
if (!existsSync(process.env.SONGS_DIR)) mkdirSync(process.env.SONGS_DIR, { recursive: true });
await import('./main.mjs');
