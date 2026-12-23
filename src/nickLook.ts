/**
 * Kolor nicku i tytuł ze sklepu (0.4.70): jedno miejsce dla gry i /stats. Serwer podaje założone rzeczy wszystkich
 * graczy, style są w `nicks.css` (klasa `nk nk-<id>`).
 */
import './nicks.css';
import { SHOP_ITEMS } from '../server/shop.mjs';
import { withBadge } from './nickBadges';

export interface NickLook {
  nick?: string;
  badge?: string;
  title?: string;
}

let looks = new Map<string, NickLook>();
const ids = new Set(SHOP_ITEMS.map((x) => x.id));

export function setNickLooks(all: Record<string, NickLook>): void {
  looks = new Map(Object.entries(all).map(([n, l]) => [n.toLowerCase(), l]));
}

export function setNickLook(nick: string, look: NickLook): void {
  looks.set(nick.toLowerCase(), look);
}

export const nickTitle = (nick: string): string | undefined => {
  const id = looks.get(nick.toLowerCase())?.title;
  return id && ids.has(id) ? id : undefined;
};

/** Te style ruszają każdą literą osobno (`--i` = numer litery). */
const LETTERS = new Set(['nickWave', 'nickBounce', 'nickSwing', 'nickFlip', 'nickDisco', 'nickJelly']);
/** Znaki HTML po `esc` zostają w całości, np. `&amp;`; znaki poza BMP też. */
const letters = (html: string): string => (html.match(/&[^;\s]+;|[^]/gu) ?? []).map((c, i) => (c === ' ' ? ' ' : `<b style="--i:${i}">${c}</b>`)).join('');

/** Gotowy HTML nicku (już po `esc`) w podanym kolorze i z ozdobą ze sklepu; nieznane = bez zmian. */
export const paintNick = (html: string, item: string | undefined, badge?: string): string =>
  withBadge(`<span class="player-name${item && ids.has(item) ? ' nk nk-' + item : ''}">${item && LETTERS.has(item) ? letters(html) : html}</span>`, badge);

/** To samo z koloru założonego przez gracza; bez niego zostaje dotychczasowy kolor. */
export const paintNickOf = (nick: string, html: string): string => {
  const look = looks.get(nick.toLowerCase());
  return paintNick(html, look?.nick, look?.badge);
};
