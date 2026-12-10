// Dziennik zdarzeń do wglądu administratora (autor 2026-12-10): logowania, nowe profile, wylogowania,
// starty utworów i działania administratora, z czasem. Bez limitu, w tabeli `events` bazy SQLite
// (`store.mjs`); strony od najnowszych.
// SPDX-License-Identifier: GPL-3.0-or-later

export const PAGE_SIZE = 50;

export class ActivityLog {
  /** @param {import('node:sqlite').DatabaseSync} db */
  constructor(db) {
    this.db = db;
    this.insert = db.prepare('INSERT INTO events (t, data) VALUES (?, ?)');
  }

  /** Dopisuje zdarzenie z czasem serwera (ms). `now` tylko do testów. */
  add(entry, now = Date.now()) {
    this.insert.run(now, JSON.stringify(entry));
  }

  get total() {
    return Number(this.db.prepare('SELECT COUNT(*) AS n FROM events').get().n);
  }

  /** Zgodność z wersją plikową (zapis jest od razu w bazie). */
  async flush() {}

  /** Strona `page` (od 0), najnowsze najpierw. */
  async page(page = 0, size = PAGE_SIZE) {
    const total = this.total;
    const pages = Math.max(1, Math.ceil(total / size));
    const p = Math.min(Math.max(0, Math.floor(page) || 0), pages - 1);
    const entries = this.db
      .prepare('SELECT t, data FROM events ORDER BY t DESC, id DESC LIMIT ? OFFSET ?')
      .all(size, p * size)
      .map((r) => ({ t: r.t, ...JSON.parse(r.data) }));
    return { entries, page: p, pages, total, size };
  }
}
