// Okno ze szczegółami utworu (autor 2026-12-18, 0.4.56): te same informacje co panel w wyborze utworu, opisane słowami.
// SPDX-License-Identifier: GPL-3.0-or-later

import { DIFFICULTIES, INSTRUMENTS } from '../formats/model';
import type { ScoreRecord } from '../game/highScores';
import { t } from '../i18n';
import { audioUnsupported, difficultyLabel, hasPartStem, instrumentLabel, type LibraryEntry, type Part } from '../library/entry';
import type { BoardRow } from '../profiles';
import { micIcon, robotIcon, stemIcon } from './icons';
import { esc, formatScore, formatTime, nickHtml } from './screens';
import { fileDifficulty, gameDifficulty } from './songSelect';

export interface SongInfo {
  entry: LibraryEntry;
  /** Partia, którą się gra. */
  part: Part;
  best: ScoreRecord | null;
  /** Rekord serwera; undefined = jeszcze się wczytuje. */
  record?: BoardRow | null;
}

/** Pasek trudności z `songSelect.ts` razem z opisem, który tam jest w dymku. */
function rating(html: string): string {
  const box = document.createElement('div');
  box.innerHTML = html;
  const el = box.querySelector<HTMLElement>('[data-tip]');
  return el ? `<div class="si-rate"><b>${esc(el.dataset.tip ?? '')}</b>${html}<span>${esc(el.dataset.tipText ?? '')}</span></div>` : '';
}

export function songInfoHtml(s: SongInfo, art: string | null): string {
  const e = s.entry;
  const row = (label: string, value: string): string => `<div class="si-row"><span>${esc(label)}</span><b>${value}</b></div>`;
  const score = (r: { score: number; rank: string }, who = ''): string => `${who ? `${nickHtml(who)} · ` : ''}${formatScore(r.score)} <em class="rank-${esc(r.rank)}">(${esc(r.rank)})</em>`;
  const parts = INSTRUMENTS.filter((i) => e.parts.some((p) => p.instrument === i))
    .map((i) => {
      const levels = DIFFICULTIES.flatMap((d) => {
        const ps = e.parts.filter((p) => p.instrument === i && p.difficulty === d);
        if (!ps.length) return ['<span class="si-empty" aria-hidden="true">–</span>'];
        const gen = ps.every((p) => p.generated);
        const on = i === s.part.instrument && d === s.part.difficulty;
        return [`<span class="si-lv${on ? ' on' : ''}${gen ? ' gen' : ''}">${gen ? robotIcon() : ''}${esc(difficultyLabel(d))}</span>`];
      }).join('');
      return `<div class="si-part"><span>${hasPartStem(e, i) ? stemIcon() : ''}${esc(instrumentLabel(i))}</span>${levels}</div>`;
    })
    .join('');
  const facts = [e.album, e.year, e.genre].filter(Boolean).map(esc).join(' · ');
  const notes = [
    s.part.generated ? robotIcon() + esc(t('ss.generated')) : '',
    hasPartStem(e, s.part.instrument) ? stemIcon() + esc(t('ss.stem')) : '',
    e.lyrics ? micIcon() + esc(t('ss.karaoke')) : '',
    audioUnsupported(e) ? esc(t('ss.unsupported', { files: e.audioNames.join(', ') })) : '',
  ].filter(Boolean);
  return (
    `<div class="si-head"><div class="si-art">${art ? `<img src="${esc(art)}" alt="">` : ''}</div><div class="si-main">` +
    `<div class="si-title">${esc(e.title)}</div><div class="si-artist">${esc(e.artist)}</div>` +
    (facts ? `<div class="si-facts">${facts}</div>` : '') +
    (e.charter ? `<div class="si-facts">${esc(t('ss.charter', { name: e.charter }))}</div>` : '') +
    row(t('ss.length'), e.lengthMs ? formatTime(e.lengthMs / 1000) : esc(t('ss.none'))) +
    row(t('ss.best'), s.best ? score(s.best) : esc(t('ss.none'))) +
    row(t('ss.record'), s.record === undefined ? '…' : s.record ? score(s.record, s.record.nick) : esc(t('ss.none'))) +
    `</div></div><div class="si-parts">${parts}</div>` +
    rating(fileDifficulty(e.intensity[s.part.instrument])) +
    rating(gameDifficulty(e, s.part.instrument)) +
    (notes.length ? `<div class="si-notes">${notes.map((n) => `<div>${n}</div>`).join('')}</div>` : '')
  );
}
