// Typy do `shop.mjs` (gra importuje wspólny moduł z serwera).
export type ShopKind = 'nick' | 'badge' | 'track' | 'ultra' | 'sparks' | 'hud' | 'title' | 'frame' | 'banner';
export interface ShopItem {
  id: string;
  kind: ShopKind;
  price: number;
}
/** Kupione rzeczy i założone (najwyżej jedna z rodzaju albo `RANDOM`). */
export interface ShopState {
  owned: string[];
  worn: Partial<Record<ShopKind, string>>;
  /** Ulubione (serduszka), także niekupione; starszy serwer ich nie podaje. */
  fav?: string[];
}
export const SHOP_KINDS: ShopKind[];
export const PAGE_KINDS: ShopKind[];
export const RANDOM: 'random';
export const RANDOM_FAV: 'randomFav';
export function isRandom(id: string | null | undefined): boolean;
export const RANDOM_KINDS: ShopKind[];
export const RANDOM_MIN: number;
export function ownedOf(owned: string[], kind: ShopKind): string[];
export function poolOf(id: string, shop: Pick<ShopState, 'owned' | 'fav'>, kind: ShopKind): string[];
export const SHOP_ITEMS: ShopItem[];
export function shopItem(id: string): ShopItem | null;
