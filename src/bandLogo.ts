// Zespół gracza (autor 2026-12-25, 0.6.22): nazwa, znak i kolor; na ekranie sceny, w kampanii i na stronie gracza.
// SPDX-License-Identifier: GPL-3.0-or-later

export interface Band {
  name: string;
  logo: number;
  color: number;
}
export const BAND_NAME_MAX = 24;
export const BAND_COLORS = ['#43deff', '#a45cff', '#ff5fa2', '#ffb02e', '#5dff9b', '#ff4d4d'] as const;
/** Znaki w polu 24 × 24, wypełniane regułą evenodd. */
export const BAND_LOGOS = [
  // Błyskawica, gwiazda, płomień, korona, kostka z falą, czaszka, skrzydła, diament.
  'M14 1 4 14h6l-2 9 11-14h-7Z',
  'M12 1.5l3.1 6.9 7.4.8-5.5 5 1.6 7.3L12 17.7 5.4 21.500 7 14.200 1.500 9.200l7.400-.8Z',
  'M12 1c1 4 6 6 6 12a6 6 0 0 1-12 0c0-3 1.500-4 2-6 1.500 1 2 2 2 3.500C12 8 12.500 4 12 1ZM12 14c-1.500 1.500-2 2.300-2 3.300a2 2 0 0 0 4 0c0-1-.5-1.800-2-3.300Z',
  'M2 6l5 5 5-8 5 8 5-5-2 12H4ZM4.500 20h15v2h-15Z',
  'M12 22C8 19 2 11 2 6c0-3 5-4 10-4s10 1 10 4c0 5-6 13-10 16ZM6 9c2-3 4-3 6 0s4 3 6 0v2.500c-2 3-4 3-6 0s-4-3-6 0Z',
  'M12 2c-6 0-9 4-9 8.500 0 3 1.500 5 3.500 6V21h11v-4.500c2-1 3.500-3 3.500-6C21 6 18 2 12 2ZM8.500 9a2.200 2.200 0 1 1 0 4.400 2.200 2.200 0 0 1 0-4.400Zm7 0a2.200 2.200 0 1 1 0 4.400 2.200 2.200 0 0 1 0-4.400ZM12 13.500l1.300 2.500h-2.600ZM9.500 18.500h1V21h-1Zm4 0h1V21h-1Z',
  'M12 8c2-4 6-5 11-5-1 3-2 4-4 5 1 0 2 0 3-.5-1 2.500-3 3.500-5 4 .8.3 1.500.3 2.500 0-1.500 2.500-4 3-5.500 3L12 20l-2-5.500c-1.500 0-4-.5-5.500-3 1 .3 1.700.3 2.500 0-2-.5-4-1.500-5-4 1 .5 2 .5 3 .5-2-1-3-2-4-5 5 0 9 1 11 5Z',
  'M6 2h12l5 7-11 13L1 9ZM7 4 4 8.500h5L12 4Zm5 0 3 4.500h5L17 4ZM4.500 10.500 12 19l-2.800-8.500Zm10.300 0L12 19l7.500-8.500Z',
] as const;

export function cleanBand(v: unknown): Band | undefined {
  const b = v as Partial<Band> | null;
  if (!b || typeof b !== 'object' || typeof b.name !== 'string') return undefined;
  const name = b.name.replace(/\s+/g, ' ').trim().slice(0, BAND_NAME_MAX);
  const inside = (n: unknown, max: number): number => (Number.isInteger(n) && (n as number) >= 0 && (n as number) < max ? (n as number) : 0);
  return name ? { name, logo: inside(b.logo, BAND_LOGOS.length), color: inside(b.color, BAND_COLORS.length) } : undefined;
}

export const bandSvg = (b: { logo: number; color: number }): string =>
  `<svg class="band-logo" viewBox="0 0 24 24" aria-hidden="true"><path fill-rule="evenodd" fill="${BAND_COLORS[b.color]}" d="${BAND_LOGOS[b.logo]}"/></svg>`;
