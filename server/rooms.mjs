// Pokoje do grania na żywo (0.6.23): 2–4 osoby, każda przy swoim komputerze, ten sam utwór, wyniki na bieżąco.
// Serwer przesyła tylko stan pokoju i liczby z wyniku; muzyka i nuty idą z biblioteki każdego gracza. Nic nie trafia do bazy.
// SPDX-License-Identifier: GPL-3.0-or-later
import { randomInt } from 'node:crypto';

export const ROOM_MAX = 4;
/** Tyle czekamy na wolniejsze wczytywanie, potem grają ci, którzy są gotowi. */
const LOAD_MS = 40e3;
/** Zerwane połączenie: tyle ma karta na powrót, zanim gracz wypadnie z pokoju. */
const GONE_MS = 15e3;
const LETTERS = 'ABCDEFGHJKLMNPRSTUWXYZ';

const text = (v, max) => typeof v === 'string' && v.length > 0 && v.length <= max;
const int = (v, max) => (Number.isFinite(v) && v >= 0 ? Math.min(max, Math.floor(v)) : 0);

export class Rooms {
  /** `send(klient, zdarzenie)` wysyła na kanał jednej karty gry; `online(klient)` = karta ma otwarty kanał. */
  constructor(send, online, times = {}) {
    this.send = send;
    this.online = online;
    this.loadMs = times.load ?? LOAD_MS;
    this.goneMs = times.gone ?? GONE_MS;
    this.rooms = new Map();
    this.timer = null;
  }
  roomOf(pid) {
    for (const r of this.rooms.values()) if (r.players.some((p) => p.pid === pid)) return r;
    return null;
  }
  view(r) {
    return { code: r.code, host: r.players[0].nick, phase: r.phase, song: r.song, rules: r.rules, players: r.players.map(({ pid, client, seen, ...p }) => p), last: r.last };
  }
  list() {
    return [...this.rooms.values()].map((r) => ({ code: r.code, host: r.players[0].nick, players: r.players.length, max: ROOM_MAX, playing: r.phase !== 'lobby', song: r.song && { title: r.song.title, artist: r.song.artist } }));
  }
  tell(r) {
    const event = { type: 'room', room: this.view(r) };
    for (const p of r.players) this.send(p.client, event);
  }
  /** Otwarty kanał karty (także po zerwaniu): od razu aktualny stan pokoju. */
  opened(client) {
    for (const r of this.rooms.values()) if (r.players.some((p) => p.client === client)) this.send(client, { type: 'room', room: this.view(r) });
  }
  leave(pid, tellSelf = true) {
    const r = this.roomOf(pid);
    if (!r) return;
    const at = r.players.findIndex((p) => p.pid === pid);
    const [gone] = r.players.splice(at, 1);
    if (tellSelf) this.send(gone.client, { type: 'room', room: null });
    if (!r.players.length) {
      this.rooms.delete(r.code);
      if (!this.rooms.size) this.stop();
      return;
    }
    this.advance(r);
    this.tell(r);
  }
  /** Przejścia, które zależą od wszystkich: start po wczytaniu i koniec, gdy każdy skończył. */
  advance(r) {
    const now = Date.now();
    if (r.phase === 'loading') {
      if (r.players.every((p) => p.loaded || p.done) || now > r.until) {
        // Kto się nie wczytał, nie wstrzymuje reszty.
        for (const p of r.players) if (!p.loaded && !p.done) p.done = { score: 0, stars: 0, accuracy: 0, failed: true };
        r.phase = 'playing';
      }
    }
    if (r.phase === 'playing' && r.players.every((p) => p.done)) {
      r.last = { song: r.song, players: r.players.map((p) => ({ nick: p.nick, difficulty: p.difficulty, ...p.done })).sort((a, b) => b.score - a.score) };
      r.phase = 'lobby';
      for (const p of r.players) Object.assign(p, { ready: false, loaded: false, done: null, live: null });
    }
  }
  tick() {
    const now = Date.now();
    for (const r of [...this.rooms.values()]) {
      for (const p of [...r.players]) {
        if (this.online(p.client)) p.seen = now;
        else if (now - p.seen > this.goneMs) this.leave(p.pid);
      }
      if (this.rooms.has(r.code) && r.phase === 'loading' && now > r.until) this.advance(r), this.tell(r);
    }
  }
  start() {
    this.timer ??= setInterval(() => this.tick(), Math.min(2000, this.goneMs / 2, this.loadMs / 2));
    this.timer.unref?.();
  }
  stop() {
    clearInterval(this.timer);
    this.timer = null;
  }
  player(who, client) {
    return { pid: who.id, client, seen: Date.now(), nick: who.nick, instrument: 'guitar', difficulty: 'medium', ready: false, loaded: false, done: null, live: null };
  }
  /** Wykonuje prośbę gracza; zwraca stan pokoju albo { error }. */
  act(who, client, b) {
    if (b.action === 'create' || b.action === 'join') {
      const old = this.roomOf(who.id);
      if (b.action === 'join' && old && old.code === b.code) {
        old.players.find((p) => p.pid === who.id).client = client;
        return { room: this.view(old) };
      }
      let r;
      if (b.action === 'join') {
        r = this.rooms.get(String(b.code ?? '').toUpperCase());
        if (!r) return { error: 'none' };
        if (r.players.length >= ROOM_MAX) return { error: 'full' };
        if (r.phase !== 'lobby') return { error: 'busy' };
      } else if (this.rooms.size >= 200) return { error: 'busy' };
      this.leave(who.id, false);
      if (!r) {
        let code;
        do code = Array.from({ length: 4 }, () => LETTERS[randomInt(LETTERS.length)]).join('');
        while (this.rooms.has(code));
        r = { code, phase: 'lobby', song: null, rules: b.rules === 'simple' ? 'simple' : 'classic', players: [], last: null, until: 0 };
        this.rooms.set(code, r);
      }
      r.players.push(this.player(who, client));
      this.start();
      this.tell(r);
      return { room: this.view(r) };
    }
    const r = this.roomOf(who.id);
    if (!r) return { error: 'none' };
    const me = r.players.find((p) => p.pid === who.id);
    const host = r.players[0] === me;
    if (b.action === 'leave') return this.leave(who.id), { room: null };
    if (b.action === 'score') {
      if (r.phase !== 'playing' || me.done) return { ok: true };
      me.live = { score: int(b.score, 1e8), combo: int(b.combo, 1e5), stars: int(b.stars, 5) };
      const event = { type: 'roomScore', nick: me.nick, ...me.live };
      for (const p of r.players) if (p !== me) this.send(p.client, event);
      return { ok: true };
    }
    if (b.action === 'song' || b.action === 'rules' || b.action === 'start') {
      if (!host || r.phase !== 'lobby') return { error: 'state' };
      if (b.action === 'song') {
        if (!text(b.song?.id, 600) || !text(b.song?.title, 300) || typeof b.song.artist !== 'string' || b.song.artist.length > 300) return { error: 'song' };
        r.song = { id: b.song.id, title: b.song.title, artist: b.song.artist };
        for (const p of r.players) p.ready = false;
      } else if (b.action === 'rules') r.rules = b.rules === 'simple' ? 'simple' : 'classic';
      else {
        if (!r.song || r.players.length < 2 || r.players.some((p) => p !== me && !p.ready)) return { error: 'state' };
        r.phase = 'loading';
        r.until = Date.now() + this.loadMs;
        for (const p of r.players) Object.assign(p, { loaded: false, done: null, live: null });
      }
    } else if (b.action === 'set') {
      if (r.phase !== 'lobby') return { error: 'state' };
      if (['guitar', 'bass', 'rhythm', 'coop', 'keys'].includes(b.instrument)) me.instrument = b.instrument;
      if (['easy', 'medium', 'hard', 'expert'].includes(b.difficulty)) me.difficulty = b.difficulty;
      if (typeof b.ready === 'boolean') me.ready = b.ready && !!r.song;
    } else if (b.action === 'loaded') {
      if (r.phase === 'loading') me.loaded = true;
    } else if (b.action === 'done') {
      if (r.phase === 'lobby') return { room: this.view(r) };
      me.done = { score: int(b.score, 1e8), stars: int(b.stars, 5), accuracy: Number.isFinite(b.accuracy) ? Math.max(0, Math.min(1, b.accuracy)) : 0, ...(b.failed === true ? { failed: true } : {}) };
    } else return { error: 'action' };
    this.advance(r);
    this.tell(r);
    return { room: this.view(r) };
  }
}
