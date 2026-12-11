/**
 * Zegar utworu. Jedynym źródłem prawdy o czasie jest zegar dźwięku (AudioContext),
 * a nie zegar klatek: dzięki temu nuty zgadzają się z tym, co słychać, nawet gdy klatki gubią rytm.
 */

/** Źródło czasu: zwraca chwilę, która właśnie wybrzmiewa z głośników, w sekundach zegara AudioContext. */
export interface AudioTimeSource {
  audibleTime(): number;
}

/** Powyżej tej różnicy (s) zegar przeskakuje do zmierzonego czasu zamiast go łagodnie doganiać. */
const SNAP_THRESHOLD = 0.05;
/** Jaką część różnicy nadrabiamy na klatkę przy łagodnym doganianiu. */
const CATCH_UP = 0.15;

export class SongClock {
  private playing = false;
  /** Czas AudioContext, w którym utwór miał czas `anchorSong` (w skali zegara planowania). */
  private anchorCtx = 0;
  private anchorSong = 0;
  private smoothed = 0;

  /** Tempo utworu względem zegara dźwięku (tryb ćwiczeń: 0,5 = dwa razy wolniej). */
  constructor(
    private source: AudioTimeSource,
    readonly rate = 1,
  ) {}

  get isPlaying(): boolean {
    return this.playing;
  }

  /**
   * Utwór startuje (lub wznawia się) tak, że w chwili `ctxTime` (czas planowania AudioContext,
   * ten sam, który podajemy do `AudioBufferSourceNode.start`) jego czas wynosi `songTime`.
   */
  start(songTime: number, ctxTime: number): void {
    this.anchorCtx = ctxTime;
    this.anchorSong = songTime;
    this.playing = true;
    this.smoothed = this.raw();
  }

  /** Zatrzymuje zegar i zwraca czas utworu w chwili pauzy. */
  pause(): number {
    const t = this.raw();
    this.playing = false;
    this.anchorSong = t;
    this.smoothed = t;
    return t;
  }

  /** Ustawia czas bez odtwarzania (np. restart przed startem). */
  set(songTime: number): void {
    this.playing = false;
    this.anchorSong = songTime;
    this.smoothed = songTime;
  }

  /** Surowy czas utworu z zegara dźwięku (może lekko skakać między klatkami). */
  raw(): number {
    if (!this.playing) return this.anchorSong;
    return this.anchorSong + (this.source.audibleTime() - this.anchorCtx) * this.rate;
  }

  /** Czas utworu w chwili sprzed `ageSec` sekund (np. moment wciśnięcia klawisza). */
  rawAgo(ageSec: number): number {
    if (!this.playing) return this.anchorSong;
    return this.raw() - Math.max(0, ageSec) * this.rate;
  }

  /**
   * Czas utworu do rysowania klatki: płynny i nigdy nie cofa się podczas grania.
   * `dt` to czas od poprzedniej klatki w sekundach.
   */
  frame(dt: number): number {
    if (!this.playing) return this.anchorSong;
    const measured = this.raw();
    const predicted = this.smoothed + Math.max(0, dt) * this.rate;
    const diff = measured - predicted;
    const next = Math.abs(diff) > SNAP_THRESHOLD ? measured : predicted + diff * CATCH_UP;
    // Cofnięcie dopuszczamy tylko przy dużym skoku (np. po zmianie urządzenia audio).
    this.smoothed = next < this.smoothed && this.smoothed - next < SNAP_THRESHOLD ? this.smoothed : next;
    return this.smoothed;
  }
}
