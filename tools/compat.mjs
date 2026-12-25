// Liczby zgodności aplikacji z serwerem (server/compat.mjs) i tabela wydań docs/zgodnosc.md.
//   node tools/compat.mjs            stan: co się zmieniło i czy potrzebny jest nowy .exe
//   node tools/compat.mjs --accept   zapamiętuje obecne zasady i adresy /api (po podniesieniu liczby albo gdy nie trzeba)
//   node tools/compat.mjs --release  dopisuje do tabeli wydany .exe z tą wersją gry
// SPDX-License-Identifier: GPL-3.0-or-later
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { API, API_MIN, RULES } from '../server/compat.mjs';

const root = join(import.meta.dirname, '..');
const read = (file) => readFileSync(join(root, file), 'utf8').replace(/\r\n/g, '\n');
const LOCK = 'server/compat.lock.json', TABLE = 'docs/zgodnosc.md';
/** Pliki, od których zależy wynik tego samego przebiegu gry. */
const RULE_FILES = ['src/game/ruleset.ts', 'src/game/scoring.ts', 'src/game/judge.ts', 'src/game/modifiers.ts', 'src/game/difficulty.ts', 'server/campaignRules.mjs'];

/** Bez komentarzy i odstępów: poprawka opisu nie zmienia zasad. */
const bare = (code) => code.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '').replace(/\s\/\/ .*$/gm, '').replace(/\s+/g, ' ');
export function current() {
  const rules = Object.fromEntries(RULE_FILES.map((f) => [f, createHash('sha256').update(bare(read(f))).digest('hex').slice(0, 16)]));
  const routes = [...new Set([...read('server/server.mjs').matchAll(/'(\/api\/[a-z/-]+)'(?: && method === '([A-Z]+)')?/g)].map((m) => `${m[2] ?? '*'} ${m[1]}`))].sort();
  return { api: API, apiMin: API_MIN, rules: RULES, ruleFiles: rules, routes };
}
export const locked = () => JSON.parse(read(LOCK));

/** Zmiany, przy których liczba została ta sama: pytanie do autora zmiany, nie błąd. */
export function unanswered(now = current(), then = locked()) {
  const out = [];
  const files = RULE_FILES.filter((f) => now.ruleFiles[f] !== then.ruleFiles[f]);
  if (files.length) out.push(`zasady: ${files.join(', ')}${now.rules === then.rules ? ' (RULES bez zmian)' : ''}`);
  const gone = then.routes.filter((r) => !now.routes.includes(r)), added = now.routes.filter((r) => !then.routes.includes(r));
  if (gone.length) out.push(`usunięte adresy: ${gone.join(', ')} (starsza gra ich używa: API_MIN)`);
  if (added.length) out.push(`nowe adresy: ${added.join(', ')} (gra ich potrzebuje: API)`);
  if (!out.length && ['api', 'apiMin', 'rules'].some((k) => now[k] !== then[k])) out.push('zmieniona sama liczba');
  return out;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const { version } = JSON.parse(read('package.json'));
  if (process.argv.includes('--accept')) {
    writeFileSync(join(root, LOCK), `${JSON.stringify(current(), null, 2)}\n`);
    console.log(`Zapamiętane: api ${API} (od ${API_MIN}), rules ${RULES}.`);
  } else if (process.argv.includes('--release')) {
    const text = read(TABLE);
    if (text.includes(`| ${version} |`)) console.log(`Wersja ${version} jest już w tabeli.`);
    else {
      const date = new Date().toLocaleDateString('sv');
      writeFileSync(join(root, TABLE), text.replace(/(\|[-| ]+\|\n)/, `$1| ${version} | ${date} | ${API} | ${RULES} |\n`));
      console.log(`Dopisane do ${TABLE}: ${version}.`);
    }
  } else {
    const changes = unanswered();
    console.log(changes.length ? `Do rozstrzygnięcia:\n- ${changes.join('\n- ')}` : 'Zasady i adresy /api bez zmian od ostatniego zapisu.');
    const row = read(TABLE).match(/^\| (\d+\.\d+\.\d+) \| [\d-]+ \| (\d+|–) \| (\d+|–) \|$/m);
    if (!row) process.exit(0);
    const [, exe, api, rules] = row;
    const why = [];
    if (api !== String(API)) why.push('inne api');
    if (rules !== String(RULES)) why.push('inne rules');
    try {
      const files = execFileSync('git', ['diff', '--name-only', `v${exe}`, '--', 'electron', 'native', 'server/relay.mjs'], { cwd: root, encoding: 'utf8' }).trim();
      if (files) why.push(`zmiany w aplikacji (${files.split('\n').join(', ')})`);
    } catch { why.push(`nie ma znacznika v${exe}, nie wiadomo, co zmieniło się w aplikacji`); }
    console.log(why.length ? `Nowy .exe potrzebny (ostatni ${exe}): ${why.join('; ')}.` : `Wydany .exe ${exe} dalej pasuje.`);
  }
}
