// Paczka gry dla launchera (docs/plan-launcher.md): release/UltraHero-<wersja>.game.gz i jej opis .game.json.
// Te same pliki, co w osobnym .exe (`build.files` w package.json), bez silnika. Najpierw `npm run build`.
// SPDX-License-Identifier: GPL-3.0-or-later
import { createHash } from 'node:crypto';
import { cpSync, createReadStream, createWriteStream, existsSync, mkdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { pipeline } from 'node:stream/promises';
import { createGzip } from 'node:zlib';
import { createPackage } from '@electron/asar';
import { ENGINE } from '../launcher/electron/engine.mjs';
import { compat } from '../server/compat.mjs';

const root = join(import.meta.dirname, '..');
const pkg = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8'));
const { version } = pkg;
const out = join(root, 'release'), work = join(out, `.game-${version}`), asar = join(out, `.game-${version}.asar`);
const file = `UltraHero-${version}.game.gz`;

if (!readFileSync(join(root, 'dist', 'index.html'), 'utf8')) throw new Error('Brak dist/: najpierw npm run build');
rmSync(work, { recursive: true, force: true });
mkdirSync(work, { recursive: true });
for (const entry of pkg.build.files) {
  if (entry.startsWith('!') || entry === 'package.json') continue;
  const from = entry.replace(/\/\*\*$/, '');
  if (!existsSync(join(root, from))) throw new Error(`Brak pliku ${from}`);
  mkdirSync(dirname(join(work, from)), { recursive: true });
  cpSync(join(root, from), join(work, from), { recursive: true });
}
writeFileSync(join(work, 'package.json'), JSON.stringify({ name: pkg.name, version, type: 'module', main: pkg.main }));
await createPackage(work, asar);
await pipeline(createReadStream(asar), createGzip({ level: 9 }), createWriteStream(join(out, file)));
const hash = createHash('sha256');
await pipeline(createReadStream(join(out, file)), hash);
const manifest = {
  app: 'ultrahero-game', version, engine: ENGINE, file,
  size: statSync(join(out, file)).size, unpacked: statSync(asar).size, sha256: hash.digest('hex'), compat: compat(),
};
writeFileSync(join(out, `UltraHero-${version}.game.json`), `${JSON.stringify(manifest, null, 2)}\n`);
rmSync(work, { recursive: true, force: true });
rmSync(asar, { force: true });
console.log(`${file}: ${Math.round(manifest.size / 1e6)} MB, po rozpakowaniu ${Math.round(manifest.unpacked / 1e6)} MB, engine ${ENGINE}`);
