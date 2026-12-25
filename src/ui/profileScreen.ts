import logoUrl from '../../assets/ui/neon.webp';
import { language, t, type TKey } from '../i18n';
import { ProfileError, type AdminProfile, type LogEntry, type ProfileClient } from '../profiles';
import { ucIcon } from './icons';
import { esc, formatScore, nickHtml, Screen, type Nav } from './screens';

/**
 * Profile (etap 10, decyzje autora 2026-12-09):
 * - `start`: po „naciśnij dowolny klawisz”, gdy nikt nie jest zalogowany: ZALOGUJ PROFIL (nick + hasło,
 *   bez listy wszystkich profili), NOWY PROFIL, ADMINISTRATOR. Bez profilu nie da się grać.
 * - `manage` (menu PROFILE): zalogowani na tym urządzeniu, profil główny (★, gra solo i jest pierwszy),
 *   wylogowanie pojedynczego profilu, logowanie kolejnego.
 * - `logout` (menu WYLOGUJ): wybór, kogo wylogować, albo wszystkich (czyści pamięć przeglądarki o profilach).
 * Do tego panel administratora: lista profili, nowe hasło, usuwanie, nowy profil.
 */

export interface ProfileActions {
  client: ProfileClient;
  /** Ktoś się zalogował z ekranu startowego: gra wraca do menu. */
  loggedIn(): void;
  /** Lista zalogowanych się zmieniła (menu, wyniki). */
  changed(): void;
  /** Powrót do menu (tylko gdy ktoś jest zalogowany). */
  cancel(): void;
  sfx(kind: 'move' | 'confirm' | 'back' | 'error'): void;
}

export type ProfileMode = 'start' | 'manage' | 'logout';

type View =
  | { kind: ProfileMode }
  | { kind: 'login' }
  | { kind: 'create' }
  | { kind: 'adminLogin' }
  | { kind: 'admin' }
  | { kind: 'adminLog' }
  | { kind: 'adminProfiles' }
  | { kind: 'adminProfile'; id: string; nick: string }
  | { kind: 'adminCreate' }
  | { kind: 'adminPassword'; id: string; nick: string }
  | { kind: 'adminDelete'; id: string; nick: string };

interface Field {
  name: string;
  label: TKey;
  type: 'text' | 'password';
}

interface Item {
  label: string;
  run: () => void;
  /** Profil zalogowany (PROFILE, WYLOGUJ). */
  id?: string;
  /** Wiersz gracza w stylu „Kto gra?” (od 0.4.17): nick po lewej, okienko po prawej. */
  nick?: string;
  tag?: string;
  /** Stan konta Ultcoinów (0.4.66). */
  uc?: number;
  /** Okienko: `main` (★ złote), `dim` (podpowiedź), `out` (czerwone, wylogowanie). */
  tagCls?: 'main' | 'dim' | 'out';
  /** Pozycja-akcja w kolorze ostrzeżenia (WYLOGUJ WSZYSTKICH). */
  danger?: boolean;
}

const ERRORS = ['nick', 'password', 'repeat', 'taken', 'login', 'blocked', 'network', 'admin', 'missing'];

function errorText(e: unknown): string {
  const code = e instanceof ProfileError ? e.code : 'unknown';
  return ERRORS.includes(code) ? t(`pf.err.${code}` as TKey) : t('pf.err.unknown', { code });
}

const logo = `<img class="logo pf-logo" src="${logoUrl}" alt="Ultra Hero" draggable="false">`;

export class ProfileScreen extends Screen {
  private mode: ProfileMode = 'start';
  private view: View = { kind: 'start' };
  private adminProfiles: AdminProfile[] = [];
  /** Zaznaczony wiersz listy profili, żeby po zmianie hasła czy usunięciu wrócić w to samo miejsce. */
  private profSel = 0;
  private logEntries: LogEntry[] = [];
  private logPage = 0;
  private logPages = 1;
  private logTotal = 0;
  private selected = 0;
  private error = '';
  private notice = '';
  private busy = false;
  private values: Record<string, string> = {};

  constructor(
    parent: HTMLElement,
    private actions: ProfileActions,
  ) {
    super(parent, 'profiles');
    this.el.addEventListener('click', (e) => {
      const target = e.target as HTMLElement;
      const row = target.closest<HTMLElement>('[data-i]');
      if (row) {
        this.selected = Number(row.dataset.i);
        return this.nav('confirm');
      }
      const act = target.closest<HTMLElement>('[data-act]')?.dataset.act;
      if (act === 'ok') void this.submit();
      if (act === 'back') this.nav('back');
    });
    this.el.addEventListener('input', (e) => {
      const input = e.target as HTMLInputElement;
      if (input.name) this.values[input.name] = input.value;
    });
  }

  /** Otwiera ekran w danym trybie (start / PROFILE / WYLOGUJ). */
  open(mode: ProfileMode): void {
    this.mode = mode;
    this.go({ kind: mode });
  }

  private get client(): ProfileClient {
    return this.actions.client;
  }

  private go(view: View, keepNotice = false): void {
    // Nikogo nie ma: zostaje tylko ekran startowy.
    if ((view.kind === 'manage' || view.kind === 'logout') && !this.client.sessions.length) {
      this.mode = 'start';
      view = { kind: 'start' };
    }
    if (view.kind === 'start' || view.kind === 'manage' || view.kind === 'logout') this.mode = view.kind;
    this.view = view;
    this.selected = 0;
    this.error = '';
    if (!keepNotice) this.notice = '';
    this.values = {};
    this.render();
  }

  private async refreshAdmin(): Promise<void> {
    try {
      this.adminProfiles = await this.client.adminList();
    } catch (e) {
      this.error = errorText(e);
      if (e instanceof ProfileError && e.code === 'admin') return this.go({ kind: 'adminLogin' });
    }
    this.selected = Math.max(0, Math.min(this.selected, (this.view.kind === 'adminProfiles' ? this.adminProfiles.length : this.items().length) - 1));
    this.render();
  }

  // --- Pozycje list ---

  private items(): Item[] {
    const c = this.client;
    const login = { label: t('pf.login'), run: () => this.go({ kind: 'login' }) };
    const create = { label: t('pf.new'), run: () => this.go({ kind: 'create' }) };
    const admin = c.admin !== 'off' ? [{ label: t('pf.admin'), run: () => this.go({ kind: 'adminLogin' }) }] : [];
    switch (this.view.kind) {
      case 'start':
        return [login, create, ...admin];
      case 'manage':
        return [
          ...c.sessions.map((s, i) => ({
            label: (i === 0 ? '★ ' : '') + s.profile.nick,
            nick: s.profile.nick,
            uc: s.ultcoins,
            tag: i === 0 ? `★ ${t('pf.tagMain')}` : t('pf.tagSetMain'),
            tagCls: (i === 0 ? 'main' : 'dim') as Item['tagCls'],
            id: s.profile.id,
            run: () => {
              c.setMain(s.profile.id);
              this.notice = t('pf.done.main', { nick: s.profile.nick });
              this.actions.changed();
              this.render();
            },
          })),
          { ...login, label: t('pf.loginMore') },
          create,
          ...admin,
        ];
      case 'logout':
        return [
          ...c.sessions.map((s, i) => ({
            label: t('pf.logoutOne', { nick: s.profile.nick }),
            nick: (i === 0 ? '★ ' : '') + s.profile.nick,
            tag: t('pf.tagLogout'),
            tagCls: 'out' as Item['tagCls'],
            id: s.profile.id,
            run: () => void this.logout(s.profile.id),
          })),
          { label: t('pf.logoutAll'), danger: true, run: () => void this.logout(null) },
        ];
      case 'admin':
        return [
          { label: t('pf.adminProfiles', { n: this.adminProfiles.length }), run: () => this.openProfiles() },
          { label: t('pf.new'), run: () => this.go({ kind: 'adminCreate' }) },
          { label: t('pf.adminLog'), run: () => void this.openLog() },
          { label: t('pf.adminExit'), run: () => void this.leaveAdmin() },
        ];
      case 'adminProfile': {
        const v = this.view as { id: string; nick: string };
        return [
          { label: t('pf.changePassword'), run: () => this.go({ kind: 'adminPassword', id: v.id, nick: v.nick }) },
          { label: t('pf.deleteProfile'), run: () => this.go({ kind: 'adminDelete', id: v.id, nick: v.nick }) },
          { label: t('pf.back').toUpperCase(), run: () => this.openProfiles() },
        ];
      }
      default:
        return [];
    }
  }

  /** Lista profili w panelu administratora (autor 2026-12-10: wygląda jak dziennik zdarzeń). */
  private openProfiles(keepNotice = false): void {
    this.go({ kind: 'adminProfiles' }, keepNotice);
    this.selected = Math.max(0, Math.min(this.profSel, this.adminProfiles.length - 1));
    this.render();
  }

  private async logout(id: string | null): Promise<void> {
    const nick = id ? this.client.session(id)?.profile.nick : null;
    if (id) await this.client.logout(id);
    else await this.client.logoutAll();
    this.actions.changed();
    const notice = nick ? t('pf.done.logout', { nick }) : t('pf.done.logoutAll');
    this.go({ kind: this.client.sessions.length ? this.view.kind as ProfileMode : 'start' });
    this.notice = notice;
    this.render();
  }

  /** Dziennik zdarzeń (autor 2026-12-10): logowania, starty utworów, działania administratora, z czasem. */
  private async openLog(keepSelection = false, page = 0): Promise<void> {
    const sel = this.selected;
    try {
      const r = await this.client.adminLog(page);
      this.logEntries = r.entries;
      this.logPage = r.page;
      this.logPages = r.pages;
      this.logTotal = r.total;
    } catch (e) {
      if (e instanceof ProfileError && e.code === 'admin') return this.go({ kind: 'adminLogin' });
      this.error = errorText(e);
      return this.render();
    }
    this.go({ kind: 'adminLog' });
    if (keepSelection) this.selected = Math.min(sel, Math.max(0, this.logEntries.length - 1));
    this.render();
  }

  private logText(e: LogEntry): string {
    switch (e.type) {
      case 'play': {
        const song = e.artist ? `${e.title} – ${e.artist}` : (e.title ?? '');
        const mode = e.mode === 'coop' ? ` (${t('live.coop')})` : e.mode === 'versus' ? ` (${t('live.versus')})` : '';
        const nicks = e.nicks ?? [];
        return t(nicks.length > 1 ? 'log.playMany' : 'log.play', { nicks: nicks.join(', '), song }) + mode;
      }
      case 'login':
      case 'loginFail':
      case 'created':
      case 'logout':
      case 'admin':
      case 'adminFail':
      case 'adminCreate':
      case 'adminPassword':
      case 'adminDelete':
      case 'adminPrefs':
      case 'adminSessions':
      case 'adminBackup':
        return t(`log.${e.type}` as TKey, { nick: e.nick ?? '' });
      case 'adminScore':
        return t('log.adminScore', { nick: e.nick ?? '', song: e.title ?? '', score: String(e.score ?? 0) });
      case 'setlist':
        return t('log.setlist', { nick: e.nick ?? '', name: e.name ?? '', score: String(e.score ?? 0), done: String(e.done ?? 0), total: String(e.total ?? 0) });
      case 'playEnd': {
        const sec = e.count ?? 0;
        const time = `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, '0')}`;
        return t(e.what === 'practice' ? 'log.endPractice' : e.what === 'failed' ? 'log.endFailed' : 'log.endQuit', { nick: e.nick ?? '', song: e.title ?? '', time });
      }
      case 'campaignStart':
      case 'campaignFinish':
      case 'campaignDelete':
        return t(`log.${e.type}` as TKey, { nick: e.nick ?? '', name: e.name ?? '', uc: String(e.ultcoins ?? 0) });
      case 'campaignPlay':
      case 'campaignReroll':
        return t(`log.${e.type}` as TKey, { nick: e.nick ?? '', name: e.name ?? '', stage: String(e.stage ?? '?'), song: e.title ?? '' });
      case 'campaignEvent':
        return t(`log.campaignEvent.${e.state}` as TKey, { nick: e.nick ?? '', name: e.name ?? '', kind: t(`gig.k.${e.kind}` as TKey), song: e.title ?? '', uc: String(e.uc ?? 0) });
      case 'shopBuy':
        return t('log.shopBuy', { nick: e.nick ?? '', name: t(`shop.${e.name}` as TKey), uc: String(e.uc ?? 0) });
      case 'campaignRival':
        return t('log.campaignRival', { nick: e.nick ?? '', name: e.name ?? '', song: e.title ?? '', uc: String(e.uc ?? 0) });
      case 'campaignStage':
        return t('log.campaignStage', { nick: e.nick ?? '', name: e.name ?? '', stage: String(e.stage ?? '?'), uc: String(e.sponsor ?? 0) });
      case 'library':
        return t('log.library', { path: e.path ?? '', message: e.message ?? '' });
      case 'adminSongHide':
      case 'adminSongShow':
      case 'adminUpload':
      case 'adminSongFix':
      case 'adminSongDelete':
      case 'adminSongRestore':
      case 'adminTrash':
        return t(`log.${e.type}` as TKey, { path: e.path ?? '' });
      default:
        return String((e as { type?: string }).type ?? '?');
    }
  }

  private async leaveAdmin(): Promise<void> {
    await this.client.adminLogout();
    this.actions.changed();
    this.go({ kind: this.mode });
  }

  // --- Formularze ---

  private fields(): Field[] {
    const pw: Field = { name: 'password', label: 'pf.password', type: 'password' };
    const repeat: Field = { name: 'repeat', label: 'pf.repeat', type: 'password' };
    const nick: Field = { name: 'nick', label: 'pf.nick', type: 'text' };
    switch (this.view.kind) {
      case 'login':
        return [nick, pw];
      case 'create':
      case 'adminCreate':
        return [nick, pw, repeat];
      case 'adminLogin':
        return this.client.admin === 'setup' ? [pw, repeat] : [pw];
      case 'adminPassword':
        return [pw, repeat];
      default:
        return [];
    }
  }

  private formTitle(): string {
    const v = this.view;
    switch (v.kind) {
      case 'login':
        return t('pf.loginTitle');
      case 'create':
      case 'adminCreate':
        return t('pf.createTitle');
      case 'adminLogin':
        return t(this.client.admin === 'setup' ? 'pf.adminSetup' : 'pf.adminLogin');
      case 'adminPassword':
        return t('pf.setPassword', { nick: v.nick });
      default:
        return '';
    }
  }

  private async submit(): Promise<void> {
    if (this.busy) return;
    const v = this.view;
    const val = (n: string) => this.values[n] ?? '';
    if (this.fields().some((f) => f.name === 'repeat') && val('password') !== val('repeat')) {
      this.error = t('pf.err.repeat');
      this.actions.sfx('error');
      return this.render();
    }
    this.busy = true;
    this.error = '';
    this.render();
    try {
      switch (v.kind) {
        case 'login':
        case 'create': {
          const p = v.kind === 'login' ? await this.client.login(val('nick'), val('password')) : await this.client.create(val('nick'), val('password'));
          this.actions.sfx('confirm');
          this.busy = false;
          if (this.mode === 'start') return this.actions.loggedIn();
          this.actions.changed();
          this.go({ kind: this.mode });
          this.notice = t('pf.done.login', { nick: p.nick });
          return this.render();
        }
        case 'adminLogin':
          await this.client.adminLogin(val('password'));
          this.actions.sfx('confirm');
          this.busy = false;
          this.go({ kind: 'admin' });
          return this.refreshAdmin();
        case 'adminCreate':
          await this.client.adminCreate(val('nick'), val('password'));
          this.notice = t('pf.done.create');
          break;
        case 'adminPassword':
          await this.client.adminSetPassword(v.id, val('password'));
          this.notice = t('pf.done.password');
          break;
        case 'adminDelete':
          await this.client.adminDelete(v.id);
          this.notice = t('pf.done.delete');
          break;
        default:
          return;
      }
      this.actions.sfx('confirm');
      this.actions.changed();
      this.busy = false;
      if (v.kind === 'adminCreate') {
        this.go({ kind: 'admin' }, true);
        await this.refreshAdmin();
      } else {
        await this.refreshAdmin();
        this.openProfiles(true);
      }
    } catch (e) {
      this.error = errorText(e);
      this.actions.sfx('error');
      // Sesja administratora wygasła: z powrotem do hasła.
      if (e instanceof ProfileError && e.code === 'admin' && v.kind !== 'adminLogin') {
        const msg = this.error;
        this.go({ kind: 'adminLogin' });
        this.error = msg;
      }
    } finally {
      this.busy = false;
      this.render();
    }
  }

  // --- Rysowanie ---

  render(): void {
    const v = this.view;
    const err = this.error ? `<div class="pf-error">${esc(this.error)}</div>` : '';
    const note = this.notice ? `<div class="pf-notice">${esc(this.notice)}</div>` : '';
    if (v.kind === 'start' || v.kind === 'manage' || v.kind === 'logout' || v.kind === 'admin' || v.kind === 'adminProfile') {
      const title =
        v.kind === 'start' ? t('pf.title') : v.kind === 'manage' ? t('pf.manageTitle') : v.kind === 'logout' ? t('pf.logoutTitle') : v.kind === 'admin' ? t('pf.adminTitle') : (v as { nick: string }).nick;
      const info = v.kind === 'manage' ? `<div class="pf-info pf-pix">${esc(t('pf.manageInfo'))}</div>` : '';
      const hint =
        v.kind === 'manage' ? 'pf.manageHint' : v.kind === 'start' && !this.client.sessions.length ? 'pf.hint' : v.kind === 'admin' ? 'pf.adminHint' : 'pf.hintCancel';
      this.el.innerHTML =
        logo +
        `<div class="menu-box pf-box"><div class="menu-title">${esc(title)}</div>${info}` +
        this.items()
          .map((it, i) => {
            const sel = i === this.selected ? ' sel' : '';
            // Od 0.4.17 (autor 2026-12-17) w stylu „Kto gra?”: gracz = wiersz-panel z okienkiem, reszta = akcja-panel.
            if (it.nick)
              return `<div class="menu-item two pf-player${sel}" data-i="${i}"><span class="mi-l">${it.nick.startsWith('★ ') ? `★ ${nickHtml(it.nick.slice(2))}` : nickHtml(it.nick)}${it.uc ? ` <span class="uc pf-uc">${ucIcon}<b>${formatScore(it.uc)}</b></span>` : ''}</span><span class="mi-v pf-tag ${it.tagCls ?? ''}"><span class="mi-vt">${esc(it.tag ?? '')}</span></span></div>`;
            return `<div class="menu-item pf-act${it.danger ? ' danger' : ''}${sel}" data-i="${i}">${esc(it.label)}</div>`;
          })
          .join('') +
        `${note}${err}</div><div class="screen-hint">${esc(t(hint as TKey))}</div>`;
      // Przy wielu zalogowanych mniejsze logo i ramka wyżej; ramka przewija się, gdyby i tak nie starczyło miejsca.
      // PROFILE i WYLOGUJ (autor 2026-12-17, 0.4.18): bez logo, ramka wyśrodkowana w pionie i wysoka na cały ekran.
      const center = v.kind === 'manage' || v.kind === 'logout';
      this.el.classList.toggle('pf-center', center);
      this.el.classList.toggle('pf-many', !center && this.items().length > 4);
      this.el.querySelector('.pf-box .menu-item.sel')?.scrollIntoView({ block: 'nearest' });
      return;
    }
    this.el.classList.remove('pf-many', 'pf-center');
    if (v.kind === 'adminProfiles') {
      const date = (ms: number | null) => (ms ? new Date(ms).toLocaleDateString(language() === 'pl' ? 'pl-PL' : 'en-GB') : '—');
      const rows = this.adminProfiles.length
        ? this.adminProfiles
            .map(
              (p, i) =>
                `<div class="pf-lrow pf-prow${i === this.selected ? ' sel' : ''}" data-i="${i}"><span class="pf-pnick">${esc(p.nick)}</span>` +
                `<span class="pf-ltext">${esc(t('pf.adminMeta', { created: date(p.created), seen: date(p.lastSeen), n: p.parts }))}</span></div>`,
            )
            .join('')
        : `<div class="pf-info">${esc(t('pf.profilesEmpty'))}</div>`;
      // Od 0.4.19 (autor 2026-12-17) w stylu ustawień: ramka .hx-frame, wiersze-panele.
      this.el.innerHTML =
        `<div class="hx-frame pf-xframe"><div class="hx-title">${esc(t('pf.profilesTitle'))}</div>` +
        `<div class="pf-lpage">${esc(t('pf.profilesCount', { n: this.adminProfiles.length }))}</div>` +
        `<div class="pf-log">${rows}</div>${note}${err}</div>` +
        `<div class="screen-hint">${esc(t('pf.profilesHint'))}</div>`;
      this.el.querySelector('.pf-lrow.sel')?.scrollIntoView({ block: 'nearest' });
      return;
    }
    if (v.kind === 'adminLog') {
      const when = (ms: number) => new Date(ms).toLocaleString(language() === 'pl' ? 'pl-PL' : 'en-GB');
      const rows = this.logEntries.length
        ? this.logEntries
            .map(
              (e, i) =>
                `<div class="pf-lrow pf-l-${e.type}${i === this.selected ? ' sel' : ''}"><span class="pf-ltime">${esc(when(e.t))}</span>` +
                `<span class="pf-ltext">${esc(this.logText(e))}</span></div>`,
            )
            .join('')
        : `<div class="pf-info">${esc(t('pf.logEmpty'))}</div>`;
      this.el.innerHTML =
        `<div class="hx-frame pf-xframe"><div class="hx-title">${esc(t('pf.logTitle'))}</div>` +
        `<div class="pf-lpage">${esc(t('pf.logPage', { page: this.logPage + 1, pages: this.logPages, total: this.logTotal }))}</div>` +
        `<div class="pf-log">${rows}</div>${err}</div>` +
        `<div class="screen-hint">${esc(t('pf.logHint'))}</div>`;
      this.el.querySelector('.pf-lrow.sel')?.scrollIntoView({ block: 'nearest' });
      return;
    }
    if (v.kind === 'adminDelete') {
      this.el.innerHTML =
        logo +
        `<div class="menu-box pf-box"><div class="menu-title">${esc(t('pf.adminTitle'))}</div>` +
        `<div class="pf-info">${esc(t('pf.deleteConfirm', { nick: v.nick }))}</div>` +
        `<div class="pf-buttons"><button data-act="ok" class="pf-danger">${esc(t('pf.delete'))}</button> <button data-act="back">${esc(t('pf.cancel'))}</button></div>${err}</div>` +
        `<div class="screen-hint">${esc(t('pf.confirmHint'))}</div>`;
      return;
    }
    const fields = this.fields();
    const info = v.kind === 'create' || v.kind === 'adminCreate' ? `<div class="pf-info">${esc(t('pf.createInfo'))}</div>` : '';
    const auto = (f: Field) => (f.type === 'password' ? (v.kind === 'login' || v.kind === 'adminLogin' ? 'current-password' : 'new-password') : v.kind === 'login' ? 'username' : 'off');
    this.el.innerHTML =
      logo +
      `<div class="menu-box pf-box pf-form"><div class="menu-title">${esc(this.formTitle())}</div>${info}` +
      fields
        .map(
          (f) =>
            `<label class="pf-field"><span>${esc(t(f.label))}</span><input class="ss-search" name="${f.name}" type="${f.type}" maxlength="${f.name === 'nick' ? 16 : 128}" ` +
            `autocomplete="${auto(f)}" spellcheck="false" value="${esc(this.values[f.name] ?? '')}"></label>`,
        )
        .join('') +
      `${err}<div class="pf-buttons"><button data-act="ok"${this.busy ? ' disabled' : ''}>${esc(this.busy ? '…' : t('pf.ok'))}</button> <button data-act="back">${esc(t('pf.back'))}</button></div></div>` +
      `<div class="screen-hint">${esc(t('pf.formHint'))}</div>`;
    if (!this.busy) {
      const inputs = [...this.el.querySelectorAll<HTMLInputElement>('input')];
      (inputs.find((i) => !i.value) ?? inputs[inputs.length - 1])?.focus();
    }
  }

  // --- Sterowanie ---

  /** Klawiatura w polach tekstowych: Enter dalej / zatwierdź, strzałki i Tab między polami, Esc wróć. */
  key(e: KeyboardEvent): boolean {
    const input = (e.target as HTMLElement).closest?.('input');
    if (!input || !this.el.contains(input)) return false;
    const list = [...this.el.querySelectorAll<HTMLInputElement>('input')];
    const i = list.indexOf(input as HTMLInputElement);
    if (e.code === 'Enter' || e.code === 'NumpadEnter') {
      e.preventDefault();
      if (i < list.length - 1) list[i + 1].focus();
      else void this.submit();
      return true;
    }
    if (e.code === 'Escape') {
      e.preventDefault();
      this.nav('back');
      return true;
    }
    if (e.code === 'ArrowDown' || e.code === 'ArrowUp' || e.code === 'Tab') {
      e.preventDefault();
      const step = e.code === 'ArrowUp' || (e.code === 'Tab' && e.shiftKey) ? -1 : 1;
      list[(i + step + list.length) % list.length].focus();
      return true;
    }
    return true; // zwykłe pisanie (z Backspace) zostaje w polu
  }

  nav(n: Nav): void {
    const v = this.view;
    if (v.kind === 'adminLog') {
      const n0 = this.logEntries.length;
      if ((n === 'up' || n === 'down') && n0) {
        this.selected = Math.max(0, Math.min(n0 - 1, this.selected + (n === 'up' ? -1 : 1)));
        this.actions.sfx('move');
        return this.render();
      }
      // Strony (autor 2026-12-10: dziennik bez limitu): ← → albo PgUp / PgDn; ← nowsze, → starsze.
      const step = n === 'left' || n === 'pageUp' ? -1 : n === 'right' || n === 'pageDown' ? 1 : 0;
      if (step) {
        const page = this.logPage + step;
        if (page < 0 || page >= this.logPages) return this.actions.sfx('error');
        this.actions.sfx('move');
        return void this.openLog(false, page);
      }
      if (n === 'confirm') {
        this.actions.sfx('confirm');
        return void this.openLog(true, this.logPage);
      }
      if (n === 'back') {
        this.actions.sfx('back');
        this.go({ kind: 'admin' });
        void this.refreshAdmin();
      }
      return;
    }
    if (v.kind === 'adminProfiles') {
      const n0 = this.adminProfiles.length;
      const p = this.adminProfiles[this.selected];
      if ((n === 'up' || n === 'down') && n0) {
        this.selected = (this.selected + (n === 'up' ? -1 : 1) + n0) % n0;
        this.profSel = this.selected;
        this.actions.sfx('move');
        return this.render();
      }
      if (n === 'confirm' && p) {
        this.actions.sfx('confirm');
        this.profSel = this.selected;
        return this.go({ kind: 'adminProfile', id: p.id, nick: p.nick });
      }
      if (n === 'del' && p) {
        this.profSel = this.selected;
        return this.go({ kind: 'adminDelete', id: p.id, nick: p.nick });
      }
      if (n === 'back') {
        this.actions.sfx('back');
        this.go({ kind: 'admin' });
        void this.refreshAdmin();
      }
      return;
    }
    const isList = v.kind === 'start' || v.kind === 'manage' || v.kind === 'logout' || v.kind === 'admin' || v.kind === 'adminProfile';
    if (isList) {
      const items = this.items();
      if (n === 'up' || n === 'down') {
        this.selected = (this.selected + (n === 'up' ? -1 : 1) + items.length) % items.length;
        this.actions.sfx('move');
        return this.render();
      }
      if (n === 'confirm') {
        this.actions.sfx('confirm');
        return items[this.selected]?.run();
      }
      if (n === 'del') {
        const it = items[this.selected];
        if (v.kind === 'adminProfile') return this.go({ kind: 'adminDelete', id: v.id, nick: v.nick });
        if (v.kind === 'manage' && it?.id) return void this.logout(it.id);
        return;
      }
      if (n === 'back') {
        if (v.kind === 'admin') {
          this.actions.sfx('back');
          return void this.leaveAdmin();
        }
        if (v.kind === 'adminProfile') {
          this.actions.sfx('back');
          return this.openProfiles();
        }
        if (this.client.sessions.length) {
          this.actions.sfx('back');
          return this.actions.cancel();
        }
        return this.actions.sfx('error');
      }
      return;
    }
    if (n === 'confirm') return void this.submit();
    if (n === 'back') {
      this.actions.sfx('back');
      if (v.kind === 'adminPassword' || v.kind === 'adminDelete') this.go({ kind: 'adminProfile', id: v.id, nick: v.nick });
      else if (v.kind === 'adminCreate') {
        this.go({ kind: 'admin' });
        void this.refreshAdmin();
      } else this.go({ kind: this.mode });
    }
  }
}
