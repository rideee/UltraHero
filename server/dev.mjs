// Serwer gry do pracy z `npm run dev` (profile, wspólne wyniki): `npm run dev:server`.
// Vite przekazuje /api na ten port (vite.config.ts). Dane w `data/dev` (poza repozytorium), utwory z SONGS_DIR (opcjonalnie).
// SPDX-License-Identifier: GPL-3.0-or-later
import { mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
process.env.PORT ||= '8090';
process.env.DATA_DIR ||= join(root, 'data', 'dev');
process.env.SONGS_DIR ||= join(root, 'data', 'dev-songs');
mkdirSync(process.env.DATA_DIR, { recursive: true });
mkdirSync(process.env.SONGS_DIR, { recursive: true });
await import('./main.mjs');
