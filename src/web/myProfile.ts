// „Mój profil” na /stats (autor 2026-12-17/18, 0.4.45): gracz loguje się tym samym nickiem i hasłem co w grze
// i zarządza swoim profilem. Za darmo: grafika profilu, opis „o mnie”, ulubiony utwór, hasło, inne urządzenia.
// Rzeczy za Ultcoiny: zakładka Sklep (`shop.ts`).
// SPDX-License-Identifier: GPL-3.0-or-later
import { ACHIEVEMENTS } from '../../server/progress.mjs';
import { medal } from '../achIcons';
import { setLanguage, t as tGame, type TKey } from '../i18n';
import { framed, pageLook } from '../nickLook';
import { api, esc, lang, tr } from './common';

export interface Look {
  /** Wersja grafiki (0 = brak). */
  avatar: number;
  bio: string;
  fav: { title: string; artist: string } | null;
  /** Kolor strony gracza i osiągnięcia w gablocie (0.5.80). */
  accent?: string;
  showcase?: string[];
}

/** Token strony /stats: osobny od gry, tylko w tej karcie (jak panel administratora). */
const TOKEN_KEY = 'ultrahero.statsToken';
const NICK_KEY = 'ultrahero.statsNick';
export const BIO_MAX = 300;
/** Kolory strony (`.ac-…` w web.css), te same co `ACCENTS` w server.mjs. */
const ACCENTS = ['', 'ember', 'gold', 'lime', 'mint', 'violet', 'pink', 'red', 'steel'];
const SHOWCASE_MAX = 6;
/** Grafika: kwadrat 128 px, najwyżej 64 KB (serwer sprawdza to samo). */
const AVATAR_PX = 128;
const AVATAR_MAX = 64 * 1024;

export const me = {
  token: sessionStorage.getItem(TOKEN_KEY),
  nick: sessionStorage.getItem(NICK_KEY) ?? '',
  look: null as Look | null,
  sessions: 0,
  achievements: [] as string[],
  songs: null as { title: string; artist: string }[] | null,
  error: '',
  note: '',
  busy: false,
};

export const loggedIn = (): boolean => !!me.token;

/** Adres grafiki profilu (wersja w adresie: nowa grafika = nowy adres, stara może zostać w pamięci przeglądarki). */
export const avatarUrl = (nick: string, v: number): string => `/api/avatar?nick=${encodeURIComponent(nick)}&v=${v}`;

/** Grafika albo kółko z pierwszą literą nicku, gdy jej nie ma. */
export function avatarHtml(nick: string, v: number | undefined, cls = ''): string {
  return v
    ? `<img class="avatar ${cls}" src="${esc(avatarUrl(nick, v))}" alt="" loading="lazy">`
    : `<span class="avatar none ${cls}" aria-hidden="true">${esc(nick.slice(0, 1).toUpperCase())}</span>`;
}

function saveToken(token: string | null, nick = me.nick): void {
  me.token = token;
  me.nick = nick;
  if (token) {
    sessionStorage.setItem(TOKEN_KEY, token);
    sessionStorage.setItem(NICK_KEY, nick);
  } else {
    sessionStorage.removeItem(TOKEN_KEY);
    sessionStorage.removeItem(NICK_KEY);
    me.look = null;
  }
}

/** Wczytuje własny profil; wygasła sesja = wylogowanie. */
export async function loadMe(): Promise<void> {
  if (!me.token) return;
  try {
    const r = await api<{ profile: { nick: string }; look: Look; sessions: number; achievements?: string[] }>('/api/profile/look', { token: me.token });
    me.achievements = r.achievements ?? [];
    me.look = r.look;
    me.sessions = r.sessions;
    saveToken(me.token, r.profile.nick);
  } catch (e) {
    if ((e as { status?: number }).status === 401) saveToken(null);
  }
  if (!me.songs) void loadSongs();
}

async function loadSongs(): Promise<void> {
  try {
    const r = await api<{ songs: { meta?: { name?: string; artist?: string } }[] }>('/api/library/index');
    const seen = new Set<string>();
    me.songs = r.songs
      .map((s) => ({ title: String(s.meta?.name ?? '').trim(), artist: String(s.meta?.artist ?? '').trim() }))
      .filter((s) => s.title && !seen.has(`${s.title}|${s.artist}`) && seen.add(`${s.title}|${s.artist}`))
      .sort((a, b) => a.title.localeCompare(b.title));
  } catch {
    me.songs = [];
  }
}

const favText = (f: Look['fav']): string => (f ? (f.artist ? `${f.title} — ${f.artist}` : f.title) : '');

export function loginHtml(): string {
  return `<section class="card me-login"><h2>${tr('Zaloguj się', 'Log in')}</h2>
    <p class="hint">${tr('Ten sam nick i hasło co w grze. Po zalogowaniu możesz zmienić grafikę, opis i hasło swojego profilu.', 'The same nick and password as in the game. Once logged in you can change your profile picture, description and password.')}</p>
    <form id="me-login" class="me-form">
      <input type="text" name="nick" autocomplete="username" placeholder="${tr('Nick', 'Nick')}" required maxlength="40" value="${esc(me.nick)}">
      <input type="password" name="password" autocomplete="current-password" placeholder="${tr('Hasło', 'Password')}" required>
      <button class="btn primary" type="submit"${me.busy ? ' disabled' : ''}>${tr('Zaloguj', 'Log in')}</button>
      <p class="error">${esc(me.error)}</p>
    </form></section>`;
}

/** Wygląd strony gracza: kolor i gablota za darmo, banery i ramki w sklepie. */
function pageCard(l: Look): string {
  setLanguage(lang);
  const got = ACHIEVEMENTS.filter((a) => me.achievements.includes(a.id));
  const shown = l.showcase ?? [];
  const pick = got.length
    ? got.map((a) => `<label class="me-pick" title="${esc(tGame(`ach.${a.id}.d` as TKey))}"><input type="checkbox" name="show" value="${a.id}"${shown.includes(a.id) ? ' checked' : ''}>${medal(a.id)}<span>${esc(tGame(`ach.${a.id}` as TKey))}</span></label>`).join('')
    : `<p class="hint">${tr('Nie masz jeszcze osiągnięć.', 'No achievements yet.')}</p>`;
  return `<section class="card me-page"><h2>${tr('Wygląd strony', 'Page look')}</h2>
    <form id="me-page" class="me-form">
      <div><p class="hint">${tr('Kolor', 'Colour')}</p><div class="me-accents">${ACCENTS.map((a) => `<label class="${a ? `ac-${a}` : ''}"><input type="radio" name="accent" value="${a}"${(l.accent ?? '') === a ? ' checked' : ''}><i></i></label>`).join('')}</div></div>
      <div><p class="hint">${tr(`Gablota: do ${SHOWCASE_MAX} osiągnięć na górze strony. Bez wyboru pokazujemy najcenniejsze.`, `Showcase: up to ${SHOWCASE_MAX} achievements at the top of the page. With none picked we show the most valuable ones.`)}</p><div class="me-picks">${pick}</div></div>
      <div class="me-buttons"><button class="btn primary" type="submit">${tr('Zapisz', 'Save')}</button><a class="btn" href="#shop" data-shop-kind="banner">${tr('Banery', 'Banners')}</a><a class="btn" href="#shop" data-shop-kind="frame">${tr('Ramki', 'Frames')}</a></div>
    </form></section>`;
}

export function meHtml(): string {
  if (!me.token) return loginHtml();
  const l = me.look;
  if (!l) return `<section class="card"><p class="sub">${tr('Wczytywanie…', 'Loading…')}</p></section>`;
  const songs = me.songs ?? [];
  return `<section class="card me-head">
      ${framed(avatarHtml(me.nick, l.avatar, 'big'), pageLook(me.nick, 'frame'))}
      <div><h2>${esc(me.nick)}</h2><p class="hint">${tr('Twój profil. Inni widzą grafikę, opis i ulubiony utwór. Grafikę przytniemy do kwadratu.', 'Your profile. Others see the picture, description and favourite song. The picture is cropped to a square.')}</p>
        <div class="me-buttons"><label class="btn primary">${l.avatar ? tr('Zmień grafikę', 'Change picture') : tr('Dodaj grafikę', 'Add a picture')}<input type="file" id="me-file" accept="image/*" hidden></label>
          ${l.avatar ? `<button class="btn danger" data-me="avatar-off">${tr('Usuń grafikę', 'Remove picture')}</button>` : ''}
          <a class="btn" href="#player=${encodeURIComponent(me.nick)}">${tr('Zobacz swój profil', 'See your profile')}</a></div></div>
    </section>
    ${me.note ? `<p class="me-note">${esc(me.note)}</p>` : ''}
    ${pageCard(l)}
    <div class="grid g2">
      <section class="card me-about"><h2>${tr('O mnie', 'About me')}</h2>
        <form id="me-look" class="me-form">
          <textarea name="bio" maxlength="${BIO_MAX}" rows="4" placeholder="${tr('Kilka słów o sobie (zwykły tekst)', 'A few words about you (plain text)')}">${esc(l.bio)}</textarea>
          <p class="hint me-count">${l.bio.length}/${BIO_MAX}</p>
          <label>${tr('Ulubiony utwór', 'Favourite song')}
            <input type="text" name="fav" list="me-songs" maxlength="250" value="${esc(favText(l.fav))}" placeholder="${tr('Zacznij pisać tytuł…', 'Start typing a title…')}"></label>
          <datalist id="me-songs">${songs.map((s) => `<option value="${esc(favText(s))}">`).join('')}</datalist>
          <button class="btn primary" type="submit">${tr('Zapisz', 'Save')}</button>
        </form>
      </section>
      <div class="me-stack"><section class="card"><h2>${tr('Hasło', 'Password')}</h2>
        <form id="me-password" class="me-form">
          <input type="password" name="old" autocomplete="current-password" placeholder="${tr('Obecne hasło', 'Current password')}" required>
          <input type="password" name="password" autocomplete="new-password" placeholder="${tr('Nowe hasło (min. 4 znaki)', 'New password (min. 4 characters)')}" required minlength="4">
          <input type="password" name="again" autocomplete="new-password" placeholder="${tr('Nowe hasło jeszcze raz', 'New password again')}" required minlength="4">
          <button class="btn primary" type="submit">${tr('Zmień hasło', 'Change password')}</button>
          <p class="hint">${tr('Zmiana hasła wylogowuje profil na wszystkich innych urządzeniach, także w grze.', 'Changing the password logs the profile out on every other device, including the game.')}</p>
        </form>
      </section>
      <section class="card"><h2>${tr('Urządzenia', 'Devices')}</h2>
        <p class="hint">${tr('Zalogowane sesje tego profilu (gra i /stats):', 'Logged-in sessions of this profile (game and /stats):')} <b>${me.sessions}</b></p>
        <div class="me-buttons"><button class="btn" data-me="sessions"${me.sessions > 1 ? '' : ' disabled'}>${tr('Wyloguj inne urządzenia', 'Log out other devices')}</button>
        <button class="btn" data-me="logout">${tr('Wyloguj się', 'Log out')}</button></div>
        <p class="hint">${tr('Kolor nicku, tytuł i wygląd toru kupisz i zmienisz w', 'Buy and change your nick colour, title and track look in the')} <a href="#shop" data-tab="shop">${tr('sklepie', 'shop')}</a>.</p>
      </section></div>
    </div>`;
}

/** Wycina środkowy kwadrat, zmniejsza do 128 px i koduje (webp, a gdy przeglądarka nie umie: png), mieszcząc się w 64 KB. */
async function shrinkImage(file: File): Promise<string> {
  const bmp = await createImageBitmap(file);
  const side = Math.min(bmp.width, bmp.height);
  const c = document.createElement('canvas');
  c.width = c.height = AVATAR_PX;
  const g = c.getContext('2d')!;
  g.imageSmoothingQuality = 'high';
  g.drawImage(bmp, (bmp.width - side) / 2, (bmp.height - side) / 2, side, side, 0, 0, AVATAR_PX, AVATAR_PX);
  bmp.close();
  for (const q of [0.9, 0.8, 0.65, 0.5]) {
    const url = c.toDataURL('image/webp', q);
    const bytes = Math.floor((url.length - url.indexOf(',') - 1) * 0.75);
    if (url.startsWith('data:image/webp') && bytes <= AVATAR_MAX) return url;
    if (!url.startsWith('data:image/webp')) break;
  }
  return c.toDataURL('image/png');
}

const errText = (e: unknown): string => {
  const code = (e as { code?: string }).code;
  if (code === 'login') return tr('Zły nick albo hasło.', 'Wrong nick or password.');
  if (code === 'blocked') return tr('Za dużo prób. Spróbuj za minutę.', 'Too many attempts. Try again in a minute.');
  if (code === 'password') return tr('Hasło musi mieć co najmniej 4 znaki.', 'The password needs at least 4 characters.');
  if (code === 'avatar') return tr('Ten plik nie jest obrazkiem albo jest za duży.', 'This file is not an image or is too big.');
  return tr('Coś poszło nie tak. Spróbuj jeszcze raz.', 'Something went wrong. Please try again.');
};

/**
 * Obsługa formularzy i przycisków „Mojego profilu” (delegowana na `root`). `rerender` rysuje stronę od nowa,
 * `onAuth` = zmiana zalogowania (nagłówek, przejście na #me).
 */
export function bindMe(root: HTMLElement, rerender: () => void, onAuth: () => void): void {
  const done = (note: string): void => {
    me.note = note;
    me.error = '';
    rerender();
  };
  root.addEventListener('submit', (e) => {
    const f = e.target as HTMLFormElement;
    if (!f.id.startsWith('me-')) return;
    e.preventDefault();
    const v = (n: string): string => (f.elements.namedItem(n) as HTMLInputElement | HTMLTextAreaElement | null)?.value ?? '';
    void (async () => {
      try {
        if (f.id === 'me-login') {
          me.busy = true;
          rerender();
          const r = await api<{ token: string; profile: { nick: string } }>('/api/login', { method: 'POST', body: { nick: v('nick').trim(), password: v('password'), site: 'stats' } });
          saveToken(r.token, r.profile.nick);
          me.busy = false;
          me.error = '';
          me.note = '';
          await loadMe();
          onAuth();
        } else if (f.id === 'me-look') {
          const raw = v('fav').trim();
          const known = (me.songs ?? []).find((s) => favText(s) === raw);
          const [title, artist] = known ? [known.title, known.artist] : raw.split(' — ');
          const r = await api<{ look: Look }>('/api/profile/look', { method: 'PUT', token: me.token, body: { ...me.look, bio: v('bio'), fav: raw ? { title, artist: artist ?? '' } : null } });
          me.look = r.look;
          done(tr('Zapisano opis i ulubiony utwór.', 'Description and favourite song saved.'));
        } else if (f.id === 'me-page') {
          const d = new FormData(f);
          const r = await api<{ look: Look }>('/api/profile/look', { method: 'PUT', token: me.token, body: { ...me.look, accent: d.get('accent') ?? '', showcase: d.getAll('show') } });
          me.look = r.look;
          done(tr('Zapisano wygląd strony.', 'Page look saved.'));
        } else if (f.id === 'me-password') {
          if (v('password') !== v('again')) {
            me.note = tr('Nowe hasła się różnią.', 'The new passwords differ.');
            rerender();
            return;
          }
          const r = await api<{ token: string }>('/api/profile/password', { method: 'POST', token: me.token, body: { old: v('old'), password: v('password') } });
          saveToken(r.token);
          me.sessions = 1;
          done(tr('Hasło zmienione. Inne urządzenia zostały wylogowane.', 'Password changed. Other devices were logged out.'));
        }
      } catch (err) {
        me.busy = false;
        if ((err as { status?: number }).status === 401 && f.id !== 'me-login' && f.id !== 'me-password') {
          saveToken(null);
          onAuth();
          return;
        }
        if (f.id === 'me-login') me.error = errText(err);
        else me.note = errText(err);
        rerender();
      }
    })();
  });
  root.addEventListener('input', (e) => {
    const t = e.target as HTMLTextAreaElement;
    if (t.name === 'bio' && t.form?.id === 'me-look') {
      const c = t.form.querySelector('.me-count');
      if (c) c.textContent = `${t.value.length}/${BIO_MAX}`;
    }
  });
  root.addEventListener('change', (e) => {
    const t = e.target as HTMLInputElement;
    if (t.name === 'show') {
      // Pełna gablota: nadmiarowe zaznaczenie cofamy.
      if (t.checked && t.form!.querySelectorAll('input[name="show"]:checked').length > SHOWCASE_MAX) t.checked = false;
      return;
    }
    if (t.id !== 'me-file' || !t.files?.[0]) return;
    const file = t.files[0];
    void (async () => {
      try {
        const data = await shrinkImage(file);
        const r = await api<{ look: Look }>('/api/profile/avatar', { method: 'PUT', token: me.token, body: { data } });
        me.look = r.look;
        done(tr('Nowa grafika profilu zapisana.', 'New profile picture saved.'));
      } catch (err) {
        done(errText(err));
      }
    })();
  });
  root.addEventListener('click', (e) => {
    const b = (e.target as HTMLElement).closest<HTMLElement>('[data-me]');
    if (!b) return;
    e.preventDefault();
    const act = b.dataset.me;
    void (async () => {
      try {
        if (act === 'avatar-off') {
          me.look = (await api<{ look: Look }>('/api/profile/avatar', { method: 'DELETE', token: me.token })).look;
          done(tr('Grafika usunięta.', 'Picture removed.'));
        } else if (act === 'sessions') {
          const r = await api<{ ended: number; sessions: number }>('/api/profile/sessions', { method: 'DELETE', token: me.token });
          me.sessions = r.sessions;
          done(tr(`Wylogowano inne urządzenia: ${r.ended}.`, `Other devices logged out: ${r.ended}.`));
        } else if (act === 'logout') {
          await api('/api/logout', { method: 'POST', token: me.token }).catch(() => undefined);
          saveToken(null);
          me.note = '';
          onAuth();
        } else if (act === 'login') {
          location.hash = 'me';
        }
      } catch (err) {
        done(errText(err));
      }
    })();
  });
}
