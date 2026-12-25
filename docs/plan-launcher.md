# Plan: launcher

Zamówienie autora (2026-12-23): mały program, który pobiera i aktualizuje grę z wydań na GitHubie, uruchamia ją lokalnie albo z serwerem i trzyma ustawienia komputera. Decyzje autora: ten sam silnik co gra (Electron), najpierw plan i pierwsza wersja bez publikowania.

Stan (2026-12-23, launcher 1.2.1): **wszystkie kroki zrobione**, launcher i gra są wydane.

## Jak to działa

| | Launcher | Gra |
|---|---|---|
| Co to jest | folder z ZIP-a: .exe z silnikiem (Electron i moduł gitar Xbox) | paczka plików bez silnika |
| Wielkość | ok. 150 MB, pobierany raz | ok. 70 MB na wersję |
| Numer wersji | własny, od 1.0.0 | wersja gry, np. 0.5.65 |
| Wydanie na GitHubie | tag `launcher-v1.0.0` | tag `v0.5.65`, jak dziś |

Przycisk GRAJ uruchamia ten sam program drugi raz, w trybie gry: silnik jest z launchera, a cała gra z pobranej paczki. Osobnego `UltraHero-…-portable.exe` już nie wydajemy (autor 2026-12-23).

## Okno

- **Logo** Ultra Hero i tło z gry.
- **Wersja:** zainstalowana albo „gra nie jest jeszcze pobrana”, a obok dostępna nowa.
- **Jeden główny przycisk:** POBIERZ, AKTUALIZUJ albo GRAJ. Przy pobieraniu pasek i ANULUJ. Gdy jest aktualizacja, dalej można grać w starą wersję.
- **Przyciski gry:** po jednym na każdy serwer z listy (nazwa, adres, czy odpowiada i czy wersje pasują) oraz GRAJ LOKALNIE (własne utwory i profile z tego komputera). Wyróżniony jest serwer użyty ostatnio.
- **Serwery (od 1.3.0, autor 2026-12-25):** najwyżej 8, każdy z własną nazwą i własnym „Skąd brać grę”. Lista leży w `config.json` gry w `servers`. Gra zna jeden serwer (`server`, `play`), więc launcher wpisuje wybrany tuż przed startem i działa to też ze starszymi wersjami gry (`launcher/electron/servers.mjs`).
- **Zakładki ustawień:** SERWERY, GRAFIKA (rzadziej używane opcje pod „Szczegóły sceny i nut”), UTWORY, LAUNCHER.
- **USTAWIENIA** i **WYJDŹ**, a między nimi wersja, licencja, autor i odnośnik do repo.
- **Pierwsze uruchomienie:** pytanie o skróty na pulpicie i w menu Start. To samo jest w ustawieniach.
- **Wielkość:** okno i napisy rosną z ekranem (ok. 2/3 wysokości), a gracz może je przeciągnąć myszką.

## Paczka gry w wydaniu

`npm run dist:game` tworzy dwa pliki, które dołącza się do wydania gry:

- `UltraHero-0.5.65.game.gz`: archiwum gry (asar po kompresji),
- `UltraHero-0.5.65.game.json`: opis z wersją, wielkością, skrótem SHA-256, liczbą `engine` i liczbami `api`/`rules` z `server/compat.mjs`.

**`engine`** mówi, jakiego silnika gra potrzebuje. Rośnie, gdy gra zacznie wymagać nowszego Electrona, modułu gitar albo czegoś nowego od launchera. Launcher proponuje najnowszą wersję, którą sam uruchomi, a przy za wysokiej liczbie prosi o nowy launcher.

## Aktualizacja

1. Launcher pyta GitHuba o listę wydań (jedno zapytanie, bez logowania, bez danych o graczu).
2. Pobiera paczkę do pliku tymczasowego. Przerwane pobieranie zaczyna od miejsca, w którym stanęło.
3. Sprawdza wielkość i SHA-256, dopiero potem podmienia wersję. Zła paczka jest usuwana, a stara gra zostaje.
4. Zostawia poprzednią wersję. W ustawieniach można do niej wrócić albo ją usunąć.

### Launcher aktualizuje sam siebie

Od 1.2.0. Wydanie `launcher-v…` ma dwa pliki z `npm run dist:launcher`: ZIP i opis `.launcher.json` z wielkością i skrótem SHA-256.

1. Po kliknięciu AKTUALIZUJ LAUNCHER pobiera ZIP do folderu `update` obok siebie, sprawdza go i rozpakowuje.
2. Uruchamia nową wersję z tego folderu i sam się zamyka.
3. Nowa wersja kopiuje się na miejsce starej i startuje. Gdy któregoś pliku nie da się podmienić, wraca cała poprzednia wersja.

Pobrane gry, ustawienia i skróty zostają. Gdy launcher leży w folderze, w którym nie może pisać, zostaje przycisk do strony wydania.

Bez internetu launcher działa dalej i uruchamia to, co jest pobrane. Paczka położona obok launchera też się liczy, więc grę da się zainstalować z pendrive'a.

## Dane gracza

Gra z launchera używa tego samego folderu danych co dzisiejszy .exe. Profile, wyniki, ustawienia, logowanie i adres serwera są więc na miejscu od pierwszego uruchomienia i po każdej aktualizacji. Pobrane wersje leżą w folderze `games` obok launchera, a gdy nie da się tam pisać (np. Program Files), w `%LOCALAPPDATA%\UltraHero\games`. Launcher trzyma osobno tylko swój język, wielkość okna i wybór wersji.

## Ustawienia komputera a profilu

| Przy komputerze (launcher i gra) | Przy profilu (gra) |
|---|---|
| lista serwerów, przy każdym „skąd brać grę” | prędkość nut, tor, automatyczne Ultra |
| foldery z utworami (kilka naraz, z podfolderami) | sterowanie, kalibracja sprzętu |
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
6. Wydanie: launcher 1.2.0 i gra z paczką. **Tylko po zgodzie autora.**

Później: podpis paczek.

**Co daje podpis.** Dziś launcher sprawdza skrót SHA-256, który leży w tym samym wydaniu na GitHubie. Chroni to przed uszkodzonym plikiem, ale nie przed kimś, kto przejąłby konto i podmienił oba pliki.

- **Podpis paczki gry** (za darmo): prywatny klucz zostaje u autora, a launcher ma w sobie klucz publiczny i przyjmuje tylko paczki podpisane. Zgubiony klucz oznacza, że trzeba wydać nowy launcher.
- **Podpis programu dla Windows** (płatny co roku): Windows pokazuje wydawcę zamiast „nieznany”, a ostrzeżenie SmartScreen z czasem znika.

## Decyzje autora (2026-12-23)

- **Bez instalatora.** Folder z ZIP-a uruchamia się szybciej niż jeden plik, a skróty robi sam launcher.
- **Skąd brać grę przy serwerze:** domyślnie „Z tego komputera”. Launcher raz przestawia dawne ustawienie.
- **Wydajemy tylko launcher i paczkę gry.** Wydanie dopiero po próbie autora i zgodzie.

## Na później: Mac i Linux (autor 2026-12-23)

Odłożone, nic nie jest zrobione. Do tego czasu na obu systemach można grać w przeglądarce z serwera. Paczka gry powinna zostać wspólna, bo to sam JavaScript; potrzebny jest osobny launcher na każdy system.

**Wspólne zmiany**

- Budowanie w GitHub Actions: komputery macOS (ARM) i Linux są darmowe dla publicznych repozytoriów.
- `packs.mjs`: wybór pliku launchera według systemu, osobny plik i skrót SHA-256 w tym samym wydaniu.
- `selfupdate.mjs`, `finish.mjs`: dziś podmieniają pliki w folderze obok `.exe`.
- Folder gier w danych użytkownika, gdy obok programu nie da się pisać.
- Skróty tylko na Windows, poza nim opcja schowana.
- Gitary Xbox One (GameInput) działają tylko na Windows. Klawiatura i zwykłe pady do sprawdzenia.

**Mac M1 (arm64)**

- electron-builder: cel `zip` albo `dmg`, ikona `.icns`, podpis ad-hoc (`identity: "-"`).
- Aktualizacja podmienia cały pakiet `.app`, gry muszą leżeć poza nim.
- Bez konta Apple Developer (99 USD rocznie) gracz raz zezwala na uruchomienie w Ustawienia systemowe → Prywatność i ochrona.
- Próba na MacBooku autora.

**Linux (x64)**

- Najprościej `tar.gz` z tym samym układem folderu co na Windows, wtedy obecna podmiana plików prawie wystarcza. AppImage to jeden plik, ale wymaga innej aktualizacji.
- Do sprawdzenia: piaskownica Chromium na nowszych dystrybucjach (np. Ubuntu), Wayland i X11, prawa do gitar i padów.
- Brakuje komputera do próby: maszyna wirtualna sprawdzi launcher, ale nie płynność.

**Kolejność:** próbny launcher na Maca bez wydania, próba autora, potem Linux na tych samych zmianach.
