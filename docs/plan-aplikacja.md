# Plan: aplikacja z własną kopią gry

Stan (2026-12-23, 0.5.64): **kroki 1–3 zrobione**, zostaje próba (4) i wydanie .exe (5). Od 0.5.67 gra domyślnie wczytuje się z tego komputera, wybór „Z serwera” jest w ustawieniach. Klienta w Godocie odpuszczamy.

## Jak jest teraz

Aplikacja (.exe) zawsze uruchamia u siebie mały serwer (`server/server.mjs` na 127.0.0.1). Z ustawionym serwerem gry okno otwiera jednak **stronę z tamtego serwera**: kod, modele, grafiki, utwory i wyniki. Pliki z `/assets/` zostają w pamięci podręcznej, więc duże pobieranie jest po każdej nowej wersji. Gra z pliku .exe leży wtedy nieużywana.

## Jak ma być

W ustawieniach aplikacji, przy adresie serwera, wybór **„Skąd brać grę”**:

| Opcja | Co przychodzi z serwera | Kiedy |
|---|---|---|
| **Z tego komputera** (domyślna, gdy wersje pasują) | utwory, profile, wyniki, kampania, sklep, „kto gra” | szybki start, mało pobierania |
| **Z serwera** (tak jak dziś) | wszystko | zawsze działa, też przy innej wersji aplikacji |

Gdy aplikacja nie pasuje do serwera, sama przechodzi na „Z serwera” i mówi o tym jednym zdaniem. Wybór gracza zostaje zapamiętany i wraca po aktualizacji.

## Jak to zrobić

Okno otwiera grę z lokalnego serwera aplikacji, a on **przekazuje dalej** tylko `/api/…` i pliki utworów. Gra dalej pyta o `/api/…` pod własnym adresem, więc:

- w kodzie gry prawie nic się nie zmienia (dziś ma kilkanaście takich zapytań),
- serwer nie musi się otwierać na obce strony (CORS),
- przeglądarka i aplikacja mają nadal jeden kod.

Pośrednik musi umieć: przewijanie utworów (`Range`), stały strumień `/api/live`, wysyłanie plików, nagłówek z sesją i czytelny błąd, gdy serwer nie odpowiada. Słucha tylko na 127.0.0.1 i łączy się wyłącznie z ustawionym serwerem.

**Uwaga na dane w oknie.** Ustawienia i logowanie są zapisane osobno dla każdego adresu strony. Po zmianie trybu trzeba by zalogować się raz jeszcze, a kalibracja mogłaby zniknąć. Dlatego aplikacja przeniesie ustawienia między adresami, a sesję zapamięta osobno dla każdego serwera. Port lokalny musi być stały. (Zrobione w `electron/storage.mjs`; gra z komputera ma osobny port 47831, więc nie miesza się z grą bez serwera.)

## Zgodność wersji

Sam numer gry (0.5.60) nic nie mówi o zgodności, bo rośnie przy każdej zmianie. Potrzebne są dwie osobne liczby w jednym pliku (`server/compat.mjs`):

- **`api`**: rośnie, gdy zmienia się rozmowa gry z serwerem w sposób, którego starsza strona nie zrozumie.
- **`rules`**: rośnie, gdy zmienia się punktacja, gwiazdki, zarobki albo zasady kampanii. Inaczej w jednej tabeli mieszałyby się wyniki liczone różnie.

Serwer podaje obie w `/api/info`, razem z najstarszym `api`, które jeszcze obsługuje (`apiMin`).

| Sytuacja | Co robi aplikacja |
|---|---|
| `rules` równe, `api` obsługiwane | gra z tego komputera |
| `rules` równe, ale wyszła nowsza wersja gry | gra z tego komputera, dyskretna informacja o nowym .exe |
| inne `rules` albo za stare `api` | gra z serwera, informacja: pobierz nowy .exe |
| serwer bez tych liczb (starszy) | gra z serwera |

**Pilnowanie liczb:** test zapamiętuje skrót plików z zasadami i listę adresów `/api`. Gdy się zmienią, a liczba nie, test nie przechodzi i pyta, czy ją podnieść. Bez tego ktoś by o niej zapomniał.

**Kiedy potrzebny jest nowy .exe:**

1. zmieniło się `api` albo `rules`,
2. zmieniło się coś w `electron/`, `native/` albo wersja Electrona,
3. zebrało się dużo nowości w wyglądzie, które gracze lokalni mają zobaczyć.

W innych przypadkach stary .exe działa dalej. Tabela `docs/zgodnosc.md` (wersja gry, `api`, `rules`, wydany .exe) uzupełnia się przy wydaniu skryptem, a nie ręcznie.

## Kolejność prac

1. **Liczby zgodności**: `server/compat.mjs`, `/api/info`, test, tabela. Małe i bez ryzyka, a od tej chwili każdy wydany .exe wie, z czym pasuje. Najlepiej zrobić przed następnym wydaniem.
2. **Pośrednik** w lokalnym serwerze aplikacji, z testami: przewijanie utworu, `/api/live`, wysyłanie pliku, brak serwera.
3. **Przełącznik** w ustawieniach i samoczynny powrót do trybu „Z serwera”, przeniesienie ustawień i sesji.
4. **Próba**: cały utwór, kampania, gra z drugim graczem na stronie, wyłączony serwer, celowo zmienione `api` i `rules`, prawdziwa gitara.
5. **Wydanie** .exe.

Później, jeśli będzie potrzeba:

- **Utwory na dysku aplikacji**: ostatnio grane zostają lokalnie do ustawionego limitu, więc drugie granie nie pobiera nic.
- **Aktualizacja bez nowego .exe**: aplikacja pobiera w tle nowe pliki gry z serwera. Wymaga sprawdzania skrótów plików i powrotu do poprzedniej wersji.
- **Gra bez serwera**: utwory z dysku i wyniki dosyłane po powrocie połączenia. Trudniejsze przez rozstrzyganie, który wynik jest ważny.

## Decyzje

- Autor 2026-12-23: „zaczynaj wdrażać to, co było planowane”, czyli propozycje z planu. „Z tego komputera” przez jedno wydanie jest do wyboru, potem domyślne. Przy innych `rules` nie da się grać lokalnie, gra przychodzi z serwera.
