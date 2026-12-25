// Wspólne części stron /stats i /admin (autor 2026-12-10): teksty PL/EN, formatowanie, budowanie HTML.
// SPDX-License-Identifier: GPL-3.0-or-later

import { plainMods, rulesetOf } from '../game/ruleset';
import { playIcons } from '../ui/playIcons';
import type { PlayDevice } from '../game/playStyle';
import '@fontsource/exo-2/latin-400.css';
import '@fontsource/exo-2/latin-ext-400.css';
import '@fontsource/exo-2/latin-700.css';
import '@fontsource/exo-2/latin-ext-700.css';
import '@fontsource/new-rocker/latin-400.css';
import '@fontsource/new-rocker/latin-ext-400.css';
import '@fontsource/jersey-10/latin-400.css';
import '@fontsource/jersey-10/latin-ext-400.css';
import './web.css';
import './neon.css';
import LOGO from '../../assets/ui/neon.webp';

export { LOGO };

export type Lang = 'pl' | 'en';

const LANG_KEY = 'ultrahero.webLang';
export let lang: Lang = (localStorage.getItem(LANG_KEY) as Lang | null) ?? (navigator.language.toLowerCase().startsWith('pl') ? 'pl' : 'en');

export function setLang(l: Lang): void {
  lang = l;
  localStorage.setItem(LANG_KEY, l);
  document.documentElement.lang = l;
}
document.documentElement.lang = lang;

/** Tekst w bieżącym języku: `tr({pl, en})` albo `tr('pl', 'en')`. */
export function tr(pl: string, en: string): string {
  return lang === 'pl' ? pl : en;
}

/** Pikselowe ikonki „czym i jak grał” (autor 2026-12-10) z podpisami w języku strony, od 0.4.22 ze znaczkiem modyfikatorów. */
export function playIconsWeb(device?: PlayDevice, strum?: boolean, mods?: string): string {
  const short = [...(rulesetOf(mods) === 'simple' && strum !== undefined ? [tr('UPR', 'SIM')] : []), ...(plainMods(mods) ? [modsWeb(mods!, true)] : [])].join(' · ');
  const tag = short ? ` <span class="mods-tag" title="${esc([rulesWeb(mods), ...(plainMods(mods) ? [modsWeb(mods!)] : [])].join(' · '))}">${esc(short)}</span>` : '';
  return (
    playIcons(device, strum, {
      device: { keyboard: tr('Klawiatura', 'Keyboard'), gamepad: tr('Pad', 'Gamepad'), guitar: tr('Gitara', 'Guitar') },
      strum: tr('Ze strumem', 'With strum'),
      noStrum: tr('Bez strumu', 'No strum'),
    }) + tag
  );
}

/** Modyfikatory wyniku (`modsKey`) po ludzku; `short` = skróty do tabel. */
export function modsWeb(mods: string, short = false): string {
  const names: Record<string, [string, string, string, string]> = {
    precision: ['Precyzja', 'Precision', 'PREC', 'PREC'],
    sudden: ['Nagła śmierć', 'Sudden death', 'NŚ', 'SD'],
    allStrum: ['Wszystko strumem', 'All strums', 'WS', 'AS'],
    allHopo: ['Wszystko HOPO', 'All HOPOs', 'WH', 'AH'],
    allTap: ['Wszystko tap', 'All taps', 'WT', 'AT'],
    openGreen: ['Open na zielonym', 'Open as green', 'OZ', 'OG'],
  };
  return plainMods(mods)
    .split('+')
    .filter(Boolean)
    .map((p) => (/^t\d+$/.test(p) ? `${p.slice(1)}%` : (names[p]?.[(short ? 2 : 0) + (lang === 'pl' ? 0 : 1)] ?? p)))
    .join(' · ');
}

/** Nazwa tabeli wyników (osobne dla trybu i zestawu modyfikatorów, od 0.4.22). */
export function tableWeb(strum?: boolean, mods?: string): string {
  return [strum ? tr('Ze strumem', 'Strum') : tr('Bez strumu', 'No strum'), rulesWeb(mods), ...(plainMods(mods) ? [modsWeb(mods!)] : [])].join(' · ');
}

/** Zestaw zasad wyniku (od 0.6): wyniki sprzed 0.6 to Uproszczony. */
export function rulesWeb(mods?: string): string {
  return rulesetOf(mods) === 'classic' ? tr('Klasyczny', 'Classic') : tr('Uproszczony', 'Simplified');
}

export const esc = (s: unknown): string =>
  String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);

const locale = (): string => (lang === 'pl' ? 'pl-PL' : 'en-GB');
export const num = (n: number): string => n.toLocaleString(locale());
export const pct = (v: number | null): string => (v == null ? '–' : `${(v * 100).toLocaleString(locale(), { maximumFractionDigits: 1 })}%`);
export const date = (t: number | null): string => (t ? new Date(t).toLocaleDateString(locale(), { day: 'numeric', month: 'short', year: 'numeric' }) : '–');
export const dateTime = (t: number | null): string =>
  t ? new Date(t).toLocaleString(locale(), { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit', second: '2-digit' }) : '–';

/** „5 min temu”, „wczoraj” itd. */
export function ago(t: number | null): string {
  if (!t) return '–';
  const rtf = new Intl.RelativeTimeFormat(locale(), { numeric: 'auto' });
  const s = (t - Date.now()) / 1000;
  const abs = Math.abs(s);
  if (abs < 60) return rtf.format(Math.round(s), 'second');
  if (abs < 3600) return rtf.format(Math.round(s / 60), 'minute');
  if (abs < 86400) return rtf.format(Math.round(s / 3600), 'hour');
  if (abs < 86400 * 30) return rtf.format(Math.round(s / 86400), 'day');
  return date(t);
}

export const DIFF = (d: string): string =>
  ({ expert: tr('Ekspert', 'Expert'), hard: tr('Trudny', 'Hard'), medium: tr('Średni', 'Medium'), easy: tr('Łatwy', 'Easy') })[d] ?? d;
export const INSTR = (i: string): string =>
  ({ guitar: tr('Gitara', 'Guitar'), bass: tr('Bas', 'Bass'), rhythm: tr('Rytmiczna', 'Rhythm'), coop: tr('Gitara (koop.)', 'Guitar (co-op)'), keys: tr('Klawisze', 'Keys') })[i] ?? i;
export const MODE = (m: string): string => ({ solo: 'Solo', versus: tr('Rywalizacja', 'Versus'), coop: tr('Kooperacja', 'Co-op') })[m] ?? m;

/** Gwiazdki jako tekst (pełne i puste). */
export const stars = (n: number, total = 5): string => `<span class="stars" title="${n}/${total}">${'★'.repeat(n)}<i>${'★'.repeat(Math.max(0, total - n))}</i></span>`;

/** Kafel z jedną liczbą. */
export const tile = (label: string, value: string, note = ''): string =>
  `<div class="tile"><div class="tile-v">${value}</div><div class="tile-l">${esc(label)}</div>${note ? `<div class="tile-n">${note}</div>` : ''}</div>`;

/** Nagłówek strony z logo, przełącznikiem języka i linkami. */
export function header(title: string, links: { href: string; label: string }[], extra = ''): string {
  return `<header class="top">
    <a class="brand" href="/"><img src="${LOGO}" alt="Ultra Hero"></a>
    <h1>${esc(title)}</h1>
    <nav>${links.map((l) => `<a href="${l.href}">${esc(l.label)}</a>`).join('')}${extra}
      <button class="lang" data-lang="${lang === 'pl' ? 'en' : 'pl'}">${lang === 'pl' ? 'EN' : 'PL'}</button></nav>
  </header>`;
}


/** Żądanie JSON; błąd z kodem z serwera. */
export async function api<T>(path: string, opts: { method?: string; body?: unknown; token?: string | null } = {}): Promise<T> {
  const r = await fetch(path, {
    method: opts.method ?? 'GET',
    headers: { ...(opts.body !== undefined ? { 'Content-Type': 'application/json' } : {}), ...(opts.token ? { Authorization: `Bearer ${opts.token}` } : {}) },
    body: opts.body !== undefined ? JSON.stringify(opts.body) : undefined,
  });
  const data = (await r.json().catch(() => ({}))) as T & { error?: string };
  if (!r.ok) throw Object.assign(new Error(data.error ?? String(r.status)), { status: r.status, code: data.error });
  return data;
}

/** Wersja gry (z package.json, jak w grze). */
export const VERSION = __APP_VERSION__;
