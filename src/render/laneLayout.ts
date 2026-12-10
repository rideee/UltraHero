/**
 * Układ torów w grze wieloosobowej (decyzja autora 2026-12-09): tory stoją obok siebie w pełnym rozmiarze,
 * wyśrodkowane; gdy się nie mieszczą (np. 4 graczy na 16:9), wszystkie zmniejszają się tak samo.
 * Liczone w ułamkach szerokości renderu, więc układ zmienia się w locie przy zmianie okna.
 */
export interface LaneLayout {
  /** Środki torów (0–1 szerokości renderu), od lewej. */
  centers: number[];
  /** Skala torów (1 = pełny rozmiar). */
  scale: number;
}

/** Odstęp między torami względem szerokości toru. */
export const LANE_GAP = 0.2;
/** Margines przy krawędziach ekranu (ułamek szerokości). */
const EDGE = 0.01;

/**
 * @param count liczba torów
 * @param laneWidth szerokość jednego toru w pełnym rozmiarze (ułamek szerokości renderu)
 */
export function laneLayout(count: number, laneWidth: number): LaneLayout {
  const n = Math.max(1, Math.floor(count));
  const pitch = laneWidth * (1 + LANE_GAP);
  const total = n * laneWidth + (n - 1) * laneWidth * LANE_GAP;
  const scale = Math.min(1, (1 - 2 * EDGE) / total);
  const centers = Array.from({ length: n }, (_, i) => 0.5 + (i - (n - 1) / 2) * pitch * scale);
  return { centers, scale };
}
