// SPDX-License-Identifier: GPL-3.0-or-later
import { describe, expect, it } from 'vitest';
import { chartFeatures } from './library.mjs';

describe('biblioteka /admin: co jest w chartcie', () => {
  it('.chart: partie i tekst', () => {
    const t = '[Song]\n{\n}\n[Events]\n{\n  192 = E "lyric Hel-"\n}\n[ExpertSingle]\n{\n}\n[HardDoubleBass]\n{\n}\n[ExpertDrums]\n{\n}\n';
    expect(chartFeatures(Buffer.from(t), false)).toEqual({ parts: ['guitar', 'bass', 'drums', 'vocals'], lyrics: true });
  });
  it('.mid: nazwy ścieżek, GHL osobno', () => {
    const t = 'MThd....MTrk..PART GUITAR..MTrk..PART GUITAR GHL..MTrk..PART VOCALS..';
    expect(chartFeatures(Buffer.from(t, 'latin1'), true)).toEqual({ parts: ['guitar', 'ghl', 'vocals'], lyrics: true });
    expect(chartFeatures(Buffer.from('PART BASS GHL', 'latin1'), true)).toEqual({ parts: ['ghl'], lyrics: false });
  });
});
