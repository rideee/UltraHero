// SPDX-License-Identifier: GPL-3.0-or-later
import { describe, expect, it } from 'vitest';
import { chartFeatures } from './library.mjs';

describe('biblioteka /admin: co jest w chartcie', () => {
  it('.chart: partie i tekst', () => {
    const t = '[Song]\n{\n}\n[Events]\n{\n  192 = E "lyric Hel-"\n}\n[ExpertSingle]\n{\n}\n[HardDoubleBass]\n{\n}\n[ExpertDrums]\n{\n}\n';
    expect(chartFeatures(Buffer.from(t), false)).toEqual({ parts: ['guitar', 'bass', 'drums', 'vocals'], lyrics: true, levels: {} });
  });
  it('.chart: poziomy trudności tylko z nutami (autor 2026-12-11)', () => {
    const t = '[ExpertSingle]\n{\n  0 = N 0 0\n}\n[EasySingle]\n{\n  0 = N 1 0\n}\n[HardSingle]\n{\n}\n[MediumDoubleBass]\n{\n  0 = N 2 0\n}\n';
    expect(chartFeatures(Buffer.from(t), false).levels).toEqual({ guitar: ['easy', 'expert'], bass: ['medium'] });
  });
  it('.mid: poziomy z numerów nut w ścieżkach', () => {
    const track = (name, notes) => {
      const ev = [0x00, 0xff, 0x03, name.length, ...Buffer.from(name, 'latin1')];
      for (const n of notes) ev.push(0x00, 0x90, n, 100, 0x10, 0x80, n, 0);
      ev.push(0x00, 0xff, 0x2f, 0x00);
      const h = Buffer.alloc(8);
      h.write('MTrk', 0, 'latin1');
      h.writeUInt32BE(ev.length, 4);
      return Buffer.concat([h, Buffer.from(ev)]);
    };
    const head = Buffer.from([0x4d, 0x54, 0x68, 0x64, 0, 0, 0, 6, 0, 1, 0, 2, 1, 0xe0]);
    const mid = Buffer.concat([head, track('PART GUITAR', [96, 84, 60]), track('PART BASS', [100])]);
    expect(chartFeatures(mid, true).levels).toEqual({ guitar: ['easy', 'hard', 'expert'], bass: ['expert'] });
  });
  it('.mid: nazwy ścieżek, GHL osobno', () => {
    const t = 'MThd....MTrk..PART GUITAR..MTrk..PART GUITAR GHL..MTrk..PART VOCALS..';
    expect(chartFeatures(Buffer.from(t, 'latin1'), true)).toEqual({ parts: ['guitar', 'ghl', 'vocals'], lyrics: true, levels: {} });
    expect(chartFeatures(Buffer.from('PART BASS GHL', 'latin1'), true)).toEqual({ parts: ['ghl'], lyrics: false, levels: {} });
  });
});
