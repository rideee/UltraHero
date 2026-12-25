import { describe, expect, it } from 'vitest';
import { FRONT, PLAIN, AUDIENCE, DANCERS, DetailGuard, loopBeats, MODELS, moment, movesFor, PILLARS, PODIUM, shapeAt, tired, type Kind, type Moment } from './crowdPlan';

const calm = { energy: .5, ultra: false, solo: false };

describe('people in the hall', () => {
  it('stand on the floor of the hall and never in each other, in a podium or in a pillar', () => {
    expect(AUDIENCE.length).toBeGreaterThan(120);
    AUDIENCE.forEach((a, i) => {
      expect(a.z).toBeGreaterThan(3.4);
      expect(Math.abs(a.x)).toBeLessThan(20.4);
      for (const b of AUDIENCE.slice(i + 1)) expect(Math.hypot(a.x - b.x, a.z - b.z), `${a.x} ${a.z} / ${b.x} ${b.z}`).toBeGreaterThan(.5);
      for (const k of [-1, 1]) expect(Math.hypot(a.x - k * PODIUM.x, a.z - PODIUM.z), `podium ${a.x} ${a.z}`).toBeGreaterThan(PODIUM.radius + .25);
      for (const [x, z] of PILLARS) expect(Math.max(Math.abs(a.x - x), Math.abs(a.z - z)), `pillar ${a.x} ${a.z}`).toBeGreaterThan(.5);
    });
  });

  it('are not clones: many models, no twins side by side, two different dancers', () => {
    expect(new Set(AUDIENCE.map((p) => p.model)).size).toBe(MODELS.length - 2);
    expect(DANCERS.map((d) => MODELS[d.model].name)).toEqual(['dancer', 'dancer2']);
    // Nobody meets the own face next to oneself.
    AUDIENCE.forEach((a, i) => {
      for (const b of AUDIENCE.slice(i + 1)) if (Math.hypot(a.x - b.x, a.z - b.z) < 1.5) expect(MODELS[a.model].face, `${a.x} ${a.z}`).not.toBe(MODELS[b.model].face);
    });
    const look = (p: (typeof AUDIENCE)[number]) => [p.model, p.hair, p.shirt, p.trousers, p.dye].join();
    AUDIENCE.forEach((a, i) => {
      for (const b of AUDIENCE.slice(i + 1)) if (Math.hypot(a.x - b.x, a.z - b.z) < 2.5) expect(look(a), `${a.x} ${a.z}`).not.toBe(look(b));
    });
  });

  it('show only the best models near the camera', () => {
    for (const p of AUDIENCE.filter((a) => a.z <= FRONT)) expect(PLAIN.has(MODELS[p.model].name), `${p.x} ${p.z}`).toBe(false);
    for (const [i] of MODELS.entries()) if (!MODELS[i].name.startsWith('dancer')) expect(AUDIENCE.filter((p) => p.model === i).length, MODELS[i].name).toBeGreaterThan(3);
  });

  it('do not cover the band in the usual picture (16:9, camera at 3.4 / 9.8)', () => {
    for (const p of AUDIENCE.filter((a) => a.z < 9.4)) {
      const far = 9.82 - p.z, aside = Math.abs(p.x) / far;
      if (aside > .8) continue;
      // The feet of the band are 15 degrees below the camera.
      const head = Math.atan((3.41 - 1.92 * p.size) / far) * 180 / Math.PI;
      expect(head, `${p.x} ${p.z}`).toBeGreaterThan(15);
      expect(aside, `${p.x} ${p.z} in front of the highway`).toBeGreaterThan(.4);
    }
  });

  it('lose detail with the distance, and everywhere when the graphics card is too slow', () => {
    expect([3, 7, 10, 25].map((far) => shapeAt(far, 1, false))).toEqual([0, 1, 2, 3]);
    expect([2, 3, 5, 12].map((far) => shapeAt(far, .5, false))).toEqual([0, 1, 2, 3]);
    expect(shapeAt(1, 0, false)).toBe(3);
    expect([8, 20].map((far) => shapeAt(far, 1, true))).toEqual([0, 1]);
    const run = (fps: number, seconds: number) => { const g = new DetailGuard(); for (let i = 0; i < fps * seconds; i++) g.frame(1 / fps); return g.value; };
    expect(run(60, 60)).toBe(1);
    expect(run(50, 60)).toBe(1);
    expect(run(30, 3)).toBe(1);
    expect(run(30, 8)).toBe(.5);
    expect(run(20, 60)).toBe(0);
    // One long stop, as when a song loads, changes nothing.
    const g = new DetailGuard();
    for (let i = 0; i < 600; i++) g.frame(i % 100 ? 1 / 120 : 1);
    expect(g.value).toBe(1);
  });

  it('move as the music does', () => {
    expect(moment(true, calm, 120)).toBe('still');
    expect(moment(false, { ...calm, energy: .05 }, 120)).toBe('still');
    expect(moment(false, { ...calm, ultra: true }, 80)).toBe('wild');
    expect(moment(false, calm, 80)).toBe('calm');
    expect(moment(false, calm, 130)).toBe('lively');
    for (const kind of ['fan', 'talker', 'dancer'] as Kind[]) for (const m of ['still', 'calm', 'lively', 'wild'] as Moment[]) expect(movesFor(kind, m).length).toBeGreaterThan(0);
    expect(loopBeats(4, 180)).toEqual({ beats: 8, rate: .5 });
    expect(loopBeats(4, 120)).toEqual({ beats: 4, rate: 1 });
    // A bored hall slows the dancers down, only a pause stops them.
    expect(loopBeats(16, 120, true)).toEqual({ beats: 32, rate: .5 });
    for (const bpm of [70, 100, 120, 150, 200]) expect(loopBeats(16, bpm, true).rate).toBeLessThan(loopBeats(16, bpm).rate);
    expect(tired('dancer', 'still', false)).toBe(true);
    expect(tired('dancer', 'still', true)).toBe(false);
    expect(tired('fan', 'still', false)).toBe(false);
  });
});
