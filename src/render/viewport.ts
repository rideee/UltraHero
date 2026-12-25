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

/**
 * Zagięcie sceny na wygiętym, szerokim monitorze (0.6.11, od 0.6.14 tylko tyle, ile wynika z krzywizny monitora).
 * Brzegi wygiętego ekranu odwracają się do gracza, więc płaski obraz widać na nich za szeroko. Obraz ściśnięty
 * dokładnie o tyle widać z fotela tak, jak na płaskim ekranie. Mocniejsze zagięcie poprawia kształty na brzegach,
 * ale w ruchu wszystko tam pływa (autor 2026-12-25). `radius` = krzywizna w mm (1000R = 1000), 0 = płaski: bez zagięcia.
 */
export function bendFor(aspect: number, radius: number, fovDeg = 43): number {
  if (!radius || aspect <= SAFE_ASPECT) return 0;
  // Szerokie monitory mają zwykle ok. 335 mm wysokości (49 cali 32:9, 34 cale 21:9), a gracz siedzi trochę dalej niż połowa szerokości.
  const half = (335 * aspect) / 2, away = Math.max(600, half * 1.3), turn = half / radius;
  // Gdzie na płaskim ekranie, w odległości środka, gracz widziałby brzeg wygiętego.
  const seen = (away * radius * Math.sin(turn)) / (away - radius * (1 - Math.cos(turn)));
  const wish = Math.max(1, seen / half);
  let low = 0, high = 3;
  for (let i = 0; i < 30; i++) {
    const a = (low + high) / 2;
    if (bent(a, 1) / a < wish) low = a; else high = a;
  }
  return (low / (Math.tan((fovDeg * Math.PI) / 360) * aspect)) * Math.min(1, (aspect - SAFE_ASPECT) / 0.5);
}

/** Tangens kąta, pod którym widać miejsce `x` na płaskim obrazie, i odwrotnie. */
export const bent = (x: number, k: number): number => (k > 1e-4 ? Math.sinh(k * x) / k : x);

/** Skala i przesunięcie rzutu (elementy 0 i 8 macierzy), z którymi zagięty obraz wypełnia ekran od brzegu do brzegu. */
export function bendProjection(scale: number, shift: number, k: number): [scale: number, shift: number] {
  const left = bent((shift - 1) / scale, k), right = bent((shift + 1) / scale, k);
  return [2 / (right - left), (right + left) / (right - left)];
}
