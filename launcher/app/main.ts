// Okno launchera. SPDX-License-Identifier: GPL-3.0-or-later
import '@fontsource/exo-2/latin-400.css';
import '@fontsource/exo-2/latin-ext-400.css';
import '@fontsource/exo-2/latin-700.css';
import '@fontsource/exo-2/latin-ext-700.css';
import './style.css';
import logo from '../../assets/ui/neon.webp';
import { translate, type Key, type Lang } from './text';
import { limits, MIN_LIMIT } from '../../src/render/pace';
import { PRESETS, qualityOf, sceneFor, settled, type Graphics, type Level, type Quality } from '../../src/render/quality';

interface Display extends Graphics { quality: Quality; tested: Level | ''; sceneDetail: 'auto' | 'full' | 'medium' | 'low'; frameLimit: number; showFps: boolean; fpsPlace: string }
const DISPLAY: Display = { sceneDetail: 'auto', frameLimit: 0, showFps: false, fpsPlace: 'track', ...PRESETS.high, quality: 'auto', tested: '' };

interface Config { fullscreen: boolean; server: string | null; play: 'server' | 'local'; scene: 'profile' | '3d' | 'still'; display?: Partial<Display> }
interface Server { url: string; name: string; play: 'server' | 'local'; ok: boolean | null; version?: string | null; fits?: boolean | null }
interface State {
  hz: number;
  version: string; language: Lang | null; games: { version: string; size: number }[]; gamesDir: string | null; links: { desktop: boolean; menu: boolean; ask: boolean }; current: string | null;
  offer: { version: string; size: number; page: string | null; beside: boolean } | null;
  blocked: string | null; launcher: { version: string; size: number | null } | null; checking: boolean; checkError: 'network' | 'limit' | null;
  progress: number | null; task: 'game' | 'launcher' | null; error: 'network' | 'damaged' | 'space' | 'start' | 'swap' | null; game: 'starting' | 'running' | null;
  servers: Server[]; config: Config; songs: { dir: string; missing: boolean }[];
}
interface Bridge {
  state(): Promise<State>; onState(cb: (s: State) => void): void; check(): Promise<void>; play(server: string | null): Promise<void>;
  update(): Promise<void>; updateLauncher(): Promise<void>; cancel(): Promise<void>; set(values: Record<string, string | boolean | number>): Promise<void>;
  addServer(url: string, name: string): Promise<{ ok: boolean; answers?: boolean; error?: 'bad-url' | 'known' | 'full' | 'game' }>;
  setServer(url: string, values: { name?: string; play?: string } | null): Promise<void>; songs(drop?: number): Promise<void>;
  version(v: string): Promise<void>; remove(v: string): Promise<void>; shortcut(where: string, on: boolean): Promise<void>; asked(): Promise<void>; language(l: Lang): Promise<void>; page(which: 'launcher' | 'offer' | 'repo'): Promise<void>; quit(): void;
}
const bridge = (window as unknown as { launcher: Bridge }).launcher;
const root = document.querySelector<HTMLElement>('#app')!;
let state = await bridge.state();
let options = false;
const TABS = ['servers', 'picture', 'songs', 'program'] as const;
type Tab = (typeof TABS)[number];
let tab: Tab = 'servers';
/** Rozwinięte szczegóły sceny w GRAFICE. */
let more = false;
/** Tekst w trakcie pisania: pole → treść (okno rysuje się od nowa przy każdej zmianie stanu). */
let draft: Record<string, string> = {};
/** Skróty zaznaczone w pytaniu przy pierwszym uruchomieniu i wersja albo serwer, których usunięcie trzeba potwierdzić. */
const wanted = { desktop: true, menu: true };
let sure: string | null = null;
let note: { text: Key; bad: boolean } | null = null;

const lang = (): Lang => state.language ?? (navigator.language.startsWith('pl') ? 'pl' : 'en');
const t = (key: Key, values?: Record<string, string | number>) => translate(lang(), key, values);
const esc = (s: string) => s.replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`);
const button = (act: string, text: string, cls = '', off = false) => `<button data-act="${act}" class="${cls}"${off ? ' disabled' : ''}>${text}</button>`;

const host = (s: Server) => new URL(s.url).host;
function serverLine(s: Server): string {
  const now = s.ok === null ? t('srvWait') : !s.ok ? t('srvDown') : t(s.fits === false && s.play === 'local' ? 'srvOther' : 'srvFits', { v: s.version ?? '?' });
  return `<i class="dot ${s.ok === null ? '' : s.ok ? 'ok' : 'bad'}"></i>${esc(host(s))} · ${esc(now)}`;
}

/** Przyciski startu: po jednym na serwer i granie lokalne. Wyróżniony jest serwer użyty ostatnio. */
function starts(): string {
  const { servers } = state;
  if (!servers.length) return button('local', t('play'), 'main');
  const last = state.config.server ?? servers[0].url, n = servers.length + 1;
  const title = (s: Server) => esc(s.name || (servers.length === 1 ? t('playServer') : host(s)));
  return `<div class="starts" style="--cols:${n === 3 || n > 4 ? 3 : 2}">${servers.map((s, i) => button(`play:${i}`, `${title(s)}<small>${serverLine(s)}</small>`, s.url === last ? 'main' : 'main second')).join('')}${button('local', `${t('playLocal')}<small>${t('playLocalSub')}</small>`, 'main second')}</div>`;
}

function news(): string {
  if (!state.launcher && !state.blocked) return '';
  const text = state.blocked ? t('blocked', { v: state.blocked }) : t('newLauncher', { v: state.launcher!.version });
  const { launcher } = state, busy = state.progress !== null || !!state.game;
  return `<p class="news">${text} ${launcher?.size ? `${button('launcher', `${t('updateLauncher')} · ${t('size', { n: Math.round(launcher.size / 1e6) })}`, '', busy)} ${button('page:launcher', t('notes'), 'link')}` : button('page:launcher', t('get'), 'link')}</p>`;
}

function versionBox(): string {
  const { offer } = state;
  const newest = !offer && !state.checking && !state.checkError && !!state.current && state.current === state.games[0]?.version;
  const status = state.checking ? t('checking')
    : offer ? `<b>${t(offer.beside && !state.current ? 'readyVersion' : 'available', { v: offer.version })}</b> · ${offer.beside ? t('beside') : t('size', { n: Math.round(offer.size / 1e6) })}${offer.page ? ` · ${button('page:offer', t('notes'), 'link')}` : ''}`
      : `${state.checkError ? t(state.checkError === 'limit' ? 'limit' : 'offline') : !state.current ? t('nothing') : newest ? '' : t('older', { v: state.games[0].version })} ${button('check', t('again'), 'link')}`;
  return `<section class="version"><div>${state.current ? `${t('installed')} <strong>${state.current}</strong>${newest ? ` (${t('upToDate')})` : ''}` : `<strong>${t(offer?.beside ? 'ready' : 'none')}</strong>`}</div><div class="status">${status}</div></section>`;
}

function actions(): string {
  if (state.progress !== null) {
    const p = Math.floor(state.progress * 100);
    return `<div class="load"><span>${state.progress >= 1 ? t('checkingPack') : t(state.task === 'launcher' ? 'getLauncher' : state.offer?.beside ? 'installing' : 'downloading', { v: (state.task === 'launcher' ? state.launcher : state.offer)?.version ?? '', p })}</span><progress max="1" value="${state.progress}"></progress>${button('cancel', t('cancel'))}</div>`;
  }
  if (state.game) return `<div class="load"><span>${t('starting')}</span><progress></progress></div>`;
  if (!state.current) return `<div class="play">${button('update', t(state.offer?.beside ? 'install' : 'download'), 'main', !state.offer)}</div>`;
  const update = state.offer ? button('update', `${t('update')} · ${state.offer.version}`, 'update') : '';
  return `<div class="play">${update}${starts()}</div>`;
}

const errors: Record<NonNullable<State['error']>, Key> = { network: 'errNetwork', damaged: 'errDamaged', space: 'errSpace', start: 'errStart', swap: 'errSwap' };

/** Pytanie przy pierwszym uruchomieniu (autor 2026-12-23: bez instalatora). */
function askLinks(): string {
  if (!state.links.ask || state.game || state.progress !== null) return '';
  const box = (where: 'desktop' | 'menu') => `<button data-act="want:${where}" role="checkbox" aria-checked="${wanted[where]}" class="check"><i></i>${t(where)}</button>`;
  return `<section class="ask"><b>${t('askLinks')}</b>${box('desktop')}${box('menu')}${button('links', t('add'), 'strong', !wanted.desktop && !wanted.menu)}${button('nolinks', t('later'))}<small>${t('laterSub')}</small></section>`;
}

function home(): string {
  return `<img class="logo" src="${logo}" alt="Ultra Hero" />${versionBox()}${actions()}
    ${state.error ? `<p class="error" role="alert">${t(errors[state.error])}</p>` : ''}${news()}${askLinks()}
    <footer>${button('options', t('settings'), '', !!state.game || state.progress !== null)}<span class="about">Ultra Hero Launcher ${esc(state.version)} · Open Source (GPL-3.0)<br>created by Michał Kątnik · ${button('page:repo', 'github.com/rideee/UltraHero', 'link')}</span>${button('quit', t('quit'))}</footer>`;
}

/** Koniec ścieżki mówi więcej niż początek. */
const tail = (dir: string) => (dir.length > 36 ? `…${dir.slice(-35).replace(/^[^\\/]*(?=[\\/])/, '')}` : dir);
const pick = (key: string, now: string, list: [string, string][]) =>
  `<div class="pick" role="group">${list.map(([v, text]) => `<button data-act="${key}:${v}" aria-pressed="${v === now}">${text}</button>`).join('')}</div>`;
const row = (label: Key, control: string, sub: Key | '' = '', values?: Record<string, string>) => `<div class="row"><div><b>${t(label)}</b>${sub ? `<small>${t(sub, values)}</small>` : ''}</div>${control}</div>`;

const version = (g: { version: string; size: number }) =>
  `<div><b>${g.version}</b><span>${g.size ? t('size', { n: Math.round(g.size / 1e6) }) : ''}</span>${g.version === state.current ? `<em>${t('used')}</em>` : button(`version:${g.version}`, t('use'))}${button(`remove:${g.version}`, t(sure === g.version ? 'sure' : 'remove'), sure === g.version ? 'danger' : '')}</div>`;

const PLACES: [string, Key][] = [['track', 'atTrack'], ['tl', 'atTl'], ['top', 'atTop'], ['tr', 'atTr'], ['bl', 'atBl'], ['bottom', 'atBottom'], ['br', 'atBr']];

/** Zapis sprzed 0.5.72 nie ma jakości: kto wybrał obraz albo nuty 2D, ma własną (jak w `src/main.ts`). */
function display(): Display {
  const { display: saved, scene } = state.config;
  return settled({ ...DISPLAY, ...(saved?.models3D === false || scene === 'still' ? { quality: 'own' as const } : {}), ...saved }, scene);
}

const GRAPHICS = Object.keys(PRESETS.high);
/** Zmiana jednej opcji obrazu albo całego poziomu; poziom ustawia też tło. */
function change(key: string, value: string | boolean | number): void {
  const d = display(), { scene } = state.config;
  if (key === 'quality') {
    const level = value === 'auto' ? 'high' : (value as Level);
    void bridge.set({ ...PRESETS[level], scene: sceneFor(level, scene), quality: value, tested: '' });
  } else if (key === 'scene' || GRAPHICS.includes(key)) {
    const next = { ...d, scene, [key]: value } as Display & { scene: Config['scene'] };
    void bridge.set({ [key]: value, quality: qualityOf(next, next.scene) });
  } else void bridge.set({ [key]: value });
}

/** Obraz na tym komputerze: to samo, co w ustawieniach gry. */
function picture(): string {
  const d = display();
  const limit = d.frameLimit < state.hz ? d.frameLimit : 0;
  const onOff: [string, string][] = [['true', t('on')], ['false', t('off')]];
  const levels: [string, string][] = [['auto', d.quality === 'auto' && d.tested ? t('autoNow', { level: t(d.tested) }) : t('auto')], ['high', t('high')], ['medium', t('medium')], ['low', t('low')], ...(d.quality === 'own' ? [['own', t('own')] as [string, string]] : [])];
  const yesNo: [string, string][] = [['true', t('yes')], ['false', t('no')]];
  const stage = state.config.scene === 'still' ? '' : `
    ${row('crowd', pick('set:crowd', d.crowd, [['full', t('crowdFull')], ['half', t('crowdHalf')], ['front', t('crowdFront')], ['none', t('crowdNone')]]))}
    ${row('dancers', pick('set:dancers', String(d.dancers), yesNo))}
    ${row('backShots', pick('set:backShots', String(d.backShots), yesNo), 'backShotsSub')}
    ${row('lights', pick('set:stageLights', d.stageLights, [['all', t('lightsAll')], ['few', t('lightsFew')]]))}
    ${row('smooth', pick('set:smoothing', String(d.smoothing), [['4', '×4'], ['2', '×2'], ['0', t('off')]]), 'smoothSub')}`;
  return `${row('quality', pick('set:quality', d.quality, levels), 'qualitySub')}
    ${row('scene', pick('set:scene', state.config.scene, [['profile', t('sceneProfile')], ['3d', t('scene3d')], ['still', t('sceneStill')]]), 'sceneSub')}
    ${row('full', pick('set:fullscreen', String(state.config.fullscreen), onOff))}
    ${row('limitFps', `<div class="limit">${pick('set:frameLimit', String(limit), limits(state.hz).map((v) => [String(v), v ? String(v) : t('monitor', { hz: state.hz })]))}<input name="limit" type="number" min="${MIN_LIMIT}" max="1000" aria-label="${t('ownLimit')}" value="${limit || ''}" placeholder="FPS" /></div>`, 'limitSub')}
    ${row('counter', `<div class="limit">${d.showFps ? `<select name="place" aria-label="${t('place')}">${PLACES.map(([v, key]) => `<option value="${v}"${v === d.fpsPlace ? ' selected' : ''}>${t(key)}</option>`).join('')}</select>` : ''}${pick('set:showFps', String(d.showFps), onOff)}</div>`, 'counterSub')}
    <button data-act="more" class="more" aria-expanded="${more}">${t('more')}</button>
    ${more ? `${stage}
    ${row('detail', pick('set:sceneDetail', d.sceneDetail, [['auto', t('auto')], ['full', t('sharp')], ['medium', t('medium')], ['low', t('low')]]), 'detailSub')}
    ${row('notes3d', pick('set:models3D', String(d.models3D), [['true', '3D'], ['false', '2D']]), 'notes3dSub')}` : ''}`;
}

const text = (name: string, value: string, label: Key, hint = '') =>
  `<input name="${esc(name)}" aria-label="${t(label)}" placeholder="${hint}" value="${esc(draft[name] ?? value)}" spellcheck="false" autocomplete="off" />`;

function serverCard(s: Server, i: number): string {
  const ask = sure === `server:${s.url}`;
  return `<div class="card"><div class="cardtop">${text(`rename:${s.url}`, s.name, 'srvName', t('srvName'))}<span>${serverLine(s)}</span>${button(`unserver:${i}`, t(ask ? 'sure' : 'remove'), ask ? 'danger' : '')}</div>
    ${row('from', pick(`from:${i}`, s.play, [['local', t('fromLocal')], ['server', t('fromServer')]]), s.play === 'local' ? 'fromLocalSub' : 'fromServerSub')}</div>`;
}

const serversTab = () => `<p class="lead">${t(state.servers.length ? 'serversSub' : 'serversNone')}</p>${state.servers.map(serverCard).join('')}
    <form class="address"><b>${t('srvAdd')}</b>${text('address', '', 'server', t('serverHint'))}${text('name', '', 'srvName', t('srvNameHint'))}<button class="strong">${t('add')}</button></form>
    ${note ? `<p class="${note.bad ? 'error' : 'good'}" role="status">${t(note.text)}</p>` : ''}`;

const songsTab = () => row('songs', `<div class="folders">${state.songs.map((s, i) => `<div><span title="${esc(s.dir)}">${esc(tail(s.dir))}${s.missing ? `<em>${t('songsMissing')}</em>` : ''}</span>${button(`unsongs:${i}`, t('remove'))}</div>`).join('')}${button('songs', t('songsAdd'))}</div>`, 'songsSub') + row('forge', button('page:forge', t('forgeGet')), 'forgeSub');

const programTab = () => `${state.games.length ? row('version', `<div class="versions">${state.games.map(version).join('')}</div>`, 'versionSub', { dir: esc(state.gamesDir ?? '') }) : ''}
    ${row('links', `<div class="links">${(['desktop', 'menu'] as const).map((w) => `<button data-act="shortcut:${w}" role="checkbox" aria-checked="${state.links[w]}" class="check"><i></i>${t(w)}</button>`).join('')}</div>`, 'linksSub')}
    ${row('lang', pick('lang', lang(), [['pl', 'Polski'], ['en', 'English']]))}`;

const TAB_NAMES: Record<Tab, Key> = { servers: 'tabServers', picture: 'tabPicture', songs: 'tabSongs', program: 'tabProgram' };
function settings(): string {
  const body = { servers: serversTab, picture, songs: songsTab, program: programTab }[tab]();
  return `<nav class="tabs" role="tablist">${TABS.map((id) => `<button data-act="tab:${id}" role="tab" aria-selected="${id === tab}">${t(TAB_NAMES[id])}</button>`).join('')}</nav>
    <section class="options" role="tabpanel">${body}</section>
    <footer>${button('home', t('back'), 'strong')}<span>${t('computerSub')}</span></footer>`;
}

function render(): void {
  // Rysowanie od nowa nie może zabrać fokusu z klawiatury ani tekstu z pola adresu.
  const active = document.activeElement as HTMLElement | null;
  const act = active?.dataset.act, name = active?.getAttribute('name');
  const input = active instanceof HTMLInputElement && active.type === 'text' ? [active.selectionStart, active.selectionEnd] : null;
  const top = root.querySelector('.options')?.scrollTop ?? 0;
  document.documentElement.lang = lang();
  root.className = options ? 'is-options' : `is-home${state.servers.length > 2 ? ' many' : ''}`;
  root.innerHTML = options ? settings() : home();
  const list = root.querySelector('.options');
  if (list) list.scrollTop = top;
  const field = input && root.querySelector<HTMLInputElement>(`input[name="${name}"]`);
  if (field) {
    field.focus();
    field.setSelectionRange(input[0], input[1]);
  } else (act ? root.querySelector<HTMLElement>(`[data-act="${act}"]`) : name ? root.querySelector<HTMLElement>(`[name="${name}"]`) : null)?.focus();
}

async function addServer(): Promise<void> {
  const r = await bridge.addServer(draft.address ?? '', draft.name ?? '');
  const why = { 'bad-url': 'badUrl', known: 'srvKnown', full: 'srvFull', game: 'busy' } as const;
  note = r.ok ? { text: r.answers ? 'srvAdded' : 'srvAddedDown', bad: !r.answers } : { text: why[r.error ?? 'bad-url'], bad: true };
  if (r.ok) delete draft.address, delete draft.name;
  render();
}
/** Wejście do ustawień, wyjście i zmiana zakładki zaczynają od czystych pól. */
function show(on: boolean, next: Tab = tab): void {
  options = on;
  tab = next;
  draft = {};
  note = sure = null;
  render();
  const list = root.querySelector('.options');
  if (list) list.scrollTop = 0;
}

root.addEventListener('input', (e) => {
  const el = e.target as HTMLInputElement;
  if (el.type === 'text') draft[el.name] = el.value;
});
root.addEventListener('change', (e) => {
  const el = e.target as HTMLInputElement | HTMLSelectElement;
  if (el.name.startsWith('rename:')) {
    delete draft[el.name];
    void bridge.setServer(el.name.slice(7), { name: el.value });
  }
  if (el.name === 'place') change('fpsPlace', el.value);
  if (el.name === 'limit') change('frameLimit', el.value ? Math.min(1000, Math.max(MIN_LIMIT, Math.round(Number(el.value)))) : 0);
});
root.addEventListener('submit', (e) => {
  e.preventDefault();
  void addServer();
});
root.addEventListener('click', (e) => {
  const el = (e.target as HTMLElement).closest<HTMLButtonElement>('[data-act]');
  if (!el || el.disabled) return;
  const [act, a = '', b = ''] = el.dataset.act!.split(':');
  const asked = sure;
  sure = null;
  if (act === 'play') void bridge.play(state.servers[Number(a)].url);
  else if (act === 'local') void bridge.play(null);
  else if (act === 'tab') show(true, a as Tab);
  else if (act === 'more') {
    more = !more;
    render();
  } else if (act === 'from') void bridge.setServer(state.servers[Number(a)].url, { play: b });
  else if (act === 'update') void bridge.update();
  else if (act === 'launcher') void bridge.updateLauncher();
  else if (act === 'cancel') void bridge.cancel();
  else if (act === 'check') void bridge.check();
  else if (act === 'page') void bridge.page(a as 'launcher' | 'offer' | 'repo');
  else if (act === 'set') void change(a, b === 'true' || b === 'false' ? b === 'true' : a === 'frameLimit' || a === 'smoothing' ? Number(b) : b);
  else if (act === 'version') void bridge.version(a);
  else if (act === 'remove') {
    if (asked === a) void bridge.remove(a);
    else {
      sure = a;
      render();
    }
  } else if (act === 'shortcut') void bridge.shortcut(a, el.getAttribute('aria-checked') !== 'true');
  else if (act === 'want') {
    wanted[a as 'desktop' | 'menu'] = !wanted[a as 'desktop' | 'menu'];
    render();
  } else if (act === 'links') {
    for (const where of ['desktop', 'menu'] as const) if (wanted[where]) void bridge.shortcut(where, true);
    void bridge.asked();
  } else if (act === 'nolinks') void bridge.asked();
  else if (act === 'lang') void bridge.language(a as Lang);
  else if (act === 'songs') void bridge.songs();
  else if (act === 'unsongs') void bridge.songs(Number(a));
  else if (act === 'unserver') {
    const { url } = state.servers[Number(a)];
    if (asked === `server:${url}`) void bridge.setServer(url, null);
    else {
      sure = `server:${url}`;
      render();
    }
  }
  else if (act === 'quit') bridge.quit();
  else if (act === 'options' || act === 'home') show(act === 'options');
});
addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && options) show(false);
});
bridge.onState((s) => {
  state = s;
  render();
});
render();
root.querySelector<HTMLElement>('.main')?.focus();
