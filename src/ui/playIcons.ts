/**
 * Pikselowe ikonki „czym i jak grał” (autor 2026-12-10): klawiatura, pad, gitara oraz tryb ze strumem
 * i bez strumu (strum przekreślony). Rysowane jako SVG z kwadratów (litera = kolor, kropka = puste), bez
 * zależności od grafik, więc używają ich i gra, i strony /stats oraz /admin.
 */
import type { PlayDevice } from '../game/playStyle';

const O = '#120a24';
type Art = { map: string[]; colors: Record<string, string> };

const KEYBOARD: Art = {
  map: ['OOOOOOOOOOOOO', 'OkWkWkWkWkWkO', 'OkkkkkkkkkkkO', 'OkWkWkWkWkWkO', 'OkkkkkkkkkkkO', 'OkkWWWWWWWkkO', 'OOOOOOOOOOOOO'],
  colors: { O, k: '#3a3266', W: '#d8d2ff' },
};
const GAMEPAD: Art = {
  map: ['.OOOOOOOOOOO.', 'OpppppppppppO', 'OpWpppppppGpO', 'OWWWpppppBpYO', 'OpWpppppppRpO', 'OppppOOOppppO', '.OOOO...OOOO.'],
  colors: { O, p: '#5a4a8f', W: '#d8d2ff', G: '#3ddc84', R: '#ff4a5a', B: '#4fa8ff', Y: '#ffd23f' },
};
const GUITAR: Art = {
  map: ['........OOO..', '.......OrrrO.', 'OO....OrrrrrO', 'OhnnnnnnrwrrO', 'OO....OrrrrrO', '.......OrrrO.', '........OOO..'],
  colors: { O, h: '#d8d2ff', n: '#c08a4a', r: '#e0402a', w: '#ffffff' },
};
const STRUM: Art = {
  map: ['...a...', '..aaa..', 'OOOOOOO', 'OsssssO', 'OOOOOOO', '..aaa..', '...a...'],
  colors: { O, a: '#ff9a2e', s: '#b8c7d9' },
};
// Bez strumu: ten sam strum, przekreślony na czerwono po przekątnej.
const NO_STRUM: Art = {
  map: STRUM.map.map((row, y) => [...row].map((c, x) => (x + y === 6 || x + y === 7 ? 'X' : c)).join('')),
  colors: { ...STRUM.colors, X: '#ff3b4a' },
};

// Trasa koncertowa (kampania, 0.4.64): bus zespołu.
const TOUR: Art = {
  map: ['.OOOOOOOOOOO.', 'OyyyyyyyyyyyO', 'OyWWyWWyWWWyO', 'OyWWyWWyWWWyO', 'OrrrrrrrrrrrO', 'OyyyyyyyyyylO', 'OOkkOOOOOkkOO', '..kk.....kk..'],
  colors: { O, y: '#ffb52e', W: '#a6ecff', r: '#d8402a', l: '#fff6c8', k: '#5b5378' },
};

const cache = new Map<Art, string>();
function draw(art: Art): string {
  let out = cache.get(art);
  if (!out) {
    const w = Math.max(...art.map.map((r) => r.length));
    let rects = '';
    art.map.forEach((row, y) =>
      [...row].forEach((c, x) => {
        if (c !== '.' && art.colors[c]) rects += `<rect x="${x}" y="${y}" width="1" height="1" fill="${art.colors[c]}"/>`;
      }),
    );
    out = `<svg viewBox="0 0 ${w} ${art.map.length}" width="${w}" height="${art.map.length}" shape-rendering="crispEdges" aria-hidden="true">${rects}</svg>`;
    cache.set(art, out);
  }
  return out;
}

const DEVICE_ART: Record<PlayDevice, Art> = { keyboard: KEYBOARD, gamepad: GAMEPAD, guitar: GUITAR };

/** Podpisy (podpowiedź po najechaniu); strony i gra podają je we własnym języku. */
export interface PlayIconLabels {
  device: Record<PlayDevice, string>;
  strum: string;
  noStrum: string;
}

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');

/** Dwie ikonki obok siebie: urządzenie i tryb (wynik bez danych = klawiatura bez strumu). */
export function playIcons(device: PlayDevice | undefined, strum: boolean | undefined, labels: PlayIconLabels): string {
  const d: PlayDevice = device && DEVICE_ART[device] ? device : 'keyboard';
  const title = `${labels.device[d]} · ${strum ? labels.strum : labels.noStrum}`;
  return `<span class="play-icons" title="${esc(title)}" aria-label="${esc(title)}"><span class="pi pi-dev">${draw(DEVICE_ART[d])}</span><span class="pi pi-mode">${draw(strum ? STRUM : NO_STRUM)}</span></span>`;
}

/** Sama ikonka urządzenia (np. przy profilu sterowania w „Kto gra?”). */
export function deviceIcon(device: PlayDevice): string {
  return `<span class="pi">${draw(DEVICE_ART[device] ?? KEYBOARD)}</span>`;
}

/** Sama ikonka trybu: strum albo strum przekreślony. */
export function strumIcon(strum: boolean): string {
  return `<span class="pi">${draw(strum ? STRUM : NO_STRUM)}</span>`;
}

/** Bus = wynik z trasy koncertowej (kampanii). */
export const tourIcon = (): string => draw(TOUR);
