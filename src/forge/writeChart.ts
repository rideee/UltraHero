import type { Difficulty, Instrument, RawTrack } from '../formats/model';

/**
 * Dopisywanie poziomów do pliku .chart (Chart Forge, autor 2026-12-16). Reszta pliku zostaje bajt w bajt:
 * nowe sekcje idą na koniec, a ewentualne puste sekcje o tej samej nazwie są usuwane.
 */

export const CHART_INSTRUMENT: Record<Instrument, string> = {
  guitar: 'Single',
  bass: 'DoubleBass',
  rhythm: 'DoubleRhythm',
  coop: 'DoubleGuitar',
  keys: 'Keyboard',
};
const CHART_DIFF: Record<Difficulty, string> = { expert: 'Expert', hard: 'Hard', medium: 'Medium', easy: 'Easy' };

export function chartSectionName(instrument: Instrument, difficulty: Difficulty): string {
  return `${CHART_DIFF[difficulty]}${CHART_INSTRUMENT[instrument]}`;
}

/** Treść sekcji toru: nuty (open = N 7), flip HOPO N 5, tap N 6, Ultra S 2, solówki E solo / soloend. */
export function chartSection(instrument: Instrument, difficulty: Difficulty, track: RawTrack, eol = '\n'): string {
  const lines: { tick: number; order: number; text: string }[] = [];
  for (const n of track.notes) lines.push({ tick: n.tick, order: 1, text: `N ${n.lane === 5 ? 7 : n.lane} ${n.length}` });
  for (const [tick, f] of track.flags) {
    if (f.flip) lines.push({ tick, order: 2, text: 'N 5 0' });
    if (f.tap) lines.push({ tick, order: 3, text: 'N 6 0' });
  }
  for (const s of track.ultra) lines.push({ tick: s.tick, order: 0, text: `S 2 ${s.length}` });
  for (const s of track.solos) {
    lines.push({ tick: s.tick, order: 0, text: 'E solo' });
    lines.push({ tick: s.tick + s.length, order: 4, text: 'E soloend' });
  }
  lines.sort((a, b) => a.tick - b.tick || a.order - b.order);
  const body = lines.map((l) => `  ${l.tick} = ${l.text}`).join(eol);
  return `[${chartSectionName(instrument, difficulty)}]${eol}{${eol}${body}${eol}}${eol}`;
}

/** Tekst .chart z dopisanymi sekcjami (te same nazwy wcześniej usunięte). */
export function appendChartSections(text: string, sections: { instrument: Instrument; difficulty: Difficulty; track: RawTrack }[]): string {
  const eol = text.includes('\r\n') ? '\r\n' : '\n';
  let out = text;
  for (const s of sections) {
    const name = chartSectionName(s.instrument, s.difficulty);
    out = out.replace(new RegExp(`\\[${name}\\]\\s*\\{[^}]*\\}\\s*`, 'gi'), '');
  }
  if (!out.endsWith(eol)) out += eol;
  for (const s of sections) out += chartSection(s.instrument, s.difficulty, s.track, eol);
  return out;
}
