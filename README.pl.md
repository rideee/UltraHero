<p align="center">
  <img src="assets/ui/neon.webp" alt="Ultra Hero" width="420">
</p>
<!-- version-footer -->
<p align="center"><sub>v0.6.25 · Open Source (GPL-3.0) · created by Michał Kątnik · github.com/rideee/UltraHero</sub></p>
<!-- /version-footer -->

<p align="center">
  <b>Graj utwory z biblioteki Clone Hero solo lub w grupie do czterech osób.</b><br>
  Podłącz gitarę USB, pad albo klawiaturę. Graj na Windowsie, w przeglądarce lub na własnym serwerze.
</p>

<p align="center">
  <a href="https://github.com/rideee/UltraHero/releases/latest"><b>Pobierz na Windows x64</b></a> ·
  <a href="#2-serwer-domowy-docker">Serwer Docker</a> ·
  <a href="#zrzuty-ekranu">Galeria</a> ·
  <a href="README.md">English</a>
</p>

![Rozgrywka](docs/screenshots/pl-gameplay.webp)

## Spis treści

- [Co potrafi](#co-potrafi)
- [Zrzuty ekranu](#zrzuty-ekranu)
- [Jak grać: trzy sposoby](#jak-grać-trzy-sposoby)
- [1. Aplikacja na komputer (Windows)](#1-aplikacja-na-komputer-windows)
- [2. Serwer domowy (Docker)](#2-serwer-domowy-docker)
- [3. Ze źródeł (dla programistów)](#3-ze-źródeł-dla-programistów)
- [Utwory](#utwory)
- [Chart Forge (naprawa plików utworów)](#chart-forge-naprawa-plików-utworów)
- [Sterowanie](#sterowanie)
- [Profile, wyniki i administrator](#profile-wyniki-i-administrator)
- [Licencje i autorzy](#licencje-i-autorzy)
- [Plany](#plany)

## Co potrafi

- **The Underground.** Każdy profil zaczyna od tej sceny i zapamiętuje Twój wybór. W grze wieloosobowej tło wybiera pierwszy gracz. W klubie 3D gra pięcioosobowy zespół: muzycy trzymają tempo utworu, wokaliści śpiewają, gdy jest wokal, a bez niego tańczą. Ekran za nimi pokazuje czas do końca, tytuł i wykonawcę, a kamery zaglądają zza pleców zespołu także na publiczność i tancerki. W **Ustawienia → Tło** możesz też wybrać stałą panoramę, czerń lub klub Legacy z teledyskami.
- **Tor 3D.** Progi pozostają wysunięte i podświetlone podczas trzymania nuty. Białe światło wyróżnia HOPO, faktura na czubku oznacza tap, a brzegi toru świecą w wybranym kolorze Ultra.
- **Kampania i sklep.** Wyrusz w trasę z utworami ze swojej biblioteki, samodzielnie albo z maksymalnie trójką znajomych. Zdobywaj gwiazdki, żeby odblokować kolejne etapy. Za Ultcoiny kupisz motywy toru, kolory Ultra, efekty trafień, style nicku i tytuły. Wygląd nie wpływa na punktację.
- **Setlisty i rywale.** Ułóż kolejkę utworów na grę solo lub ze znajomymi. Zmierz się z zapisanym występem i śledź różnicę punktów podczas gry.
- **Analiza występu.** Po utworze sprawdź wyczucie rytmu, pudła na poszczególnych progach i rodzaje nut. W trybie ćwiczeń powtórz fragmenty, na których tracisz punkty.
- **Twoja muzyka.** Czyta utwory w formacie Clone Hero: folder z `notes.chart` albo `notes.mid` i `song.ini`, plik `.zip` albo `.sng`. Utwory z osobnymi ścieżkami (gitara, bas, perkusja, wokal) grają razem, równo.
- **Pełne mechaniki.** Akordy, HOPO i tapy, nuty open, sustainy z whammy, combo i mnożnik, Ultra (podwójne punkty, ładowane specjalnymi frazami), solówki z bonusem, nazwy sekcji.
- **Dwa style gry.** *Gamepad mode* (nutę gra samo wciśnięcie progu, wygodne na klawiaturze i padzie) albo klasyczny *tryb ze strumem* (trzymasz próg i uderzasz strum).
- **Brakujące poziomy liczy gra.** Gdy utwór ma tylko poziom Ekspert, gra sama robi z niego Trudny, Średni i Łatwy (oznaczone ikonką robota).
- **Uczciwy rytm.** Czas liczony z zegara dźwięku, wbudowana kalibracja opóźnienia dźwięku i obrazu, oceny Perfect / Good / OK.
- **Ćwiczenia i karaoke.** Ćwiczenie wybranej sekcji w wolniejszym tempie (bez zmiany wysokości dźwięku) w pętli; wyniki z podziałem na sekcje z zaznaczoną najsłabszą; tekst piosenki u góry ekranu w grze solo.
- **Wygodna biblioteka.** Ulubione, sortowanie i grupy (wykonawca, tytuł, ostatnio lub najczęściej grane, trudność), szybkie przewijanie, podgląd utworu, najlepszy wynik przy każdym utworze. Partie: gitara, bas, rytmiczna, gitara co-op i klawisze.
- **Profile i wspólne wyniki.** Na serwerze każdy gracz ma profil z hasłem, na jednym urządzeniu może być zalogowanych kilku graczy, a wyniki wszystkich widać w tablicy. Każdy ukończony utwór zostaje w tablicy na zawsze, z małą ikonką, czym grano (klawiatura, pad, gitara) i czy ze strumem. Tablicę można przeszukiwać po graczu, utworze, wykonawcy i poziomie.
- **Ustawienia przy graczu.** Profile sterowania, prędkość nut, tryb dla daltonistów, automatyczne Ultra, wyciszanie przy pudle i kalibracja (osobno dla każdego urządzenia) należą do profilu gracza na serwerze, więc idą za nim na każdy komputer.
- **Dodatki serwera domowego.** Publiczna strona `/stats` z wykresami i wszystkimi wynikami, panel `/admin` w przeglądarce (dziennik zdarzeń, profile, wyniki, biblioteka utworów z wgrywaniem, kopia bazy) i dymki na żywo w grze, gdy ktoś się zaloguje albo zacznie utwór.
- **Gra wieloosobowa dla 2–4 graczy.** Każdy na swoim padzie albo klawiaturze (dwie osoby zagrają na jednej klawiaturze), każdy z własną partią i poziomem. Rywalizacja albo kooperacja ze wspólnym wynikiem, Ultra zespołu i tabelą wyników drużyn.
- **Profile sterowania.** Kilka zestawów klawiszy i przycisków pada, każdy z własnym trybem gry, wybierany przed każdą grą.
- **Szerokie ekrany.** Wszystko, co ważne, jest w środkowym 16:9; monitory 21:9 i 32:9 pokazują więcej sceny.
- **Zasady trafień jak w Clone Hero** (*Klasyczne*): okno ±70 ms, trzymane progi, granie nut przy trzymanej długiej. Łagodniejsze *Uproszczone* wybierzesz jednym kliknięciem, mają osobne tabele.
- **Klawiatura, pad, gitara USB.** Znane gitary (CRKD, PDP, Rock Band i Guitar Hero na Xbox 360, Xbox One, PS3, PS4, PS5 i Wii) dostają gotowy profil. Każdy klawisz i przycisk można przypisać od nowa; kreator gitary USB prosi po kolei o każdy próg, strum, whammy i przechył i sam rozpoznaje przyciski i osie (działa, gdy przeglądarka widzi gitarę jako pad).
- **Polski i angielski**, ekran *Jak grać* z opisem każdej mechaniki i Twoimi aktualnymi klawiszami, tryb dla daltonistów, wyciszanie ścieżki gitary przy pudle, muzyka w menu (jej tytuł widać w rogu), podgląd utworów.

## Zrzuty ekranu

Zrzuty z Ultra Hero 0.6.14 z przykładowymi profilami, utworami i wynikami.

| | |
|:-:|:-:|
| ![Zespół z bliska](docs/screenshots/pl-closeup.webp) Zespół z bliska | ![Widok zza pleców zespołu](docs/screenshots/pl-backstage.webp) Klub zza pleców zespołu |
| ![Menu główne](docs/screenshots/pl-menu.webp) Menu główne | ![Wybór utworu](docs/screenshots/pl-songselect.webp) Wybór utworu |
| ![Kampania](docs/screenshots/pl-campaign.webp) Trasa koncertowa | ![Sklep](docs/screenshots/pl-shop.webp) Podgląd toru w sklepie |
| ![Wyniki](docs/screenshots/pl-results.webp) Wyniki | ![Najlepsze wyniki](docs/screenshots/pl-highscores.webp) Najlepsze wyniki z szukaniem |
| ![Jak grać](docs/screenshots/pl-howto.webp) Jak grać | ![Ustawienia](docs/screenshots/pl-settings.webp) Ustawienia |
| ![Lobby gry wieloosobowej](docs/screenshots/pl-lobby.webp) Lobby gry wieloosobowej | ![Wyniki kooperacji](docs/screenshots/pl-coop.webp) Najlepsze wyniki kooperacji |

Czterech graczy na ekranie 16:9, każdy tor w ćwiartce:

![Gra wieloosobowa](docs/screenshots/pl-multiplayer.webp)

Na monitorze 32:9 tor zostaje tej samej wielkości, a scena wypełnia dodatkową szerokość:

![Ultrawide](docs/screenshots/pl-ultrawide.webp)

Na serwerze domowym strona `/stats` i panel `/admin` w przeglądarce:

| | |
|:-:|:-:|
| ![Statystyki](docs/screenshots/pl-stats.webp) Statystyki (`/stats`) | ![Najlepsze wyniki na /stats](docs/screenshots/pl-stats-scores.webp) Każdy wynik z ikonkami urządzenia i strumu |
| ![Administracja](docs/screenshots/pl-admin.webp) Zarządzanie graczami w /admin | ![Profile](docs/screenshots/pl-profiles.webp) Wybór profilu w grze |

## Jak grać: trzy sposoby

| | Dla kogo | Co jest potrzebne |
|---|---|---|
| **[Aplikacja na komputer](#1-aplikacja-na-komputer-windows)** | Jeden komputer, nic do ustawiania | Windows 10/11 |
| **[Serwer domowy](#2-serwer-domowy-docker)** | Dom albo grupa znajomych: wspólne utwory, profile i wyniki, gra z każdego urządzenia w sieci | Komputer z Dockerem (NAS, serwer domowy, mini PC) |
| **[Ze źródeł](#3-ze-źródeł-dla-programistów)** | Programiści | Node.js 24 |

Gra jest rozwijana i testowana w przeglądarkach na silniku Chromium (Chrome, Edge, Opera, Brave) i w oknie aplikacji na komputer, które też jest Chromium.

## 1. Aplikacja na komputer (Windows)

![Ultra Hero Launcher](docs/screenshots/pl-launcher.webp)

1. Pobierz `UltraHero-Launcher-<wersja>.zip` z [Releases](https://github.com/rideee/UltraHero/releases/latest) i rozpakuj do osobnego folderu, np. `D:\Gry\UltraHero`. Nie ma instalatora.
2. Uruchom **Ultra Hero Launcher.exe** i kliknij **POBIERZ GRĘ**. Gra trafi do folderu `games` obok launchera. Program nie ma podpisu cyfrowego, więc przy pierwszym uruchomieniu Windows SmartScreen może ostrzec: *Więcej informacji → Uruchom mimo to*.
3. W grze: **Graj solo → Połącz folder z muzyką…** i wskaż folder z utworami (np. folder `Songs` z Clone Hero). Aplikacja go zapamięta i przeczyta razem ze wszystkimi podfolderami. **Dodaj następny folder…** dokłada kolejne miejsca, a gra łączy je w jedną bibliotekę.
4. Gra poprosi o założenie profilu. Panel administratora (w **Profile**) przy pierwszym wejściu poprosi o ustawienie hasła.

- **Aktualizacje:** launcher pokazuje nowe wersje gry i samego siebie, a instaluje je jeden przycisk. Poprzednia wersja gry zostaje i można do niej wrócić w ustawieniach launchera.
- **Kilka serwerów:** każdy adres dodany w ustawieniach launchera (od 1.3.0) ma własny przycisk na ekranie startowym i własne „Skąd brać grę”.
- W ustawieniach launchera są też ustawienia tego komputera: serwery gry, foldery z utworami, scena 3D albo statyczny obraz, pełny ekran, skróty na pulpicie i w menu Start.
- **Słaby komputer albo szybki monitor?** W **Ustawienia → GRAFIKA** jest jakość obrazu (automatyczna, wysoka, średnia, niska), każda część sceny osobno, ostrość sceny i limit klatek. **TEST WYDAJNOŚCI** pokazuje kilkanaście sekund koncertu, średnią i najniższą liczbę klatek, i podpowiada jakość. `F3` włącza licznik klatek. Launcher ma te same ustawienia, bez testu.
- Starsze pliki `UltraHero-<wersja>-portable.exe` używają tego samego folderu danych, więc po przejściu na launcher profile i wyniki zostają.
- **F11** włącza i wyłącza pełny ekran (także *Ustawienia → Pełny ekran*).
- Ustawienia, profile i wyniki aplikacja trzyma w `%APPDATA%\ultra-hero` (`config.json` i folder `data`). Zrób kopię tego folderu, żeby nie stracić wyników.
- W środku aplikacja uruchamia ten sam mały serwer co wersja na Dockera, dostępny tylko pod `127.0.0.1`.
- **Gra z serwerem domowym:** wpisz jego adres w **Ustawienia → SERWER GRY**. **SKĄD BRAĆ GRĘ** wybiera, czy wczytać całą grę z serwera, czy z tego komputera (z serwera przychodzą wtedy tylko utwory, profile i wyniki). Gdy wersje nie pasują, aplikacja sama wczytuje grę z serwera.

## 2. Serwer domowy (Docker)

Jeden serwer dla całego domu: utwory leżą w jednym folderze na serwerze, każdy gra w swojej przeglądarce, a wyniki są wspólne.

### Wymagania

- Docker z Docker Compose (dowolny NAS albo serwer domowy z kontenerami, np. ZimaOS, Unraid, TrueNAS, Synology, Raspberry Pi 4/5 albo mini PC).
- Folder z utworami na tym komputerze.
- Urządzenia do gry: przeglądarka na silniku Chromium.

### Instalacja

```bash
git clone https://github.com/rideee/UltraHero.git
cd UltraHero/docker
cp .env.example .env
```

Uzupełnij `.env`:

| Zmienna | Znaczenie |
|---|---|
| `ULTRAHERO_HOST` | Adres serwera w sieci (IP albo nazwa), który gracze wpisują w przeglądarce |
| `SONGS_PATH` | Ścieżka do folderu z utworami na serwerze (montowany tylko do odczytu) |
| `SINGER_LOOKUP` | Serwer pyta darmową bazę MusicBrainz, czy u wykonawcy z Twojej biblioteki śpiewa kobieta, czy mężczyzna, żeby na scenie śpiewała właściwa osoba. Popularnych wykonawców gra zna z własnej listy (`server/singers.json`), a serwer pyta tylko o pozostałych. Wysyła tylko nazwy wykonawców i zapamiętuje odpowiedzi. `0` wyłącza; administrator może to też wyłączyć na `/admin` |
| `ADMIN_PASSWORD` | Hasło administratora (zakładanie i usuwanie profili, nowe hasła graczy). Puste wyłącza panel |
| `HTTP_PORT` / `HTTPS_PORT` | Porty na serwerze (domyślnie 8080 i 8443) |

Uruchom:

```bash
docker compose up -d --build
```

Otwórz `https://ULTRAHERO_HOST:8443` na dowolnym urządzeniu w sieci.

### Po co HTTPS i skąd ostrzeżenie o certyfikacie

Przeglądarki pozwalają na pady i część innych funkcji tylko na bezpiecznych stronach (HTTPS albo `localhost`). Dołączony kontener **Caddy** podaje grę po HTTPS z certyfikatem z własnego, lokalnego urzędu certyfikacji. Ten urząd nie jest publicznie znany, więc przeglądarka za pierwszym razem ostrzega. Możesz:

- raz zaakceptować ostrzeżenie na każdym urządzeniu, albo
- zainstalować na urządzeniach certyfikat główny tego urzędu, wtedy ostrzeżenie zniknie na stałe. Caddy tworzy go przy pierwszym uruchomieniu: `docker/caddy/data/caddy/pki/authorities/local/root.crt`.

Gra odpowiada też po zwykłym HTTP pod `http://ULTRAHERO_HOST:8080`, ale tam przeglądarka może zablokować pady.

### Za własnym reverse proxy (domena z publicznym certyfikatem)

Jeśli masz już reverse proxy (Nginx Proxy Manager, Traefik, Caddy…) z domeną i publicznym certyfikatem, skieruj je na port HTTP kontenera gry (`8080`); usługę `caddy` możesz wtedy usunąć z `docker-compose.yml`. Wystarczy zwykłe przekazywanie HTTP; pliki audio są podawane z obsługą zakresów (Range).

### Aktualizacja

```bash
cd UltraHero
git pull
cd docker
docker compose up -d --build
```

Profile, wyniki i dziennik zdarzeń leżą w bazie SQLite `docker/data/ultrahero.db` i przetrwają aktualizację. Kopię zrobisz, zatrzymując kontener i kopiując ten plik (razem z `ultrahero.db-wal`, jeśli jest). Hasła są zapisane tylko jako skróty scrypt.

### Bez Dockera

```bash
npm ci
npm run build
SONGS_DIR=/ścieżka/do/utworów DATA_DIR=/ścieżka/do/danych ADMIN_PASSWORD=zmien-mnie PORT=8080 npm run server
```

HTTPS ustaw przed nim sam (patrz wyżej).

### Dodawanie utworów na serwerze

Skopiuj foldery utworów, pliki `.zip` albo `.sng` do `SONGS_PATH`, potem otwórz `/admin` → **Biblioteka** i naciśnij **Odśwież**. W tym samym miejscu możesz pozwolić graczom samym odświeżać bibliotekę i dodawać utwory prosto do swojej przeglądarki (*Dodaj pliki…* / *Dodaj folder…*; te zostają tylko na ich urządzeniu). Oba przełączniki są domyślnie wyłączone. Bez panelu administratora nowe utwory gra wczytuje po odświeżeniu strony.

## 3. Ze źródeł (dla programistów)

Wymaga Node.js 24.

```bash
git clone https://github.com/rideee/UltraHero.git
cd UltraHero
npm install
npm run dev          # http://localhost:5173
```

| Polecenie | Co robi |
|---|---|
| `npm run dev` | Serwer deweloperski z przeładowaniem na żywo; nakładka debugowa włączona (Shift+F3 przełącza) |
| `npm test` | Testy (Vitest): parsery chartów, rytm, punktacja, biblioteka, serwer |
| `npm run typecheck` | Sprawdzenie typów TypeScript |
| `npm run build` | Wersja produkcyjna w `dist/` |
| `npm run server` | Podaje `dist/` z folderem utworów i profilami (patrz *Bez Dockera*) |
| `npm run desktop` | Buduje i otwiera aplikację Electron |
| `npm run dist:win` | Buduje przenośną aplikację na Windows w `release/`. Obsługa gitar Xbox wymaga też Visual Studio Build Tools (C++) i Windows SDK |
| `npm run launcher` | Otwiera launcher, który pobiera i aktualizuje grę ([jak działa](docs/plan-launcher.md)); `npm run dist:launcher` i `npm run dist:game` budują go i paczkę gry |

Bez serwera gra działa w całości w przeglądarce: utwory łączysz przez File System Access API albo zapisujesz w IndexedDB, wyniki zostają w przeglądarce.

Mapa kodu i zasady: [CLAUDE.md](CLAUDE.md). Decyzje projektowe: [docs/projekt-gry.md](docs/projekt-gry.md).

## Utwory

Ultra Hero używa tego samego formatu co Clone Hero:

```
Songs/
  Wykonawca - Tytuł/
    notes.chart     (albo notes.mid)
    song.ini
    song.ogg        (albo guitar.ogg, bass.ogg, drums.ogg, vocals.ogg… ; działają też .opus / .mp3 / .wav)
    album.png       (okładka, opcjonalnie)
  Inny utwór.sng
  Jeszcze inny.zip
```

Gra ma w sobie jeden przykładowy utwór (*Rock Theme Song*, Umplix, CC0) i metronom do kalibracji. Resztę utworów dodajesz sam; używaj tylko takich, do których masz prawo.

## Chart Forge (naprawa plików utworów)

**Ultra Hero Chart Forge** to osobna aplikacja na Windows (własne wydanie, `UltraHero-ChartForge-<wersja>.exe`), która poprawia pliki utworów, żeby były pełne w każdej grze, także w Clone Hero i YARG. Ma trzy zakładki:

- **Poziomy:** zapisuje łatwiejsze poziomy generowane przez grę prosto do plików chartów.
- **Trudność:** uzupełnia brakującą ocenę 0–6 każdego instrumentu, liczoną z nut tak jak w grze. Na życzenie zastępuje też istniejące oceny.
- **Długość:** poprawia brakujący albo zły czas utworu według długości nagrania.

1. Wybierz folder biblioteki utworów (albo przeciągnij go na okno). Narzędzie skanuje foldery utworów (`notes.mid` / `notes.chart`) i pliki `.sng` i pokazuje, czego brakuje albo co jest źle. Archiwa ZIP są pomijane.
2. Wybierz zapis: **Do nowego folderu** (domyślnie: trafiają tam tylko zmienione utwory, w tym samym układzie folderów, oryginały zostają nietknięte) albo **Podmień oryginalne pliki** (z opcjonalną kopią `.bak`).
3. Odznacz to, czego nie chcesz zmieniać, i kliknij przycisk. Brakujące poziomy Trudny, Średni i Łatwy powstają z najtrudniejszego istniejącego według tych samych zasad co w grze; każdy zapisany plik jest odczytywany ponownie i sprawdzany.

Ze źródeł: `npm run forge` (okno), `npm run dist:forge` (przenośny .exe w `release-forge/`).

![Chart Forge](docs/screenshots/pl-chart-forge.webp)

## Sterowanie

Sterowanie jest zapisane w **profilach sterowania**: każdy profil ma swoje klawisze, przyciski pada i tryb gry (*bez strumu* = gamepad mode albo *ze strumem*). Na start są cztery, więc przy jednym komputerze zagrają nawet cztery osoby:

| Profil | Progi | Strum | Ultra | Whammy |
|---|---|---|---|---|
| Klawiatura 1 | `A` `S` `D` `F` `G` | `Spacja` | `X` | `Q` |
| Klawiatura 2 (prawa strona) | `.` `/` `Num 1` `Num 2` `Num 3` | `Num Enter` (w dół) / `Num 9` (w górę) | `Num 0` | `prawy Shift` |
| Pad XBOX | `LT` `LB` `RB` `RT` `A` | Krzyżak albo dowolna gałka góra / dół | `Y` / `Back` | Dowolna gałka w lewo / prawo |
| Pad XBOX - A w środku | `LT` `LB` `A` `RB` `RT` | Krzyżak albo dowolna gałka góra / dół | `Y` / `Back` | Dowolna gałka w lewo / prawo |

Profile klawiatury nie mają przycisków pada, a profile pada nie mają klawiszy (poza `Esc` do pauzy), więc grając na padzie wybierz w „Kto gra?” profil pada.

Na serwerze profile sterowania należą do zalogowanego gracza (każdy ma swój zestaw; goście pożyczają profil któregoś gracza). **Ustawienia → Sterowanie** najpierw pyta, czyje profile edytujesz; wiersz **GRACZ** na górze ustawień wybiera, czyje ustawienia gry zmieniasz.

**Gitara USB:** naciśnij dowolny przycisk, a gra zaproponuje gotowy profil. Dla nieznanej gitary otwórz profil sterowania i wybierz **KREATOR GITARY USB…**. Gra prosi po kolei o każdy próg, strum w dół i w górę, whammy, Ultra (przechył albo przycisk) i Start; `Enter` pomija krok, `Esc` anuluje, a na końcu zielony próg zapisuje.

Każdy profil działa też z padem. Przed każdym utworem (także solo) okienko **Kto gra?** pozwala wybrać gracza, profil sterowania i tryb, więc ktoś inny zagra na swoich klawiszach bez wchodzenia w ustawienia. Gra pamięta ostatni profil każdego gracza. Profilami zarządzasz w **Ustawienia → Sterowanie**: nazwa, tryb, klawisze (jedna akcja może mieć kilka klawiszy lub przycisków: naciśnięcie dodaje klawisz, ponowne naciśnięcie go zdejmuje), nowe profile (zawsze zostają co najmniej cztery). Ekran *Jak grać* zawsze pokazuje klawisze używanego profilu.

### Wielu graczy (lokalnie, 2–4 osoby)

Na padzie gałki poruszają po menu tak jak krzyżak. Nowe profile sterowania są puste: wszystkie klawisze przypisujesz sam.

**Wielu graczy lokalnie** w menu GRAJ otwiera listę utworów; po wyborze utworu otwiera się lobby:

- Każdy gracz dołącza, naciskając próg lub strum na swoim urządzeniu: padzie albo klawiszach profilu klawiatury. Klawiatura 1 i Klawiatura 2 (prawa strona) liczą się jako dwa urządzenia, więc dwie osoby zagrają na jednej klawiaturze.
- Każdy wybiera swój profil (gdy jest zalogowany), profil sterowania, tryb, partię i poziom. `Del` usuwa gracza. `Tab` (pad: X) przeskakuje do następnego gracza (`Shift+Tab` wstecz), `PgUp` do trybu gry, `PgDn` do GRAJ.
- Gra wieloosobowa wymaga co najmniej 2 graczy; w pojedynkę służy Graj solo.
- **Rywalizacja**: każdy gra na siebie, wygrywa najwyższy wynik. **Kooperacja**: liczy się wspólny wynik zespołu. Ultra zespołu: gdy kilku graczy ma Ultra włączone naraz, każdy dostaje ×3 (dwóch graczy) albo ×4 (trzech, czterech) zamiast ×2.
- Tory stoją obok siebie: na ekranach ultrawide w pełnym rozmiarze, na 16:9 mniejsze. Czterech graczy na 16:9 gra w siatce 2×2 (każdy tor w ćwiartce ekranu). Nicki, wyniki i gwiazdki są czytelne u góry pasa każdego gracza; pod nimi każdy widzi swoje klawisze przez pierwsze sekundy utworu i w pauzie. Układ zmienia się w locie przy zmianie okna.
- Gra pamięta lobby (gracze, urządzenia, partie, tryb) na kolejną sesję.

| Akcja | Klawiatura (pierwszy profil) | Pad |
|---|---|---|
| Progi (zielony, czerwony, żółty, niebieski, pomarańczowy) | `A` `S` `D` `F` `G` | `LT` `LB` `RB` `RT` `A` |
| Strum (tryb ze strumem) | `Spacja` | Krzyżak albo dowolna gałka góra / dół |
| Ultra | `X` | `Y` / `Back` |
| Whammy | `Q` | Dowolna gałka w lewo / prawo |
| Pauza | `Esc` | `Start` |

| Wszędzie | |
|---|---|
| `F8` | Wyciszenie / włączenie dźwięku |
| `Num +` / `=`, `Num −` / `-` | Głośność ogólna w górę / w dół (klawisze do zmiany w ustawieniach; w czasie gry klawisz przypisany graczowi zostaje dla gry) |
| `F11` | Pełny ekran |
| `F3` | Licznik klatek |
| `Shift` + `F3` | Nakładka debugowa (czas klatki, zegar dźwięku, rozdzielczość) |
| `Backspace` / prawy przycisk myszy | Wstecz |

## Profile, wyniki i administrator

- **Bez serwera** (sama przeglądarka): nie ma profili, wyniki zostają w przeglądarce.
- **Na serwerze i w aplikacji** gra wymaga profilu. Po *Naciśnij dowolny klawisz* logujesz się, wpisując nick i hasło, albo zakładasz nowy profil. Lista profili nie jest publiczna.
- **Kilku graczy na jednym urządzeniu:** kolejne profile logujesz w **Profile**; profil domyślny (★) gra solo. Gdy zalogowanych jest kilku graczy, *Graj* pyta, kto gra, i wynik trafia do tej osoby. **Wyloguj** pozwala wylogować jednego gracza albo wszystkich. To czyści tylko pamięć przeglądarki; profile zostają na serwerze.
- **Najlepsze wyniki** domyślnie pokazują wszystkich graczy, pogrupowanych po utworze (wyżej trudniejszy poziom i wyższy wynik). ← → przełącza zakładki *Moje*, *Wszyscy gracze* i *Kooperacja*, a szukać można po graczu, tytule, wykonawcy i poziomie.
- **Kooperacja** ma osobną tabelę: wynik drużyny z każdego ukończonego utworu w kooperacji razem ze składem (gracze, partie, poziomy). Na serwerze wynik drużyny zapisuje się, gdy choć jeden gracz ma profil; goście, którzy z nim grali, też są w składzie. Bez serwera wyniki drużyn zostają w przeglądarce. W grze wieloosobowej wynik każdego gracza z profilem trafia też do jego wyników, jak w solo; własne wyniki gości zapisują się tylko bez serwera.
- **Administrator** (Profile → Administrator): lista profili, nowe hasło dla gracza, usuwanie profilu. Na serwerze hasło to `ADMIN_PASSWORD`; w aplikacji ustawiasz je przy pierwszym wejściu.
- **Publiczne statystyki** pod adresem `/stats` obejmują profile, rankingi, pojedyncze występy, setlisty i trasy koncertowe. Możesz tam też przeglądać sklep, a po zalogowaniu wydawać Ultcoiny.
- **Strona administratora `/admin`** (w przeglądarce, poza grą; to samo hasło co w panelu w grze): przegląd z wykresami (gry, logowania i nieudane logowania dziennie, najczęściej grane utwory, najaktywniejsi gracze, stan serwera), dziennik zdarzeń z filtrami (rodzaj, gracz, tekst, daty), profile (szczegóły z ustawieniami i sesjami, nowe hasło, wylogowanie wszędzie, reset ustawień, usunięcie, nowy profil), wszystkie zapisane wyniki z usuwaniem pojedynczych, biblioteka utworów (każdy utwór z folderu serwera z szukaniem i sortowaniem; ukrywanie, wgrywanie `.sng`, `.zip` albo folderu utworu, usuwanie do kosza, przywracanie; problemy w bibliotece) i pobranie spójnej kopii bazy. Wgrywanie i usuwanie wymagają zapisu do folderu utworów (`SONGS_PATH` podpięty bez `:ro`).

## Licencje i autorzy

- **Kod:** GPL-3.0-or-later ([LICENSE](LICENSE)).
- [Modele zespołu, szkielety, animacje i sprzęt](assets/band/README.md) — Michał Kątnik (rideee), wykonane w Meshy i skryptami z `tools/`, CC BY 4.0. Cały zespół jest w tym repozytorium, więc każda wersja gry pokazuje ten sam koncert.
- **Własne grafiki, logo, ikony, charty i scena klubu:** CC BY-SA 4.0, autor gry (klub, zespół i publiczność wygenerowane w Gemini, animacje w Wan 2.2).
- **Muzyka w grze:** *Rock Theme Song* (Umplix), CC0 (OpenGameArt).
- **Modele postaci 3D** na podstawie [Universal Base Characters](https://quaternius.com/packs/universalbasecharacters.html) — Quaternius (CC0 1.0).
- **Czcionki:** Exo 2, Barlow Semi Condensed, VT323, Jersey 10, New Rocker (SIL Open Font License).
- **Zbudowane na** three.js, Vite, TypeScript i Electronie.

Pełna lista cudzych zasobów: [ASSETS.md](ASSETS.md).

Autor: Michał Kątnik.

## Plany

- **0.2 (gotowe):** gra wieloosobowa dla 2–4 graczy, kooperacja z Ultra zespołu i tabelą drużyn, profile sterowania. Zobacz [CHANGELOG.md](CHANGELOG.md#polski).
- **0.3 (gotowe):** kreator gitary USB, ustawienia graczy na serwerze, strony `/stats` i `/admin`, powiadomienia na żywo, baza SQLite, każdy wynik zapisany z ikonkami urządzenia i strumu.
- **0.4 (gotowe):** żywa scena w klubie z animowanym zespołem i publicznością, teledyski na ekranie LED sceny, tryb ćwiczeń i karaoke, ulubione i sortowanie, Chart Forge.
- **0.5 (dostępna)** wprowadza nowy interfejs i scenę The Underground w aplikacji oraz przeglądarce.
- **Dalej:** kolejne sceny i tła.
