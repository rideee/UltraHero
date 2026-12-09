/** Przeciąganie plików i folderów na okno gry: zawartość jako ścieżka → bajty. */

async function readEntry(entry: FileSystemEntry, prefix: string, out: Map<string, Uint8Array>): Promise<void> {
  const path = prefix ? `${prefix}/${entry.name}` : entry.name;
  if (entry.isFile) {
    const file = await new Promise<File>((resolve, reject) => (entry as FileSystemFileEntry).file(resolve, reject));
    out.set(path, new Uint8Array(await file.arrayBuffer()));
    return;
  }
  if (entry.isDirectory) {
    const reader = (entry as FileSystemDirectoryEntry).createReader();
    // readEntries zwraca wyniki porcjami; czytamy do pustej porcji.
    for (;;) {
      const batch = await new Promise<FileSystemEntry[]>((resolve, reject) => reader.readEntries(resolve, reject));
      if (batch.length === 0) break;
      await Promise.all(batch.map((e) => readEntry(e, path, out)));
    }
  }
}

export async function readDrop(data: DataTransfer): Promise<Map<string, Uint8Array>> {
  const out = new Map<string, Uint8Array>();
  const items = [...data.items].filter((i) => i.kind === 'file');
  const entries = items.map((i) => i.webkitGetAsEntry()).filter((e): e is FileSystemEntry => !!e);
  if (entries.length) {
    await Promise.all(entries.map((e) => readEntry(e, '', out)));
  } else {
    for (const f of [...data.files]) out.set(f.name, new Uint8Array(await f.arrayBuffer()));
  }
  return out;
}

/** Pliki utworów wbudowanych (assets/songs, dołączane przez Vite). */
export async function fetchBuiltInFiles(): Promise<Map<string, Uint8Array>> {
  const urls = import.meta.glob('../../assets/songs/*/*.{chart,mid,ini,ogg,opus,mp3,wav,png,jpg}', {
    query: '?url',
    import: 'default',
    eager: true,
  }) as Record<string, string>;
  const entries = new Map<string, Uint8Array>();
  await Promise.all(
    Object.entries(urls).map(async ([path, url]) => {
      const res = await fetch(url);
      entries.set(path.replace(/^.*assets\/songs\//, ''), new Uint8Array(await res.arrayBuffer()));
    }),
  );
  return entries;
}
