import { describe, expect, it } from 'vitest';
import { mismatch } from './compat.mjs';
import { unanswered } from '../tools/compat.mjs';

describe('zgodność aplikacji z serwerem', () => {
  const own = { api: 3, apiMin: 2, rules: 5 };
  it('porównuje rozmowę i zasady', () => {
    expect(mismatch({ api: 3, apiMin: 2, rules: 5 }, own)).toBeNull();
    expect(mismatch({ api: 7, apiMin: 3, rules: 5 }, own)).toBeNull();
    expect(mismatch({ api: 7, apiMin: 4, rules: 5 }, own)).toBe('api');
    expect(mismatch({ api: 2, apiMin: 1, rules: 5 }, own)).toBe('old');
    expect(mismatch({ api: 3, apiMin: 2, rules: 6 }, own)).toBe('rules');
    expect(mismatch(undefined, own)).toBe('old');
  });

  // Nie przechodzi? Zmieniły się zasady punktów albo adresy /api. Zdecyduj, czy podnieść liczbę w server/compat.mjs
  // (opis przy niej), a potem uruchom: node tools/compat.mjs --accept
  it('każda zmiana zasad i adresów /api jest rozstrzygnięta', () => expect(unanswered()).toEqual([]));

  it('wykrywa zmianę bez podniesionej liczby', () => {
    const then = { api: 1, apiMin: 1, rules: 1, ruleFiles: { 'src/game/scoring.ts': 'a' }, routes: ['GET /api/a', 'GET /api/b'] };
    const now = { ...then, ruleFiles: { 'src/game/scoring.ts': 'b' }, routes: ['GET /api/b', 'GET /api/c'] };
    expect(unanswered(now, then)).toHaveLength(3);
    expect(unanswered(then, then)).toEqual([]);
  });
});
