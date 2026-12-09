import { describe, expect, it } from 'vitest';
import { emptyTrack, type RawChart, type TickNote } from './model';
import { missingDifficulties, reduceTrack, withReducedTrack } from './reduce';
import { buildPlayable } from './playable';
import { withGeneratedParts } from '../library/entry';

const RES = 192;

/** 120 BPM: ćwierćnuta = 0,5 s. Szesnastki przez 4 takty, co bit akord G+Y+O, do tego sustain. */
function expertChart(): RawChart {
  const track = emptyTrack();
  const notes: TickNote[] = [];
  for (let i = 0; i < 64; i++) {
    const tick = i * (RES / 4);
    if (i % 4 === 0) for (const lane of [0, 2, 4]) notes.push({ tick, lane, length: 0 });
    else notes.push({ tick, lane: (i % 5) as number, length: 0 });
  }
  notes.push({ tick: 64 * (RES / 4), lane: 3, length: RES * 4 });
  track.notes = notes;
  track.flags.set(RES / 4, { tap: true });
  track.ultra = [{ tick: 0, length: RES * 4 }];
  return {
    format: 'chart',
    resolution: RES,
    offset: 0,
    tempos: [{ tick: 0, bpm: 120 }],
    timeSigs: [{ tick: 0, numerator: 4, denominator: 4 }],
    sections: [],
    tracks: { guitar: { expert: track } },
    endTick: 80 * RES,
  };
}

function groups(notes: TickNote[]): Map<number, number[]> {
  const m = new Map<number, number[]>();
  for (const n of notes) m.set(n.tick, [...(m.get(n.tick) ?? []), n.lane]);
  return m;
}

describe('generowanie łatwiejszych poziomów', () => {
  const raw = expertChart();
  const source = raw.tracks.guitar!.expert!;

  it('zachowuje odstępy, mocne miejsca taktu i limit akordów', () => {
    for (const [target, gap, maxChord, maxLane] of [
      ['hard', 0.14, 2, 4],
      ['medium', 0.24, 2, 3],
      ['easy', 0.42, 1, 2],
    ] as const) {
      const out = reduceTrack(raw, source, target);
      const g = groups(out.notes);
      const ticks = [...g.keys()].sort((a, b) => a - b);
      for (let i = 1; i < ticks.length; i++) expect((ticks[i] - ticks[i - 1]) / RES / 2).toBeGreaterThanOrEqual(gap - 1e-9);
      for (const lanes of g.values()) {
        expect(lanes.length).toBeLessThanOrEqual(maxChord);
        expect(Math.max(...lanes)).toBeLessThanOrEqual(maxLane);
      }
      // Każdy bit (mocne miejsce) zostaje.
      for (let beat = 0; beat < 16; beat++) expect(g.has(beat * RES)).toBe(true);
      expect(out.ultra).toEqual(source.ultra);
    }
  });

  it('średni i łatwy grają tylko strumem, trudny zachowuje tap', () => {
    expect([...reduceTrack(raw, source, 'easy').flags.values()].every((f) => f.forceStrum && !f.tap)).toBe(true);
    const hard = reduceTrack(raw, source, 'hard');
    // Szesnastka z tapem wypada na trudnym (za gęsto), ale flagi pozostałych nut przechodzą bez zmian.
    expect([...hard.flags.values()].some((f) => f.forceStrum)).toBe(false);
    const easyChart = buildPlayable(withReducedTrack(raw, 'guitar', 'easy'), 'guitar', 'easy');
    expect(easyChart.notes.every((n) => n.kind === 'strum')).toBe(true);
    expect(easyChart.notes.length).toBeLessThan(buildPlayable(raw, 'guitar', 'expert').notes.length / 3);
  });

  it('akord na łatwym zostaje najniższą nutą, sustain się zachowuje', () => {
    const g = groups(reduceTrack(raw, source, 'easy').notes);
    expect(g.get(0)).toEqual([0]);
    const last = reduceTrack(raw, source, 'easy').notes.at(-1)!;
    expect(last.length).toBe(RES * 4);
  });

  it('dokłada tylko brakujące łatwiejsze poziomy, oznaczone jako wygenerowane', () => {
    expect(missingDifficulties(['expert'])).toEqual(['hard', 'medium', 'easy']);
    expect(missingDifficulties(['expert', 'medium'])).toEqual(['hard', 'easy']);
    expect(missingDifficulties(['hard'])).toEqual(['medium', 'easy']);
    expect(missingDifficulties([])).toEqual([]);
    const parts = withGeneratedParts([
      { instrument: 'guitar', difficulty: 'expert' },
      { instrument: 'bass', difficulty: 'expert' },
      { instrument: 'bass', difficulty: 'hard' },
      { instrument: 'bass', difficulty: 'medium' },
      { instrument: 'bass', difficulty: 'easy' },
    ]);
    expect(parts.filter((p) => p.instrument === 'guitar').map((p) => [p.difficulty, !!p.generated])).toEqual([
      ['expert', false],
      ['hard', true],
      ['medium', true],
      ['easy', true],
    ]);
    expect(parts.filter((p) => p.instrument === 'bass').every((p) => !p.generated)).toBe(true);
  });
});
