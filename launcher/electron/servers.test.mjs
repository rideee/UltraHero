import { expect, it } from 'vitest';
import { addressesOf, choose, serversOf, withServers } from './servers.mjs';

const A = 'https://gra.example', B = 'http://localhost:8090';

it('dawny plik z jednym serwerem daje listę z jego ustawieniem', () => {
  expect(serversOf({ server: A, play: 'server' })).toEqual([{ url: A, name: '', play: 'server' }]);
  expect(serversOf({ server: null, play: 'local' })).toEqual([]);
});

it('każdy serwer ma własne „skąd brać grę”, a gra dostaje ustawienie wybranego', () => {
  const config = { songsDir: 'x', server: A, play: 'local', servers: [{ url: A, name: 'Dom', play: 'local' }, { url: B, name: 'Dev', play: 'server' }] };
  const dev = choose(config, B);
  expect(dev).toMatchObject({ songsDir: 'x', server: B, play: 'server' });
  expect(serversOf(dev)).toEqual(config.servers);
  expect(choose(dev, A)).toMatchObject({ server: A, play: 'local' });
  expect(choose(config, 'https://obcy.example')).toBeNull();
});

it('zmiany zrobione w grze trafiają na listę', () => {
  const servers = [{ url: A, name: 'Dom', play: 'local' }];
  expect(serversOf({ server: A, play: 'server', servers })).toEqual([{ url: A, name: 'Dom', play: 'server' }]);
  expect(serversOf({ server: B, play: 'local', servers }).map((s) => s.url)).toEqual([A, B]);
  expect(serversOf({ server: null, play: 'local', servers })).toEqual(servers);
});

it('usunięcie bieżącego serwera zostawia resztę listy', () => {
  const config = { server: A, play: 'server', servers: [{ url: A, name: '', play: 'server' }, { url: B, name: '', play: 'server' }] };
  const left = withServers(config, serversOf(config).filter((s) => s.url !== A));
  expect(left).toMatchObject({ server: null, play: 'local' });
  expect(serversOf(left).map((s) => s.url)).toEqual([B]);
});

it('uszkodzone wpisy i powtórki pomija', () => {
  expect(serversOf({ servers: [null, { url: 'ftp://x' }, { url: `${A}/sciezka`, name: ' a   b ', play: '?' }, { url: A }] })).toEqual([{ url: A, name: 'a b', play: 'local' }]);
});

it('adres bez http: w domu najpierw http, w internecie https', () => {
  expect(addressesOf('localhost:8090')).toEqual(['http://localhost:8090', 'https://localhost:8090']);
  expect(addressesOf('10.0.0.5:8080')[0]).toBe('http://10.0.0.5:8080');
  expect(addressesOf('gra.example/stats')[0]).toBe('https://gra.example');
  expect(addressesOf('https://gra.example')).toEqual([A]);
  for (const bad of ['', 'dwa słowa', 'ftp://x', 'http://']) expect(addressesOf(bad)).toEqual([]);
});
