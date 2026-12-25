// Ekran filtrów biblioteki (autor 2026-12-25, 0.6.16): z lewej grupy, z prawej wartości z liczbą utworów.
// SPDX-License-Identifier: GPL-3.0-or-later

import { t, type TKey } from '../i18n';
import type { LibraryEntry } from '../library/entry';
import { FILTER_GROUPS, filterCount, groupValues, matchesFilter, toggleValue, type FilterContext, type FilterGroup, type FilterValue, type SongFilter } from '../library/songFilter';
import { favHeartIcon, micIcon } from './icons';
import { esc, Screen, type Nav } from './screens';

export interface FilterRequest {
  songs: readonly LibraryEntry[];
  ctx: FilterContext;
  filter: SongFilter;
  /** Grupy, które mają sens w tym miejscu (kampania nie filtruje np. po postępach). */
  groups?: readonly FilterGroup[];
  /** Zamknięcie ekranu: wybrany filtr. */
  done(f: SongFilter): void;
}

/** Napis wartości; wspólny z podsumowaniem filtra na liście utworów. */
export function filterLabel(group: FilterGroup, value: string): string {
  switch (group) {
    case 'list':
    case 'charter': return value;
    case 'decade': return t('flt.decade.v', { y: value });
    case 'level': return t('flt.level.v', { n: value });
    case 'instrument': return t(`inst.${value}` as TKey);
    default: return t(`flt.${group}.${value}` as TKey);
  }
}

export function filterSummary(f: SongFilter): string {
  return FILTER_GROUPS.flatMap((g) => (f[g] ?? []).map((v) => filterLabel(g, v))).join(', ');
}

/** Lewa kolumna: grupy i na końcu WYCZYŚĆ. */
export class FilterScreen extends Screen {
  private req: FilterRequest | null = null;
  private filter: SongFilter = {};
  private side: 'groups' | 'values' = 'groups';
  private at = 0;
  private row = 0;
  private values: FilterValue[] = [];

  constructor(parent: HTMLElement, private sfx: (kind: 'move' | 'confirm' | 'back' | 'error') => void) {
    super(parent, 'filters');
    this.el.addEventListener('click', (e) => {
      const el = e.target as HTMLElement;
      const g = el.closest<HTMLElement>('[data-g]'), v = el.closest<HTMLElement>('[data-v]');
      if (g) {
        this.at = Number(g.dataset.g);
        this.side = 'groups';
        this.row = 0;
        if (this.at === this.groups.length) return this.clear();
        this.sfx('move');
        this.render();
      } else if (v) {
        this.side = 'values';
        this.row = Number(v.dataset.v);
        this.toggle();
      }
    });
  }

  private get groups(): readonly FilterGroup[] {
    return (this.req?.groups ?? FILTER_GROUPS).filter((g) => (g !== 'progress' || this.req?.ctx.progress) && (g !== 'list' || this.req?.ctx.lists?.size));
  }

  start(req: FilterRequest): void {
    this.req = req;
    this.filter = { ...req.filter };
    this.side = 'groups';
    this.at = this.row = 0;
  }

  private clear(): void {
    if (!filterCount(this.filter)) return this.sfx('error');
    this.filter = {};
    this.sfx('back');
    this.render();
  }

  private toggle(): void {
    const v = this.values[this.row];
    if (!v) return this.sfx('error');
    this.filter = toggleValue(this.filter, this.groups[this.at], v.value);
    this.sfx('confirm');
    this.render();
  }

  nav(n: Nav): void {
    const inValues = this.side === 'values';
    const step = n === 'up' ? -1 : n === 'down' ? 1 : n === 'pageUp' ? -8 : n === 'pageDown' ? 8 : 0;
    if (step) {
      const max = inValues ? this.values.length - 1 : this.groups.length;
      const now = inValues ? this.row : this.at, next = Math.max(0, Math.min(max, now + step));
      if (next === now) return;
      if (inValues) this.row = next;
      else { this.at = next; this.row = 0; }
      this.sfx('move');
      return this.render();
    }
    if (n === 'del') return this.clear();
    if (n === 'back' || n === 'alt' || (n === 'left' && inValues)) {
      this.sfx('back');
      if (inValues && n !== 'alt') { this.side = 'groups'; return this.render(); }
      return this.req?.done(this.filter);
    }
    if (n === 'confirm' && inValues) return this.toggle();
    if ((n === 'confirm' || n === 'right') && !inValues) {
      if (this.at === this.groups.length) return this.clear();
      if (!this.values.length) return this.sfx('error');
      this.side = 'values';
      this.sfx('move');
      this.render();
    }
  }

  render(): void {
    const { songs, ctx } = this.req ?? { songs: [], ctx: {} };
    const group = this.groups[this.at];
    this.values = group ? groupValues(songs, group, this.filter, ctx) : [];
    this.row = Math.max(0, Math.min(this.values.length - 1, this.row));
    const top = this.el.querySelector('.flt-values')?.scrollTop ?? 0;
    const left = songs.filter((e) => matchesFilter(e, this.filter, ctx)).length;
    const cls = (side: 'groups' | 'values', i: number) => (this.side === side ? (side === 'groups' ? this.at : this.row) === i ? ' sel' : '' : side === 'groups' && this.at === i ? ' cur' : '');
    const groups = this.groups.map((g, i) => {
      const n = this.filter[g]?.length ?? 0;
      return `<div class="flt-g${cls('groups', i)}" data-g="${i}"><span>${esc(t(`flt.${g}` as TKey))}</span><small>${n ? esc(n === 1 ? filterLabel(g, this.filter[g]![0]) : String(n)) : ''}</small></div>`;
    }).join('');
    const any = filterCount(this.filter) > 0;
    const values = this.values.map((v, i) => {
      const on = this.filter[group]?.includes(v.value);
      const icon = v.value === 'favorite' ? favHeartIcon() : v.value === 'lyrics' ? micIcon() : '';
      return `<div class="flt-v${cls('values', i)}${on ? ' on' : ''}${v.count ? '' : ' none'}" data-v="${i}" role="checkbox" aria-checked="${!!on}"><i></i><span>${icon}${esc(filterLabel(group, v.value))}</span><b>${v.count}</b></div>`;
    }).join('');
    this.el.innerHTML =
      `<div class="hx-frame flt-frame"><div class="hx-title">${esc(t('flt.title'))}</div><div class="flt-sum">${esc(t('flt.left', { n: left, all: songs.length }))}</div>` +
      `<div class="flt-cols"><div class="flt-groups">${groups}<div class="flt-g flt-clear${cls('groups', this.groups.length)}${any ? '' : ' none'}" data-g="${this.groups.length}">${esc(t('flt.clear'))}</div></div>` +
      `<div class="flt-values">${values || `<div class="ss-empty">${esc(t(group ? 'flt.empty' : 'flt.clearHint'))}</div>`}</div></div></div>` +
      `<div class="screen-hint"><span>${esc(t(this.side === 'values' ? 'flt.hintValues' : 'flt.hint'))}</span></div>`;
    const box = this.el.querySelector<HTMLElement>('.flt-values')!;
    box.scrollTop = top;
    if (this.side === 'values') this.el.querySelector('.flt-v.sel')?.scrollIntoView({ block: 'nearest' });
    else box.scrollTop = 0;
  }
}
