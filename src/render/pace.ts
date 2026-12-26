/**
 * Płynność (0.5.70): odświeżanie monitora, limit klatek i ostrość sceny dobierana do tego, ile karta ma czasu.
 * Same obliczenia, bez karty graficznej, żeby dało się je sprawdzić testem.
 */

/** Ostrość sceny 3D na tym komputerze. Nuty i napisy są zawsze w pełnej rozdzielczości. */
export type SceneDetail = 'auto' | 'full' | 'medium' | 'low';
export const SCENE_DETAILS: SceneDetail[] = ['auto', 'full', 'medium', 'low'];
const FIXED: Record<Exclude<SceneDetail, 'auto'>, number> = { full: 1, medium: 0.75, low: 0.5 };
export const MIN_SCALE = 0.5;

/** Zwykłe odświeżania monitorów: zegar klatek drga, więc 243 to 240. */
const COMMON = [60, 75, 90, 100, 120, 144, 165, 170, 175, 180, 200, 240, 280, 300, 360, 480, 500];

/** Odstęp między odświeżeniami monitora (ms), zmierzony z zegara klatek. */
export class Refresh {
  /** 60 Hz, dopóki nie wiadomo więcej. */
  interval = 1000 / 60;
  private gaps: number[] = [];
  private known = false;

  tick(gap: number): void {
    if (gap <= 1 || gap > 100) return;
    this.gaps.push(gap);
    if (this.gaps.length < 90) return;
    // Zgubione klatki trwają dwa razy dłużej i nie wchodzą do średniej.
    const short = this.gaps.sort((a, b) => a - b)[Math.floor(this.gaps.length * 0.3)];
    const even = this.gaps.filter((g) => g < short * 1.4);
    const hz = (1000 * even.length) / even.reduce((a, b) => a + b, 0);
    const low = 1000 / (COMMON.find((c) => Math.abs(hz / c - 1) < 0.025) ?? hz);
    this.gaps = [];
    // Przeciążona karta gubi klatki, więc odstępy rosną, a monitor zostaje ten sam: liczy się najkrótszy.
    if (!this.known || low < this.interval * 0.97) this.interval = low;
    this.known = true;
  }

  /** Okno trafiło na inny monitor albo zmieniło rozmiar: mierzymy od nowa. */
  reset(): void {
    this.gaps = [];
    this.known = false;
  }

  get hz(): number {
    return Math.round(1000 / this.interval);
  }
}

/** Średnia i najniższa liczba klatek na sekundę w jednym utworze (0.5.73). */
export class Tally {
  private run: unknown;
  private total = 0;
  private frames = 0;
  private settle = 0;
  private part = { ms: 0, frames: 0 };
  /** Najgorsze pół sekundy utworu; null, dopóki żadne nie minęło. */
  lowest: number | null = null;

  /** `run`: czego dotyczy liczenie (np. numer startu utworu); po zmianie liczy od nowa. */
  frame(gap: number, run: unknown): void {
    if (run !== this.run) {
      this.run = run;
      this.total = this.frames = this.part.ms = this.part.frames = 0;
      this.lowest = null;
      // Pierwsza klatka trwa tyle co wczytywanie.
      this.settle = 1;
    }
    if (gap <= 0 || this.settle-- > 0) return;
    this.settle = 0;
    this.total += gap;
    this.frames++;
    this.part.ms += gap;
    this.part.frames++;
    if (this.part.ms < 500) return;
    this.lowest = Math.min(this.lowest ?? Infinity, (this.part.frames * 1000) / this.part.ms);
    this.part.ms = this.part.frames = 0;
  }

  get average(): number | null {
    return this.total ? (this.frames * 1000) / this.total : null;
  }
}

/** Najniższy limit klatek, który można wpisać (rzadziej nie da się grać). */
export const MIN_LIMIT = 30;

/** Limity, które ten monitor pokaże równo: cały (0), połowa, jedna trzecia… nie mniej niż 48. */
export function limits(hz: number): number[] {
  const out = [0];
  for (let d = 2; hz / d >= 47.5; d++) out.push(Math.round(hz / d));
  return out;
}

/** Limit po przesunięciu o jeden krok (5 FPS); 0 = jak monitor. */
export function stepLimit(hz: number, limit: number, step: number): number {
  const now = limit > 0 && limit < hz ? limit : hz;
  const next = step < 0 ? Math.ceil(now / 5 - 1) * 5 : Math.floor(now / 5 + 1) * 5;
  return next >= hz ? 0 : Math.max(MIN_LIMIT, next);
}

/**
 * Które odświeżenia monitora rysować. Limit, w którym mieści się całkowita liczba odświeżeń, daje równe odstępy;
 * każdy inny (autor 2026-12-23: dowolna wartość) trzyma średnią, więc odstępy różnią się o jedno odświeżenie.
 */
export class Limiter {
  private due = 0;

  /** Ile odświeżeń trwa klatka, jeśli dzieli się równo; 1 = bez limitu, null = nierówno. */
  private static even(interval: number, limit: number): number | null {
    const d = limit > 0 ? 1000 / interval / limit : 1;
    const n = Math.max(1, Math.round(d));
    return d < 1.03 || Math.abs(d / n - 1) < 0.02 ? n : null;
  }

  /** Najdłuższa klatka, która jeszcze mieści się w limicie (ms). */
  static budget(interval: number, limit: number): number {
    return interval * (Limiter.even(interval, limit) ?? Math.ceil(1000 / interval / limit));
  }

  skip(now: number, sinceDrawn: number, interval: number, limit: number): boolean {
    const n = Limiter.even(interval, limit);
    if (n !== null) return n > 1 && sinceDrawn < (n - 0.5) * interval;
    const step = 1000 / limit;
    if (now < this.due - interval / 2 && this.due - now <= step + interval) return true;
    this.due += step;
    // Po przerwie albo zmianie limitu liczymy od teraz, zamiast nadrabiać.
    if (Math.abs(this.due - now - step) > interval) this.due = now + step;
    return false;
  }
}

/** Krótsza klatka niż tyle (ms) to co najmniej ok. 160 klatek na sekundę. */
const FAST = 6.3;
/**
 * Jak często i w ilu pasach rysować koncert (`SCENE_RATES`: 0 = gra dobiera, -1 = tyle, co nuty, -2 = co druga klatka).
 * `every` = najmniej ms między obrazami, 0 = w każdej klatce. Co druga klatka idzie w całości, gdy klatki są krótkie
 * (pomiar 2026-12-26, 240 Hz: 99 W zamiast 116 W w dwóch pasach); przy dłuższych cały obraz naraz gubił klatki, więc pasy.
 */
export function scenePace(budget: number, rate: number): { every: number; parts: number } {
  const every = rate > 0 ? 1000 / rate : rate === -2 || (!rate && budget < FAST) ? budget * 2 : 0;
  const n = Math.min(4, Math.max(1, Math.round(every / budget)));
  return { every, parts: n === 2 && budget < FAST ? 1 : n };
}

/**
 * Ostrość sceny 0,5–1. Rządzą zgubione klatki, bo to je widać; zegar karty bywa zawyżony (liczy też czekanie
 * na polecenia), więc tylko podpowiada: czy zgubiła je karta i czy jest zapas na powrót.
 */
export class SceneScale {
  value = 1;
  /** Średni czas karty na klatkę (ms); null, gdy przeglądarka go nie podaje. */
  gpu: number | null = null;
  private frames = 0;
  private lost = 0;
  private span = 0;
  private calm = 0;
  /** Ile sekund bez zguby przed podniesieniem; rośnie, gdy podniesienie okazało się za wysokie. */
  private patience = 2;
  /** Po zmianie i na początku utworu chwila bez oceniania (s): zgubione klatki są wtedy z czego innego. */
  private settle = 0;
  private sinceUp = Infinity;
  /** Dwa okna ze zgubionymi klatkami z rzędu: jedno potrafi wypaść przez sam system. */
  private bad = 0;
  /** Pojedyncze klatki gubione co chwilę, liczone przez trzy sekundy. */
  private drip = { lost: 0, frames: 0, span: 0 };

  constructor(private mode: SceneDetail = 'auto') {
    this.set(mode);
  }

  set(mode: SceneDetail): void {
    if (mode !== this.mode) this.value = 1;
    this.mode = mode;
    if (mode !== 'auto') this.value = FIXED[mode];
  }

  /**
   * `gap`: czas od poprzedniej klatki, `budget`: ile powinna trwać, `gpu`: nowy pomiar karty (albo null),
   * `playing`: utwór leci; menu i wczytywanie nic nie mówią o tym, czy karta nadąża ze sceną.
   */
  frame(gap: number, budget: number, gpu: number | null, playing = true): void {
    if (gpu !== null) this.gpu = this.gpu === null ? gpu : this.gpu + (gpu - this.gpu) * 0.08;
    if (this.mode !== 'auto' || gap <= 0 || gap > 200) return; // wczytywanie, inna karta przeglądarki
    if (!playing) this.settle = 1;
    if (this.settle > 0) {
      this.settle -= gap / 1000;
      this.frames = this.lost = this.span = this.bad = 0;
      return;
    }
    this.frames++;
    this.span += gap / 1000;
    this.sinceUp += gap / 1000;
    if (gap > budget * 1.5) this.lost++;
    if (this.span < 0.2 || this.frames < 8) return;
    const share = this.lost / this.frames, span = this.span, load = this.gpu === null ? null : this.gpu / budget;
    const d = this.drip;
    d.lost += this.lost;
    d.frames += this.frames;
    d.span += span;
    const dripping = d.span >= 3 && d.lost >= 3 && d.lost > d.frames * 0.006;
    if (d.span >= 3) this.drip = { lost: 0, frames: 0, span: 0 };
    this.frames = this.lost = this.span = 0;
    this.calm = share > 0 ? 0 : this.calm + span;
    // Karta ma połowę klatki wolną, więc klatki giną gdzie indziej i mniej pikseli nic nie da.
    const card = load === null || load > 0.5;
    this.bad = share > 0.04 && card ? this.bad + 1 : 0;
    if (this.value > MIN_SCALE && (this.bad > 1 || (this.bad && share > 0.25) || (dripping && card))) {
      if (this.sinceUp < 8) this.patience = Math.min(120, this.patience * 3);
      this.value = Math.max(MIN_SCALE, Math.round((this.value - (share > 0.25 ? 0.2 : share > 0.04 ? 0.1 : 0.05)) * 20) / 20);
      this.bad = this.calm = 0;
      this.settle = 0.15;
    } else if (this.value < 1 && this.calm > (load !== null && load < 0.6 ? 2 : this.patience)) {
      this.value = Math.min(1, Math.round((this.value + 0.05) * 20) / 20);
      this.calm = this.sinceUp = 0;
    }
  }
}
