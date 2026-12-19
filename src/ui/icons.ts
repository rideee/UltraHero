// SPDX-License-Identifier: GPL-3.0-or-later
import type { Origin } from '../library/entry';
import { note, symbol } from './symbol';

const source: Record<Origin, string> = {
  builtin: '<circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="3"/><path d="M5 11q1-5 6-6m2 14q5-1 6-6"/>',
  metronome: '<path d="M3 21 9 3h6l6 18ZM12 17l8-12M6 16h12"/>',
  stored: '<path d="M5 2h9l5 5v15H5ZM14 2v6h5M9 15h6m-3-3v6"/>',
  linked: '<path d="M2 7V5q0-2 2-2h5l3 3h8q2 0 2 2v10q0 2-2 2H4q-2 0-2-2ZM2 9h20"/>',
};
export const originIcon = (origin: Origin) => symbol('px-icon origin-icon', source[origin], '#98dafa');
export const stemIcon = () => symbol('px-icon stem', '<path d="M2 10v4m5-9v14m5-17v20m5-15v10m5-7v4"/>','#7af4ce');
export const micIcon = () => symbol('px-icon mic', '<rect x="8" y="2" width="8" height="13" rx="4"/><path d="M5 11a7 7 0 0 0 14 0m-7 7v4m-4 0h8"/>','#ffacf0');
export const robotIcon = () => symbol('px-icon robot', '<rect x="3" y="7" width="18" height="14" rx="4" fill="#163456"/><path d="M12 7V3m-1 0h2M8 12v2m8-2v2m-6 3h4M1 12v4m22-4v4"/>','#88e6ff');
export const gaugeIcon = () => symbol('px-icon gauge', '<path d="M3 18a10 10 0 1 1 18 0H3Z"/><path stroke="#ff976f" d="m12 15 5-6"/>','#a1defd');

const svg = (body: string) =>
  `<svg class="kicon" viewBox="0 0 12 12" fill="none" stroke="currentColor" stroke-width="1.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${body}</svg>`;
const speaker = '<path d="M1.5 4.5h2l2.5-2v7l-2.5-2h-2z" fill="currentColor" stroke="none"/>';
/** Głośnik przekreślony (wyciszenie). */
export const muteIcon = svg(`${speaker}<path d="M8 4.5l3 3M11 4.5l-3 3"/>`);
/** Głośnik z falami (głośność). */
export const volumeIcon = svg(`${speaker}<path d="M8 4.2a2.5 2.5 0 0 1 0 3.6M9.6 2.8a4.5 4.5 0 0 1 0 6.4"/>`);
/** Cztery narożniki (pełny ekran). */
export const fullscreenIcon = svg('<path d="M1.5 4V1.5H4M8 1.5h2.5V4M10.5 8v2.5H8M4 10.5H1.5V8"/>');

export const macCtrlGlyph = symbol('kglyph', '<path d="m3 16 9-9 9 9"/>');
export const macCmdGlyph = symbol('kglyph', '<path d="M8 8H5a3 3 0 1 1 3-3v14a3 3 0 1 1-3-3h14a3 3 0 1 1-3 3V5a3 3 0 1 1 3 3Z"/>');
export const musicNoteIcon = symbol('knote', note);
export const sortIcon = () => symbol('ksort','<path d="M5 3v18m-4-4 4 4 4-4M11 5h11m-11 6h8m-8 6h5"/>');
const heart = 'M12 21 3.8 13C-2 6 6 0 12 6.7 18 0 26 6 20.2 13Z';
export const favHeartIcon = () => symbol('kheart', `<path fill="#ff688f" d="${heart}"/>`, '#ffaec2');
export const favHeartOutline = () => symbol('kheart-outline', `<path d="${heart}"/>`);
export const ucIcon = symbol('px-icon uc-coin','<circle cx="12" cy="12" r="10.5" fill="#99611a"/><circle cx="12" cy="12" r="8" fill="#ffd363" stroke="none"/><path stroke="#6b3b06" stroke-width="2.5" d="M8.5 8v5a3.5 3.5 0 0 0 7 0V8"/>','#ffdf83');
export const lockIcon = symbol('stage-lock','<rect x="4" y="10" width="16" height="12" rx="3"/><path d="M7 10V7a5 5 0 0 1 10 0v3M12 15v2"/>');
export const ghostIcon = symbol('mi-ghost','<path d="M4 21V10a8 8 0 0 1 16 0v11l-4-3-4 3-4-3Z"/><path d="M9 10v2m6-2v2"/>','#bda6ff');
