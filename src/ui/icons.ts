import type { Origin } from '../library/entry';

/**
 * Ikony w interfejsie: pochodzenie utworu (grafiki autora) i robot (pikselowy 8×8 rysowany jako SVG z kwadratów;
 * litery w mapie to kolory z palety, kropka = przezroczyste).
 */

import builtinUrl from '../../assets/ui/origin-builtin.webp';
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

