// Granie na żywo przez serwer (0.6.23): lista pokoi, pokój i pasek wyników w trakcie utworu.
// SPDX-License-Identifier: GPL-3.0-or-later
import type { RulesetId } from '../game/ruleset';
import { t, type TKey } from '../i18n';
import type { Difficulty, Instrument } from '../formats/model';
import { esc, formatScore, nickHtml, Screen, starsHtml, type Nav } from './screens';

export interface RoomDone {
  score: number;
  stars: number;
  accuracy: number;
  failed?: boolean;
}
export interface RoomPlayer {
  nick: string;
  instrument: Instrument;
  difficulty: Difficulty;
  ready: boolean;
  loaded: boolean;
  done: RoomDone | null;
  live: { score: number; combo: number; stars: number } | null;
}
export interface Room {
  code: string;
  host: string;
  phase: 'lobby' | 'loading' | 'playing';
  song: { id: string; title: string; artist: string } | null;
  rules: RulesetId;
  players: RoomPlayer[];
  last: { song: { title: string; artist: string }; players: ({ nick: string; difficulty: Difficulty } & RoomDone)[] } | null;
}
export interface RoomSummary {
  code: string;
  host: string;
  players: number;
  max: number;
  playing: boolean;
  song: { title: string; artist: string } | null;
}

export interface RoomRow {
  label: string;
  value?: string;
  main?: boolean;
  off?: boolean;
  run(): void;
  step?(st: number): void;
}
export interface RoomActions {
  sfx(kind: 'move' | 'confirm' | 'back' | 'error'): void;
  /** Wiersze pod listą graczy; w liście pokoi budujemy je tutaj. */
  rows(room: Room): RoomRow[];
  create(): void;
  join(code: string): void;
  typeCode(): void;
  back(): void;
  me(): string;
}

export class RoomScreen extends Screen {
  room: Room | null = null;
  list: RoomSummary[] | null = null;
  note = '';
  private sel = 0;

  constructor(parent: HTMLElement, private readonly actions: RoomActions) {
    super(parent, 'rooms');
    this.el.addEventListener('click', (e) => {
      const row = (e.target as HTMLElement).closest<HTMLElement>('[data-row]');
      if (!row) return;
      this.sel = Number(row.dataset.row);
      this.nav('confirm');
    });
  }

  private rows(): RoomRow[] {
    if (this.room) return this.actions.rows(this.room);
    return [
      { label: t('room.create'), main: true, run: () => this.actions.create() },
      { label: t('room.code'), run: () => this.actions.typeCode() },
      ...(this.list ?? []).map((r) => ({
        label: t('room.of', { nick: r.host }),
        value: `${r.players} / ${r.max} · ${r.playing ? t('room.playing') : r.song ? r.song.title : t('room.waiting')}`,
        off: r.playing || r.players >= r.max,
        run: () => this.actions.join(r.code),
      })),
    ];
  }

  set(room: Room | null): void {
    if (!room !== !this.room) this.sel = 0;
    this.room = room;
    if (this.isOpen) this.render();
  }

  nav(n: Nav): void {
    const rows = this.rows();
    if (n === 'up' || n === 'down') {
      this.sel = (this.sel + (n === 'up' ? -1 : 1) + rows.length) % rows.length;
      this.actions.sfx('move');
      return this.render();
    }
    if (n === 'back') return this.actions.back();
    const row = rows[this.sel];
    if (!row) return;
    if (n === 'left' || n === 'right') {
      if (!row.step || row.off) return;
      this.actions.sfx('move');
      row.step(n === 'left' ? -1 : 1);
    } else if (n === 'confirm') {
      if (row.off) return this.actions.sfx('error');
      row.run();
    } else return;
    if (this.isOpen) this.render();
  }

  render(): void {
    const rows = this.rows();
    this.sel = Math.min(this.sel, rows.length - 1);
    const r = this.room;
    const players = r
      ? `<div class="rm-players">${r.players
          .map((p) => {
            const state = r.phase === 'loading' ? (p.loaded ? 'ready' : 'loading') : r.phase === 'playing' ? (p.done ? 'done' : 'playing') : p.nick === r.host ? 'host' : p.ready ? 'ready' : 'notReady';
            return `<div class="rm-p${p.nick === this.actions.me() ? ' me' : ''}"><b>${nickHtml(p.nick)}</b><span>${esc(t(`inst.${p.instrument}` as TKey))} · ${esc(t(`diff.${p.difficulty}` as TKey))}</span><i class="${state}">${esc(t(`room.${state}` as TKey))}</i></div>`;
          })
          .join('')}${r.players.length < 2 ? `<div class="rm-wait">${esc(t('room.share', { code: r.code }))}</div>` : ''}</div>`
      : `<div class="rm-wait">${esc(t(this.list ? (this.list.length ? 'room.pick' : 'room.none') : 'room.load'))}</div>`;
    const last = r?.last
      ? `<div class="rm-last"><b>${esc(t('room.last', { title: r.last.song.title }))}</b>${r.last.players.map((p, i) => `<div><em>${p.failed ? '–' : i + 1}</em><span>${nickHtml(p.nick)}</span><small>${esc(t(`diff.${p.difficulty}` as TKey))}</small>${starsHtml(p.stars, 5)}<small>${Math.round(p.accuracy * 100)}%</small><strong>${formatScore(p.score)}</strong></div>`).join('')}</div>`
      : '';
    this.el.innerHTML =
      `<div class="hx-frame rm-frame"><div class="hx-title">${esc(r ? t('room.title', { code: r.code }) : t('room.head'))}</div>${players}` +
      `<div class="rm-rows">${rows.map((x, i) => `<div class="rm-row${i === this.sel ? ' sel' : ''}${x.main ? ' main' : ''}${x.off ? ' off' : ''}" data-row="${i}"><span>${esc(x.label)}</span>${x.value !== undefined ? `<b>${esc(x.value)}</b>` : ''}</div>`).join('')}</div>` +
      `${this.note ? `<div class="rm-note">${esc(this.note)}</div>` : ''}${last}</div><div class="screen-hint"><span>${esc(t(r ? 'room.hintIn' : 'room.hint'))}</span></div>`;
  }
}

/** Wyniki wszystkich obok toru; zmienia tylko teksty i kolejność, najwyżej kilka razy na sekundę. */
export class RoomBoard {
  readonly el = document.createElement('div');
  private rows = new Map<string, { row: HTMLElement; score: HTMLElement; combo: HTMLElement; text: string }>();
  private next = 0;

  constructor(parent: HTMLElement) {
    this.el.className = 'room-board';
    this.el.hidden = true;
    parent.appendChild(this.el);
  }
  /** Wiersze powstają przed utworem. */
  start(nicks: string[], me: string): void {
    this.rows.clear();
    this.el.replaceChildren(
      ...nicks.map((nick, i) => {
        const row = document.createElement('div');
        row.className = nick === me ? 'me' : '';
        row.innerHTML = `<b>${nickHtml(nick)}</b><i>0</i><strong>0</strong>`;
        row.style.transform = `translateY(${i * 100}%)`;
        this.rows.set(nick, { row, score: row.querySelector('strong')!, combo: row.querySelector('i')!, text: '' });
        return row;
      }),
    );
    this.el.hidden = false;
  }
  update(now: number, players: { nick: string; score: number; combo: number; out: boolean }[]): void {
    if (now < this.next) return;
    this.next = now + 250;
    [...players].sort((a, b) => b.score - a.score).forEach((p, i) => {
      const r = this.rows.get(p.nick);
      const text = `${i}|${p.score}|${p.combo}|${p.out}`;
      if (!r || r.text === text) return;
      r.text = text;
      r.score.textContent = formatScore(p.score);
      r.combo.textContent = p.out ? '✔' : `${p.combo}`;
      r.row.style.transform = `translateY(${i * 100}%)`;
    });
  }
  stop(): void {
    this.el.hidden = true;
  }
}
