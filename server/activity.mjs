// Dziennik zdarzeń do wglądu administratora (autor 2026-12-10): logowania, nowe profile, wylogowania,
// starty utworów i działania administratora, z czasem. Osobny plik DATA_DIR/ultrahero-log.json
// (najwyżej MAX_LOG ostatnich wpisów), zapis atomowy z krótkim opóźnieniem, żeby nie pisać przy każdym zdarzeniu.
// SPDX-License-Identifier: GPL-3.0-or-later
import { readFileSync } from 'node:fs';
import { rename, writeFile } from 'node:fs/promises';
import { join } from 'node:path';

export const MAX_LOG = 1000;

export class ActivityLog {
  constructor(dir, { delayMs = 1000 } = {}) {
    this.file = join(dir, 'ultrahero-log.json');
    this.delayMs = delayMs;
    this.entries = [];
    try {
      const saved = JSON.parse(readFileSync(this.file, 'utf8'));
      if (Array.isArray(saved?.entries)) this.entries = saved.entries.slice(-MAX_LOG);
    } catch {
      /* brak pliku albo uszkodzony: dziennik od zera */
    }
    this.timer = null;
    this.queue = Promise.resolve();
  }

  /** Dopisuje zdarzenie z czasem serwera (ms). */
  add(entry) {
    this.entries.push({ t: Date.now(), ...entry });
    if (this.entries.length > MAX_LOG) this.entries.splice(0, this.entries.length - MAX_LOG);
    if (!this.timer) {
      this.timer = setTimeout(() => {
        this.timer = null;
        void this.flush();
      }, this.delayMs);
      this.timer.unref?.();
    }
  }

  flush() {
    const json = JSON.stringify({ version: 1, entries: this.entries });
    this.queue = this.queue.then(async () => {
      const tmp = `${this.file}.tmp`;
      await writeFile(tmp, json);
      await rename(tmp, this.file);
    }).catch(() => undefined);
    return this.queue;
  }

  /** Najnowsze najpierw. */
  list(limit = 500) {
    return this.entries.slice(-limit).reverse();
  }
}
