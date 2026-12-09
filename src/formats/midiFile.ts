/**
 * Minimalny parser Standard MIDI File (format 0/1): to, czego potrzebują charty Clone Hero / Rock Band.
 */

export type MidiEvent =
  | { tick: number; type: 'noteOn' | 'noteOff'; note: number; velocity: number; channel: number }
  | { tick: number; type: 'tempo'; usPerQuarter: number }
  | { tick: number; type: 'timeSig'; numerator: number; denominator: number }
  | { tick: number; type: 'text'; metaType: number; text: string }
  | { tick: number; type: 'sysex'; data: Uint8Array };

export interface MidiTrack {
  name: string;
  events: MidiEvent[];
}

export interface MidiFile {
  format: number;
  /** Ticki na ćwierćnutę. */
  division: number;
  tracks: MidiTrack[];
}

export class MidiParseError extends Error {}

const latin1 = new TextDecoder('latin1');
const utf8 = new TextDecoder('utf-8', { fatal: true });

function decodeText(bytes: Uint8Array): string {
  try {
    return utf8.decode(bytes);
  } catch {
    return latin1.decode(bytes);
  }
}

export function parseMidi(buffer: ArrayBuffer | Uint8Array): MidiFile {
  const data = buffer instanceof Uint8Array ? buffer : new Uint8Array(buffer);
  const view = new DataView(data.buffer, data.byteOffset, data.byteLength);
  let pos = 0;

  const chunkId = () => String.fromCharCode(data[pos], data[pos + 1], data[pos + 2], data[pos + 3]);
  if (data.length < 14 || chunkId() !== 'MThd') throw new MidiParseError('To nie jest plik MIDI (brak MThd).');
  const headerLen = view.getUint32(4);
  const format = view.getUint16(8);
  const trackCount = view.getUint16(10);
  const division = view.getUint16(12);
  if (division & 0x8000) throw new MidiParseError('MIDI z czasem SMPTE nie jest obsługiwane.');
  pos = 8 + headerLen;

  const tracks: MidiTrack[] = [];
  for (let t = 0; t < trackCount && pos + 8 <= data.length; t++) {
    const id = chunkId();
    const len = view.getUint32(pos + 4);
    pos += 8;
    const end = Math.min(data.length, pos + len);
    if (id !== 'MTrk') {
      pos = end;
      t--;
      continue;
    }
    tracks.push(parseTrack(data, pos, end));
    pos = end;
  }
  return { format, division, tracks };
}

function parseTrack(data: Uint8Array, start: number, end: number): MidiTrack {
  let pos = start;
  let tick = 0;
  let running = 0;
  const events: MidiEvent[] = [];
  let name = '';

  const vlq = () => {
    let value = 0;
    for (let i = 0; i < 4 && pos < end; i++) {
      const b = data[pos++];
      value = (value << 7) | (b & 0x7f);
      if (!(b & 0x80)) break;
    }
    return value;
  };

  while (pos < end) {
    tick += vlq();
    let status = data[pos];
    if (status & 0x80) pos++;
    else status = running;
    if (!status) break;

    if (status === 0xff) {
      const metaType = data[pos++];
      const len = vlq();
      const bytes = data.subarray(pos, pos + len);
      pos += len;
      if (metaType === 0x2f) break;
      if (metaType === 0x51 && len >= 3) {
        events.push({ tick, type: 'tempo', usPerQuarter: (bytes[0] << 16) | (bytes[1] << 8) | bytes[2] });
      } else if (metaType === 0x58 && len >= 2) {
        events.push({ tick, type: 'timeSig', numerator: bytes[0], denominator: 2 ** bytes[1] });
      } else if (metaType >= 0x01 && metaType <= 0x0f) {
        const text = decodeText(bytes);
        if (metaType === 0x03 && !name) name = text.trim();
        events.push({ tick, type: 'text', metaType, text });
      }
      continue;
    }
    if (status === 0xf0 || status === 0xf7) {
      const len = vlq();
      events.push({ tick, type: 'sysex', data: data.slice(pos, pos + len) });
      pos += len;
      continue;
    }

    running = status;
    const kind = status & 0xf0;
    const channel = status & 0x0f;
    if (kind === 0x80 || kind === 0x90) {
      const note = data[pos++];
      const velocity = data[pos++];
      const on = kind === 0x90 && velocity > 0;
      events.push({ tick, type: on ? 'noteOn' : 'noteOff', note, velocity, channel });
    } else if (kind === 0xc0 || kind === 0xd0) {
      pos += 1;
    } else {
      pos += 2;
    }
  }
  return { name, events };
}
