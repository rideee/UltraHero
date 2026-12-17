// Pikselowe ikonki przycisków w podpowiedziach (autor 2026-12-16): progi gitary, strum, krzyżak, A B X Y, LB, View.
// Teksty z `i18n.ts` niosą znaczniki `nazwa` (`iconToken`), a `esc` w `screens.ts` zamienia je na SVG.
// SPDX-License-Identifier: GPL-3.0-or-later

type Icon = { map: string[]; colors: Record<string, string> };

// Obrys w ciemniejszym odcieniu koloru ikonki (autor 2026-12-16: czarny obrys znikał na ciemnym tle podpowiedzi).
const FRET = (c: string, l: string, d: string): Icon => ({
  map: ['.ddddddd.', 'dllllllld', 'dcccccccd', 'dcccccccd', 'dcccccccd', '.ddddddd.'],
  colors: { l, c, d },
});

const CIRCLE = ['..kkkkk..', '.kccccck.', 'kccccccck', 'kccccccck', 'kccccccck', 'kccccccck', 'kccccccck', '.kccccck.', '..kkkkk..'];
const LETTERS: Record<string, string[]> = {
  A: ['.#.', '#.#', '###', '#.#', '#.#'],
  B: ['##.', '#.#', '##.', '#.#', '##.'],
  X: ['#.#', '#.#', '.#.', '#.#', '#.#'],
  Y: ['#.#', '#.#', '.#.', '.#.', '.#.'],
  L: ['#..', '#..', '#..', '#..', '###'],
  R: ['##.', '#.#', '##.', '#.#', '#.#'],
};
/** Okrągły przycisk z literą (kolory jak na padzie Xbox). */
function face(letter: string, c: string, k: string): Icon {
  const rows = CIRCLE.map((r) => [...r]);
  LETTERS[letter]!.forEach((lr, y) => [...lr].forEach((ch, x) => ch === '#' && (rows[y + 2]![x + 3] = 'w')));
  return { map: rows.map((r) => r.join('')), colors: { k, c, w: '#ffffff' } };
}
/** Bumper z napisem (LB). */
function bumper(a: string, b: string): Icon {
  const rows = ['.kkkkkkkkk.', ...Array.from({ length: 5 }, () => 'kgggggggggk'), '.kkkkkkkkk.'].map((r) => [...r]);
  LETTERS[a]!.forEach((lr, y) => [...lr].forEach((ch, x) => ch === '#' && (rows[y + 1]![x + 2] = 'w')));
  LETTERS[b]!.forEach((lr, y) => [...lr].forEach((ch, x) => ch === '#' && (rows[y + 1]![x + 6] = 'w')));
  return { map: rows.map((r) => r.join('')), colors: { k: '#8a83a8', g: '#5b5478', w: '#ffffff' } };
}

const ICONS: Record<string, Icon> = {
  g0: FRET('#3cd03c', '#a4f59a', '#1f8a2a'),
  g1: FRET('#e23b3b', '#ff9e8e', '#981e2a'),
  g2: FRET('#3a8ef0', '#9fd2ff', '#1f4fa8'),
  g3: FRET('#f2c12e', '#fff09a', '#b07a12'),
  g4: FRET('#f2862a', '#ffc58a', '#a84a12'),
  strum: { map: ['.kkkkkkk.', 'kwwwwwwwk', 'kgggggggk', 'kdddddddk', '.kkkkkkk.'], colors: { k: '#57516e', w: '#e8e4f6', g: '#a59fbe', d: '#7d7798' } },
  dpad: { map: ['..kkk..', '..kwk..', 'kkkwkkk', 'kwwwwwk', 'kkkwkkk', '..kwk..', '..kkk..'], colors: { k: '#6d6788', w: '#d8d2ee' } },
  A: face('A', '#3fae3f', '#226a22'),
  B: face('B', '#d8413a', '#83211c'),
  X: face('X', '#3a7fd8', '#1e4a8a'),
  Y: face('Y', '#e0b52a', '#8a6a10'),
  LB: bumper('L', 'B'),
  RB: bumper('R', 'B'),
  view: {
    map: ['.kkkkkkk.', 'kgggggggk', 'kgwwwgggk', 'kgwgwwwgk', 'kgwwwgwgk', 'kgggwwwgk', '.kkkkkkk.'],
    colors: { k: '#8a83a8', g: '#5b5478', w: '#ffffff' },
  },
};

const cache = new Map<string, string>();
/** SVG ikonki (wysokość w CSS `.bicon`, piksele bez wygładzania). */
export function buttonIconSvg(name: string): string {
  let s = cache.get(name);
  if (s) return s;
  const icon = ICONS[name];
  if (!icon) return name;
  const w = icon.map[0]!.length;
  const h = icon.map.length;
  let rects = '';
  icon.map.forEach((row, y) =>
    [...row].forEach((c, x) => {
      if (c !== '.') rects += `<rect x="${x}" y="${y}" width="1" height="1" fill="${icon.colors[c]}"/>`;
    }),
  );
  s = `<svg class="bicon bicon-${name}" viewBox="0 0 ${w} ${h}" style="width:${w}px;height:${h}px" shape-rendering="crispEdges" aria-hidden="true">${rects}</svg>`;
  cache.set(name, s);
  return s;
}

const TOKEN = /(\w+)/g;
/** Zamienia znaczniki ikon w gotowym HTML na SVG. */
export function iconize(html: string): string {
  return html.replace(TOKEN, (_m, name: string) => buttonIconSvg(name));
}
/** Tekst bez ikon (dla `title`, `aria-label` itp.). */
export function stripIcons(text: string): string {
  return text.replace(TOKEN, (_m, name: string) => name);
}
