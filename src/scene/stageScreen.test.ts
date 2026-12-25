import { expect, it } from 'vitest';
import { placeDigits, timeLeft, wrapLines } from './stageScreen';

const width = (s: string) => s.length;
it('wraps long titles and shortens what does not fit', () => {
  expect(wrapLines('Ace of Spades', width, 20, 2)).toEqual(['Ace of Spades']);
  expect(wrapLines('I Bet You Look Good On The Dancefloor', width, 20, 2)).toEqual(['I Bet You Look Good', 'On The Dancefloor']);
  expect(wrapLines('A Very Long Title That Never Seems To End At All', width, 16, 2)).toEqual(['A Very Long', 'Title That Neve…']);
});
it('puts the digits of the time next to each other around the middle', () => {
  const widths = [10, 10, 10, 10, 10, 10, 10, 10, 10, 10, 4];
  expect(placeDigits('3:07', widths, 100)).toEqual([{ glyph: 3, x: 88 }, { glyph: 10, x: 95 }, { glyph: 0, x: 102 }, { glyph: 7, x: 112 }]);
  expect(placeDigits('-', widths, 100)).toEqual([]);
  expect(placeDigits('1:02:45', widths, 100)).toHaveLength(7);
});
it('shows the time that is left', () => {
  expect(timeLeft(187.2)).toBe('3:08');
  expect(timeLeft(60)).toBe('1:00');
  expect(timeLeft(.4)).toBe('0:01');
  expect(timeLeft(-3)).toBe('0:00');
  expect(timeLeft(3765)).toBe('1:02:45');
});
