import { expect, it } from 'vitest';
import { wrapLines } from './stageScreen';

const width = (s: string) => s.length;
it('wraps long titles and shortens what does not fit', () => {
  expect(wrapLines('Ace of Spades', width, 20, 2)).toEqual(['Ace of Spades']);
  expect(wrapLines('I Bet You Look Good On The Dancefloor', width, 20, 2)).toEqual(['I Bet You Look Good', 'On The Dancefloor']);
  expect(wrapLines('A Very Long Title That Never Seems To End At All', width, 16, 2)).toEqual(['A Very Long', 'Title That Neve…']);
});
