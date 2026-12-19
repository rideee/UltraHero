/**
 * Kolor nicku i tytuł ze sklepu (0.4.70): jedno miejsce dla gry i /stats. Serwer podaje założone rzeczy wszystkich
 * graczy, style są w `nicks.css` (klasa `nk nk-<id>`).
 */
import './nicks.css';
import { SHOP_ITEMS } from '../server/shop.mjs';

export interface NickLook {
  nick?: string;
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

/** Gotowy HTML nicku (już po `esc`) w podanym kolorze ze sklepu; nieznany = bez zmian. */
export const paintNick = (html: string, item: string | undefined): string => `<span class="player-name${item && ids.has(item) ? ' nk nk-' + item : ''}">${html}</span>`;

/** To samo z koloru założonego przez gracza; bez niego zostaje dotychczasowy kolor. */
export const paintNickOf = (nick: string, html: string): string => paintNick(html, looks.get(nick.toLowerCase())?.nick);
