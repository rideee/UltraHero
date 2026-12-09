/**
 * Przeglądarka włącza dźwięk dopiero po geście gracza, więc na starcie prosimy o klik lub klawisz.
 * (Docelowo zastąpi to ekran „PRESS START” z menu głównego w etapie 7.)
 */
export function showStartPrompt(parent: HTMLElement, onStart: () => void): void {
  const el = document.createElement('div');
  el.className = 'start-prompt';
  el.innerHTML = '<div class="start-title">ULTRA HERO</div><div class="start-hint">Kliknij lub naciśnij dowolny klawisz</div>';
  parent.appendChild(el);

  const go = (e: Event) => {
    if (e instanceof KeyboardEvent && (e.code === 'F3' || e.repeat)) return;
    e.preventDefault();
    // Klawisz startu nie może trafić do gry jako strum.
    e.stopImmediatePropagation();
    window.removeEventListener('keydown', go, true);
    window.removeEventListener('pointerdown', go, true);
    el.remove();
    onStart();
  };
  window.addEventListener('keydown', go, true);
  window.addEventListener('pointerdown', go, true);
}
