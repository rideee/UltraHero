/**
 * Zapis zgubionych klatek (autor 2026-12-25, 0.6.10): które klatki utworu się spóźniły, o ile i co się wtedy działo.
 * W trakcie utworu tylko liczby w pamięci; raport powstaje po nim. Same obliczenia, bez ekranu i karty.
 * SPDX-License-Identifier: GPL-3.0-or-later
 */
import { Tally } from './pace';

/** Co zatrzymało obraz: kod gry, karta, sprzątanie pamięci, inna praca przeglądarki albo coś poza grą. */
export type Culprit = 'code' | 'card' | 'memory' | 'busy' | 'outside';
export const CULPRITS: Culprit[] = ['code', 'card', 'memory', 'busy', 'outside'];

export interface LostFrame {
  /** Czas utworu (s). */
  at: number;
  /** Ile trwała (ms) i ile klatek przez nią zabrakło. */
  ms: number;
  lost: number;
  /** Praca gry w klatce przed nią (ms), spóźnienie startu tej (ms), czas karty (ms). */
  js: number;
  late: number;
  gpu: number | null;
  by: Culprit;
  shot: string;
  ultra: boolean;
  /** Co zmieniło się tuż przed (do ćwierć sekundy). */
  near: string[];
}

export interface FrameInfo {
  version: string;
  kind: 'song' | 'test';
  title: string;
  artist: string;
  app: boolean;
  limit: number;
  hz: number;
  screen: string;
  quality: string;
  scene: string;
  card: string;
}
export interface FrameReport extends FrameInfo {
  v: 1;
  date: number;
  seconds: number;
  frames: number;
  avg: number;
  /** Najgorsze pół sekundy (kl./s). */
  low: number;
  /** Ile razy obraz się spóźnił i ile klatek przez to zabrakło. */
  stalls: number;
  lost: number;
  longest: number;
  js: [number, number];
  gpu: [number, number] | null;
  /** Najniższa ostrość sceny. */
  scale: number;
  by: Partial<Record<Culprit, number>>;
  /** Przy czym się spóźniał, od najczęstszego. */
  near: [string, number][];
  list: LostFrame[];
}

/** Stan klatki: każda zmiana jest zapisana jako możliwa przyczyna. */
export interface FrameState {
  shot: string;
  ultra: boolean;
  stars: string;
  mult: number;
  section: string;
  vocal: string;
}

const NEAR_MS = 250;
const RING = 16;
const KEEP = 400;
const LISTED = 60;
const round = (n: number, d = 1) => Math.round(n * 10 ** d) / 10 ** d;

export class FrameLog {
  private run: unknown;
  private tally = new Tally();
  private seconds = 0;
  private frames = 0;
  private lostFrames = 0;
  private stalls = 0;
  private longest = 0;
  private jsSum = 0;
  private jsMax = 0;
  private gpuSum = 0;
  private gpuCount = 0;
  private gpuMax = 0;
  private scale = 1;
  private js = 0;
  private heap = 0;
  private settle = 0;
  private list: LostFrame[] = [];
  private notes = Array.from({ length: RING }, () => ({ at: -Infinity, what: '' }));
  private next = 0;
  private was: FrameState = { shot: '', ultra: false, stars: '', mult: 1, section: '', vocal: '' };

  /** Ile klatek zabrakło do tej pory. */
  get lost(): number {
    return this.lostFrames;
  }

  /** Coś się wydarzyło (napis, dymek, whammy…). */
  note(what: string, now: number): void {
    const n = this.notes[this.next]!;
    n.at = now;
    n.what = what;
    this.next = (this.next + 1) % RING;
  }

  /** Zmiany stanu rysowane w tej klatce. */
  state(s: FrameState, now: number): void {
    const w = this.was;
    if (s.shot !== w.shot) this.note('shot', now);
    if (s.ultra !== w.ultra) this.note(s.ultra ? 'ultraOn' : 'ultraOff', now);
    if (s.stars !== w.stars) this.note('stars', now);
    if (s.mult !== w.mult) this.note('mult', now);
    if (s.section !== w.section) this.note('section', now);
    if (s.vocal !== w.vocal) this.note('vocal', now);
    Object.assign(w, s);
  }

  /**
   * Klatka utworu. `gap`: od poprzedniej (ms), `budget`: ile powinna trwać, `late`: o ile po odświeżeniu monitora gra
   * dostała głos, `heap`: zajęta pamięć (bajty, 0 = nieznana), `run`: numer startu utworu; nowy liczy od zera.
   */
  frame(run: unknown, now: number, at: number, gap: number, budget: number, late: number, gpu: number | null, heap: number, scale: number): void {
    if (run !== this.run) this.reset(run);
    const freed = this.heap - heap;
    this.heap = heap;
    this.tally.frame(gap, run);
    // Pierwsze klatki trwają tyle co wczytywanie; dłuższa przerwa to pauza albo zasłonięte okno.
    if (this.settle > 0 || gap <= 0 || gap > 1000) {
      this.settle--;
      return;
    }
    this.frames++;
    this.seconds += gap / 1000;
    this.jsSum += this.js;
    this.jsMax = Math.max(this.jsMax, this.js);
    this.scale = Math.min(this.scale, scale);
    if (gpu !== null) {
      this.gpuSum += gpu;
      this.gpuCount++;
      this.gpuMax = Math.max(this.gpuMax, gpu);
    }
    if (gap <= budget * 1.3) return;
    const lost = Math.max(1, Math.round(gap / budget) - 1);
    this.stalls++;
    this.lostFrames += lost;
    this.longest = Math.max(this.longest, gap);
    if (this.list.length >= KEEP) return;
    const by: Culprit = freed > 1_000_000 ? 'memory' : this.js > budget * 0.75 ? 'code' : gpu !== null && gpu > budget * 0.75 ? 'card' : late > 2.5 ? 'busy' : 'outside';
    const near = [...new Set(this.notes.filter((n) => now - n.at < NEAR_MS + gap).map((n) => n.what))];
    this.list.push({ at: round(at, 2), ms: round(gap), lost, js: round(this.js), late: round(late), gpu: gpu === null ? null : round(gpu), by, shot: this.was.shot, ultra: this.was.ultra, near });
  }

  /** Ile pracowała gra w tej klatce (ms). */
  worked(js: number): void {
    this.js = js;
  }

  private reset(run: unknown): void {
    this.run = run;
    this.seconds = this.frames = this.lostFrames = this.stalls = this.longest = this.jsSum = this.jsMax = 0;
    this.gpuSum = this.gpuCount = this.gpuMax = this.js = 0;
    this.scale = 1;
    this.settle = 3;
    this.list = [];
    for (const n of this.notes) n.at = -Infinity;
  }

  /** Raport z podejścia i liczenie od nowa; null, gdy utwór trwał za krótko. */
  finish(info: FrameInfo, date = Date.now(), least = 10): FrameReport | null {
    const { average, lowest } = this.tally;
    if (this.seconds < least || !this.frames || average === null) {
      this.reset(undefined);
      return null;
    }
    const by: FrameReport['by'] = {}, near = new Map<string, number>();
    for (const f of this.list) {
      by[f.by] = (by[f.by] ?? 0) + 1;
      for (const n of f.near) near.set(n, (near.get(n) ?? 0) + 1);
    }
    // Do raportu najdłuższe, ale po kolei w czasie utworu.
    const list = [...this.list].sort((a, b) => b.ms - a.ms).slice(0, LISTED).sort((a, b) => a.at - b.at);
    const report: FrameReport = {
      v: 1, ...info, date, seconds: Math.round(this.seconds), frames: this.frames, avg: round(average), low: round(lowest ?? average),
      stalls: this.stalls, lost: this.lostFrames, longest: round(this.longest), js: [round(this.jsSum / this.frames), round(this.jsMax)],
      gpu: this.gpuCount ? [round(this.gpuSum / this.gpuCount), round(this.gpuMax)] : null, scale: this.scale, by,
      near: [...near].sort((a, b) => b[1] - a[1]), list,
    };
    this.reset(undefined);
    return report;
  }
}

/** Raport do wklejenia w rozmowie. */
export function frameText(r: FrameReport): string {
  const time = (s: number) => `${s < 0 ? '-' : ''}${Math.floor(Math.abs(s) / 60)}:${String(Math.floor(Math.abs(s) % 60)).padStart(2, '0')}`;
  return [
    `Ultra Hero ${r.version} · ${r.kind === 'test' ? 'test' : `${r.title} – ${r.artist}`} · ${new Date(r.date).toISOString()}`,
    `${r.screen} · ${r.hz} Hz · limit ${r.limit || '-'} · ${r.quality} · ${r.scene} · ${r.app ? 'app' : 'browser'} · ${r.card}`,
    `avg ${r.avg} · low ${r.low} · stalls ${r.stalls} · lost ${r.lost} · longest ${r.longest} ms · js ${r.js.join('/')} · gpu ${r.gpu?.join('/') ?? '-'} · scale ${r.scale} · ${r.seconds} s`,
    `by ${Object.entries(r.by).map(([k, n]) => `${k} ${n}`).join(', ') || '-'} · near ${r.near.map(([k, n]) => `${k} ${n}`).join(', ') || '-'}`,
    ...r.list.map((f) => `${time(f.at)} (${f.at}) ${f.ms} ms, -${f.lost} · ${f.by} · js ${f.js} late ${f.late} gpu ${f.gpu ?? '-'} · ${f.shot}${f.ultra ? ' ultra' : ''}${f.near.length ? ` · ${f.near.join(', ')}` : ''}`),
  ].join('\n');
}

const STORE = 'ultrahero.frames';
export function savedFrames(): FrameReport[] {
  try {
    const list = JSON.parse(localStorage.getItem(STORE) ?? '[]') as FrameReport[];
    return Array.isArray(list) ? list : [];
  } catch {
    return [];
  }
}
/** Ostatnie dziesięć utworów, najnowszy pierwszy. */
export function saveFrames(r: FrameReport): void {
  try {
    localStorage.setItem(STORE, JSON.stringify([r, ...savedFrames()].slice(0, 10)));
  } catch {
    // Pełna pamięć przeglądarki: raport zostaje na serwerze, jeśli gracz jest zalogowany.
  }
}
