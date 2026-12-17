/**
 * Czym i jak ktoś grał (autor 2026-12-10): urządzenie (klawiatura, pad, gitara) i tryb (ze strumem albo bez)
 * zapisywane przy każdym wyniku i pokazywane jako pikselowe ikonki w grze i w statystykach.
 */
import type { ControlProfile } from '../input/controlProfiles';

export type PlayDevice = 'keyboard' | 'gamepad' | 'guitar';
export const PLAY_DEVICES: PlayDevice[] = ['keyboard', 'gamepad', 'guitar'];

/** Nazwy kontrolerów gitarowych, jakie zgłaszają przeglądarki (Gamepad.id). */
export const GUITAR_ID = /guitar|harmonix|redoctane|rock ?band|guitar ?hero|clone ?hero|\bgh\d?\b|\bxplorer\b/i;

/** Ile zdarzeń gry przyszło z klawiatury i z pada w tym podejściu (i nazwa ostatniego pada). */
export interface DeviceUse {
  keyboard: number;
  gamepad: number;
  padId: string;
}

export const emptyUse = (): DeviceUse => ({ keyboard: 0, gamepad: 0, padId: '' });

/** Profil sterowania przypisany do gitary: kody osi i przełącznika kierunków z kreatora gitary (200+). */
function hasGuitarCodes(p: ControlProfile | null | undefined): boolean {
  return !!p && Object.values(p.bindings.gamepad).some((codes) => codes.some((c) => c >= 200));
}

/**
 * Urządzenie podejścia: to, z którego przyszło więcej zdarzeń; pad jest gitarą, gdy przeglądarka zgłasza go jako
 * gitarę albo profil sterowania pochodzi z kreatora gitary. Bez żadnych zdarzeń: klawiatura.
 */
export function deviceOf(use: DeviceUse, profile?: ControlProfile | null): PlayDevice {
  if (use.gamepad <= use.keyboard) return 'keyboard';
  return GUITAR_ID.test(use.padId) || hasGuitarCodes(profile) ? 'guitar' : 'gamepad';
}

/** Nazwy profili sterowania, które wskazują gitarę (np. „RB4JaguarXbox”). */
const GUITAR_NAME = /guitar|gitar|jaguar|stratocaster|les ?paul|\brb\d|rock ?band|xplorer|riffmaster/i;

/**
 * Urządzenie profilu sterowania do ikonki w „Kto gra?” i w lobby (autor 2026-12-17, 0.4.29: przy gitarze
 * pokazywał się pad): klawiatura, gdy profil ma klawisze progów; gitara po kodach kreatora, nazwie profilu albo
 * podłączonym padzie-gitarze (`padId`); inaczej pad.
 */
export function profileDevice(p: ControlProfile, padId = ''): PlayDevice {
  if (p.bindings.keyboard.fret0.length) return 'keyboard';
  return hasGuitarCodes(p) || GUITAR_NAME.test(p.name ?? '') || GUITAR_ID.test(padId) ? 'guitar' : 'gamepad';
}
