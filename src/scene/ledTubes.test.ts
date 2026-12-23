import { describe, expect, it } from 'vitest';
import { TUBES, tubeLevel } from './ledTubes';

describe('tuby LED przy ekranie', () => {
  it('mieszczą się między ekranem a wzmacniaczami i pod zegarem', () => {
    const edge = TUBES.width / 2;
    expect(TUBES.from - edge).toBeGreaterThan(2.4); // rama ekranu
    expect(TUBES.from + TUBES.step * (TUBES.count - 1) + edge).toBeLessThan(5.9); // bok wzmacniacza
    expect(TUBES.step).toBeGreaterThan(TUBES.width);
    expect(TUBES.top).toBeLessThan(4.04); // spód zegara
  });

  it('światło nigdy nie wychodzi poza obudowę i nie gaśnie zupełnie', () => {
    for (let k = 0; k < TUBES.count; k++) for (let beat = 0; beat < 20; beat += .37) {
      const quiet = tubeLevel(k, beat, 0, 0), loud = tubeLevel(k, beat, 1, 1);
      expect(quiet).toBeGreaterThanOrEqual(.05);
      expect(loud).toBeLessThanOrEqual(1);
      expect(loud).toBeGreaterThanOrEqual(quiet);
    }
  });
});
