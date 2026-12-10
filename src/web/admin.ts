// Strona /admin (autor 2026-12-10): panel administratora w przeglądarce, poza grą. Hasło administratora
// serwera, potem zakładki: przegląd ze statystykami, dziennik z filtrami, profile, wyniki, biblioteka, kopia bazy.
// SPDX-License-Identifier: GPL-3.0-or-later

import { DIFF, INSTR, LOGO, MODE, VERSION, ago, api, date, dateTime, esc, header, num, pct, setLang, stars, tile, tr } from './common';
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
let issues: { path: string; message: string; first: number }[] = [];

// --- Teksty dziennika (jak w grze, kolory te same) ---
const LOG_GROUPS: { id: string; label: () => string; types: string[] }[] = [
  { id: 'login', label: () => tr('Logowania', 'Logins'), types: ['login', 'created', 'logout'] },
  { id: 'fail', label: () => tr('Nieudane logowania', 'Failed logins'), types: ['loginFail', 'adminFail'] },
  { id: 'play', label: () => tr('Gry', 'Games'), types: ['play'] },
  { id: 'library', label: () => tr('Biblioteka', 'Library'), types: ['library'] },
  { id: 'admin', label: () => tr('Administrator', 'Administrator'), types: ['admin', 'adminCreate', 'adminPassword', 'adminDelete', 'adminScore', 'adminPrefs', 'adminSessions', 'adminBackup'] },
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
    case 'loginFail':
      return { cls: 'bad', html: `${tr('Nieudane logowanie', 'Failed login')}: ${n}` };
    case 'play': {
      const who = (e.nicks ?? []).map((x) => `<b>${esc(x)}</b>`).join(', ');
      const mode = e.mode && e.mode !== 'solo' ? ` <span class="pill">${esc(MODE(e.mode))}</span>` : '';
      return { cls: 'play', html: `${who} ${(e.nicks?.length ?? 0) > 1 ? tr('grają', 'play') : tr('gra', 'plays')}: ${esc(e.title)}${e.artist ? ` – ${esc(e.artist)}` : ''}${mode}` };
    }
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
  root.innerHTML = `<div class="login"><img src="${LOGO}" alt="Ultra Hero"><h1 style="font:400 28px 'New Rocker',serif;color:var(--gold);margin:10px 0 0">${tr('Panel administratora', 'Administrator panel')}</h1>
    <form id="login"><input type="password" name="password" autocomplete="current-password" placeholder="${tr('Hasło administratora', 'Administrator password')}" required autofocus>
    <button class="btn primary" type="submit">${tr('Zaloguj', 'Log in')}</button><div class="error">${esc(msg)}</div></form>
    <p class="faint" style="font-size:13px">${tr('Hasło administratora serwera, to samo co w panelu w grze.', 'The server administrator password, the same as in the in-game panel.')}</p>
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
    { id: 'library', label: tr('Biblioteka', 'Library'), count: stats?.libraryIssues },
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
      ${columns(dayBars(s.failsPerDay), { aria: tr('Nieudane logowania', 'Failed logins'), labelEvery: 5, color: SERIES.violet })}</section>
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
    <p class="hint" style="margin-top:10px">${tr(
      'Usunięcie profilu zostawia jego wyniki na listach najlepszych wyników pod dawnym nickiem.',
      'Deleting a profile keeps its scores on the high-score lists under the old nick.',
    )}</p></section>`;
}

function scoresTab(): string {
  const d = scoreData;
  return `<section class="card">
    <form class="toolbar" id="score-f"><input type="search" name="q" value="${esc(scoreF.q)}" placeholder="${tr('Szukaj: nick, tytuł, wykonawca…', 'Search: nick, title, artist…')}" style="min-width:280px">
      <button class="btn primary" type="submit">${tr('Szukaj', 'Search')}</button></form>
    <p class="hint">${tr(
      'Wszystkie zapisane wyniki (do 5 najlepszych na gracza i partię), najnowsze na górze. Usunięcie przyda się np. po grze na autoplay albo na cudzym profilu.',
      'All stored scores (up to 5 best per player and part), newest first. Deleting helps e.g. after an autoplay game or a game on someone else’s profile.',
    )}</p>
    <div class="table-wrap"><table><thead><tr><th>${tr('Kiedy', 'When')}</th><th>${tr('Gracz', 'Player')}</th><th>${tr('Utwór', 'Song')}</th><th>${tr('Partia', 'Part')}</th>
      <th class="n">${tr('Wynik', 'Score')}</th><th>${tr('Ranga', 'Rank')}</th><th>${tr('Gwiazdki', 'Stars')}</th><th class="n">${tr('Celność', 'Accuracy')}</th><th></th></tr></thead><tbody>${
        d?.entries.length
          ? d.entries
              .map(
                (s) => `<tr><td class="muted">${dateTime(s.date)}</td><td class="nick">${esc(s.nick)}${s.deleted ? ` <span class="pill">${tr('usunięty', 'deleted')}</span>` : ''}</td>
            <td class="wrap-cell"><b>${esc(s.title)}</b> <span class="muted">${esc(s.artist)}</span></td><td class="muted">${esc(INSTR(s.instrument))} · ${esc(DIFF(s.difficulty))}</td>
            <td class="n">${num(s.score)}</td><td><span class="rank rank-${esc(s.rank)}">${esc(s.rank)}</span></td><td>${stars(Math.min(5, s.stars))}</td><td class="n">${pct(s.accuracy)}</td>
            <td class="n"><button class="btn small danger" data-del-score="${s.id}">${tr('Usuń', 'Delete')}</button></td></tr>`,
              )
              .join('')
          : `<tr><td colspan="9" class="empty">${d ? tr('Brak wyników.', 'No scores.') : tr('Wczytywanie…', 'Loading…')}</td></tr>`
      }</tbody></table></div>${pager(d, 'scores')}</section>`;
}

function libraryTab(): string {
  return `<section class="card"><div class="toolbar"><h2 style="margin:0">${tr('Problemy w bibliotece utworów', 'Song library problems')}</h2>
    <button class="btn" data-act="clear-issues" style="margin-left:auto" ${issues.length ? '' : 'disabled'}>${tr('Wyczyść listę', 'Clear list')}</button></div>
    <p class="hint">${tr(
      'Pliki z folderu utworów, których gra nie umie zagrać. Zgłasza je gra przy skanie biblioteki z zalogowanym profilem. Po wyczyszczeniu listy pliki, które dalej są złe, wrócą przy następnym skanie.',
      'Files in the song folder the game cannot play. The game reports them when it scans the library with a logged-in profile. After clearing, files that are still broken come back on the next scan.',
    )}</p>
    <div class="table-wrap"><table><thead><tr><th>${tr('Plik', 'File')}</th><th>${tr('Problem', 'Problem')}</th><th>${tr('Zgłoszony', 'Reported')}</th></tr></thead><tbody>${
      issues.length
        ? issues.map((i) => `<tr><td class="wrap-cell"><b>${esc(i.path)}</b></td><td class="wrap-cell muted">${esc(i.message)}</td><td class="muted">${dateTime(i.first)}</td></tr>`).join('')
        : `<tr><td colspan="3" class="empty">${tr('Brak problemów. Wszystkie pliki da się grać.', 'No problems. All files are playable.')}</td></tr>`
    }</tbody></table></div></section>`;
}

function backupTab(): string {
  return `<section class="card" style="max-width:720px"><h2>${tr('Kopia bazy danych', 'Database backup')}</h2>
    <p class="hint">${tr(
      'Pobiera spójną kopię całej bazy (profile, wyniki, ustawienia graczy, dziennik) jako jeden plik SQLite. Kopia powstaje przy działającym serwerze i nikomu nie przeszkadza.',
      'Downloads a consistent copy of the whole database (profiles, scores, player settings, log) as one SQLite file. It is made while the server runs and does not disturb anyone.',
    )}</p>
    <p class="hint">${tr(
      'Plik zawiera skróty haseł i sesji (nie same hasła). Trzymaj go w bezpiecznym miejscu.',
      'The file contains password and session hashes (not the passwords). Keep it somewhere safe.',
    )}</p>
    <button class="btn primary" data-act="backup">${tr('Pobierz kopię bazy', 'Download backup')}</button>
    ${stats ? `<p class="faint" style="margin-top:10px;font-size:13px">${tr('Rozmiar bazy', 'Database size')}: ${bytes(stats.server.dbBytes)}</p>` : ''}</section>`;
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
async function loadIssues(): Promise<void> {
  issues = (await call<{ issues: typeof issues }>('/api/admin/library')).issues;
}

async function show(t: Tab): Promise<void> {
  tab = t;
  history.replaceState(null, '', `#${t}`);
  render();
  try {
    if (t === 'log') await Promise.all([loadLog(), profiles.length ? null : loadProfiles()]);
    else if (t === 'profiles') await Promise.all([loadProfiles(), stats ? null : loadStats()]);
    else if (t === 'scores') await loadScores();
    else if (t === 'library') await loadIssues();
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
  type Detail = { id: string; nick: string; created: number; scores: number; sessions: { created: number; lastSeen: number }[]; prefs: Record<string, unknown> | null };
  let d: Detail;
  try {
    d = await call<Detail>(`/api/admin/profiles/${id}`);
  } catch (e) {
    toast(errText(e), true);
    return;
  }
  const pr = d.prefs as { noteSpeed?: number; colorblind?: boolean; autoUltra?: boolean; missMute?: boolean; controlProfiles?: { name: string }[]; calibration?: Record<string, number> } | null;
  const on = (v?: boolean): string => (v ? tr('tak', 'yes') : tr('nie', 'no'));
  const prefsHtml = pr
    ? `<dt>${tr('Prędkość nut', 'Note speed')}</dt><dd>${pr.noteSpeed ?? '–'}×</dd>
       <dt>${tr('Daltoniści', 'Colorblind')}</dt><dd>${on(pr.colorblind)}</dd>
       <dt>${tr('Automatyczne Ultra', 'Auto Ultra')}</dt><dd>${on(pr.autoUltra !== false)}</dd>
       <dt>${tr('Wyciszanie przy pudle', 'Mute on miss')}</dt><dd>${on(pr.missMute)}</dd>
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
      <dt>${tr('Otwarte sesje', 'Open sessions')}</dt><dd>${d.sessions.length ? d.sessions.map((s) => `${tr('ostatnio', 'last')} ${ago(s.lastSeen)}`).join('<br>') : '–'}</dd>
      ${prefsHtml}</dl>`,
    [
      { label: tr('Zmień hasło', 'Change password'), value: 'password' },
      { label: tr('Wyloguj wszędzie', 'Log out everywhere'), value: 'sessions' },
      { label: tr('Resetuj ustawienia', 'Reset settings'), value: 'prefs' },
      { label: tr('Usuń profil', 'Delete profile'), value: 'delete', cls: 'danger' },
      { label: tr('Zamknij', 'Close'), value: 'cancel' },
    ],
  );
  if (!r) return;
  try {
    if (r.value === 'password') {
      const p = await dialog(
        `<h3>${tr('Nowe hasło', 'New password')}: ${esc(d.nick)}</h3><input type="password" name="password" autocomplete="new-password" style="width:100%" placeholder="${tr('min. 4 znaki', 'min. 4 characters')}">
         <p class="hint" style="margin-top:8px">${tr('Gracz zostanie wylogowany na wszystkich urządzeniach.', 'The player is logged out on all devices.')}</p>`,
        [
          { label: tr('Anuluj', 'Cancel'), value: 'cancel' },
          { label: tr('Zapisz', 'Save'), value: 'ok', cls: 'primary' },
        ],
      );
      if (!p) return;
      await call(`/api/admin/profiles/${id}/password`, 'POST', { password: p.fields.password });
      toast(tr('Hasło zmienione.', 'Password changed.'));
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
    `<h3>${tr('Nowy profil', 'New profile')}</h3><div style="display:flex;flex-direction:column;gap:10px">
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
  } else if (act === 'clear-issues') {
    const c = await dialog(`<h3>${tr('Wyczyścić listę problemów?', 'Clear the problem list?')}</h3><p>${tr('Pliki, które dalej są złe, gra zgłosi przy następnym skanie.', 'Files that are still broken will be reported on the next scan.')}</p>`, [
      { label: tr('Anuluj', 'Cancel'), value: 'cancel' },
      { label: tr('Wyczyść', 'Clear'), value: 'ok', cls: 'primary' },
    ]);
    if (!c) return;
    await call('/api/admin/library', 'DELETE').catch(() => undefined);
    await Promise.all([loadIssues(), loadStats()]).catch(() => undefined);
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
root.addEventListener('input', (e) => {
  const el = e.target as HTMLInputElement;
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
