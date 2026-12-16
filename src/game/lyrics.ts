// Tekst piosenki do karaoke (autor 2026-12-11): sylaby z chartu → linijki ze słowami w czasie.
// SPDX-License-Identifier: GPL-3.0-or-later

/** Sylaba w linijce; `join` = dokleja się do poprzedniej bez spacji (dalszy ciąg słowa). */
export interface LyricWord {
  time: number;
  text: string;
  join: boolean;
  /** Formatowanie ze znaczników w tekście (YARG / Clone Hero: `<b>`, `<i>`, `<color=#ff0000>`). */
  color?: string;
  bold?: boolean;
  italic?: boolean;
}

/** Styl sylaby ze znaczników w rodzaju HTML; same znaczniki znikają z tekstu (autor 2026-12-16, „Elevator Operator”). */
export interface LyricStyle {
  color?: string;
  bold?: boolean;
  italic?: boolean;
}

const TAG = /<\s*(\/?)\s*([a-z]+)\s*(?:=\s*["']?([^>"']*)["']?)?\s*>/gi;

function takeTags(raw: string): { text: string; style: LyricStyle } {
  const style: LyricStyle = {};
  const text = raw.replace(TAG, (_m, close: string, name: string, value?: string) => {
    const tag = name.toLowerCase();
    if (close) {
      if (tag === 'color') delete style.color;
      else if (tag === 'b') delete style.bold;
      else if (tag === 'i') delete style.italic;
    } else if (tag === 'b') style.bold = true;
    else if (tag === 'i') style.italic = true;
    else if (tag === 'color' && value && /^(#[0-9a-f]{3,8}|[a-z]{3,20})$/i.test(value.trim())) style.color = value.trim();
    return '';
  });
  return { text, style };
}
export interface LyricLine {
  time: number;
  end: number;
  words: LyricWord[];
}

/**
 * Znaczniki Rock Band / Clone Hero w sylabach: „-” na końcu = słowo trwa dalej, „=” = łącznik widoczny,
 * „+” = przeciągnięcie (bez tekstu), # ^ * % $ / = znaczniki bez wysokości / ukryte, „_” i „§” = spacja.
 */
export function cleanSyllable(raw: string): { text: string; joinNext: boolean; style?: LyricStyle } | null {
  const tagged = takeTags(raw);
  let t = tagged.text.trim();
  if (t === '' || t === '+') return null;
  t = t.replace(/[#^*%$/]/g, '').replace(/[_§]/g, ' ');
  let joinNext = false;
  if (t.endsWith('=')) {
    t = t.slice(0, -1) + '-';
    joinNext = true;
  } else if (t.endsWith('-')) {
    t = t.slice(0, -1);
    joinNext = true;
  }
  t = t.replace(/\+$/, '').trim();
  if (!t) return null;
  return Object.keys(tagged.style).length ? { text: t, joinNext, style: tagged.style } : { text: t, joinNext };
}

/** Przerwa (s) dzieląca linijki, gdy chart nie ma fraz. */
const GAP = 1.2;
/** Najdłuższa linijka bez fraz (znaki). */
const MAX_CHARS = 42;

/** Linijki z sylab (czas w sekundach) i fraz wokalu; bez fraz dzieli po przerwach i długości. */
export function buildLyricLines(syllables: { time: number; text: string }[], phrases: { time: number; end: number }[] = []): LyricLine[] {
  const words: (LyricWord & { joinNext: boolean })[] = [];
  let joinNext = false;
  for (const s of [...syllables].sort((a, b) => a.time - b.time)) {
    const c = cleanSyllable(s.text);
    if (!c) continue;
    words.push({ time: s.time, text: c.text, join: joinNext, joinNext: c.joinNext, ...c.style });
    joinNext = c.joinNext;
  }
  if (!words.length) return [];
  const lines: LyricLine[] = [];
  const push = (list: typeof words, end?: number) => {
    if (!list.length) return;
    const ws = list.map(({ time, text, join, color, bold, italic }, i) => ({
      time,
      text,
      join: i > 0 && join,
      ...(color ? { color } : {}),
      ...(bold ? { bold } : {}),
      ...(italic ? { italic } : {}),
    }));
    lines.push({ time: ws[0]!.time, end: Math.max(end ?? 0, ws[ws.length - 1]!.time + 0.8), words: ws });
  };
  const sorted = [...phrases].sort((a, b) => a.time - b.time);
  let wi = 0;
  const loose: typeof words = [];
  const flushLoose = () => {
    // Sylaby poza frazami: dzielimy po przerwach i długości.
    let cur: typeof words = [];
    let chars = 0;
    for (const w of loose) {
      const prev = cur[cur.length - 1];
      if (prev && (w.time - prev.time > GAP || (!w.join && chars + w.text.length > MAX_CHARS))) {
        push(cur);
        cur = [];
        chars = 0;
      }
      cur.push(w);
      chars += w.text.length + 1;
    }
    push(cur);
    loose.length = 0;
  };
  for (const p of sorted) {
    while (wi < words.length && words[wi]!.time < p.time - 1e-4) loose.push(words[wi++]!);
    flushLoose();
    const inside: typeof words = [];
    while (wi < words.length && words[wi]!.time < p.end - 1e-4) inside.push(words[wi++]!);
    push(inside, p.end);
  }
  while (wi < words.length) loose.push(words[wi++]!);
  flushLoose();
  return lines;
}

/** Linijka do pokazania w chwili `t`: bieżąca albo najbliższa (do 3 s przed); `next` = następna. */
export function lyricAt(lines: LyricLine[], t: number): { line: LyricLine | null; next: LyricLine | null } {
  for (let i = 0; i < lines.length; i++) {
    const l = lines[i]!;
    if (t < l.time - 3) return { line: null, next: null };
    const nextStart = lines[i + 1]?.time ?? Infinity;
    if (t < Math.min(l.end + 0.3, nextStart - 0.05) || (t < l.time && t >= l.time - 3)) return { line: l, next: lines[i + 1] ?? null };
  }
  return { line: null, next: null };
}
