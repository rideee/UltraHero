// Zgodność aplikacji (.exe) z serwerem gry (0.5.64, docs/plan-aplikacja.md). Numer wersji gry rośnie przy każdej
// zmianie i nic o zgodności nie mówi, dlatego są dwie osobne liczby:
//  - API: rozmowa gry z serwerem. +1, gdy gra zacznie potrzebować od serwera czegoś, czego starszy nie ma.
//    API_MIN: najstarsza rozmowa, którą serwer jeszcze rozumie. Podnieś ją, gdy starsza gra przestałaby działać.
//  - RULES: punktacja, gwiazdki, zarobki, poziomy z gry. +1, gdy ten sam przebieg dałby inny wynik.
// Pilnuje ich server/compat.test.mjs; po zmianie uruchom `node tools/compat.mjs --accept`.
// SPDX-License-Identifier: GPL-3.0-or-later
export const API = 2;
export const API_MIN = 1;
export const RULES = 2;

export const compat = () => ({ api: API, apiMin: API_MIN, rules: RULES });

/**
 * Czy gra z aplikacji pasuje do serwera: null = pasuje, 'old' = serwer nie podaje liczb (starszy) albo jest za stary,
 * 'api' = aplikacja za stara, 'rules' = inne zasady punktów.
 */
export function mismatch(server, own = compat()) {
  if (![server?.api, server?.apiMin, server?.rules].every(Number.isInteger)) return 'old';
  if (own.api < server.apiMin) return 'api';
  if (own.api > server.api) return 'old';
  return own.rules === server.rules ? null : 'rules';
}
