// Style interfejsu ze sklepu (0.6.23): klasa `hs-<id>` na HUD-zie i napisach torów, wygląd w hudStyles.css.
// SPDX-License-Identifier: GPL-3.0-or-later
import './hudStyles.css';

/** Zmienia styl elementu; brak = zwykły interfejs. */
export function setHudStyle(el: HTMLElement, id?: string): void {
  for (const c of [...el.classList]) if (c.startsWith('hs-hud')) el.classList.remove(c);
  el.classList.toggle('hs-on', !!id);
  if (id) el.classList.add(`hs-${id}`);
}
/** Podgląd w sklepie gry i na /stats. */
export const hudDemo = (id?: string): string =>
  `<div class="hs-demo"><div class="hs-hud${id ? ` hs-on hs-${id}` : ''}"><div class="hud-score"><div class="hud-score-value">0128450</div><div class="hud-combo">74 COMBO</div></div>` +
  `<div class="hud-section">SOLO</div>` +
  `<div class="hud-stars">★★★★<span style="opacity:.3">★</span></div><div class="hud-progress"><div class="hud-progress-bar"><i></i></div><span>-1:24</span></div>` +
  `<div class="hud-ultra"><div class="hud-ultra-fill"></div></div><div class="hud-judgement">PERFECT</div></div></div>`;
