import { describe, expect, it } from 'vitest';
import { walkFolder, type FsDirHandle, type FsFileHandle } from './fsAccess';
import { scanFiles } from './scan';

type Tree = { [name: string]: Tree | string };

/** Udawany folder File System Access API; liczy pobrania plików (`getFile`). */
function fakeDir(name: string, tree: Tree, opened: string[], prefix = ''): FsDirHandle {
  return {
    kind: 'directory',
    name,
    async *values() {
      for (const [n, v] of Object.entries(tree)) {
        const path = prefix ? `${prefix}/${n}` : n;
        if (typeof v === 'string') {
          const h: FsFileHandle = {
            kind: 'file',
            name: n,
            getFile: async () => (opened.push(path), new File([v], n, { lastModified: 1000 })),
          };
          yield h;
        } else yield fakeDir(n, v, opened, path);
      }
    },
    queryPermission: async () => 'granted',
    requestPermission: async () => 'granted',
  };
}

const CHART = `[Song]\n{\n  Resolution = 192\n}\n[SyncTrack]\n{\n  0 = B 120000\n}\n[ExpertSingle]\n{\n  0 = N 0 0\n}\n`;

describe('powiązany folder', () => {
  it('przechodzi podfoldery; przy skanie otwiera tylko charty i song.ini', async () => {
    const opened: string[] = [];
    const root = fakeDir('Songs', {
      'Band - Song': { 'notes.chart': CHART, 'song.ini': '[song]\nname = Song\n', 'song.ogg': 'audio', 'album.png': 'img', 'notes.txt': 'x' },
      Inne: { Głęboko: { 'notes.chart': CHART, 'guitar.opus': 'a' } },
      'readme.md': 'x',
    }, opened);
    const files = await walkFolder(root);
    expect(files.map((f) => f.path).sort()).toEqual([
      'Band - Song/album.png',
      'Band - Song/notes.chart',
      'Band - Song/song.ini',
      'Band - Song/song.ogg',
      'Inne/Głęboko/guitar.opus',
      'Inne/Głęboko/notes.chart',
    ]);
    const { songs, errors } = await scanFiles(files);
    expect(errors).toEqual([]);
    expect(songs.map((s) => s.meta.name).sort()).toEqual(['Głęboko', 'Song']);
    expect(opened.some((p) => /\.(ogg|opus|png)$/.test(p))).toBe(false);
  });
});
