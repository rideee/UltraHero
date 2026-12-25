import { createServer } from 'node:net';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { expect, it } from 'vitest';
import { activity, DiscordStatus, frame } from './discord.mjs';

const path = process.platform === 'win32' ? `\\\\?\\pipe\\uh-test-${process.pid}` : join(tmpdir(), `uh-test-${process.pid}`);
it('przedstawia się, czeka na gotowość i pokazuje utwór', async () => {
  const got = [];
  let done;
  const all = new Promise((r) => (done = r));
  const server = createServer((s) => {
    let buf = Buffer.alloc(0);
    s.on('data', (d) => {
      buf = Buffer.concat([buf, d]);
      while (buf.length >= 8 && buf.length >= 8 + buf.readInt32LE(4)) {
        const n = buf.readInt32LE(4);
        got.push([buf.readInt32LE(0), JSON.parse(buf.subarray(8, 8 + n))]);
        buf = buf.subarray(8 + n);
        if (got.length === 1) s.write(frame(1, { evt: 'READY' }));
        else done();
      }
    });
  });
  await new Promise((r) => server.listen(path, r));
  const d = new DiscordStatus('123', [`${path}-brak`, path]);
  d.set({ title: 'Aurora', artist: 'Nova', leftMs: 60000 });
  await all;
  d.close();
  server.close();
  expect(got[0]).toEqual([0, { v: 1, client_id: '123' }]);
  expect(got[1][1]).toMatchObject({ cmd: 'SET_ACTIVITY', args: { activity: { details: 'Aurora', state: 'Nova' } } });
});
it('bez numeru aplikacji nic nie robi, a brak utworu czyści status', () => {
  const d = new DiscordStatus('', ['x']);
  d.set({ title: 'A' });
  expect(d.socket).toBe(null);
  expect(activity(null)).toBe(null);
});
