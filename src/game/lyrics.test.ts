import { describe, expect, it } from 'vitest';
import { buildLyricLines, cleanSyllable, lyricAt } from './lyrics';
import { parseChartFile } from '../formats/chartFile';

const text = (l: { words: { text: string; join: boolean }[] }) => l.words.map((w, i) => (i && !w.join ? ' ' : '') + w.text).join('');

describe('karaoke: tekst z chartu', () => {
  it('czyści znaczniki sylab', () => {
    expect(cleanSyllable('Hel-')).toEqual({ text: 'Hel', joinNext: true });
    expect(cleanSyllable('well=')).toEqual({ text: 'well-', joinNext: true });
    expect(cleanSyllable('+')).toBeNull();
    expect(cleanSyllable('yeah#')).toEqual({ text: 'yeah', joinNext: false });
    expect(cleanSyllable('$oh^')).toEqual({ text: 'oh', joinNext: false });
  });

  it('składa linijki z fraz, a bez fraz dzieli po przerwach', () => {
    const syl = [
      { time: 1, text: 'Hel-' },
      { time: 1.2, text: 'lo' },
      { time: 1.5, text: 'world' },
      { time: 4, text: 'a-' },
      { time: 4.2, text: 'gain' },
    ];
    const withPhrases = buildLyricLines(syl, [{ time: 0.9, end: 2 }, { time: 3.9, end: 5 }]);
    expect(withPhrases.map(text)).toEqual(['Hello world', 'again']);
    expect(withPhrases[0]).toMatchObject({ time: 1, end: 2.3 });
    expect(buildLyricLines(syl).map(text)).toEqual(['Hello world', 'again']);
    const at = lyricAt(withPhrases, 1.3);
    expect(at.line && text(at.line)).toBe('Hello world');
    expect(at.next && text(at.next)).toBe('again');
    expect(lyricAt(withPhrases, 3.5).line && text(lyricAt(withPhrases, 3.5).line!)).toBe('again');
    expect(lyricAt(withPhrases, 9).line).toBeNull();
  });

  it('czyta lyric i phrase_start/phrase_end z pliku .chart', () => {
    const src = [
      '[Song]', '{', '  Resolution = 192', '}',
      '[SyncTrack]', '{', '  0 = B 120000', '}',
      '[Events]', '{',
      '  192 = E "phrase_start"', '  192 = E "lyric Hel-"', '  288 = E "lyric lo"', '  384 = E "phrase_end"',
      '}',
      '[ExpertSingle]', '{', '  192 = N 0 0', '}',
    ].join('\n');
    const { chart } = parseChartFile(src);
    expect(chart.lyrics).toEqual([{ tick: 192, text: 'Hel-' }, { tick: 288, text: 'lo' }]);
    expect(chart.phrases).toEqual([{ tick: 192, length: 192 }]);
  });
});
