import type { Origin } from '../library/entry';

/**
 * Ikony w interfejsie: pochodzenie utworu (grafiki autora) i robot (pikselowy 8×8 rysowany jako SVG z kwadratów;
 * litery w mapie to kolory z palety, kropka = przezroczyste).
 */

import builtinUrl from '../../assets/ui/origin-builtin.webp';
import heartUrl from '../../assets/ui/heart.webp';
import sortUrl from '../../assets/ui/sort.webp';
import linkedUrl from '../../assets/ui/origin-linked.webp';
import metronomeUrl from '../../assets/ui/origin-metronome.webp';
import storedUrl from '../../assets/ui/origin-stored.webp';

type Palette = Record<string, string>;

const OUTLINE = '#120a24';

/**
 * Ikony pochodzenia utworu: grafiki autora (2026-12-09) zamiast tymczasowych 8×8. Płyta z gitarą = utwór
 * dołączony do gry, nuta na tarczy = utwór testowy (metronom), plik z plusem = pliki dodane ręcznie
 * (zapisane w przeglądarce), teczka z nutą = powiązany folder (i folder serwera).
 */
const ORIGIN_ART: Record<Origin, string> = {
  builtin: builtinUrl,
  metronome: metronomeUrl,
  stored: storedUrl,
  linked: linkedUrl,
};

/** Ikona pochodzenia utworu (do wstawienia w HTML). */
export function originIcon(origin: Origin): string {
  return `<img class="px-icon origin-icon" src="${ORIGIN_ART[origin]}" alt="" draggable="false">`;
}

/** Robot: poziom trudności wygenerowany przez grę (z trudniejszego), nie przez autora chartu. */
const ROBOT = {
  map: ['...rr...', '.XXXXXX.', 'XooooooX', 'XoEooEoX', 'XooooooX', 'XoMMMMoX', '.XXXXXX.', '.XX..XX.'],
  colors: { X: OUTLINE, o: '#b8c7d9', E: '#4fd8ff', M: '#4a5a70', r: '#ff4a5a' } as Palette,
};
let robotSvg = '';

/** Osobna ścieżka partii (autor 2026-12-11): głośnik z falami, pikselowy 8×8. */
const STEM_ICON = {
  map: ['...k....', '..kk..w.', 'kkkk.w..', 'kkkk.w.w', 'kkkk.w.w', 'kkkk.w..', '..kk..w.', '...k....'],
  colors: { k: '#c8e4ff', w: '#7dff9a' } as Record<string, string>,
};
let stemSvg = '';
export function stemIcon(): string {
  if (!stemSvg) {
    let rects = '';
    STEM_ICON.map.forEach((row, y) => {
      [...row].forEach((c, x) => {
        if (c !== '.') rects += `<rect x="${x}" y="${y}" width="1" height="1" fill="${STEM_ICON.colors[c]}"/>`;
      });
    });
    stemSvg = `<svg class="px-icon stem" viewBox="0 0 8 8" shape-rendering="crispEdges" aria-hidden="true">${rects}</svg>`;
  }
  return stemSvg;
}

/** Karaoke (autor 2026-12-11): mikrofon, pikselowy 8×8. */
const MIC_ICON = {
  map: ['..ggg...', '.gwwwg..', '.gwwwg..', '.gwwwg..', 'k.ggg.k.', '.k...k..', '..kkk...', '...k....'],
  colors: { g: '#ff8ad8', w: '#ffd6f2', k: '#c8c2ee' } as Record<string, string>,
};
let micSvg = '';
export function micIcon(): string {
  if (!micSvg) {
    let rects = '';
    MIC_ICON.map.forEach((row, y) => {
      [...row].forEach((c, x) => {
        if (c !== '.') rects += `<rect x="${x}" y="${y}" width="1" height="1" fill="${MIC_ICON.colors[c]}"/>`;
      });
    });
    micSvg = `<svg class="px-icon mic" viewBox="0 0 8 8" shape-rendering="crispEdges" aria-hidden="true">${rects}</svg>`;
  }
  return micSvg;
}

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


/** Ocena trudności przez grę (0.4.49): pikselowy wskaźnik (tarcza z wskazówką), 8×8. */
const GAUGE = ['........', '..####..', '.#....#.', '#..R...#', '#...R..#', '#...o..#', '.######.', '........'];
let gaugeSvg = '';
export function gaugeIcon(): string {
  if (!gaugeSvg) {
    const colors: Record<string, string> = { '#': '#8fd0ff', R: '#ff6a5a', o: '#ffd23f' };
    let rects = '';
    GAUGE.forEach((row, y) => [...row].forEach((c, x) => c !== '.' && (rects += `<rect x="${x}" y="${y}" width="1" height="1" fill="${colors[c]}"/>`)));
    gaugeSvg = `<svg class="px-icon gauge" viewBox="0 0 8 8" shape-rendering="crispEdges" aria-hidden="true">${rects}</svg>`;
  }
  return gaugeSvg;
}

// Drobne ikonki skrótów (podpowiedzi w menu głównym, wskaźnik głośności): obrys w kolorze tekstu, 12×12.
const svg = (body: string) =>
  `<svg class="kicon" viewBox="0 0 12 12" fill="none" stroke="currentColor" stroke-width="1.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${body}</svg>`;
const speaker = '<path d="M1.5 4.5h2l2.5-2v7l-2.5-2h-2z" fill="currentColor" stroke="none"/>';
/** Głośnik przekreślony (wyciszenie). */
export const muteIcon = svg(`${speaker}<path d="M8 4.5l3 3M11 4.5l-3 3"/>`);
/** Głośnik z falami (głośność). */
export const volumeIcon = svg(`${speaker}<path d="M8 4.2a2.5 2.5 0 0 1 0 3.6M9.6 2.8a4.5 4.5 0 0 1 0 6.4"/>`);
/** Cztery narożniki (pełny ekran). */
export const fullscreenIcon = svg('<path d="M1.5 4V1.5H4M8 1.5h2.5V4M10.5 8v2.5H8M4 10.5H1.5V8"/>');

// Pikselowe znaki klawiszy Maca (autor 2026-12-10: skrót ⌃⌘F w tym samym pikselowym stylu co VT323,
// której brakuje tych znaków). Siatka 7×7, kolor tekstu, bez wygładzania.
const glyph = (rows: string[]) =>
  `<svg class="kglyph" viewBox="0 0 7 7" shape-rendering="crispEdges" aria-hidden="true"><path fill="currentColor" d="${rows
    .flatMap((r, y) => [...r].map((c, x) => (c === '#' ? `M${x} ${y}h1v1h-1z` : '')))
    .join('')}"/></svg>`;
/** ⌃ (Control). */
export const macCtrlGlyph = glyph(['.......', '...#...', '..#.#..', '.#...#.', '#.....#', '.......', '.......']);
/** ⌘ (Command). */
export const macCmdGlyph = glyph(['##...##', '#.#.#.#', '.#####.', '..#.#..', '.#####.', '#.#.#.#', '##...##']);

/** Pikselowa nuta (muzyka w menu, autor 2026-12-10): ósemka z chorągiewką, 7×9, kolor tekstu. */
export const musicNoteIcon = `<svg class="knote" viewBox="0 0 7 9" shape-rendering="crispEdges" aria-hidden="true"><path fill="currentColor" d="${[
  '...##..',
  '...#.#.',
  '...#..#',
  '...#..#',
  '...#.#.',
  '...#...',
  '.###...',
  '####...',
  '.##....',
]
  .flatMap((r, y) => [...r].map((ch, x) => (ch === '#' ? `M${x} ${y}h1v1h-1z` : '')))
  .join('')}"/></svg>`;

/** Serduszko ulubionych (grafika autora 2026-12-11, 21×19 pikseli). */
/** Ikonka sortowania z grafiki autora (2026-12-11), przycisk sortowania w wyborze utworu. */
export function sortIcon(): string {
  return `<img class="ksort" src="${sortUrl}" alt="" draggable="false">`;
}

export function favHeartIcon(): string {
  return `<img class="kheart" src="${heartUrl}" alt="" draggable="false">`;
}

/** Kontur serduszka (obrys z `heart.webp` piksel po pikselu) przy utworach spoza ulubionych: wskazówka, że można kliknąć (autor 2026-12-11). */
export function favHeartOutline(): string {
  return `<svg class="kheart-outline" viewBox="0 0 21 19" shape-rendering="crispEdges" aria-hidden="true"><path fill="currentColor" d="M4 0h1v1h-1zM5 0h1v1h-1zM6 0h1v1h-1zM7 0h1v1h-1zM13 0h1v1h-1zM14 0h1v1h-1zM15 0h1v1h-1zM16 0h1v1h-1zM3 1h1v1h-1zM8 1h1v1h-1zM12 1h1v1h-1zM17 1h1v1h-1zM2 2h1v1h-1zM9 2h1v1h-1zM11 2h1v1h-1zM18 2h1v1h-1zM1 3h1v1h-1zM10 3h1v1h-1zM19 3h1v1h-1zM0 4h1v1h-1zM20 4h1v1h-1zM0 5h1v1h-1zM20 5h1v1h-1zM0 6h1v1h-1zM20 6h1v1h-1zM0 7h1v1h-1zM20 7h1v1h-1zM0 8h1v1h-1zM20 8h1v1h-1zM1 9h1v1h-1zM19 9h1v1h-1zM2 10h1v1h-1zM18 10h1v1h-1zM3 11h1v1h-1zM17 11h1v1h-1zM4 12h1v1h-1zM16 12h1v1h-1zM5 13h1v1h-1zM15 13h1v1h-1zM6 14h1v1h-1zM14 14h1v1h-1zM7 15h1v1h-1zM13 15h1v1h-1zM8 16h1v1h-1zM12 16h1v1h-1zM9 17h1v1h-1zM11 17h1v1h-1zM10 18h1v1h-1z"/></svg>`;
}

// Ultcoin (kampania, 0.4.53): pikselowa moneta 8×8 z literą U; zastępcza, aż będzie grafika (prompt w docs/kampania.md).
const UC = ['..####..', '.#oooo#.', '#oUooUo#', '#oUooUo#', '#oUooUo#', '#ooUUoo#', '.#oooo#.', '..####..'];
function ucSvg(): string {
  const colors: Record<string, string> = { '#': '#b8860b', o: '#ffd23f', U: '#8a5a00' };
  let rects = '';
  UC.forEach((row, y) => [...row].forEach((c, x) => c !== '.' && (rects += `<rect x="${x}" y="${y}" width="1" height="1" fill="${colors[c]}"/>`)));
  return `<svg class="px-icon uc-coin" viewBox="0 0 8 8" shape-rendering="crispEdges" aria-hidden="true">${rects}</svg>`;
}
/** Ikonka Ultcoina (UC). */
export const ucIcon = ucSvg();
