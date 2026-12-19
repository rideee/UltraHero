// SPDX-License-Identifier: GPL-3.0-or-later
import { symbol } from './symbol';

const keys = new Map<string,string>();
const frets = ['#6bf289','#ff7581','#66bcff','#ffdb62','#ff9848'];
frets.forEach((color,i)=>keys.set('g'+i,symbol('bicon bicon-g'+i,
  '<rect x="2" y="5" width="20" height="14" rx="6" fill="#101d30"/><rect x="6" y="9" width="12" height="6" rx="3" fill="'+color+'" stroke="none"/>',color)));
for (const [label, color] of Object.entries({A:frets[0],B:frets[1],X:frets[2],Y:frets[3],LB:'#ecf5ff',RB:'#ecf5ff'})) {
  const wide = label.length > 1;
  keys.set(label, `<svg class="bicon bicon-${label}" width="${wide?15:10}" height="10" viewBox="0 0 ${wide?36:24} 24" aria-hidden="true">
    <rect x="1" y="1" width="${wide?34:22}" height="22" rx="${wide?6:11}" fill="${color}"/>
    <text x="50%" y="18" text-anchor="middle" fill="#09152b" font-family="sans-serif" font-weight="bold" font-size="17">${label}</text></svg>`);
}
keys.set('strum',symbol('bicon bicon-strum','<rect x="1" y="8" width="22" height="8" rx="4"/><path d="M6 12h12"/>'));
keys.set('dpad',symbol('bicon bicon-dpad','<path d="M9 2h6v7h7v6h-7v7H9v-7H2V9h7Z"/>'));
keys.set('view',symbol('bicon bicon-view','<path d="M6 15H2V3h14v4"/><rect x="8" y="9" width="14" height="12" rx="2"/>'));

export function buttonIconSvg(name: string): string {
  return keys.get(name) ?? name;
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
