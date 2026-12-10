// Wykresy SVG/HTML do stron /stats i /admin (autor 2026-12-10): jedna seria na wykres, cienkie słupki
// z zaokrąglonym końcem przy danych, 2 px przerwy, przygaszona siatka, podpowiedź po najechaniu.
// Kolory serii sprawdzone walidatorem (ciemne tło #1a1230): fiolet #8b6cf0, pomarańcz #e07a1a.
// SPDX-License-Identifier: GPL-3.0-or-later

import { esc, num } from './common';

export const SERIES = { violet: '#8b6cf0', orange: '#e07a1a' } as const;

/** Ładny górny koniec osi (1, 2, 5 × 10^n). */
function niceMax(v: number): number {
  if (v <= 4) return Math.max(1, Math.ceil(v));
  const p = 10 ** Math.floor(Math.log10(v));
  for (const m of [1, 2, 2.5, 5, 10]) if (m * p >= v) return m * p;
  return 10 * p;
}

/** Słupek z zaokrągloną górą (4 px), płaski przy osi. */
function barPath(x: number, y: number, w: number, h: number): string {
  if (h <= 0) return '';
  const r = Math.min(4, w / 2, h);
  return `M${x},${y + h}V${y + r}Q${x},${y} ${x + r},${y}H${x + w - r}Q${x + w},${y} ${x + w},${y + r}V${y + h}Z`;
}

export interface Bar {
  label: string;
  /** Opis w podpowiedzi (np. pełna data). */
  tip: string;
  value: number;
}

/**
 * Słupki pionowe (np. gry na dzień). Etykiety osi X co `labelEvery` słupków.
 * Zwraca HTML; podpowiedzi podpina `bindTips`.
 */
export function columns(bars: Bar[], opts: { color?: string; unit?: (n: number) => string; labelEvery?: number; height?: number; width?: number; aria: string }): string {
  const W = opts.width ?? 640;
  const H = opts.height ?? 200;
  const padL = 34;
  const padB = 22;
  const padT = 8;
  const max = niceMax(Math.max(0, ...bars.map((b) => b.value)));
  const plotW = W - padL - 4;
  const plotH = H - padB - padT;
  const step = plotW / Math.max(1, bars.length);
  const bw = Math.max(2, Math.min(28, step - 2));
  const color = opts.color ?? SERIES.violet;
  const unit = opts.unit ?? ((n: number) => num(n));
  const every = opts.labelEvery ?? 1;
  const ticks = [0, max / 2, max].filter((v, i, a) => a.indexOf(v) === i && (Number.isInteger(v) || max > 4));
  let svg = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(opts.aria)}">`;
  for (const t of ticks) {
    const y = padT + plotH - (t / max) * plotH;
    svg += `<line class="gl" x1="${padL}" x2="${W}" y1="${y}" y2="${y}"/><text class="axis" x="${padL - 6}" y="${y + 4}" text-anchor="end">${esc(num(Math.round(t)))}</text>`;
  }
  bars.forEach((b, i) => {
    const x = padL + i * step + (step - bw) / 2;
    const h = (b.value / max) * plotH;
    const y = padT + plotH - h;
    // Pole najechania na całą wysokość kolumny (większe niż słupek).
    svg += `<g class="hit" data-tip="${esc(`${b.tip}: ${unit(b.value)}`)}"><rect x="${padL + i * step}" y="${padT}" width="${step}" height="${plotH}" fill="transparent"/>`;
    svg += `<path class="bar" d="${barPath(x, y, bw, h)}" fill="${color}"/></g>`;
    if (i % every === 0 || i === bars.length - 1) svg += `<text class="axis" x="${x + bw / 2}" y="${H - 6}" text-anchor="middle">${esc(b.label)}</text>`;
  });
  svg += `<line class="base" x1="${padL}" x2="${W}" y1="${padT + plotH}" y2="${padT + plotH}"/></svg>`;
  return `<div class="chart">${svg}</div>`;
}

/** Poziome słupki z etykietą po lewej i wartością po prawej (np. najczęściej grane utwory). */
export function hbars(rows: { label: string; sub?: string; value: number }[], opts: { color?: string; unit?: (n: number) => string; empty: string }): string {
  if (!rows.length) return `<p class="empty">${esc(opts.empty)}</p>`;
  const max = Math.max(1, ...rows.map((r) => r.value));
  const unit = opts.unit ?? ((n: number) => num(n));
  const color = opts.color ?? SERIES.violet;
  return `<div class="hbars">${rows
    .map(
      (r) => `<div class="hb hit" data-tip="${esc(`${r.label}${r.sub ? ` · ${r.sub}` : ''}: ${unit(r.value)}`)}">
        <div class="hb-l"><b>${esc(r.label)}</b>${r.sub ? `<span>${esc(r.sub)}</span>` : ''}</div>
        <div class="hb-t"><div class="hb-b" style="width:${Math.max(1.5, (r.value / max) * 100)}%;background:${color}"></div></div>
        <div class="hb-v">${esc(unit(r.value))}</div></div>`,
    )
    .join('')}</div>`;
}

/** Podpowiedzi po najechaniu na elementy `.hit[data-tip]` w `root`. */
export function bindTips(root: HTMLElement): void {
  let tip = document.querySelector<HTMLDivElement>('.tooltip');
  if (!tip) {
    tip = document.createElement('div');
    tip.className = 'tooltip';
    document.body.appendChild(tip);
  }
  const t = tip;
  root.addEventListener('pointermove', (e) => {
    const el = (e.target as Element).closest<HTMLElement | SVGElement>('.hit[data-tip]');
    root.querySelectorAll('.hit.on').forEach((x) => x !== el && x.classList.remove('on'));
    if (!el) {
      t.style.display = 'none';
      return;
    }
    el.classList.add('on');
    t.textContent = el.getAttribute('data-tip');
    t.style.display = 'block';
    const x = Math.min(e.clientX + 14, window.innerWidth - t.offsetWidth - 8);
    t.style.left = `${x}px`;
    t.style.top = `${e.clientY - t.offsetHeight - 10}px`;
  });
  root.addEventListener('pointerleave', () => {
    t.style.display = 'none';
    root.querySelectorAll('.hit.on').forEach((x) => x.classList.remove('on'));
  });
}
