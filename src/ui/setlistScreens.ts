// Setlisty (autor 2026-12-17, 0.4.33): wpisywanie nazwy i przeglądarka zapisanych setlist (MOJE / WSZYSTKIE
// publiczne na serwerze) z szukaniem i autorem.
// SPDX-License-Identifier: GPL-3.0-or-later

import { t } from '../i18n';
import type { SavedSetlistInfo } from '../game/setlist';
import { esc, formatScore, Screen, type Nav } from './screens';

/** Okienko z jednym polem tekstowym (nazwa setlisty). Enter = zatwierdź, Esc / Backspace przy pustym = wróć. */
export class TextPromptScreen extends Screen {
  private title = '';
  private value = '';
  private onOk: (v: string) => void = () => {};
  private input: HTMLInputElement | null = null;

  constructor(
    parent: HTMLElement,
    private onBack: () => void,
    private max = 40,
  ) {
    super(parent, 'textprompt');
  }

  open(title: string, value: string, onOk: (v: string) => void): void {
    this.title = title;
    this.value = value;
    this.onOk = onOk;
  }

  render(): void {
    this.el.innerHTML =
      `<div class="menu-box tp-box"><div class="menu-title">${esc(this.title)}</div>` +
      `<input class="tp-input" maxlength="${this.max}" spellcheck="false" autocomplete="off" value="${esc(this.value)}">` +
      `<div class="tp-hint">${esc(t('sl.nameHint'))}</div></div>`;
    this.input = this.el.querySelector('input');
    this.input!.addEventListener('input', () => (this.value = this.input!.value));
    requestAnimationFrame(() => {
      this.input?.focus({ preventScroll: true });
      this.input?.select();
    });
  }

  key(e: KeyboardEvent): boolean {
    // Pisanie (litery, spacja, Backspace z tekstem, strzałki w poziomie) zostaje w polu.
    if ((e.code === 'Backspace' && this.value) || e.code === 'Delete' || e.code === 'ArrowLeft' || e.code === 'ArrowRight' || e.code === 'Home' || e.code === 'End' || (e.key.length === 1 && !e.ctrlKey && !e.metaKey && !e.altKey)) {
      if (document.activeElement !== this.input) this.input?.focus({ preventScroll: true });
      return true;
    }
    return false;
  }

  nav(n: Nav): void {
    if (n === 'confirm') {
      const v = this.value.trim();
      if (v) this.onOk(v.slice(0, this.max));
    } else if (n === 'back') this.onBack();
  }
}

export type SetlistTab = 'mine' | 'all';

export interface SetlistBrowserActions {
  /** Setlisty zakładki (szukanie `q`); MOJE = gracza (prywatne i publiczne), WSZYSTKIE = publiczne na serwerze. */
  load(tab: SetlistTab, q: string): Promise<SavedSetlistInfo[]>;
  /** Czy jest zakładka WSZYSTKIE (serwer). */
  hasAll(): boolean;
  pick(s: SavedSetlistInfo): void;
  remove(s: SavedSetlistInfo): Promise<void>;
  back(): void;
  sfx(kind: 'move' | 'confirm' | 'back' | 'error'): void;
}

/** Przeglądarka setlist pod WCZYTAJ: zakładki, szukanie, tabela (nazwa, autor, utwory, grana, rekord). */
export class SetlistBrowserScreen extends Screen {
  tab: SetlistTab = 'mine';
  private list: SavedSetlistInfo[] | null = null;
  private sel = 0;
  private q = '';
  private token = 0;
  private timer = 0;
  private confirmDel: string | null = null;
  private search: HTMLInputElement | null = null;

  constructor(
    parent: HTMLElement,
    private actions: SetlistBrowserActions,
  ) {
    super(parent, 'setlistbrowse');
    this.el.addEventListener('click', (e) => {
      const el = e.target as HTMLElement;
      const tb = el.closest<HTMLElement>('[data-tab]');
      if (tb) return this.setTab(tb.dataset.tab as SetlistTab);
      const row = el.closest<HTMLElement>('[data-i]');
      if (row) {
        const i = Number(row.dataset.i);
        if (i === this.sel) return this.nav('confirm');
        this.sel = i;
        this.markSel();
      }
    });
  }

  show(): void {
    this.q = '';
    this.sel = 0;
    this.confirmDel = null;
    if (!this.actions.hasAll()) this.tab = 'mine';
    super.show();
    void this.reload();
  }

  private async reload(): Promise<void> {
    const token = ++this.token;
    this.list = null;
    this.renderList();
    try {
      const l = await this.actions.load(this.tab, this.q);
      if (token !== this.token) return;
      this.list = l;
    } catch {
      if (token !== this.token) return;
      this.list = [];
    }
    this.sel = Math.min(this.sel, Math.max(0, this.list.length - 1));
    this.renderList();
  }

  render(): void {
    const tabs = (['mine', 'all'] as SetlistTab[])
      .filter((x) => x === 'mine' || this.actions.hasAll())
      .map((x) => `<span data-tab="${x}" class="${x === this.tab ? 'on' : ''}">${esc(t(x === 'mine' ? 'sl.tabMine' : 'sl.tabAll'))}</span>`)
      .join('');
    this.el.innerHTML =
      `<div class="hx-frame slb-frame"><div class="hx-title">${esc(t('sl.load'))}</div>` +
      `<div class="hx-bar"><div class="hx-tabs">${tabs}</div><label class="hx-searchbox"><span class="hx-lupa">⌕</span>` +
      `<input class="hx-search" type="search" spellcheck="false" autocomplete="off" placeholder="${esc(t('sl.searchPh'))}" value="${esc(this.q)}"></label></div>` +
      `<div class="slb-head"><span></span><span>${esc(t('sl.col.name'))}</span><span>${esc(t('sl.col.author'))}</span><span>${esc(t('sl.col.songs'))}</span><span>${esc(t('sl.col.plays'))}</span><span>${esc(t('sl.col.best'))}</span></div>` +
      `<div class="hx-list slb-list"></div></div>` +
      `<div class="screen-hint">${esc(t(this.tab === 'mine' ? 'sl.browseHintMine' : 'sl.browseHint'))}</div>`;
    this.search = this.el.querySelector('.hx-search');
    this.search!.addEventListener('input', () => {
      this.q = this.search!.value;
      window.clearTimeout(this.timer);
      this.timer = window.setTimeout(() => {
        this.sel = 0;
        void this.reload();
      }, 300);
    });
    this.search!.focus({ preventScroll: true });
    this.renderList();
  }

  private renderList(): void {
    const box = this.el.querySelector<HTMLElement>('.slb-list');
    if (!box) return;
    if (!this.list) {
      box.innerHTML = `<div class="slb-note">${esc(t('sl.boardLoading'))}</div>`;
      return;
    }
    if (!this.list.length) {
      box.innerHTML = `<div class="slb-note">${esc(t(this.q ? 'sl.searchNone' : this.tab === 'mine' ? 'sl.noneMine' : 'sl.noneAll'))}</div>`;
      return;
    }
    box.innerHTML = this.list
      .map((s, i) => {
        const lock = s.public ? '' : `<em class="slb-priv">${esc(t('sl.private'))}</em>`;
        const del = this.confirmDel === s.id ? `<div class="slb-del">${esc(t('sl.delConfirm', { name: s.name }))}</div>` : '';
        const songs = s.items.map((x) => x.title).join(' · ');
        return (
          `<div class="slb-row${i === this.sel ? ' sel' : ''}" data-i="${i}"><span class="slb-mark"></span>` +
          `<span class="slb-n"><b>${esc(s.name)}</b>${lock}<i>${esc(songs)}</i></span>` +
          `<span class="slb-a">${esc(s.author || t('gh.local'))}</span><span class="slb-c">${s.items.length}</span><span class="slb-p">${s.plays}</span>` +
          `<span class="slb-b">${s.best != null ? `${formatScore(s.best)}<em>${esc(s.bestNick || t('gh.local'))}</em>` : '–'}</span>${del}</div>`
        );
      })
      .join('');
    this.markSel();
  }

  private markSel(): void {
    this.el.querySelectorAll('.slb-row').forEach((r, i) => r.classList.toggle('sel', i === this.sel));
    this.el.querySelector('.slb-row.sel')?.scrollIntoView({ block: 'nearest' });
  }

  private setTab(tab: SetlistTab): void {
    if (tab === this.tab || (tab === 'all' && !this.actions.hasAll())) return;
    this.tab = tab;
    this.sel = 0;
    this.confirmDel = null;
    this.actions.sfx('move');
    this.render();
    void this.reload();
  }

  key(e: KeyboardEvent): boolean {
    if ((e.code === 'Backspace' && this.search?.value) || (e.key.length === 1 && !e.ctrlKey && !e.metaKey && !e.altKey)) {
      if (document.activeElement !== this.search) this.search?.focus({ preventScroll: true });
      return true;
    }
    return false;
  }

  nav(n: Nav): void {
    const len = this.list?.length ?? 0;
    if (n === 'left' || n === 'right') return this.setTab(n === 'left' ? 'mine' : 'all');
    if (n === 'up' || n === 'down' || n === 'pageUp' || n === 'pageDown') {
      if (!len) return;
      const step = n === 'up' ? -1 : n === 'down' ? 1 : n === 'pageUp' ? -8 : 8;
      const next = Math.max(0, Math.min(len - 1, this.sel + step));
      if (next === this.sel) return;
      this.sel = next;
      this.confirmDel = null;
      this.actions.sfx('move');
      this.renderList();
      return;
    }
    const s = this.list?.[this.sel];
    if (n === 'confirm') {
      if (!s) return this.actions.sfx('error');
      return this.actions.pick(s);
    }
    if (n === 'del') {
      // Usuwanie tylko swoich (MOJE), drugie Del potwierdza.
      if (!s || this.tab !== 'mine') return this.actions.sfx('error');
      if (this.confirmDel !== s.id) {
        this.confirmDel = s.id;
        this.actions.sfx('move');
        return this.renderList();
      }
      this.confirmDel = null;
      void this.actions.remove(s).then(() => this.reload());
      return;
    }
    if (n === 'back') {
      if (this.confirmDel) {
        this.confirmDel = null;
        return this.renderList();
      }
      this.actions.back();
    }
  }
}
