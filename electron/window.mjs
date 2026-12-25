// Zapamiętane miejsce okna gry (0.6.8).
// SPDX-License-Identifier: GPL-3.0-or-later

const num = (v) => Number.isFinite(v);

/** Zapisany prostokąt, jeśli jego pasek tytułu da się złapać na którymś z monitorów (`areas`); inaczej null. */
export function savedBounds(w, areas) {
  if (!w || ![w.x, w.y, w.width, w.height].every(num) || w.width < 640 || w.height < 360) return null;
  const seen = areas.some((a) => {
    const wide = Math.min(w.x + w.width, a.x + a.width) - Math.max(w.x, a.x);
    return wide >= 120 && w.y >= a.y - 10 && w.y <= a.y + a.height - 40;
  });
  return seen ? { x: Math.round(w.x), y: Math.round(w.y), width: Math.round(w.width), height: Math.round(w.height) } : null;
}
