import { beatsForConstantTempo, type Chart, type ChartNote } from '../game/chart';

/**
 * Utwór testowy: sam metronom i pasujący do niego chart. Służy do sprawdzenia synchronizacji
 * obrazu z dźwiękiem: każda nuta musi przeciąć linię trafień dokładnie w chwili kliknięcia.
 */

export const METRONOME_BPM = 120;
export const METRONOME_BARS = 32;
const BEATS_PER_BAR = 4;
const CLICK_LENGTH = 0.035;

/** Próbki klików: mocniejszy, wyższy na początku taktu. Zaczyna się dokładnie na próbce bitu. */
export function renderClickTrack(sampleRate: number, bpm = METRONOME_BPM, bars = METRONOME_BARS): Float32Array<ArrayBuffer> {
  const beats = bars * BEATS_PER_BAR;
  const spb = 60 / bpm;
  const data = new Float32Array(Math.ceil((beats * spb + 1) * sampleRate));
  const clickSamples = Math.floor(CLICK_LENGTH * sampleRate);
  for (let b = 0; b < beats; b++) {
    const accent = b % BEATS_PER_BAR === 0;
    const freq = accent ? 1760 : 1175;
    const amp = accent ? 0.9 : 0.6;
    const start = Math.round(b * spb * sampleRate);
    for (let i = 0; i < clickSamples && start + i < data.length; i++) {
      const t = i / sampleRate;
      const env = Math.exp(-t * 90);
      data[start + i] += amp * env * Math.sin(2 * Math.PI * freq * t);
    }
  }
  return data;
}

/** Chart do metronomu: nuta na każdy klik, akord na początku co drugiego taktu. */
export function metronomeChart(bpm = METRONOME_BPM, bars = METRONOME_BARS): Chart {
  const beats = beatsForConstantTempo(bpm, BEATS_PER_BAR, bars * BEATS_PER_BAR + 1);
  const pattern = [0, 1, 2, 3, 4, 3, 2, 1];
  const notes: ChartNote[] = [];
  beats.slice(0, -1).forEach((beat, i) => {
    notes.push({ time: beat.time, lane: pattern[i % pattern.length] });
    if (beat.downbeat && (i / BEATS_PER_BAR) % 2 === 1) notes.push({ time: beat.time, lane: 4 - pattern[i % pattern.length] });
  });
  return { notes, beats };
}

export function createMetronomeBuffer(ctx: BaseAudioContext): AudioBuffer {
  const data = renderClickTrack(ctx.sampleRate);
  const buffer = ctx.createBuffer(1, data.length, ctx.sampleRate);
  buffer.copyToChannel(data, 0);
  return buffer;
}
