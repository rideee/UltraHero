import { describe, expect, it } from 'vitest';
import { parseSng } from '../formats/sng';
import { buildSng } from '../formats/sngTestUtil';
import { forgeChart, parseChartBytes, planChart } from './forge';
import { replaceSngFile } from './sngWrite';

const enc = new TextEncoder();

function vlq(n: number): number[] {
  const out = [n & 0x7f];
  while ((n >>= 7)) out.unshift((n & 0x7f) | 0x80);
  return out;
}
function track(events: [number, number[]][]): number[] {
  const body: number[] = [];
  let last = 0;
  for (const [tick, bytes] of [...events].sort((a, b) => a[0] - b[0])) {
    body.push(...vlq(tick - last), ...bytes);
    last = tick;
  }
  body.push(0, 0xff, 0x2f, 0);
  return [0x4d, 0x54, 0x72, 0x6b, (body.length >> 24) & 255, (body.length >> 16) & 255, (body.length >> 8) & 255, body.length & 255, ...body];
}
const text = (type: number, s: string) => [0xff, type, s.length, ...Array.from(s, (c) => c.charCodeAt(0))];

/** Ekspert gitary: 64 ósemki (część jako akordy, jedna open przez sysex), tap na kilku. */
function expertMidi(): Uint8Array {
  const ev: [number, number[]][] = [[0, text(3, 'PART GUITAR')]];
  for (let i = 0; i < 64; i++) {
    const t = i * 240;
    const lanes = i % 8 === 0 ? [0, 2] : [i % 5];
    for (const l of lanes) ev.push([t, [0x90, 96 + l, 100]], [t + 60, [0x80, 96 + l, 0]]);
  }
  ev.push([4800, [0xf0, 8, 0x50, 0x53, 0, 0, 3, 1, 1, 0xf7]], [4801, [0xf0, 8, 0x50, 0x53, 0, 0, 3, 1, 0, 0xf7]]);
  ev.push([7680, [0x90, 104, 100]], [8400, [0x80, 104, 0]]);
  const tempo = track([[0, [0xff, 0x51, 3, 0x07, 0xa1, 0x20]], [0, [0xff, 0x58, 4, 4, 2, 24, 8]]]);
  const header = [0x4d, 0x54, 0x68, 0x64, 0, 0, 0, 6, 0, 1, 0, 2, 480 >> 8, 480 & 255];
  return new Uint8Array([...header, ...tempo, ...track(ev)]);
}

const CHART = [
  '[Song]',
  '{',
  '  Resolution = 192',
  '}',
  '[SyncTrack]',
  '{',
  '  0 = B 120000',
  '}',
  '[ExpertSingle]',
  '{',
  ...Array.from({ length: 64 }, (_, i) => `  ${i * 96} = N ${i % 5} 0`),
  '  1536 = S 2 768',
  '}',
  '[HardSingle]',
  '{',
  '}',
  '',
].join('\r\n');

describe('Chart Forge', () => {
  it('dopisuje brakujące poziomy do .mid i zostawia eksperta bez zmian', () => {
    const src = expertMidi();
    expect(planChart(parseChartBytes('notes.mid', src))[0]).toMatchObject({ instrument: 'guitar', present: ['expert'], missing: ['hard', 'medium', 'easy'] });
    const res = forgeChart('notes.mid', src)!;
    expect(res.generated.map((g) => g.difficulty)).toEqual(['hard', 'medium', 'easy']);
    const raw = parseChartBytes('notes.mid', res.bytes);
    expect(raw.tracks.guitar?.expert?.notes.length).toBe(parseChartBytes('notes.mid', src).tracks.guitar?.expert?.notes.length);
    expect(planChart(raw)[0].missing).toEqual([]);
    // Średni i łatwy: wymuszony strum mimo tapów z nuty 104.
    const medium = raw.tracks.guitar!.medium!;
    expect([...medium.flags.values()].every((f) => f.forceStrum)).toBe(true);
    // Drugi przebieg nie ma nic do zrobienia.
    expect(forgeChart('notes.mid', res.bytes)).toBeNull();
  });

  it('dopisuje sekcje do .chart (CRLF, pusta sekcja usunięta)', () => {
    const res = forgeChart('notes.chart', enc.encode(CHART))!;
    const out = new TextDecoder().decode(res.bytes);
    expect(out.startsWith('[Song]\r\n')).toBe(true);
    expect(out.match(/\[HardSingle\]/g)).toHaveLength(1);
    expect(out).toContain('[EasySingle]\r\n{\r\n');
    const raw = parseChartBytes('notes.chart', res.bytes);
    expect(raw.tracks.guitar?.hard?.ultra).toEqual([{ tick: 1536, length: 768 }]);
    expect(raw.tracks.guitar?.easy?.notes.every((n) => n.lane <= 2)).toBe(true);
  });

  it('podmienia chart w .sng, reszta plików zostaje', () => {
    const audio = new Uint8Array(300).map((_, i) => i * 7);
    const sng = buildSng({ name: 'X', artist: 'Y' }, { 'notes.chart': enc.encode(CHART), 'song.opus': audio });
    const res = forgeChart('notes.chart', parseSng(sng).files.get('notes.chart')!)!;
    const out = parseSng(replaceSngFile(sng, 'notes.chart', res.bytes));
    expect(out.metadata.name).toBe('X');
    expect(out.files.get('song.opus')).toEqual(audio);
    expect(out.files.get('notes.chart')).toEqual(res.bytes);
  });
});
