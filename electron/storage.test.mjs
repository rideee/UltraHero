import { describe, expect, it } from 'vitest';
import { bring, emptyState, keep } from './storage.mjs';

describe('pamięć gry w aplikacji', () => {
  const A = 'https://a.example', B = 'https://b.example', OWN = 'http://127.0.0.1:47831';
  const data = { 'ultrahero.settings': '1', 'ultrahero.sessions': 's', inne: 'x' };
  it('przenosi ustawienia i sesje między serwerem a grą z komputera, w obie strony', () => {
    let s = keep(emptyState(), A, A, data);
    expect(bring(s, A, A)).toBeNull();
    expect(bring(s, A, OWN)).toEqual({ drop: 'all', data: { 'ultrahero.settings': '1', 'ultrahero.sessions': 's' } });
    s = keep(s, A, OWN, { 'ultrahero.settings': '2' });
    expect(bring(s, A, OWN)).toBeNull();
    expect(bring(s, A, A)).toEqual({ drop: 'all', data: { 'ultrahero.settings': '2' } });
  });
  it('sesje jednego serwera nie idą na drugi', () => {
    let s = keep(emptyState(), A, OWN, data);
    expect(bring(s, B, OWN)).toEqual({ drop: 'sessions', data: {} });
    s = keep(s, B, OWN, { 'ultrahero.sessions': 'b' });
    expect(bring(s, A, OWN)).toEqual({ drop: 'all', data: { 'ultrahero.settings': '1', 'ultrahero.sessions': 's' } });
    expect(bring(emptyState(), A, A)).toBeNull();
  });
});
