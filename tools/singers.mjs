// Lista startowa „kto śpiewa u wykonawcy” (server/singers.json): dokłada wykonawców, których zna działający serwer.
//
//   node tools/singers.mjs <data/ultrahero.db>     baza gry (tylko odczyt)
//   … | node tools/singers.mjs -                   wiersze JSON {"artist","data"} ze standardowego wejścia
//
// Bierze wyłącznie nazwę wykonawcy i dane z MusicBrainz (CC0): nic o graczach, utworach ani serwerze.
// SPDX-License-Identifier: GPL-3.0-or-later
import { readFileSync, writeFileSync } from 'node:fs';
import { artistKey } from '../server/singers.mjs';

const FILE = new URL('../server/singers.json', import.meta.url);

/** Zostawia tylko znane pola, więc z obcej bazy nie wejdzie nic innego. */
export function clean(rec) {
  if (rec?.found !== true) return null;
  const sex = (g) => (g === 'male' || g === 'female' ? g : undefined), year = (y) => (Number.isInteger(y) ? y : undefined);
  const id = /^[0-9a-f-]{36}$/.test(rec.id ?? '') ? rec.id : undefined;
  if (rec.person) return { found: true, id, person: true, gender: sex(rec.gender) };
  return {
    found: true, id, members: Number(rec.members) || 0,
    vocalists: (rec.vocalists ?? []).slice(0, 8).map((v) => ({ lead: !!v.lead, only: !!v.only, from: year(v.from), to: year(v.to), gender: sex(v.gender) })),
  };
}

/** Nowsze dane zastępują starsze; jeden wykonawca w wierszu, po kolei, żeby zmiany w repo były czytelne. */
export function merge(base, rows) {
  const all = { ...base };
  for (const { artist, data } of rows) {
    const key = artistKey(artist), rec = clean(typeof data === 'string' ? JSON.parse(data) : data);
    if (key && key.length <= 120 && rec) all[key] = rec;
  }
  return Object.fromEntries(Object.entries(all).sort(([a], [b]) => (a < b ? -1 : 1)));
}

export const print = (all) => `{\n${Object.entries(all).map(([k, v]) => `${JSON.stringify(k)}: ${JSON.stringify(v)}`).join(',\n')}\n}\n`;

if (process.argv[1]?.replace(/\\/g, '/').endsWith('tools/singers.mjs')) {
  const from = process.argv[2];
  if (!from) { console.error('node tools/singers.mjs <ultrahero.db | ->'); process.exit(1); }
  let rows;
  if (from === '-') rows = readFileSync(0, 'utf8').split('\n').filter((l) => l.startsWith('{')).map((l) => JSON.parse(l));
  else {
    const { DatabaseSync } = await import('node:sqlite');
    const db = new DatabaseSync(from, { readOnly: true });
    rows = db.prepare('SELECT artist, data FROM singers').all();
    db.close();
  }
  let base = {};
  try { base = JSON.parse(readFileSync(FILE, 'utf8')); } catch { /* pierwsza lista */ }
  const all = merge(base, rows), before = Object.keys(base).length, now = Object.keys(all).length;
  if (print(all) !== print(base)) writeFileSync(FILE, print(all));
  console.log(`Wykonawcy na liście: ${now} (nowych: ${now - before})`);
}
