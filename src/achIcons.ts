/**
 * Medale osiągnięć (0.5.80): rysunek 24×24 zależny od rodzaju i kolor stopnia. Własne rysunki, bez cudzych grafik.
 * SPDX-License-Identifier: GPL-3.0-or-later
 */
const NOTE = 'M9 18V6l10-2v11.5M9 9.5l10-2M9 18a2.6 2.2 0 1 1-5.2 0A2.6 2.2 0 0 1 9 18Zm10-2.500a2.600 2.200 0 1 1-5.200 0 2.600 2.200 0 0 1 5.200 0Z';
const D: Record<string, string> = {
  plays: 'M12 3a3 3 0 0 1 3 3v5a3 3 0 0 1-6 0V6a3 3 0 0 1 3-3ZM6 11a6 6 0 0 0 12 0M12 17v4M8.500 21h7',
  hours: 'M12 3.500a8.500 8.500 0 1 1 0 17 8.500 8.500 0 0 1 0-17ZM12 7v5.200l3.500 2.300',
  songs: NOTE,
  again: 'M19 9A7.500 7.500 0 0 0 5.500 8M5 15a7.500 7.500 0 0 0 13.500 1M5 3.500V8h4.500M19 20.500V16h-4.500',
  day: 'M4 6h16v14H4ZM4 10.500h16M8.500 3.500V8M15.500 3.500V8M9 15l2.200 2.200L15.500 13',
  star: 'M12 3.200l2.700 5.600 6.100.8-4.500 4.200 1.200 6.100L12 17l-5.500 2.900 1.200-6.100L3.200 9.600l6.100-.8Z',
  target: 'M12 3.500a8.500 8.500 0 1 1 0 17 8.500 8.500 0 0 1 0-17ZM12 8a4 4 0 1 1 0 8 4 4 0 0 1 0-8ZM12 1.500V6M12 18v4.500M1.500 12H6M18 12h4.500',
  chain: 'M10 14.500 14.500 10M8.500 11 6 13.500a3.500 3.500 0 0 0 5 5L13.500 16M10.500 8 13 5.500a3.500 3.500 0 0 1 5 5L15.500 13',
  bolt: 'M13.500 2.500 5 13.500h6l-1 8 9-12h-6.500Z',
  guitar: 'M20.500 3.500 13 11M18 2.500l3.500 3.500M13.500 10.500c1.500 1.500.500 3-.500 4s0 2.500-1.500 4.500-5 2.500-6.800.700S3 14.500 5 13s3.500-.500 4.500-1.500 2.500-2.500 4-1ZM8.500 15.500h.010',
  ghost: 'M5 20.500V11a7 7 0 0 1 14 0v9.500l-2.300-2-2.400 2-2.300-2-2.300 2-2.400-2ZM9.500 11h.010M14.500 11h.010',
  list: 'M9 6h11M9 12h11M9 18h11M4.500 6h.010M4.500 12h.010M4.500 18h.010',
  skull: 'M12 3a8 8 0 0 0-8 8c0 2.800 1.300 4.300 3 5.300V20h10v-3.700c1.700-1 3-2.500 3-5.300a8 8 0 0 0-8-8ZM9 12h.010M15 12h.010M12 15v1M10 20v-2M14 20v-2',
  speed: 'M4 18a9 9 0 1 1 16 0M12 15l4.500-5.500M12 15h.010',
  mods: 'M5 7h9M18 7h1M5 17h1M10 17h9M16 4.800v4.400M8 14.800v4.400',
  level: 'M12 3 20 9.500 12 21 4 9.500ZM4 9.500h16M9 9.500 12 21l3-11.500L12 3Z',
  bus: 'M3 7h14l4 5v5H3ZM3 12h18M8 7v5M13 7v5M7 19.500a2 2 0 1 0 0-4 2 2 0 0 0 0 4ZM17 19.500a2 2 0 1 0 0-4 2 2 0 0 0 0 4Z',
  coin: 'M12 3.500a8.500 8.500 0 1 1 0 17 8.500 8.500 0 0 1 0-17ZM8.500 8v4.500a3.500 3.500 0 0 0 7 0V8',
  bag: 'M5 8h14l1 12.500H4ZM8.500 10.500V7a3.500 3.500 0 0 1 7 0v3.500',
  friends: 'M8.500 11a3 3 0 1 0 0-6 3 3 0 0 0 0 6ZM2.500 19.500c0-3.500 2.500-5.500 6-5.500s6 2 6 5.500M16 11a2.500 2.500 0 1 0-1-4.800M17 14c2.700.300 4.500 2.300 4.500 5.500',
  long: 'M4 6v12M20 6v12M4 12h16M8 9l-3.500 3L8 15M16 9l3.500 3-3.500 3',
};
/** Rysunek i stopień: 1 brąz, 2 srebro, 3 złoto, 4 Ultra. */
const LOOK: Record<string, [string, 1 | 2 | 3 | 4]> = {
  plays1: ['plays', 1], plays10: ['plays', 1], plays100: ['plays', 2], plays200: ['plays', 3], plays500: ['plays', 4],
  hours1: ['hours', 1], hours10: ['hours', 2], hours30: ['hours', 4],
  songs25: ['songs', 1], songs100: ['songs', 2], songs200: ['songs', 4], again10: ['again', 1], day15: ['day', 2], allDiff: ['level', 2], parts3: ['guitar', 2], long: ['long', 2],
  five1: ['star', 1], stars250: ['star', 2], stars1000: ['star', 3], blue1: ['star', 2], blue10: ['star', 3], blue50: ['star', 4],
  acc100: ['target', 4], fc: ['chain', 2], fc10: ['chain', 3], combo500: ['chain', 2], combo1000: ['chain', 4], expertS: ['skull', 4], ultraAll: ['bolt', 2], soloClean: ['guitar', 2], ghost: ['ghost', 1], setlist: ['list', 1],
  sudden: ['skull', 2], tempo125: ['speed', 2], tempo150: ['speed', 4], precision: ['target', 2], mods3: ['mods', 3],
  level5: ['level', 1], level10: ['level', 2], level25: ['level', 3], level50: ['level', 4],
  camp1: ['bus', 1], camp3: ['bus', 2], camp5: ['bus', 3], campClean: ['bus', 4], campFinale: ['plays', 3], campStars: ['star', 4], guest1: ['friends', 1],
  uc10: ['coin', 1], uc50: ['coin', 1], uc100: ['coin', 2], uc500: ['coin', 3], uc1000: ['coin', 4], ucTour: ['coin', 3],
  spent50: ['bag', 1], spent100: ['bag', 2], spent200: ['bag', 3], shop1: ['bag', 1], shop10: ['bag', 2], shop25: ['bag', 4],
};
export const tierOf = (id: string): number => LOOK[id]?.[1] ?? 1;
export const hasMedal = (id: string): boolean => id in LOOK && LOOK[id]![0] in D;
export const medal = (id: string): string =>
  `<span class="medal t${tierOf(id)}" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="${D[LOOK[id]?.[0] ?? 'star']}"/></svg></span>`;
