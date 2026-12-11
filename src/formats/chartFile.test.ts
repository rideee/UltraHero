import { describe, expect, it } from 'vitest';
import { parseChartFile } from './chartFile';
import { buildPlayable } from './playable';
import { availableParts } from './model';

const SAMPLE = `[Song]
{
  Name = "Test Song"
  Artist = "Ultra Hero"
  Offset = 0
  Resolution = 192
}
[SyncTrack]
{
  0 = TS 4
  0 = B 120000
  768 = B 60000
  1536 = TS 6 3
}
[Events]
{
  0 = E "section Intro"
  768 = E "section Verse 1"
}
[ExpertSingle]
{
  0 = N 0 0
  192 = N 1 0
  192 = N 2 0
  256 = N 3 0
  256 = N 5 0
  384 = N 7 96
  768 = N 4 192
  768 = N 6 0
  768 = S 2 384
  800 = E solo
  1100 = E soloend
}
[HardDoubleBass]
{
  0 = N 0 0
}
[ExpertDrums]
{
  0 = N 0 0
}
`;

describe('parseChartFile', () => {
  const { chart, song } = parseChartFile(SAMPLE);

  it('czyta [Song], tempo, metrum i sekcje', () => {
    expect(song.name).toBe('Test Song');
    expect(chart.resolution).toBe(192);
    expect(chart.tempos).toEqual([
      { tick: 0, bpm: 120 },
      { tick: 768, bpm: 60 },
    ]);
    expect(chart.timeSigs[1]).toEqual({ tick: 1536, numerator: 6, denominator: 8 });
    expect(chart.sections.map((s) => s.name)).toEqual(['Intro', 'Verse 1']);
  });

  it('czyta nuty, open, flagi, Ultra i solo; pomija perkusję', () => {
    const t = chart.tracks.guitar!.expert!;
    expect(t.notes.map((n) => [n.tick, n.lane])).toEqual([
      [0, 0],
      [192, 1],
      [192, 2],
      [256, 3],
      [384, 5],
      [768, 4],
    ]);
    expect(t.flags.get(256)).toEqual({ flip: true });
    expect(t.flags.get(768)).toEqual({ tap: true });
    expect(t.ultra).toEqual([{ tick: 768, length: 384 }]);
    expect(t.solos).toEqual([{ tick: 800, length: 300 }]);
    expect(availableParts(chart).map((p) => `${p.instrument}/${p.difficulty}`)).toEqual(['guitar/expert', 'bass/hard']);
  });

  it('daje grywalne nuty w sekundach', () => {
    const c = buildPlayable(chart, 'guitar', 'expert');
    expect(c.notes.map((n) => +n.time.toFixed(3))).toEqual([0, 0.5, 0.5, 0.667, 1, 2]);
    // 256 po akordzie 192: naturalne HOPO (64 ticki), ale flip → strum.
    expect(c.notes[3].kind).toBe('strum');
    expect(c.notes[5]).toMatchObject({ kind: 'tap', lane: 4 });
    expect(c.notes[5].length).toBeCloseTo(1); // 192 ticki przy 60 BPM
    expect(c.ultra![0]).toEqual({ time: 2, end: 4 });
  });
});

describe('partia klawiszy (autor 2026-12-11)', () => {
  it('[ExpertKeyboard] to partia keys, perkusja dalej pominięta', () => {
    const t = SAMPLE + '[ExpertKeyboard]\n{\n  0 = N 2 0\n  192 = N 4 96\n}\n';
    const parts = availableParts(parseChartFile(t).chart);
    expect(parts.filter((p) => p.instrument === 'keys')).toEqual([{ instrument: 'keys', difficulty: 'expert', notes: 2 }]);
    const keys = buildPlayable(parseChartFile(t).chart, 'keys', 'expert');
    expect(keys.notes.map((n) => n.lane)).toEqual([2, 4]);
  });
});
