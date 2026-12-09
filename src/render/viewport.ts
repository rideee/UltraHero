/**
 * Matematyka ekranu: jak obraz gry (pixel art 640×360) trafia na dowolny monitor.
 *
 * Zasady (docs/projekt-gry.md, „Grafika i interfejs”):
 * - Obszar gry 16:9 (640×360 pikseli sztuki) jest zawsze w całości widoczny i na środku.
 * - Ekran szerszy niż 16:9: skalę wyznacza wysokość, a dodatkowa szerokość pokazuje
 *   więcej sceny po bokach, aż do 32:9 (1280×360). Dalej ciemne pasy.
 * - Ekran węższy niż 16:9: skalę wyznacza szerokość, a dodatkowa wysokość pokazuje
 *   więcej sceny u góry i u dołu, aż do 4:3 (640×480). Dalej ciemne pasy.
 * - Nic się nie rozciąga: piksel sztuki ma tę samą skalę w poziomie i w pionie.
 */

/** Obszar gry 16:9 w pikselach sztuki. Wszystko, co wpływa na grę, mieści się w nim. */
export const SAFE_W = 640;
export const SAFE_H = 360;
export const SAFE_ASPECT = SAFE_W / SAFE_H;

/** Największy renderowany obraz: 32:9 w poziomie, 4:3 w pionie. */
export const MAX_RENDER_W = 1280;
export const MAX_RENDER_H = 480;

export interface Viewport {
  /** Ile pikseli urządzenia przypada na jeden piksel sztuki (może być ułamkowa). */
  scale: number;
  /** Rozmiar renderowanego obrazu w pikselach sztuki (zawsze ≥ 640×360). */
  renderW: number;
  renderH: number;
  /** Rozmiar i pozycja obrazu na ekranie w pikselach urządzenia. */
  displayW: number;
  displayH: number;
  offsetX: number;
  offsetY: number;
  /** Pozycja obszaru gry 16:9 wewnątrz renderowanego obrazu, w pikselach sztuki. */
  safeX: number;
  safeY: number;
}

/** Rozszerza `base` do `limit`, zostawiając parzysty nadmiar, żeby obszar 16:9 leżał na całych pikselach. */
function extend(available: number, base: number, limit: number): number {
  const clamped = Math.min(limit, Math.max(base, available));
  return base + 2 * Math.floor((clamped - base) / 2 + 1e-6);
}

/** Wylicza viewport dla ekranu o rozmiarze w pikselach urządzenia. */
export function computeViewport(screenW: number, screenH: number): Viewport {
  const w = Math.max(1, screenW);
  const h = Math.max(1, screenH);
  const wider = w / h >= SAFE_ASPECT;
  const scale = wider ? h / SAFE_H : w / SAFE_W;

  const renderW = wider ? extend(w / scale, SAFE_W, MAX_RENDER_W) : SAFE_W;
  const renderH = wider ? SAFE_H : extend(h / scale, SAFE_H, MAX_RENDER_H);

  const displayW = Math.min(w, Math.round(renderW * scale));
  const displayH = Math.min(h, Math.round(renderH * scale));

  return {
    scale,
    renderW,
    renderH,
    displayW,
    displayH,
    offsetX: Math.floor((w - displayW) / 2),
    offsetY: Math.floor((h - displayH) / 2),
    safeX: (renderW - SAFE_W) / 2,
    safeY: (renderH - SAFE_H) / 2,
  };
}

/**
 * Pionowe pole widzenia kamery dla obrazu o danych proporcjach.
 * Na ekranach 16:9 i szerszych jest stałe (szerszy ekran widzi tylko więcej po bokach).
 * Na węższych rośnie tak, żeby poziomy kadr 16:9 został ten sam.
 */
export function verticalFovFor(baseFovDeg: number, renderW: number, renderH: number): number {
  const aspect = renderW / renderH;
  if (aspect >= SAFE_ASPECT) return baseFovDeg;
  const half = (baseFovDeg * Math.PI) / 360;
  return (360 / Math.PI) * Math.atan((Math.tan(half) * SAFE_ASPECT) / aspect);
}
