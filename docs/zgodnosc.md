# Zgodność aplikacji z serwerem

Która wydana aplikacja (.exe) może grać z własnej kopii gry z którym serwerem. Liczby `api` i `rules` opisuje [server/compat.mjs](../server/compat.mjs), najnowsze wydanie jest na górze. Kreska = wydanie bez liczb, zawsze gra z serwera.

- Aplikacja gra z komputera, gdy `rules` jest takie samo, a `api` mieści się w tym, co obsługuje serwer. W innym wypadku sama wczytuje grę z serwera, jak dotąd.
- Stan i odpowiedź, czy trzeba wydać nowy .exe: `node tools/compat.mjs`.
- Przy wydaniu .exe: `node tools/compat.mjs --release` dopisuje wiersz.

| Wersja .exe | Wydana | api | rules |
|---|---|---|---|
| 0.6.27 | 2026-12-26 | 2 | 2 |
| 0.6.15 | 2026-12-25 | 2 | 2 |
| 0.5.74 | 2026-12-23 | 1 | 1 |
| 0.5.69 | 2026-12-23 | 1 | 1 |
| 0.5.57 | 2026-12-23 | – | – |
