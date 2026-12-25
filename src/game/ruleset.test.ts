import { describe, expect, it } from 'vitest';
import { beatsForConstantTempo, type ChartNote } from './chart';
import { Judge, TailState, type JudgeEvent, type JudgeOptions } from './judge';
import { InputLog, readLog, replay } from './inputLog';
import { plainMods, RULES, rulesetOf, withRuleset } from './ruleset';
import { starsFor } from './scoring';
import golden from './ruleset.golden.json';

/** Powtarzalny los: ten sam przebieg przy każdym uruchomieniu. */
function rng(seed: number): () => number {
  let a = seed >>> 0;
  return () => ((a = (Math.imul(a, 1664525) + 1013904223) >>> 0) / 4294967296);
}

/** Losowy chart i losowe, niedokładne granie: strum, HOPO, akordy, długie nuty, frazy, solówka, whammy, zbędne uderzenia. */
export function randomRun(seed: number, opts: Partial<JudgeOptions> = {}, pad = false): Judge {
  const r = rng(seed);
  const notes: ChartNote[] = [];
  let time = 1;
  for (let i = 0; i < 300; i++) {
    const lanes = new Set([Math.floor(r() * 5)]);
    if (r() < 0.25) lanes.add(Math.floor(r() * 5));
    const kind = r() < 0.3 ? 'hopo' : r() < 0.1 ? 'tap' : 'strum';
    const length = r() < 0.2 ? 0.3 + r() * 0.8 : 0;
    for (const lane of lanes) notes.push({ time, lane: r() < 0.03 && lanes.size === 1 ? 5 : lane, kind, length });
    time += 0.12 + r() * 0.5;
  }
  const spans = [20, 60, 90].map((t) => ({ time: t, end: t + 4 }));
  const j = new Judge(notes, { beats: beatsForConstantTempo(130, 4, 400), ultra: spans, solos: [{ time: 30, end: 38 }], ...opts });
  // Zdarzenia gracza: próg, strum, puszczenie; część spóźniona, część zła.
  const ev: { t: number; f: () => void }[] = [];
  let held = 0;
  for (const g of j.groups) {
    const off = (r() + r() + r() - 1.5) * 0.12;
    const t = g.time + off;
    const mask = r() < 0.06 ? 1 << Math.floor(r() * 5) : g.mask & 31;
    const skip = r() < 0.05;
    if (pad) {
      for (let l = 0; l < 5; l++) if (mask & (1 << l)) ev.push({ t: t + l * 0.004, f: () => ((held |= 1 << l), j.tap(t + l * 0.004, l, held)) });
      if (g.mask === 32) ev.push({ t, f: () => j.openStrum(t) });
    } else {
      const lag = (r() - 0.6) * 0.06;
      ev.push({ t: t + lag, f: () => ((held = mask), j.fretChange(t + lag, held)) });
      if (!skip && (g.kind === 'strum' || r() < 0.3)) ev.push({ t, f: () => j.strum(t, held) });
      if (r() < 0.03) ev.push({ t: t + 0.05, f: () => j.strum(t + 0.05, held) });
    }
    const up = t + (g.length ? g.length * (r() < 0.7 ? 1 : 0.5) : 0.08);
    ev.push({ t: up, f: () => ((held &= ~mask), pad ? undefined : j.fretChange(up, held)) });
  }
  ev.sort((a, b) => a.t - b.t);
  let k = 0;
  for (let t = 0; t < time + 2; t += 1 / 120) {
    while (k < ev.length && ev[k].t <= t) ev[k++].f();
    if (j.ultraMeter >= 0.5) j.activateUltra();
    j.frame(t, held, t % 2 < 1 ? 1 : 0);
  }
  return j;
}
export const summary = (j: Judge) => ({ ...j.stats, score: Math.round(j.stats.score * 1000) / 1000, base: j.baseScore(), ultra: Math.round(j.ultraMeter * 1e6) / 1e6 });

const RUNS: [string, number, Partial<JudgeOptions>, boolean][] = [
  ['strum 1', 1, {}, false], ['strum 2', 22, {}, false], ['strum 3', 333, {}, false],
  ['precyzja', 4, { windowScale: 0.6 }, false], ['wszystko strumem', 5, { allStrum: true }, false],
  ['bez strumu 1', 6, {}, true], ['bez strumu 2', 77, {}, true],
];

describe('Uproszczony = gra sprzed 0.6', () => {
  it.each(RUNS)('%s: co do punktu ten sam wynik', (name, seed, opts, pad) => {
    expect(summary(randomRun(seed, opts, pad))).toEqual((golden as Record<string, unknown>)[name]);
  });
});

const G = 1, R = 2, Y = 4, B = 8;
const beats = beatsForConstantTempo(120, 4, 200);
const classic = (notes: ChartNote[], opts: Partial<JudgeOptions> = {}) => new Judge(notes, { rules: RULES.classic, beats, ...opts });
const kinds = (ev: JudgeEvent[]) => ev.map((e) => e.kind);

describe('Klasyczny (docs/plan-0.6.md)', () => {
  it('okno ±70 ms, oceny 22,5 / 45 / 70, stałe dla gracza przy innym tempie', () => {
    const at = (d: number, rate = 1) => {
      const e = classic([{ time: 5, lane: 0 }], { rate }).strum(5 + d, G)[0];
      return e?.kind === 'hit' ? e.grade : null;
    };
    expect([at(0.02), at(-0.04), at(0.069), at(0.075), at(-0.075)]).toEqual(['perfect', 'good', 'ok', null, null]);
    expect([at(0.1, 1.5), at(0.11, 1.5)]).toEqual(['ok', null]);
  });

  it('próg można docisnąć 50 ms po strumie', () => {
    const run = (d: number) => {
      const j = classic([{ time: 1, lane: 0 }, { time: 2, lane: 0 }]);
      j.strum(1, G);
      j.strum(2, 0);
      return kinds(j.fretChange(2 + d, G));
    };
    expect(run(0.045)).toContain('hit');
    expect(run(0.055)).toContain('overstrum');
  });

  it('strum do 30 ms przed oknem poczeka na nutę, wcześniejszy to overstrum', () => {
    const run = (early: number) => {
      const j = classic([{ time: 1, lane: 0 }, { time: 2, lane: 0 }]);
      j.strum(1, G);
      const s = 2 - 0.07 - early;
      const ev = j.strum(s, G);
      for (let t = s; t < 2.2; t += 1 / 240) ev.push(...j.frame(t, G));
      return kinds(ev);
    };
    expect(run(0.02)).toEqual(['hit']);
    expect(run(0.05)).toEqual(['overstrum', 'miss']);
  });

  it('trzymany próg po strumie zalicza HOPO, a następne HOPO wymaga ruchu palców', () => {
    const j = classic([{ time: 1, lane: 2 }, { time: 1.3, lane: 2, kind: 'hopo' }, { time: 1.6, lane: 2, kind: 'hopo' }]);
    j.strum(1, Y);
    const ev: JudgeEvent[] = [];
    for (let t = 1; t < 2; t += 0.01) ev.push(...j.frame(t, Y));
    expect(kinds(ev)).toEqual(['hit', 'miss']);
    expect(ev[0]).toMatchObject({ held: true, grade: 'perfect' });
  });

  it('po pudle trzymany próg nic nie gra; tap działa bez combo, HOPO nie', () => {
    const j = classic([{ time: 1, lane: 0 }, { time: 1.4, lane: 2, kind: 'tap' }]);
    for (let t = 1; t < 1.6; t += 0.01) j.frame(t, Y);
    expect(j.stats.miss).toBe(2);
    const tap = classic([{ time: 1, lane: 2, kind: 'tap' }]);
    tap.fretChange(0.8, Y);
    tap.frame(1.001, Y);
    expect(tap.stats.combo).toBe(1);
    expect(kinds(classic([{ time: 1, lane: 2, kind: 'hopo' }]).fretChange(1, Y))).toEqual([]);
  });

  it('zejście z trzymanego progu tuż przed HOPO, które już grał, nie psuje go', () => {
    const j = classic([{ time: 1, lane: 1 }, { time: 1.2, lane: 1, kind: 'hopo' }, { time: 1.25, lane: 0, kind: 'hopo' }]);
    j.strum(1, G | R);
    j.frame(1.1, G | R);
    j.fretChange(1.17, G);
    for (let t = 1.17; t < 1.4; t += 0.01) j.frame(t, G);
    expect(j.stats.miss).toBe(0);
  });

  it('strum przeskakuje nutę tylko bez combo', () => {
    const notes: ChartNote[] = [{ time: 1, lane: 0 }, { time: 2, lane: 1 }, { time: 2.05, lane: 2 }];
    const j = classic(notes);
    j.strum(1, G);
    expect(kinds(j.strum(2.04, Y))).not.toContain('hit');
    expect(kinds(classic(notes.slice(1)).strum(2.04, Y))).toEqual(['miss', 'hit']);
  });

  it('niższe progi wolno trzymać przy akordzie HOPO, przy akordzie ze strumem nie', () => {
    const chord = (kind: 'hopo' | 'strum'): ChartNote[] => [{ time: 1, lane: 0 }, { time: 1.5, lane: 1, kind }, { time: 1.5, lane: 3, kind }];
    const h = classic(chord('hopo'));
    h.strum(1, G);
    expect(kinds(h.fretChange(1.5, G | R | B))).toEqual(['hit']);
    const s = classic(chord('strum'));
    s.strum(1, G);
    expect(kinds(s.strum(1.5, G | R | B))).toEqual([]);
  });

  it('przy trzymanej długiej grają się następne nuty, a ona trwa', () => {
    for (const [held, note] of [[G, 1], [R, 0]] as const) {
      const long = held === G ? 0 : 1;
      const j = classic([{ time: 1, lane: long, length: 2 }, { time: 2, lane: note }]);
      j.strum(1, held);
      j.frame(1.5, held);
      expect(kinds(j.strum(2, G | R))).toEqual(['hit']);
      expect(j.sustaining).toBe(true);
      j.frame(2.5, held);
      expect(j.sustaining).toBe(true);
      expect(kinds(j.frame(2.9, 0))).toEqual(['sustainDrop']);
    }
  });

  it('puszczenie długiej: 25 ms zapasu', () => {
    const run = (left: number) => {
      const j = classic([{ time: 1, lane: 0, length: 1 }]);
      j.strum(1, G);
      return kinds(j.frame(2 - left, 0));
    };
    expect([run(0.02), run(0.04)]).toEqual([[], ['sustainDrop']]);
  });

  it('overstrum zeruje combo, zrywa długą nutę i psuje trwającą frazę, ale nie tę, która dopiero się zacznie', () => {
    const run = (phraseFrom: number) => {
      const j = classic([{ time: 1, lane: 0, length: 3 }, { time: 5, lane: 0 }, { time: 6, lane: 0 }], { ultra: [{ time: phraseFrom, end: 7 }] });
      j.strum(1, G);
      const ev = j.strum(2, G).concat(j.frame(2.06, G));
      j.strum(5, G);
      j.strum(6, G);
      return [kinds(ev), j.stats.phrasesHit];
    };
    expect(run(0.5)).toEqual([['overstrum', 'sustainDrop'], 0]);
    expect(run(4)).toEqual([['overstrum', 'sustainDrop'], 1]);
  });

  it('strum przed pierwszą nutą, w przerwie od 9 s i po ostatniej nie karze', () => {
    const j = classic([{ time: 2, lane: 0 }, { time: 14, lane: 0 }]);
    const strum = (t: number) => kinds(j.strum(t, G).concat(j.frame(t + 0.06, G)));
    expect(strum(1)).toEqual([]);
    expect(strum(2)).toEqual(['hit']);
    expect(strum(8)).toEqual([]);
    expect(strum(14)).toEqual(['hit']);
    expect(strum(20)).toEqual([]);
    expect(j.stats.combo).toBe(2);
  });

  it('długi akord: puszczenie jednego progu gasi tylko tę nutę, zły wyższy próg zrywa wszystko (0.6.8)', () => {
    const chord = () => {
      const j = classic([{ time: 1, lane: 0, length: 2 }, { time: 1, lane: 1, length: 2 }]);
      j.strum(1, G | R);
      j.frame(1.5, G | R);
      return j;
    };
    const full = chord();
    full.frame(3, G | R);
    for (const one of [G, R]) {
      const j = chord();
      expect(kinds(j.frame(2, one))).toEqual([]);
      expect([...j.tailState]).toEqual(one === G ? [TailState.Holding, TailState.Dropped] : [TailState.Dropped, TailState.Holding]);
      // Puszczona nuta nie wraca, a trzymana płaci do końca tyle co cały akord.
      j.frame(3, G | R);
      expect(j.stats.score).toBeCloseTo(full.stats.score, 5);
    }
    const none = chord();
    expect(kinds(none.frame(2, 0))).toEqual(['sustainDrop']);
    const extra = chord();
    expect(kinds(extra.frame(2, G | R | Y))).toEqual(['sustainDrop']);
  });

  it('długi akord z różnymi długościami i nuty grane w trakcie: reszta trwa (0.6.8)', () => {
    const j = classic([{ time: 1, lane: 0, length: 3 }, { time: 1, lane: 1, length: 1 }, { time: 2.5, lane: 2 }]);
    j.strum(1, G | R);
    j.frame(1.2, G | R);
    expect(kinds(j.frame(1.5, G))).toEqual(['sustainDrop']);
    expect(j.sustaining).toBe(true);
    expect(kinds(j.strum(2.5, G | Y))).toEqual(['hit']);
    expect(kinds(j.frame(2.7, G | Y))).toEqual([]);
    expect(j.sustaining).toBe(true);
  });

  it('jeden próg z akordu dwóch nut nie zalicza niczego (jak w YARG)', () => {
    const j = classic([{ time: 1, lane: 0, length: 2 }, { time: 1, lane: 1, length: 2 }]);
    expect(kinds(j.strum(1, G))).toEqual([]);
    expect(kinds(j.frame(1.2, G))).toContain('miss');
  });

  it('długi akord płaci jak jedna nuta, a nuty różnej długości osobno', () => {
    const chord = (b: number) => classic([{ time: 1, lane: 0, length: 1 }, { time: 1, lane: 1, length: b }]).baseScore();
    expect(chord(1)).toBe(100 + 50);
    expect(chord(0.5)).toBe(100 + 50 + 25);
  });

  it('Ultra: pełny pasek starcza na 8 taktów, whammy ładuje go w 30 bitów', () => {
    const j = classic([{ time: 1, lane: 0, length: 60 }], { ultra: [{ time: 1, end: 1.1 }] });
    j.strum(1, G);
    const before = j.ultraMeter;
    for (let t = 1; t <= 4.001; t += 0.05) j.frame(t, G, 1);
    expect(j.ultraMeter - before).toBeCloseTo(6 / 30, 2);
    j.ultraMeter = 1;
    j.activateUltra();
    const t0 = 4.05;
    let t = t0;
    j.frame(t, G);
    while (j.ultraActive && t < 40) j.frame((t += 0.01), G);
    expect(t - t0).toBeCloseTo(16, 0);
  });

  it('solówka nie liczy się do gwiazdek, progi jak w Clone Hero', () => {
    const j = classic([{ time: 1, lane: 0 }], { solos: [{ time: 0.5, end: 1.5 }] });
    j.strum(1, G);
    j.frame(3, 0);
    expect([j.stats.score, j.starScore]).toEqual([150, 50]);
    expect([0.23, 0.24, 0.48, 1, 2, 2.8].map((x) => starsFor(x * 1000, 1000, RULES.classic))).toEqual([0, 1, 2, 3, 4, 5]);
  });

  it('gra bez strumu: zbędne wciśnięcie zeruje combo, ale nie zrywa długiej nuty', () => {
    const j = classic([{ time: 1, lane: 0, length: 4 }, { time: 6, lane: 0 }]);
    j.tap(1, 0, G);
    expect(kinds(j.tap(3, 1, G | R))).toEqual(['overstrum']);
    expect([j.stats.combo, j.sustaining]).toEqual([0, true]);
  });
});

describe('zapis naciśnięć', () => {
  it('odtworzona gra daje te same trafienia i wynik na obu zestawach', () => {
    const notes: ChartNote[] = Array.from({ length: 60 }, (_, i) => ({ time: 1 + i * 0.4, lane: i % 5, length: i % 7 ? 0 : 0.3 }));
    for (const rules of [RULES.classic, RULES.simple]) {
      const j = new Judge(notes, { beats, rules });
      j.log = new InputLog();
      for (const g of j.groups) {
        const off = ((g.notes[0] * 37) % 80) / 1000 - 0.04;
        j.fretChange(g.time + off - 0.02, g.mask);
        j.strum(g.time + off, g.mask);
        for (let t = g.time + off; t < g.time + 0.28; t += 1 / 120) j.frame(t, g.mask);
      }
      j.frame(40, 0);
      const back = replay(notes, { beats, rules }, readLog(j.log.toString()));
      expect([back.stats.perfect + back.stats.good + back.stats.ok, back.stats.miss, back.stats.overstrum]).toEqual([j.stats.perfect + j.stats.good + j.stats.ok, j.stats.miss, j.stats.overstrum]);
      expect(Math.abs(back.stats.score - j.stats.score) / j.stats.score).toBeLessThan(0.02);
    }
  });
});

describe('zestaw w kluczu tabeli', () => {
  it('Klasyczny ma dopisek, dawne wyniki zostają w Uproszczonym', () => {
    expect([withRuleset('', 'classic'), withRuleset('precision+t125', 'classic'), withRuleset('precision', 'simple')]).toEqual(['classic', 'classic+precision+t125', 'precision']);
    expect([rulesetOf(undefined), rulesetOf('precision'), rulesetOf('classic+sudden')]).toEqual(['simple', 'simple', 'classic']);
    expect(plainMods('classic+sudden')).toBe('sudden');
  });
});
