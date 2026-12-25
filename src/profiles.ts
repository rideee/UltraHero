import type { Room, RoomSummary } from './ui/roomScreen';
import type { TourRule } from '../server/campaignRules.mjs';
import type { SongFilter } from './library/songFilter';
import type { RulesetId } from './game/ruleset';
import type { ShopKind, ShopState } from '../server/shop.mjs';
import { setNickLook, setNickLooks, type NickLook } from './nickLook';
import type { PlayReport } from './game/playTime';
import type { Difficulty, GigKind } from '../server/campaignRules.mjs';
import type { Progress } from '../server/progress.mjs';
import type { Ghost } from './game/ghost';
import type { PlayedSetlist, SavedSetlistInfo, SetlistItemInfo, SetlistRun } from './game/setlist';
import type { RecentPage } from './ui/screens';
import { LIVE_CLIENT } from './live';
import type { ScoreRecord, ScoreTable, SongScores, SongTeams } from './game/highScores';
import { normalizePrefs, type PlayerPrefs } from './playerPrefs';

/**
 * Profile graczy na serwerze gry (etap 10): nick + hasło, kilka profili zalogowanych naraz (lista w przeglądarce),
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

/** Wpis dziennika zdarzeń serwera (panel administratora, autor 2026-12-10). */
export interface LogEntry {
  t: number;
  type:
    | 'login'
    | 'loginFail'
    | 'created'
    | 'logout'
    | 'play'
    | 'setlist'
    | 'admin'
    | 'adminFail'
    | 'adminCreate'
    | 'adminPassword'
    | 'adminDelete'
    | 'adminScore'
    | 'adminPrefs'
    | 'adminSessions'
    | 'adminBackup'
    | 'adminSongHide'
    | 'adminSongShow'
    | 'adminUpload'
    | 'adminSongDelete'
    | 'adminSongFix'
    | 'adminSongRestore'
    | 'adminTrash'
    | 'library'
    | 'campaignStart'
    | 'campaignPlay'
    | 'campaignStage'
    | 'campaignFinish'
    | 'campaignReroll'
    | 'campaignEvent'
    | 'campaignRival'
    | 'shopBuy'
    | 'campaignDelete'
    | 'playEnd';
  nick?: string;
  nicks?: string[];
  title?: string;
  artist?: string;
  mode?: 'solo' | 'versus' | 'coop';
  /** `library`: plik w folderze utworów i opis problemu. */
  path?: string;
  message?: string;
  /** `adminScore`: usunięty wynik; `setlist`: suma punktów. */
  score?: number;
  /** `setlist` (0.4.32): nazwa, ukończone i wszystkie utwory. */
  name?: string;
  done?: number;
  total?: number;
  /** Kampania (0.4.52): etap, przedpłata sponsora, zarobek. */
  stage?: number;
  sponsor?: number;
  ultcoins?: number;
  /** `campaignEvent` / `campaignRival` (0.4.63): rodzaj, stan, wypłata. */
  kind?: string;
  state?: string;
  uc?: number;
  /** `playEnd` (0.4.55): failed / quit / practice i sekundy grania. */
  what?: string;
  count?: number;
}

/** Strona dziennika: wpisy, numer strony (od 0), liczba stron i wszystkich wpisów. */
export interface LogPage {
  entries: LogEntry[];
  page: number;
  pages: number;
  total: number;
}

/** off = brak panelu, env = hasło ze zmiennej serwera, setup = trzeba ustawić, ready = ustawione. */
export type AdminState = 'off' | 'env' | 'setup' | 'ready';

/** Błąd z kodem (tekst do pokazania wybiera gra: `profile.err.<kod>`). */
export class ProfileError extends Error {
  constructor(readonly code: string) {
    super(code);
  }
}

const SESSIONS_KEY = 'ultrahero.sessions';
const MAIN_KEY = 'ultrahero.mainProfile';
/** Stary zapis (jedna sesja), przenoszony do listy. */
const OLD_SESSION_KEY = 'ultrahero.session';

/** Statystyki trasy (0.4.66): panel w grze i zakładka Kampanie na /stats. */
export interface CampaignStats {
  earned: number;
  /** Skąd pieniądze; `rerolls` (wymiany utworów) to wydatek z konta, ujemny. */
  money: { songs: number; sponsors: number; rivals: number; gigs: number; rerolls: number };
  stars: number;
  songs: number;
  passed: number;
  score: number;
  accuracy: number | null;
  combo: number;
  fullCombos: number;
  plays: number;
  fails: number;
  seconds: number;
  /** Średni pasek publiczności 0–1; null = wyniki sprzed 0.4.66. */
  crowd: number | null;
  rivals: number;
  gigs: number;
  stages: { stars: number; songs: number; passed: number; paid: number }[];
}

/** Zalogowany na tym urządzeniu profil: token sesji, profil i jego wyniki. */
/** Utwór na trasie kampanii (0.4.52). */
export interface CampaignSongRef {
  id: string;
  title: string;
  artist: string;
}
export interface CampaignCreate {
  name: string;
  instrument: string;
  difficulty: string;
  rules: RulesetId;
  /** Zasada trasy i filtr puli (0.6.22). */
  rule?: TourRule;
  pool?: SongFilter;
  seed: number;
  stages: CampaignSongRef[][];
}
export interface CampaignSummary {
  id: string;
  name: string;
  instrument: string;
  difficulty: string;
  /** Zestaw zasad całej trasy; kampanie sprzed 0.6 = Uproszczony. */
  rules?: RulesetId;
  rule?: TourRule;
  pool?: SongFilter;
  seed: number;
  /** Liczba etapów. */
  stages: number;
  /** Bieżący (otwarty) etap, od 0. */
  stage: number;
  ultcoins: number;
  created: number;
  lastPlay: number;
  finished: number | null;
  /** Suma najlepszych gwiazdek (tylko na liście). */
  stars?: number;
}
export interface CampaignSongState extends CampaignSongRef {
  stage: number;
  pos: number;
  stars: number;
  score: number;
  accuracy: number;
  passed: boolean;
  plays: number;
  fails: number;
  paid: number;
  rival: boolean;
  last: number | null;
}
/** Zaliczony etap (0.4.58): ocena, gwiazdki i przedpłata z tej chwili; `seen` = historyjka obejrzana. */
export interface CampaignStageEvent {
  type: 'stage';
  /** Od 1. */
  stage: number;
  grade: 'great' | 'good' | 'barely';
  stars: number;
  sponsor: number;
  t: number;
  seen: boolean;
}
/** Występ po etapie `stage` (0.4.63): zdarzenie albo propozycja na koniec trasy. `lost` = przegrany zakład. */
export interface CampaignGig {
  type: 'gig';
  stage: number;
  kind: GigKind;
  state: 'offer' | 'accepted' | 'declined' | 'done' | 'lost';
  song: CampaignSongRef;
  difficulty: Difficulty;
  /** Utwór sponsora: mnożnik wypłaty. */
  mult?: number;
  /** Zakład: rywal z chwili propozycji i stawka. */
  rival?: { nick: string; score: number; table: string };
  stake?: number;
  t: number;
  paid: number;
  stars: number;
  score: number;
  plays: number;
}
/** Droga wybrana na etap `stage` (od 0): spokojny klub albo festiwal (0.6.22). */
export interface CampaignRoad {
  type: 'road';
  stage: number;
  choice: 'fest' | 'calm';
}
export type CampaignEvent = CampaignStageEvent | CampaignGig | CampaignRoad;
export const stageEvent = (c: CampaignState, stage: number): CampaignStageEvent | undefined => c.events.find((e): e is CampaignStageEvent => e.type === 'stage' && e.stage === stage);
export const gigAfter = (c: CampaignState, stage: number): CampaignGig | undefined => c.events.find((e): e is CampaignGig => e.type === 'gig' && e.stage === stage);
/** Najlepszy przebieg innego gracza na utworze kampanii (`table` = pad / strum). */
export interface CampaignRival {
  id: string;
  table: string;
  nick: string;
  score: number;
}
export interface CampaignState extends CampaignSummary {
  /** Konto Ultcoinów gracza (wspólne dla kampanii); `ultcoins` = zarobek tej kampanii. */
  bank: number;
  events: CampaignEvent[];
  songs: CampaignSongState[];
}
export interface CampaignResult {
  paid: number;
  /** Premia za pokonanego rywala-ducha. */
  rival: number;
  /** Występ między etapami; `settled` = był już rozliczony wcześniej. */
  gig?: CampaignGig;
  settled?: boolean;
  sponsor: number;
  grade: 'great' | 'good' | 'barely' | null;
  /** Zaliczony etap (1-based) albo null. */
  cleared: number | null;
  finished: boolean;
  /** Trasa „na niebiesko”: ukończony, ale za słabo, żeby zaliczyć. */
  short?: boolean;
  campaign: CampaignState;
  ultcoins: number;
  /** Osiągnięcia kampanii (0.4.69). */
  progress?: Progress;
}

export interface Session {
  token: string;
  profile: Profile;
  scores: ScoreTable;
  /** Ustawienia gracza z bazy (0.2.14); brak = czyste domyślne przy pierwszym użyciu. */
  prefs?: PlayerPrefs;
  /** Poziom i osiągnięcia (0.4.43); brak = serwer sprzed tej wersji. */
  progress?: Progress;
  /** Wersja grafiki profilu (0.4.45, ustawiana na /stats); 0 / brak = bez grafiki. */
  avatar?: number;
  /** Konto Ultcoinów (0.4.66); odświeża je lista kampanii. */
  ultcoins?: number;
  /** Kupione i założone rzeczy ze sklepu (0.4.70). */
  shop?: ShopState;
}

function readStorage(key: string): string | null {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

function writeStorage(key: string, value: string | null): void {
  try {
    if (value === null) localStorage.removeItem(key);
    else localStorage.setItem(key, value);
  } catch {
    /* bez pamięci: sesje do zamknięcia karty */
  }
}

/** Najgorsze sekcje gracza i trafienia w sekcjach z ostatniego grania każdej partii. */
export interface WeakSpots {
  spots: { key: string; title: string; artist: string; instrument: string; difficulty: string; index: number; name: string | null; hit: number; total: number; date: number }[];
  last: Record<string, (number | null)[]>;
}

export class ProfileClient {
  available = false;
  admin: AdminState = 'off';
  /**
   * Profile zalogowane na tym urządzeniu (decyzja autora: kilka naraz, pod lokalną grę wieloosobową;
   * lista zapamiętana w przeglądarce). Pierwszy to profil główny: gra nim solo i jest zawsze pierwszy.
   */
  sessions: Session[] = [];
  private adminToken: string | null = null;

  /** Profil główny (albo null, gdy nikt nie jest zalogowany). */
  get profile(): Profile | null {
    return this.sessions[0]?.profile ?? null;
  }

  /** Wyniki profilu głównego. */
  get scores(): ScoreTable {
    return this.sessions[0]?.scores ?? {};
  }

  session(id: string): Session | undefined {
    return this.sessions.find((s) => s.profile.id === id);
  }

  /** Sprawdza, czy serwer ma profile, i przywraca zapamiętane sesje. */
  async init(): Promise<void> {
    try {
      const info = await (await fetch('/api/info', { cache: 'no-store' })).json();
      if (info?.app !== 'ultrahero' || !info.profiles) return;
      this.available = true;
      this.admin = info.admin ?? 'off';
    } catch {
      return;
    }
    let tokens: string[] = [];
    try {
      tokens = JSON.parse(readStorage(SESSIONS_KEY) ?? '[]');
    } catch {
      tokens = [];
    }
    const old = readStorage(OLD_SESSION_KEY);
    if (old && !tokens.includes(old)) tokens.unshift(old);
    writeStorage(OLD_SESSION_KEY, null);
    const results = await Promise.all(
      tokens.map(async (token) => {
        try {
          const me = await this.call<{ profile: Profile; scores: ScoreTable; prefs?: unknown; progress?: Progress; look?: { avatar?: number }; ultcoins?: number; shop?: ShopState }>('GET', '/api/me', undefined, token);
          return { token, profile: me.profile, scores: me.scores ?? {}, prefs: normalizePrefs(me.prefs), progress: me.progress, avatar: me.look?.avatar, ultcoins: me.ultcoins, shop: me.shop } as Session;
        } catch (e) {
          // Sesja wygasła albo profil usunięto (np. administrator zmienił hasło): wypada z listy.
          // Przy braku sieci zostawiamy token na później.
          return (e as ProfileError).code === 'network' ? token : null;
        }
      }),
    );
    this.sessions = results.filter((r): r is Session => !!r && typeof r === 'object');
    queueMicrotask(() => this.flushIssues());
    const main = readStorage(MAIN_KEY);
    const i = this.sessions.findIndex((s) => s.profile.id === main);
    if (i > 0) this.sessions.unshift(...this.sessions.splice(i, 1));
    const offline = results.filter((r): r is string => typeof r === 'string');
    this.persist(offline);
  }

  private persist(extraTokens: string[] = []): void {
    writeStorage(SESSIONS_KEY, JSON.stringify([...this.sessions.map((s) => s.token), ...extraTokens]));
    writeStorage(MAIN_KEY, this.profile?.id ?? null);
  }

  private async call<T>(method: string, path: string, body?: unknown, token: string | null = null): Promise<T> {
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

  /** Dokłada sesję (ten sam profil zalogowany ponownie zastępuje starą). Pierwszy zalogowany zostaje główny. */
  private async add(token: string, profile: Profile): Promise<Profile> {
    const me = await this.call<{ scores: ScoreTable; prefs?: unknown; progress?: Progress; look?: { avatar?: number }; ultcoins?: number; shop?: ShopState }>('GET', '/api/me', undefined, token).catch(() => ({
      scores: {},
      prefs: null,
      progress: undefined,
      look: undefined,
      ultcoins: undefined,
      shop: undefined,
    }));
    const prefs = normalizePrefs(me.prefs);
    const old = this.session(profile.id);
    if (old) {
      await this.call('POST', '/api/logout', {}, old.token).catch(() => undefined);
      Object.assign(old, { token, profile, scores: me.scores ?? {}, prefs, progress: me.progress, avatar: me.look?.avatar, ultcoins: me.ultcoins, shop: me.shop });
    } else this.sessions.push({ token, profile, scores: me.scores ?? {}, prefs, progress: me.progress, avatar: me.look?.avatar, ultcoins: me.ultcoins, shop: me.shop });
    this.persist();
    this.flushIssues();
    return profile;
  }

  async create(nick: string, password: string): Promise<Profile> {
    const r = await this.call<{ token: string; profile: Profile }>('POST', '/api/profiles', { nick, password, client: LIVE_CLIENT });
    return this.add(r.token, r.profile);
  }

  async login(nick: string, password: string): Promise<Profile> {
    const r = await this.call<{ token: string; profile: Profile }>('POST', '/api/login', { nick, password, client: LIVE_CLIENT });
    return this.add(r.token, r.profile);
  }

  /** Ustawia profil główny (gra nim solo, jest zawsze pierwszy na liście). */
  setMain(id: string): void {
    const i = this.sessions.findIndex((s) => s.profile.id === id);
    if (i > 0) this.sessions.unshift(...this.sessions.splice(i, 1));
    this.persist();
  }

  /** Wylogowuje jeden profil z tego urządzenia (na serwerze profil zostaje). */
  async logout(id: string): Promise<void> {
    const s = this.session(id);
    if (!s) return;
    this.sessions = this.sessions.filter((x) => x !== s);
    this.persist();
    await this.call('POST', '/api/logout', {}, s.token).catch(() => undefined);
  }

  /** Wylogowuje wszystkich i czyści pamięć przeglądarki o profilach. */
  async logoutAll(): Promise<void> {
    const all = this.sessions;
    this.sessions = [];
    writeStorage(SESSIONS_KEY, null);
    writeStorage(MAIN_KEY, null);
    await Promise.all(all.map((s) => this.call('POST', '/api/logout', {}, s.token).catch(() => undefined)));
  }

  /** Wysyła wynik profilu (tabela lokalna jest już zaktualizowana przez grę). */
  async submit(profileId: string, key: string, info: Omit<SongScores, 'scores'>, rec: ScoreRecord): Promise<number> {
    const s = this.session(profileId);
    if (!s) return 0;
    const r = await this.call<{ progress?: Progress; paid?: number; goals?: number; ultcoins?: number }>('POST', '/api/scores', { key, info, rec }, s.token);
    if (r.paid || r.goals) s.ultcoins = r.ultcoins;
    this.goalsPaid = r.goals ?? 0;
    this.takeProgress(s, r.progress);
    return r.paid ?? 0;
  }
  /** Zarobek z celów ostatnio wysłanego wyniku (0.6.21). */
  goalsPaid = 0;

  /** Słabe miejsca gracza (0.6.21); starszy serwer ich nie zna. */
  async rooms(profileId: string): Promise<RoomSummary[]> {
    return (await this.call<{ rooms: RoomSummary[] }>('GET', '/api/rooms', undefined, this.campaignToken(profileId))).rooms;
  }
  async room(profileId: string, body: { action: string; client: string } & Record<string, unknown>): Promise<{ room?: Room | null }> {
    return this.call('POST', '/api/room', body, this.campaignToken(profileId));
  }
  async weak(profileId: string): Promise<WeakSpots> {
    const s = this.session(profileId);
    return s && this.available ? this.call<WeakSpots>('GET', '/api/weak', undefined, s.token) : { spots: [], last: {} };
  }

  /** Czas gry (0.4.55): podejście z sekundami grania; `closing` = zamykanie karty (`sendBeacon`, bez odpowiedzi). */
  async playTime(profileId: string, token: string, r: PlayReport, closing = false): Promise<void> {
    if (!this.available) return;
    if (closing) {
      navigator.sendBeacon?.('/api/playtime', new Blob([JSON.stringify({ ...r, token })], { type: 'application/json' }));
      return;
    }
    const res = await this.call<{ progress?: Progress }>('POST', '/api/playtime', r, token);
    const s = this.session(profileId);
    if (s) this.takeProgress(s, res.progress);
  }

  /** Raport zgubionych klatek po utworze (0.6.10); starszy serwer go nie zna i nic się nie dzieje. */
  async sendFrames(token: string, report: unknown): Promise<void> {
    if (this.available) await this.call('POST', '/api/frames', { report }, token);
  }

  /** Nowy postęp z odpowiedzi serwera (0.4.43): zapis w sesji i zgłoszenie zmian (dymki osiągnięć i awansu). */
  onProgress: (s: Session, before: Progress | undefined, after: Progress) => void = () => {};
  private takeProgress(s: Session, p: Progress | undefined): void {
    if (!p) return;
    const before = s.progress;
    // Wynik utworu i wynik kampanii idą równolegle: starsza odpowiedź nie może cofnąć tego, co już pokazaliśmy.
    const newer = before && before.xp > p.xp ? before : p;
    s.progress = { ...newer, achievements: { ...before?.achievements, ...p.achievements } };
    this.onProgress(s, before, s.progress);
  }

  /** Sklep (0.4.70): zakup (od razu zakłada) i zakładanie; `item` null = zwykły wygląd. */
  async buyItem(profileId: string, item: string): Promise<void> {
    await this.shopCall(profileId, 'POST', '/api/shop/buy', { item });
  }
  async wearItem(profileId: string, kind: ShopKind, item: string | null): Promise<void> {
    await this.shopCall(profileId, 'PUT', '/api/shop/wear', { kind, item });
  }
  async favoriteItem(profileId: string, item: string, on: boolean): Promise<void> {
    await this.shopCall(profileId, 'PUT', '/api/shop/fav', { item, on });
  }
  async refreshShop(profileId: string): Promise<void> {
    await this.shopCall(profileId, 'GET', '/api/shop');
  }
  private async shopCall(profileId: string, method: string, path: string, body?: unknown): Promise<void> {
    const s = this.session(profileId);
    if (!s) throw new Error('session');
    const r = await this.call<{ shop: ShopState; ultcoins: number; progress?: Progress }>(method, path, body, s.token);
    s.shop = r.shop;
    s.ultcoins = r.ultcoins;
    this.takeProgress(s, r.progress);
    setNickLook(s.profile.nick, r.shop.worn);
  }

  private looksAt = 0;
  /** Kolory nicków i tytuły wszystkich graczy; `force` = teraz, inaczej najwyżej raz na pół minuty. */
  async refreshLooks(force = false): Promise<void> {
    if (!this.available || (!force && Date.now() - this.looksAt < 30000)) return;
    this.looksAt = Date.now();
    await this.call<{ looks: Record<string, NickLook> }>('GET', '/api/looks').then(
      (r) => setNickLooks(r.looks),
      () => undefined,
    );
  }

  /** Zapisuje ustawienia gracza w bazie serwera. */
  async savePrefs(profileId: string, prefs: PlayerPrefs): Promise<void> {
    const s = this.session(profileId);
    if (!s) return;
    await this.call('PUT', '/api/prefs', prefs, s.token);
  }

  /** Wynik drużyny z kooperacji; wysyła go gracz `profileId` (musi być w składzie). */
  async submitTeam(
    profileId: string,
    key: string,
    info: { title: string; artist: string },
    rec: { score: number; stars: number; players: { profileId?: string; nick?: string; instrument: string; difficulty: string }[] },
  ): Promise<void> {
    const s = this.session(profileId);
    if (!s) return;
    await this.call('POST', '/api/coop', { key, info, rec }, s.token);
  }

  async coopAll(): Promise<SongTeams[]> {
    return (await this.call<{ songs: SongTeams[] }>('GET', '/api/coop/all')).songs;
  }

  /** Rywale do pojedynku z duchem (0.4.27): najlepszy wynik z przebiegiem każdego gracza w każdej tabeli partii. */
  /** Setlisty (0.4.32): zapis przebiegu, tabela setlisty, rozegrane setlisty. */
  async submitSetlistRun(profileId: string, run: Omit<SetlistRun, 'nick' | 'score' | 'stars' | 'accuracy' | 'done' | 'total' | 'date'> & { private?: boolean }): Promise<number | null> {
    const s = this.session(profileId);
    if (!s) return null;
    const r = await this.call<{ place: number; progress?: Progress }>('POST', '/api/setlists/runs', run, s.token);
    this.takeProgress(s, r.progress);
    return r.place;
  }
  async setlistBoard(key: string): Promise<SetlistRun[]> {
    await this.refreshLooks();
    return (await this.call<{ runs: SetlistRun[] }>('GET', `/api/setlists/board?key=${encodeURIComponent(key)}`)).runs;
  }
  /** Zapisane setlisty (0.4.33): gracza (`profileId`, także prywatne) albo wszystkie publiczne (null). */
  async savedSetlists(profileId: string | null, q = ''): Promise<SavedSetlistInfo[]> {
    const s = profileId ? this.session(profileId) : null;
    const qs = new URLSearchParams({ q, ...(s ? { mine: '1' } : {}) });
    return (await this.call<{ setlists: SavedSetlistInfo[] }>('GET', `/api/setlists/saved?${qs}`, undefined, s?.token)).setlists;
  }
  async saveSetlist(profileId: string, body: { id?: string; key: string; name: string; items: SetlistItemInfo[]; public: boolean }): Promise<string> {
    const s = this.session(profileId);
    if (!s) throw new Error('session');
    return (await this.call<{ id: string }>('POST', '/api/setlists/saved', body, s.token)).id;
  }
  async deleteSetlist(profileId: string, id: string): Promise<void> {
    const s = this.session(profileId);
    if (!s) return;
    await this.call('DELETE', `/api/setlists/saved/${encodeURIComponent(id)}`, undefined, s.token);
  }

  // --- Kampania (0.4.52, docs/kampania.md krok 2): tylko z serwerem i zalogowanym profilem ---
  private campaignToken(profileId: string): string {
    const s = this.session(profileId);
    if (!s) throw new ProfileError('session');
    return s.token;
  }
  /** `tours` = ukończone trasy, także usunięte (0.6.22). */
  async campaigns(profileId: string): Promise<{ campaigns: (CampaignSummary & { songs: number })[]; ultcoins: number; tours?: number }> {
    const r = await this.call<{ campaigns: (CampaignSummary & { songs: number })[]; ultcoins: number; tours?: number }>('GET', '/api/campaigns', undefined, this.campaignToken(profileId));
    const s = this.session(profileId);
    if (s) s.ultcoins = r.ultcoins;
    return r;
  }
  async campaign(profileId: string, id: string): Promise<CampaignState> {
    return (await this.call<{ campaign: CampaignState }>('GET', `/api/campaigns/${encodeURIComponent(id)}`, undefined, this.campaignToken(profileId))).campaign;
  }
  async createCampaign(profileId: string, body: CampaignCreate): Promise<CampaignState> {
    return (await this.call<{ campaign: CampaignState }>('POST', '/api/campaigns', body, this.campaignToken(profileId))).campaign;
  }
  async campaignPlay(profileId: string, id: string, songId: string): Promise<void> {
    await this.call('POST', `/api/campaigns/${encodeURIComponent(id)}/play`, { songId }, this.campaignToken(profileId)).catch(() => undefined);
  }
  async campaignResult(profileId: string, id: string, body: { songId: string; failed?: boolean; stars?: number; score?: number; accuracy?: number; lengthMs?: number; gig?: number; crowd?: number; rivalScore?: number }): Promise<CampaignResult> {
    const r = await this.call<CampaignResult>('POST', `/api/campaigns/${encodeURIComponent(id)}/result`, body, this.campaignToken(profileId));
    const s = this.session(profileId);
    if (s) {
      s.ultcoins = r.ultcoins;
      this.takeProgress(s, r.progress);
    }
    return r;
  }
  async updateCampaign(profileId: string, id: string, body: { name?: string; seen?: number; swap?: { old: string; song: CampaignSongRef }; reroll?: { old: string; song: CampaignSongRef }; road?: { stage: number; choice: 'fest' | 'calm'; songs?: CampaignSongRef[] } }): Promise<CampaignState> {
    return (await this.call<{ campaign: CampaignState }>('PATCH', `/api/campaigns/${encodeURIComponent(id)}`, body, this.campaignToken(profileId))).campaign;
  }
  async campaignStats(profileId: string, id: string): Promise<CampaignStats> {
    return (await this.call<{ stats: CampaignStats }>('GET', `/api/campaigns/${encodeURIComponent(id)}/stats`, undefined, this.campaignToken(profileId))).stats;
  }
  async campaignRivals(profileId: string, id: string): Promise<CampaignRival[]> {
    return (await this.call<{ rivals: CampaignRival[] }>('GET', `/api/campaigns/${encodeURIComponent(id)}/rivals`, undefined, this.campaignToken(profileId))).rivals;
  }
  /** Występ po etapie: `song` = propozycja, `accept` = odpowiedź. */
  async campaignGig(profileId: string, id: string, body: { stage: number; song?: CampaignSongRef; table?: string; lengthMs?: number; accept?: boolean; more?: boolean }): Promise<CampaignState> {
    return (await this.call<{ campaign: CampaignState }>('POST', `/api/campaigns/${encodeURIComponent(id)}/gig`, body, this.campaignToken(profileId))).campaign;
  }
  async deleteCampaign(profileId: string, id: string): Promise<void> {
    await this.call('DELETE', `/api/campaigns/${encodeURIComponent(id)}`, undefined, this.campaignToken(profileId));
  }

  async setlistsPlayed(q = ''): Promise<PlayedSetlist[]> {
    return (await this.call<{ setlists: PlayedSetlist[] }>('GET', `/api/setlists?q=${encodeURIComponent(q)}`)).setlists;
  }

  /** Zapis gry do powtórki (0.6.18). */
  async replay(key: string, nick: string, date: number): Promise<string> {
    return (await this.call<{ inputs: string }>('GET', `/api/replay?${new URLSearchParams({ key, nick, date: String(date) })}`)).inputs;
  }

  async ghosts(key: string): Promise<Ghost[]> {
    return (await this.call<{ ghosts: Ghost[] }>('GET', `/api/ghosts?key=${encodeURIComponent(key)}`)).ghosts;
  }

  async board(key: string): Promise<BoardRow[]> {
    await this.refreshLooks();
    return (await this.call<{ board: BoardRow[] }>('GET', `/api/scores/board?key=${encodeURIComponent(key)}`)).board;
  }

  /** Ostatnio grane (wszyscy gracze, od najnowszego), jak zakładka Wyniki w /stats. */
  async recentScores(page: number, q: string): Promise<RecentPage> {
    await this.refreshLooks();
    const qs = new URLSearchParams({ page: String(page), q, size: '40' });
    return this.call<RecentPage>('GET', `/api/stats/scores?${qs}`);
  }

  async allBoards(): Promise<PartBoard[]> {
    await this.refreshLooks();
    return (await this.call<{ parts: PartBoard[] }>('GET', '/api/scores/all')).parts;
  }

  // --- Administrator ---

  get adminLoggedIn(): boolean {
    return !!this.adminToken;
  }

  async adminLogin(password: string): Promise<void> {
    const path = this.admin === 'setup' ? '/api/admin/setup' : '/api/admin/login';
    this.adminToken = (await this.call<{ token: string }>('POST', path, { password })).token;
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
    this.dropLocal(id);
  }

  /** Zgłasza serwerowi pliki z biblioteki, których nie da się grać (trafiają do dziennika administratora). */
  reportLibraryIssues(issues: { path: string; message: string }[]): void {
    this.pendingIssues = issues.slice(0, 50);
    this.flushIssues();
  }

  /** Opisy utworów do wspólnego indeksu biblioteki na serwerze (autor 2026-12-11); czekają na zalogowany profil jak zgłoszenia. */
  saveLibraryIndex(songs: unknown[]): void {
    this.pendingIndex = songs;
    this.flushIssues();
  }
  private pendingIndex: unknown[] = [];

  /** Skan przy starcie gry idzie zwykle przed zalogowaniem: zgłoszenie czeka na pierwszy zalogowany profil. */
  private pendingIssues: { path: string; message: string }[] = [];
  private flushIssues(): void {
    const token = this.sessions[0]?.token;
    if (!this.available || !token) return;
    if (this.pendingIndex.length) {
      const songs = this.pendingIndex;
      this.pendingIndex = [];
      void (async () => {
        for (let i = 0; i < songs.length; i += 100) {
          await this.call('PUT', '/api/library/index', { songs: songs.slice(i, i + 100) }, token).catch(() => undefined);
        }
      })();
    }
    if (!this.pendingIssues.length) return;
    const problems = this.pendingIssues;
    this.pendingIssues = [];
    void this.call('POST', '/api/library/problems', { problems }, token).catch(() => undefined);
  }

  /** Strona dziennika zdarzeń serwera (od 0), najnowsze najpierw. */
  async adminLog(page = 0): Promise<LogPage> {
    return this.call<LogPage>('GET', `/api/admin/log?page=${page}`, undefined, this.adminToken);
  }

  async adminSetPassword(id: string, password: string): Promise<void> {
    await this.call('POST', `/api/admin/profiles/${encodeURIComponent(id)}/password`, { password }, this.adminToken);
    this.dropLocal(id);
  }

  /** Serwer unieważnił sesje profilu (usunięty albo nowe hasło): znika z tego urządzenia. */
  private dropLocal(id: string): void {
    this.sessions = this.sessions.filter((s) => s.profile.id !== id);
    this.persist();
  }
}
