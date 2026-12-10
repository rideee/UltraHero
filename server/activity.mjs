// Dziennik zdarzeń do wglądu administratora (autor 2026-12-10): logowania, nowe profile, wylogowania,
// starty utworów i działania administratora, z czasem. Bez limitu (autor 2026-12-10): każde zdarzenie to jedna
// linia JSON dopisana na koniec pliku miesiąca `DATA_DIR/logs/RRRR-MM.jsonl` (czas UTC), więc zapis nie
// przepisuje całości i nic nie znika. W pamięci tylko liczba wpisów na miesiąc; strona (najnowsze najpierw)
// czyta tylko pliki, które obejmuje.
// SPDX-License-Identifier: GPL-3.0-or-later
import { mkdirSync, readdirSync, readFileSync, renameSync } from 'node:fs';
import { appendFile, readFile } from 'node:fs/promises';
import { join } from 'node:path';

export const PAGE_SIZE = 50;
const MONTH_FILE = /^(\d{4}-\d{2})\.jsonl$/;

const monthOf = (ms) => new Date(ms).toISOString().slice(0, 7);
const parseLines = (text) =>
  text
    .split('\n')
    .filter(Boolean)
    .map((l) => {
      try {
        return JSON.parse(l);
      } catch {
        return null; // urwana linia (np. awaria przy zapisie)
      }
    })
    .filter(Boolean);

export class ActivityLog {
  constructor(dataDir) {
    this.dir = join(dataDir, 'logs');
    mkdirSync(this.dir, { recursive: true });
    /** miesiąc → liczba wpisów */
    this.counts = new Map();
    for (const f of readdirSync(this.dir)) {
      const m = MONTH_FILE.exec(f);
      if (m) this.counts.set(m[1], parseLines(readFileSync(join(this.dir, f), 'utf8')).length);
    }
    this.queue = Promise.resolve();
    this.migrateOld(join(dataDir, 'ultrahero-log.json'));
  }

  /** Wersja 0.2.4 trzymała 1000 wpisów w jednym pliku: przenosimy je do plików miesięcy. */
  migrateOld(file) {
    let old;
    try {
      old = JSON.parse(readFileSync(file, 'utf8'));
    } catch {
      return;
    }
    for (const e of Array.isArray(old?.entries) ? old.entries : []) if (typeof e?.t === 'number') this.write(e);
    try {
      renameSync(file, `${file}.migrated`);
    } catch {
      /* zostaje; przy kolejnym starcie wpisy byłyby podwójne, ale to tylko dziennik */
    }
  }

  write(entry) {
    const month = monthOf(entry.t);
    this.counts.set(month, (this.counts.get(month) ?? 0) + 1);
    const line = JSON.stringify(entry) + '\n';
    this.queue = this.queue.then(() => appendFile(join(this.dir, `${month}.jsonl`), line)).catch(() => undefined);
  }

  /** Dopisuje zdarzenie z czasem serwera (ms). `now` tylko do testów. */
  add(entry, now = Date.now()) {
    this.write({ t: now, ...entry });
  }

  get total() {
    let n = 0;
    for (const c of this.counts.values()) n += c;
    return n;
  }

  /** Czeka, aż wszystkie dopisania trafią na dysk. */
  flush() {
    return this.queue;
  }

  /** Strona `page` (od 0), najnowsze najpierw. */
  async page(page = 0, size = PAGE_SIZE) {
    await this.flush();
    const total = this.total;
    const pages = Math.max(1, Math.ceil(total / size));
    const p = Math.min(Math.max(0, Math.floor(page) || 0), pages - 1);
    const from = p * size; // ile najnowszych pominąć
    const entries = [];
    let skipped = 0;
    for (const month of [...this.counts.keys()].sort().reverse()) {
      const n = this.counts.get(month);
      if (skipped + n <= from) {
        skipped += n;
        continue;
      }
      const lines = parseLines(await readFile(join(this.dir, `${month}.jsonl`), 'utf8').catch(() => '')).reverse();
      const start = Math.max(0, from - skipped);
      entries.push(...lines.slice(start, start + size - entries.length));
      skipped += n;
      if (entries.length >= size) break;
    }
    return { entries, page: p, pages, total, size };
  }
}
