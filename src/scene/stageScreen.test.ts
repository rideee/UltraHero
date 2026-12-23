import { expect, it } from 'vitest';
import { timeLeft, wrapLines } from './stageScreen';

const width = (s: string) => s.length;
it('wraps long titles and shortens what does not fit', () => {
  expect(wrapLines('Ace of Spades', width, 20, 2)).toEqual(['Ace of Spades']);
  expect(wrapLines('I Bet You Look Good On The Dancefloor', width, 20, 2)).toEqual(['I Bet You Look Good', 'On The Dancefloor']);
  expect(wrapLines('A Very Long Title That Never Seems To End At All', width, 16, 2)).toEqual(['A Very Long', 'Title That Neve…']);
});
it('shows the time that is left', () => {
  expect(timeLeft(187.2)).toBe('3:08');
  expect(timeLeft(60)).toBe('1:00');
  expect(timeLeft(.4)).toBe('0:01');
  expect(timeLeft(-3)).toBe('0:00');
  expect(timeLeft(3765)).toBe('1:02:45');
});
