import { describe, expect, it } from 'vitest';
import { FrameLog, frameText, type FrameInfo } from './frameLog';

const info: FrameInfo = { version: '0', kind: 'song', title: 'A', artist: 'B', app: true, limit: 120, hz: 240, screen: '1×1', quality: 'high', scene: '', card: 'x' };
const B = 1000 / 120;
const state = { shot: 'wide', ultra: false, stars: '1', mult: 1, section: '0', vocal: 'dance' };

/** Równe klatki; `at` zmienia wybraną. */
function play(log: FrameLog, count: number, at: (i: number) => { gap?: number; js?: number; late?: number; gpu?: number; heap?: number; shot?: string } = () => ({})) {
  let now = 0;
  for (let i = 0; i < count; i++) {
    const f = at(i);
    now += f.gap ?? B;
    log.frame(1, now, now / 1000, f.gap ?? B, B, f.late ?? 0.2, f.gpu ?? 3, f.heap ?? 5e7, 1);
    log.state({ ...state, shot: f.shot ?? 'wide' }, now);
    log.worked(f.js ?? 2);
  }
}

describe('frame log', () => {
  it('says nothing was lost in an even song, and nothing at all about a short one', () => {
    const log = new FrameLog();
    play(log, 2400);
    expect(log.finish(info)).toMatchObject({ lost: 0, stalls: 0, avg: 120, by: {}, list: [] });
    play(log, 300);
    expect(log.finish(info)).toBeNull();
  });

  it('counts lost frames and names what was changing and what was slow', () => {
    const log = new FrameLog();
    play(log, 2400, (i) => ({
      ...(i === 500 ? { gap: B * 3 } : {}), ...(i === 499 ? { js: 20 } : {}), ...(i >= 499 ? { shot: 'back' } : {}),
      ...(i === 900 ? { gap: B * 2, heap: 3e7 } : {}), ...(i > 900 ? { heap: 3e7 } : {}),
      ...(i === 1300 ? { gap: B * 1.5, gpu: 9 } : {}), ...(i === 1500 ? { gap: B * 1.5, late: 5 } : {}), ...(i === 1700 ? { gap: B * 1.5 } : {}),
    }));
    expect(log.lost).toBe(6);
    const r = log.finish(info)!;
    expect(r).toMatchObject({ stalls: 5, lost: 6, longest: 25, by: { code: 1, memory: 1, card: 1, busy: 1, outside: 1 }, near: [['shot', 1]] });
    expect(r.list.map((f) => f.by)).toEqual(['code', 'memory', 'card', 'busy', 'outside']);
    expect(frameText(r)).toContain('25 ms, -2 · code');
    expect(log.lost).toBe(0);
  });

  it('starts over with the next song and skips a pause', () => {
    const log = new FrameLog();
    play(log, 1000, (i) => (i === 500 ? { gap: 100 } : {}));
    log.frame(2, 1e5, 0, B, B, 0, null, 0, 1);
    expect(log.lost).toBe(0);
    play(log, 2000, (i) => (i === 700 ? { gap: 5000 } : {}));
    expect(log.finish(info)!.stalls).toBe(0);
  });
});
