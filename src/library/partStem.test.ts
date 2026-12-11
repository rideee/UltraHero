import { describe, expect, it } from 'vitest';
import { hasPartStem, partStem } from './entry';

describe('osobna ścieżka partii', () => {
  it('rozpoznaje plik ścieżki po nazwie, bez względu na rozszerzenie, wielkość liter i folder', () => {
    const e = { audioNames: ['song.ogg', 'Guitar.OPUS', 'stems/bass.mp3'] };
    expect(hasPartStem(e, 'guitar')).toBe(true);
    expect(hasPartStem(e, 'bass')).toBe(true);
    expect(hasPartStem(e, 'rhythm')).toBe(false);
    expect(hasPartStem({ audioNames: ['song.ogg'] }, 'guitar')).toBe(false);
    expect(partStem('guitarghl')).toBe('guitar');
  });
});
