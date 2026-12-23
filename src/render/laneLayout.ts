/**
 * Układ torów w grze wieloosobowej (decyzje autora 2026-12-09 i 2026-12-10): tory stoją obok siebie w pełnym
 * rozmiarze, wyśrodkowane; gdy się nie mieszczą, wszystkie zmniejszają się tak samo. Czterech graczy na węższym
 * ekranie (16:9): siatka 2×2, każdy tor w ćwiartce ekranu (dwa u góry, dwa na dole); na szerokim ekranie,
 * gdzie w rzędzie wychodzą co najmniej tak duże, cztery obok siebie.
 * Wszystko w ułamkach obrazu (0–1), więc układ zmienia się w locie przy zmianie okna.
 */
export interface LaneSlot {
  /** Środek toru (0–1 szerokości). */
  center: number;
  /** Wysokość linii krążków na ekranie (0 = góra, 1 = dół). */
  strike: number;
  /** Pas gracza (przycięcie toru, miejsce na wynik). */
  left: number;
  right: number;
  top: number;
  bottom: number;
}

export interface LaneLayout {
  slots: LaneSlot[];
  /** Skala torów (1 = pełny rozmiar). */
  scale: number;
  grid: boolean;
}

/** Odstęp między torami względem szerokości toru. */
export const LANE_GAP = 0.2;
/** Margines przy krawędziach ekranu (ułamek szerokości). */
const EDGE = 0.01;

/**
 * @param count liczba torów
 * @param laneWidth szerokość jednego toru w pełnym rozmiarze (ułamek szerokości obrazu)
 * @param strikeY wysokość linii krążków w pełnym rozmiarze (0–1)
 * @param maxScale największa skala toru (ustawienie SZEROKOŚĆ TORU)
 */
export function laneLayout(count: number, laneWidth: number, strikeY: number, maxScale = 1): LaneLayout {
  const n = Math.max(1, Math.floor(count));
  const pitch = laneWidth * (1 + LANE_GAP);
  // Po lewej stronie każdego toru stoją pasek publiczności i licznik mnożnika (pół odstępu): przy krawędzi ekranu
  // też muszą się zmieścić.
  const total = n * laneWidth + (n - 0.5) * laneWidth * LANE_GAP;
  const rowScale = Math.min(maxScale, (1 - 2 * EDGE) / total);
  // Siatka 2×2: tor w połowie wysokości (i szerokości, jeśli trzeba).
  const gridScale = Math.min(0.5, 0.5 / (laneWidth * (1 + LANE_GAP)));
  if (n === 4 && gridScale > rowScale) {
    const slots = [0, 1, 2, 3].map((i) => {
      const col = i % 2;
      const row = Math.floor(i / 2);
      return { center: 0.25 + col * 0.5, strike: row * 0.5 + strikeY * 0.5, left: col * 0.5, right: col * 0.5 + 0.5, top: row * 0.5, bottom: row * 0.5 + 0.5 };
    });
    return { slots, scale: gridScale, grid: true };
  }
  const shift = Math.max(0, EDGE - (0.5 - (n * pitch * rowScale) / 2));
  const slots = Array.from({ length: n }, (_, i) => {
    const center = 0.5 + shift + (i - (n - 1) / 2) * pitch * rowScale;
    const half = (pitch * rowScale) / 2;
    return { center, strike: strikeY, left: Math.max(0, center - half), right: Math.min(1, center + half), top: 0, bottom: 1 };
  });
  return { slots, scale: rowScale, grid: false };
}
