// Ultra Hero Chart Forge: okno aplikacji (autor 2026-12-16).
// SPDX-License-Identifier: GPL-3.0-or-later
import '@fontsource/exo-2/400.css';
import '@fontsource/exo-2/700.css';
import './style.css';
import type { Difficulty, Instrument } from '../../src/formats/model';
import type { DiffInfo, ForgeResult, SongItem } from '../core/library';
import logo from '../../assets/ui/neon.webp';

interface ForgeApi {
  config(): Promise<{ root: string | null; outDir: string | null; mode: 'copy' | 'replace'; backup: boolean; version: string }>;
  setConfig(patch: Record<string, unknown>): Promise<void>;
  pickFolder(title: string): Promise<string | null>;
  openPath(p: string): Promise<string>;
  scan(root: string): Promise<{ items: SongItem[]; zips: number }>;
  forge(o: { root: string; jobs: { rel: string; values?: Record<string, number> }[]; mode: 'copy' | 'replace'; outDir: string | null; backup: boolean }): Promise<ForgeResult[]>;
  onProgress(fn: (p: { phase: 'scan' | 'forge'; done: number; total: number; result?: ForgeResult }) => void): void;
  pathForFile(f: File): string;
}
const api = (window as unknown as { forge: ForgeApi }).forge;

const PL = navigator.language.toLowerCase().startsWith('pl');
/** Polska odmiana: 1 utwór, 2–4 utwory, 5+ utworów. */
const plural = (n: number, one: string, few: string, many: string) => (n === 1 ? one : n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 12 || n % 100 > 14) ? few : many);
const T = PL
  ? {
      sub: 'Poprawia pliki utworów w Twojej bibliotece, żeby były pełne w każdej grze.',
      tabs: { levels: 'POZIOMY', diffs: 'TRUDNOŚĆ', length: 'DŁUGOŚĆ' },
      about: {
        levels: 'Dopisuje do chartów brakujące łatwiejsze poziomy, tak samo jak robi to gra Ultra Hero.',
        diffs: 'Uzupełnia ocenę trudności 0–6 każdego instrumentu, liczoną z nut tak samo jak w grze Ultra Hero.',
        length: 'Poprawia zapisany czas trwania utworu według długości nagrania.',
      },
      colDiffs: 'Trudność: w pliku → po zapisie',
      colLength: 'W pliku',
      colAudio: 'Nagranie',
      colNotes: 'Ostatnia nuta',
      colNew: 'Po zapisie',
      over: 'Zastąp też istniejące oceny',
      filters: { todo: 'Do poprawy', far: 'Różnica 2 i więcej', all: 'Wszystkie' },
      fixN: (n: number) => `Popraw pliki (${n} ${plural(n, 'utwór', 'utwory', 'utworów')})`,
      saved: 'zapisano',
      band: 'Zespół',
      missing: 'brak',
      fromNotes: 'z nut',
      zips: (n: number) => `Pominięte archiwa ZIP: ${n}. Rozpakuj je, żeby program mógł je poprawić.`,
      checkErr: 'Kontrola po zapisie nie przeszła, plik zostaje bez zmian.',
      lib: 'Folder biblioteki',
      pick: 'Wybierz…',
      rescan: 'Skanuj ponownie',
      drop: 'Wybierz folder z utworami albo przeciągnij go na okno. Narzędzie czyta foldery z notes.mid / notes.chart i pliki .sng.',
      scanning: 'Skanowanie',
      songs: 'utworów',
      toDo: 'do poprawy',
      complete: 'w porządku',
      errors: 'z błędami',
      song: 'Utwór',
      kind: 'Rodzaj',
      levels: 'Poziomy (pełne = są, przerywane = zostaną wygenerowane)',
      status: 'Stan',
      out: 'Zapis',
      copy: 'Do nowego folderu',
      copyNote: 'Trafiają tam tylko zmienione utwory, w tym samym układzie folderów. Oryginały zostają nietknięte.',
      replace: 'Podmień oryginalne pliki',
      backup: 'Zostaw kopię oryginału (.bak)',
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
      sub: 'Repairs the song files in your library so that they are complete in every game.',
      tabs: { levels: 'LEVELS', diffs: 'DIFFICULTY', length: 'LENGTH' },
      about: {
        levels: 'Adds the missing easier levels to the charts, the same way the Ultra Hero game generates them.',
        diffs: 'Fills in the 0–6 difficulty rating of each instrument, worked out from the notes as in the Ultra Hero game.',
        length: 'Corrects the stored song length using the length of the recording.',
      },
      colDiffs: 'Difficulty: in the file → after saving',
      colLength: 'In the file',
      colAudio: 'Recording',
      colNotes: 'Last note',
      colNew: 'After saving',
      over: 'Replace existing ratings too',
      filters: { todo: 'To fix', far: 'Difference of 2 or more', all: 'All' },
      fixN: (n: number) => `Fix files (${n} song${n === 1 ? '' : 's'})`,
      saved: 'saved',
      band: 'Band',
      missing: 'none',
      fromNotes: 'from notes',
      zips: (n: number) => `ZIP archives skipped: ${n}. Unpack them to let the program fix them.`,
      checkErr: 'The check after writing failed, the file stays unchanged.',
      lib: 'Library folder',
      pick: 'Choose…',
      rescan: 'Rescan',
      drop: 'Choose a song folder or drop it on the window. The tool reads folders with notes.mid / notes.chart and .sng files.',
      scanning: 'Scanning',
      songs: 'songs',
      toDo: 'to fix',
      complete: 'fine',
      errors: 'with errors',
      song: 'Song',
      kind: 'Type',
      levels: 'Difficulties (solid = present, dashed = will be generated)',
      status: 'Status',
      out: 'Output',
      copy: 'To a new folder',
      copyNote: 'Only changed songs are written there, keeping the folder layout. The originals stay untouched.',
      replace: 'Replace the original files',
      backup: 'Keep a copy of the original (.bak)',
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
const TABS = ['levels', 'diffs', 'length'] as const;
type Tab = (typeof TABS)[number];
type Filter = 'todo' | 'far' | 'all';
const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);
const clock = (ms: number) => {
  const s = Math.round(ms / 1000);
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
};

let cfg: Awaited<ReturnType<ForgeApi['config']>>;
let items: SongItem[] = [];
let zips = 0;
let tab: Tab = 'levels';
let filter: Filter = 'todo';
/** TRUDNOŚĆ: nadpisuje także oceny, które już są w pliku. */
let over = false;
/** Odznaczone: utwór w danej zakładce, a w TRUDNOŚCI także pojedyncze pole (`rel|pole`). */
const off: Record<Tab, Set<string>> = { levels: new Set(), diffs: new Set(), length: new Set() };
const results: Record<Tab, Map<string, ForgeResult>> = { levels: new Map(), diffs: new Map(), length: new Map() };
let busy: null | { phase: string; done: number; total: number } = null;
let message = '';
let lastOut: string | null = null;

/** Wpis długości jest zły: brak, inny niż nagranie o ponad 3 s albo (bez nagrania) krótszy niż nuty. */
function badLength(i: SongItem): boolean {
  const l = i.length;
  if (!l || !(l.best > 0)) return false;
  return !l.file || (l.audio !== null ? Math.abs(l.file - l.audio) > 3000 : l.file < l.notes - 1000 || l.file > l.best * 2 + 300e3);
}
const diffChange = (d: DiffInfo): boolean => d.file === null || (over && d.key !== 'diff_band' && Math.round(d.file) !== d.game);
const todoIn = (t: Tab, i: SongItem): boolean => !i.error && (t === 'levels' ? i.plan.some((p) => p.missing.length > 0) : t === 'diffs' ? i.diffs.some(diffChange) : badLength(i));
const todo = (i: SongItem) => todoIn(tab, i);
/** Pola do zapisania w bieżącej zakładce; puste = nic nie zaznaczono. */
function valuesOf(i: SongItem): Record<string, number> {
  if (tab === 'length') return { song_length: i.length!.best };
  return Object.fromEntries(i.diffs.filter((d) => diffChange(d) && !off.diffs.has(`${i.rel}|${d.key}`)).map((d) => [d.key, d.game]));
}
const picked = (i: SongItem): boolean => todo(i) && !off[tab].has(i.rel) && (tab === 'levels' || Object.keys(valuesOf(i)).length > 0);
const errText = (e: string) => (e === 'noChart' ? T.noChart : e === 'check' ? T.checkErr : e);

function levelsHtml(i: SongItem): string {
  const done = results.levels.get(i.rel);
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

const NAMES: Record<string, string> = { diff_guitar: T.inst.guitar, diff_guitar_coop: T.inst.coop, diff_bass: T.inst.bass, diff_rhythm: T.inst.rhythm, diff_keys: T.inst.keys, diff_band: T.band };
function diffsHtml(i: SongItem): string {
  return i.diffs
    .map((d) => {
      const old = d.file === null ? T.missing : String(Math.round(d.file));
      const far = d.file !== null && Math.abs(d.file - d.game) >= 2;
      if (!diffChange(d)) return `<span class="inst"><b>${esc(NAMES[d.key]!)}</b><span class="was${far ? ' far' : ''}" title="Ultra Hero: ${d.game}">${old}${far ? ` (${d.game})` : ''}</span></span>`;
      return `<label class="inst pickone"><input type="checkbox" data-a="field" data-key="${d.key}" ${off.diffs.has(`${i.rel}|${d.key}`) ? '' : 'checked'}><b>${esc(NAMES[d.key]!)}</b><span class="was">${old}</span>→<span class="now">${d.game}</span></label>`;
    })
    .join('');
}

function cells(i: SongItem): string {
  if (i.error) return `<span class="wide err">${esc(errText(i.error))}</span>`;
  if (tab === 'levels') return `<span class="levels wide">${levelsHtml(i)}</span>`;
  if (tab === 'diffs') return `<span class="levels wide">${diffsHtml(i)}</span>`;
  const l = i.length!;
  const time = (ms: number | null) => (ms ? clock(ms) : T.missing);
  return `<span class="${badLength(i) ? 'err' : ''}">${time(l.file)}</span><span>${time(l.audio)}</span><span>${clock(l.notes)}</span><span>${badLength(i) ? `<b class="now">${clock(l.best)}</b>${l.audio === null ? ` <small>${T.fromNotes}</small>` : ''}` : ''}</span>`;
}

function statusHtml(i: SongItem): string {
  const r = results[tab].get(i.rel);
  if (!r) return '';
  if (r.error) return `<span class="err">${esc(errText(r.error))}</span>`;
  if (tab !== 'levels') return `<span class="ok">✔ ${T.saved}</span>`;
  if (!r.generated.length) return `<span class="dim">${T.nothing}</span>`;
  const by = new Map<Instrument, string[]>();
  for (const g of r.generated) by.set(g.instrument, [...(by.get(g.instrument) ?? []), T.diff[g.difficulty]]);
  return `<span class="ok">✔ ${T.added} ${[...by].map(([k, v]) => `${esc(T.inst[k])} ${v.join(' ')}`).join(', ')}</span>`;
}

const far = (i: SongItem) => !i.error && (tab === 'diffs' ? i.diffs.some((d) => d.file !== null && Math.abs(d.file - d.game) >= 2) : false);
function shownItems(): SongItem[] {
  if (filter === 'all') return [...items].sort((a, b) => Number(todo(b)) - Number(todo(a)));
  if (filter === 'far' && tab === 'diffs') return items.filter(far);
  return items.filter((i) => todo(i) || results[tab].has(i.rel));
}

function render(): void {
  const scroll = document.querySelector('.tbody')?.scrollTop ?? 0;
  const nTodo = items.filter(todo).length;
  const nErr = items.filter((i) => i.error).length;
  const chosen = items.filter(picked).length;
  const head = tab === 'length' ? [T.colLength, T.colAudio, T.colNotes, T.colNew] : [tab === 'levels' ? T.levels : T.colDiffs];
  document.getElementById('app')!.innerHTML = `
  <header>
    <div class="brand"><img src="${logo}" alt="Ultra Hero"><div><h1>CHART FORGE</h1><p>${esc(T.sub)}</p></div></div>
    <span class="ver">${esc(cfg.version)}</span>
  </header>
  <section class="card row">
    <label>${T.lib}</label>
    <div class="path ${cfg.root ? '' : 'empty'}">${esc(cfg.root ?? T.drop)}</div>
    <button data-a="pick-root" ${busy ? 'disabled' : ''}>${T.pick}</button>
    <button data-a="rescan" ${cfg.root && !busy ? '' : 'disabled'}>${T.rescan}</button>
  </section>
  ${busy ? `<section class="card progress"><div class="bar"><i></i></div><span></span></section>` : ''}
  ${
    items.length
      ? `<nav>${TABS.map((x) => `<button data-a="tab" data-tab="${x}" aria-selected="${x === tab}">${T.tabs[x]}<small>${items.filter((i) => todoIn(x, i)).length}</small></button>`).join('')}<p>${esc(T.about[tab])}</p></nav>
    <section class="card stats">
      <span><b>${items.length}</b> ${T.songs}</span>
      <span class="todo"><b>${nTodo}</b> ${T.toDo}</span>
      <span><b>${items.length - nTodo - nErr}</b> ${T.complete}</span>
      ${nErr ? `<span class="err"><b>${nErr}</b> ${T.errors}</span>` : ''}
      <span class="tools">${tab === 'diffs' ? `<label class="check"><input type="checkbox" data-a="over" ${over ? 'checked' : ''}> ${T.over}</label>` : ''}
      <span class="seg">${(tab === 'diffs' ? (['todo', 'far', 'all'] as const) : (['todo', 'all'] as const)).map((f) => `<button data-a="filter" data-f="${f}" aria-pressed="${f === filter}">${T.filters[f]}</button>`).join('')}</span>
      <button class="link" data-a="all">${T.all}</button><button class="link" data-a="none">${T.none}</button></span>
    </section>
    <section class="card table t-${tab}">
      <div class="thead"><span></span><span>${T.song}</span><span>${T.kind}</span>${head.map((h) => `<span class="${tab === 'length' ? '' : 'wide'}">${h}</span>`).join('')}<span>${T.status}</span></div>
      <div class="tbody">${shownItems()
        .map(
          (i) => `<div class="tr ${todo(i) ? '' : 'dimrow'}" data-rel="${esc(i.rel)}">
          <span>${todo(i) ? `<input type="checkbox" data-a="sel" ${picked(i) ? 'checked' : ''}>` : ''}</span>
          <span class="title" title="${esc(i.rel)}"><b>${esc(i.title)}</b><small>${esc(i.artist)}</small></span>
          <span class="kind">${i.kind === 'sng' ? '.sng' : T.folder}<small>${esc(i.chart ?? '')}</small></span>
          ${cells(i)}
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
        <button class="primary" data-a="run" ${chosen && !busy ? '' : 'disabled'}>${tab === 'levels' ? T.runN(chosen) : T.fixN(chosen)}</button>
        ${message ? `<span class="msg">${esc(message)}</span>` : ''}
        ${lastOut && !busy ? `<button class="link" data-a="open-out">${T.openOut}</button>` : ''}
      </div>
      ${tab === 'levels' || zips ? `<small class="note">${[tab === 'levels' ? T.tapNote : '', zips ? T.zips(zips) : ''].filter(Boolean).join('<br>')}</small>` : ''}
    </section>`
      : message ? `<p class="err">${esc(message)}</p>` : ''
  }`;
  const body = document.querySelector('.tbody');
  if (body) body.scrollTop = scroll;
  progress();
}

/** Sam pasek: przy setkach utworów cała lista rysowana co krok zatrzymywała okno. */
function progress(): void {
  if (!busy) return;
  const bar = document.querySelector<HTMLElement>('.bar i');
  if (bar) bar.style.width = `${Math.round((busy.done / Math.max(1, busy.total)) * 100)}%`;
  const text = document.querySelector('.progress span');
  if (text) text.textContent = `${busy.phase === 'scan' ? T.scanning : T.working} ${busy.done} / ${busy.total}`;
}

async function scan(root: string): Promise<void> {
  cfg.root = root;
  await api.setConfig({ root });
  items = [];
  for (const t of TABS) results[t].clear(), off[t].clear();
  message = '';
  busy = { phase: 'scan', done: 0, total: 0 };
  render();
  try {
    ({ items, zips } = await api.scan(root));
  } catch (e) {
    message = (e as Error).message;
  }
  busy = null;
  render();
}

async function run(): Promise<void> {
  const jobs = items.filter(picked).map((i) => (tab === 'levels' ? { rel: i.rel } : { rel: i.rel, values: valuesOf(i) }));
  if (!jobs.length || !cfg.root) return;
  if (cfg.mode === 'copy' && !cfg.outDir) {
    message = T.errNoOut;
    return render();
  }
  if (cfg.mode === 'replace' && !confirm(T.confirmReplace(jobs.length))) return;
  message = '';
  busy = { phase: 'forge', done: 0, total: jobs.length };
  render();
  try {
    const res = await api.forge({ root: cfg.root, jobs, mode: cfg.mode, outDir: cfg.outDir, backup: cfg.backup });
    message = T.done(res.filter((r) => r.written).length, res.filter((r) => r.error).length);
    lastOut = cfg.mode === 'copy' ? cfg.outDir : cfg.root;
    for (const r of res) {
      const i = items.find((x) => x.rel === r.rel);
      if (!i || r.error) continue;
      off[tab].add(r.rel);
      // Po podmianie lista pokazuje to, co jest teraz w pliku.
      if (cfg.mode !== 'replace') continue;
      for (const p of i.plan) {
        const added = r.generated.filter((g) => g.instrument === p.instrument).map((g) => g.difficulty);
        p.missing = p.missing.filter((d) => !added.includes(d));
        p.present.push(...added);
      }
      for (const [k, v] of Object.entries(r.values ?? {})) {
        if (k === 'song_length') i.length!.file = v;
        const d = i.diffs.find((x) => x.key === k);
        if (d) d.file = v;
      }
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
  if (p.result) results[tab].set(p.result.rel, p.result);
  progress();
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
  } else if (a === 'tab' && !busy) {
    tab = el.dataset.tab as Tab;
    filter = 'todo';
    message = '';
    render();
  } else if (a === 'filter') {
    filter = el.dataset.f as Filter;
    render();
  } else if (a === 'all') {
    off[tab].clear();
    render();
  } else if (a === 'none') {
    for (const i of items) off[tab].add(i.rel);
    render();
  } else if (a === 'run') await run();
  else if (a === 'open-out' && lastOut) await api.openPath(lastOut);
});

document.addEventListener('change', async (e) => {
  const el = e.target as HTMLInputElement;
  const a = el.dataset.a;
  const rel = el.closest<HTMLElement>('[data-rel]')?.dataset.rel;
  if (a === 'over') over = el.checked;
  else if (a === 'sel' && rel) {
    off[tab][el.checked ? 'delete' : 'add'](rel);
    // Zaznaczenie całego utworu przywraca też odznaczone pola.
    if (el.checked) for (const k of [...off.diffs]) if (k.startsWith(`${rel}|`)) off.diffs.delete(k);
  } else if (a === 'field' && rel) off.diffs[el.checked ? 'delete' : 'add'](`${rel}|${el.dataset.key}`);
  else if (a === 'mode') {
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
