/**
 * song.ini: metadane utworu (nazwa, wykonawca, opóźnienie, poziomy trudności…).
 * Klucze bez rozróżniania wielkości liter; liczy się sekcja [song] (albo brak sekcji).
 */

export type SongIni = Record<string, string>;

export function parseSongIni(text: string): SongIni {
  const out: SongIni = {};
  let inSong = true;
  for (const rawLine of text.replace(/^﻿/, '').split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith(';') || line.startsWith('#')) continue;
    const section = /^\[(.+)\]$/.exec(line);
    if (section) {
      inSong = section[1].trim().toLowerCase() === 'song';
      continue;
    }
    if (!inSong) continue;
    const eq = line.indexOf('=');
    if (eq <= 0) continue;
    out[line.slice(0, eq).trim().toLowerCase()] = line.slice(eq + 1).trim();
  }
  return out;
}

export function iniNumber(ini: SongIni, key: string): number | undefined {
  const v = ini[key];
  if (v === undefined || v === '') return undefined;
  const n = Number(v);
  return Number.isFinite(n) ? n : undefined;
}

export function iniBool(ini: SongIni, key: string): boolean | undefined {
  const v = ini[key]?.toLowerCase();
  if (v === undefined) return undefined;
  if (['1', 'true', 'yes'].includes(v)) return true;
  if (['0', 'false', 'no'].includes(v)) return false;
  return undefined;
}

/** Usuwa znaczniki kolorów/formatowania Clone Hero z tekstu (np. <color=#f00>…</color>). */
export function stripTags(s: string): string {
  return s.replace(/<[^>]+>/g, '').trim();
}
