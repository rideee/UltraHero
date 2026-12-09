import type { ScoreRecord, ScoreTable, SongScores } from './game/highScores';

/**
 * Profile graczy na serwerze gry (etap 10): nick + hasło, sesja zapamiętana na urządzeniu do wylogowania,
 * wyniki gracza na serwerze i tabela wszystkich graczy. Bez serwera (np. `npm run dev`) profile są
 * wyłączone, a wyniki zostają lokalnie jak dotąd.
 */

export interface Profile {
  id: string;
  nick: string;
}

export interface BoardRow extends ScoreRecord {
  nick: string;
}

export interface PartBoard {
  key: string;
  title: string;
  artist: string;
  instrument: string;
  difficulty: string;
  best: BoardRow[];
}

export interface AdminProfile extends Profile {
  created: number;
  parts: number;
  lastSeen: number | null;
}

/** off = brak panelu, env = hasło ze zmiennej serwera, setup = trzeba ustawić, ready = ustawione. */
export type AdminState = 'off' | 'env' | 'setup' | 'ready';

/** Błąd z kodem (tekst do pokazania wybiera gra: `profile.err.<kod>`). */
export class ProfileError extends Error {
  constructor(readonly code: string) {
    super(code);
  }
}

const SESSION_KEY = 'ultrahero.session';

export class ProfileClient {
  available = false;
  admin: AdminState = 'off';
  profile: Profile | null = null;
  /** Wyniki zalogowanego gracza (z serwera). */
  scores: ScoreTable = {};
  private token: string | null = null;
  private adminToken: string | null = null;

  /** Sprawdza, czy serwer ma profile, i przywraca zapamiętaną sesję. */
  async init(): Promise<void> {
    try {
      const info = await (await fetch('/api/info', { cache: 'no-store' })).json();
      if (info?.app !== 'ultrahero' || !info.profiles) return;
      this.available = true;
      this.admin = info.admin ?? 'off';
    } catch {
      return;
    }
    try {
      this.token = localStorage.getItem(SESSION_KEY);
    } catch {
      this.token = null;
    }
    if (!this.token) return;
    try {
      const me = await this.call<{ profile: Profile; scores: ScoreTable }>('GET', '/api/me');
      this.profile = me.profile;
      this.scores = me.scores ?? {};
    } catch (e) {
      // Wygasła albo usunięta sesja (np. administrator zmienił hasło): trzeba się zalogować.
      if ((e as ProfileError).code === 'session') this.forget();
    }
  }

  private async call<T>(method: string, path: string, body?: unknown, token = this.token): Promise<T> {
    let res: Response;
    try {
      res = await fetch(path, {
        method,
        cache: 'no-store',
        headers: { ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}), ...(token ? { Authorization: `Bearer ${token}` } : {}) },
        body: body !== undefined ? JSON.stringify(body) : undefined,
      });
    } catch {
      throw new ProfileError('network');
    }
    const data = (await res.json().catch(() => ({}))) as T & { error?: string };
    if (!res.ok) throw new ProfileError(data.error ?? `http${res.status}`);
    return data;
  }

  private remember(token: string, profile: Profile, scores: ScoreTable = {}): Profile {
    this.token = token;
    this.profile = profile;
    this.scores = scores;
    try {
      localStorage.setItem(SESSION_KEY, token);
    } catch {
      /* bez pamięci: sesja do zamknięcia karty */
    }
    return profile;
  }

  private forget(): void {
    this.token = null;
    this.profile = null;
    this.scores = {};
    try {
      localStorage.removeItem(SESSION_KEY);
    } catch {
      /* nic */
    }
  }

  async list(): Promise<Profile[]> {
    return (await this.call<{ profiles: Profile[] }>('GET', '/api/profiles')).profiles;
  }

  async create(nick: string, password: string): Promise<Profile> {
    const r = await this.call<{ token: string; profile: Profile }>('POST', '/api/profiles', { nick, password }, null);
    await this.endOldSession();
    return this.remember(r.token, r.profile);
  }

  async login(nick: string, password: string): Promise<Profile> {
    const r = await this.call<{ token: string; profile: Profile }>('POST', '/api/login', { nick, password }, null);
    await this.endOldSession();
    this.remember(r.token, r.profile);
    const me = await this.call<{ scores: ScoreTable }>('GET', '/api/me');
    this.scores = me.scores ?? {};
    return r.profile;
  }

  private async endOldSession(): Promise<void> {
    if (this.token) await this.call('POST', '/api/logout', {}).catch(() => undefined);
  }

  async logout(): Promise<void> {
    await this.endOldSession();
    this.forget();
  }

  /** Wysyła wynik zalogowanego gracza (tabela lokalna jest już zaktualizowana przez grę). */
  async submit(key: string, info: Omit<SongScores, 'scores'>, rec: ScoreRecord): Promise<void> {
    if (!this.profile) return;
    await this.call('POST', '/api/scores', { key, info, rec });
  }

  async board(key: string): Promise<BoardRow[]> {
    return (await this.call<{ board: BoardRow[] }>('GET', `/api/scores/board?key=${encodeURIComponent(key)}`)).board;
  }

  async allBoards(): Promise<PartBoard[]> {
    return (await this.call<{ parts: PartBoard[] }>('GET', '/api/scores/all')).parts;
  }

  // --- Administrator ---

  get adminLoggedIn(): boolean {
    return !!this.adminToken;
  }

  async adminLogin(password: string): Promise<void> {
    const path = this.admin === 'setup' ? '/api/admin/setup' : '/api/admin/login';
    this.adminToken = (await this.call<{ token: string }>('POST', path, { password }, null)).token;
    if (this.admin === 'setup') this.admin = 'ready';
  }

  async adminLogout(): Promise<void> {
    if (this.adminToken) await this.call('POST', '/api/admin/logout', {}, this.adminToken).catch(() => undefined);
    this.adminToken = null;
  }

  async adminList(): Promise<AdminProfile[]> {
    return (await this.call<{ profiles: AdminProfile[] }>('GET', '/api/admin/profiles', undefined, this.adminToken)).profiles;
  }

  async adminCreate(nick: string, password: string): Promise<void> {
    await this.call('POST', '/api/admin/profiles', { nick, password }, this.adminToken);
  }

  async adminDelete(id: string): Promise<void> {
    await this.call('DELETE', `/api/admin/profiles/${encodeURIComponent(id)}`, undefined, this.adminToken);
    if (this.profile?.id === id) this.forget();
  }

  async adminSetPassword(id: string, password: string): Promise<void> {
    await this.call('POST', `/api/admin/profiles/${encodeURIComponent(id)}/password`, { password }, this.adminToken);
    if (this.profile?.id === id) this.forget();
  }
}
