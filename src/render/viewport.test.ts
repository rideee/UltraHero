import { describe, expect, it } from 'vitest';
import { computeViewport, verticalFovFor, SAFE_W, SAFE_H, bendFor, bendProjection, bent } from './viewport';

describe('computeViewport', () => {
  it.each([
    [1920, 1080, 3],
    [2560, 1440, 4],
    [3840, 2160, 6],
  ])('16:9 %ix%i to skala całkowita %i bez pasów', (w, h, s) => {
    const v = computeViewport(w, h);
    expect(v.scale).toBe(s);
    expect([v.renderW, v.renderH]).toEqual([SAFE_W, SAFE_H]);
    expect([v.displayW, v.displayH, v.offsetX, v.offsetY]).toEqual([w, h, 0, 0]);
    expect([v.safeX, v.safeY]).toEqual([0, 0]);
  });

  it('21:9 (3440×1440) pokazuje więcej sceny po bokach, obszar gry na środku', () => {
    const v = computeViewport(3440, 1440);
    expect(v.scale).toBe(4);
    expect(v.renderH).toBe(SAFE_H);
    expect(v.renderW).toBe(860);
    expect(v.safeX).toBe(110);
    expect(v.displayW).toBe(3440);
  });

  it('32:9 (5120×1440) wykorzystuje pełne 1280×360', () => {
    const v = computeViewport(5120, 1440);
    expect([v.renderW, v.renderH, v.safeX]).toEqual([1280, 360, 320]);
    expect([v.displayW, v.offsetX]).toEqual([5120, 0]);
  });

  it('szerzej niż 32:9 dostaje ciemne pasy po bokach', () => {
    const v = computeViewport(7680, 1440);
    expect(v.renderW).toBe(1280);
    expect(v.displayW).toBe(5120);
    expect(v.offsetX).toBe(1280);
  });

  it('16:10 (1920×1200) pokazuje więcej u góry i u dołu', () => {
    const v = computeViewport(1920, 1200);
    expect(v.scale).toBe(3);
    expect([v.renderW, v.renderH]).toEqual([640, 400]);
    expect(v.safeY).toBe(20);
  });

  it('węziej niż 4:3 dostaje pasy u góry i u dołu', () => {
    const v = computeViewport(1280, 1280);
    expect(v.renderH).toBe(480);
    expect(v.displayH).toBe(960);
    expect(v.offsetY).toBe(160);
  });

  it('skala ułamkowa (1366×768) zachowuje proporcje piksela', () => {
    const v = computeViewport(1366, 768);
    expect(v.scale).toBeCloseTo(768 / 360);
    expect(v.renderH).toBe(SAFE_H);
    expect(v.displayW).toBeLessThanOrEqual(1366);
    expect(v.safeX * 2 + SAFE_W).toBe(v.renderW);
  });

  it('nadmiar jest zawsze parzysty, więc obszar 16:9 leży na całych pikselach', () => {
    for (let w = 600; w < 6000; w += 37) {
      for (const h of [700, 1080, 1441]) {
        const v = computeViewport(w, h);
        expect(Number.isInteger(v.safeX)).toBe(true);
        expect(Number.isInteger(v.safeY)).toBe(true);
        expect(v.renderW).toBeGreaterThanOrEqual(SAFE_W);
        expect(v.renderH).toBeGreaterThanOrEqual(SAFE_H);
        expect(v.displayW).toBeLessThanOrEqual(w);
        expect(v.displayH).toBeLessThanOrEqual(h);
      }
    }
  });
});

describe('verticalFovFor', () => {
  it('nie zmienia pola widzenia dla 16:9 i szerszych', () => {
    expect(verticalFovFor(50, 640, 360)).toBe(50);
    expect(verticalFovFor(50, 1280, 360)).toBe(50);
  });

  it('dla węższych zachowuje ten sam poziomy kadr', () => {
    const fov = verticalFovFor(50, 640, 480);
    const horiz = (deg: number, aspect: number) => 2 * Math.atan(Math.tan((deg * Math.PI) / 360) * aspect);
    expect(horiz(fov, 640 / 480)).toBeCloseTo(horiz(50, 640 / 360));
  });
});

describe('Zagięcie sceny na wygiętym monitorze (0.6.14)', () => {
  it('domyślnie i na 16:9 obraz jest zwykły, bez zagięcia', () => {
    for (const aspect of [4 / 3, 16 / 10, 16 / 9, 21 / 9, 32 / 9]) expect(bendFor(aspect, 0)).toBe(0);
    for (const radius of [800, 1000, 1800]) expect(bendFor(16 / 9, radius)).toBe(0);
    expect(bendProjection(1.4, 0.3, 0)).toEqual([expect.closeTo(1.4, 9), expect.closeTo(0.3, 9)]);
  });
  it('mocniej wygięty monitor dostaje mocniejsze zagięcie', () => {
    const k = [0, 3800, 1800, 1000, 800].map((r) => bendFor(32 / 9, r));
    expect(k).toEqual([...k].sort((a, b) => a - b));
    expect(k[4]).toBeLessThan(1);
  });
  it('odejmuje dokładnie to, co na brzegu dodaje monitor 1000R, przy każdym kącie kamery', () => {
    // 49 cali, gracz ok. 77 cm od środka: brzeg widać tak, jakby na płaskim ekranie leżał 1,21 raza dalej.
    for (const fov of [43, 50]) {
      const x = Math.tan((fov * Math.PI) / 360) * (32 / 9);
      expect(bent(x, bendFor(32 / 9, 1000, fov)) / x).toBeCloseTo(1.21, 1);
    }
  });
  it('brzegi ekranu pokazują brzegi szerszego obrazu, także przy przesuniętej osi', () => {
    const k = bendFor(32 / 9, 1000), scale = 1 / 1.4;
    for (const shift of [0, -0.3]) {
      const [s, m] = bendProjection(scale, shift, k);
      for (const edge of [-1, 1]) expect(bent((edge + shift) / scale, k) * s - m).toBeCloseTo(edge, 9);
    }
  });
});
