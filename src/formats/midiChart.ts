import { emptyTrack, type Difficulty, type Instrument, type RawChart, type RawTrack, type TickSpan } from './model';
import { parseMidi, type MidiTrack } from './midiFile';

/**
 * notes.mid w układzie Rock Band / Clone Hero:
 * - ścieżki PART GUITAR / PART BASS / PART RHYTHM / PART GUITAR COOP (T1 GEMS = stara gitara),
 * - nuty: Easy 60–64, Medium 72–76, Hard 84–88, Expert 96–100; +5 wymuszone HOPO, +6 wymuszony strum,
 * - 103 solo, 104 tap, 116 Ultra (star power),
 * - open: sysex Phase Shift (typ 1) albo [ENHANCED_OPENS] z nutą bazową −1,
 * - sekcje w ścieżce EVENTS jako [section nazwa] albo [prc_nazwa].
 */

const TRACKS: Record<string, Instrument> = {
  'PART GUITAR': 'guitar',
  'T1 GEMS': 'guitar',
  'PART BASS': 'bass',
  'PART RHYTHM': 'rhythm',
  'PART GUITAR COOP': 'coop',
  'PART KEYS': 'keys',
};

const DIFF_BASE: [Difficulty, number][] = [
  ['easy', 60],
  ['medium', 72],
  ['hard', 84],
  ['expert', 96],
];
const SYSEX_DIFF: Difficulty[] = ['easy', 'medium', 'hard', 'expert'];

interface Span extends TickSpan {
  end: number;
}

/** Pary noteOn/noteOff na danej wysokości → odcinki. */
function noteSpans(track: MidiTrack): Map<number, Span[]> {
  const open = new Map<number, number>();
  const spans = new Map<number, Span[]>();
  const close = (note: number, tick: number) => {
    const start = open.get(note);
    if (start === undefined) return;
    open.delete(note);
    const list = spans.get(note) ?? [];
    list.push({ tick: start, length: tick - start, end: tick });
    spans.set(note, list);
  };
  for (const e of track.events) {
    if (e.type === 'noteOn') {
      close(e.note, e.tick); // nakładające się wciśnięcie zamyka poprzednie
      open.set(e.note, e.tick);
    } else if (e.type === 'noteOff') {
      close(e.note, e.tick);
    }
  }
  for (const note of [...open.keys()]) close(note, open.get(note)!);
  return spans;
}

function inSpans(spans: Span[] | undefined, tick: number): boolean {
  return !!spans?.some((s) => tick >= s.tick && (tick < s.end || (s.length === 0 && tick === s.tick)));
}

function sectionName(text: string): string | null {
  const t = text.trim().replace(/^\[|\]$/g, '');
  const sec = /^section\s+(.+)$/i.exec(t);
  if (sec) return sec[1].trim();
  const prc = /^prc_(.+)$/i.exec(t);
  if (prc) return prc[1].replace(/_/g, ' ').trim();
  return null;
}

export function parseMidiChart(bytes: ArrayBuffer | Uint8Array): RawChart {
  const midi = parseMidi(bytes);
  const chart: RawChart = {
    format: 'mid',
    resolution: midi.division,
    offset: 0,
    tempos: [],
    timeSigs: [],
    sections: [],
    tracks: {},
    endTick: 0,
  };

  midi.tracks.forEach((track, index) => {
    const name = track.name.toUpperCase();
    for (const e of track.events) {
      chart.endTick = Math.max(chart.endTick, e.tick);
      if (e.type === 'tempo') chart.tempos.push({ tick: e.tick, bpm: 60_000_000 / e.usPerQuarter });
      else if (e.type === 'timeSig') chart.timeSigs.push({ tick: e.tick, numerator: e.numerator, denominator: e.denominator });
      else if (e.type === 'text' && (name === 'EVENTS' || (index === 0 && midi.tracks.length === 1))) {
        const s = sectionName(e.text);
        if (s) chart.sections.push({ tick: e.tick, name: s });
      }
    }
    // Karaoke (autor 2026-12-11): tekst ze ścieżki PART VOCALS (zdarzenia lyric/text bez [ ]), linijki = nuty 105/106.
    if (name === 'PART VOCALS' && !chart.lyrics) {
      const sp = noteSpans(track);
      const notes = [...sp].flatMap(([pitch, spans]) => pitch >= 36 && pitch <= 84
        ? spans.map(({ tick, length }) => ({ tick, length, pitch })) : []);
      if (notes.length) chart.vocalNotes = notes.sort((a, b) => a.tick - b.tick);
      const lyrics: { tick: number; text: string }[] = [];
      for (const e of track.events) {
        if (e.type === 'text' && (e.metaType === 0x05 || e.metaType === 0x01) && !/^\s*\[/.test(e.text) && e.text.trim() !== '') lyrics.push({ tick: e.tick, text: e.text });
      }
      if (lyrics.length) {
        chart.lyrics = lyrics;
        chart.phrases = [...(sp.get(105) ?? []), ...(sp.get(106) ?? [])]
          .map(({ tick, length }) => ({ tick, length }))
          .sort((a, b) => a.tick - b.tick)
          .filter((p, i, all) => i === 0 || p.tick !== all[i - 1]!.tick);
      }
    }
    const instrument = TRACKS[name];
    if (instrument && !chart.tracks[instrument]) chart.tracks[instrument] = parseInstrument(track);
  });

  // Zdarzenia tempa mogą być rozrzucone po ścieżkach; liczy się kolejność ticków.
  chart.tempos.sort((a, b) => a.tick - b.tick);
  chart.timeSigs.sort((a, b) => a.tick - b.tick);
  return chart;
}

function parseInstrument(track: MidiTrack): Partial<Record<Difficulty, RawTrack>> {
  const spans = noteSpans(track);
  const enhancedOpens = track.events.some((e) => e.type === 'text' && /\[?ENHANCED_OPENS\]?/i.test(e.text));

  // Sysex Phase Shift: 'P' 'S' 00 00 trudność typ włącz.
  const psOpen = new Map<Difficulty, Span[]>();
  const psTap: Span[] = [];
  const pending = new Map<string, number>();
  for (const e of track.events) {
    if (e.type !== 'sysex') continue;
    const d = e.data;
    if (d.length < 7 || d[0] !== 0x50 || d[1] !== 0x53 || d[2] !== 0 || d[3] !== 0) continue;
    const diffs = d[4] === 0xff ? SYSEX_DIFF : SYSEX_DIFF[d[4]] ? [SYSEX_DIFF[d[4]]] : [];
    const type = d[5];
    const enable = d[6] === 1;
    for (const diff of diffs) {
      const key = `${diff}:${type}`;
      if (enable) pending.set(key, e.tick);
      else if (pending.has(key)) {
        const start = pending.get(key)!;
        pending.delete(key);
        const span = { tick: start, length: e.tick - start, end: e.tick };
        if (type === 1) psOpen.set(diff, [...(psOpen.get(diff) ?? []), span]);
        if (type === 4 && diff === 'expert') psTap.push(span);
      }
    }
  }

  const ultra = (spans.get(116) ?? []).map(({ tick, length }) => ({ tick, length }));
  const solos = (spans.get(103) ?? []).map(({ tick, length }) => ({ tick, length }));
  const taps = [...(spans.get(104) ?? []), ...psTap];

  const out: Partial<Record<Difficulty, RawTrack>> = {};
  for (const [diff, base] of DIFF_BASE) {
    const t = emptyTrack();
    for (let lane = 0; lane < 5; lane++) {
      for (const s of spans.get(base + lane) ?? []) {
        const open = lane === 0 && inSpans(psOpen.get(diff), s.tick);
        t.notes.push({ tick: s.tick, lane: open ? 5 : lane, length: s.length });
      }
    }
    if (enhancedOpens) for (const s of spans.get(base - 1) ?? []) t.notes.push({ tick: s.tick, lane: 5, length: s.length });
    if (t.notes.length === 0) continue;

    t.notes.sort((a, b) => a.tick - b.tick || a.lane - b.lane);
    const forceHopo = spans.get(base + 5);
    const forceStrum = spans.get(base + 6);
    for (const n of t.notes) {
      const flags = {
        ...(inSpans(forceHopo, n.tick) ? { forceHopo: true } : {}),
        ...(inSpans(forceStrum, n.tick) ? { forceStrum: true } : {}),
        ...(inSpans(taps, n.tick) ? { tap: true } : {}),
      };
      if (Object.keys(flags).length) t.flags.set(n.tick, flags);
    }
    t.ultra = ultra;
    t.solos = solos;
    out[diff] = t;
  }
  return out;
}
