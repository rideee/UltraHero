// Karaoke u góry ekranu w grze solo (autor 2026-12-11): bez punktacji, dla oglądających.
// SPDX-License-Identifier: GPL-3.0-or-later

import { lyricAt, type LyricLine, type LyricWord } from '../game/lyrics';

const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);

/** Pasek z bieżącą linijką (słowa podświetlają się w rytmie) i mniejszą następną pod spodem. */
/** Kolor i pogrubienie sylaby ze znaczników w tekście (kolor tylko z bezpiecznej listy znaków). */
function wordStyle(w: LyricWord): string {
  const st: string[] = [];
  if (w.color && /^(#[0-9a-f]{3,8}|[a-z]{3,20})$/i.test(w.color)) st.push(`--kc:${w.color}`);
  if (w.bold) st.push('font-weight:700');
  if (w.italic) st.push('font-style:italic');
  return st.length ? ` class="${w.color ? 'kc' : ''}" style="${st.join(';')}"` : '';
}

export class Karaoke {
  private el: HTMLDivElement;
  private lines: LyricLine[] = [];
  private shown: LyricLine | null = null;
  private sung = -1;

  constructor(parent: HTMLElement) {
    this.el = document.createElement('div');
    this.el.className = 'karaoke';
    parent.appendChild(this.el);
  }

  /** Tekst utworu (albo brak); czyści pasek. */
  setLines(lines: LyricLine[] | undefined): void {
    this.lines = lines ?? [];
    this.shown = null;
    this.sung = -1;
    this.el.innerHTML = '';
    this.el.classList.remove('show');
  }

  get hasLyrics(): boolean {
    return this.lines.length > 0;
  }

  /** Co klatkę; `visible` = gra solo z włączoną opcją. Przerysowuje tylko przy zmianie. */
  update(t: number, visible: boolean): void {
    const { line, next } = visible && this.lines.length ? lyricAt(this.lines, t) : { line: null, next: null };
    if (line !== this.shown) {
      this.shown = line;
      this.sung = -1;
      this.el.classList.toggle('show', !!line);
      this.el.innerHTML = line
        ? `<div class="kar-line">${line.words.map((w, i) => `${i && !w.join ? ' ' : ''}<span${wordStyle(w)}>${esc(w.text)}</span>`).join('')}</div>` +
          (next ? `<div class="kar-next">${next.words.map((w, i) => `${i && !w.join ? ' ' : ''}<span${wordStyle(w)}>${esc(w.text)}</span>`).join('')}</div>` : '')
        : '';
    }
    if (!line) return;
    let n = 0;
    while (n < line.words.length && line.words[n]!.time <= t) n++;
    if (n - 1 === this.sung) return;
    this.sung = n - 1;
    this.el.querySelectorAll('.kar-line span').forEach((s, i) => s.classList.toggle('sung', i < n));
  }
}
