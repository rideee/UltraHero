import { describe, expect, it } from 'vitest';
import { AnalysisRecorder, HIST_BINS, calibSuggestion, offsetStats } from './analysis';
import { NoteState, type NoteGroup } from './judge';

const group = (mask: number, kind: NoteGroup['kind'] = 'strum', length = 0): NoteGroup => ({ time: 0, mask, notes: [0], state: NoteState.Pending, kind, length, phrase: -1 });

describe('analiza po utworze', () => {
  it('liczy przesunięcia, wcześnie i późno', () => {
    const s = offsetStats([-40, -20, 0, 10, 30, 500]);
    expect(s.hits).toBe(6);
    expect(s.early).toBe(2);
    expect(s.late).toBe(2);
    expect(s.median).toBe(5);
    expect(s.hist).toHaveLength(HIST_BINS);
    expect(s.hist.reduce((a, b) => a + b, 0)).toBe(6);
    expect(s.hist[HIST_BINS - 1]).toBe(1);
  });

  it('zbiera progi, rodzaje nut, sustainy i overstrum', () => {
    const r = new AnalysisRecorder();
    const chord = group(0b00011, 'hopo');
    const sus = group(0b00100, 'strum', 1);
    const sus2 = group(0b01000, 'strum', 1);
    r.record({ kind: 'hit', grade: 'perfect', offset: 0.01, group: chord });
    r.record({ kind: 'hit', grade: 'good', offset: -0.03, group: sus });
    r.record({ kind: 'hit', grade: 'good', offset: 0.02, group: sus2 });
    r.record({ kind: 'sustainDrop', group: sus2 });
    r.record({ kind: 'miss', group: group(1 << 5, 'tap') });
    r.record({ kind: 'overstrum', time: 1 });
    const a = r.result()!;
    expect(a.hits).toBe(3);
    expect(a.lanes.hit).toEqual([1, 1, 1, 1, 0, 0]);
    expect(a.lanes.miss).toEqual([0, 0, 0, 0, 0, 1]);
    expect(a.types.chord).toEqual([1, 1]);
    expect(a.types.single).toEqual([2, 2]);
    expect(a.types.open).toEqual([0, 1]);
    expect(a.types.hopo).toEqual([1, 1]);
    expect(a.types.tap).toEqual([0, 1]);
    expect(a.types.sustain).toEqual([1, 2]);
    expect(a.overstrum).toBe(1);
    r.reset();
    expect(r.result()).toBeNull();
  });

  it('proponuje kalibrację tylko przy wyraźnym przesunięciu', () => {
    const r = new AnalysisRecorder();
    for (let i = 0; i < 25; i++) r.record({ kind: 'hit', grade: 'good', offset: 0.03, group: group(1) });
    expect(calibSuggestion(r.result(), 10)).toBe(40);
    expect(calibSuggestion(r.result(), 295)).toBe(300);
    const few = new AnalysisRecorder();
    few.record({ kind: 'hit', grade: 'good', offset: 0.05, group: group(1) });
    expect(calibSuggestion(few.result(), 0)).toBeNull();
    const ok = new AnalysisRecorder();
    for (let i = 0; i < 25; i++) ok.record({ kind: 'hit', grade: 'perfect', offset: 0.016, group: group(1) });
    expect(calibSuggestion(ok.result(), 0)).toBeNull();
  });
});
