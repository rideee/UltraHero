import { describe, expect, it } from 'vitest';
import { AUDIENCE, DANCERS, loopBeats, MODELS, moment, movesFor, PILLARS, PODIUM, type Kind, type Moment } from './crowdPlan';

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
    const look = (p: (typeof AUDIENCE)[number]) => [p.model, p.hair, p.shirt, p.trousers, p.dye].join();
    AUDIENCE.forEach((a, i) => {
      for (const b of AUDIENCE.slice(i + 1)) if (Math.hypot(a.x - b.x, a.z - b.z) < 2.5) expect(look(a), `${a.x} ${a.z}`).not.toBe(look(b));
    });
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

  it('move as the music does', () => {
    expect(moment(true, calm, 120)).toBe('still');
    expect(moment(false, { ...calm, energy: .05 }, 120)).toBe('still');
    expect(moment(false, { ...calm, ultra: true }, 80)).toBe('wild');
    expect(moment(false, calm, 80)).toBe('calm');
    expect(moment(false, calm, 130)).toBe('lively');
    for (const kind of ['fan', 'talker', 'dancer'] as Kind[]) for (const m of ['still', 'calm', 'lively', 'wild'] as Moment[]) expect(movesFor(kind, m).length).toBeGreaterThan(0);
    expect(loopBeats(4, 180)).toEqual({ beats: 8, rate: .5 });
    expect(loopBeats(4, 120)).toEqual({ beats: 4, rate: 1 });
  });
});
