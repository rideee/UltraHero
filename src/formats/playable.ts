import { OPEN_LANE, type Chart, type ChartNote, type NoteKind, type TimeSpan } from '../game/chart';
import { buildLyricLines } from '../game/lyrics';
import type { Difficulty, Instrument, RawChart, TickSpan } from './model';
import { TempoMap } from './tempoMap';

export interface PlayableOptions {
  /** song.ini `delay` w ms: dodatnie przesuwa nuty później względem dźwięku. */
  delayMs?: number;
  /** Próg naturalnego HOPO w tickach (domyślnie jak w Clone Hero dla danego formatu). */
  hopoThreshold?: number;
  /** song.ini `eighthnote_hopo`: próg = ósemka. */
  eighthNoteHopo?: boolean;
  /** Sustainy krótsze niż tyle ticków są zwykłymi nutami (domyślnie zależnie od formatu). */
  sustainCutoff?: number;
}

/** Domyślny próg HOPO: .chart 65/192 ćwierćnuty, .mid 170/480 (zwyczaje Clone Hero / Rock Band). */
export function defaultHopoThreshold(chart: RawChart, eighthNote = false): number {
  if (eighthNote) return chart.resolution / 2;
  return chart.format === 'mid' ? (chart.resolution * 170) / 480 : (chart.resolution * 65) / 192;
}

function laneMask(lanes: number[]): number {
  return lanes.reduce((m, l) => m | (1 << l), 0);
}

/**
 * Nuty w sekundach dla wybranego instrumentu i poziomu.
 * Zasady HOPO jak w Clone Hero: pojedyncza nuta blisko poprzedniej i na innym progu
 * (nieobecnym w poprzednim akordzie) jest naturalnym HOPO; flagi wymuszają lub odwracają; tap wygrywa.
 */
export function buildPlayable(raw: RawChart, instrument: Instrument, difficulty: Difficulty, opts: PlayableOptions = {}): Chart {
  const tempo = new TempoMap(raw.resolution, raw.tempos);
  const shift = raw.offset + (opts.delayMs ?? 0) / 1000;
  const sec = (tick: number) => tempo.toSeconds(tick) + shift;
  const track = raw.tracks[instrument]?.[difficulty];
  const threshold = opts.hopoThreshold ?? defaultHopoThreshold(raw, opts.eighthNoteHopo);
  const cutoff = opts.sustainCutoff ?? (raw.format === 'mid' ? (raw.resolution * 170) / 480 : 0);

  const notes: ChartNote[] = [];
  if (track) {
    // Grupy nut o tym samym ticku.
    const byTick = new Map<number, { lane: number; length: number }[]>();
    for (const n of track.notes) {
      const list = byTick.get(n.tick) ?? [];
      if (!list.some((x) => x.lane === n.lane)) list.push({ lane: n.lane, length: n.length });
      byTick.set(n.tick, list);
    }
    const ticks = [...byTick.keys()].sort((a, b) => a - b);
    let prevTick = -Infinity;
    let prevMask = 0;
    for (const tick of ticks) {
      let group = byTick.get(tick)!;
      // Open razem z progami: progi wygrywają (open to „brak progów”).
      if (group.length > 1) group = group.filter((g) => g.lane !== OPEN_LANE);
      const mask = laneMask(group.map((g) => g.lane));
      const single = group.length === 1;
      const flags = track.flags.get(tick) ?? {};

      let hopo = single && tick - prevTick <= threshold && (prevMask & mask) === 0;
      if (flags.flip) hopo = !hopo;
      if (flags.forceHopo) hopo = true;
      if (flags.forceStrum) hopo = false;
      const kind: NoteKind = flags.tap ? 'tap' : hopo ? 'hopo' : 'strum';

      const time = sec(tick);
      for (const g of group) {
        const length = g.length > cutoff ? sec(tick + g.length) - time : 0;
        notes.push({ time, lane: g.lane, length, kind });
      }
      prevTick = tick;
      prevMask = mask;
    }
  }

  const spans = (list: TickSpan[] | undefined): TimeSpan[] =>
    (list ?? []).map((s) => ({ time: sec(s.tick), end: sec(s.tick + s.length) }));

  return {
    notes,
    beats: tempo.beatLines(raw.timeSigs, raw.endTick, shift),
    ultra: spans(track?.ultra),
    solos: spans(track?.solos),
    sections: raw.sections.map((s) => ({ time: sec(s.tick), name: s.name })),
    vocalNotes: raw.vocalNotes?.map(n => ({ time: sec(n.tick), end: sec(n.tick + n.length), pitch: n.pitch })),
    lyrics: raw.lyrics?.length
      ? buildLyricLines(
          raw.lyrics.map((l) => ({ time: sec(l.tick), text: l.text })),
          (raw.phrases ?? []).map((p) => ({ time: sec(p.tick), end: sec(p.tick + p.length) })),
        )
      : undefined,
  };
}
