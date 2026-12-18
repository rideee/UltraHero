/**
 * Pomiar czasu gry (autor 2026-12-18, 0.4.55): liczymy tylko faktyczne granie (bez menu, pauzy, wczytywania i autoplay),
 * także utwory przegrane, przerwane i ćwiczenia. Jedno podejście = jeden zapis na gracza, wysyłany po `FIRST_SEND`
 * sekundach, potem co `SEND_EVERY` i na końcu, więc zamknięta karta albo zerwane połączenie gubi najwyżej kilkadziesiąt sekund.
 */
export type PlayKind = 'solo' | 'campaign' | 'setlist' | 'versus' | 'coop' | 'practice';
export type PlayOutcome = 'playing' | 'finished' | 'failed' | 'quit';

/** Gracz z profilem w tym podejściu. */
export interface PlayPerson {
  profileId: string;
  token: string;
  instrument: string;
  difficulty: string;
}

export interface PlayStart {
  kind: PlayKind;
  title: string;
  artist: string;
  /** Kampania, w której jest to podejście (0.4.66). */
  campaign?: string;
  players: PlayPerson[];
}

export interface PlayReport {
  id: string;
  kind: PlayKind;
  outcome: PlayOutcome;
  sec: number;
  title: string;
  artist: string;
  instrument: string;
  difficulty: string;
  campaign?: string;
}

export const FIRST_SEND = 5;
export const SEND_EVERY = 30;
/** Dłuższa przerwa między klatkami (uśpiona karta) nie jest graniem. */
const MAX_FRAME = 1;

const newId = (): string => [...crypto.getRandomValues(new Uint8Array(16))].map((b) => b.toString(16).padStart(2, '0')).join('');

export class PlayTimer {
  private run: { start: PlayStart; list: { who: PlayPerson; id: string; sec: number; sent: number }[] } | null = null;

  constructor(private send: (who: PlayPerson, r: PlayReport, closing: boolean) => Promise<void>) {}

  get kind(): PlayKind | null {
    return this.run?.start.kind ?? null;
  }

  /** Klatka faktycznego grania; pierwsza zaczyna podejście. `out` = gracz odpadł (gra wieloosobowa), jego czas stoi. */
  tick(dt: number, start: () => PlayStart, out: (profileId: string) => boolean = () => false): void {
    if (!this.run) {
      const s = start();
      this.run = { start: s, list: s.players.map((who) => ({ who, id: newId(), sec: 0, sent: 0 })) };
    }
    const add = Math.min(MAX_FRAME, Math.max(0, dt));
    for (const p of this.run.list) {
      if (out(p.who.profileId)) continue;
      p.sec += add;
      if (p.sec >= (p.sent ? p.sent + SEND_EVERY : FIRST_SEND)) void this.report(p, 'playing', false);
    }
  }

  /** Id podejścia gracza, do zapisania przy wyniku (żeby serwer nie liczył tego utworu drugi raz). */
  idOf(profileId: string): string | undefined {
    const p = this.run?.list.find((x) => x.who.profileId === profileId);
    return p && p.sec >= 1 ? p.id : undefined;
  }

  /** Koniec podejścia; bez trwającego nic nie robi. `closing` = zamykanie karty. */
  async end(outcome: PlayOutcome | ((profileId: string) => PlayOutcome), closing = false): Promise<void> {
    const run = this.run;
    if (!run) return;
    const jobs = run.list.map((p) => this.report(p, typeof outcome === 'function' ? outcome(p.who.profileId) : outcome, closing));
    this.run = null;
    await Promise.all(jobs);
  }

  private async report(p: { who: PlayPerson; id: string; sec: number; sent: number }, outcome: PlayOutcome, closing: boolean): Promise<void> {
    if (p.sec < 1) return;
    p.sent = p.sec;
    const { kind, title, artist, campaign } = this.run!.start;
    await this.send(p.who, { id: p.id, kind, outcome, sec: Math.round(p.sec), title, artist, instrument: p.who.instrument, difficulty: p.who.difficulty, ...(campaign ? { campaign } : {}) }, closing).catch(() => undefined);
  }
}
