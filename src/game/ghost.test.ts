import { describe, expect, it } from 'vitest';
import { TimelineRecorder, cleanGhostChoice, cleanTimeline, ghostOptions, ghostScoreAt, pickGhost, type Ghost } from './ghost';

const g = (nick: string, score: number, table = 'pad', date = 1): Ghost => ({ nick, score, date, table, timeline: [0, score] });

describe('duch', () => {
  it('zapisuje wynik co sekundę i kończy wynikiem końcowym', () => {
    const r = new TimelineRecorder();
    r.sample(0, 0);
    r.sample(0.5, 50);
    r.sample(2.1, 300);
    expect(r.finish(400)).toEqual([0, 300, 300, 400]);
  });

  it('liczy wynik ducha w chwili', () => {
    const tl = [0, 100, 300];
    expect(ghostScoreAt(tl, 0.5)).toBe(50);
    expect(ghostScoreAt(tl, 1.5)).toBe(200);
    expect(ghostScoreAt(tl, 9)).toBe(300);
    expect(ghostScoreAt([], 3)).toBe(0);
  });

  it('wybiera rywala w tej samej tabeli', () => {
    const list = [g('Ala', 500), g('Ola', 900), g('Ola', 700), g('Ela', 800), g('Ula', 2000, 'strum')];
    expect(ghostOptions(list, 'Ala', 'pad')).toEqual(['none', 'mine', 'top', 'nick:Ela']);
    expect(pickGhost(list, 'top', 'Ala', 'pad')?.score).toBe(900);
    expect(pickGhost(list, 'mine', 'Ala', 'pad')?.score).toBe(500);
    expect(pickGhost(list, 'nick:Ela', 'Ala', 'pad')?.score).toBe(800);
    expect(pickGhost(list, 'mine', 'Zed', 'pad')).toBeNull();
    expect(pickGhost(list, 'top', null, 'strum')?.nick).toBe('Ula');
    expect(ghostOptions([], null, 'pad')).toEqual(['none']);
  });

  it('sprawdza dane z sieci', () => {
    expect(cleanTimeline([0, 10, 20])).toEqual([0, 10, 20]);
    expect(cleanTimeline([0, -1])).toBeNull();
    expect(cleanTimeline('x')).toBeNull();
    expect(cleanGhostChoice('nick:Ola')).toBe('nick:Ola');
    expect(cleanGhostChoice('zzz')).toBe('none');
  });
});
