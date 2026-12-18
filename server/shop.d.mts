// Typy do `shop.mjs` (gra importuje wspólny moduł z serwera).
export type ShopKind = 'nick' | 'track' | 'ultra' | 'sparks' | 'title';
export interface ShopItem {
  id: string;
  kind: ShopKind;
  price: number;
}
/** Kupione rzeczy i założone (najwyżej jedna z rodzaju). */
export interface ShopState {
  owned: string[];
  worn: Partial<Record<ShopKind, string>>;
}
export const SHOP_KINDS: ShopKind[];
export const SHOP_ITEMS: ShopItem[];
export function shopItem(id: string): ShopItem | null;
