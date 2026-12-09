import { describe, expect, it } from 'vitest';
import { SongClock } from './songClock';

function fakeSource(start = 0) {
  const s = { t: start, audibleTime: () => s.t };
  return s;
}

describe('SongClock', () => {
  it('liczy czas utworu od zaplanowanego startu, z rozbiegiem przed zerem', () => {
    const src = fakeSource(10);
    const clock = new SongClock(src);
    clock.start(-2, 10);
    expect(clock.raw()).toBeCloseTo(-2);
    src.t = 11;
    expect(clock.raw()).toBeCloseTo(-1);
    src.t = 13.5;
    expect(clock.raw()).toBeCloseTo(1.5);
  });

  it('pauza zatrzymuje czas, a wznowienie kontynuuje od tego samego miejsca', () => {
    const src = fakeSource(0);
    const clock = new SongClock(src);
    clock.start(0, 0);
    src.t = 3;
    expect(clock.pause()).toBeCloseTo(3);
    src.t = 20;
    expect(clock.raw()).toBeCloseTo(3);
    expect(clock.frame(0.016)).toBeCloseTo(3);
    clock.start(3, 20.1);
    src.t = 21.1;
    expect(clock.raw()).toBeCloseTo(4);
  });

  it('zegar dźwięku tykający paczkami daje płynny i rosnący czas klatek', () => {
    const src = fakeSource(0);
    const clock = new SongClock(src);
    clock.start(0, 0);
    let prev = clock.frame(0);
    let real = 0;
    for (let i = 1; i <= 600; i++) {
      real += 1 / 60;
      // Zegar audio aktualizuje się co ~21 ms (1024 próbki przy 48 kHz).
      src.t = Math.floor(real / 0.0213) * 0.0213;
      const t = clock.frame(1 / 60);
      expect(t).toBeGreaterThanOrEqual(prev);
      expect(Math.abs(t - real)).toBeLessThan(0.03);
      prev = t;
    }
  });

  it('przy dużym rozjechaniu przeskakuje do zmierzonego czasu', () => {
    const src = fakeSource(0);
    const clock = new SongClock(src);
    clock.start(0, 0);
    clock.frame(0);
    src.t = 2; // np. karta przeglądarki była uśpiona
    expect(clock.frame(1 / 60)).toBeCloseTo(2);
  });
});
