// Bus zespołu (autor 2026-12-25, 0.6.22): z każdą ukończoną trasą lepszy, od starego vana po piętrowy autokar. Sam obrazek.
// SPDX-License-Identifier: GPL-3.0-or-later

/** Ukończone trasy potrzebne na kolejne wozy. */
export const BUS_AT = [0, 1, 3, 5, 8] as const;
export const busTier = (tours: number): number => BUS_AT.filter((n) => tours >= n).length - 1;

const wheel = (x: number, y = 86, r = 11): string => `<circle cx="${x}" cy="${y}" r="${r}" fill="#050b1b"/><circle cx="${x}" cy="${y}" r="${r * 0.55}" fill="#9fc6dd"/><circle cx="${x}" cy="${y}" r="${r * 0.25}" fill="#213353"/>`;
const panes = (from: number, to: number, y: number, h: number, w = 19): string => {
  let out = '';
  for (let x = from; x + w <= to; x += w + 3) out += `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="2" fill="#12233f"/><path d="M${x + 2} ${y + h - 2}l${w * 0.5} ${-h + 4}h4l${-w * 0.5} ${h - 4}Z" fill="#5fc4ea" opacity=".35"/>`;
  return out;
};
const lamps = (x: number, y: number): string => `<rect x="${x - 5}" y="${y}" width="6" height="6" rx="2" fill="#f6ffdf"/>`;

/** Wóz 200 × 100 (przód z prawej). `color` = kolor zespołu. */
export function busSvg(tier: number, color = '#43deff'): string {
  const shadow = '<ellipse cx="100" cy="93" rx="88" ry="5" fill="#000" opacity=".45"/>';
  const body = [
    // Stary van: rdza, łata na drzwiach i bagażnik na dachu.
    `<path d="M38 84V44q0-6 7-6h78q7 0 11 6l14 19 14 5q4 2 4 7v9Z" fill="#8c95a4"/><path d="M38 70h128v14H38Z" fill="#6d5a50"/><path d="M52 76l10 8H44Zm58-4 12 12h-20Z" fill="#a65e34" opacity=".8"/>
     <rect x="48" y="30" width="62" height="7" rx="2" fill="#4b3a2c"/><path d="M52 30l8-10h22l6 10Z" fill="#5d6f55"/>${panes(46, 116, 44, 15)}<path d="M121 44h7l12 17h-19Z" fill="#12233f"/><rect x="84" y="63" width="22" height="13" fill="${color}" opacity=".5"/>${lamps(164, 70)}${wheel(66)}${wheel(142)}`,
    // Van po remoncie: lakier w kolorze zespołu.
    `<path d="M32 84V40q0-7 8-7h84q8 0 12 7l13 21 16 5q5 2 5 7v11Z" fill="#dfe9f3"/><path d="M32 62h134v22H32Z" fill="${color}"/><path d="M32 62h134v3H32Z" fill="#0a1730"/>${panes(40, 118, 39, 17)}<path d="M121 39h8l13 20h-21Z" fill="#12233f"/>${lamps(168, 68)}${wheel(62)}${wheel(144)}`,
    // Mikrobus z przyczepką na sprzęt.
    `<rect x="6" y="46" width="44" height="36" rx="3" fill="#1b2948"/><path d="M6 66h44v5H6Z" fill="${color}"/><path d="M50 78h10" stroke="#8fa4bd" stroke-width="3"/>${wheel(28, 87, 8)}
     <path d="M60 84V32q0-7 7-7h92q9 0 12 8l12 26q3 5 3 10v15Z" fill="#e8f1f8"/><path d="M60 58h124l3 9v6H60Z" fill="${color}"/>${panes(67, 156, 32, 19)}<path d="M158 32h4l11 21h-15Z" fill="#12233f"/>${lamps(185, 70)}${wheel(86)}${wheel(164)}`,
    // Autokar.
    `<path d="M10 84V28q0-8 8-8h152q10 0 14 9l7 27v28Z" fill="#141f3c"/><path d="M10 60h181v24H10Z" fill="#0c1530"/><path d="M10 56h180l1 6H10ZM30 84 78 56h16L46 84Z" fill="${color}"/>${panes(17, 162, 26, 24, 21)}<path d="M164 26h9q5 0 7 6l6 20h-22Z" fill="#23466b"/>${lamps(190, 68)}${wheel(42)}${wheel(66)}${wheel(162)}<path d="M24 20h40v-4H28Z" fill="#8fa4bd"/>`,
    // Piętrowy autokar ze światłami i anteną.
    `<path d="M6 84V14q0-8 8-8h162q10 0 13 9l6 37v32Z" fill="#0d1733"/><path d="M6 44h187l1 6H6ZM6 74h189v3H6Z" fill="${color}"/>${panes(12, 164, 12, 25, 21)}${panes(12, 140, 53, 17, 21)}<path d="M166 12h8q6 0 8 6l5 19h-21Zm0 41h27l1 17h-28Z" fill="#23466b"/>
     <path d="M20 6h24V1H24ZM150 6V-4M146-1h8" stroke="#8fa4bd" stroke-width="2" fill="#8fa4bd"/><path d="M8 81h185" stroke="#fff" stroke-width="2" stroke-dasharray="2 6"/>${lamps(195, 66)}${wheel(38)}${wheel(62)}${wheel(162)}`,
  ][Math.max(0, Math.min(4, tier))]!;
  return `<svg class="bus-art" viewBox="0 -6 200 106" aria-hidden="true" stroke-linejoin="round">${shadow}${body}</svg>`;
}
