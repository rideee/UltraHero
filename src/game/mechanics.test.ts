import { describe, expect, it } from 'vitest';
import { beatsForConstantTempo, type ChartNote } from './chart';
import { Judge, NoteState, TailState } from './judge';
import { RULES } from './ruleset';
import { BeatClock, baseMultiplier, gaugeFill, rankFor, starsFor, teamUltraFactor } from './scoring';

const G = 1, R = 2, Y = 4;
/** 120 BPM: bit co 0,5 s. */
const beats = beatsForConstantTempo(120, 4, 60);

describe('HOPO i tap w trybie ze strumem', () => {
  const notes: ChartNote[] = [
    { time: 1, lane: 0, kind: 'strum' },
    { time: 1.25, lane: 1, kind: 'hopo' },
    { time: 1.5, lane: 2, kind: 'hopo' },
  ];

  it('HOPO po trafionej nucie gra się samym progiem', () => {
    const j = new Judge(notes);
    j.strum(1, G);
    const ev = j.fretChange(1.25, G | R);
    expect(ev.some((e) => e.kind === 'hit')).toBe(true);
    expect(j.fretChange(1.5, G | R | Y).some((e) => e.kind === 'hit')).toBe(true);
    expect(j.stats.combo).toBe(3);
  });

  it('HOPO bez combo wymaga strumu', () => {
    const j = new Judge(notes.slice(1));
    expect(j.fretChange(1.25, R)).toEqual([]);
    expect(j.strum(1.26, R).some((e) => e.kind === 'hit')).toBe(true);
  });

  it('strum tuż po HOPO zagranym progiem nie jest overstrumem', () => {
    const j = new Judge(notes);
    j.strum(1, G);
    j.fretChange(1.25, G | R);
    j.strum(1.3, G | R);
    expect(j.stats.overstrum).toBe(0);
  });

  it('tap gra się progiem nawet bez combo', () => {
    const j = new Judge([{ time: 1, lane: 3, kind: 'tap' }]);
    expect(j.fretChange(1.02, 8).some((e) => e.kind === 'hit')).toBe(true);
  });

  it('HOPO nie przeskakuje nut: zły próg nic nie trafia', () => {
    const j = new Judge(notes);
    j.strum(1, G);
    // Żółty zamiast czerwonego: następna (czerwona) nie pasuje, żółtej dalej nie wolno ruszyć.
    expect(j.fretChange(1.3, Y)).toEqual([]);
  });
});

describe('open', () => {
  it('strum bez progów gra open, z progiem nie', () => {
    const j = new Judge([{ time: 1, lane: 5 }]);
    j.strum(1, G);
    expect(j.noteState[0]).toBe(NoteState.Pending);
    const j2 = new Judge([{ time: 1, lane: 5 }]);
    expect(j2.strum(1, 0).some((e) => e.kind === 'hit')).toBe(true);
  });

  it('gamepad mode: strum gra open niezależnie od progów, bez open nic nie psuje', () => {
    const j = new Judge([
      { time: 1, lane: 5 },
      { time: 2, lane: 0 },
    ]);
    expect(j.openStrum(1.01).some((e) => e.kind === 'hit')).toBe(true);
    expect(j.openStrum(2)).toEqual([]);
    expect(j.stats.overstrum).toBe(0);
  });
});

describe('sustain', () => {
  const notes: ChartNote[] = [{ time: 1, lane: 0, length: 2 }];

  it('trzymany do końca daje 25 pkt za bit', () => {
    const j = new Judge(notes, { beats });
    j.tap(1, 0, G);
    for (let t = 1; t <= 3.1; t += 0.05) j.frame(t, G);
    // 50 za nutę + 4 bity × 25.
    expect(Math.round(j.stats.score)).toBe(150);
    expect(j.tailState[0]).toBe(TailState.None);
  });

  it('puszczony wcześnie: ogon szary, combo zostaje', () => {
    const j = new Judge(notes, { beats });
    j.tap(1, 0, G);
    j.frame(1.5, G);
    const ev = j.frame(1.6, 0);
    expect(ev.some((e) => e.kind === 'sustainDrop')).toBe(true);
    expect(j.tailState[0]).toBe(TailState.Dropped);
    expect(j.stats.combo).toBe(1);
    expect(Math.round(j.stats.score)).toBe(75);
  });

  it('puszczenie tuż przed końcem liczy się jako pełne', () => {
    const j = new Judge(notes, { beats });
    j.tap(1, 0, G);
    j.frame(2.95, G);
    j.frame(2.96, 0);
    expect(Math.round(j.stats.score)).toBe(150);
  });

  // Autor 2026-12-17: akord czerwony (bez ogona) + niebieski (z ogonem); puszczenie czerwonego zrywało niebieski.
  it('akord: puszczenie nuty bez ogona nie zrywa ogona drugiej', () => {
    const B = 8;
    const chord: ChartNote[] = [
      { time: 1, lane: 1 },
      { time: 1, lane: 3, length: 2 },
    ];
    const j = new Judge(chord, { beats });
    expect(j.strum(1, R | B).some((e) => e.kind === 'hit')).toBe(true);
    j.frame(1.2, R | B);
    const ev = [...j.frame(1.3, B), ...j.frame(2, B), ...j.frame(3.1, B)];
    expect(ev.some((e) => e.kind === 'sustainDrop')).toBe(false);
    expect(j.tailState[1]).toBe(TailState.None);
  });

  it('akord: puszczenie nuty z ogonem dalej zrywa', () => {
    const B = 8;
    const chord: ChartNote[] = [
      { time: 1, lane: 1 },
      { time: 1, lane: 3, length: 2 },
    ];
    const j = new Judge(chord, { beats });
    j.strum(1, R | B);
    expect(j.frame(1.5, R).some((e) => e.kind === 'sustainDrop')).toBe(true);
  });

  it('ogony różnej długości: po końcu krótszego jego próg można puścić', () => {
    const chord: ChartNote[] = [
      { time: 1, lane: 0, length: 0.5 },
      { time: 1, lane: 2, length: 2 },
    ];
    const j = new Judge(chord, { beats });
    j.strum(1, G | Y);
    expect(j.frame(1.2, G | Y).some((e) => e.kind === 'sustainDrop')).toBe(false);
    expect(j.frame(1.3, Y).some((e) => e.kind === 'sustainDrop')).toBe(true);
    const k = new Judge(chord, { beats });
    k.strum(1, G | Y);
    k.frame(1.5, G | Y);
    expect([...k.frame(1.6, Y), ...k.frame(3.1, Y)].some((e) => e.kind === 'sustainDrop')).toBe(false);
  });
});

describe('mnożnik i Ultra', () => {
  it('mnożnik rośnie co 10 combo do ×4', () => {
    expect([0, 9, 10, 19, 20, 30, 99].map(baseMultiplier)).toEqual([1, 1, 2, 2, 3, 4, 4]);
  });

  /** 8 nut co 0,5 s, frazy Ultra: nuty 0–1 i 2–3. */
  const notes: ChartNote[] = Array.from({ length: 8 }, (_, i) => ({ time: 1 + i * 0.5, lane: 0 }));
  const ultra = [
    { time: 1, end: 1.6 },
    { time: 2, end: 2.6 },
  ];

  it('ukończona fraza daje 25%, pudło w frazie nic', () => {
    const j = new Judge(notes, { ultra, beats });
    j.tap(1, 0, G);
    const ev = j.tap(1.5, 0, G);
    expect(ev.some((e) => e.kind === 'phrase')).toBe(true);
    expect(j.ultraMeter).toBeCloseTo(0.25);
    j.tap(2, 0, G);
    j.frame(2.7, G); // nuta 2,5 s minęła: pudło
    expect(j.ultraMeter).toBeCloseTo(0.25);
    expect(j.stats.phrasesHit).toBe(1);
  });

  it('Ultra od połowy wskaźnika, podwaja mnożnik i się zużywa', () => {
    const j = new Judge(notes, { ultra, beats });
    for (const [i, t] of [1, 1.5, 2, 2.5].entries()) {
      j.tap(t, 0, G);
      if (i === 1) expect(j.activateUltra()).toEqual([]); // 25%: za mało
    }
    expect(j.ultraMeter).toBeCloseTo(0.5);
    expect(j.activateUltra()).toEqual([{ kind: 'ultraOn' }]);
    expect(j.multiplier).toBe(2);
    j.frame(2.5, G);
    // 50% = 16 bitów = 8 s przy 120 BPM.
    j.frame(6.5, G);
    expect(j.ultraMeter).toBeCloseTo(0.25, 2);
    const ev = j.frame(10.6, G);
    expect(ev.some((e) => e.kind === 'ultraOff')).toBe(true);
    expect(j.ultraActive).toBe(false);
  });

  it('wspólne Ultra w kooperacji: 1 gracz ×2, 2 graczy ×3, 3 i 4 graczy ×4', () => {
    expect([0, 1, 2, 3, 4].map(teamUltraFactor)).toEqual([2, 2, 3, 4, 4]);
    const j = new Judge(notes, { ultra, beats });
    for (const t of [1, 1.5, 2, 2.5]) j.tap(t, 0, G);
    j.activateUltra();
    j.ultraFactor = teamUltraFactor(2);
    expect(j.multiplier).toBe(3);
    j.reset();
    expect(j.ultraFactor).toBe(2);
  });

  it('whammy na sustainie z frazy ładuje wskaźnik', () => {
    const j = new Judge([{ time: 1, lane: 0, length: 4 }], { ultra: [{ time: 1, end: 1.1 }], beats });
    j.tap(1, 0, G);
    const after = j.ultraMeter;
    for (let t = 1; t <= 5; t += 0.05) j.frame(t, G, 1);
    // 8 bitów × 1/32.
    expect(j.ultraMeter - after).toBeCloseTo(0.25, 2);
  });
});

describe('licznik mnożnika', () => {
  it('pokazuje drogę do następnego stopnia, a na najwyższym zostaje pełny', () => {
    expect(gaugeFill(0)).toEqual({ step: 1, fill: 0 });
    expect(gaugeFill(5)).toEqual({ step: 1, fill: 0.5 });
    expect(gaugeFill(10)).toEqual({ step: 2, fill: 0 });
    expect(gaugeFill(29)).toEqual({ step: 3, fill: 0.9 });
    expect(gaugeFill(30)).toEqual({ step: 4, fill: 1 });
    expect(gaugeFill(500)).toEqual({ step: 4, fill: 1 });
  });
});

describe('oceny końcowe', () => {
  it('BeatClock liczy bity z linii taktu', () => {
    const c = new BeatClock(beats);
    expect(c.pos(beats[0].time + 1)).toBeCloseTo(2);
    expect(c.beatsBetween(1, 3)).toBeCloseTo(4);
  });

  it('gwiazdki z wyniku względem bazowego', () => {
    expect(starsFor(0, 1000, RULES.simple)).toBe(0);
    expect(starsFor(500, 1000, RULES.simple)).toBe(2);
    expect(starsFor(1000, 1000, RULES.simple)).toBe(3);
    expect(starsFor(2100, 1000, RULES.simple)).toBe(3);
    expect(starsFor(3400, 1000, RULES.simple)).toBe(4);
    expect(starsFor(3500, 1000, RULES.simple)).toBe(5);
  });

  it('ranga z celności', () => {
    expect([1, 0.95, 0.85, 0.7, 0.3].map(rankFor)).toEqual(['S', 'A', 'B', 'C', 'D']);
  });

  it('wynik bazowy: nuty i sustainy bez mnożnika', () => {
    const j = new Judge(
      [
        { time: 1, lane: 0 },
        { time: 2, lane: 0, length: 1 },
        { time: 2, lane: 1, length: 1 },
      ],
      { beats },
    );
    // 3 nuty × 50 + akord 2 nuty × 2 bity × 25.
    expect(j.baseScore()).toBe(250);
  });
});

describe('bonus za solówkę', () => {
  it('po końcu solówki dolicza 100 pkt za każdą trafioną nutę', () => {
    const notes = [0, 0.5, 1, 1.5].map((time) => ({ time, lane: 0 }));
    const j = new Judge(notes, { solos: [{ time: 0.4, end: 1.6 }] });
    j.frame(0.5, 0, 0, true);
    j.frame(1.0, 0, 0, true);
    const before = j.stats.score;
    // 1.5 nie trafiona: pudło po oknie
    const ev = j.frame(2.0, 0, 0, false);
    const solo = ev.find((e) => e.kind === 'solo');
    expect(solo).toEqual({ kind: 'solo', hit: 2, total: 3, bonus: 200 });
    expect(j.stats.score).toBe(before + 200);
    expect(j.stats.soloBonus).toBe(200);
  });
});
