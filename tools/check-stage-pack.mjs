// The manifest can be public. The licensed animation files stay with the team.
import { createHash } from 'node:crypto';
import { readFileSync, readdirSync } from 'node:fs';

const dir = new URL('../local/meshy/', import.meta.url);
const expected = JSON.parse(readFileSync(new URL('./stage-pack.json', import.meta.url), 'utf8'));
const errors = [];
for (const [file, hash] of Object.entries(expected)) {
  try {
    const bytes = readFileSync(new URL(file, dir));
    if (createHash('sha256').update(bytes).digest('hex') !== hash) errors.push(file);
  } catch (error) {
    if (error.code !== 'ENOENT') throw error;
    errors.push(file);
  }
}
if (!errors.length) {
  for (const file of readdirSync(dir)) {
    if (file.endsWith('.glb') && !Object.hasOwn(expected, file)) errors.push(file);
  }
}
if (errors.length) {
  console.error('Missing, changed or unexpected stage files in local/meshy/', errors);
  process.exitCode = 1;
} else {
  console.log('Verified stage files:', Object.keys(expected).length);
}
