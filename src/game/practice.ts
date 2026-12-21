/**
 * Tryb ćwiczeń (autor 2026-12-11): fragment utworu od sekcji do sekcji, zwolnione tempo, pętla.
 * Wyniki z ćwiczeń się nie zapisują.
 */
import { lowerBound, type Chart } from './chart';

/** Tempa do wyboru (1 = normalne). */
export const PRACTICE_RATES = [1, 0.9, 0.75, 0.6, 0.5] as const;
/** Tempo rośnie samo o tyle po czystym przejściu fragmentu (autor 2026-12-17, 0.4.24); 0 = wyłączone. */
export const PRACTICE_STEPS = [0, 0.05, 0.1] as const;

/** Następne tempo po czystym przejściu (do 100%) albo null, gdy nie rośnie. */
export function nextPracticeRate(rate: number, step: number): number | null {
  if (step <= 0 || rate >= 1 - 1e-6) return null;
  return Math.min(1, Math.round((rate + step) * 100) / 100);
}
/** Utwory bez sekcji dzielimy na kawałki o tej długości (s). */
export const CHUNK_SECONDS = 20;
/** Ile sekund muzyki przed fragmentem gra na rozbieg (w czasie utworu). */
export const PRACTICE_PREROLL = 3;

export interface PracticeSection {
  /** Nazwa z chartu albo null (kawałek bez nazwy: pokazujemy czas). */
  name: string | null;
  time: number;
  end: number;
}

export interface PracticeRange {
  from: number;
  to: number;
  rate: number;
}

/** Sekcje do wyboru: z chartu (z nutami w środku) albo równe kawałki po ok. 20 s od pierwszej nuty. */
export function practiceSections(chart: Chart, duration: number): PracticeSection[] {
  const notes = chart.notes;
  if (notes.length === 0) return [];
  const last = notes[notes.length - 1];
  const songEnd = Math.max(duration, last.time + (last.length ?? 0) + 0.5);
  const raw = (chart.sections ?? []).filter((s) => s.time < songEnd).sort((a, b) => a.time - b.time);
  const out: PracticeSection[] = [];
  if (raw.length > 0) {
    // Nuty przed pierwszą sekcją dostają własny początek.
    if (notes[0].time < raw[0].time - 0.01) out.push({ name: null, time: 0, end: raw[0].time });
    raw.forEach((s, i) => out.push({ name: s.name, time: s.time, end: i + 1 < raw.length ? raw[i + 1].time : songEnd }));
  } else {
    const first = Math.max(0, notes[0].time - 1);
    const end = last.time + (last.length ?? 0) + 0.5;
    const count = Math.max(1, Math.round((end - first) / CHUNK_SECONDS));
    const len = (end - first) / count;
    for (let i = 0; i < count; i++) out.push({ name: null, time: first + i * len, end: i + 1 === count ? songEnd : first + (i + 1) * len });
  }
  // Sekcje bez żadnej nuty (np. cisza na końcu) nie mają sensu w ćwiczeniach.
  return out.filter((s) => {
    const i = lowerBound(notes, s.time);
    return i < notes.length && notes[i].time < s.end;
  });
}

/** Chart samego fragmentu [from, to): nuty, linie taktu, frazy, solówki i sekcje z tego zakresu. */
export function practiceChart(chart: Chart, from: number, to: number): Chart {
  const inside = <T extends { time: number }>(list: T[] | undefined) => list?.filter((x) => x.time >= from - 1e-6 && x.time < to);
  return {
    notes: chart.notes.filter((n) => n.time >= from - 1e-6 && n.time < to),
    beats: chart.beats.filter((b) => b.time >= from - PRACTICE_PREROLL && b.time < to + 1),
    ultra: inside(chart.ultra),
    solos: inside(chart.solos),
    sections: inside(chart.sections),
    lyrics: chart.lyrics,
    vocalNotes: chart.vocalNotes,
  };
}

/** Wycinek audio dla fragmentu: od rozbiegu (nie przed początkiem utworu) do sekundy po końcu. */
export function practiceAudioSpan(range: PracticeRange): { offset: number; end: number } {
  return { offset: Math.max(0, range.from - PRACTICE_PREROLL), end: range.to + 1 };
}

export interface SectionStat {
  /** Indeks w liście z `practiceSections`. */
  index: number;
  hit: number;
  total: number;
}

/** Trafienia w każdej sekcji (do ekranu wyników): `hit(i)` mówi, czy nuta `i` chartu została trafiona. */
export function sectionStats(chart: Chart, sections: PracticeSection[], hit: (i: number) => boolean): SectionStat[] {
  return sections.map((s, index) => {
    const a = lowerBound(chart.notes, s.time);
    const b = lowerBound(chart.notes, s.end);
    let h = 0;
    for (let i = a; i < b; i++) if (hit(i)) h++;
    return { index, hit: h, total: b - a };
  });
}

/** Najsłabsza sekcja: najniższy procent trafień (przy remisie ta z większą liczbą pudeł, potem wcześniejsza); -1 = wszystko trafione. */
export function weakestSection(stats: SectionStat[]): number {
  let best = -1;
  for (let i = 0; i < stats.length; i++) {
    const s = stats[i];
    if (s.total === 0 || s.hit === s.total) continue;
    if (best < 0) {
      best = i;
      continue;
    }
    const b = stats[best];
    const pa = s.hit / s.total;
    const pb = b.hit / b.total;
    if (pa < pb - 1e-9 || (Math.abs(pa - pb) < 1e-9 && s.total - s.hit > b.total - b.hit)) best = i;
  }
  return best;
}
