/**
 * Mała nakładka na IndexedDB (bez bibliotek). Magazyny:
 * - `songs`: zapisane utwory (podsumowanie do listy + okładka), klucz `id`;
 * - `songFiles`: pliki zapisanych utworów (chart, song.ini, audio), klucz `id`; czytane dopiero przy graniu;
 * - `scanCache`: pamięć skanu powiązanego folderu (podsumowania), klucz `key`;
 * - `kv`: pojedyncze wartości (np. uchwyt powiązanego folderu).
 */

const DB_NAME = 'ultrahero';
const DB_VERSION = 1;
export type StoreName = 'songs' | 'songFiles' | 'scanCache' | 'kv';

let dbPromise: Promise<IDBDatabase> | null = null;

function request<T>(req: IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

export function dbAvailable(): boolean {
  return typeof indexedDB !== 'undefined';
}

export function openDb(): Promise<IDBDatabase> {
  if (!dbPromise) {
    dbPromise = new Promise((resolve, reject) => {
      const req = indexedDB.open(DB_NAME, DB_VERSION);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains('songs')) db.createObjectStore('songs', { keyPath: 'id' });
        if (!db.objectStoreNames.contains('songFiles')) db.createObjectStore('songFiles', { keyPath: 'id' });
        if (!db.objectStoreNames.contains('scanCache')) db.createObjectStore('scanCache', { keyPath: 'key' });
        if (!db.objectStoreNames.contains('kv')) db.createObjectStore('kv');
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
  }
  return dbPromise;
}

async function store(name: StoreName, mode: IDBTransactionMode): Promise<IDBObjectStore> {
  return (await openDb()).transaction(name, mode).objectStore(name);
}

export async function dbGet<T>(name: StoreName, key: IDBValidKey): Promise<T | undefined> {
  return request((await store(name, 'readonly')).get(key)) as Promise<T | undefined>;
}

export async function dbGetAll<T>(name: StoreName): Promise<T[]> {
  return request((await store(name, 'readonly')).getAll()) as Promise<T[]>;
}

export async function dbPut(name: StoreName, value: unknown, key?: IDBValidKey): Promise<void> {
  await request((await store(name, 'readwrite')).put(value, key));
}

export async function dbDelete(name: StoreName, key: IDBValidKey): Promise<void> {
  await request((await store(name, 'readwrite')).delete(key));
}

/** Zastępuje całą zawartość magazynu (jedna transakcja). */
export async function dbReplaceAll(name: StoreName, values: unknown[]): Promise<void> {
  const db = await openDb();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(name, 'readwrite');
    const s = tx.objectStore(name);
    s.clear();
    for (const v of values) s.put(v);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}
