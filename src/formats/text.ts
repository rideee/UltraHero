/**
 * Tekst z plików utworu (song.ini, .chart). Zwykle UTF-8, ale część paczek fanowskich zapisuje go w UTF-16
 * ze znacznikiem na początku (0.5.83: bez tego utwór nie miał tytułu ani wykonawcy).
 */
const utf8 = new TextDecoder('utf-8');

export function decodeText(bytes: Uint8Array): string {
  if (bytes[0] === 0xff && bytes[1] === 0xfe) return new TextDecoder('utf-16le').decode(bytes);
  if (bytes[0] === 0xfe && bytes[1] === 0xff) return new TextDecoder('utf-16be').decode(bytes);
  return utf8.decode(bytes);
}
