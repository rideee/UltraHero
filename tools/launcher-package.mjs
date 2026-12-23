// Opis paczki launchera (docs/plan-launcher.md): release-launcher/UltraHero-Launcher-<wersja>.launcher.json obok ZIP-a.
// Launcher aktualizuje się tylko z wydania, które ma oba pliki. Uruchamia to `npm run dist:launcher`.
// SPDX-License-Identifier: GPL-3.0-or-later
import { createHash } from 'node:crypto';
import { createReadStream, readFileSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { pipeline } from 'node:stream/promises';

const root = join(import.meta.dirname, '..'), out = join(root, 'release-launcher');
const { version } = JSON.parse(readFileSync(join(root, 'launcher', 'electron-builder.json'), 'utf8')).extraMetadata;
const file = `UltraHero-Launcher-${version}.zip`, hash = createHash('sha256');
await pipeline(createReadStream(join(out, file)), hash);
const manifest = { app: 'ultrahero-launcher', version, file, size: statSync(join(out, file)).size, sha256: hash.digest('hex') };
writeFileSync(join(out, `UltraHero-Launcher-${version}.launcher.json`), `${JSON.stringify(manifest, null, 2)}\n`);
console.log(`${file}: ${Math.round(manifest.size / 1e6)} MB`);
