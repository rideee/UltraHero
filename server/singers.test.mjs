import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { Singers, artistKey, mainArtist, singerRole } from './singers.mjs';
import { Store } from './store.mjs';

const member = (id, attributes, begin, end) => ({ type: 'member of band', direction: 'backward', artist: { id, type: 'Person' }, attributes, begin, end });
const replies = {
  Nightwish: { artists: [{ id: 'nw', name: 'Nightwish', type: 'Group', score: 100 }] },
  nw: { relations: [member('t', ['lead vocals', 'original'], '1996', '2005-10'), member('h', ['keyboard', 'lead vocals'], '1996', null), member('f', ['lead vocals'], '2013', null), member('d', ['drums (drum set)'], '1997', null)] },
  t: { gender: 'Female' }, h: { gender: 'Male' }, f: { gender: 'Female' },
  Polyphia: { artists: [{ id: 'po', name: 'Polyphia', type: 'Group', score: 100 }] },
  po: { relations: [member('g', ['guitar'], '2010', null)] },
  Avril: { artists: [{ id: 'al', name: 'Avril', type: 'Person', gender: 'female', score: 100 }] },
};
let dir, store, singers, asked;
const open = (opts = {}) => {
  dir = mkdtempSync(join(tmpdir(), 'uh-singers-'));
  store = new Store(dir);
  asked = [];
  const fetcher = async (url, init) => {
    asked.push({ url, agent: init.headers['User-Agent'] });
    const id = /artist\/([^?]+)/.exec(url)?.[1] ?? /artist:"([^"]+)"/.exec(decodeURIComponent(url))[1];
    return { ok: true, json: async () => replies[id] ?? { artists: [] } };
  };
  singers = new Singers(store, { version: '1.2.3', gap: 0, fetcher, ...opts });
};
afterEach(() => { if (!dir) return; singers.close(); store.close(); rmSync(dir, { recursive: true, force: true }); dir = undefined; });

describe('Kto śpiewa (MusicBrainz)', () => {
  it('nazwy wykonawców', () => {
    expect(mainArtist('Heart (WaveGroup)')).toBe('Heart');
    expect(mainArtist('Powerglove feat. Tony Kakko')).toBe('Powerglove');
    expect(artistKey('Mötley Crüe')).toBe('motley crue');
  });
  it('wokalistka według roku, bez osób, które głównie grają; o wykonawcę pyta raz', async () => {
    open();
    const rec = await singers.ask('Nightwish');
    expect(singerRole(rec, 2000)).toEqual({ role: 'female', sings: true });
    const n = asked.length;
    expect(singerRole(await singers.ask('Nightwish (Live)'), 2015).role).toBe('female');
    expect(asked.length).toBe(n);
    expect(asked[0].agent).toBe('UltraHero/1.2.3 ( https://github.com/rideee/UltraHero )');
  });
  it('zespół bez wokalisty, solistka i nieznany wykonawca', async () => {
    open();
    expect(singerRole(await singers.ask('Polyphia'))).toEqual({ role: '', sings: false });
    expect(singerRole(await singers.ask('Avril'))).toEqual({ role: 'female', sings: null });
    expect(singerRole(await singers.ask('Zespół z garażu'))).toEqual({ role: '', sings: null });
  });
  it('wyłącznik i brak sieci: gra działa dalej, nic się nie zapisuje', async () => {
    open({ fetcher: async () => { throw new Error('offline'); } });
    expect(await singers.ask('Nightwish')).toBe(null);
    expect(singers.count).toBe(0);
    singers.enabled = false;
    expect(await singers.ask('Polyphia')).toBe(null);
  });
});
