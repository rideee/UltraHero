import { describe, expect, it } from 'vitest';
import { addScore, addTeamScore, bestForSong, bestScore, KEEP_PER_PART, KEEP_TEAMS, scoreKey, type ScoreRecord, type ScoreTable, type TeamTable } from './highScores';
import { missingKeys } from '../i18n';
import { defaultBindings, normalizeBindings, rebind } from '../input/input';

const info = { title: 'T', artist: 'A', instrument: 'guitar', difficulty: 'expert' };
const rec = (score: number, date = score): ScoreRecord => ({ score, stars: 3, rank: 'A', accuracy: 0.9, maxCombo: 10, date });

describe('najlepsze wyniki', () => {
  it('wyniki drużyn: sortuje, trzyma wszystkie i skład', () => {
    const table: TeamTable = {};
    const players = [{ nick: 'A', instrument: 'guitar', difficulty: 'expert' }, { nick: 'Gość', instrument: 'bass', difficulty: 'easy', guest: true }];
    for (let i = 1; i <= 30; i++) addTeamScore(table, 'song', { title: 'T', artist: 'A' }, { score: i * 100, stars: 2, date: i, players });
    expect(table.song.scores).toHaveLength(30);
    expect(table.song.scores[0].score).toBe(3000);
    expect(addTeamScore(table, 'song', { title: 'T', artist: 'A' }, { score: 1, stars: 0, date: 99, players })).toBe(30);
    expect(table.song.scores[0].players[1].guest).toBe(true);
  });

  it('sortuje, trzyma każdy wynik (bez limitu, autor 2026-12-10) i zwraca miejsce', () => {
    const t: ScoreTable = {};
    const k = scoreKey('s1', 'guitar', 'expert');
    expect(addScore(t, k, info, rec(100))).toBe(0);
    expect(addScore(t, k, info, rec(300))).toBe(0);
    expect(addScore(t, k, info, rec(200))).toBe(1);
    for (let i = 0; i < 100; i++) addScore(t, k, info, rec(1000 + i));
    expect(t[k].scores).toHaveLength(103);
    expect(addScore(t, k, info, rec(5))).toBe(103);
    expect(bestScore(t, k)?.score).toBe(1099);
    expect(KEEP_PER_PART).toBe(Infinity);
    expect(KEEP_TEAMS).toBe(Infinity);
  });

  it('remis nie jest nowym rekordem', () => {
    const t: ScoreTable = {};
    const k = scoreKey('s1', 'guitar', 'expert');
    addScore(t, k, info, rec(100, 1));
    expect(addScore(t, k, info, rec(100, 2))).toBe(1);
  });

  it('najlepszy na dowolnej partii', () => {
    const t: ScoreTable = {};
    addScore(t, scoreKey('s1', 'guitar', 'easy'), info, rec(50));
    addScore(t, scoreKey('s1', 'bass', 'expert'), info, rec(70));
    addScore(t, scoreKey('s10', 'bass', 'expert'), info, rec(900));
    expect(bestForSong(t, 's1')?.score).toBe(70);
    expect(bestForSong(t, 's2')).toBeNull();
  });
});

describe('teksty i sterowanie', () => {
  it('angielski ma wszystkie teksty interfejsu poza oczywistymi', () => {
    // Te klucze mogą zostać takie same jak po polsku (nazwy, liczby).
    const same = new Set(['cr.hint', 'ss.none', 'origin.metronome', 'origin.linked', 'ctl.none', 'res.perfect', 'res.good', 'res.ok', 'res.miss', 'hud.mode.gamepad', 'toast.nowPlaying', 'calib.progress']);
    expect(missingKeys('en').filter((k) => !same.has(k))).toEqual([]);
  });

  it('zmiana klawisza zabiera go innym akcjom', () => {
    const b = defaultBindings();
    rebind(b, 'keyboard', 'ultra', 'KeyA');
    expect(b.keyboard.ultra).toEqual(['KeyA']);
    expect(b.keyboard.fret0).toEqual([]);
    rebind(b, 'gamepad', 'pause', 0);
    expect(b.gamepad.fret4).toEqual([]);
  });

  it('zapisane przypisania uzupełnia domyślnymi', () => {
    const b = normalizeBindings({ keyboard: { fret0: ['KeyQ'] } as never });
    expect(b.keyboard.fret0).toEqual(['KeyQ']);
    expect(b.keyboard.fret1).toEqual(['KeyS']);
    expect(b.gamepad.fret0).toEqual([6]);
  });
});
