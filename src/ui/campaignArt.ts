// SPDX-License-Identifier: GPL-3.0-or-later
// Campaign postcards in the 4:3 story panel. Seeded scenery stays stable across renders.
import { rng } from '../game/campaign';

type Random = () => number;
const repeat = (n: number, draw: (i: number) => string) => Array.from({length:n}, (_,i) => draw(i)).join('');

function postcard(seed: number, paint: (r: Random) => string, accent = '#8b5cff'): string {
  const r = rng(seed >>> 0);
  const defs = [
    ['sky','#040f27',accent], ['road','#232747','#050a19'], ['metal','#eefaff','#76b9db'],
    ['glow','#66f7ff','#548cff00'], ['sun','#ffe5bb','#ff649b'],
  ].map(([id,a,b]) => `<linearGradient id="tour-${id}" x2="0" y2="1"><stop stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient>`).join('');
  return `<svg viewBox="0 0 400 300" aria-hidden="true" stroke-linejoin="round" stroke-linecap="round">
    <defs>${defs}</defs><path fill="url(#tour-sky)" d="M0 0H400V300H0Z"/>
    ${repeat(60,()=>`<circle cx="${r()*400}" cy="${r()*165}" r="${r()+.2}" fill="#caf8ff" opacity=".8"/>`)}
    <circle cx="305" cy="105" r="63" fill="url(#tour-sun)"/>
    ${repeat(6,i=>`<path stroke="${accent}" stroke-width="${i+1}" d="M240 ${102+i*10}h130"/>`)}
    <path fill="#292956" d="M0 141 63 87 90 112 121 97 202 154 245 126 316 164 400 93V250H0Z"/>
    ${repeat(27,i=>{
      const y = 110+r()*62;
      return `<g transform="translate(${i*16-7},${y})"><rect width="17" height="100" fill="#121b38"/>
      <path d="M4 7h3m5 7h1M5 26h3m2 14h2" stroke="#81eefc" opacity=".7" stroke-width="2"/></g>`;
    })}
    <path fill="url(#tour-road)" d="M0 188H400V300H0Z"/>${paint(r)}</svg>`;
}

export function vanArt(seed: number): string {
  return postcard(seed,()=>`
    <path stroke="#64eaff" stroke-width="2" d="M0 190H400M0 195H400"/>
    <path stroke="#bfffff" opacity=".6" stroke-width="4" stroke-dasharray="80 35" d="M-50 262H400"/>
    <path stroke="#fc74bf" stroke-width="3" d="M0 210h87M0 217h101M40 225h80"/>
    <ellipse cx="198" cy="239" rx="148" ry="12" fill="#030818"/>
    <path fill="#c6edff44" d="M320 202 400 184V231L320 211Z"/>
    <path fill="url(#tour-metal)" d="M69 218V131Q69 120 84 120H245Q260 120 266 130L294 171 324 180Q332 183 332 196V227H67Z"/>
    <path fill="#101c3a" d="M78 132H204V170H78ZM215 132H254L280 170H215Z"/>
    <path fill="#3991ba" opacity=".35" d="M139 132H179L146 170H106ZM241 132H254L263 146 236 170H215Z"/>
    <path fill="#192649" d="M67 189H332V226H67Z"/>
    <path fill="#14dbee" d="M67 183H235L210 204H67Z"/>
    <path fill="#7864f5" d="M67 204H194L180 217H67Z"/>
    <path stroke="#142344" stroke-width="6" d="M109 116h105M148 130v42M215 179h10"/>
    <rect x="136" y="99" width="70" height="16" rx="4" fill="#202c4c" stroke="#60d9ef"/>
    <rect x="311" y="196" width="21" height="11" rx="3" fill="#f3ffff"/>
    <rect x="67" y="189" width="8" height="21" rx="2" fill="#ff5173"/>
    ${[120,279].map(x=>`<circle cx="${x}" cy="222" r="24" fill="#050b1b"/><circle cx="${x}" cy="222" r="15" fill="url(#tour-metal)"/><circle cx="${x}" cy="222" r="8" fill="#213353"/>`).join('')}`);
}

export function venueArt(tier: number, seed: number, confetti = false): string {
  const half = 79 + tier*15;
  return postcard(seed+tier*977,r=>`
    <path fill="#091329" d="M${200-half} 202V84L200 ${65-tier*5}L${200+half} 84V202Z"/>
    <path stroke="#87cafa" fill="none" stroke-width="4" d="M${200-half} 202V84L200 ${65-tier*5}L${200+half} 84V202M${200-half} 92h${half*2}"/>
    ${repeat(4+tier,i=>`<path fill="url(#tour-glow)" opacity=".68" d="M${205-half+i*(2*half-10)/(3+tier)} 94l${i%2?34:-76} 111h60Z"/>`)}
    ${repeat(39,i=>`<rect x="${104+i*5}" y="128" width="3" height="${6+r()*40}" rx="1.5" fill="${i%2?'#da91ff':'#83faff'}"/>`)}
    <path stroke="#f4baff" stroke-width="4" d="M0 204H400"/>
    ${repeat(30+tier*9,i=>{
      const x=r()*400,y=214+r()*60;
      return `<g transform="translate(${x} ${y})" fill="#060d22"><circle r="11"/><rect x="-16" y="10" width="32" height="88" rx="13"/>
        ${i%3?'':'<path stroke="#060d22" stroke-width="8" d="M0 29 -21 3 -25 -19"/>'}</g>`;
    })}
    ${confetti?repeat(70,i=>`<path stroke="${i%2?'#ffbc67':'#fc94ff'}" stroke-width="3" d="M${r()*400} ${r()*213}l3 5"/>`):''}
  `, ['#5b67a6','#945384','#764dcd','#286891','#5b52b4','#904fbd','#4347af','#293788'][tier]);
}

export function contractArt(seed: number): string {
  return postcard(seed,r=>`<g transform="rotate(-10 200 150)">
    <rect x="120" y="44" width="168" height="220" rx="7" fill="#06112a" opacity=".6"/>
    <rect x="112" y="35" width="168" height="220" rx="7" fill="url(#tour-metal)"/>
    <path stroke="#1b4162" stroke-width="9" d="M135 65h75"/>
    ${repeat(7,i=>`<path stroke="#3d6889" stroke-width="4" d="M135 ${91+i*13}h${78+r()*42}"/>`)}
    <path fill="none" stroke="#31517b" stroke-width="3" d="M129 225q75-90 23-5 28-37 18-3l29-10"/>
    <circle cx="244" cy="219" r="23" fill="#7345a1" stroke="#ffc87f" stroke-width="5"/>
    <path stroke="#ffdb9a" stroke-width="5" d="m233 218 8 8 13-16" fill="none"/></g>`);
}

export function gigArt(kind: 'radio' | 'bet' | 'sound' | 'charity' | 'tv' | 'critic' | 'street', seed: number): string {
  const paths = {
    radio: 'M165 142a35 35 0 0 0 70 0V98a35 35 0 0 0-70 0ZM143 145a57 57 0 0 0 114 0M200 205v28m-32 0h64M166 114h21m-21 22h21',
    bet: 'M142 92h116v116H142ZM170 121h1m58 0h1m-30 29h1m-30 29h1m58 0h1',
    sound: 'M218 65 143 163h49l-12 72 77-103h-54Z',
    tv: 'M130 105h140v98H130ZM170 70l30 35 32-35M160 222h80M188 132l30 22-30 22Z',
    critic: 'M150 78h78v144h-78ZM166 108h46m-46 26h46m-46 26h28M262 92l-44 92-6 24 20-14 44-92Z',
    street: 'M112 186c44 26 132 26 176 0M146 194c0-46 8-82 26-82 11 0 16 9 28 9s17-9 28-9c18 0 26 36 26 82M149 164c32 11 70 11 102 0M200 58a15 15 0 1 0 .1 0',
    charity: 'M200 221 129 149C88 93 164 54 200 110 236 54 312 93 271 149Z',
  };
  return postcard(seed,()=>`<circle cx="200" cy="150" r="112" fill="#0b1533" stroke="#5fe4ff" stroke-width="3"/>
    <circle cx="200" cy="150" r="103" fill="none" stroke="#915be4" stroke-width="2" stroke-dasharray="1 6"/>
    <path d="${paths[kind]}" fill="none" stroke="${kind==='charity'?'#ff91b6':'#89f5ff'}" stroke-width="11"/>`);
}
