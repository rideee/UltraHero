import { describe, expect, it } from 'vitest';
import { emptyTrack, type RawChart, type TickNote } from './model';
import { buildPlayable } from './playable';
import { TempoMap } from './tempoMap';
import { parseSongIni, iniNumber, iniBool, stripTags } from './songIni';

function chartWith(notes: TickNote[], flags: [number, object][] = [], format: 'chart' | 'mid' = 'chart'): RawChart {
  const track = emptyTrack();
  track.notes = notes;
  for (const [tick, f] of flags) track.flags.set(tick, f);
  return {
    format,
    resolution: 192,
    offset: 0,
    tempos: [{ tick: 0, bpm: 120 }],
    timeSigs: [{ tick: 0, numerator: 4, denominator: 4 }],
    sections: [],
    tracks: { guitar: { expert: track } },
    endTick: 768,
  };
}

const n = (tick: number, lane: number, length = 0): TickNote => ({ tick, lane, length });

describe('TempoMap', () => {
  it('liczy sekundy przy zmianach tempa', () => {
    const t = new TempoMap(192, [
      { tick: 0, bpm: 120 },
      { tick: 768, bpm: 60 },
    ]);
    expect(t.toSeconds(192)).toBeCloseTo(0.5);
    expect(t.toSeconds(768)).toBeCloseTo(2);
    expect(t.toSeconds(960)).toBeCloseTo(3);
  });

  it('linie taktu według metrum, ze zmianą na 3/4', () => {
    const t = new TempoMap(192, [{ tick: 0, bpm: 120 }]);
    const beats = t.beatLines(
      [
        { tick: 0, numerator: 4, denominator: 4 },
        { tick: 768, numerator: 3, denominator: 4 },
      ],
      1344,
    );
    expect(beats.map((b) => (b.downbeat ? 'D' : '.')).join('')).toBe('D...D..D');
  });
});

describe('buildPlayable', () => {
  it('naturalne HOPO: blisko poprzedniej, inny próg, pojedyncza nuta', () => {
    const c = buildPlayable(chartWith([n(0, 0), n(64, 1), n(128, 1), n(384, 2), n(448, 0), n(448, 1), n(512, 2)]), 'guitar', 'expert');
    expect(c.notes.map((x) => x.kind)).toEqual(['strum', 'hopo', 'strum', 'strum', 'strum', 'strum', 'hopo']);
  });

  it('nuta zawarta w poprzednim akordzie nie jest HOPO', () => {
    const c = buildPlayable(chartWith([n(0, 0), n(0, 1), n(64, 1)]), 'guitar', 'expert');
    expect(c.notes[2].kind).toBe('strum');
  });

  it('flip (.chart N5) odwraca, tap wygrywa', () => {
    const c = buildPlayable(chartWith([n(0, 0), n(64, 1), n(384, 2), n(768, 3)], [[64, { flip: true }], [384, { flip: true }], [768, { tap: true }]]), 'guitar', 'expert');
    expect(c.notes.map((x) => x.kind)).toEqual(['strum', 'strum', 'hopo', 'tap']);
  });

  it('sekundy, sustainy i odcięcie krótkich sustainów w .mid', () => {
    const c = buildPlayable(chartWith([n(192, 2, 384), n(768, 3, 40)], [], 'mid'), 'guitar', 'expert', { delayMs: 100 });
    expect(c.notes[0].time).toBeCloseTo(0.6);
    expect(c.notes[0].length).toBeCloseTo(1);
    expect(c.notes[1].length).toBe(0);
  });

  it('open razem z progiem: zostaje próg', () => {
    const c = buildPlayable(chartWith([n(0, 5), n(0, 2)]), 'guitar', 'expert');
    expect(c.notes.map((x) => x.lane)).toEqual([2]);
  });
});

describe('song.ini', () => {
  it('czyta sekcję [song] bez względu na wielkość liter', () => {
    const ini = parseSongIni('﻿[Song]\r\nName = Megasong\nARTIST=Emma_MA\ndelay = -120\nmodchart = True\n[other]\nname = x');
    expect(ini.name).toBe('Megasong');
    expect(ini.artist).toBe('Emma_MA');
    expect(iniNumber(ini, 'delay')).toBe(-120);
    expect(iniBool(ini, 'modchart')).toBe(true);
    expect(stripTags('<color=#ff0000>Red</color> Song')).toBe('Red Song');
  });
});
