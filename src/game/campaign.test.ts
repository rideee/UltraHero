import { describe, expect, it } from 'vitest';
import {
  buildTour,
  payImprovement,
  pickUnused,
  repairTour,
  rivalPay,
  songPay,
  sponsorAdvance,
  stageGrade,
  stagePassed,
  lengthMult,
  rerollChoices,
  stageSlice,
  tourShape,
  type TourCandidate,
} from './campaign';
import { CAMPAIGN_NAMES, SPONSORS, VENUES } from './campaignContent';

const pool = (n: number): TourCandidate[] => Array.from({ length: n }, (_, i) => ({ id: `s${i}`, title: `Song ${i}`, artist: 'X', rating: i / 10 }));

describe('trasa kampanii', () => {
  it('ma 8 etapów po 5 utworów, od najłatwiejszych, bez powtórzeń, i da się ją odtworzyć z ziarna', () => {
    const p = pool(120);
    const t = buildTour(p, 42)!;
    expect(t.stages).toHaveLength(8);
    expect(t.stages.every((s) => s.length === 5)).toBe(true);
    const all = t.stages.flat();
    expect(new Set(all).size).toBe(40);
    const rating = (id: string) => p.find((c) => c.id === id)!.rating;
    // Każdy etap z własnej części puli: najtrudniejszy utwór etapu łatwiejszy od najłatwiejszego z następnego.
    for (let s = 1; s < 8; s++) expect(Math.max(...t.stages[s - 1].map(rating))).toBeLessThan(Math.min(...t.stages[s].map(rating)));
    expect(buildTour(p, 42)).toEqual(t);
    expect(buildTour(p, 43)!.stages).not.toEqual(t.stages);
  });

  it('przy małej bibliotece ma mniej etapów, poniżej 15 utworów nie powstaje', () => {
    expect(tourShape(14)).toBeNull();
    expect(buildTour(pool(14), 1)).toBeNull();
    expect(tourShape(15)).toEqual({ stages: 3, perStage: 5 });
    expect(tourShape(27)).toEqual({ stages: 5, perStage: 5 });
    expect(tourShape(40)).toEqual({ stages: 8, perStage: 5 });
    expect(buildTour(pool(27), 7)!.stages.flat()).toHaveLength(25);
  });

  it('zastępuje utwór, który zniknął, innym z tej samej części puli', () => {
    const p = pool(80);
    const t = buildTour(p, 5)!;
    const gone = t.stages[2][1];
    const { tour, swaps } = repairTour(t, p.filter((c) => c.id !== gone));
    expect(swaps).toHaveLength(1);
    expect(swaps[0][0]).toBe(gone);
    const fresh = swaps[0][1]!;
    expect(t.stages.flat()).not.toContain(fresh);
    expect(tour.stages[2]).toContain(fresh);
    // Ta sama część puli: etap 3 z 8 (po usunięciu jednego utworu granice przesuwają się o jeden).
    expect(Number(fresh.slice(1))).toBeGreaterThanOrEqual(19);
    expect(Number(fresh.slice(1))).toBeLessThanOrEqual(30);
  });
});

describe('długie utwory i wymiana', () => {
  it('od 6 minut płaci proporcjonalnie do długości (zwykły utwór = 4 minuty)', () => {
    expect([undefined, 0, 250000, 359999].map(lengthMult)).toEqual([1, 1, 1, 1]);
    expect(lengthMult(360000)).toBe(1.5);
    expect(lengthMult(1853593)).toBe(7.7);
    expect(lengthMult(3 * 3600e3)).toBe(15);
    expect(songPay(4, 'expert', 1, 480000)).toBe(1500);
    expect(payImprovement(3, 4, 'hard', 1, 480000)).toBe(720);
    expect(payImprovement(4, 4, 'hard', 1, 480000)).toBe(0);
  });
  it('wymienia na utwór z tej samej części puli, spoza trasy, bez oddanych, póki są inne', () => {
    const p = pool(80);
    const part = stageSlice(p, 8, 2).map((c) => c.id);
    const onTour = new Set(part.slice(0, 5));
    const skip = new Set(part.slice(5, 9));
    expect(rerollChoices(p, 8, 2, onTour, skip).map((c) => c.id)).toEqual(part.slice(9));
    expect(rerollChoices(p, 8, 2, onTour, new Set(part)).map((c) => c.id)).toEqual(part.slice(5));
    expect(rerollChoices(p, 8, 2, new Set(part), skip)).toEqual([]);
  });
});

describe('Ultcoiny i etapy', () => {
  it('płaci za gwiazdki, poziom i etap, a przy powtórce tylko poprawę', () => {
    expect(songPay(4, 'expert', 1)).toBe(750);
    expect(songPay(4, 'expert', 8)).toBe(2065);
    expect(songPay(5, 'easy', 1)).toBe(225);
    expect(songPay(5, 'medium', 1)).toBe(450);
    expect(songPay(0, 'hard', 3)).toBe(0);
    expect(payImprovement(3, 4, 'hard', 1)).toBe(360);
    expect(payImprovement(4, 4, 'hard', 1)).toBe(0);
    expect(payImprovement(5, 3, 'hard', 1)).toBe(0);
    expect(rivalPay(4, 'expert', 1)).toBe(375);
    expect(sponsorAdvance(2, 'great')).toBe(600);
    expect(sponsorAdvance(3, 'barely')).toBe(360);
  });

  it('etap: 12 gwiazdek albo przejście wszystkich utworów; przegrane się nie liczą', () => {
    const song = (stars: number, passed = true) => ({ stars, passed });
    expect(stagePassed([song(4), song(4), song(4), song(0, false), song(0, false)])).toBe(true);
    expect(stagePassed([song(3), song(3), song(3), song(3), song(0, false)])).toBe(true);
    expect(stagePassed([song(3), song(3), song(3), song(2, false), song(0, false)])).toBe(false);
    // Słabo, ale wszystkie zagrane bez przegranej = dalej (żeby nie dało się utknąć).
    expect(stagePassed([song(1), song(1), song(1), song(1), song(1)])).toBe(true);
    expect(stageGrade([song(5), song(5), song(5), song(5), song(0)])).toBe('great');
    expect(stageGrade([song(3), song(3), song(3), song(3), song(1)])).toBe('good');
    expect(stageGrade([song(1), song(1), song(1), song(1), song(1)])).toBe('barely');
  });

  it('losuje bez powtórzeń, dopóki starczy', () => {
    const used: number[] = [];
    for (let i = 0; i < 4; i++) used.push(pickUnused(['a', 'b', 'c', 'd'], used).index);
    expect(new Set(used).size).toBe(4);
    expect(['a', 'b', 'c', 'd']).toContain(pickUnused(['a', 'b', 'c', 'd'], used).item);
  });
});

describe('treści kampanii', () => {
  it('ma długie listy bez powtórzeń, w obu językach', () => {
    expect(CAMPAIGN_NAMES.length).toBeGreaterThanOrEqual(150);
    expect(new Set(CAMPAIGN_NAMES.map((n) => n.en.toLowerCase())).size).toBe(CAMPAIGN_NAMES.length);
    expect(new Set(CAMPAIGN_NAMES.map((n) => n.pl.toLowerCase())).size).toBe(CAMPAIGN_NAMES.length);
    expect(CAMPAIGN_NAMES.every((n) => n.pl.trim() && n.en.trim() && n.pl.length <= 48 && n.en.length <= 48)).toBe(true);
    expect(SPONSORS.length).toBeGreaterThanOrEqual(80);
    expect(new Set(SPONSORS.map((s) => s.name)).size).toBe(SPONSORS.length);
    expect(SPONSORS.every((s) => s.pl && s.en)).toBe(true);
    expect(VENUES).toHaveLength(8);
    for (const tier of VENUES) {
      expect(tier.length).toBeGreaterThanOrEqual(10);
      expect(tier.every((v) => v.pl && v.en)).toBe(true);
    }
    expect(new Set(VENUES.flat().map((v) => v.en)).size).toBe(VENUES.flat().length);
  });
});
