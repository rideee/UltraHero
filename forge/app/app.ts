// Ultra Hero Chart Forge: okno aplikacji (autor 2026-12-16).
// SPDX-License-Identifier: GPL-3.0-or-later
import '@fontsource/exo-2/400.css';
import '@fontsource/exo-2/700.css';
import './style.css';
import type { Difficulty, Instrument } from '../../src/formats/model';
import type { ForgeResult, SongItem } from '../core/library';

interface ForgeApi {
  config(): Promise<{ root: string | null; outDir: string | null; mode: 'copy' | 'replace'; backup: boolean; version: string }>;
  setConfig(patch: Record<string, unknown>): Promise<void>;
  pickFolder(title: string): Promise<string | null>;
  openPath(p: string): Promise<string>;
  scan(root: string): Promise<SongItem[]>;
  forge(o: { root: string; rels: string[]; mode: 'copy' | 'replace'; outDir: string | null; backup: boolean }): Promise<ForgeResult[]>;
  onProgress(fn: (p: { phase: 'scan' | 'forge'; done: number; total: number; result?: ForgeResult }) => void): void;
  pathForFile(f: File): string;
}
const api = (window as unknown as { forge: ForgeApi }).forge;

const PL = navigator.language.toLowerCase().startsWith('pl');
/** Polska odmiana: 1 utwór, 2–4 utwory, 5+ utworów. */
const plural = (n: number, one: string, few: string, many: string) => (n === 1 ? one : n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 12 || n % 100 > 14) ? few : many);
const T = PL
  ? {
      sub: 'Dopisuje brakujące łatwiejsze poziomy trudności do chartów w bibliotece, tak samo jak robi to gra Ultra Hero.',
      lib: 'Folder biblioteki',
      pick: 'Wybierz…',
      rescan: 'Skanuj ponownie',
      drop: 'Wybierz folder z utworami albo przeciągnij go na okno. Narzędzie czyta foldery z notes.mid / notes.chart i pliki .sng.',
      scanning: 'Skanowanie',
      songs: 'utworów',
      toDo: 'do uzupełnienia',
      complete: 'kompletnych',
      errors: 'z błędami',
      onlyTodo: 'Tylko do uzupełnienia',
      song: 'Utwór',
      kind: 'Rodzaj',
      levels: 'Poziomy (pełne = są, przerywane = zostaną wygenerowane)',
      status: 'Stan',
      out: 'Zapis',
      copy: 'Do nowego folderu',
      copyNote: 'Trafiają tam tylko zmienione utwory, w tym samym układzie folderów. Oryginały zostają nietknięte.',
      replace: 'Podmień oryginalne pliki',
      backup: 'Zostaw kopię oryginału (.bak)',
      run: 'Generuj',
      runN: (n: number) => `Generuj poziomy (${n} ${plural(n, 'utwór', 'utwory', 'utworów')})`,
      working: 'Generowanie',
      done: (ok: number, err: number) => `Gotowe: zapisano ${ok} ${plural(ok, 'utwór', 'utwory', 'utworów')}${err ? `, błędy: ${err}` : ''}.`,
      openOut: 'Otwórz folder wyników',
      added: 'dodano',
      nothing: 'bez zmian',
      noChart: 'brak chartu',
      pickOut: 'Wybierz folder na wyniki',
      pickLib: 'Wybierz folder biblioteki',
      errOutInside: 'Folder wyników nie może leżeć w folderze biblioteki (ani odwrotnie).',
      errNoOut: 'Wybierz folder na wyniki.',
      confirmReplace: (n: number) => `Podmienić oryginalne pliki w ${n} utworach? Tego nie da się cofnąć${' '}bez kopii .bak.`,
      folder: 'folder',
      all: 'Zaznacz wszystkie',
      none: 'Odznacz',
      inst: { guitar: 'Gitara', bass: 'Bas', rhythm: 'Rytm', coop: 'Co-op', keys: 'Klawisze' } as Record<Instrument, string>,
      diff: { expert: 'EX', hard: 'TR', medium: 'ŚR', easy: 'ŁA' } as Record<Difficulty, string>,
      diffLong: { expert: 'Ekspert', hard: 'Trudny', medium: 'Średni', easy: 'Łatwy' } as Record<Difficulty, string>,
      tapNote: 'Uwaga: w plikach .mid tapy (nuta 104) są wspólne dla poziomów, więc tam łatwy i średni dostają wymuszony strum.',
    }
  : {
      sub: 'Adds the missing easier difficulties to the charts in your library, the same way the Ultra Hero game generates them.',
      lib: 'Library folder',
      pick: 'Choose…',
      rescan: 'Rescan',
      drop: 'Choose a song folder or drop it on the window. The tool reads folders with notes.mid / notes.chart and .sng files.',
      scanning: 'Scanning',
      songs: 'songs',
      toDo: 'to complete',
      complete: 'complete',
      errors: 'with errors',
      onlyTodo: 'Only songs to complete',
      song: 'Song',
      kind: 'Type',
      levels: 'Difficulties (solid = present, dashed = will be generated)',
      status: 'Status',
      out: 'Output',
      copy: 'To a new folder',
      copyNote: 'Only changed songs are written there, keeping the folder layout. The originals stay untouched.',
      replace: 'Replace the original files',
      backup: 'Keep a copy of the original (.bak)',
      run: 'Generate',
      runN: (n: number) => `Generate difficulties (${n} song${n === 1 ? '' : 's'})`,
      working: 'Generating',
      done: (ok: number, err: number) => `Done: ${ok} written${err ? `, ${err} failed` : ''}.`,
      openOut: 'Open output folder',
      added: 'added',
      nothing: 'unchanged',
      noChart: 'no chart',
      pickOut: 'Choose the output folder',
      pickLib: 'Choose the library folder',
      errOutInside: 'The output folder cannot be inside the library folder (or the other way round).',
      errNoOut: 'Choose an output folder.',
      confirmReplace: (n: number) => `Replace the original files of ${n} songs? This cannot be undone without .bak copies.`,
      folder: 'folder',
      all: 'Select all',
      none: 'Clear',
      inst: { guitar: 'Guitar', bass: 'Bass', rhythm: 'Rhythm', coop: 'Co-op', keys: 'Keys' } as Record<Instrument, string>,
      diff: { expert: 'EX', hard: 'HD', medium: 'MD', easy: 'ES' } as Record<Difficulty, string>,
      diffLong: { expert: 'Expert', hard: 'Hard', medium: 'Medium', easy: 'Easy' } as Record<Difficulty, string>,
      tapNote: 'Note: in .mid files taps (note 104) are shared by all difficulties, so easy and medium get forced strums there.',
    };

const DIFFS: Difficulty[] = ['expert', 'hard', 'medium', 'easy'];
const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);

let cfg: Awaited<ReturnType<ForgeApi['config']>>;
let items: SongItem[] = [];
const selected = new Set<string>();
const results = new Map<string, ForgeResult>();
let onlyTodo = true;
let busy: null | { phase: string; done: number; total: number } = null;
let message = '';
let lastOut: string | null = null;

const todo = (i: SongItem) => !i.error && i.plan.some((p) => p.missing.length > 0);

function levelsHtml(i: SongItem): string {
  if (i.error) return `<span class="err">${esc(i.error === 'noChart' ? T.noChart : i.error)}</span>`;
  const done = results.get(i.rel);
  return i.plan
    .map((p) => {
      const chips = DIFFS.map((d) => {
        const gen = done?.generated.some((g) => g.instrument === p.instrument && g.difficulty === d);
        const cls = p.present.includes(d) ? 'on' : gen ? 'on new' : p.missing.includes(d) ? 'miss' : 'off';
        return `<span class="chip ${cls}" title="${esc(T.diffLong[d])}">${T.diff[d]}</span>`;
      }).join('');
      return `<span class="inst"><b>${esc(T.inst[p.instrument])}</b>${chips}</span>`;
    })
    .join('');
}

function statusHtml(i: SongItem): string {
  const r = results.get(i.rel);
  if (!r) return '';
  if (r.error) return `<span class="err">${esc(r.error)}</span>`;
  if (!r.generated.length) return `<span class="dim">${T.nothing}</span>`;
  const by = new Map<Instrument, string[]>();
  for (const g of r.generated) by.set(g.instrument, [...(by.get(g.instrument) ?? []), T.diff[g.difficulty]]);
  return `<span class="ok">✔ ${T.added} ${[...by].map(([k, v]) => `${esc(T.inst[k])} ${v.join(' ')}`).join(', ')}</span>`;
}

function render(): void {
  const shown = items.filter((i) => !onlyTodo || todo(i) || results.has(i.rel));
  const nTodo = items.filter(todo).length;
  const nErr = items.filter((i) => i.error).length;
  const chosen = items.filter((i) => selected.has(i.rel) && todo(i));
  const pct = busy ? Math.round((busy.done / Math.max(1, busy.total)) * 100) : 0;
  document.getElementById('app')!.innerHTML = `
  <header>
    <div class="brand"><span class="logo">UH</span><div><h1>Ultra Hero <em>Chart Forge</em></h1><p>${esc(T.sub)}</p></div></div>
    <span class="ver">v${esc(cfg.version)}</span>
  </header>
  <section class="card row">
    <label>${T.lib}</label>
    <div class="path ${cfg.root ? '' : 'empty'}">${esc(cfg.root ?? T.drop)}</div>
    <button data-a="pick-root">${T.pick}</button>
    <button data-a="rescan" ${cfg.root && !busy ? '' : 'disabled'}>${T.rescan}</button>
  </section>
  ${
    busy
      ? `<section class="card progress"><div class="bar"><i style="width:${pct}%"></i></div><span>${busy.phase === 'scan' ? T.scanning : T.working} ${busy.done} / ${busy.total}</span></section>`
      : ''
  }
  ${
    items.length
      ? `<section class="card stats">
      <span><b>${items.length}</b> ${T.songs}</span>
      <span class="todo"><b>${nTodo}</b> ${T.toDo}</span>
      <span><b>${items.length - nTodo - nErr}</b> ${T.complete}</span>
      ${nErr ? `<span class="err"><b>${nErr}</b> ${T.errors}</span>` : ''}
      <label class="check"><input type="checkbox" data-a="only" ${onlyTodo ? 'checked' : ''}> ${T.onlyTodo}</label>
      <button class="link" data-a="all">${T.all}</button><button class="link" data-a="none">${T.none}</button>
    </section>
    <section class="card table">
      <div class="thead"><span></span><span>${T.song}</span><span>${T.kind}</span><span>${T.levels}</span><span>${T.status}</span></div>
      <div class="tbody">${shown
        .map(
          (i) => `<div class="tr ${todo(i) ? '' : 'dimrow'}" data-rel="${esc(i.rel)}">
          <span>${todo(i) ? `<input type="checkbox" data-a="sel" ${selected.has(i.rel) ? 'checked' : ''}>` : ''}</span>
          <span class="title" title="${esc(i.rel)}"><b>${esc(i.title)}</b><small>${esc(i.artist)}</small></span>
          <span class="kind">${i.kind === 'sng' ? '.sng' : T.folder}<small>${esc(i.chart ?? '')}</small></span>
          <span class="levels">${levelsHtml(i)}</span>
          <span class="status">${statusHtml(i)}</span></div>`,
        )
        .join('')}</div>
    </section>
    <section class="card out">
      <label>${T.out}</label>
      <div class="opts">
        <label class="radio"><input type="radio" name="mode" value="copy" data-a="mode" ${cfg.mode === 'copy' ? 'checked' : ''}> ${T.copy}</label>
        <div class="sub ${cfg.mode === 'copy' ? '' : 'off'}">
          <div class="row"><div class="path ${cfg.outDir ? '' : 'empty'}">${esc(cfg.outDir ?? T.pickOut)}</div><button data-a="pick-out">${T.pick}</button></div>
          <small>${T.copyNote}</small>
        </div>
        <label class="radio"><input type="radio" name="mode" value="replace" data-a="mode" ${cfg.mode === 'replace' ? 'checked' : ''}> ${T.replace}</label>
        <div class="sub ${cfg.mode === 'replace' ? '' : 'off'}"><label class="check"><input type="checkbox" data-a="backup" ${cfg.backup ? 'checked' : ''}> ${T.backup}</label></div>
      </div>
      <div class="go">
        <button class="primary" data-a="run" ${chosen.length && !busy ? '' : 'disabled'}>${T.runN(chosen.length)}</button>
        ${message ? `<span class="msg">${esc(message)}</span>` : ''}
        ${lastOut && !busy ? `<button class="link" data-a="open-out">${T.openOut}</button>` : ''}
      </div>
      <small class="note">${T.tapNote}</small>
    </section>`
      : ''
  }`;
}

async function scan(root: string): Promise<void> {
  cfg.root = root;
  await api.setConfig({ root });
  items = [];
  results.clear();
  message = '';
  busy = { phase: 'scan', done: 0, total: 0 };
  render();
  try {
    items = await api.scan(root);
    selected.clear();
    for (const i of items) if (todo(i)) selected.add(i.rel);
  } catch (e) {
    message = (e as Error).message;
  }
  busy = null;
  render();
}

async function run(): Promise<void> {
  const rels = items.filter((i) => selected.has(i.rel) && todo(i)).map((i) => i.rel);
  if (!rels.length || !cfg.root) return;
  if (cfg.mode === 'copy' && !cfg.outDir) {
    message = T.errNoOut;
    return render();
  }
  if (cfg.mode === 'replace' && !confirm(T.confirmReplace(rels.length))) return;
  message = '';
  busy = { phase: 'forge', done: 0, total: rels.length };
  render();
  try {
    const res = await api.forge({ root: cfg.root, rels, mode: cfg.mode, outDir: cfg.outDir, backup: cfg.backup });
    const ok = res.filter((r) => !r.error && r.generated.length).length;
    message = T.done(ok, res.filter((r) => r.error).length);
    lastOut = cfg.mode === 'copy' ? cfg.outDir : cfg.root;
    // Stan biblioteki po zapisie: przy podmianie utwory są już kompletne.
    for (const r of res) {
      const i = items.find((x) => x.rel === r.rel);
      if (i && !r.error && cfg.mode === 'replace') for (const p of i.plan) p.missing = p.missing.filter((d) => !r.generated.some((g) => g.instrument === p.instrument && g.difficulty === d));
      if (!r.error) selected.delete(r.rel);
    }
  } catch (e) {
    const m = (e as Error).message;
    message = /outInsideRoot/.test(m) ? T.errOutInside : /noOutDir/.test(m) ? T.errNoOut : m;
  }
  busy = null;
  render();
}

api.onProgress((p) => {
  busy = { phase: p.phase, done: p.done, total: p.total };
  if (p.result) results.set(p.result.rel, p.result);
  render();
});

document.addEventListener('click', async (e) => {
  const el = (e.target as HTMLElement).closest('[data-a]') as HTMLElement | null;
  if (!el) return;
  const a = el.dataset.a;
  if (a === 'pick-root') {
    const p = await api.pickFolder(T.pickLib);
    if (p) await scan(p);
  } else if (a === 'rescan' && cfg.root) await scan(cfg.root);
  else if (a === 'pick-out') {
    const p = await api.pickFolder(T.pickOut);
    if (p) {
      cfg.outDir = p;
      await api.setConfig({ outDir: p });
      message = '';
      render();
    }
  } else if (a === 'all') {
    for (const i of items) if (todo(i)) selected.add(i.rel);
    render();
  } else if (a === 'none') {
    selected.clear();
    render();
  } else if (a === 'run') await run();
  else if (a === 'open-out' && lastOut) await api.openPath(lastOut);
});

document.addEventListener('change', async (e) => {
  const el = e.target as HTMLInputElement;
  const a = el.dataset.a;
  if (a === 'only') onlyTodo = el.checked;
  else if (a === 'sel') {
    const rel = el.closest<HTMLElement>('[data-rel]')!.dataset.rel!;
    if (el.checked) selected.add(rel);
    else selected.delete(rel);
  } else if (a === 'mode') {
    cfg.mode = el.value as 'copy' | 'replace';
    await api.setConfig({ mode: cfg.mode });
  } else if (a === 'backup') {
    cfg.backup = el.checked;
    await api.setConfig({ backup: cfg.backup });
  }
  render();
});

// Przeciągnięcie folderu na okno.
document.addEventListener('dragover', (e) => e.preventDefault());
document.addEventListener('drop', async (e) => {
  e.preventDefault();
  const f = e.dataTransfer?.files[0];
  if (!f || busy) return;
  const p = api.pathForFile(f);
  if (p) await scan(p);
});

cfg = await api.config();
render();
if (cfg.root) void scan(cfg.root);
