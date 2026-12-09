import { describe, expect, it } from 'vitest';
import { buildGroups, fretsMatch, gradeFor, Judge, NoteState } from './judge';

const G = 1, R = 2, Y = 4, B = 8, O = 16;

describe('gradeFor', () => {
  it('przypisuje oceny według okien', () => {
    expect(gradeFor(0)).toBe('perfect');
    expect(gradeFor(-0.03)).toBe('perfect');
    expect(gradeFor(0.05)).toBe('good');
    expect(gradeFor(-0.1)).toBe('ok');
    expect(gradeFor(0.2)).toBeNull();
  });
});

describe('fretsMatch', () => {
  it('pojedyncza nuta pozwala trzymać niższe progi', () => {
    expect(fretsMatch(Y, Y)).toBe(true);
    expect(fretsMatch(Y, G | Y)).toBe(true);
    expect(fretsMatch(Y, Y | B)).toBe(false);
    expect(fretsMatch(Y, 0)).toBe(false);
  });

  it('akord wymaga dokładnie tych progów', () => {
    expect(fretsMatch(G | R, G | R)).toBe(true);
    expect(fretsMatch(G | R, G | R | Y)).toBe(false);
    expect(fretsMatch(R | O, O)).toBe(false);
  });
});

describe('buildGroups', () => {
  it('łączy nuty o tym samym czasie w akord', () => {
    const groups = buildGroups([
      { time: 1, lane: 0 },
      { time: 1, lane: 2 },
      { time: 1.5, lane: 1 },
    ]);
    expect(groups.map((g) => [g.time, g.mask, g.notes])).toEqual([
      [1, G | Y, [0, 1]],
      [1.5, R, [2]],
    ]);
  });
});

describe('Judge', () => {
  const notes = [
    { time: 1, lane: 0 },
    { time: 2, lane: 1 },
    { time: 2, lane: 3 },
    { time: 3, lane: 2 },
  ];

  it('trafienia w oknie, combo i ocena akordu', () => {
    const j = new Judge(notes);
    expect(j.strum(1.02, G)).toMatchObject([{ kind: 'hit', grade: 'perfect' }]);
    expect(j.strum(2.06, R | B)).toMatchObject([{ kind: 'hit', grade: 'good' }]);
    expect(j.stats.combo).toBe(2);
    expect(Array.from(j.noteState)).toEqual([NoteState.Hit, NoteState.Hit, NoteState.Hit, NoteState.Pending]);
  });

  it('strum bez nuty w oknie to overstrum i przerwane combo', () => {
    const j = new Judge(notes);
    j.strum(1, G);
    expect(j.strum(1.5, G)).toMatchObject([{ kind: 'overstrum' }]);
    expect(j.stats.combo).toBe(0);
    expect(j.stats.overstrum).toBe(1);
  });

  it('złe progi to overstrum, a nuta czeka dalej do końca okna', () => {
    const j = new Judge(notes);
    expect(j.strum(0.98, R)).toMatchObject([{ kind: 'overstrum' }]);
    expect(j.strum(1.01, G)).toMatchObject([{ kind: 'hit' }]);
  });

  it('nuta, której okno minęło, jest chybiona', () => {
    const j = new Judge(notes);
    expect(j.advance(1.1)).toEqual([]);
    expect(j.advance(1.12)).toMatchObject([{ kind: 'miss' }]);
    expect(j.stats.miss).toBe(1);
  });

  it('trafienie późniejszej nuty w oknie oznacza wcześniejsze jako chybione', () => {
    const j = new Judge([
      { time: 1, lane: 0 },
      { time: 1.08, lane: 1 },
    ]);
    const ev = j.strum(1.08, R);
    expect(ev.map((e) => e.kind)).toEqual(['miss', 'hit']);
  });

  it('autoplay trafia wszystko idealnie', () => {
    const j = new Judge(notes);
    j.autoplay(10);
    expect(j.stats).toMatchObject({ perfect: 3, miss: 0, combo: 3, maxCombo: 3 });
  });

  it('reset czyści stan', () => {
    const j = new Judge(notes);
    j.autoplay(10);
    j.reset();
    expect(j.stats.perfect).toBe(0);
    expect(j.groups.every((g) => g.state === NoteState.Pending)).toBe(true);
  });
});
