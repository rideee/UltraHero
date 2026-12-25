import { describe, expect, it } from 'vitest';
import { Judge } from './judge';
import { cleanLessons, LESSON_TEMPOS, lessonAudio, lessonChart, LESSONS } from './lessons';
import { RULES } from './ruleset';

describe('Szkoła gitary', () => {
  it('każdą lekcję w każdym tempie da się zagrać bezbłędnie', () => {
    for (const l of LESSONS) for (const tempo of LESSON_TEMPOS) {
      const c = lessonChart(l, tempo);
      expect(c.notes.length).toBeGreaterThan(20);
      expect(c.notes.every((n) => n.lane >= 0 && n.lane <= 5 && Number.isInteger(n.lane))).toBe(true);
      // Żadnych podwójnych nut na jednym progu i progów trzymanych przy następnej nucie.
      const at = new Set(c.notes.map((n) => `${n.time.toFixed(3)}|${n.lane}`));
      expect(at.size).toBe(c.notes.length);
      const j = new Judge(c.notes, { rules: RULES.classic, beats: c.beats, ultra: c.ultra });
      for (let t = -1; t < 60; t += 0.01) j.frame(t, 0, 0, true);
      expect(j.accuracy()).toBe(1);
      expect(j.phraseCount).toBe(l.ultra?.length ?? 0);
    }
  });
  it('dźwięk nie przesterowuje i trwa do końca lekcji', () => {
    for (const l of [LESSONS[0]!, LESSONS.at(-1)!]) {
      const { song, guitar } = lessonAudio(l, 1.3, 8000);
      let peak = 0;
      for (let i = 0; i < song.length; i++) peak = Math.max(peak, Math.abs(song[i]! + guitar[i]!));
      expect(peak).toBeGreaterThan(0.3);
      expect(peak).toBeLessThan(1.3);
      expect(song.length / 8000).toBeGreaterThan(lessonChart(l, 1.3).notes.at(-1)!.time + 0.5);
    }
  });
  it('zapis zaliczeń przyjmuje tylko znane lekcje', () => expect(cleanLessons({ one: 3, hopo: 9, x: 1 })).toEqual({ one: 3 }));
});
