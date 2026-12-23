# Plan: launcher

Zamówienie autora (2026-12-23): mały program, który pobiera i aktualizuje grę z wydań na GitHubie, uruchamia ją lokalnie albo z serwerem i trzyma ustawienia komputera. Decyzje autora: ten sam silnik co gra (Electron), najpierw plan i pierwsza wersja bez publikowania.

Stan (2026-12-23): **kroki 1–4 zrobione**, zostaje próba autora (5) i wydanie (6).

## Jak to działa

| | Launcher | Gra |
|---|---|---|
| Co to jest | jeden .exe z silnikiem (Electron i moduł gitar Xbox) | paczka plików bez silnika |
| Wielkość | ok. 100 MB, pobierany raz | ok. 70 MB na wersję |
| Numer wersji | własny, od 1.0.0 | wersja gry, np. 0.5.65 |
| Wydanie na GitHubie | tag `launcher-v1.0.0` | tag `v0.5.65`, jak dziś |

Przycisk GRAJ uruchamia ten sam program drugi raz, w trybie gry: silnik jest z launchera, a cała gra z pobranej paczki. Osobny `UltraHero-…-portable.exe` może dalej wychodzić dla tych, którzy launchera nie chcą.

## Okno

- **Logo** Ultra Hero i tło z gry.
- **Wersja:** zainstalowana albo „gra nie jest jeszcze pobrana”, a obok dostępna nowa.
- **Jeden główny przycisk:** POBIERZ, AKTUALIZUJ albo GRAJ. Przy pobieraniu pasek i ANULUJ. Gdy jest aktualizacja, dalej można grać w starą wersję.
- **Dwa sposoby gry:** GRAJ Z SERWEREM (gdy adres jest ustawiony, z informacją, czy serwer odpowiada i czy wersje pasują) oraz GRAJ LOKALNIE (własne utwory i profile z tego komputera). Wybór dotyczy jednego uruchomienia i nie kasuje adresu serwera.
- **USTAWIENIA** i **WYJDŹ**.

## Paczka gry w wydaniu

`npm run dist:game` tworzy dwa pliki, które dołącza się do wydania gry:

- `UltraHero-0.5.65.game.gz`: archiwum gry (asar po kompresji),
- `UltraHero-0.5.65.game.json`: opis z wersją, wielkością, skrótem SHA-256, liczbą `engine` i liczbami `api`/`rules` z `server/compat.mjs`.

**`engine`** mówi, jakiego silnika gra potrzebuje. Rośnie, gdy gra zacznie wymagać nowszego Electrona, modułu gitar albo czegoś nowego od launchera. Launcher proponuje najnowszą wersję, którą sam uruchomi, a przy za wysokiej liczbie prosi o nowy launcher.

## Aktualizacja

1. Launcher pyta GitHuba o listę wydań (jedno zapytanie, bez logowania, bez danych o graczu).
2. Pobiera paczkę do pliku tymczasowego. Przerwane pobieranie zaczyna od miejsca, w którym stanęło.
3. Sprawdza wielkość i SHA-256, dopiero potem podmienia wersję. Zła paczka jest usuwana, a stara gra zostaje.
4. Zostawia poprzednią wersję. Można do niej wrócić w ustawieniach.

Bez internetu launcher działa dalej i uruchamia to, co jest pobrane. Paczka położona obok launchera też się liczy, więc grę da się zainstalować z pendrive'a.

## Dane gracza

Gra z launchera używa tego samego folderu danych co dzisiejszy .exe. Profile, wyniki, ustawienia, logowanie i adres serwera są więc na miejscu od pierwszego uruchomienia i po każdej aktualizacji. Launcher trzyma osobno tylko pobrane wersje i swój język.

## Ustawienia komputera a profilu

| Przy komputerze (launcher i gra) | Przy profilu (gra) |
|---|---|
| serwer gry, skąd brać grę | prędkość nut, tor, automatyczne Ultra |
| folder z utworami | sterowanie, kalibracja sprzętu |
| pełny ekran | daltonizm, wyciszanie po pudle |
| **scena:** według profilu, zawsze 3D albo statyczny obraz | tło wybrane przez gracza |

Nowe jest ustawienie sceny: ten sam profil ma na mocnym komputerze koncert, a na słabym obraz. W aplikacji trzyma je `config.json`, w zwykłej przeglądarce pamięć przeglądarki.

## Bezpieczeństwo

- Paczki tylko z wydań repo `rideee/UltraHero`, przez HTTPS, ze sprawdzonym skrótem.
- Skrót leży w tym samym wydaniu, więc chroni przed uszkodzeniem, a nie przed przejętym kontem. Podpis paczek własnym kluczem można dołożyć przed szerszym rozdawaniem.
- Launcher nie ma podpisu Windows, więc przy pierwszym uruchomieniu pokaże się ostrzeżenie SmartScreen, tak jak przy grze.

## Kolejność prac

1. Paczka gry i jej opis (`tools/game-package.mjs`).
2. Tryb gry w launcherze, granie lokalne na jedno uruchomienie, ustawienie sceny.
3. Okno, pobieranie, aktualizacja, powrót do poprzedniej wersji.
4. Próba na udawanym wydaniu: pierwsza instalacja, aktualizacja, zerwane pobieranie, zła paczka, brak internetu.
5. Próba autora na prawdziwym komputerze.
6. Wydanie: launcher 1.0.0 i gra z paczką. **Tylko po zgodzie autora.**

Później: launcher aktualizuje sam siebie (na razie otwiera stronę wydania), podpis paczek.

## Do decyzji autora

- **Instalator czy jeden plik.** Pierwsza wersja to jeden plik, jak gra. Rozpakowuje się przy każdym starcie, a instalator uruchamiałby się szybciej i sam zrobiłby skrót na pulpicie.
- **Skąd brać grę przy serwerze.** Domyślnie dalej „Z serwera”, tak jak w `plan-aplikacja.md`. Z launcherem lepsze może być „Z tego komputera”, bo gra i tak jest pobrana.
