import type { ScoreTable } from './highScores';

const seen = new Set<string>();

export function claimMissHint(id: string | null, table: ScoreTable): boolean {
  const key = 'ultraHero.missHint.' + (id === null ? 'guest' : 'profile.' + id);
  if (seen.has(key) || Object.values(table).some(song => song.scores.some(r => r.score > 0))) return false;
  seen.add(key);
  try {
    if (localStorage.getItem(key)) return false;
    localStorage.setItem(key, '1');
  } catch { /* Storage disabled. Remember this session only. */ }
  return true;
}
