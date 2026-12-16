import type { Difficulty, Instrument, RawTrack } from '../formats/model';

/**
 * Dopisywanie poziomów do notes.mid (Chart Forge, autor 2026-12-16). Plik nie jest składany od nowa:
 * ścieżka instrumentu dostaje dodatkowe nuty, wszystkie inne zdarzenia i ścieżki zostają takie same.
 *
 * Układ Rock Band / Clone Hero: Easy 60–64, Medium 72–76, Hard 84–88, Expert 96–100, +5 wymuszone HOPO,
 * +6 wymuszony strum; open = nuta bazowa −1 przy [ENHANCED_OPENS], inaczej sysex Phase Shift (typ 1).
 * Tapy (nuta 104) i Ultra (116) są wspólne dla poziomów, więc nowe poziomy dziedziczą je same.
 */

const TRACK_NAMES: Record<string, Instrument> = {
  'PART GUITAR': 'guitar',
  'T1 GEMS': 'guitar',
  'PART BASS': 'bass',
  'PART RHYTHM': 'rhythm',
  'PART GUITAR COOP': 'coop',
  'PART KEYS': 'keys',
};
const BASE: Record<Difficulty, number> = { easy: 60, medium: 72, hard: 84, expert: 96 };
const SYSEX_DIFF: Record<Difficulty, number> = { easy: 0, medium: 1, hard: 2, expert: 3 };

export class MidiWriteError extends Error {}

interface Ev {
  tick: number;
  /** 0 = nowe wyłączenia nut, 1 = zdarzenia z pliku, 2 = nowe włączenia (przy tym samym ticku). */
  rank: number;
  seq: number;
  bytes: Uint8Array;
}

function readVar(d: Uint8Array, pos: number): [number, number] {
  let v = 0;
  for (let i = 0; i < 4; i++) {
    const b = d[pos++];
    v = (v << 7) | (b & 0x7f);
    if (!(b & 0x80)) return [v, pos];
  }
  throw new MidiWriteError('Zła liczba o zmiennej długości w MIDI.');
}

function writeVar(v: number, out: number[]): void {
  const bytes = [v & 0x7f];
  while ((v >>= 7) > 0) bytes.unshift((v & 0x7f) | 0x80);
  out.push(...bytes);
}

/** Zdarzenia ścieżki z pełnymi bajtami (bieżący status rozwinięty), tick bezwzględny. */
function tokenize(d: Uint8Array): Ev[] {
  const out: Ev[] = [];
  let pos = 0;
  let tick = 0;
  let running = 0;
  while (pos < d.length) {
    let delta: number;
    [delta, pos] = readVar(d, pos);
    tick += delta;
    const start = pos;
    let status = d[pos];
    if (status < 0x80) {
      if (!running) throw new MidiWriteError('Dane MIDI bez statusu.');
      status = running;
    } else pos++;
    let bytes: Uint8Array;
    if (status === 0xff) {
      pos++; // typ
      let len: number;
      [len, pos] = readVar(d, pos);
      pos += len;
      bytes = d.slice(start, pos);
    } else if (status === 0xf0 || status === 0xf7) {
      let len: number;
      [len, pos] = readVar(d, pos);
      pos += len;
      bytes = d.slice(start, pos);
    } else {
      running = status;
      const n = (status & 0xf0) === 0xc0 || (status & 0xf0) === 0xd0 ? 1 : 2;
      bytes = new Uint8Array([status, ...d.subarray(pos, pos + n)]);
      pos += n;
    }
    out.push({ tick, rank: 1, seq: out.length, bytes });
  }
  return out;
}

function trackName(events: Ev[]): string {
  for (const e of events) {
    const b = e.bytes;
    if (b[0] === 0xff && b[1] === 0x03) {
      const [len, p] = readVar(b, 2);
      return new TextDecoder('latin1').decode(b.subarray(p, p + len)).toUpperCase();
    }
  }
  return '';
}

const isEnd = (b: Uint8Array) => b[0] === 0xff && b[1] === 0x2f;

function note(tick: number, pitch: number, on: boolean, seq: number): Ev {
  return { tick, rank: on ? 2 : 0, seq, bytes: new Uint8Array(on ? [0x90, pitch, 100] : [0x80, pitch, 0]) };
}

function psOpen(tick: number, diff: Difficulty, on: boolean, seq: number): Ev {
  // F0, długość 8, 'P' 'S' 00 00 trudność typ(1 = open) włącz, F7.
  return { tick, rank: on ? 2 : 0, seq, bytes: new Uint8Array([0xf0, 8, 0x50, 0x53, 0, 0, SYSEX_DIFF[diff], 1, on ? 1 : 0, 0xf7]) };
}

/** Nowe zdarzenia jednego poziomu. */
function levelEvents(diff: Difficulty, track: RawTrack, enhancedOpens: boolean, seq: { n: number }): Ev[] {
  const base = BASE[diff];
  const out: Ev[] = [];
  const byTick = new Map<number, number>();
  for (const n of track.notes) {
    const len = Math.max(1, n.length);
    byTick.set(n.tick, Math.max(byTick.get(n.tick) ?? 0, len));
    if (n.lane === 5 && !enhancedOpens) {
      out.push(psOpen(n.tick, diff, true, seq.n++), psOpen(n.tick + len, diff, false, seq.n++));
    }
    const pitch = n.lane === 5 ? (enhancedOpens ? base - 1 : base) : base + n.lane;
    out.push(note(n.tick, pitch, true, seq.n++), note(n.tick + len, pitch, false, seq.n++));
  }
  for (const [tick, f] of track.flags) {
    if (!byTick.has(tick)) continue;
    const pitch = f.forceHopo ? base + 5 : f.forceStrum ? base + 6 : 0;
    if (pitch) out.push(note(tick, pitch, true, seq.n++), note(tick + 1, pitch, false, seq.n++));
  }
  return out;
}

/** notes.mid z dopisanymi poziomami. */
export function addMidiLevels(file: Uint8Array, levels: { instrument: Instrument; difficulty: Difficulty; track: RawTrack }[]): Uint8Array {
  const view = new DataView(file.buffer, file.byteOffset, file.byteLength);
  const ascii = (p: number) => String.fromCharCode(...file.subarray(p, p + 4));
  if (ascii(0) !== 'MThd') throw new MidiWriteError('To nie jest plik MIDI.');
  const chunks: Uint8Array[] = [];
  let pos = 0;
  const done = new Set<Instrument>();
  const touched = new Set<Instrument>();
  while (pos + 8 <= file.length) {
    const id = ascii(pos);
    const len = view.getUint32(pos + 4);
    const data = file.subarray(pos + 8, pos + 8 + len);
    pos += 8 + len;
    if (id !== 'MTrk') {
      chunks.push(file.subarray(pos - 8 - len, pos));
      continue;
    }
    const events = tokenize(data);
    const inst = TRACK_NAMES[trackName(events)];
    const mine = inst && !done.has(inst) ? levels.filter((l) => l.instrument === inst) : [];
    if (inst) done.add(inst);
    if (mine.length === 0) {
      chunks.push(file.subarray(pos - 8 - len, pos));
      continue;
    }
    touched.add(inst);
    const enhancedOpens = events.some((e) => e.bytes[0] === 0xff && e.bytes[1] <= 0x0f && /ENHANCED_OPENS/i.test(new TextDecoder('latin1').decode(e.bytes)));
    const seq = { n: events.length };
    for (const l of mine) events.push(...levelEvents(l.difficulty, l.track, enhancedOpens, seq));
    const end = events.filter((e) => isEnd(e.bytes));
    const rest = events.filter((e) => !isEnd(e.bytes));
    rest.sort((a, b) => a.tick - b.tick || a.rank - b.rank || a.seq - b.seq);
    const lastTick = Math.max(0, ...rest.map((e) => e.tick), ...end.map((e) => e.tick));
    const bytes: number[] = [];
    let prev = 0;
    for (const e of [...rest, { tick: lastTick, rank: 3, seq: 0, bytes: new Uint8Array([0xff, 0x2f, 0]) }]) {
      writeVar(e.tick - prev, bytes);
      prev = e.tick;
      bytes.push(...e.bytes);
    }
    const head = new Uint8Array(8);
    head.set([0x4d, 0x54, 0x72, 0x6b]);
    new DataView(head.buffer).setUint32(4, bytes.length);
    chunks.push(head, new Uint8Array(bytes));
  }
  const missing = levels.filter((l) => !touched.has(l.instrument));
  if (missing.length) throw new MidiWriteError(`Brak ścieżki instrumentu w MIDI: ${missing[0].instrument}.`);
  const out = new Uint8Array(chunks.reduce((s, c) => s + c.length, 0));
  let o = 0;
  for (const c of chunks) {
    out.set(c, o);
    o += c.length;
  }
  return out;
}
