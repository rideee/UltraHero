// Pamięć gry (localStorage) należy do adresu strony, a gra tego samego serwera ma w aplikacji dwa adresy: serwera
// i pośrednika. Aplikacja przenosi więc ustawienia i zalogowane profile z tego, którego gracz użył ostatnio (0.5.64).
// SPDX-License-Identifier: GPL-3.0-or-later

/** Tylko dane gry; co innego strona zapisze, zostaje przy jej adresie. */
export const KEYS = /^ultrahero\./;
/** `state` = { servers: { [adres serwera]: { page, data } }, relayOf: adres serwera, którego dane ma strona pośrednika }. */
export const emptyState = () => ({ servers: {}, relayOf: null });

/** Strona `page` gry z serwera `server` oddaje swoją pamięć. */
export function keep(state, server, page, data) {
  const clean = Object.fromEntries(Object.entries(data ?? {}).filter(([k, v]) => KEYS.test(k) && typeof v === 'string'));
  return { servers: { ...state.servers, [server]: { page, data: clean } }, relayOf: page === server ? state.relayOf : server };
}

/** Co wpisać w pamięć strony `page` przed startem gry; null = zostaje jak jest. Wpisuje preload.cjs (`drop`: co najpierw usunąć). */
export function bring(state, server, page) {
  const last = state.servers[server];
  const relay = page !== server;
  // Strona pośrednika służyła innemu serwerowi: jego sesje znikają, ustawienia zostają.
  const foreign = relay && state.relayOf !== null && state.relayOf !== server;
  if (last && (last.page !== page || foreign)) return { drop: 'all', data: last.data };
  return foreign ? { drop: 'sessions', data: {} } : null;
}
