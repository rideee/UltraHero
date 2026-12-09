import type { Origin } from '../library/entry';

/**
 * Małe pikselowe ikony 8×8 rysowane jako SVG z kwadratów (ostre krawędzie przy każdym powiększeniu).
 * Litery w mapie to kolory z palety ikony; kropka = przezroczyste.
 */

type Palette = Record<string, string>;

const OUTLINE = '#120a24';

const ICONS: Record<Origin, { map: string[]; colors: Palette }> = {
  // Metronom: utwór testowy do kalibracji.
  metronome: {
    map: ['...XX...', '..XooX.w', '..XoowX.', '.XoowoX.', '.XowooX.', 'XoowoooX', 'XhhhhhhX', 'XXXXXXXX'],
    colors: { X: OUTLINE, o: '#b9b3dc', h: '#7d74b8', w: '#ffe36a' },
  },
  // Kostka gitarowa: utwór dołączony do gry.
  builtin: {
    map: ['.XXXXXX.', 'XhhooooX', 'XhoooooX', 'XoooooOX', '.XoooOX.', '.XooOOX.', '..XoOX..', '...XX...'],
    colors: { X: OUTLINE, h: '#fff2a8', o: '#ffd23f', O: '#c98f12' },
  },
  // Dyskietka: utwór zapisany w przeglądarce.
  stored: {
    map: ['XXXXXXX.', 'XoKKoKoX', 'XoKKoKoX', 'XooooooX', 'XowwwwoX', 'XowllloX', 'XowwwwoX', 'XXXXXXXX'],
    colors: { X: OUTLINE, o: '#3ddc5a', K: '#145a2a', w: '#f2f0ff', l: '#9a96b8' },
  },
  // Teczka: utwór z powiązanego folderu na dysku.
  linked: {
    map: ['XXX.....', 'XhhXXXXX', 'XhhhhhhX', 'XooooooX', 'XooooooX', 'XooooooX', 'XOOOOOOX', 'XXXXXXXX'],
    colors: { X: OUTLINE, h: '#9fd4ff', o: '#3fa9ff', O: '#1f6fc0' },
  },
};

const cache = new Map<Origin, string>();

/** SVG ikony pochodzenia utworu (do wstawienia w HTML). */
export function originIcon(origin: Origin): string {
  let svg = cache.get(origin);
  if (!svg) {
    const { map, colors } = ICONS[origin];
    let rects = '';
    map.forEach((row, y) => {
      [...row].forEach((c, x) => {
        if (c !== '.') rects += `<rect x="${x}" y="${y}" width="1" height="1" fill="${colors[c]}"/>`;
      });
    });
    svg = `<svg class="px-icon" viewBox="0 0 8 8" shape-rendering="crispEdges" aria-hidden="true">${rects}</svg>`;
    cache.set(origin, svg);
  }
  return svg;
}

/** Robot: poziom trudności wygenerowany przez grę (z trudniejszego), nie przez autora chartu. */
const ROBOT = {
  map: ['...rr...', '.XXXXXX.', 'XooooooX', 'XoEooEoX', 'XooooooX', 'XoMMMMoX', '.XXXXXX.', '.XX..XX.'],
  colors: { X: OUTLINE, o: '#b8c7d9', E: '#4fd8ff', M: '#4a5a70', r: '#ff4a5a' } as Palette,
};
let robotSvg = '';

export function robotIcon(): string {
  if (!robotSvg) {
    let rects = '';
    ROBOT.map.forEach((row, y) => {
      [...row].forEach((c, x) => {
        if (c !== '.') rects += `<rect x="${x}" y="${y}" width="1" height="1" fill="${ROBOT.colors[c]}"/>`;
      });
    });
    robotSvg = `<svg class="px-icon robot" viewBox="0 0 8 8" shape-rendering="crispEdges" aria-hidden="true">${rects}</svg>`;
  }
  return robotSvg;
}

