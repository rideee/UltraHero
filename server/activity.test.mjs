import { afterAll, describe, expect, it } from 'vitest';
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { ActivityLog } from './activity.mjs';

describe('dziennik zdarzeń bez limitu', () => {
  const root = mkdtempSync(join(tmpdir(), 'uh-log-'));
  afterAll(() => rmSync(root, { recursive: true, force: true }));

  it('dopisuje do plików miesięcy i stronicuje od najnowszych, także przez granicę miesiąca', async () => {
    const dir = join(root, 'a');
    const log = new ActivityLog(dir);
    const nov = Date.UTC(2026, 10, 30, 12);
    const dec = Date.UTC(2026, 11, 1, 12);
    for (let i = 0; i < 70; i++) log.add({ type: 'login', nick: `n${i}` }, nov + i);
    for (let i = 70; i < 120; i++) log.add({ type: 'login', nick: `n${i}` }, dec + i);
    const p0 = await log.page(0, 50);
    expect([p0.total, p0.pages, p0.entries.length]).toEqual([120, 3, 50]);
    expect(p0.entries[0].nick).toBe('n119');
    expect(p0.entries[49].nick).toBe('n70');
    const p1 = await log.page(1, 50);
    expect([p1.entries[0].nick, p1.entries[49].nick]).toEqual(['n69', 'n20']);
    const p2 = await log.page(2, 50);
    expect(p2.entries.map((e) => e.nick)).toEqual(Array.from({ length: 20 }, (_, i) => `n${19 - i}`));
    // Strona poza zakresem = ostatnia.
    expect((await log.page(99, 50)).page).toBe(2);
    expect(readFileSync(join(dir, 'logs', '2026-11.jsonl'), 'utf8').trim().split('\n')).toHaveLength(70);
    // Po ponownym uruchomieniu liczby wpisów są te same.
    expect(new ActivityLog(dir).total).toBe(120);
  });

  it('przenosi dziennik z wersji 0.2.4 i pomija urwane linie', async () => {
    const dir = join(root, 'b');
    new ActivityLog(dir); // tworzy folder
    writeFileSync(join(dir, 'ultrahero-log.json'), JSON.stringify({ version: 1, entries: [{ t: Date.UTC(2026, 11, 10), type: 'admin' }] }));
    writeFileSync(join(dir, 'logs', '2026-10.jsonl'), '{"t":1,"type":"login","nick":"x"}\n{"t":2,"ty');
    const log = new ActivityLog(dir);
    await log.flush();
    expect(log.total).toBe(2);
    expect(existsSync(join(dir, 'ultrahero-log.json'))).toBe(false);
    expect((await log.page(0)).entries.map((e) => e.type)).toEqual(['admin', 'login']);
  });
});
