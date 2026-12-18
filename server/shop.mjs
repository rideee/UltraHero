/**
 * Sklep za Ultcoiny (docs/kampania.md, krok 7): katalog wspólny dla serwera i gry. Tylko wygląd, nigdy przewaga.
 * Jak rzecz wygląda: tor w `src/game/shopLook.ts`, nick w `src/nicks.css`, nazwy `shop.<id>` w `src/i18n.ts`.
 * Sprzedanych id nie zmieniać ani nie usuwać: gracze mają je w bazie.
 */
export const SHOP_KINDS = ['nick', 'track', 'ultra', 'sparks', 'title'];

export const SHOP_ITEMS = [
  { id: 'nickRed', kind: 'nick', price: 1000 },
  { id: 'nickOrange', kind: 'nick', price: 1000 },
  { id: 'nickYellow', kind: 'nick', price: 1000 },
  { id: 'nickLime', kind: 'nick', price: 1000 },
  { id: 'nickMint', kind: 'nick', price: 1000 },
  { id: 'nickSky', kind: 'nick', price: 1000 },
  { id: 'nickViolet', kind: 'nick', price: 1000 },
  { id: 'nickPink', kind: 'nick', price: 1000 },
  { id: 'nickSunset', kind: 'nick', price: 6000 },
  { id: 'nickNeon', kind: 'nick', price: 6000 },
  { id: 'nickIce', kind: 'nick', price: 6000 },
  { id: 'nickFire', kind: 'nick', price: 6000 },
  { id: 'nickGlow', kind: 'nick', price: 12000 },
  { id: 'nickGold', kind: 'nick', price: 20000 },
  { id: 'nickRainbow', kind: 'nick', price: 30000 },
  { id: 'trackChrome', kind: 'track', price: 5000 },
  { id: 'trackForest', kind: 'track', price: 5000 },
  { id: 'trackNeon', kind: 'track', price: 8000 },
  { id: 'trackLava', kind: 'track', price: 8000 },
  { id: 'trackCrt', kind: 'track', price: 12000 },
  { id: 'ultraGold', kind: 'ultra', price: 6000 },
  { id: 'ultraViolet', kind: 'ultra', price: 6000 },
  { id: 'ultraToxic', kind: 'ultra', price: 6000 },
  { id: 'ultraRainbow', kind: 'ultra', price: 20000 },
  { id: 'sparksStars', kind: 'sparks', price: 5000 },
  { id: 'sparksNotes', kind: 'sparks', price: 5000 },
  { id: 'sparksFire', kind: 'sparks', price: 8000 },
  { id: 'sparksConfetti', kind: 'sparks', price: 10000 },
  { id: 'titleGarage', kind: 'title', price: 1500 },
  { id: 'titleStrings', kind: 'title', price: 1500 },
  { id: 'titleBasement', kind: 'title', price: 2500 },
  { id: 'titleChords', kind: 'title', price: 2500 },
  { id: 'titleFirehouse', kind: 'title', price: 4000 },
  { id: 'titleSolo', kind: 'title', price: 8000 },
];

const BY_ID = new Map(SHOP_ITEMS.map((x) => [x.id, x]));
export const shopItem = (id) => BY_ID.get(id) ?? null;
