// Zdarzenia na żywo z serwera (autor 2026-12-10): powiadomienie, gdy ktoś inny się zaloguje albo zacznie
// grać utwór. Serwer rozsyła je przez Server-Sent Events (`/api/live`); własnych zdarzeń nie dostajemy.
// SPDX-License-Identifier: GPL-3.0-or-later
import { symbol, trophy, note } from './ui/symbol';
import { t } from './i18n';
import { esc, nickHtml } from './ui/screens';
import type { Room } from './ui/roomScreen';

/** Id tej karty przeglądarki: serwer nie odsyła nam naszych własnych zdarzeń. */
export const LIVE_CLIENT = Array.from({ length: 16 }, () => Math.floor(Math.random() * 36).toString(36)).join('');

export type LiveEvent =
  | { type: 'login'; nick: string; created?: boolean }
  | { type: 'play'; nicks: string[]; title: string; artist: string; mode: 'solo' | 'versus' | 'coop' }
  /** Własne (0.4.43): zdobyte osiągnięcie i awans na poziom; pokazywane zawsze, także przy wyłączonych powiadomieniach. */
  | { type: 'achievement'; nick: string; id: string }
  | { type: 'level'; nick: string; level: number }
  /** Podłączony pad albo gitara (0.6.8). */
  | { type: 'pad'; name: string; guitar: boolean };

const SHOW_MS = 5500;
const MAX_PENDING_SOCIAL = 3;

const personIcon = symbol('lv-icon','<circle cx="12" cy="7" r="5"/><path d="M3 22v-2a9 6 0 0 1 18 0v2"/>');
const cupIcon = symbol('lv-icon',trophy);
const upIcon = symbol('lv-icon','<path d="m3 13 9-9 9 9M3 21l9-9 9 9"/>');
const noteIcon = symbol('lv-icon',note);
const padIcon = symbol('lv-icon','<path d="M9 3v6M15 3v6M6 9h12v3a6 6 0 0 1-12 0zM12 18v4"/>');

/** Miejsce na nicki w gotowym zdaniu: nick ma własny HTML (kolor ze sklepu), reszta idzie przez `esc`. */
const MARK = '\u0001';
const withNicks = (text: string, nicks: string[]): string => text.split(MARK).map(esc).join(nicks.map(nickHtml).join(', '));

export class LiveFeed {
  private readonly el: HTMLDivElement;
  private source: EventSource | null = null;

  /** `enabled` czytane przy każdym zdarzeniu (przełącznik w ustawieniach działa od razu). */
  constructor(parent: HTMLElement, private readonly enabled: () => boolean) {
    this.el = document.createElement('div');
    this.el.className = 'live-feed';
    this.el.setAttribute('role', 'status');
    parent.appendChild(this.el);
  }

  /** Dymek w próbie napisów przed utworem: pierwszy w trakcie grania zatrzymywał obraz na 30 ms (0.6.10). */
  rehearse(host: HTMLElement): void {
    const feed = this.el.cloneNode(false) as HTMLElement;
    feed.innerHTML = `<div class="live-bubble" data-kind="play">${noteIcon}<div class="lv-text">Ultra Hero <span class="lv-mode">(1)</span><div class="lv-song">Ultra</div></div></div>`;
    host.append(feed);
  }

  /** Zdarzenia pokoju do grania na żywo (0.6.23). */
  onRoom: ((e: { type: 'room'; room: Room | null } | { type: 'roomScore'; nick: string; score: number; combo: number; stars: number }) => void) | null = null;

  start(): void {
    if (this.source || typeof EventSource === 'undefined') return;
    this.source = new EventSource(`/api/live?c=${LIVE_CLIENT}`);
    this.source.onmessage = (e) => {
      try {
        const ev = JSON.parse(e.data);
        if (ev.type === 'room' || ev.type === 'roomScore') this.onRoom?.(ev);
        else this.show(ev as LiveEvent);
      } catch {
        /* nieznane zdarzenie */
      }
    };
  }

  place(position: 'scores' | 'menu' | 'solo' | 'multi'): void {
    if (this.el.dataset.place !== position) this.el.dataset.place = position;
  }

  /** Token gracza, który zgłosił bieżący utwór (do zgłoszenia końca gry). */
  private playingToken: string | null = null;

  /** Zgłasza serwerowi, że ten gracz (token profilu) zaczyna utwór; `detail` trafia do „Teraz gra” na /stats. */
  announcePlay(
    token: string,
    title: string,
    artist: string,
    mode: 'solo' | 'versus' | 'coop',
    others: string[] = [],
    detail: { part?: string; difficulty?: string; lengthMs?: number } = {},
  ): void {
    this.playingToken = token;
    void fetch('/api/live/play', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({ title, artist, mode, others, ...detail, client: LIVE_CLIENT }),
    }).catch(() => undefined);
  }

  /** Koniec gry (wyniki, wyjście do menu); `beacon` przy zamykaniu karty. */
  announceStop(beacon = false): void {
    const token = this.playingToken;
    if (!token) return;
    this.playingToken = null;
    if (beacon) navigator.sendBeacon?.('/api/live/stop', new Blob([JSON.stringify({ token })], { type: 'application/json' }));
    else void fetch('/api/live/stop', { method: 'POST', headers: { Authorization: `Bearer ${token}` } }).catch(() => undefined);
  }

  /** Własne osiągnięcia i awanse czekają na miejsce (0.4.69: przy kilku naraz najstarsze znikały niezauważone). */
  private waiting: LiveEvent[] = [];

  private social: LiveEvent[] = [];

  show(ev: LiveEvent): void {
    const own = ev.type === 'achievement' || ev.type === 'level' || ev.type === 'pad';
    if (!own && !this.enabled()) return;
    if (this.el.firstElementChild) {
      if (own) this.waiting.push(ev);
      else {
        this.social.push(ev);
        if (this.social.length > MAX_PENDING_SOCIAL) this.social.shift();
      }
      return;
    }
    const b = document.createElement('div');
    b.className = 'live-bubble';
    b.dataset.kind = ev.type;
    if (ev.type === 'achievement') {
      b.innerHTML = `${cupIcon}<div class="lv-text">${ev.nick ? `${nickHtml(ev.nick)}: ` : ''}${esc(t('ach.got'))}<div class="lv-song">${esc(t(`ach.${ev.id}` as never))}</div></div>`;
    } else if (ev.type === 'level') {
      b.innerHTML = `${upIcon}<div class="lv-text">${esc(t(ev.nick ? 'ach.levelUp' : 'ach.levelUpMe', { nick: ev.nick, level: ev.level }))}</div>`;
    } else if (ev.type === 'pad') {
      b.innerHTML = `${padIcon}<div class="lv-text">${esc(t(ev.guitar ? 'pad.newGuitar' : 'pad.new', { name: ev.name }))}</div>`;
    } else if (ev.type === 'login') {
      b.innerHTML = `${personIcon}<div class="lv-text">${withNicks(t(ev.created ? 'live.created' : 'live.login', { nick: MARK }), [ev.nick])}</div>`;
    } else if (ev.type === 'play') {
      const head = withNicks(t(ev.nicks.length > 1 ? 'live.playMany' : 'live.play', { nicks: MARK }), ev.nicks);
      const mode = ev.mode === 'solo' ? '' : ` <span class="lv-mode">(${esc(t(ev.mode === 'coop' ? 'live.coop' : 'live.versus'))})</span>`;
      const song = ev.artist ? `${ev.title} – ${ev.artist}` : ev.title;
      b.innerHTML = `${noteIcon}<div class="lv-text">${head}${mode}<div class="lv-song">${esc(song)}</div></div>`;
    } else return;
    this.el.append(b);
    window.setTimeout(() => {
      b.classList.add('out');
      window.setTimeout(() => {
        b.remove();
        if (!this.enabled()) this.social.length = 0;
        const next = this.waiting.shift() ?? this.social.shift();
        if (next) this.show(next);
      }, 250);
    }, own ? SHOW_MS : 3500);
  }
}
