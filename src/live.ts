// Zdarzenia na żywo z serwera (autor 2026-12-10): dymek po lewej, gdy ktoś inny się zaloguje albo zacznie
// grać utwór. Serwer rozsyła je przez Server-Sent Events (`/api/live`); własnych zdarzeń nie dostajemy.
// SPDX-License-Identifier: GPL-3.0-or-later
import { t } from './i18n';
import { esc, nickHtml } from './ui/screens';

/** Id tej karty przeglądarki: serwer nie odsyła nam naszych własnych zdarzeń. */
export const LIVE_CLIENT = Array.from({ length: 16 }, () => Math.floor(Math.random() * 36).toString(36)).join('');

export type LiveEvent =
  | { type: 'login'; nick: string; created?: boolean }
  | { type: 'play'; nicks: string[]; title: string; artist: string; mode: 'solo' | 'versus' | 'coop' }
  /** Własne (0.4.43): zdobyte osiągnięcie i awans na poziom; pokazywane zawsze, także przy wyłączonych powiadomieniach. */
  | { type: 'achievement'; nick: string; id: string }
  | { type: 'level'; nick: string; level: number };

const SHOW_MS = 5500;
const MAX_BUBBLES = 4;

// Pikselowe ikonki 8×8 (jak robot w icons.ts): ludzik i nuta.
const px = (rows: string[], color: string) =>
  `<svg class="lv-icon" viewBox="0 0 8 8" shape-rendering="crispEdges">${rows
    .flatMap((r, y) => [...r].map((c, x) => (c === '#' ? `<rect x="${x}" y="${y}" width="1" height="1" fill="${color}"/>` : '')))
    .join('')}</svg>`;
const personIcon = px(['..###...', '..###...', '..###...', '...#....', '.#####..', '#.###.#.', '..#.#...', '.##.##..'], '#7CF27A');
const cupIcon = px(['.######.', '#.####.#', '#.####.#', '.######.', '..####..', '...##...', '..####..', '.######.'], '#FFD23F');
const upIcon = px(['...##...', '..####..', '.######.', '########', '..####..', '..####..', '..####..', '..####..'], '#7FE0FF');
const noteIcon = px(['...####.', '...#..#.', '...#..#.', '...#..#.', '...#..#.', '.###.##.', '####.##.', '.##.....'], '#FFB13B');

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
    parent.appendChild(this.el);
  }

  start(): void {
    if (this.source || typeof EventSource === 'undefined') return;
    this.source = new EventSource(`/api/live?c=${LIVE_CLIENT}`);
    this.source.onmessage = (e) => {
      try {
        this.show(JSON.parse(e.data) as LiveEvent);
      } catch {
        /* nieznane zdarzenie */
      }
    };
  }

  /**
   * W grze wieloosobowej dymki zasłaniałyby tor gracza po lewej: wtedy są małe, w samym rogu
   * (autor 2026-12-10: gdy nic nie zasłaniają, zwykłe także w grze).
   */
  setCompact(on: boolean): void {
    this.el.classList.toggle('compact', on);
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

  show(ev: LiveEvent): void {
    const own = ev.type === 'achievement' || ev.type === 'level';
    if (!own && !this.enabled()) return;
    if (this.el.querySelectorAll('.lv-own').length >= MAX_BUBBLES) {
      if (own) this.waiting.push(ev);
      return;
    }
    const b = document.createElement('div');
    b.className = own ? 'live-bubble lv-own' : 'live-bubble';
    if (ev.type === 'achievement') {
      b.innerHTML = `${cupIcon}<div class="lv-text">${ev.nick ? `${nickHtml(ev.nick)}: ` : ''}${esc(t('ach.got'))}<div class="lv-song">${esc(t(`ach.${ev.id}` as never))}</div></div>`;
    } else if (ev.type === 'level') {
      b.innerHTML = `${upIcon}<div class="lv-text">${esc(t(ev.nick ? 'ach.levelUp' : 'ach.levelUpMe', { nick: ev.nick, level: ev.level }))}</div>`;
    } else if (ev.type === 'login') {
      b.innerHTML = `${personIcon}<div class="lv-text">${withNicks(t(ev.created ? 'live.created' : 'live.login', { nick: MARK }), [ev.nick])}</div>`;
    } else if (ev.type === 'play') {
      const head = withNicks(t(ev.nicks.length > 1 ? 'live.playMany' : 'live.play', { nicks: MARK }), ev.nicks);
      const mode = ev.mode === 'solo' ? '' : ` <span class="lv-mode">(${esc(t(ev.mode === 'coop' ? 'live.coop' : 'live.versus'))})</span>`;
      const song = ev.artist ? `${ev.title} – ${ev.artist}` : ev.title;
      b.innerHTML = `${noteIcon}<div class="lv-text">${head}${mode}<div class="lv-song">${esc(song)}</div></div>`;
    } else return;
    this.el.prepend(b);
    while (this.el.children.length > MAX_BUBBLES) {
      const others = this.el.querySelectorAll('.live-bubble:not(.lv-own)');
      (others[others.length - 1] ?? this.el.lastElementChild)?.remove();
    }
    window.setTimeout(() => {
      b.classList.add('out');
      window.setTimeout(() => {
        b.remove();
        const next = this.waiting.shift();
        if (next) this.show(next);
      }, 400);
    }, SHOW_MS);
  }
}
