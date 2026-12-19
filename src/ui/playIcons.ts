// SPDX-License-Identifier: GPL-3.0-or-later
import type { PlayDevice } from '../game/playStyle';
import { symbol } from './symbol';

const KEYBOARD = '<rect x="1" y="5" width="22" height="14" rx="3"/><path d="M5 9h.1m3.4 0h.1m3.4 0h.1m3.4 0h.1m3.4 0h.1M6 12h.1m4 0h.1m4 0h.1m4 0h.1M8 15h8"/>';
const GAMEPAD = '<path d="M8 5h8q5 0 6 11c0 6-4 3-7-1H9c-3 4-7 7-7 1Q3 5 8 5Z"/><path d="M5 10h5m-2.5-2.5v5M16 11h.2M19 9h.2"/>';
const GUITAR = '<path d="M14 9 20 2l2 2-7 6q3 4-2 6c-2 1-1 6-6 6a5 5 0 0 1-5-5c0-5 5-4 6-6q2-5 6-2Z"/><circle cx="10" cy="14" r="2"/>';
const STRUM = '<path d="m8 6 4-4 4 4M8 18l4 4 4-4"/><rect x="2" y="10" width="20" height="4" rx="2"/>';
const NO_STRUM = STRUM + '<path stroke="#ff8399" stroke-width="3" d="M3 3l18 18"/>';
const TOUR = '<rect x="4" y="2" width="16" height="18" rx="4"/><path d="M4 13h16M4 6h16M7 16h1m8 0h1M7 20v2m10-2v2"/>';
const DEVICE_ART: Record<PlayDevice, string> = { keyboard: KEYBOARD, gamepad: GAMEPAD, guitar: GUITAR };
const draw = (art: string) => symbol('play-symbol', art, art === TOUR ? '#ffce67' : art === STRUM ? '#70f5de' : '#c1e6ff', 11);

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
