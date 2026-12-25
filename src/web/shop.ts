// Sklep na /stats (0.4.71, prośba autora): oglądać może każdy, kupuje i zakłada zalogowany gracz (token strony).
// Katalog, nazwy i podgląd te same co w grze.
// SPDX-License-Identifier: GPL-3.0-or-later
import { hudDemo } from '../hudStyles';
import { isRandom, poolOf, RANDOM, RANDOM_FAV, RANDOM_KINDS, RANDOM_MIN, SHOP_ITEMS, SHOP_KINDS, type ShopKind, type ShopState } from '../../server/shop.mjs';
import { setLanguage, t as tGame, type TKey } from '../i18n';
import { withBadge } from '../nickBadges';
import { bannerHtml, framed, paintNick, setNickLook } from '../nickLook';
import { favHeartIcon, favHeartOutline, ucIcon } from '../ui/icons';
import { ShopPreview } from '../ui/shopPreview';
import { api, esc, lang, num, tr } from './common';
import { avatarHtml, loggedIn, me } from './myProfile';

type Mine = { shop: ShopState; ultcoins: number };

let kind: ShopKind = 'nick';
export const openShopKind = (k: ShopKind): void => {
  kind = k;
  sel = mine?.shop.worn[k] ?? null;
};
/** Te rodzaje nie mają podglądu toru. */
const FLAT: ShopKind[] = ['nick', 'badge', 'hud', 'title', 'frame', 'banner'];
/** Oglądana rzecz; null = zwykły wygląd. */
let sel: string | null = null;
/** Rzecz czekająca na drugie kliknięcie (potwierdzenie zakupu). */
let sure: string | null = null;
let mine: Mine | null = null;
let busy = false;
let note = '';
let back = false;
const preview = new ShopPreview();

const uc = (n: number): string => `<span class="uc-w">${ucIcon}${num(n)}</span>`;
const name = (id: string | null): string => tGame((id ? `shop.${id}` : kind === 'sparks' ? 'shop.sparksBlaze' : 'shop.default') as TKey);

/** Czy logowanie zaczęło się w sklepie (jednorazowo). */
export function takeShopReturn(): boolean {
  const b = back;
  back = false;
  return b;
}

export async function loadShop(): Promise<void> {
  if (!loggedIn()) {
    mine = null;
    return;
  }
  try {
    mine = await api<Mine>('/api/shop', { token: me.token });
  } catch {
    mine = null;
  }
}

export function shopHtml(): string {
  setLanguage(lang);
  const st = loggedIn() ? mine : null;
  const worn = st?.shop.worn ?? {};
  const random = RANDOM_KINDS.includes(kind) ? [RANDOM, RANDOM_FAV].map((id) => ({ id, kind, price: 0 })) : [];
  const nick = loggedIn() && me.nick ? me.nick : tr('Twój nick', 'Your nick');
  const cards = [null, ...random, ...SHOP_ITEMS.filter((x) => x.kind === kind)]
    .map((x) => {
      const id = x?.id ?? null;
      const on = !!st && (worn[kind] ?? null) === id;
      const rnd = isRandom(id);
      const many = rnd && !!st && poolOf(id!, st.shop, kind).length >= RANDOM_MIN;
      const liked = !!id && !!st?.shop.fav?.includes(id);
      const heart = st && id && !rnd ? `<button class="shop-heart${liked ? ' on' : ''}" data-shop="fav"${busy ? ' disabled' : ''} aria-pressed="${liked}" title="${tr('Ulubione', 'Favourite')}">${liked ? favHeartIcon() : favHeartOutline()}</button>` : '';
      const free = !x || (!rnd && x.price === 0);
      const own = free || (rnd ? many : !!st?.shop.owned.includes(x.id));
      const label = kind === 'nick' && x ? paintNick(esc(name(id)), x.id) : withBadge(esc(name(id)), id ?? undefined);
      const dis = busy ? ' disabled' : '';
      const poor = !!st && !!x && x.price > st.ultcoins;
      const act = !st || (rnd && !many)
        ? ''
        : on
          ? `<span class="state">✔ ${tr('założone', 'in use')}</span>`
          : own
            ? `<button class="btn small" data-shop="wear"${dis}>${tr('Załóż', 'Use')}</button>`
            : `<button class="btn small${sure === id ? ' primary' : ''}" data-shop="buy"${dis || (poor ? ' disabled' : '')}>${poor ? tr('Za mało Ultcoinów', 'Not enough Ultcoins') : sure === id ? tr('Na pewno kupić?', 'Really buy?') : tr('Kup', 'Buy')}</button>`;
      const pic = kind === 'banner' ? `<div class="shop-bn bn-in">${bannerHtml(id, false)}</div>` : kind === 'frame' ? `<div class="shop-fr">${framed(avatarHtml(nick, me.look?.avatar), id ?? undefined, false)}</div>` : '';
      return `<div class="shop-item${sel === id ? ' sel' : ''}${on ? ' worn' : ''}" data-item="${id ?? ''}">${heart}${pic}<b>${label}</b><span>${free ? tr('za darmo', 'free') : rnd ? `<span class="muted">${esc(tGame((many ? `shop.d.${id}` : `shop.${id}Need`) as TKey))}</span>` : own ? `<span class="muted">${tr('kupione', 'owned')}</span>` : uc(x.price)}</span>${act}</div>`;
    })
    .join('');
  const flat = FLAT.includes(kind);
  const shown = { ...worn, [kind]: sel ?? undefined };
  const who = st
    ? `${tr('Na koncie', 'Your balance')}: <b>${uc(st.ultcoins)}</b>`
    : loggedIn()
      ? tr('Wczytywanie…', 'Loading…')
      : `<button class="btn primary" data-shop="login">${tr('Zaloguj się, żeby kupować', 'Log in to buy')}</button>`;
  return `<section class="card"><div class="card-top"><div><h2>${tr('Sklep', 'Shop')}</h2><p class="hint">${tr('Wygląd za Ultcoiny (UC), które zarabiasz w kampanii i po trochu za zwykłe utwory. Nie da się ich kupić za prawdziwe pieniądze. Niczego nie ułatwia, zwrotów nie ma.', 'Looks for Ultcoins (UC), which you earn in the campaign, and a little for other songs. They cannot be bought with real money. Nothing here makes the game easier, and there are no refunds.')}</p></div><div class="toolbar">${who}</div></div>
    <div class="shop-kinds">${SHOP_KINDS.map((k) => `<button class="btn${k === kind ? ' primary' : ''}" data-kind="${k}">${esc(tGame(`shop.k.${k}`))}</button>`).join('')}</div>
    ${note ? `<p class="me-note">${esc(note)}</p>` : ''}
    <div class="shop-w"><div class="shop-grid">${cards}</div>
      <div class="shop-prev" id="shop-prev">${kind === 'banner' || kind === 'frame' ? `<div class="shop-page bn-in">${bannerHtml(shown.banner)}${framed(avatarHtml(nick, me.look?.avatar, 'big'), shown.frame)}</div>` : ''}${kind === 'hud' ? hudDemo(shown.hud) : flat ? `<div class="big">${paintNick(esc(nick), shown.nick, shown.badge)}</div>${shown.title ? `<p class="pl-title">${esc(name(shown.title))}</p>` : ''}` : ''}<p class="hint">${esc(tGame(`shop.d.${kind}`))}</p></div></div></section>`;
}

/** Po narysowaniu strony: podgląd toru na canvasie. */
export function mountShop(root: HTMLElement): void {
  if (FLAT.includes(kind)) return;
  root.querySelector('#shop-prev')?.prepend(preview.canvas);
  preview.show({ ...(loggedIn() ? mine?.shop.worn : {}), [kind]: sel ?? undefined }, kind === 'ultra', (loggedIn() ? mine?.shop : null) ?? undefined, kind === 'sparks');
}

export const stopShop = (): void => preview.stop();

export function bindShop(root: HTMLElement, render: () => void): void {
  const send = async (path: string, method: string, body: unknown): Promise<void> => {
    busy = true;
    note = '';
    render();
    try {
      mine = await api<Mine>(path, { method, body, token: me.token });
      setNickLook(me.nick, mine.shop.worn);
    } catch (e) {
      note = (e as { status?: number }).status === 401 ? tr('Sesja wygasła. Zaloguj się jeszcze raz.', 'Your session has expired. Please log in again.') : tr('Nie udało się. Spróbuj jeszcze raz.', 'That did not work. Please try again.');
      await loadShop();
    }
    busy = false;
    sure = null;
    render();
  };
  root.addEventListener('click', (e) => {
    const el = e.target as HTMLElement;
    const k = el.closest<HTMLElement>('[data-kind]')?.dataset.kind as ShopKind | undefined;
    if (k) {
      kind = k;
      sel = mine?.shop.worn[k] ?? null;
      sure = null;
      note = '';
      render();
      return;
    }
    const act = el.closest<HTMLElement>('[data-shop]')?.dataset.shop;
    if (act === 'login') {
      back = true;
      location.hash = 'me';
      return;
    }
    const card = el.closest<HTMLElement>('[data-item]');
    if (!card || busy) return;
    const id = card.dataset.item || null;
    sel = id;
    if (act === 'fav' && id) return void send('/api/shop/fav', 'PUT', { item: id, on: !mine?.shop.fav?.includes(id) });
    if (act === 'wear') return void send('/api/shop/wear', 'PUT', { kind, item: id });
    if (act === 'buy' && sure === id) return void send('/api/shop/buy', 'POST', { item: id });
    sure = act === 'buy' ? id : null;
    render();
  });
}
