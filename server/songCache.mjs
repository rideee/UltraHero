// Pamięć utworów w aplikacji (0.6.24): duże pliki z serwera gry zostają na dysku, więc ostatnio grane utwory
// nie pobierają się drugi raz. Adres zawiera datę i rozmiar pliku (`v=`), więc podmieniony utwór to nowy wpis.
// SPDX-License-Identifier: GPL-3.0-or-later
import { createHash, randomUUID } from 'node:crypto';
import { createReadStream, createWriteStream } from 'node:fs';
import { mkdir, open, readdir, rename, rm, stat, utimes } from 'node:fs/promises';
import { join } from 'node:path';

const KEPT = ['content-type', 'content-length', 'content-range', 'accept-ranges'];

export class SongCache {
  /** `max`: ile bajtów trzymamy; `min`: mniejsze odpowiedzi (nuty, okładki, skan) nie są warte pliku. */
  constructor(dir, { max = 2 * 1024 ** 3, min = 256 * 1024 } = {}) {
    Object.assign(this, { dir, max, min });
    this.pruning = Promise.resolve();
  }

  /** Nazwa wpisu albo null, gdy to pytanie nie dotyczy pliku utworu. */
  key(req, server) {
    if (req.method !== 'GET' || !/^\/api\/songs\/file\?(.*&)?v=/.test(req.url ?? '')) return null;
    return createHash('sha256').update(`${server}\n${req.url}\n${req.headers.range ?? ''}`).digest('hex');
  }

  /** Oddaje plik z dysku; false, gdy go nie ma. */
  async serve(key, res) {
    const file = join(this.dir, key);
    let fd;
    try {
      fd = await open(file, 'r');
      const { size } = await fd.stat();
      const start = Buffer.alloc(4);
      await fd.read(start, 0, 4, 0);
      const length = start.readUInt32LE(0);
      const head = Buffer.alloc(length);
      await fd.read(head, 0, length, 4);
      const { status, headers } = JSON.parse(head.toString('utf8'));
      if (size !== 4 + length + Number(headers['content-length'])) throw new Error('niepełny plik');
      await fd.close();
      fd = null;
      const now = new Date();
      utimes(file, now, now).catch(() => undefined);
      if (res.destroyed) return true;
      res.writeHead(status, { ...headers, 'cache-control': 'no-cache' });
      const body = createReadStream(file, { start: 4 + length });
      body.on('error', () => res.destroy());
      res.on('close', () => body.destroy());
      body.pipe(res);
      return true;
    } catch {
      await fd?.close().catch(() => undefined);
      return false;
    }
  }

  /** Zapisuje odpowiedź serwera obok wysyłania jej do gry; przerwane pobieranie nie zostawia pliku. */
  keep(key, answer) {
    const length = Number(answer.headers['content-length']);
    if (![200, 206].includes(answer.statusCode) || !(length >= this.min) || length > this.max / 4) return;
    const headers = Object.fromEntries(KEPT.filter((k) => answer.headers[k]).map((k) => [k, answer.headers[k]]));
    const head = Buffer.from(JSON.stringify({ status: answer.statusCode, headers }));
    const size = Buffer.alloc(4);
    size.writeUInt32LE(head.length);
    const part = join(this.dir, `${key}.${randomUUID()}.part`);
    let got = 0;
    const parts = [size, head];
    let out = null, broken = false;
    // Folder powstaje przy pierwszym utworze; do tego czasu dane czekają w pamięci.
    mkdir(this.dir, { recursive: true }).then(() => {
      if (broken) return;
      out = createWriteStream(part);
      out.on('error', () => (broken = true, rm(part, { force: true }).catch(() => undefined)));
      for (const p of parts.splice(0)) out.write(p);
      if (done) finish();
    }, () => (broken = true));
    let done = false;
    const finish = () => out.end(async () => {
      if (broken || got !== length) return rm(part, { force: true }).catch(() => undefined);
      await rename(part, join(this.dir, key)).catch(() => rm(part, { force: true }).catch(() => undefined));
      this.pruning = this.pruning.then(() => this.prune()).catch(() => undefined);
    });
    answer.on('data', (d) => {
      got += d.length;
      if (broken) return;
      if (out) out.write(d);
      else parts.push(d);
    });
    answer.on('close', () => {
      done = true;
      if (out) finish();
    });
  }

  /** Najdawniej używane pliki ustępują, gdy jest ich za dużo; resztki przerwanych pobrań sprzed godziny też. */
  async prune() {
    const files = [];
    for (const name of await readdir(this.dir).catch(() => [])) {
      const at = join(this.dir, name);
      const s = await stat(at).catch(() => null);
      if (!s?.isFile()) continue;
      if (name.endsWith('.part')) {
        if (Date.now() - s.mtimeMs > 3600e3) await rm(at, { force: true }).catch(() => undefined);
      } else if (/^[0-9a-f]{64}$/.test(name)) files.push({ at, size: s.size, used: s.mtimeMs });
    }
    let total = files.reduce((n, f) => n + f.size, 0);
    for (const f of files.sort((a, b) => a.used - b.used)) {
      if (total <= this.max) break;
      await rm(f.at, { force: true }).catch(() => undefined);
      total -= f.size;
    }
  }
}
