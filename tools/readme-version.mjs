// Stopka pod logo w README (autor 2026-12-11): ta sama co w menu głównym, z wersją z package.json.
// Uruchamiane samo przez `npm version` (skrypt "version" w package.json), więc README zawsze pokazuje wersję z repozytorium.
import { readFileSync, writeFileSync } from 'node:fs';

const { version } = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8'));
const line = `v${version} · Open Source (GPL-3.0) · created by Michał Kątnik · github.com/rideee/UltraHero`;
const block = `<!-- version-footer -->\n<p align="center"><sub>${line}</sub></p>\n<!-- /version-footer -->`;

for (const name of ['README.md', 'README.pl.md']) {
  const file = new URL(`../${name}`, import.meta.url);
  const text = readFileSync(file, 'utf8');
  let out;
  if (text.includes('<!-- version-footer -->')) out = text.replace(/<!-- version-footer -->[\s\S]*?<!-- \/version-footer -->/, block);
  else {
    // Pierwszy raz: zaraz pod akapitem z logo.
    const i = text.indexOf('</p>');
    if (i < 0) throw new Error(`${name}: brak logo`);
    out = `${text.slice(0, i + 4)}\n${block}${text.slice(i + 4)}`;
  }
  if (out !== text) writeFileSync(file, out);
}
console.log(`README: v${version}`);
