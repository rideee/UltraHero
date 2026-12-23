/** Jakość obrazu na tym komputerze (0.5.72): opcje sceny, trzy gotowe poziomy i dobór do komputera. Bez zależności, czyta to też launcher. */
export type CrowdSize = 'full' | 'half' | 'front' | 'none';
export const CROWD_SIZES: CrowdSize[] = ['full', 'half', 'front', 'none'];
export type StageLights = 'all' | 'few';
export const STAGE_LIGHTS: StageLights[] = ['all', 'few'];
/** Próbki na piksel sceny; 0 = bez wygładzania. Tor i nuty zawsze mają 4. */
export type Smoothing = 0 | 2 | 4;
export const SMOOTHINGS: Smoothing[] = [4, 2, 0];

export interface Graphics {
  crowd: CrowdSize;
  dancers: boolean;
  /** Ujęcia zza zespołu na salę: najdroższe, bo widać całą publiczność. */
  backShots: boolean;
  stageLights: StageLights;
  smoothing: Smoothing;
  models3D: boolean;
}
export type Level = 'high' | 'medium' | 'low';
export type Quality = 'auto' | Level | 'own';
export const LEVELS: Level[] = ['high', 'medium', 'low'];
/** Nuty są wszędzie 3D: na starym laptopie autora 2D nie dodało klatek (0.5.74). Niski poziom to statyczny obraz; opcje sceny zostają najlżejsze, gdyby ktoś mimo to włączył koncert. */
export const PRESETS: Record<Level, Graphics> = {
  high: { crowd: 'full', dancers: true, backShots: true, stageLights: 'all', smoothing: 4, models3D: true },
  medium: { crowd: 'half', dancers: true, backShots: true, stageLights: 'few', smoothing: 2, models3D: true },
  low: { crowd: 'none', dancers: false, backShots: false, stageLights: 'few', smoothing: 0, models3D: true },
};
type Scene = 'profile' | '3d' | 'still';
/** Tło dla poziomu: niski wyłącza koncert, wyższy oddaje go z powrotem. */
export const sceneFor = (level: Level, now: Scene): Scene => (level === 'low' ? 'still' : now === 'still' ? 'profile' : now);

/** Nazwa poziomu po ręcznej zmianie jednej z opcji. */
export function qualityOf(g: Graphics, scene: Scene): Level | 'own' {
  return LEVELS.find((l) => sceneFor(l, scene) === scene && (Object.keys(PRESETS[l]) as (keyof Graphics)[]).every((k) => PRESETS[l][k] === g[k])) ?? 'own';
}

/**
 * Zapisany obraz według dzisiejszych poziomów: nazwany poziom ma zawsze swoje opcje, także gdy poziom się zmienił
 * w nowej wersji, a „własna” z opcjami równymi poziomowi dostaje jego nazwę.
 */
export function settled<T extends Graphics & { quality: Quality; tested: string }>(d: T, scene: Scene): T {
  if (d.quality === 'own') return { ...d, quality: qualityOf(d, scene) };
  const level = d.quality === 'auto' ? d.tested : d.quality;
  return { ...d, ...PRESETS[level as Level] };
}

/**
 * Poziom dla tego komputera: `measure` daje czas klatki koncertu (ms) w podanej jakości, przy pełnej ostrości.
 * Zapas do 60 kl./s jest na ujęcia zza zespołu (ok. 1,6 raza droższe) i na resztę gry.
 */
export function chooseLevel(measure: (level: 'high' | 'medium') => number): Level {
  const high = measure('high');
  if (high <= 10) return 'high';
  // Pięć razy za wolno: średni poziom oddaje najwyżej połowę.
  if (high > 60) return 'low';
  return measure('medium') <= 18 ? 'medium' : 'low';
}

/** Ile utworu szło poniżej 40 klatek na sekundę. Po takim utworze automatyczna jakość schodzi o poziom. */
export class SongFlow {
  private total = 0;
  private slow = 0;

  /** `gap` w ms; `limit`: limit klatek gracza (0 = brak). */
  frame(gap: number, limit: number): void {
    if (gap <= 0 || gap > 1000 || (limit > 0 && limit < 45)) return;
    this.total += gap;
    if (gap > 25) this.slow += gap;
  }

  /** Ocena i liczenie od nowa; pół minuty to za mało, żeby coś powiedzieć. */
  tooHeavy(): boolean {
    const bad = this.total > 30_000 && this.slow > this.total * 0.25;
    this.total = this.slow = 0;
    return bad;
  }
}
export const lower = (level: Level): Level => LEVELS[Math.min(LEVELS.length - 1, LEVELS.indexOf(level) + 1)];
