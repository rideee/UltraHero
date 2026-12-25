// Strona /admin (autor 2026-12-10): panel administratora w przeglądarce, poza grą. Hasło administratora
// serwera, potem zakładki: przegląd ze statystykami, dziennik z filtrami, profile, wyniki, biblioteka, kopia bazy.
// SPDX-License-Identifier: GPL-3.0-or-later

import { setLanguage, t as tGame, type TKey } from '../i18n';
import { lang, DIFF, INSTR, LOGO, MODE, VERSION, ago, api, date, dateTime, esc, header, num, pct, setLang, stars, tile, tr, playIconsWeb } from './common';
import { scanServerSongs } from '../library/serverScan';
import { SERIES, bindTips, columns, hbars } from './charts';
import { dayBars, type Stats } from './stats-shared';

interface AdminStats extends Stats {
  loginsPerDay: { day: string; n: number }[];
  failsPerDay: { day: string; n: number }[];
  failsWeek: number;
  sessions: { open: number; players: number };
  events: number;
  scoresStored: number;
  deletedProfiles: number;
  libraryIssues: number;
  server: { version: string; mode: string; uptime: number; songs: number; dbBytes: number };
}
interface LogEntry {
  what?: string;
  count?: number;
  t: number;
  type: string;
  nick?: string;
  nicks?: string[];
  title?: string;
  artist?: string;
  mode?: string;
  path?: string;
  message?: string;
  score?: number;
  difficulty?: string;
  name?: string;
  done?: number;
  total?: number;
  /** Kampania (0.4.52). */
  stage?: number;
  grade?: string;
  sponsor?: number;
  kind?: string;
  state?: string;
  uc?: number;
  ultcoins?: number;
  songs?: number;
  instrument?: string;
}
interface Page<T> {
  entries: T[];
  page: number;
  pages: number;
  total: number;
}
interface AdminProfile {
  id: string;
  nick: string;
  created: number;
  parts: number;
  lastSeen: number | null;
}
interface ScoreRow {
  id: number;
  score: number;
  stars: number;
  rank: string;
  accuracy: number;
  maxCombo: number;
  date: number;
  device?: 'keyboard' | 'gamepad' | 'guitar';
  strum?: boolean;
  mods?: string;
  nick: string;
  deleted: boolean;
  title: string;
  artist: string;
  instrument: string;
  difficulty: string;
}

type Tab = 'overview' | 'log' | 'profiles' | 'scores' | 'library' | 'backup';
const TOKEN_KEY = 'ultrahero.adminWebToken';
const root = document.getElementById('root')!;
let token = sessionStorage.getItem(TOKEN_KEY);
let tab: Tab = (location.hash.slice(1) as Tab) || 'overview';
let stats: AdminStats | null = null;
let profiles: AdminProfile[] = [];
let profileQuery = '';
const logF = { types: new Set<string>(), nick: '', q: '', from: '', to: '', page: 0 };
let logData: Page<LogEntry> | null = null;
const scoreF = { q: '', page: 0 };
let scoreData: Page<ScoreRow> | null = null;
let issues: { path: string; message: string; first: number; fix: 'zip' | 'trash' | null; what: 'xbox' | 'empty' | null }[] = [];
let singers = { on: false, allowed: false, known: 0, artists: 0, matched: 0, left: 0 };
let players = { songs: false, rescan: false };
/** Skan biblioteki uruchomiony z tej strony. */
let scan: { done: number; total: number } | null = null;
interface Song {
  path: string;
  kind: 'sng' | 'zip' | 'folder' | 'builtin';
  /** Utwór wbudowany w grę (0.4.51): tylko ukrywanie, bez pliku na serwerze. */
  builtin?: boolean;
  size: number;
  mtime: number;
  files: number;
  title: string;
  artist: string;
  charter: string;
  hidden: boolean;
  problem: string | null;
  plays: number;
  album?: string | null;
  year?: string | null;
  genre?: string | null;
  lengthMs?: number | null;
  diff?: Partial<Record<string, number | null>>;
  /** Partie w chartcie: guitar, bass, rhythm, coop, ghl, drums, keys, vocals. */
  parts?: string[];
  lyrics?: boolean;
  /** Ścieżki audio (nazwy plików bez rozszerzenia). */
  stems?: string[];
  art?: boolean;
  /** Poziomy trudności w charcie (bez generowanych przez grę): partia → easy/medium/hard/expert. */
  levels?: Partial<Record<string, string[]>>;
}

const PART_LABEL: Record<string, [string, string]> = {
  guitar: ['Gitara', 'Guitar'],
  bass: ['Bas', 'Bass'],
  rhythm: ['Rytmiczna', 'Rhythm'],
  coop: ['Gitara co-op', 'Guitar co-op'],
  ghl: ['Gitara 6-progowa', '6-fret guitar'],
  drums: ['Perkusja', 'Drums'],
  keys: ['Klawisze', 'Keys'],
  vocals: ['Wokal', 'Vocals'],
};
const PLAYABLE = new Set(['guitar', 'bass', 'rhythm', 'coop', 'keys']);
const STEM_PART: Record<string, string> = { guitar: 'guitar', bass: 'bass', rhythm: 'rhythm', coop: 'guitar', keys: 'keys' };
const mmss = (ms: number) => `${Math.floor(ms / 60000)}:${String(Math.round((ms % 60000) / 1000)).padStart(2, '0')}`;

/** Okładka, partie, ścieżki i karaoke w wierszu biblioteki (autor 2026-12-11). */
function songDetails(x: Song): string {
  const stems = new Set(x.stems ?? []);
  const parts = (x.parts ?? [])
    .map((p) => {
      const l = PART_LABEL[p];
      if (!l) return '';
      const d = x.diff?.[p === 'coop' ? 'guitar' : p];
      const stem = STEM_PART[p] && stems.has(STEM_PART[p]);
      const lvls = (x.levels?.[p] ?? []).map((l) => LEVEL_SHORT[l] ?? l).join('');
      return `<span class="tag ${PLAYABLE.has(p) ? 'play' : 'other'}" title="${esc(
        PLAYABLE.has(p) ? tr('Partia do zagrania w Ultra Hero', 'Part playable in Ultra Hero') : tr('W charcie, ale Ultra Hero tego nie gra', 'In the chart, but Ultra Hero does not play it'),
      )}">${esc(tr(l[0], l[1]))}${d != null && d >= 0 ? ` <i>${'★'.repeat(Math.min(6, Math.round(d)))}</i>` : ''}${
        lvls ? ` <u title="${esc(tr('Poziomy w charcie: E łatwy, M średni, H trudny, X ekspert', 'Levels in the chart: E easy, M medium, H hard, X expert'))}">${lvls}</u>` : ''
      }${stem ? ` <b title="${esc(tr('Osobna ścieżka audio: wycisza się przy pudle', 'Separate audio track: muted on a miss'))}">🔊</b>` : ''}</span>`;
    })
    .join('');
  const meta = [x.album, x.year, x.genre, x.lengthMs ? mmss(x.lengthMs) : null].filter(Boolean).map((v) => esc(String(v))).join(' · ');
  const stemList = (x.stems ?? []).length ? `<div class="muted small">${tr('Ścieżki audio', 'Audio tracks')}: ${esc((x.stems ?? []).join(', '))}</div>` : '';
  return `${meta ? `<div class="muted small">${meta}</div>` : ''}<div class="tags">${parts}${
    x.lyrics ? `<span class="tag kar" title="${esc(tr('Tekst piosenki: karaoke w grze solo', 'Song lyrics: karaoke in solo play'))}">🎤 ${tr('Karaoke', 'Karaoke')}</span>` : ''
  }</div>${stemList}`;
}

function songArt(x: Song): string {
  if (x.builtin) return `<div class="song-art none" title="${esc(tr('Wbudowany w grę', 'Built into the game'))}">★</div>`;
  return x.art
    ? `<img class="song-art" loading="lazy" alt="" src="/api/admin/songs/art?${new URLSearchParams({ path: x.path, t: String(x.mtime), k: token ?? '' })}">`
    : `<div class="song-art none">♪</div>`;
}
interface SongList {
  folder: string | null;
  writable: boolean;
  songs: Song[];
  trash: { name: string; path: string; t: number; size: number }[];
}
let songs: SongList | null = null;
const songF = {
  q: '',
  show: 'all' as 'all' | 'hidden' | 'problem',
  sort: 'artist' as 'artist' | 'title' | 'mtime' | 'size' | 'plays',
  /** Filtry cech (autor 2026-12-11): 1 = ma, -1 = nie ma; brak klucza = obojętne. */
  feat: {} as Record<string, 1 | -1>,
  page: 0,
};
const SONGS_PER_PAGE = 50;
const LEVEL_SHORT: Record<string, string> = { easy: 'E', medium: 'M', hard: 'H', expert: 'X' };

/** Cechy utworu do filtrów i eksportu. */
const FEATURES: { id: string; label: () => string; has: (x: Song) => boolean }[] = [
  { id: 'gstem', label: () => tr('Ścieżka gitary', 'Guitar track'), has: (x) => !!x.stems?.includes('guitar') },
  { id: 'bstem', label: () => tr('Ścieżka basu', 'Bass track'), has: (x) => !!x.stems?.includes('bass') },
  { id: 'lyrics', label: () => tr('Karaoke', 'Karaoke'), has: (x) => !!x.lyrics },
  { id: 'bass', label: () => tr('Partia basu', 'Bass part'), has: (x) => !!x.parts?.includes('bass') },
  { id: 'rhythm', label: () => tr('Rytmiczna', 'Rhythm'), has: (x) => !!x.parts?.includes('rhythm') },
  { id: 'drums', label: () => tr('Perkusja', 'Drums'), has: (x) => !!x.parts?.includes('drums') },
  { id: 'keys', label: () => tr('Klawisze', 'Keys'), has: (x) => !!x.parts?.includes('keys') },
  { id: 'levels', label: () => tr('Gitara: 4 poziomy', 'Guitar: 4 levels'), has: (x) => (x.levels?.guitar?.length ?? 0) >= 4 },
  { id: 'art', label: () => tr('Okładka', 'Cover'), has: (x) => !!x.art },
];

/** Utwory po szukaniu, filtrach i sortowaniu (lista, strony i eksport korzystają z tego samego). */
function filteredSongs(d: SongList): Song[] {
  const q = songF.q.trim().toLowerCase();
  const key = songF.sort;
  const feats = FEATURES.filter((f) => songF.feat[f.id]);
  return d.songs
    .filter((x) => (songF.show === 'hidden' ? x.hidden : songF.show === 'problem' ? !!x.problem : true))
    .filter((x) => !q || `${x.title} ${x.artist} ${x.charter} ${x.path}`.toLowerCase().includes(q))
    .filter((x) => feats.every((f) => f.has(x) === (songF.feat[f.id] === 1)))
    .sort((a, b) =>
      key === 'title'
        ? a.title.localeCompare(b.title, 'pl')
        : key === 'mtime'
          ? b.mtime - a.mtime
          : key === 'size'
            ? b.size - a.size
            : key === 'plays'
              ? b.plays - a.plays
              : a.artist.localeCompare(b.artist, 'pl') || a.title.localeCompare(b.title, 'pl'),
    );
}

/** Eksport listy do CSV (średnik i BOM, żeby polski Excel otworzył kolumny i znaki). */
function exportCsv(list: Song[]): void {
  const lv = (x: Song, p: string) => (x.levels?.[p] ?? []).map((l) => LEVEL_SHORT[l] ?? l).join(' ');
  const yes = (v: boolean) => (v ? tr('tak', 'yes') : tr('nie', 'no'));
  const head = [
    tr('Wykonawca', 'Artist'), tr('Tytuł', 'Title'), tr('Album', 'Album'), tr('Rok', 'Year'), tr('Gatunek', 'Genre'), tr('Charter', 'Charter'), tr('Długość', 'Length'),
    tr('Gitara', 'Guitar'), tr('Gitara: poziomy', 'Guitar: levels'), tr('Gitara: trudność', 'Guitar: intensity'), tr('Ścieżka gitary', 'Guitar track'),
    tr('Bas', 'Bass'), tr('Bas: poziomy', 'Bass: levels'), tr('Bas: trudność', 'Bass: intensity'), tr('Ścieżka basu', 'Bass track'),
    tr('Rytmiczna', 'Rhythm'), tr('Gitara co-op', 'Guitar co-op'), tr('Perkusja', 'Drums'), tr('Perkusja: poziomy', 'Drums: levels'), tr('Klawisze', 'Keys'), tr('Klawisze: poziomy', 'Keys: levels'), tr('Ścieżka klawiszy', 'Keys track'),
    tr('Karaoke', 'Karaoke'), tr('Ścieżki audio', 'Audio tracks'), tr('Okładka', 'Cover'), tr('Ukryty', 'Hidden'), tr('Problem', 'Problem'), tr('Gry', 'Games'),
    tr('Rozmiar (MB)', 'Size (MB)'), tr('Plik', 'File'), tr('Zmieniony', 'Modified'),
  ];
  const rows = list.map((x) => {
    const has = (p: string) => !!x.parts?.includes(p);
    const d = (p: string) => (x.diff?.[p] != null && x.diff[p]! >= 0 ? String(x.diff[p]) : '');
    return [
      x.artist, x.title, x.album ?? '', x.year ?? '', x.genre ?? '', x.charter, x.lengthMs ? mmss(x.lengthMs) : '',
      yes(has('guitar')), lv(x, 'guitar'), d('guitar'), yes(!!x.stems?.includes('guitar')),
      yes(has('bass')), lv(x, 'bass'), d('bass'), yes(!!x.stems?.includes('bass')),
      yes(has('rhythm')), yes(has('coop')), yes(has('drums')), lv(x, 'drums'), yes(has('keys')), lv(x, 'keys'), yes(!!x.stems?.includes('keys')),
      yes(!!x.lyrics), (x.stems ?? []).join(' '), yes(!!x.art), yes(x.hidden), x.problem ?? '', String(x.plays),
      (x.size / 1048576).toFixed(1).replace('.', tr(',', '.')), x.path, new Date(x.mtime).toISOString().slice(0, 10),
    ];
  });
  const cell = (v: string) => (/[;"\n\r]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v);
  const csv = '\ufeff' + [head, ...rows].map((r) => r.map(cell).join(';')).join('\r\n');
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
  a.download = `ultrahero-biblioteka-${new Date().toISOString().slice(0, 10)}.csv`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 5000);
}
let upload: { name: string; done: number; total: number; files: number; current: number } | null = null;

// --- Teksty dziennika (jak w grze, kolory te same) ---
const LOG_GROUPS: { id: string; label: () => string; types: string[] }[] = [
  { id: 'login', label: () => tr('Logowania', 'Logins'), types: ['login', 'created', 'logout', 'statsLogin'] },
  { id: 'profile', label: () => tr('Mój profil', 'My profile'), types: ['profileLook', 'profilePassword', 'profileSessions', 'adminLook'] },
  { id: 'fail', label: () => tr('Nieudane logowania', 'Failed logins'), types: ['loginFail', 'adminFail'] },
  { id: 'play', label: () => tr('Gry', 'Games'), types: ['play', 'playEnd', 'setlist'] },
  { id: 'campaign', label: () => tr('Kampania', 'Campaign'), types: ['campaignStart', 'campaignPlay', 'campaignStage', 'campaignFinish', 'campaignReroll', 'campaignEvent', 'campaignRival', 'campaignDelete', 'shopBuy'] },
  { id: 'library', label: () => tr('Biblioteka', 'Library'), types: ['library'] },
  { id: 'admin', label: () => tr('Administrator', 'Administrator'), types: ['admin', 'adminCreate', 'adminPassword', 'adminDelete', 'adminScore', 'adminPrefs', 'adminSessions', 'adminBackup'] },
  { id: 'songs', label: () => tr('Utwory', 'Songs'), types: ['adminSongHide', 'adminSongShow', 'adminUpload', 'adminSongDelete', 'adminSongFix', 'adminSongRestore', 'adminTrash'] },
];

function logLine(e: LogEntry): { cls: string; html: string } {
  const n = `<b>${esc(e.nick ?? '?')}</b>`;
  switch (e.type) {
    case 'login':
      return { cls: 'good', html: `${n} ${tr('zalogował(a) się', 'logged in')}` };
    case 'created':
      return { cls: 'good', html: `${tr('Nowy profil', 'New profile')}: ${n}` };
    case 'logout':
      return { cls: 'plain', html: `${n} ${tr('wylogował(a) się', 'logged out')}` };
    case 'statsLogin':
      return { cls: 'good', html: `${n} ${tr('zalogował(a) się na /stats', 'logged in on /stats')}` };
    case 'profileLook':
      return {
        cls: 'plain',
        html: `${n} ${e.what === 'avatar' ? tr('zmienił(a) grafikę profilu', 'changed the profile picture') : e.what === 'avatarOff' ? tr('usunął(ęła) grafikę profilu', 'removed the profile picture') : tr('zmienił(a) opis profilu', 'changed the profile description')}`,
      };
    case 'profilePassword':
      return { cls: 'plain', html: `${n} ${tr('zmienił(a) hasło', 'changed the password')}` };
    case 'profileSessions':
      return { cls: 'plain', html: `${n} ${tr('wylogował(a) inne urządzenia', 'logged out other devices')} (${e.count ?? 0})` };
    case 'adminLook':
      return { cls: 'admin', html: `${tr('Administrator usunął', 'Administrator removed')} ${e.what === 'avatar' ? tr('grafikę profilu', 'the profile picture of') : tr('opis profilu', 'the description of')} ${n}` };
    case 'loginFail':
      return { cls: 'bad', html: `${tr('Nieudane logowanie', 'Failed login')}: ${n}` };
    case 'play': {
      const who = (e.nicks ?? []).map((x) => `<b>${esc(x)}</b>`).join(', ');
      const mode = e.mode && e.mode !== 'solo' ? ` <span class="pill">${esc(MODE(e.mode))}</span>` : '';
      return { cls: 'play', html: `${who} ${(e.nicks?.length ?? 0) > 1 ? tr('grają', 'play') : tr('gra', 'plays')}: ${esc(e.title)}${e.artist ? ` – ${esc(e.artist)}` : ''}${mode}` };
    }
    case 'setlist':
      return { cls: 'play', html: `${n} ${tr('zagrał(a) setlistę', 'played the setlist')} <b>${esc(e.name)}</b>: ${num(e.score ?? 0)} (${e.done ?? 0}/${e.total ?? 0})` };
    case 'playEnd': {
      const sec = e.count ?? 0;
      const verb = e.what === 'practice' ? tr('ćwiczył(a)', 'practised') : e.what === 'failed' ? tr('przegrał(a)', 'failed') : tr('przerwał(a)', 'quit');
      return { cls: 'plain', html: `${n} ${verb} ${esc(e.title)}${e.artist ? ` – ${esc(e.artist)}` : ''} (${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, '0')} ${tr('gry', 'played')})` };
    }
    case 'campaignStart':
      return { cls: 'good', html: `${n} ${tr('zaczął(ęła) kampanię', 'started the campaign')} <b>${esc(e.name)}</b> (${esc(e.difficulty ?? '')}, ${e.songs ?? 0} ${tr('utw.', 'songs')})` };
    case 'campaignPlay':
      return { cls: 'play', html: `${n} ${tr('gra w kampanii', 'plays in the campaign')} <b>${esc(e.name)}</b>, ${tr('etap', 'stage')} ${e.stage ?? '?'}: ${esc(e.title)}${e.artist ? ` – ${esc(e.artist)}` : ''}` };
    case 'campaignReroll':
      return { cls: 'plain', html: `${n} ${tr('wymienił(a) za 500 UC utwór w kampanii', 'paid 500 UC for another song in the campaign')} <b>${esc(e.name)}</b>, ${tr('etap', 'stage')} ${e.stage ?? '?'}: ${esc(e.title)}${e.artist ? ` – ${esc(e.artist)}` : ''}` };
    case 'shopBuy':
      setLanguage(lang);
      return { cls: 'plain', html: `${n} ${tr('kupił(a) w sklepie', 'bought in the shop')}: <b>${esc(tGame(`shop.${e.name}` as TKey))}</b> · −${num(e.uc ?? 0)} UC` };
    case 'campaignEvent': {
      const verb = e.state === 'accepted' ? tr('przyjął(ęła) występ', 'accepted a gig') : e.state === 'declined' ? tr('odrzucił(a) występ', 'declined a gig') : e.state === 'lost' ? tr('przegrał(a) zakład', 'lost a bet') : tr('zagrał(a) występ', 'played a gig');
      return { cls: e.state === 'done' ? 'good' : 'plain', html: `${n} ${verb} (${esc(e.kind ?? '')}) ${tr('w kampanii', 'in the campaign')} <b>${esc(e.name)}</b>: ${esc(e.title)}${e.artist ? ` – ${esc(e.artist)}` : ''}${e.uc ? ` · +${num(e.uc)} UC` : ''}` };
    }
    case 'campaignRival':
      return { cls: 'good', html: `${n} ${tr('pokonał(a) rywala w kampanii', 'beat a rival in the campaign')} <b>${esc(e.name)}</b>: ${esc(e.title)}${e.artist ? ` – ${esc(e.artist)}` : ''} · +${num(e.uc ?? 0)} UC` };
    case 'campaignStage':
      return { cls: 'good', html: `${n} ${tr('zaliczył(a) etap', 'cleared stage')} ${e.stage ?? '?'} ${tr('kampanii', 'of')} <b>${esc(e.name)}</b>${e.sponsor ? ` · ${tr('sponsor', 'sponsor')} +${num(e.sponsor)} UC` : ''}` };
    case 'campaignFinish':
      return { cls: 'good', html: `${n} ${tr('ukończył(a) kampanię', 'finished the campaign')} <b>${esc(e.name)}</b> (${num(e.ultcoins ?? 0)} UC)` };
    case 'campaignDelete':
      return { cls: 'plain', html: `${n} ${tr('usunął(ęła) kampanię', 'deleted the campaign')} <b>${esc(e.name)}</b>` };
    case 'library':
      return { cls: 'lib', html: `${tr('Problem w bibliotece', 'Library problem')}: <b>${esc(e.path)}</b>: ${esc(e.message)}` };
    case 'admin':
      return { cls: 'admin', html: tr('Administrator zalogował się', 'Administrator logged in') };
    case 'adminFail':
      return { cls: 'bad', html: tr('Nieudane logowanie administratora', 'Failed administrator login') };
    case 'adminCreate':
      return { cls: 'admin', html: `${tr('Administrator założył profil', 'Administrator created profile')} ${n}` };
    case 'adminPassword':
      return { cls: 'admin', html: `${tr('Administrator zmienił hasło', 'Administrator changed the password of')} ${n}` };
    case 'adminDelete':
      return { cls: 'bad', html: `${tr('Administrator usunął profil', 'Administrator deleted profile')} ${n}` };
    case 'adminScore':
      return { cls: 'admin', html: `${tr('Administrator usunął wynik', 'Administrator deleted a score of')} ${n}: ${esc(e.title)} (${num(e.score ?? 0)})` };
    case 'adminPrefs':
      return { cls: 'admin', html: `${tr('Administrator zresetował ustawienia', 'Administrator reset the settings of')} ${n}` };
    case 'adminSessions':
      return { cls: 'admin', html: `${tr('Administrator wylogował wszędzie', 'Administrator logged out everywhere')} ${n}` };
    case 'adminBackup':
      return { cls: 'admin', html: tr('Administrator pobrał kopię bazy', 'Administrator downloaded a database backup') };
    case 'adminSongHide':
      return { cls: 'admin', html: `${tr('Administrator ukrył utwór', 'Administrator hid song')} <b>${esc(e.path)}</b>` };
    case 'adminSongShow':
      return { cls: 'admin', html: `${tr('Administrator odkrył utwór', 'Administrator unhid song')} <b>${esc(e.path)}</b>` };
    case 'adminUpload':
      return { cls: 'good', html: `${tr('Administrator wgrał', 'Administrator uploaded')} <b>${esc(e.path)}</b>` };
    case 'adminSongFix':
      return { cls: 'adm', html: `${tr('Administrator zmienił nazwę pliku na', 'The administrator renamed a file to')} <b>${esc(e.path)}</b>` };
    case 'adminSongDelete':
      return { cls: 'bad', html: `${tr('Administrator przeniósł do kosza', 'Administrator moved to the bin')} <b>${esc(e.path)}</b>` };
    case 'adminSongRestore':
      return { cls: 'admin', html: `${tr('Administrator przywrócił z kosza', 'Administrator restored from the bin')} <b>${esc(e.path)}</b>` };
    case 'adminTrash':
      return { cls: 'bad', html: tr('Administrator opróżnił kosz utworów', 'Administrator emptied the song bin') };
    default:
      return { cls: 'plain', html: esc(e.type) };
  }
}

// --- Pomocnicze ---
function toast(text: string, bad = false): void {
  const t = document.createElement('div');
  t.className = `toast ${bad ? 'bad' : ''}`;
  t.textContent = text;
  document.body.appendChild(t);
  setTimeout(() => t.remove(), 2800);
}

/** Okno dialogowe; zwraca wartość przycisku albo null. Pola `input` zbiera do obiektu. */
function dialog(html: string, buttons: { label: string; value: string; cls?: string }[]): Promise<{ value: string; fields: Record<string, string> } | null> {
  return new Promise((done) => {
    const d = document.createElement('dialog');
    d.innerHTML = `<form method="dialog">${html}<div class="actions">${buttons
      .map((b) => `<button class="btn ${b.cls ?? ''}" value="${esc(b.value)}">${esc(b.label)}</button>`)
      .join('')}</div></form>`;
    document.body.appendChild(d);
    d.addEventListener('close', () => {
      const fields: Record<string, string> = {};
      d.querySelectorAll<HTMLInputElement>('input[name]').forEach((i) => (fields[i.name] = i.value));
      const v = d.returnValue;
      d.remove();
      done(v && v !== 'cancel' ? { value: v, fields } : null);
    });
    d.showModal();
    d.querySelector<HTMLInputElement>('input')?.focus();
  });
}

const errText = (e: unknown): string => {
  const code = (e as { code?: string }).code;
  return (
    {
      password: tr('Hasło jest za krótkie (min. 4 znaki).', 'The password is too short (min. 4 characters).'),
      nick: tr('Nick: 2–16 znaków, litery, cyfry, spacje, - _ .', 'Nick: 2–16 characters, letters, digits, spaces, - _ .'),
      taken: tr('Ten nick jest już zajęty.', 'This nick is taken.'),
      missing: tr('Nie ma już tego profilu.', 'This profile no longer exists.'),
    }[code ?? ''] ?? tr('Coś poszło nie tak.', 'Something went wrong.')
  );
};

async function call<T>(path: string, method = 'GET', body?: unknown): Promise<T> {
  try {
    return await api<T>(path, { method, body, token });
  } catch (e) {
    if ((e as { status?: number }).status === 401) {
      token = null;
      sessionStorage.removeItem(TOKEN_KEY);
      renderLogin(tr('Sesja administratora wygasła. Zaloguj się ponownie.', 'The administrator session expired. Log in again.'));
    }
    throw e;
  }
}

const bytes = (n: number): string => (n > 1048576 ? `${(n / 1048576).toFixed(1)} MB` : `${Math.max(1, Math.round(n / 1024))} kB`);
const uptime = (s: number): string => {
  const d = Math.floor(s / 86400);
  const h = Math.floor((s % 86400) / 3600);
  const m = Math.floor((s % 3600) / 60);
  return d ? `${d} d ${h} h` : h ? `${h} h ${m} min` : `${m} min`;
};

// --- Logowanie ---
function renderLogin(msg = ''): void {
  root.innerHTML = `<div class="login"><img src="${LOGO}" alt="Ultra Hero"><h1>${tr('Panel administratora', 'Administrator panel')}</h1>
    <form id="login"><input type="password" name="password" autocomplete="current-password" placeholder="${tr('Hasło administratora', 'Administrator password')}" required autofocus>
    <button class="btn primary" type="submit">${tr('Zaloguj', 'Log in')}</button><div class="error">${esc(msg)}</div></form>
    <p class="faint" style="font-size:19px">${tr('Hasło administratora serwera, to samo co w panelu w grze.', 'The server administrator password, the same as in the in-game panel.')}</p>
    <p><button class="lang" data-lang="${tr('en', 'pl')}">${tr('EN', 'PL')}</button> <a href="/stats" style="margin-left:10px">${tr('Statystyki', 'Statistics')}</a></p></div>`;
  const form = root.querySelector<HTMLFormElement>('#login')!;
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const err = form.querySelector('.error')!;
    try {
      const r = await api<{ token: string }>('/api/admin/login', { method: 'POST', body: { password: (form.elements.namedItem('password') as HTMLInputElement).value } });
      token = r.token;
      sessionStorage.setItem(TOKEN_KEY, token);
      void open();
    } catch (ex) {
      const s = (ex as { status?: number; code?: string }).status;
      err.textContent =
        s === 429
          ? tr('Za dużo prób. Spróbuj za minutę.', 'Too many attempts. Try again in a minute.')
          : s === 401
            ? tr('Złe hasło.', 'Wrong password.')
            : tr('Panel administratora jest wyłączony na tym serwerze.', 'The administrator panel is disabled on this server.');
    }
  });
}

// --- Zakładki ---
function shell(body: string): string {
  const tabs: { id: Tab; label: string; count?: number }[] = [
    { id: 'overview', label: tr('Przegląd', 'Overview') },
    { id: 'log', label: tr('Dziennik', 'Log'), count: stats?.events },
    { id: 'profiles', label: tr('Profile', 'Profiles'), count: profiles.length || stats?.totals.players },
    { id: 'scores', label: tr('Wyniki', 'Scores'), count: stats?.scoresStored },
    { id: 'library', label: tr('Biblioteka', 'Library'), count: songs?.songs.length ?? stats?.server.songs },
    { id: 'backup', label: tr('Kopia bazy', 'Backup') },
  ];
  return `${header(
    tr('Panel administratora', 'Administrator panel'),
    [
      { href: '/stats', label: tr('Statystyki', 'Statistics') },
      { href: '/', label: tr('Gra', 'Game') },
    ],
    `<button class="btn" data-act="logout">${tr('Wyloguj', 'Log out')}</button>`,
  )}
  <div class="tabs">${tabs.map((t) => `<button class="tab ${t.id === tab ? 'on' : ''}" data-tab="${t.id}">${esc(t.label)}${t.count != null ? `<span class="count">${num(t.count)}</span>` : ''}</button>`).join('')}</div>
  ${body}<p class="foot">Ultra Hero v${esc(VERSION)}</p>`;
}

function overview(): string {
  const s = stats;
  if (!s) return `<p class="sub">${tr('Wczytywanie…', 'Loading…')}</p>`;
  const t = s.totals;
  return `<div class="tiles">
    ${tile(tr('Profile', 'Profiles'), num(t.players), s.deletedProfiles ? `${num(s.deletedProfiles)} ${tr('usuniętych', 'deleted')}` : '')}
    ${tile(tr('Rozegrane gry', 'Games played'), num(t.plays), `${num(t.playsWeek)} ${tr('w tym tygodniu', 'this week')}`)}
    ${tile(tr('Otwarte sesje', 'Open sessions'), num(s.sessions.open), `${num(s.sessions.players)} ${tr('graczy', 'players')}`)}
    ${tile(tr('Nieudane logowania', 'Failed logins'), num(s.failsWeek), tr('ostatnie 7 dni', 'last 7 days'))}
    ${tile(tr('Zapisane wyniki', 'Stored scores'), num(s.scoresStored), `${num(t.records)} ${tr('rekordów', 'records')}`)}
    ${tile(tr('Problemy biblioteki', 'Library problems'), num(s.libraryIssues))}
  </div>
  <div class="grid g2">
    <section class="card"><h2>${tr('Gry dziennie', 'Games per day')}</h2><p class="hint">${tr('Rozpoczęte utwory, ostatnie 30 dni', 'Songs started, last 30 days')}</p>
      ${columns(dayBars(s.playsPerDay), { aria: tr('Gry dziennie', 'Games per day'), labelEvery: 5 })}</section>
    <section class="card"><h2>${tr('Logowania dziennie', 'Logins per day')}</h2><p class="hint">${tr('Udane logowania graczy, ostatnie 30 dni', 'Successful player logins, last 30 days')}</p>
      ${columns(dayBars(s.loginsPerDay), { aria: tr('Logowania dziennie', 'Logins per day'), labelEvery: 5, color: SERIES.orange })}</section>
    <section class="card"><h2>${tr('Nieudane logowania dziennie', 'Failed logins per day')}</h2><p class="hint">${tr('Gracze i administrator, ostatnie 30 dni', 'Players and administrator, last 30 days')}</p>
      ${columns(dayBars(s.failsPerDay), { aria: tr('Nieudane logowania', 'Failed logins'), labelEvery: 5, color: SERIES.cyan })}</section>
    <section class="card"><h2>${tr('Najczęściej grane utwory', 'Most played songs')}</h2><p class="hint">${tr('Liczba rozpoczętych gier', 'Games started')}</p>
      ${hbars(
        s.topSongs.map((x) => ({ label: x.title, sub: x.artist, value: x.plays })),
        { color: SERIES.orange, empty: tr('Jeszcze nikt nie grał.', 'Nobody has played yet.') },
      )}</section>
    <section class="card"><h2>${tr('Najaktywniejsi gracze', 'Most active players')}</h2><p class="hint">${tr('Rozpoczęte gry', 'Games started')}</p>
      ${hbars(
        [...s.players].sort((a, b) => b.plays - a.plays).slice(0, 10).map((p) => ({ label: p.nick, sub: p.lastPlay ? ago(p.lastPlay) : '', value: p.plays })),
        { empty: tr('Brak graczy.', 'No players.') },
      )}</section>
    <section class="card"><h2>${tr('Serwer', 'Server')}</h2><p class="hint">${tr('Stan w tej chwili', 'Right now')}</p>
      <dl class="kv">
        <dt>${tr('Wersja', 'Version')}</dt><dd>${esc(s.server.version)}</dd>
        <dt>${tr('Tryb', 'Mode')}</dt><dd>${s.server.mode === 'home' ? tr('serwer domowy', 'home server') : tr('aplikacja', 'desktop app')}</dd>
        <dt>${tr('Działa od', 'Uptime')}</dt><dd>${uptime(s.server.uptime)}</dd>
        <dt>${tr('Utwory w folderze', 'Songs in folder')}</dt><dd>${num(s.server.songs)}</dd>
        <dt>${tr('Rozmiar bazy', 'Database size')}</dt><dd>${bytes(s.server.dbBytes)}</dd>
        <dt>${tr('Wpisy dziennika', 'Log entries')}</dt><dd>${num(s.events)}</dd>
      </dl></section>
  </div>`;
}

function logTab(): string {
  const d = logData;
  const rows = d?.entries.length
    ? d.entries
        .map((e) => {
          const l = logLine(e);
          return `<tr><td class="muted" title="${esc(new Date(e.t).toISOString())}">${dateTime(e.t)}</td><td class="wrap-cell"><span class="ev ev-${l.cls}"></span>${l.html}</td></tr>`;
        })
        .join('')
    : `<tr><td colspan="2" class="empty">${d ? tr('Brak wpisów dla tych filtrów.', 'No entries for these filters.') : tr('Wczytywanie…', 'Loading…')}</td></tr>`;
  return `<section class="card">
    <div class="toolbar">
      <div class="chips">${LOG_GROUPS.map((g) => `<button class="chip ${logF.types.has(g.id) ? 'on' : ''}" data-group="${g.id}">${esc(g.label())}</button>`).join('')}</div>
    </div>
    <form class="toolbar" id="log-f">
      <label>${tr('Gracz (nick)', 'Player (nick)')}<input type="text" name="nick" value="${esc(logF.nick)}" list="nicks"></label>
      <label>${tr('Szukaj w treści', 'Search text')}<input type="search" name="q" value="${esc(logF.q)}" placeholder="${tr('np. tytuł utworu', 'e.g. a song title')}"></label>
      <label>${tr('Od', 'From')}<input type="date" name="from" value="${esc(logF.from)}"></label>
      <label>${tr('Do', 'To')}<input type="date" name="to" value="${esc(logF.to)}"></label>
      <button class="btn primary" type="submit" style="align-self:flex-end">${tr('Filtruj', 'Filter')}</button>
      <button class="btn" type="button" data-act="log-clear" style="align-self:flex-end">${tr('Wyczyść', 'Clear')}</button>
      <datalist id="nicks">${profiles.map((p) => `<option value="${esc(p.nick)}">`).join('')}</datalist>
    </form>
    <div class="table-wrap"><table><thead><tr><th>${tr('Czas', 'Time')}</th><th>${tr('Zdarzenie', 'Event')}</th></tr></thead><tbody>${rows}</tbody></table></div>
    ${pager(d, 'log')}</section>`;
}

function pager(d: Page<unknown> | null, what: string): string {
  if (!d) return '';
  return `<div class="pager">${tr('wpisów', 'entries')}: ${num(d.total)} · ${tr('strona', 'page')} ${d.page + 1} / ${d.pages}
    <button class="btn small" data-page="${what}:${d.page - 1}" ${d.page <= 0 ? 'disabled' : ''}>← ${tr('nowsze', 'newer')}</button>
    <button class="btn small" data-page="${what}:${d.page + 1}" ${d.page >= d.pages - 1 ? 'disabled' : ''}>${tr('starsze', 'older')} →</button></div>`;
}

function profilesTab(): string {
  const q = profileQuery.trim().toLowerCase();
  const list = profiles.filter((p) => !q || p.nick.toLowerCase().includes(q));
  const playsOf = new Map((stats?.players ?? []).map((p) => [p.nick, p]));
  return `<section class="card">
    <div class="toolbar"><input type="search" id="profile-q" placeholder="${tr('Szukaj nicku…', 'Search nick…')}" value="${esc(profileQuery)}">
      <button class="btn primary" data-act="new-profile" style="margin-left:auto">+ ${tr('Nowy profil', 'New profile')}</button></div>
    <div class="table-wrap"><table><thead><tr><th>${tr('Nick', 'Nick')}</th><th>${tr('Założony', 'Created')}</th><th>${tr('Ostatnio widziany', 'Last seen')}</th>
      <th class="n">${tr('Partie z wynikiem', 'Parts with a score')}</th><th class="n">${tr('Gry', 'Games')}</th><th class="n">${tr('Celność', 'Accuracy')}</th><th></th></tr></thead><tbody>${
        list.length
          ? list
              .map((p) => {
                const s = playsOf.get(p.nick);
                return `<tr class="clickable" data-profile="${esc(p.id)}"><td class="nick">${esc(p.nick)}</td><td class="muted">${date(p.created)}</td>
              <td class="muted">${p.lastSeen ? ago(p.lastSeen) : '–'}</td><td class="n">${num(p.parts)}</td><td class="n">${num(s?.plays ?? 0)}</td>
              <td class="n">${pct(s?.accuracy ?? null)}</td><td class="n"><button class="btn small">${tr('Szczegóły', 'Details')}</button></td></tr>`;
              })
              .join('')
          : `<tr><td colspan="7" class="empty">${tr('Brak profili.', 'No profiles.')}</td></tr>`
      }</tbody></table></div>
    <p class="hint" style="margin-top:15px">${tr(
      'Usunięcie profilu zostawia jego wyniki na listach najlepszych wyników pod dawnym nickiem.',
      'Deleting a profile keeps its scores on the high-score lists under the old nick.',
    )}</p></section>`;
}

function scoresTab(): string {
  const d = scoreData;
  return `<section class="card">
    <form class="toolbar" id="score-f"><input type="search" name="q" value="${esc(scoreF.q)}" placeholder="${tr('Szukaj: nick, tytuł, wykonawca…', 'Search: nick, title, artist…')}" style="min-width:420px">
      <button class="btn primary" type="submit">${tr('Szukaj', 'Search')}</button></form>
    <p class="hint">${tr(
      'Wszystkie zapisane wyniki (każde ukończone podejście), najnowsze na górze. Usunięcie przyda się np. po grze na autoplay albo na cudzym profilu.',
      'All stored scores (every finished attempt), newest first. Deleting helps e.g. after an autoplay game or a game on someone else’s profile.',
    )}</p>
    <div class="table-wrap"><table><thead><tr><th>${tr('Kiedy', 'When')}</th><th>${tr('Gracz', 'Player')}</th><th>${tr('Utwór', 'Song')}</th><th>${tr('Partia', 'Part')}</th><th>${tr('Czym', 'Played on')}</th>
      <th class="n">${tr('Wynik', 'Score')}</th><th>${tr('Ranga', 'Rank')}</th><th>${tr('Gwiazdki', 'Stars')}</th><th class="n">${tr('Celność', 'Accuracy')}</th><th></th></tr></thead><tbody>${
        d?.entries.length
          ? d.entries
              .map(
                (s) => `<tr><td class="muted">${dateTime(s.date)}</td><td class="nick">${esc(s.nick)}${s.deleted ? ` <span class="pill">${tr('usunięty', 'deleted')}</span>` : ''}</td>
            <td class="wrap-cell"><b>${esc(s.title)}</b> <span class="muted">${esc(s.artist)}</span></td><td class="muted">${esc(INSTR(s.instrument))} · ${esc(DIFF(s.difficulty))}</td><td>${playIconsWeb(s.device, s.strum, s.mods)}</td>
            <td class="n">${num(s.score)}</td><td><span class="rank rank-${esc(s.rank)}">${esc(s.rank)}</span></td><td>${stars(Math.min(5, s.stars))}</td><td class="n">${pct(s.accuracy)}</td>
            <td class="n"><button class="btn small danger" data-del-score="${s.id}">${tr('Usuń', 'Delete')}</button></td></tr>`,
              )
              .join('')
          : `<tr><td colspan="10" class="empty">${d ? tr('Brak wyników.', 'No scores.') : tr('Wczytywanie…', 'Loading…')}</td></tr>`
      }</tbody></table></div>${pager(d, 'scores')}</section>`;
}

function songRows(list: Song[]): string {
  const w = songs?.writable;
  return list
    .map(
      (x) => `<tr class="${x.hidden ? 'faint' : ''}"><td class="art-cell">${songArt(x)}</td><td class="wrap-cell"><b>${esc(x.title)}</b>${x.hidden ? ` <span class="pill">${tr('ukryty', 'hidden')}</span>` : ''}${
        x.problem ? ` <span class="pill bad" title="${esc(x.problem)}">${tr('problem', 'problem')}</span>` : ''
      }<div class="muted small">${esc(x.artist)}${x.charter ? ` · ${esc(x.charter)}` : ''}</div>${songDetails(x)}</td>
      <td class="wrap-cell muted small">${
        x.builtin
          ? `<span class="pill">${tr('wbudowany w grę', 'built into the game')}</span>${x.path === 'builtin:metronome' ? `<div>${tr('Ukryty znika z wyboru utworu; kalibracja dalej go używa.', 'Hidden = gone from song select; calibration still uses it.')}</div>` : ''}`
          : `${esc(x.path)}${x.kind === 'folder' ? ` <span class="pill">${tr('folder', 'folder')}</span>` : ''}`
      }</td>
      <td class="n">${num(x.plays)}</td><td class="n muted">${x.builtin ? '–' : bytes(x.size)}</td><td class="muted">${x.builtin ? '–' : date(x.mtime)}</td>
      <td class="n actions-cell"><button class="btn small" data-hide="${esc(x.path)}" data-h="${x.hidden ? '0' : '1'}">${x.hidden ? tr('Pokaż', 'Show') : tr('Ukryj', 'Hide')}</button>
      ${x.builtin ? '' : `<button class="btn small danger" data-del-song="${esc(x.path)}" ${w ? '' : `disabled title="${esc(tr('Serwer nie ma zapisu do folderu', 'The server cannot write to the folder'))}"`}>${tr('Usuń', 'Delete')}</button>`}</td></tr>`,
    )
    .join('');
}

function scanBar(): string {
  if (!scan) return '';
  return `<div class="upload-bar"><div>${tr('Czytanie utworów', 'Reading songs')}: ${num(scan.done)} / ${num(scan.total)}</div>
    <div class="hb-t"><div class="hb-b" style="width:${Math.round((scan.done / Math.max(1, scan.total)) * 100)}%;background:var(--accent)"></div></div></div>`;
}

/** Skan folderu utworów w tej przeglądarce (ten sam co w grze) i zapis opisów na serwerze. */
async function scanLibrary(fresh: boolean): Promise<void> {
  if (scan) return;
  scan = { done: 0, total: 0 };
  render();
  const bar = window.setInterval(() => {
    const box = document.querySelector('#scan-bar');
    if (box) box.innerHTML = scanBar();
  }, 250);
  try {
    const r = await scanServerSongs({ fresh, onProgress: (done, total) => (scan = { done, total }) });
    // Złe pliki skan czyta za każdym razem, więc jego lista zastępuje dawną.
    await call('/api/admin/library', 'DELETE');
    // Pusty zapis też coś robi: serwer usuwa z indeksu pliki, których już nie ma.
    for (let i = 0; i === 0 || i < r.missing.length; i += 100) await call('/api/library/index', 'PUT', { songs: r.missing.slice(i, i + 100) });
    for (let i = 0; i < r.issues.length; i += 50) await call('/api/library/problems', 'POST', { problems: r.issues.slice(i, i + 50) });
    toast(tr(`Utworów: ${r.songs.length}, zapisane opisy: ${r.missing.length}, problemy: ${r.issues.length}.`, `Songs: ${r.songs.length}, descriptions saved: ${r.missing.length}, problems: ${r.issues.length}.`));
  } catch (ex) {
    if ((ex as { status?: number }).status !== 401) toast(errText(ex), true);
  } finally {
    window.clearInterval(bar);
    scan = null;
  }
  await Promise.all([loadSongs(), loadIssues()]).catch(() => undefined);
  render();
}

function libraryTab(): string {
  const d = songs;
  if (!d) return `<p class="sub">${tr('Wczytywanie…', 'Loading…')}</p>`;
  if (!d.folder && !d.songs.length) return `<section class="card"><p class="empty">${tr('Serwer nie ma folderu z utworami.', 'The server has no song folder.')}</p></section>`;
  const list = filteredSongs(d);
  const pages = Math.max(1, Math.ceil(list.length / SONGS_PER_PAGE));
  songF.page = Math.min(Math.max(0, songF.page), pages - 1);
  const pageList = list.slice(songF.page * SONGS_PER_PAGE, (songF.page + 1) * SONGS_PER_PAGE);
  const songPager = `<div class="pager">${tr('utworów', 'songs')}: ${num(list.length)}${list.length !== d.songs.length ? ` ${tr('z', 'of')} ${num(d.songs.length)}` : ''} · ${tr('strona', 'page')} ${songF.page + 1} / ${pages}
    <button class="btn small" data-spage="0" ${songF.page <= 0 ? 'disabled' : ''}>«</button>
    <button class="btn small" data-spage="${songF.page - 1}" ${songF.page <= 0 ? 'disabled' : ''}>← ${tr('poprzednia', 'previous')}</button>
    <button class="btn small" data-spage="${songF.page + 1}" ${songF.page >= pages - 1 ? 'disabled' : ''}>${tr('następna', 'next')} →</button>
    <button class="btn small" data-spage="${pages - 1}" ${songF.page >= pages - 1 ? 'disabled' : ''}>»</button></div>`;
  const featChips = FEATURES.map((f) => {
    const v = songF.feat[f.id];
    const n = d.songs.filter(f.has).length;
    return `<button class="chip feat ${v === 1 ? 'on' : v === -1 ? 'neg' : ''}" data-feat="${f.id}" title="${esc(
      tr('Kliknij: ma → nie ma → obojętne', 'Click: has → has not → any'),
    )}">${v === 1 ? '✓ ' : v === -1 ? '✕ ' : ''}${esc(f.label())} <span class="faint">${num(v === -1 ? d.songs.length - n : n)}</span></button>`;
  }).join('');
  const hiddenN = d.songs.filter((x) => x.hidden).length;
  const problemN = d.songs.filter((x) => x.problem).length;
  const total = d.songs.reduce((n, x) => n + x.size, 0);
  const up = upload
    ? `<div class="upload-bar"><div>${tr('Wgrywanie', 'Uploading')} ${upload.current}/${upload.files}: <b>${esc(upload.name)}</b> · ${bytes(upload.done)} / ${bytes(upload.total)}</div>
       <div class="hb-t"><div class="hb-b" style="width:${Math.round((upload.done / Math.max(1, upload.total)) * 100)}%;background:var(--accent)"></div></div></div>`
    : '';
  return `<div class="tiles">
      ${tile(tr('Utwory', 'Songs'), num(d.songs.length), esc(d.folder ?? tr('bez folderu', 'no folder')))}
      ${tile(tr('Ukryte', 'Hidden'), num(hiddenN))}
      ${tile(tr('Z problemem', 'With a problem'), num(problemN))}
      ${tile(tr('Rozmiar', 'Size'), bytes(total))}
      ${tile(tr('W koszu', 'In the bin'), num(d.trash.length))}
    </div>
    <div class="grid g2">
    <section class="card"><h2>${tr('Odświeżanie biblioteki', 'Refreshing the library')}</h2>
      <p class="hint">${tr(
        'Po dodaniu utworów do folderu kliknij „Odśwież”: strona przeczyta nowe i zmienione pliki i zapisze ich opisy dla wszystkich graczy. „Przelicz od nowa” czyta każdy plik jeszcze raz (partie, trudność, problemy) i trwa dłużej. Gracz zobaczy zmiany po odświeżeniu gry.',
        'After you add songs to the folder, click “Refresh”: the page reads new and changed files and saves their descriptions for all players. “Recalculate” reads every file again (parts, difficulty, problems) and takes longer. Players see the changes after they reload the game.',
      )}</p>
      <div class="toolbar"><button class="btn primary" data-act="scan" ${scan ? 'disabled' : ''}>${tr('Odśwież', 'Refresh')}</button>
      <button class="btn" data-act="scan-all" ${scan ? 'disabled' : ''}>${tr('Przelicz od nowa', 'Recalculate')}</button></div>
      <div id="scan-bar">${scanBar()}</div></section>
    <section class="card"><h2>${tr('Co mogą gracze', 'What players can do')}</h2>
      <p class="hint">${tr(
        'Przyciski w wyborze utworu w grze. Wyłączone są ukryte, a utwory dodaje i odświeża administrator. Własne utwory gracza zapisują się tylko w jego przeglądarce.',
        'Buttons on the song select screen of the game. When off they are hidden, and the administrator adds and refreshes the songs. A player’s own songs are saved only in that player’s browser.',
      )}</p>
      <p><label><input type="checkbox" data-player="songs" ${players.songs ? 'checked' : ''}> ${tr('Dodawanie własnych utworów', 'Adding own songs')}</label></p>
      <p><label><input type="checkbox" data-player="rescan" ${players.rescan ? 'checked' : ''}> ${tr('Odświeżanie biblioteki serwera', 'Refreshing the server library')}</label></p></section>
  <section class="card"><div class="toolbar"><h2 style="margin:0">${tr('Kto śpiewa', 'Who sings')}</h2>
    <button class="btn primary" data-act="singers-again" style="margin-left:auto" ${singers.on ? '' : 'disabled'}>${tr('Szukaj brakujących', 'Look up the missing')}</button>
    <button class="btn" data-act="singers" ${singers.allowed ? '' : 'disabled'}>${singers.on ? tr('Wyłącz', 'Turn off') : tr('Włącz', 'Turn on')}</button></div>
    <p class="hint">${tr(
      'Serwer sprawdza w otwartej bazie MusicBrainz, czy u wykonawcy śpiewa kobieta, czy mężczyzna, i według tego wybiera postać na scenie. Wysyła tylko nazwę wykonawcy, a odpowiedź zapisuje u siebie.',
      'The server checks in the open MusicBrainz database whether a woman or a man sings for an artist and picks the character on stage. It sends only the name of the artist and keeps the answer.',
    )}</p>
    <p>${singers.allowed ? (singers.on ? tr('Włączone', 'On') : tr('Wyłączone', 'Off')) : tr('Wyłączone w ustawieniach serwera (SINGER_LOOKUP=0)', 'Turned off in the server settings (SINGER_LOOKUP=0)')} · ${tr('wykonawcy w bibliotece z odpowiedzią', 'artists in the library with an answer')}: ${num(singers.matched)} ${tr('z', 'of')} ${num(singers.artists)}${singers.left ? ` · ${tr('czeka pytań', 'questions waiting')}: ${num(singers.left)}` : ''}</p></section>
  <section class="card"><div class="toolbar"><h2 style="margin:0">${tr('Problemy w bibliotece', 'Library problems')}</h2>
    ${issues.filter((i) => i.fix).length > 1 ? `<button class="btn primary" data-act="fix-issues" style="margin-left:auto">${tr('Napraw wszystkie', 'Fix all')}</button>` : ''}
    <button class="btn" data-act="clear-issues" ${issues.filter((i) => i.fix).length > 1 ? '' : 'style="margin-left:auto"'} ${issues.length ? '' : 'disabled'}>${tr('Wyczyść listę', 'Clear list')}</button></div>
    <p class="hint">${tr(
      'Pliki, których gra nie umie zagrać. Naprawa zmienia nazwę źle nazwanego ZIP-a, a resztę przenosi do kosza, skąd można ją przywrócić. Usunięte pliki znikają z listy same.',
      'Files the game cannot play. A fix renames a ZIP with a wrong name and moves the rest to the bin, from which they can be restored. Deleted files leave the list by themselves.',
    )}</p>
    ${
      issues.length
        ? `<div class="table-wrap"><table><tbody>${issues
            .map((i, n) => `<tr><td class="wrap-cell"><b>${esc(i.path)}</b><div class="muted small">${esc(i.message)}${i.what === 'xbox' ? ` ${tr('To paczka Rock Band z Xboksa, gra jej nie czyta.', 'This is a Rock Band package from an Xbox, the game cannot read it.')}` : i.what === 'empty' ? ` ${tr('Plik jest pusty.', 'The file is empty.')}` : ''} · ${dateTime(i.first)}</div></td>
              <td class="n">${i.fix ? `<button class="btn small ${i.fix === 'trash' ? 'danger' : 'primary'}" data-fix="${n}">${i.fix === 'zip' ? tr('Zmień na .zip', 'Rename to .zip') : tr('Do kosza', 'Move to the bin')}</button>` : `<span class="muted small">${tr('tylko do odczytu', 'read-only')}</span>`}</td></tr>`)
            .join('')}</tbody></table></div>`
        : `<p class="empty">${tr('Brak problemów. Wszystkie pliki da się grać.', 'No problems. All files are playable.')}</p>`
    }</section>
    </div>
    <section class="card">
    <div class="toolbar">
      <input type="search" id="song-q" placeholder="${tr('Szukaj: tytuł, wykonawca, charter, plik…', 'Search: title, artist, charter, file…')}" value="${esc(songF.q)}" style="min-width:420px">
      <div class="chips">${(
        [
          ['all', tr('Wszystkie', 'All')],
          ['hidden', `${tr('Ukryte', 'Hidden')} (${hiddenN})`],
          ['problem', `${tr('Z problemem', 'With a problem')} (${problemN})`],
        ] as const
      )
        .map(([id, l]) => `<button class="chip ${songF.show === id ? 'on' : ''}" data-show="${id}">${esc(l)}</button>`)
        .join('')}</div>
      <label style="margin-left:auto">${tr('Sortuj', 'Sort')}<select id="song-sort">${(
        [
          ['artist', tr('Wykonawca', 'Artist')],
          ['title', tr('Tytuł', 'Title')],
          ['mtime', tr('Najnowsze', 'Newest')],
          ['plays', tr('Najczęściej grane', 'Most played')],
          ['size', tr('Największe', 'Largest')],
        ] as const
      )
        .map(([id, l]) => `<option value="${id}" ${songF.sort === id ? 'selected' : ''}>${esc(l)}</option>`)
        .join('')}</select></label>
      <button class="btn" data-act="export-csv" title="${esc(tr('Lista po bieżących filtrach, wszystkie strony', 'The list with the current filters, all pages'))}">⬇ CSV</button>
    </div>
    <div class="toolbar feat-bar"><span class="muted small">${tr('Filtry', 'Filters')}:</span><div class="chips">${featChips}</div>${
      Object.keys(songF.feat).length ? `<button class="btn small" data-act="feat-clear">${tr('Wyczyść filtry', 'Clear filters')}</button>` : ''
    }</div>
    <div class="toolbar">
      <button class="btn primary" data-act="upload-files" ${d.writable ? '' : 'disabled'}>⬆ ${tr('Wgraj pliki .sng / .zip', 'Upload .sng / .zip files')}</button>
      <button class="btn" data-act="upload-folder" ${d.writable ? '' : 'disabled'}>⬆ ${tr('Wgraj folder utworu', 'Upload a song folder')}</button>
      <input type="file" id="up-files" multiple accept=".sng,.zip" hidden>
      <input type="file" id="up-folder" webkitdirectory hidden>
      <span class="muted small">${
        d.writable
          ? tr('Pliki trafiają do folderu utworów na serwerze. Istniejących plików nic nie nadpisze.', 'Files go to the song folder on the server. Existing files are never overwritten.')
          : tr(
              'Serwer może tylko czytać folder utworów: wgrywanie i usuwanie są wyłączone. Ukrywanie działa zawsze (nie rusza plików).',
              'The server can only read the song folder: uploading and deleting are off. Hiding always works (it does not touch files).',
            )
      }</span>
    </div>
    ${up}
    <div class="table-wrap"><table class="songs-table"><thead><tr><th></th><th>${tr('Utwór', 'Song')}</th><th>${tr('Plik', 'File')}</th><th class="n">${tr('Gry', 'Games')}</th><th class="n">${tr('Rozmiar', 'Size')}</th><th>${tr('Zmieniony', 'Modified')}</th><th></th></tr></thead>
    <tbody>${pageList.length ? songRows(pageList) : `<tr><td colspan="7" class="empty">${tr('Nic nie pasuje.', 'Nothing matches.')}</td></tr>`}</tbody></table></div>
    ${songPager}
    <p class="hint" style="margin-top:15px">${tr(
      'Ukryty utwór zostaje w folderze, ale gra go nie dostaje (zniknie po najbliższym skanie biblioteki). Usunięty trafia do kosza w folderze utworów i można go przywrócić.',
      'A hidden song stays in the folder, but the game does not get it (it disappears on the next library scan). A deleted song goes to a bin in the song folder and can be restored.',
    )}</p></section>
  <section class="card"><div class="toolbar"><h2 style="margin:0">${tr('Kosz', 'Bin')}</h2>
    <button class="btn danger" data-act="empty-trash" style="margin-left:auto" ${d.trash.length && d.writable ? '' : 'disabled'}>${tr('Opróżnij kosz', 'Empty the bin')}</button></div>
    ${
      d.trash.length
        ? `<div class="table-wrap"><table><tbody>${d.trash
            .map(
              (t) => `<tr><td class="wrap-cell"><b>${esc(t.path)}</b><div class="muted small">${dateTime(t.t)} · ${bytes(t.size)}</div></td>
              <td class="n"><button class="btn small" data-restore="${esc(t.name)}" ${d.writable ? '' : 'disabled'}>${tr('Przywróć', 'Restore')}</button></td></tr>`,
            )
            .join('')}</tbody></table></div>`
        : `<p class="empty">${tr('Kosz jest pusty.', 'The bin is empty.')}</p>`
    }</section>`;
}

function backupTab(): string {
  return `<section class="card" style="max-width:1080px"><h2>${tr('Kopia bazy danych', 'Database backup')}</h2>
    <p class="hint">${tr(
      'Pobiera spójną kopię całej bazy (profile, wyniki, ustawienia graczy, dziennik) jako jeden plik SQLite. Kopia powstaje przy działającym serwerze i nikomu nie przeszkadza.',
      'Downloads a consistent copy of the whole database (profiles, scores, player settings, log) as one SQLite file. It is made while the server runs and does not disturb anyone.',
    )}</p>
    <p class="hint">${tr(
      'Plik zawiera skróty haseł i sesji (nie same hasła). Trzymaj go w bezpiecznym miejscu.',
      'The file contains password and session hashes (not the passwords). Keep it somewhere safe.',
    )}</p>
    <button class="btn primary" data-act="backup">${tr('Pobierz kopię bazy', 'Download backup')}</button>
    ${stats ? `<p class="faint" style="margin-top:15px;font-size:19px">${tr('Rozmiar bazy', 'Database size')}: ${bytes(stats.server.dbBytes)}</p>` : ''}</section>`;
}

function render(): void {
  if (!token) return renderLogin();
  const body = { overview, log: logTab, profiles: profilesTab, scores: scoresTab, library: libraryTab, backup: backupTab }[tab]();
  root.innerHTML = shell(body);
}

// --- Dane ---
async function loadStats(): Promise<void> {
  stats = await call<AdminStats>('/api/admin/stats');
}
async function loadProfiles(): Promise<void> {
  profiles = (await call<{ profiles: AdminProfile[] }>('/api/admin/profiles')).profiles;
}
const dayMs = (v: string, end = false): number => {
  if (!v) return 0;
  const [y, m, d] = v.split('-').map(Number);
  return new Date(y, m - 1, d + (end ? 1 : 0)).getTime();
};
async function loadLog(): Promise<void> {
  const types = LOG_GROUPS.filter((g) => logF.types.has(g.id)).flatMap((g) => g.types);
  const qs = new URLSearchParams({ page: String(logF.page) });
  if (types.length) qs.set('types', types.join(','));
  if (logF.nick) qs.set('nick', logF.nick);
  if (logF.q) qs.set('q', logF.q);
  if (logF.from) qs.set('from', String(dayMs(logF.from)));
  if (logF.to) qs.set('to', String(dayMs(logF.to, true)));
  logData = await call<Page<LogEntry>>(`/api/admin/log?${qs}`);
}
async function loadScores(): Promise<void> {
  scoreData = await call<Page<ScoreRow>>(`/api/admin/scores?${new URLSearchParams({ page: String(scoreF.page), q: scoreF.q })}`);
}
async function loadSongs(): Promise<void> {
  songs = await call<SongList>('/api/admin/songs');
}
/** Pytania o wokalistów idą po jednym na sekundę: karta odświeża się sama, póki jakieś czekają. */
let singerTimer = 0;
async function fixIssues(list: typeof issues): Promise<void> {
  const r = await call<{ fixed: number; failed: number }>('/api/admin/library/fix', 'POST', { paths: list.map((i) => i.path) }).catch(() => null);
  if (!r || r.failed) toast(tr(`Nie udało się naprawić: ${r?.failed ?? list.length}.`, `Could not fix: ${r?.failed ?? list.length}.`), true);
  else toast(list.some((i) => i.fix === 'zip') ? tr('Gotowe. Kliknij „Odśwież”, żeby gra przeczytała zmienione pliki.', 'Done. Click “Refresh” so the game reads the changed files.') : tr('Gotowe.', 'Done.'));
  await Promise.all([loadIssues(), loadSongs()]).catch(() => undefined);
  render();
}
async function loadIssues(): Promise<void> {
  ({ issues, singers, players } = await call<{ issues: typeof issues; singers: typeof singers; players: typeof players }>('/api/admin/library'));
  window.clearTimeout(singerTimer);
  if (singers.left && token)
    singerTimer = window.setTimeout(() => {
      if (tab !== 'library') return;
      // Pole w trakcie pisania i trwający skan zostają w spokoju: przerysowanie dopiero potem.
      void loadIssues().then(() => !scan && document.activeElement?.tagName !== 'INPUT' && render()).catch(() => undefined);
    }, 4000);
}

async function show(t: Tab): Promise<void> {
  tab = t;
  history.replaceState(null, '', `#${t}`);
  render();
  try {
    if (t === 'log') await Promise.all([loadLog(), profiles.length ? null : loadProfiles()]);
    else if (t === 'profiles') await Promise.all([loadProfiles(), stats ? null : loadStats()]);
    else if (t === 'scores') await loadScores();
    else if (t === 'library') await Promise.all([loadIssues(), loadSongs()]);
    else await loadStats();
    if (tab === t) render();
  } catch {
    /* 401 obsłużone w call */
  }
}

async function open(): Promise<void> {
  render();
  try {
    await Promise.all([loadStats(), loadProfiles()]);
    await show(tab);
  } catch {
    /* jw. */
  }
}

// --- Profil: szczegóły i działania ---
async function profileDialog(id: string): Promise<void> {
  type Detail = {
    id: string;
    nick: string;
    created: number;
    scores: number;
    sessions: { created: number; lastSeen: number }[];
    prefs: Record<string, unknown> | null;
    look?: { avatar: number; bio: string; fav: { title: string; artist: string } | null };
  };
  let d: Detail;
  try {
    d = await call<Detail>(`/api/admin/profiles/${id}`);
  } catch (e) {
    toast(errText(e), true);
    return;
  }
  const pr = d.prefs as { noteSpeed?: number; colorblind?: boolean; autoUltra?: boolean; missMute?: boolean; missMuteV?: number; controlProfiles?: { name: string }[]; calibration?: Record<string, number> } | null;
  const on = (v?: boolean): string => (v ? tr('tak', 'yes') : tr('nie', 'no'));
  const prefsHtml = pr
    ? `<dt>${tr('Prędkość nut', 'Note speed')}</dt><dd>${pr.noteSpeed ?? '–'}×</dd>
       <dt>${tr('Daltoniści', 'Colorblind')}</dt><dd>${on(pr.colorblind)}</dd>
       <dt>${tr('Automatyczne Ultra', 'Auto Ultra')}</dt><dd>${on(pr.autoUltra !== false)}</dd>
       <dt>${tr('Wyciszanie przy pudle', 'Mute on miss')}</dt><dd>${on(pr.missMuteV === 2 ? pr.missMute !== false : true)}</dd>
       <dt>${tr('Profile sterowania', 'Control profiles')}</dt><dd>${esc((pr.controlProfiles ?? []).map((c) => c.name).join(', ') || '–')}</dd>
       <dt>${tr('Kalibracja', 'Calibration')}</dt><dd>${
         Object.values(pr.calibration ?? {}).length
           ? Object.values(pr.calibration ?? {})
               .map((v) => `${v} ms`)
               .join(', ')
           : '–'
       }</dd>`
    : `<dt>${tr('Ustawienia', 'Settings')}</dt><dd class="muted">${tr('domyślne (gracz niczego nie zmieniał)', 'defaults (nothing changed)')}</dd>`;
  const r = await dialog(
    `<h3>${esc(d.nick)}</h3><dl>
      <dt>${tr('Założony', 'Created')}</dt><dd>${dateTime(d.created)}</dd>
      <dt>${tr('Zapisane wyniki', 'Stored scores')}</dt><dd>${num(d.scores)}</dd>
      <dt>${tr('Grafika profilu', 'Profile picture')}</dt><dd>${d.look?.avatar ? `<img class="avatar big" src="/api/avatar?nick=${encodeURIComponent(d.nick)}&v=${d.look.avatar}" alt="">` : '–'}</dd>
      <dt>${tr('Opis', 'Description')}</dt><dd style="white-space:pre-line">${d.look?.bio ? esc(d.look.bio) : '–'}</dd>
      <dt>${tr('Otwarte sesje', 'Open sessions')}</dt><dd>${d.sessions.length ? d.sessions.map((s) => `${tr('ostatnio', 'last')} ${ago(s.lastSeen)}`).join('<br>') : '–'}</dd>
      ${prefsHtml}</dl>`,
    [
      { label: tr('Zmień hasło', 'Change password'), value: 'password' },
      { label: tr('Wyloguj wszędzie', 'Log out everywhere'), value: 'sessions' },
      { label: tr('Resetuj ustawienia', 'Reset settings'), value: 'prefs' },
      ...(d.look?.avatar ? [{ label: tr('Usuń grafikę', 'Remove picture'), value: 'avatar' }] : []),
      ...(d.look?.bio ? [{ label: tr('Usuń opis', 'Remove description'), value: 'bio' }] : []),
      { label: tr('Usuń profil', 'Delete profile'), value: 'delete', cls: 'danger' },
      { label: tr('Zamknij', 'Close'), value: 'cancel' },
    ],
  );
  if (!r) return;
  try {
    if (r.value === 'password') {
      const p = await dialog(
        `<h3>${tr('Nowe hasło', 'New password')}: ${esc(d.nick)}</h3><input type="password" name="password" autocomplete="new-password" style="width:100%" placeholder="${tr('min. 4 znaki', 'min. 4 characters')}">
         <p class="hint" style="margin-top:12px">${tr('Gracz zostanie wylogowany na wszystkich urządzeniach.', 'The player is logged out on all devices.')}</p>`,
        [
          { label: tr('Anuluj', 'Cancel'), value: 'cancel' },
          { label: tr('Zapisz', 'Save'), value: 'ok', cls: 'primary' },
        ],
      );
      if (!p) return;
      await call(`/api/admin/profiles/${id}/password`, 'POST', { password: p.fields.password });
      toast(tr('Hasło zmienione.', 'Password changed.'));
    } else if (r.value === 'avatar' || r.value === 'bio') {
      await call(`/api/admin/profiles/${id}/${r.value}`, 'DELETE');
      toast(r.value === 'avatar' ? tr('Grafika usunięta.', 'Picture removed.') : tr('Opis usunięty.', 'Description removed.'));
    } else if (r.value === 'sessions') {
      await call(`/api/admin/profiles/${id}/sessions`, 'DELETE');
      toast(tr('Gracz wylogowany na wszystkich urządzeniach.', 'Player logged out on all devices.'));
    } else if (r.value === 'prefs') {
      const c = await dialog(`<h3>${tr('Zresetować ustawienia?', 'Reset settings?')}</h3><p>${tr(
        `Profile sterowania, prędkość nut, kalibracja i reszta ustawień gracza <b>${esc(d.nick)}</b> wrócą do domyślnych.`,
        `Control profiles, note speed, calibration and the rest of <b>${esc(d.nick)}</b>'s settings go back to defaults.`,
      )}</p>`, [
        { label: tr('Anuluj', 'Cancel'), value: 'cancel' },
        { label: tr('Resetuj', 'Reset'), value: 'ok', cls: 'danger' },
      ]);
      if (!c) return;
      await call(`/api/admin/profiles/${id}/prefs`, 'DELETE');
      toast(tr('Ustawienia zresetowane.', 'Settings reset.'));
    } else if (r.value === 'delete') {
      const c = await dialog(
        `<h3>${tr('Usunąć profil', 'Delete profile')} ${esc(d.nick)}?</h3><p>${tr(
          'Nie da się już na niego zalogować, a jego ustawienia znikną. Wyniki zostają na listach pod dawnym nickiem. Tego nie można cofnąć.',
          'It can no longer log in and its settings are removed. Scores stay on the lists under the old nick. This cannot be undone.',
        )}</p>`,
        [
          { label: tr('Anuluj', 'Cancel'), value: 'cancel' },
          { label: tr('Usuń', 'Delete'), value: 'ok', cls: 'danger' },
        ],
      );
      if (!c) return;
      await call(`/api/admin/profiles/${id}`, 'DELETE');
      toast(tr('Profil usunięty.', 'Profile deleted.'));
    }
    await Promise.all([loadProfiles(), loadStats()]);
    render();
  } catch (e) {
    if ((e as { status?: number }).status !== 401) toast(errText(e), true);
  }
}

async function newProfile(): Promise<void> {
  const r = await dialog(
    `<h3>${tr('Nowy profil', 'New profile')}</h3><div style="display:flex;flex-direction:column;gap:15px">
      <input type="text" name="nick" placeholder="${tr('Nick (2–16 znaków)', 'Nick (2–16 characters)')}" maxlength="16">
      <input type="password" name="password" autocomplete="new-password" placeholder="${tr('Hasło (min. 4 znaki)', 'Password (min. 4 characters)')}"></div>`,
    [
      { label: tr('Anuluj', 'Cancel'), value: 'cancel' },
      { label: tr('Załóż', 'Create'), value: 'ok', cls: 'primary' },
    ],
  );
  if (!r) return;
  try {
    await call('/api/admin/profiles', 'POST', { nick: r.fields.nick, password: r.fields.password });
    toast(tr('Profil założony.', 'Profile created.'));
    await Promise.all([loadProfiles(), loadStats()]);
    render();
  } catch (e) {
    if ((e as { status?: number }).status !== 401) toast(errText(e), true);
  }
}

const CHUNK = 900 * 1024; // mniej niż 1 MB: domyślny limit żądania w nginx

/** Wgrywa pliki w kawałkach; `rel` to ścieżka w folderze utworów. */
async function uploadFiles(items: { file: File; rel: string }[]): Promise<void> {
  if (!items.length) return;
  let ok = 0;
  const failed: string[] = [];
  for (let i = 0; i < items.length; i++) {
    const { file, rel } = items[i];
    upload = { name: rel, done: 0, total: file.size, files: items.length, current: i + 1 };
    render();
    try {
      let offset = 0;
      for (;;) {
        const part = file.slice(offset, offset + CHUNK);
        const r = await fetch(`/api/admin/songs/upload?${new URLSearchParams({ path: rel, offset: String(offset), total: String(file.size) })}`, {
          method: 'POST',
          headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/octet-stream' },
          body: part,
        });
        const j = (await r.json().catch(() => ({}))) as { received?: number; done?: boolean; error?: string };
        if (r.status === 401) throw Object.assign(new Error('401'), { status: 401 });
        if (!r.ok && !(r.status === 409 && j.received != null)) throw Object.assign(new Error(j.error ?? 'upload'), { code: j.error });
        offset = j.received ?? offset + part.size;
        upload.done = offset;
        render();
        if (j.done) break;
      }
      ok++;
    } catch (e) {
      if ((e as { status?: number }).status === 401) {
        upload = null;
        return renderLogin(tr('Sesja administratora wygasła. Zaloguj się ponownie.', 'The administrator session expired. Log in again.'));
      }
      const code = (e as { code?: string }).code;
      failed.push(`${rel}: ${code === 'exists' ? tr('już jest na serwerze', 'already on the server') : code === 'name' ? tr('niedozwolony plik', 'file not allowed') : tr('błąd', 'error')}`);
    }
  }
  upload = null;
  await Promise.all([loadSongs(), loadStats()]).catch(() => undefined);
  render();
  if (failed.length)
    await dialog(`<h3>${tr('Wgrano', 'Uploaded')} ${ok} / ${items.length}</h3><p>${tr('Nie wgrano:', 'Not uploaded:')}</p><ul>${failed.map((f) => `<li>${esc(f)}</li>`).join('')}</ul>`, [
      { label: 'OK', value: 'ok', cls: 'primary' },
    ]);
  else toast(`${tr('Wgrano', 'Uploaded')}: ${ok}. ${tr('Gra zobaczy je po skanie biblioteki serwera.', 'The game sees them after a server library scan.')}`);
}

async function backup(): Promise<void> {
  const r = await fetch('/api/admin/backup', { headers: { Authorization: `Bearer ${token}` } });
  if (!r.ok) {
    toast(tr('Nie udało się zrobić kopii.', 'Could not make the backup.'), true);
    return;
  }
  const name = /filename="([^"]+)"/.exec(r.headers.get('content-disposition') ?? '')?.[1] ?? 'ultrahero.db';
  const url = URL.createObjectURL(await r.blob());
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 5000);
  toast(tr('Kopia pobrana.', 'Backup downloaded.'));
}

// --- Zdarzenia ---
root.addEventListener('click', async (e) => {
  const el = e.target as HTMLElement;
  const lang = el.closest<HTMLElement>('[data-lang]');
  if (lang) {
    setLang(lang.dataset.lang as 'pl' | 'en');
    render();
    return;
  }
  const t = el.closest<HTMLElement>('[data-tab]');
  if (t) return void show(t.dataset.tab as Tab);
  const g = el.closest<HTMLElement>('[data-group]');
  if (g) {
    const id = g.dataset.group!;
    if (logF.types.has(id)) logF.types.delete(id);
    else logF.types.add(id);
    logF.page = 0;
    await loadLog().catch(() => undefined);
    return render();
  }
  const pg = el.closest<HTMLElement>('[data-page]');
  if (pg) {
    const [what, n] = pg.dataset.page!.split(':');
    if (what === 'log') {
      logF.page = Number(n);
      await loadLog().catch(() => undefined);
    } else {
      scoreF.page = Number(n);
      await loadScores().catch(() => undefined);
    }
    render();
    return window.scrollTo({ top: 0, behavior: 'smooth' });
  }
  const pr = el.closest<HTMLElement>('[data-profile]');
  if (pr) return void profileDialog(pr.dataset.profile!);
  const ds = el.closest<HTMLElement>('[data-del-score]');
  if (ds) {
    const row = scoreData?.entries.find((s) => s.id === Number(ds.dataset.delScore));
    if (!row) return;
    const c = await dialog(
      `<h3>${tr('Usunąć wynik?', 'Delete score?')}</h3><p><b>${esc(row.nick)}</b>: ${esc(row.title)} (${esc(INSTR(row.instrument))} · ${esc(DIFF(row.difficulty))}), ${num(row.score)} ${tr('pkt', 'pts')}, ${dateTime(row.date)}.</p>
       <p class="hint">${tr('Tego nie można cofnąć.', 'This cannot be undone.')}</p>`,
      [
        { label: tr('Anuluj', 'Cancel'), value: 'cancel' },
        { label: tr('Usuń', 'Delete'), value: 'ok', cls: 'danger' },
      ],
    );
    if (!c) return;
    try {
      await call(`/api/admin/scores/${row.id}`, 'DELETE');
      toast(tr('Wynik usunięty.', 'Score deleted.'));
      await Promise.all([loadScores(), loadStats()]);
      render();
    } catch (ex) {
      if ((ex as { status?: number }).status !== 401) toast(errText(ex), true);
    }
    return;
  }
  const sh = el.closest<HTMLElement>('[data-show]');
  if (sh) {
    songF.show = sh.dataset.show as typeof songF.show;
    songF.page = 0;
    return render();
  }
  const ft = el.closest<HTMLElement>('[data-feat]');
  if (ft) {
    const id = ft.dataset.feat!;
    const v = songF.feat[id];
    if (v === 1) songF.feat[id] = -1;
    else if (v === -1) delete songF.feat[id];
    else songF.feat[id] = 1;
    songF.page = 0;
    return render();
  }
  const sp = el.closest<HTMLElement>('[data-spage]');
  if (sp) {
    songF.page = Number(sp.dataset.spage);
    render();
    document.querySelector('.songs-table')?.scrollIntoView({ block: 'start' });
    return;
  }
  const hd = el.closest<HTMLElement>('[data-hide]');
  if (hd) {
    try {
      await call('/api/admin/songs/hide', 'POST', { path: hd.dataset.hide, hidden: hd.dataset.h === '1' });
      await loadSongs();
      render();
    } catch {
      /* 401 */
    }
    return;
  }
  const dl = el.closest<HTMLElement>('[data-del-song]');
  if (dl) {
    const p = dl.dataset.delSong!;
    const song = songs?.songs.find((x) => x.path === p);
    const c = await dialog(
      `<h3>${tr('Usunąć utwór?', 'Delete song?')}</h3><p><b>${esc(song?.title ?? p)}</b>${song?.artist ? ` – ${esc(song.artist)}` : ''}</p><p class="muted">${esc(p)}</p>
       <p class="hint">${tr('Utwór trafi do kosza w folderze utworów; możesz go przywrócić, dopóki nie opróżnisz kosza.', 'The song goes to the bin in the song folder; you can restore it until you empty the bin.')}</p>`,
      [
        { label: tr('Anuluj', 'Cancel'), value: 'cancel' },
        { label: tr('Do kosza', 'Move to bin'), value: 'ok', cls: 'danger' },
      ],
    );
    if (!c) return;
    try {
      await call('/api/admin/songs/delete', 'POST', { path: p });
      toast(tr('Utwór w koszu.', 'Song moved to the bin.'));
    } catch (ex) {
      if ((ex as { status?: number }).status !== 401) toast(errText(ex), true);
    }
    await loadSongs().catch(() => undefined);
    return render();
  }
  const rs = el.closest<HTMLElement>('[data-restore]');
  if (rs) {
    try {
      await call('/api/admin/songs/restore', 'POST', { name: rs.dataset.restore });
      toast(tr('Utwór przywrócony.', 'Song restored.'));
    } catch (ex) {
      const code = (ex as { code?: string }).code;
      if ((ex as { status?: number }).status !== 401) toast(code === 'exists' ? tr('Na tym miejscu jest już inny plik.', 'Another file is already there.') : errText(ex), true);
    }
    await loadSongs().catch(() => undefined);
    return render();
  }
  const fix = el.closest<HTMLElement>('[data-fix]')?.dataset.fix;
  if (fix !== undefined) return void fixIssues([issues[Number(fix)]]);
  const act = el.closest<HTMLElement>('[data-act]')?.dataset.act;
  if (act === 'logout') {
    await api('/api/admin/logout', { method: 'POST', body: {}, token }).catch(() => undefined);
    token = null;
    sessionStorage.removeItem(TOKEN_KEY);
    renderLogin();
  } else if (act === 'new-profile') void newProfile();
  else if (act === 'backup') void backup();
  else if (act === 'log-clear') {
    Object.assign(logF, { nick: '', q: '', from: '', to: '', page: 0 });
    logF.types.clear();
    await loadLog().catch(() => undefined);
    render();
  } else if (act === 'export-csv') {
    if (songs) exportCsv(filteredSongs(songs));
  } else if (act === 'feat-clear') {
    songF.feat = {};
    songF.page = 0;
    render();
  } else if (act === 'upload-files') {
    document.querySelector<HTMLInputElement>('#up-files')?.click();
  } else if (act === 'upload-folder') {
    document.querySelector<HTMLInputElement>('#up-folder')?.click();
  } else if (act === 'empty-trash') {
    const n = songs?.trash.length ?? 0;
    const c = await dialog(
      `<h3>${tr('Opróżnić kosz?', 'Empty the bin?')}</h3><p>${tr(`${n} utworów zostanie usuniętych z dysku na zawsze. Tego nie można cofnąć.`, `${n} songs are deleted from the disk for good. This cannot be undone.`)}</p>`,
      [
        { label: tr('Anuluj', 'Cancel'), value: 'cancel' },
        { label: tr('Usuń na zawsze', 'Delete for good'), value: 'ok', cls: 'danger' },
      ],
    );
    if (!c) return;
    await call('/api/admin/songs/trash', 'DELETE').catch(() => undefined);
    await loadSongs().catch(() => undefined);
    render();
  } else if (act === 'singers') {
    await call('/api/admin/singers', 'PUT', { on: !singers.on }).catch(() => undefined);
    await loadIssues().catch(() => undefined);
    render();
  } else if (act === 'scan' || act === 'scan-all') void scanLibrary(act === 'scan-all');
  else if (act === 'singers-again') {
    await call('/api/admin/singers', 'POST', {}).catch(() => undefined);
    await loadIssues().catch(() => undefined);
    render();
  } else if (act === 'fix-issues') {
    const list = issues.filter((i) => i.fix), bin = list.filter((i) => i.fix === 'trash').length;
    const c = await dialog(`<h3>${tr('Naprawić wszystkie?', 'Fix all?')}</h3><p>${tr(`Do kosza: ${bin}, zmiana na .zip: ${list.length - bin}. Z kosza można je przywrócić.`, `To the bin: ${bin}, renamed to .zip: ${list.length - bin}. They can be restored from the bin.`)}</p>`, [
      { label: tr('Anuluj', 'Cancel'), value: 'cancel' },
      { label: tr('Napraw', 'Fix'), value: 'ok', cls: 'primary' },
    ]);
    if (c) await fixIssues(list);
  } else if (act === 'clear-issues') {
    const c = await dialog(`<h3>${tr('Wyczyścić listę problemów?', 'Clear the problem list?')}</h3><p>${tr('Pliki, które dalej są złe, gra zgłosi przy następnym skanie.', 'Files that are still broken will be reported on the next scan.')}</p>`, [
      { label: tr('Anuluj', 'Cancel'), value: 'cancel' },
      { label: tr('Wyczyść', 'Clear'), value: 'ok', cls: 'primary' },
    ]);
    if (!c) return;
    await call('/api/admin/library', 'DELETE').catch(() => undefined);
    await Promise.all([loadIssues(), loadStats(), loadSongs()]).catch(() => undefined);
    render();
  }
});
root.addEventListener('submit', async (e) => {
  const f = e.target as HTMLFormElement;
  if (f.id === 'log-f') {
    e.preventDefault();
    const v = (n: string): string => (f.elements.namedItem(n) as HTMLInputElement).value.trim();
    Object.assign(logF, { nick: v('nick'), q: v('q'), from: v('from'), to: v('to'), page: 0 });
    await loadLog().catch(() => undefined);
    render();
  } else if (f.id === 'score-f') {
    e.preventDefault();
    scoreF.q = (f.elements.namedItem('q') as HTMLInputElement).value.trim();
    scoreF.page = 0;
    await loadScores().catch(() => undefined);
    render();
  }
});
root.addEventListener('change', (e) => {
  const el = e.target as HTMLInputElement;
  if (el.dataset.player) {
    void call<typeof players>('/api/admin/players', 'PUT', { [el.dataset.player]: el.checked })
      .then((p) => {
        players = p;
        toast(tr('Zapisane. Gracze zobaczą zmianę po odświeżeniu gry.', 'Saved. Players see the change after they reload the game.'));
      })
      .catch((ex) => {
        el.checked = !el.checked;
        if ((ex as { status?: number }).status !== 401) toast(errText(ex), true);
      });
    return;
  }
  if (el.id === 'song-sort') {
    songF.sort = (el as unknown as HTMLSelectElement).value as typeof songF.sort;
    songF.page = 0;
    render();
  } else if (el.id === 'up-files' && el.files) {
    void uploadFiles([...el.files].map((f) => ({ file: f, rel: f.name })));
  } else if (el.id === 'up-folder' && el.files) {
    // Folder utworu: tylko pliki, które należą do utworu (chart, song.ini, audio, okładka).
    const ok = /^(notes\.(mid|chart)|song\.ini|album\.(png|jpe?g)|.+\.(ogg|opus|mp3|wav))$/i;
    const files = [...el.files].filter((f) => ok.test(f.name));
    if (!files.some((f) => /^notes\.(mid|chart)$/i.test(f.name))) {
      toast(tr('W folderze nie ma notes.chart ani notes.mid.', 'The folder has no notes.chart or notes.mid.'), true);
      return;
    }
    void uploadFiles(files.map((f) => ({ file: f, rel: f.webkitRelativePath || f.name })));
  }
});
root.addEventListener('input', (e) => {
  const el = e.target as HTMLInputElement;
  if (el.id === 'song-q') {
    songF.q = el.value;
    songF.page = 0;
    const pos = el.selectionStart;
    render();
    const again = document.getElementById('song-q') as HTMLInputElement;
    again.focus();
    again.setSelectionRange(pos, pos);
    return;
  }
  if (el.id !== 'profile-q') return;
  profileQuery = el.value;
  const pos = el.selectionStart;
  render();
  const again = document.getElementById('profile-q') as HTMLInputElement;
  again.focus();
  again.setSelectionRange(pos, pos);
});
bindTips(root);
// Adres z #zakładką (np. /admin#log) działa też przy zmianie samego # w otwartej stronie.
window.addEventListener('hashchange', () => {
  const t = location.hash.slice(1) as Tab;
  if (token && t && t !== tab) void show(t);
});

if (token) void open();
else renderLogin();
