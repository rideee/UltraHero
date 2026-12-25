// Status w Discordzie (autor 2026-12-25, 0.6.20): tylko w aplikacji, domyślnie wyłączony. Rozmowa z programem Discord na tym
// samym komputerze, przez jego lokalne gniazdo; gra nic nie wysyła do internetu. Wymaga numeru aplikacji z Discorda.
// SPDX-License-Identifier: GPL-3.0-or-later
import { randomUUID } from 'node:crypto';
import { connect } from 'node:net';
import { join } from 'node:path';

/** Numer aplikacji „Ultra Hero” w portalu Discorda; pusty = opcji nie ma w ustawieniach. */
export const DISCORD_APP = '';

export function frame(op, data) {
  const body = Buffer.from(JSON.stringify(data));
  const head = Buffer.alloc(8);
  head.writeInt32LE(op, 0);
  head.writeInt32LE(body.length, 4);
  return Buffer.concat([head, body]);
}

const text = (s) => String(s ?? '').slice(0, 120).padEnd(2, ' ');
/** Co pokazać: tytuł, wykonawca i koniec utworu; null = czyści status. */
export function activity(song, now = Date.now()) {
  if (!song) return null;
  const left = Number(song.leftMs);
  return { details: text(song.title), state: text(song.artist), ...(left > 0 && left < 36e5 ? { timestamps: { start: now, end: Math.round(now + left) } } : {}), assets: { large_image: 'logo', large_text: 'Ultra Hero' } };
}

const pipes = () => Array.from({ length: 4 }, (_, i) => (process.platform === 'win32' ? `\\\\?\\pipe\\discord-ipc-${i}` : join(process.env.XDG_RUNTIME_DIR ?? process.env.TMPDIR ?? '/tmp', `discord-ipc-${i}`)));

export class DiscordStatus {
  constructor(app = DISCORD_APP, paths = pipes()) {
    this.app = app;
    this.paths = paths;
    this.socket = null;
    this.ready = false;
    this.want = null;
    this.retryAt = 0;
  }

  /** `song` = { title, artist, leftMs } albo null. */
  set(song) {
    if (!this.app) return;
    this.want = song;
    if (this.ready) return this.send();
    if (song && !this.socket && Date.now() >= this.retryAt) this.open(0);
  }

  open(i) {
    if (i >= this.paths.length) {
      // Discord nie działa: następna próba najwcześniej za pół minuty.
      this.retryAt = Date.now() + 30000;
      this.socket = null;
      return;
    }
    let linked = false;
    const s = (this.socket = connect(this.paths[i]));
    s.on('connect', () => {
      linked = true;
      s.write(frame(0, { v: 1, client_id: this.app }));
    });
    s.on('data', (d) => {
      if (this.ready || !d.includes('READY')) return;
      this.ready = true;
      this.send();
    });
    s.on('error', () => undefined);
    s.on('close', () => {
      this.ready = false;
      this.socket = null;
      if (!linked) this.open(i + 1);
    });
  }

  send() {
    this.socket?.write(frame(1, { cmd: 'SET_ACTIVITY', args: { pid: process.pid, activity: activity(this.want) }, nonce: randomUUID() }));
  }

  close() {
    this.want = null;
    this.socket?.destroy();
  }
}
