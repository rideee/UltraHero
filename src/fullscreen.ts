import { desktopBridge } from './library/server';

/**
 * Pełny ekran (prośba autora): w aplikacji Electron przełącza całe okno (stan zapamiętuje aplikacja),
 * w przeglądarce Fullscreen API. W przeglądarce Esc normalnie wychodzi z pełnego ekranu, a w grze to
 * pauza, więc blokujemy go (Keyboard Lock, Chrome/Edge): wyjście = przytrzymanie Esc albo F11.
 */

/** Zdarzenie wysyłane przez `electron/preload.cjs`, gdy okno wejdzie w pełny ekran albo z niego wyjdzie. */
export const DESKTOP_FULLSCREEN_EVENT = 'ultrahero-fullscreen';

export function isFullscreen(): boolean {
  const bridge = desktopBridge();
  if (bridge) return bridge.getFullscreen();
  return !!document.fullscreenElement;
}

export function fullscreenSupported(): boolean {
  return !!desktopBridge() || !!document.documentElement.requestFullscreen;
}

type KeyboardLock = { lock?(keys: string[]): Promise<void>; unlock?(): void };

export async function setFullscreen(on: boolean): Promise<void> {
  const bridge = desktopBridge();
  if (bridge) return bridge.setFullscreen(on);
  const keyboard = (navigator as unknown as { keyboard?: KeyboardLock }).keyboard;
  try {
    if (on && !document.fullscreenElement) {
      await document.documentElement.requestFullscreen({ navigationUI: 'hide' });
      await keyboard?.lock?.(['Escape']).catch(() => undefined);
    } else if (!on && document.fullscreenElement) {
      keyboard?.unlock?.();
      await document.exitFullscreen();
    }
  } catch {
    /* przeglądarka wymaga gestu gracza (np. przycisk pada się nie liczy) */
  }
}

export function toggleFullscreen(): Promise<void> {
  return setFullscreen(!isFullscreen());
}

/** Wołane po każdej zmianie pełnego ekranu (także z F11 w aplikacji). */
export function onFullscreenChange(fn: () => void): void {
  document.addEventListener('fullscreenchange', fn);
  window.addEventListener(DESKTOP_FULLSCREEN_EVENT, fn);
}
