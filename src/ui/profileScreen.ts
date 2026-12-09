import { t, type TKey } from '../i18n';
import { ProfileError, type AdminProfile, type Profile, type ProfileClient } from '../profiles';
import { esc, Screen, type Nav } from './screens';

/**
 * Ekran profili (po „naciśnij dowolny klawisz”, decyzje autora 2026-12-09): wybór gracza z listy i hasło,
 * zakładanie profilu (każdy może), wylogowanie, panel administratora (lista profili, nowe hasło, usuwanie,
 * nowy profil). Bez profilu nie da się grać, więc bez zalogowania nie ma powrotu do menu.
 */

export interface ProfileActions {
  client: ProfileClient;
  /** Zalogowano (albo założono profil): gra wczytuje wyniki gracza i wraca do menu. */
  loggedIn(): void;
  /** Powrót bez zmiany (tylko gdy ktoś jest zalogowany). */
  cancel(): void;
  sfx(kind: 'move' | 'confirm' | 'back' | 'error'): void;
}

type View =
  | { kind: 'list' }
  | { kind: 'login'; nick: string }
  | { kind: 'create' }
  | { kind: 'adminLogin' }
  | { kind: 'admin' }
  | { kind: 'adminCreate' }
  | { kind: 'adminPassword'; id: string; nick: string }
  | { kind: 'adminDelete'; id: string; nick: string };

interface Field {
  name: string;
  label: TKey;
  type: 'text' | 'password';
}

const ERRORS = ['nick', 'password', 'repeat', 'taken', 'login', 'blocked', 'network', 'admin', 'missing'];

function errorText(e: unknown): string {
  const code = e instanceof ProfileError ? e.code : 'unknown';
  return ERRORS.includes(code) ? t(`pf.err.${code}` as TKey) : t('pf.err.unknown', { code });
}

export class ProfileScreen extends Screen {
  private view: View = { kind: 'list' };
  private profiles: Profile[] = [];
  private adminProfiles: AdminProfile[] = [];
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
      if (act === 'ok') this.submit();
      if (act === 'back') this.nav('back');
    });
    this.el.addEventListener('input', (e) => {
      const input = e.target as HTMLInputElement;
      if (input.name) this.values[input.name] = input.value;
    });
  }

  /** Otwiera listę profili (pobiera ją z serwera). */
  async open(): Promise<void> {
    this.go({ kind: 'list' });
    await this.refresh();
  }

  private get client(): ProfileClient {
    return this.actions.client;
  }

  private async refresh(): Promise<void> {
    try {
      if (this.view.kind === 'admin') this.adminProfiles = await this.client.adminList();
      else this.profiles = await this.client.list();
    } catch (e) {
      this.error = errorText(e);
    }
    this.selected = Math.min(this.selected, this.rowCount() - 1);
    this.render();
  }

  private go(view: View, keepNotice = false): void {
    this.view = view;
    this.selected = 0;
    this.error = '';
    if (!keepNotice) this.notice = '';
    this.values = {};
    this.render();
  }

  // --- Lista i panel: pozycje ---

  private listItems(): { label: string; run: () => void }[] {
    const items = this.profiles.map((p) => ({
      label: p.nick + (this.client.profile?.id === p.id ? ' ✔' : ''),
      run: () => this.go({ kind: 'login', nick: p.nick }),
    }));
    items.push({ label: t('pf.new'), run: () => this.go({ kind: 'create' }) });
    if (this.client.profile) {
      items.push({
        label: t('pf.logout', { nick: this.client.profile.nick }),
        run: () => void this.client.logout().then(() => this.refresh()),
      });
    }
    if (this.client.admin !== 'off') items.push({ label: t('pf.admin'), run: () => this.go({ kind: 'adminLogin' }) });
    return items;
  }

  private adminItems(): { label: string; run: () => void; profile?: AdminProfile }[] {
    const items: { label: string; run: () => void; profile?: AdminProfile }[] = this.adminProfiles.map((p) => ({
      label: p.nick,
      profile: p,
      run: () => this.go({ kind: 'adminPassword', id: p.id, nick: p.nick }),
    }));
    items.push({ label: t('pf.new'), run: () => this.go({ kind: 'adminCreate' }) });
    items.push({
      label: t('pf.adminExit'),
      run: () => void this.client.adminLogout().then(() => (this.go({ kind: 'list' }), this.refresh())),
    });
    return items;
  }

  private rowCount(): number {
    return this.view.kind === 'admin' ? this.adminItems().length : this.listItems().length;
  }

  // --- Formularze ---

  private fields(): Field[] {
    switch (this.view.kind) {
      case 'login':
        return [{ name: 'password', label: 'pf.password', type: 'password' }];
      case 'create':
      case 'adminCreate':
        return [
          { name: 'nick', label: 'pf.nick', type: 'text' },
          { name: 'password', label: 'pf.password', type: 'password' },
          { name: 'repeat', label: 'pf.repeat', type: 'password' },
        ];
      case 'adminLogin':
        return this.client.admin === 'setup'
          ? [
              { name: 'password', label: 'pf.password', type: 'password' },
              { name: 'repeat', label: 'pf.repeat', type: 'password' },
            ]
          : [{ name: 'password', label: 'pf.password', type: 'password' }];
      case 'adminPassword':
        return [
          { name: 'password', label: 'pf.password', type: 'password' },
          { name: 'repeat', label: 'pf.repeat', type: 'password' },
        ];
      default:
        return [];
    }
  }

  private formTitle(): string {
    const v = this.view;
    switch (v.kind) {
      case 'login':
        return t('pf.loginTitle', { nick: v.nick });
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
    const needsRepeat = this.fields().some((f) => f.name === 'repeat');
    if (needsRepeat && val('password') !== val('repeat')) {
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
          await this.client.login(v.nick, val('password'));
          this.actions.sfx('confirm');
          return this.actions.loggedIn();
        case 'create':
          await this.client.create(val('nick'), val('password'));
          this.actions.sfx('confirm');
          return this.actions.loggedIn();
        case 'adminLogin':
          await this.client.adminLogin(val('password'));
          this.actions.sfx('confirm');
          this.go({ kind: 'admin' });
          return this.refresh();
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
      this.go({ kind: 'admin' }, true);
      await this.refresh();
    } catch (e) {
      this.error = errorText(e);
      this.actions.sfx('error');
      // Sesja administratora wygasła: z powrotem do hasła.
      if (e instanceof ProfileError && e.code === 'admin') this.go({ kind: 'adminLogin' });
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
    if (v.kind === 'list') {
      const items = this.listItems();
      const empty = this.profiles.length ? '' : `<div class="pf-info">${esc(t('pf.empty'))}</div>`;
      this.el.innerHTML =
        `<div class="menu-box pf-box"><div class="menu-title">${esc(t('pf.title'))}</div>${empty}` +
        items.map((it, i) => `<div class="menu-item${i === this.selected ? ' sel' : ''}" data-i="${i}">${esc(it.label)}</div>`).join('') +
        `${err}</div><div class="screen-hint">${esc(t(this.client.profile ? 'pf.hintCancel' : 'pf.hint'))}</div>`;
      return;
    }
    if (v.kind === 'admin') {
      const items = this.adminItems();
      const date = (ms: number | null) => (ms ? new Date(ms).toLocaleDateString() : '—');
      this.el.innerHTML =
        `<div class="screen-title">${esc(t('pf.adminTitle'))}</div>` +
        `<div class="screen-panel pf-admin">` +
        items
          .map(
            (it, i) =>
              `<div class="pf-arow${i === this.selected ? ' sel' : ''}" data-i="${i}"><span class="pf-anick">${esc(it.label)}</span>` +
              (it.profile ? `<span class="pf-ameta">${esc(t('pf.adminMeta', { created: date(it.profile.created), seen: date(it.profile.lastSeen), n: it.profile.parts }))}</span>` : '') +
              `</div>`,
          )
          .join('') +
        `${note}${err}</div><div class="screen-hint">${esc(t('pf.adminHint'))}</div>`;
      return;
    }
    if (v.kind === 'adminDelete') {
      this.el.innerHTML =
        `<div class="menu-box pf-box"><div class="menu-title">${esc(t('pf.adminTitle'))}</div>` +
        `<div class="pf-info">${esc(t('pf.deleteConfirm', { nick: v.nick }))}</div>` +
        `<div class="pf-buttons"><button data-act="ok" class="pf-danger">${esc(t('pf.delete'))}</button> <button data-act="back">${esc(t('pf.cancel'))}</button></div>${err}</div>` +
        `<div class="screen-hint">${esc(t('pf.confirmHint'))}</div>`;
      return;
    }
    const fields = this.fields();
    const info = v.kind === 'create' || v.kind === 'adminCreate' ? `<div class="pf-info">${esc(t('pf.createInfo'))}</div>` : '';
    this.el.innerHTML =
      `<div class="menu-box pf-box pf-form"><div class="menu-title">${esc(this.formTitle())}</div>${info}` +
      fields
        .map(
          (f) =>
            `<label class="pf-field"><span>${esc(t(f.label))}</span><input class="ss-search" name="${f.name}" type="${f.type}" maxlength="${f.name === 'nick' ? 16 : 128}" ` +
            `autocomplete="${f.type === 'password' ? (v.kind === 'login' || v.kind === 'adminLogin' ? 'current-password' : 'new-password') : 'off'}" spellcheck="false" value="${esc(this.values[f.name] ?? '')}"></label>`,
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

  private inputs(): HTMLInputElement[] {
    return [...this.el.querySelectorAll<HTMLInputElement>('input')];
  }

  /** Klawiatura w polach tekstowych: Enter dalej / zatwierdź, strzałki i Tab między polami, Esc wróć. */
  key(e: KeyboardEvent): boolean {
    const input = (e.target as HTMLElement).closest?.('input');
    if (!input || !this.el.contains(input)) return false;
    const list = this.inputs();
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
    if (v.kind === 'list' || v.kind === 'admin') {
      const count = this.rowCount();
      if (n === 'up' || n === 'down') {
        this.selected = (this.selected + (n === 'up' ? -1 : 1) + count) % count;
        this.actions.sfx('move');
        return this.render();
      }
      if (n === 'confirm') {
        const items = v.kind === 'admin' ? this.adminItems() : this.listItems();
        this.actions.sfx('confirm');
        return items[this.selected]?.run();
      }
      if (n === 'del' && v.kind === 'admin') {
        const p = this.adminItems()[this.selected]?.profile;
        if (p) this.go({ kind: 'adminDelete', id: p.id, nick: p.nick });
        return;
      }
      if (n === 'back') {
        if (v.kind === 'admin') {
          this.actions.sfx('back');
          return void this.client.adminLogout().then(() => (this.go({ kind: 'list' }), this.refresh()));
        }
        if (this.client.profile) {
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
      const toAdmin = v.kind === 'adminCreate' || v.kind === 'adminPassword' || v.kind === 'adminDelete';
      this.go(toAdmin ? { kind: 'admin' } : { kind: 'list' });
      void this.refresh();
    }
  }
}
