// SPDX-License-Identifier: GPL-3.0-or-later
/** Artwork and attributes are internal constants. Keep an intrinsic size even outside the game's CSS. */
export function symbol(cls: string, art: string, color = 'currentColor', width = 10, height = width): string {
  return `<svg class="${cls}" width="${width}" height="${height}" viewBox="0 0 24 24" fill="none" stroke="${color}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${art}</svg>`;
}

export const trophy = '<path d="M6 3h12v5c0 10-12 10-12 0ZM6 5H2c0 5 2 7 5 7m11-7h4c0 5-2 7-5 7m-5 4v5m-5 0h10"/>';
export const note = '<path d="M9 17V5l12-3v12M9 9l12-3"/><g fill="currentColor" stroke="none"><ellipse cx="6" cy="18" rx="4" ry="3.5"/><ellipse cx="18" cy="15" rx="4" ry="3.5"/></g>';
