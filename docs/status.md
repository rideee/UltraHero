# Stan prac — 2026-12-23

## Launcher 1.3.0 — w repo, nie wydany

1.3.0 (2026-12-25): lista serwerów i zakładki ustawień. Sprawdzony na danych próbnych z dwoma serwerami, z grą 0.5.73 i 0.5.83: start z każdego serwera, zmiana „skąd brać grę” w grze, wyłączony serwer, osiem serwerów, usuwanie. Nie sprawdzono: prawdziwych danych autora i adresu z HTTPS. Plan 0.6 uzupełniony o porównanie z Clone Hero, nazwę Uproszczony i dawne wyniki.

## Gra 0.6.27 — w repo, nie wydana

0.6.27 (2026-12-26). Wznowienie sprawdzone przez Start i zielony próg udawanej gitary, Esc i Enter: za każdym razem 3, 2, 1. Niesprawdzone: prawdziwa gitara, odliczanie w grze wieloosobowej na ekranie. Wydane na GitHubie razem z launcherem 1.3.2 i Chart Forge 1.1.0. Launcher 1.3.1 pobrał grę z GitHuba i sam przeszedł na 1.3.2 (8 s).

## Gra 0.6.26 — w repo, nie wydana

0.6.26 (2026-12-26). Aplikacja, 5120×1440, utwór próbny 42 s. 240 Hz bez limitu, automatycznie: co druga klatka w całości 98–100 W (6, 45 i 18 zgubionych), w dwóch pasach 115–118 W (35 i 41). Limit 120, tyle co nuty → co druga klatka: 82 → 54 W, 2 → 0 zgubionych. Limit 60: 45 → 39 W, 0 → 1. Limit 60 i procesor spowolniony 4 razy: 16 → 8 zgubionych, ostrość sceny 0,85 → 1. Sprawdzanie listy urządzeń (gitara) 1,2–1,5 ms dwa razy na sekundę, w głównym procesie aplikacji. Niesprawdzone: prawdziwy monitor 60 i 120 Hz, słabszy komputer.

## Gra 0.6.25 — w repo, nie wydana

0.6.25 (2026-12-26). Pomiary w aplikacji, 5120×1440, utwór próbny 42 s. Limit 120: koncert najwyżej 30 klatek bez pasów 235 zgubionych, z pasami 0, pobór karty 82 → 46 W. Procesor spowolniony 4 razy, limit 60: 24 → 9 zgubionych, ostrość sceny 0,85 → 1. Bez limitu (240 Hz), automatycznie: 26 → 12 przycięć, 156 → 116 W. Pauza po odłączeniu i cofnięcie toru sprawdzone na udawanej gitarze w przeglądarce, moduł GameInput tylko na podłączonych urządzeniach. Niesprawdzone: wyłączenie prawdziwej gitary, słabsza karta, style w całym utworze.

## Gra 0.6.24 — w repo, nie wydana

Chart Forge 1.1.0 (2026-12-25, nie wydany): zakładki TRUDNOŚĆ i DŁUGOŚĆ, nowy wygląd. Skan ok. 2700 utworów tylko do odczytu, zapis sprawdzony na kopiach w obu trybach (nowy folder i podmiana: każdy z 40 zmienionych plików ma wierną kopię .bak). Launcher 1.3.2 (nie wydany) instaluje i uruchamia 0.6.24 w folderze próbnym.

0.6.24 (2026-12-25): punkty 18–22 i 24 planu. Pomiary w aplikacji, 5120×1440, 240 Hz: rzadsza scena w obu kolejnościach 178/170 → 10/7 zgubionych klatek. Lampy: ta sama klatka z przodu 2,94 → 2,3 ms, zza zespołu 3,34 → 2,8 ms, największa różnica piksela 1/255. Wyostrzanie bez mierzalnego kosztu. Pamięć utworów sprawdzona w aplikacji z serwerem próbnym. Niesprawdzone: Mac, słabsza karta, cały utwór z rzadszą sceną.

## Gra 0.6.23 — w repo, nie wydana

Pokoje na żywo i style interfejsu. Sprawdzone w dwóch przeglądarkach na jednym komputerze (start z różnicą 12 ms); przez internet i na padach nie.

## Gra 0.6.22 — w repo, nie wydana

Kampania: rozstaje, zespół, bus, trasy z zasadą, filtr puli. Sprawdzone testami serwera i w przeglądarce na utworach próbnych; całej trasy nie rozegrano.

## Gra 0.6.21 — w repo, nie wydana

Cele utworu, szkoła gitary, słabe miejsca. Sprawdzone w przeglądarce i testami serwera; brzmienia lekcji nikt jeszcze nie słyszał, a HOPO i tapów nie sprawdzono na prawdziwej gitarze.

## Gra 0.6.20 — w repo, nie wydana

Wspólne frazy, głośność części zespołu, podgląd wciśnięć, mniej błysków, filtr setlist. Status w Discordzie jest napisany i sprawdzony na udawanym Discordzie, ale ukryty: potrzebuje numeru aplikacji z portalu Discorda (`DISCORD_APP` w `electron/discord.mjs`).

## Gra 0.6.19 — w repo, nie wydana

Koncert na życzenie, nowe modyfikatory, płynne tempo. Sprawdzone w przeglądarce solo i dla dwóch graczy na klawiaturze; nie sprawdzone na padach.

## Gra 0.6.18 — w repo, nie wydana

Powtórki i dokładny zapis gry. Sprawdzone w przeglądarce: zagrany utwór próbny i jego powtórka mają ten sam wynik, także po przewijaniu. Nie sprawdzone na prawdziwej gitarze.

## Gra 0.6.17 — w repo, nie wydana

Pauza po odłączeniu, równa głośność, ćwiczenie od dowolnego miejsca. Sprawdzone z udawanym padem w przeglądarce; nie sprawdzone na prawdziwej gitarze ani ze słuchu.

## Gra 0.6.16 — w repo, nie wydana

Filtry, szukanie z literówkami, losowy utwór i nowe sortowania. Obejrzane w przeglądarce na 41 utworach próbnych; nie sprawdzone na gitarze ani na pełnej bibliotece autora.

## Gra 0.6.15 — w repo, nie wydana

Przegląd ekranu Informacje przed wydaniem (kampania, sklep, launcher), nowa galeria README z danymi demonstracyjnymi (zrzuty z 0.6.14), launcher 1.3.1: „(aktualna)” przy wersji i „Odśwież” zamiast „Sprawdź ponownie”. Rozgrywka bez zmian.

## Gra 0.6.14 — w repo, nie wydana

Krzywizna monitora domyślnie PŁASKI (bez zagięcia), a dla wygiętych tylko tyle, ile wynika z geometrii (1000R na 49 calach: brzeg 1,21 raza dalej zamiast 1,39). Kamera ujęć ustępuje na bok na każdym szerokim ekranie, także płaskim. Sprawdzone na zrzutach w 32:9 (płaski i 1000R) i odczytem rzutu na 16:9. Wrażenie w ruchu na prawdziwym wygiętym monitorze ocenia tylko autor. Niesprawdzone: 21:9 z wygiętym ekranem, Mac.

## Gra 0.6.13 — w repo, nie wydana

Gładkie ręce publiczności także dalej od kamery (cztery kształty modeli), bez modeli `tank` i `wavy`, krzywizna monitora w R zamiast procentów, zagięcie także w wolnej kamerze. Obejrzane piksel w piksel w 5120×1440 zza zespołu i z wolnej kamery. Zmierzone w aplikacji (limit 120, RTX 4070, jakość wysoka, autoplay): „Raining Blood” 3 zgubione klatki po 12,5 ms, utwór próbny 0, test bez limitu średnio 197 kl./s. Publiczność w ujęciu zza zespołu ok. 0,5 ms przy limicie. Niesprawdzone: prawdziwa gitara, słabsza karta, Mac, monitory o innej krzywiźnie.

## Gra 0.6.12 — w repo, nie wydana

Publiczność od nowa: pozy liczone staw po stawie na karcie (`Poses` w `crowd.ts`), nowe ruchy oceniane z boku i z tyłu, najlepsze modele w pierwszych rzędach. Ustawienie ZAOKRĄGLENIE OBRAZU, SZYBKA GRA SOLO nad KAMPANIĄ. Zmierzone w aplikacji (5120×1440, limit 120, RTX 4070, jakość wysoka, autoplay): „Raining Blood” bez zgubionej klatki w trakcie muzyki (jedna 2 s przed startem), utwór próbny 2. Pozy nie kosztują karty mierzalnie, cała publiczność w ujęciu zza zespołu ok. 0,5 ms. Test bez limitu: wysoka średnio 177 kl./s (w 0.6.11 193, przyczyna nieustalona, pozy to nie to). Niesprawdzone: prawdziwa gitara, słabsza karta, Mac (pozy wymagają zapisu do tekstury zmiennoprzecinkowej, `EXT_color_buffer_float`).

## Gra 0.6.11 — w repo, nie wydana

Nowe dłonie, ręce i ruchy publiczności (`tools/audience.py`, dziesięć modeli), zagięcie obrazu na ekranach szerszych niż 16:9 i pierwszeństwo procesów aplikacji. Zmierzone w aplikacji na pełnym ekranie 5120×1440, 240 Hz, limit 120, RTX 4070, jakość wysoka, autoplay: „Raining Blood” 0 zgubionych klatek, „My Happy Ending” 13 i 5 w dwóch przebiegach, utwór próbny 1. Zapis wszystkich wątków (trzy przebiegi, razem ok. 8 minut) nie złapał żadnej zguby: reszta przychodzi spoza gry i nie w stałych miejscach. Obejrzane w 32:9, 21:9 i 16:9. Niesprawdzone: prawdziwa gitara, słabsza karta, Mac.

## Gra 0.6.10 — w repo, nie wydana

Zapis zgubionych klatek (`src/render/frameLog.ts`, na serwerze `POST /api/frames`, tabela `frame_logs`), utwór próbny w teście wydajności (`src/game/testSong.ts`) i mniej przycięć. Zmierzone w aplikacji na pełnym ekranie 5120×1440, 240 Hz, limit 120, RTX 4070, jakość wysoka, autoplay: „Raining Blood” na ekspercie 72 → 6 zgubionych klatek na ok. 26 tys., „My Happy Ending” 5 na ok. 30 tys., utwór próbny 13 → 0. Niesprawdzone: prawdziwa gitara, słabsza karta, Mac.

## Gra 0.6.9 — w repo, nie wydana

0.6.9 (2026-12-25): zaliczone utwory trasy nie są podmieniane po usunięciu pliku (sprawdzone typami i testami, bez próby w grze). Długie nuty z 0.6.8 sprawdzone symulowaną gitarą na ekspercie: „Lonely Day” 627/627 i „Decode” 667/667 trafień w prawdziwej grze, a wszystkie trzymane akordy obu utworów w silniku przy 240 kl./s (118 puszczeń jednego progu, 91 złych progów).

## Gra 0.6.8 — w repo, nie wydana

0.6.8 (2026-12-25): poprawki po testach autora na prawdziwej gitarze (PDP Jaguar, wszystkie punkty o gitarze dobre). Trzymanie akordów, whammy, stałe sterowanie w utworze, miejsce okna i serduszka mają testy albo próbę w Edge / Electronie. Porównanie z YARG: „Hit Me With Your Best Shot” to dwa różne charty (284 i 401 nut na średnim), na charcie z YARG nasz silnik daje najwyżej 117 109 pkt, autor miał tam 99 820. Odtwarzanie zapisanych naciśnięć (`replay`) bywa niedokładne o kilka nut (62 013 zapisane, 59 412 odtworzone): do poprawy, zanim posłuży do przeliczania wyników. Nie sprawdzono: whammy ze słuchu, dymku z prawdziwą gitarą.

## Gra 0.6.7 — w repo, nie wydana

0.6.7 (2026-12-25): etapy 0.6.0–0.6.7 z `docs/plan-0.6.md` w jednym commicie. Testy: Uproszczone daje te same wyniki co silnik 0.5.84 na 7 nagranych przebiegach, każda zasada Klasycznego ma test, serwer i zarobek też. W Edge bez okna: udawana gitara PS3 (propozycja profilu, 16 trafień z rzędu), utwór na klawiaturze do końca z zapisem wyniku i naciśnięć, stara i nowa kampania na właściwych zasadach, okna wyboru. Nie sprawdzono: żadnej prawdziwej gitary, porównania z Clone Hero i YARG (0.6.8), gry kilku graczy do końca, kampanii od początku do końca.

## Gra 0.5.84 — w repo, nie wydana

0.5.84 (2026-12-25): kolejność kafli w /admin → Biblioteka, obejrzana na danych próbnych. Launcher 1.3.0 wydany (`launcher-v1.3.0`). W planie 0.6 pełna tabela wartości Clone Hero, YARG, YARG Casual i Ultra Hero, sprawdzona w kodzie YARG i podręczniku Clone Hero.

## Gra 0.5.83 — w repo, nie wydana

0.5.83 (2026-12-25): kolumna rangi szersza, gdy ktoś odpadł; `decodeText` czyta UTF-16; `SCAN_VERSION` 5. Plan 0.6 (gitary, potem silnik trafień): `docs/plan-0.6.md`, czeka na decyzję autora. Tabela wyników obejrzana z danymi przykładowymi, nie po prawdziwym utworze.

## Gra 0.5.82 — w repo, nie wydana

0.5.82 (2026-12-24): lista startowa wokalistów 491 wykonawców. Pomiar aplikacji z nowymi iskrami i torem przy 60 Hz i 1280×720: równe 60 kl./s, karta 37% przy domyślnych i 41% przy nowych. Nie zmierzono: 5120×1440 przy 240 Hz.

## Gra 0.5.81 — w repo, nie wydana

0.5.81 (2026-12-23): przegląd gry wieloosobowej. Zrzuty 2, 3 i 4 graczy przy 1920×1080, 2560×720, 1600×1000 i 1024×768, lobby, pauza i wyniki dla 4 graczy. Nie sprawdzono: prawdziwych padów kilku graczy, całego utworu.

## Gra 0.5.80 — w repo, nie wydana

0.5.80 (2026-12-23): nowa strona gracza na /stats (baner, ramka, kolor, gablota, medale, paski postępu, wykonawcy), rodzaje sklepu `frame` i `banner`, 25 nowych osiągnięć. Sprawdzone na danych próbnych w Edge bez okna: strona gracza, Mój profil, sklep na /stats i w grze, okienko profilu, brak przewijania w poziomie przy 1600 i 1280. Nie sprawdzono: animacji banerów w ruchu, telefonu.

## Gra 0.5.79 — w repo, nie wydana

Kampania: więcej tekstów i sponsorów, trzy nowe zdarzenia. Ekrany historii obejrzane w grze, wypłaty sprawdzone testami; żadnego nowego zdarzenia nie zagrano do końca.

## Gra 0.5.78 — w repo, nie wydana

Sklep: animowane nicki i ozdoby przy nicku. Obejrzane na arkuszu ze wszystkimi stylami; w trakcie gry nicki nad torami stoją, żeby nie zabierać czasu nutom.

## Gra 0.5.77 — w repo, nie wydana

Sklep: nowe tory, animowane iskry i kolory Ultra. Obejrzane: wszystkie wzory i efekty na osobnych klatkach, trzy zestawy w grze. Rysowanie iskier 0,1–0,2 ms na klatkę jednego progu. 385 testów przechodzi. Nie sprawdzone: cały utwór z nowymi iskrami w pomiarze klatek.

## Gra 0.5.76 — w repo, nie wydana

Zarobek w szybkiej grze i kampania dla 1–4 graczy. Sprawdzone w przeglądarce na serwerze próbnym: nowa kampania, trzech graczy (właściciel, profil, gość), wyniki z zarobkiem, powrót do trasy, szybka gra. 385 testów przechodzi. Nie sprawdzone: występ specjalny ze znajomymi, prawdziwe pady i pełne utwory.

## Gra 0.5.75 — w repo, nie wydana

Gwiazdki w kolorze Ultra są gotowym obrazkiem sprzed startu utworu. Autor widział na MacBooku M1 (przeglądarka, niska jakość) spadek z 60 do 43 klatek przy ich zmianie. W 0.5.74 jasna gwiazdka pobierała się wtedy pierwszy raz, dwa razy, a CSS barwił ją i maskował na bieżąco.

Sprawdzone: po starcie utworu gwiazdki niczego już nie pobierają, wygląd jest ten sam. Przy rysowaniu bez karty graficznej klatka z gwiazdkami trwa 110–117 ms zamiast 124–129 ms (5 prób). W aplikacji (niska jakość, 5120×1440) cztery zmiany gwiazdek bez zgubionej klatki, średnio 240 kl./s. Samego spadku nie dało się powtórzyć na RTX 4070, więc potwierdzić może go tylko MacBook autora.

Odłożone przez autora: launcher na Maca M1 i na Linuksa (`docs/plan-launcher.md`).

## Gra 0.5.74 i launcher 1.2.4 — wydane

Niska jakość ma nuty 3D, także na komputerach z wcześniejszym zapisem. Autor potwierdził na swoim monitorze równe 120 klatek przy limicie 120 (0.5.73), a na starym laptopie ok. 40 w najniższej jakości.

Na prawdziwym GitHubie launcher 1.2.3 pobrał grę 0.5.74 i sam przeszedł na 1.2.4. Lista wydań na GitHubie pokazuje nowość z krótkim opóźnieniem.

Nie sprawdzone: cały utwór i prawdziwa gitara w tej wersji.

## Gra 0.5.73 (wydana razem z 0.5.74)

Test wydajności z wynikiem, zakładki ustawień, średnia i minimum w liczniku oraz mniej zgubionych klatek. Launcher bez zmian.

Zgubione klatki przy limicie 120 (aplikacja, 5120×1440, 240 Hz, RTX 4070, „Holiday”): karta była zajęta w 31–49%, więc to nie jej brakowało mocy. Ślad przeglądarki pokazał sprzątanie pamięci po wczytywaniu (do 29 ms), odbieranie dekodowanej muzyki z menu (ok. 20 ms), pierwsze rysowanie napisów (13–16 ms) i oddawanie pamięci przez okno w tle (10 ms).

| | 0.5.72 | 0.5.73 |
|---|---|---|
| Zgubione klatki | 6 w 60 s | 2–3 w ok. 40 s |
| Najdłuższa klatka | 48,7 ms | zwykle 12–14 ms, raz 18,5 ms |

Pierwsze 6 sekund po świeżym starcie, po ostatniej poprawce: 0 i 1 zgubiona klatka (wcześniej do 37 ms). Zostały pojedyncze spóźnienia o jedno odświeżenie przy pierwszym wypełnieniu i błysku paska Ultra. Pomiary różnią się między uruchomieniami.

Test wydajności w aplikacji, 5120×1440: wysoka 177–179 średnio i 130–143 najmniej, średnia 231 i 185–189; wybrana „wysoka”.

Nie sprawdzone: laptop autora, zmiana ujęć w całym utworze, prawdziwa gitara. W przeglądarce nie ma sprzątania pamięci na żądanie.

## Gra 0.5.72 i launcher 1.2.3 — wydane

Jakość obrazu z trzema poziomami, doborem do komputera i osobnymi opcjami sceny, w grze i w launcherze (punkty 1 i 2 z `docs/plan-wydajnosc.md`). Czas klatki w Ultra, RTX 4070, 1920×1080:

| | Zwykły kadr | Zza zespołu |
|---|---|---|
| Wysoka | 1,64 ms | 2,54 ms |
| Średnia | 1,30 ms | 1,74 ms |
| Pierwsze rzędy, bez tancerek i wygładzania | 1,10 ms | 1,14 ms |
| Bez publiczności i wygładzania | 0,97 ms | 1,01 ms |

Sprawdzone: przeglądarka z kartą wybrała „wysoką”, a z rysowaniem na procesorze „niską” i zapamiętała ją po odświeżeniu. Aplikacja zapisała wynik do pliku wspólnego z launcherem, a launcher zapisuje każdy poziom i pokazuje „Własna”. Zrzuty wszystkich poziomów obejrzane.

Na prawdziwym GitHubie launcher 1.2.1 zaktualizował się do 1.2.3 i pobrał grę 0.5.72, a pobrana gra zagrała początek utworu.

Nie sprawdzone: laptop autora, komputer, który dostałby „średnią”, zejście o poziom po prawdziwym wolnym utworze (jest tylko test liczenia), cały utwór, prawdziwa gitara.

## Gra 0.5.71 i launcher 1.2.2 (niewydane)

Białe kwadraty przy nutach 2D: od 0.5.68 cała pula nut rysuje się raz przed utworem, a nieużyte nuty nie miały jeszcze grafiki, więc karta dostawała dla nich program bez grafiki. Odtworzone i sprawdzone po poprawce na tym samym utworze.

Licznik klatek obejrzany w 16:9, 32:9 i 4:3 oraz przy dwóch torach. Ustawienia zapisane w pliku wspólnym z launcherem gra odczytała w aplikacji, a zmiana w grze (F3) wróciła do pliku. Koszt elementów sceny i propozycje: `docs/plan-wydajnosc.md`, czeka na decyzję autora.

Nie sprawdzone: laptop autora po poprawce, monitor 60 i 144 Hz, cały utwór, prawdziwa gitara.

## Gra 0.5.70 (niewydana)

Płynność na dużych monitorach, ostrość sceny, limit klatek i licznik F3. Pomiar w aplikacji, pełny ekran 5120×1440, 240 Hz, RTX 4070, ta sama scena (zgubione = klatki dłuższe niż jedno odświeżenie):

| | 0.5.69 | 0.5.70 |
|---|---|---|
| Zwykła gra | 211 kl./s, 12,3% zgubionych | 238, 0,7% |
| Ultra | 195–214, 11–21% | 237–240, 0–0,7% |
| Ultra, ujęcie zza zespołu | 225, 6,2% | 240, 0% |

Przyczyna: karta zajęta w 100% (pełne taktowanie, akceleracja działa), czyli za dużo pikseli i trójkątów, nie Electron.

Nie sprawdzone: słabsza karta i laptop (autor sprawdzi), monitor 60 i 144 Hz, cały utwór, prawdziwa gitara, gra wieloosobowa.

## Gra 0.5.69 i launcher 1.2.1 — wydane

Pierwsze publiczne wydania dla launchera: gra `v0.5.69` (paczka), launcher `launcher-v1.2.1` (ZIP, oznaczony „Latest”). Kod gry i launchera taki sam jak w 0.5.68 i 1.2.0; numery podbite, żeby sprawdzić wykrywanie. Nowe zrzuty i opis launchera w obu README.

Sprawdzone na prawdziwym GitHubie launcherem 1.2.0: wykrył obie nowości, pobrał grę 0.5.69 i ją uruchomił, potem podmienił się na 1.2.1 z zachowaną grą.

Nie sprawdzone: cały utwór, prawdziwa gitara, słabsza karta graficzna, komputer bez wcześniejszych wersji gry.

## Gra 0.5.68 i launcher 1.2.0

Przycięcia w trakcie utworu zmierzone w Edge 1920×1080 na czystym profilu, z wymuszonym każdym ujęciem kamery: najdłuższa klatka przy zmianie ujęcia 217 ms przed i 13 ms po, w trakcie utworu nie powstaje już żaden program ani tekstura sceny. Przyczyny były trzy: sala i publiczność wgrywane przy pierwszym ujęciu zza pleców (ok. 90 MB), efekty nut tworzone przy pierwszym użyciu, pierwszy gradient płomienia.

Launcher zbudowany i sprawdzony na udawanym wydaniu: podmiana 1.2.0 → 1.2.1 z zachowaną grą i ustawieniami, uszkodzona paczka, anulowanie. Gra z dwóch folderów naraz, w tym z podfolderów.

Nie sprawdzone: słabsza karta graficzna, cały utwór, prawdziwa gitara, pobieranie z prawdziwego wydania.

## Gra 0.5.67 i launcher 1.1.0 (niewydane)

Poprawki po uwagach autora do 0.5.66. Launcher zbudowany jako folder i sprawdzony na udawanych wydaniach: instalacja, wznowienie, uszkodzona paczka, aktualizacja 0.5.66 → 0.5.67, granie lokalnie i z serwerem, powrót do starszej wersji, usuwanie wersji, skróty, brak sieci, jednorazowe przestawienie na „Z tego komputera”. Obejrzane na obrazkach: menu, okienko profilu, sklep, ustawienia, tor.

Nie sprawdzone: pobieranie z prawdziwego wydania (żadne nie ma jeszcze paczki), cały utwór, prawdziwa gitara, gwiazdki S na prawdziwym wyniku.

**Zostaje:** próba autora, potem wydanie gry z paczką i launchera (tylko po zgodzie; wtedy też opis pobierania w README) oraz wdrożenie na końcu.

## Gra 0.5.66 i launcher 1.0.0 (niewydane)

Plan: `docs/plan-launcher.md`, kroki 1–4 zrobione. Zbudowany .exe launchera sprawdzony na udawanych wydaniach: pierwsza instalacja, anulowanie i wznowienie, uszkodzona paczka, aktualizacja 0.5.65 → 0.5.66 z zachowaniem pamięci gry, granie z serwerem i lokalnie, powrót do starszej wersji, brak sieci. Prawdziwy GitHub odpowiada, ale żadne wydanie nie ma jeszcze paczki. Paczka obok launchera się instaluje. Okno pojawia się po ok. 6,5 s, bo jeden plik rozpakowuje się przy każdym starcie.

Nie sprawdzone: pobieranie z prawdziwego wydania, dane z dotychczasowego .exe autora, cały utwór i prawdziwa gitara w grze z launchera, komputer bez GameInput.

## Gra 0.5.65

Poziom gracza w menu, sklep w menu głównym, pasek Ultra z kratek, mniejszy mnożnik, zaokrąglony pasek publiczności, nowa tancerka. Obejrzane w Edge 1920×1080 (menu, okienko, tor solo i na dwóch, tancerki). Link do strony gracza działa też w aplikacji bez serwera, bo jej lokalny serwer podaje `/stats`. Najgorsze przejście między tańcami zostawia 84% objętości ciała. Nie sprawdzone: cały utwór, prawdziwa gitara, tancerka w ciągłym ruchu.

## Gra 0.5.64

Kroki 1–3 z [planu aplikacji](plan-aplikacja.md): liczby zgodności, pośrednik, wybór w ustawieniach. Sprawdzone w Electronie na serwerze próbnym: przełączanie w obie strony z zachowaną sesją, gra utworu, celowo inne `rules`, wyłączony serwer. Z komputera gra pyta serwer tylko o `/api/…`. Serwer bez liczb zgodności (starszy niż 0.5.64) zawsze podaje grę sam. Sprawdzone też z .exe na prawdziwym serwerze domowym z biblioteką 364 utworów: oba tryby się wczytują, utwór z trybu „Z tego komputera” rusza, bez błędów (bez logowania, pierwsze sekundy utworu).

Zostaje krok 4 (cały utwór, kampania, drugi gracz na stronie, prawdziwa gitara) i 5 (wydanie .exe). Zgodność sprawdza się przy starcie i po F5, nie w trakcie gry.

## Gra 0.5.63

Podmenu w menu głównym, strzałki pauzy, krótsza stopka wyboru utworu, mniejszy czarny licznik, ciemniejsza publiczność i matowe tancerki. Obejrzane w Edge w 1920×1080. Spłaszczanie przy zmianie ruchu policzone dla wszystkich par: najgorsze przejście tancerki zostawiało 7% objętości ciała, teraz 84%. Nie sprawdzone: gitara w podmenu, cały utwór.

## Gra 0.5.62

Nowe modele autora z Meshy: ruchome lampy (22 sztuki), odsłuchy, barierka i kinkiety, razem ok. 380 kB. Tuby LED zamiast luźnych pasków przy ekranie, bez pomarańczowych słupów. Tylko lokalnie i w repo, bez wydania i bez wdrożenia. Z promptów w `local/prompty/meshy-scena.md` zostały: podest perkusji, podesty tancerek, nagłośnienie sali, drzwi, statyw i skrzynie.

Obejrzane w Edge: zwykły kadr, Ultra, zbliżenia i gra w 2560×1080, bez błędów. Nowe rzeczy kosztują na RTX 4070 w 2560×1440 ok. 0,3–0,4 ms na klatkę. Nie sprawdzone: słabsza karta graficzna, cały utwór.

## Gra 0.5.61

Licznik mnożnika i pasek publiczności przy lewej krawędzi toru, publiczność i tancerki z poprawionymi modelami i ruchami, bez ujęcia kamery podobnego do zwykłego kadru. Na serwerze domowym gracze domyślnie nie widzą dodawania utworów i odświeżania biblioteki, robi to administrator w /admin. Tylko lokalnie i w repo, bez wydania i bez wdrożenia. Plan aplikacji nadal czeka na decyzję autora.

`npm run dist:win` zostawia też `release/UltraHero.exe`, zawsze najnowszą zbudowaną aplikację, pod którą można podpiąć skrót.

Obejrzane w Edge: gra w 16:9, 4:3 i 32:9, wszystkie stany licznika, gra wieloosobowa na 2, 3 i 4 tory, pauza, ujęcia zza pleców, bez błędów. Skan z /admin na bibliotece 362 utworów: ok. 8 s. Sala z publicznością kosztuje na RTX 4070 w 2560×1440 ok. 1 ms na klatkę w zwykłym kadrze i 2 ms w ujęciu na salę. Nie sprawdzone: słabsza karta graficzna, prawdziwa gitara, cały utwór, ruch publiczności oceniony na żywo przez autora.

## Gra 0.5.60

Publiczność z 12 modeli i dwie tancerki z większą liczbą szczegółów, lampy z głębi sali, różne ruchy obojga wokalistów, lista startowa „kto śpiewa” (164 wykonawców). Plan aplikacji z lokalną kopią gry czeka na decyzję autora. Wdrożone 2026-12-23, bez wydania na GitHubie.

Obejrzane w Edge na RTX 4070 w 2560×1440: cała sala z publicznością kosztuje ok. 1 ms na klatkę w zwykłym kadrze i ok. 2 ms w ujęciu na salę (0,5 i 1,4 ms przy obniżonych szczegółach). Modele publiczności ważą ok. 19 MB (poprzednio 6,4 MB). Nie sprawdzone: słabsza karta graficzna, prawdziwa gitara, cały utwór.

## Gra 0.5.59

Publiczność z 10 różnych modeli (160 osób), dwie różne tancerki na podestach pod tylną ścianą, bez baru i barmana, tancerki widoczne w wolnej kamerze. Tylko lokalnie i w repo, bez wydania i bez wdrożenia.

Obejrzane w Edge: zwykły kadr, ujęcie zza pleców, zbliżenia twarzy, obie tancerki, wolna kamera w grze. Koszt sali na RTX 4070 w 2560×1440: ok. 0,35 ms na klatkę w zwykłym kadrze i 0,45 ms w ujęciu na salę. Nowe modele ważą razem 6,4 MB (poprzednie z barem 2,7 MB). Nie sprawdzone: słabsza karta graficzna, prawdziwa gitara, ruch oceniony na żywo przez autora.

## Gra 0.5.58

Publiczność (ok. 80 osób), dwie tancerki, barman, zegar na ścianie, nowy bar, plakaty, ekran z czasem do końca i słupkami, czekanie w pauzie, poprawione barki i pachy obojga wokalistów. Tylko lokalnie i w repo, bez wydania i bez wdrożenia.

Sprawdzone w Edge: gra w 16:9, 32:9 i 4:3, pauza i wznowienie, ujęcia zza pleców, bez błędów. Publiczność z nowymi modelami kosztuje na RTX 4070 w 2560×1440 ok. 0,15 ms na klatkę w zwykłym kadrze i 0,35 ms w ujęciu na salę, wypalenie ruchów przy wczytaniu ok. 30 ms. Nie sprawdzone: słabsza karta graficzna, cały utwór, prawdziwa gitara.

## Gra 0.5.57 (wydanie)

Wydana na GitHubie i wdrożona 2026-12-23. Świeża kopia repo daje ten sam build co lokalny. Gdy Edge bez okna działa przy zablokowanym ekranie Windows, karta bywa uznana za ukrytą (gra słusznie pauzuje), a karta graficzna zwalnia: w testach włączyć `Emulation.setFocusEmulationEnabled`, a wydajność mierzyć bez limitu klatek (0.5.57: mediana ok. 540 kl./s w 1600×900).

Edge: całe utwory „Wishmaster” (16:9), „Immigrant Song” (4:3) i wbudowany (32:9) bez błędów, oba pożegnania na zmianę. Firefox 162: wczytanie i start utworu z zespołem. Obraz Dockera ze zwykłego repo ma ten sam zespół co lokalny build. Aplikacja .exe na świeżym profilu: menu, utwór z zespołem, nowa ikona. Nie sprawdzone: prawdziwa gitara, kampania od początku do końca, ruch oceniony w całości na żywo przez autora.

## Gra 0.5.56

Cały zespół w repo i w każdym buildzie, nowy wokalista, sala klubu, ujęcia zza pleców, głośniki z Meshy, ekran z godziną i utworem, wykrywanie wokalu z nagrania i z MusicBrainz. Obejrzane kadry wszystkich klipów obojga wokalistów w grze, ujęcia w utworze, „Immigrant Song”, „Wishmaster” i „Megalovania”.

## Gra 0.5.55

Wokalistka: staw biodrowy wyżej, pas szortów sztywny, kroki zamiast ślizgu w `danceStage`, dłuższe przejścia. Oboje wokaliści: śpiew, czekanie, taniec (sprawdzone w wolnej kamerze). Ruch stóp zmierzony, zbliżenia szortów obejrzane w sześciu klipach. Nie sprawdzone: cały utwór. W `danceTurn` stopy przy obrocie jeszcze lekko się przesuwają, a dłoń w `danceArms` na chwilę dotyka klatki.

## Gra 0.5.54

Wokalistka: wagi tułowia według wysokości, zgięcie w talii ograniczone, pętle nagrań bez skoku pozycji, żywsze `idle2` i `idle3`, bez `idle1` i `danceBass` (14 klipów). Zmierzone rozciąganie skóry brzucha i klatki, zbliżenia obejrzane. Nie sprawdzone: cały utwór. W `danceArms` i `danceNight` dłoń na chwilę dotyka klatki za głęboko (do ok. 4 cm).

## Gra 0.5.53

Wokalistka: nowe wagi barków i pach, oczyszczona tekstura pod pachami, bez tańca `dancePop`. Najgorsze miejsca skóry wyszukane pomiarem i obejrzane z bliska we wszystkich nagranych tańcach. Nie sprawdzone: cały utwór.

## Gra 0.5.52

Poprawione odkształcenia w nagranych tańcach wokalistki (uwaga autora): kierunek stóp, granice stawów, wagi twarzy, doświetlenie skóry w grze. Zmierzone kąty stawów i skoki między klatkami we wszystkich nagranych klipach, zbliżenia obejrzane w Blenderze i w wolnej kamerze. Nie sprawdzone: cały utwór.

## Gra 0.5.51

Tańce z eksportu Meshy autora przeniesione na szkielet wokalistki (7 tańców, `idle4`, `waveBow`). Kadry wszystkich klipów obejrzane, poślizg stóp i dłonie w ciele zmierzone. Nie sprawdzone: cały utwór i pożegnanie po nim. Czeka: ocena autora, potem wokalista.

## Gra 0.5.50

Z tańców wokalistki zostały dwa (decyzja autora). Autor eksportuje tańce z Meshy, do przeniesienia na jej szkielet.

## Gra 0.5.49

Cztery tańce wokalistki usunięte, w pięciu pozostałych ręce bliżej ciała i bez podskakiwania w 6 i 9. Kadry obejrzane, dłonie nie wchodzą w ciało poza lekkim oparciem na biodrze w `dance5`. Czeka: taniec na poziomie dawnego 5/12 z biblioteki Meshy autora.

## Gra 0.5.48

Tańce wokalistki bliżej dawnych: trzy od nowa, dwa nowe, ręce bliżej ciała. Obejrzane kadry i wolna kamera, bez całego utworu. Do oceny autora.

## Gra 0.5.47

Trzy nowe tańce wokalistki i poprawiona dłoń przy włosach. Obejrzane kadry i wolna kamera, bez całego utworu. Do oceny autora.

## Gra 0.5.46

Wokalistka z własnymi animacjami (13 klipów, bez Mixamo) i mikrofonem na stałe w dłoni. Obejrzane kadry każdego klipu, zbliżenia dłoni i wolna kamera, testy, typy i oba buildy. Bez całego utworu. Został wokalista. Do oceny autora.

## Gra 0.5.45

Żywsze czekanie basistki i gitarzysty (uwaga autora). Obejrzane w 12 kadrach na osobę i w wolnej kamerze, ciało nie wchodzi w instrument, testy, typy i oba buildy. Do oceny autora.

## Gra 0.5.44

Poprawione palce po uwagach autora: prawa ręka basistki (na boki 0°, wcześniej do 74°) i lewa gitarzysty (do 17°, wcześniej ponad 60°). Opuszek najdalej 0,5 mm od struny u gitarzysty i 5,3 mm u basistki (najwyższa struna). Sprawdzone na zbliżeniach w 24 kadrach, testy, typy i oba buildy. Do oceny autora.

## Gra 0.5.43

Gitarzysta z własnymi animacjami (`tools/guitarist.py`), pięć klipów, opuszek najdalej 0,8 mm od struny, ciało nie wchodzi w gitarę (10 kadrów na klip). Basistka: poprawiony kciuk i spokojniejsze palce prawej ręki (uwagi autora). Sprawdzone w wolnej kamerze i na początku utworu na osobnych danych, testy, typy i oba buildy. Ruch na solówki sprawdzony w wolnej kamerze i testem, nie w prawdziwej solówce. Do oceny autora. Zostali wokaliści (rig wokalisty z Meshy jest już u autora).

## Gra 0.5.42

Basistka z własnymi animacjami (`tools/bassist.py`, `assets/band/live/rockstar.glb`, rig Meshy autora z dorobionymi palcami). Cztery klipy, 135 nut. Opuszek najdalej 5 mm od struny, ciało wchodzi w bas najwyżej 0,3 cm (10 kadrów na klip). Sprawdzone w wolnej kamerze i przez 16 s utworu na osobnych danych, testy, typy i oba buildy. Do oceny autora w ruchu, bez pełnego utworu, Ultra i solówki.

## Gra 0.5.41

Nowe wagi i kości skrętne perkusisty. Szerokość talii w klipach 99,6–100% pozy bazowej (wcześniej 85–99%), najmniejsza objętość ciała 94% (wcześniej 87%). Sprawdzone w kadrach z 4 stron i wolną kamerą w grze, 295 testów, typy i oba buildy. Do oceny w ruchu, bez pełnego utworu.

## Gra 0.5.40

Perkusista z własnymi animacjami zamiast Mixamo (`tools/drummer.py`, `assets/band/live/drummer.glb`). 101 uderzeń w czterech klipach, największe pudło 0,8 cm. Sprawdzone na osobnych danych: wolna kamera, początek utworu z autoplay (ok. 56 kl./s), testy, typy i oba buildy. Do oceny autora w ruchu, bez pełnego utworu. Zwykły build nadal bez zespołu, bo pozostali muzycy mają klipy Mixamo.

## Gra 0.5.39

Szybsze poziomy gracza i ostrzejsze progi gwiazdek (decyzja autora 2026-12-22). Testy, typy i oba buildy OK.

## Gra 0.5.38

Poprawki z listy autora 2026-12-22 (opis w CHANGELOG). Sprawdzone w przeglądarce na osobnych danych: jeszcze raz i przegrana powtórka w kampanii, muzyka propozycji, ostatnio grane po błędzie sieci, kąt i długość toru, dwa tory 16:9, obie kalibracje, nieudane wczytanie utworu. 290 testów, typy i oba buildy OK. Bez sprawdzenia długiej sesji w aplikacji Electron, bez prawdziwej gitary i pełnego utworu.

## Gra 0.5.37

Lokalne 8090 i prywatny pakiet. Przywrócono 161 trójkątów wokalistki. Po kompresji każda krawędź ma dwie przyległe ściany. Kontrola 4 póz z 3 stron, 287 testów i build:band OK. Do oceny w ruchu, bez pełnego utworu.

## Gra 0.5.36

Lokalne 8090 i nowy prywatny pakiet. Korekta obu kolan, 23 klipy, 16 068 porównań pozycji kostek po kompresji (maks. 0,000473 jednostki), podglądy głębokich zgięć, 287 testów i build:band OK. Do oceny w pełnym utworze, bez wdrożenia.

## Gra 0.5.35

Wdrożono na serwer autora. Zespół 39,13 MB, nowa basistka i poprawione ramiona wokalistki. 287 testów, typy, oba buildy, próbki tańca, odtworzenie 10 plików z prywatnego pakietu Git i kontrola HTTP. Lokalnie drugie pobranie z cache bez transferu. Nie sprawdzono całego utworu ani wszystkich skrajnych póz. Następnie ocenić ruch włosów i chwyt instrumentu. Publiczny klon bez osobnej autoryzowanej paczki nie odtwarza animacji Mixamo.

## Próba kompresji 0.5.34

Lokalne kopie w local/gems/v104. test.glb 21,43 MB (4K), hi.glb 25,76 MB (8K). Porównano zbliżenia w Electronie. Nie testowano całych animacji po kompresji. Bez podmiany w grze. Nowa basistka 160k czeka na dopasowanie i ocenę.

## Zasoby 0.5.34

Opublikowanie statycznych wersji modeli w assets/band nie zmienia buildu. Sprawdzono w Blenderze 10 importów z teksturami bez kości i klipów. Animowany pakiet pozostaje lokalny.

## Gra 0.5.34

Na 8090 lokalny wariant Bustier 160k, 23 klipy z poprzedniego szkieletu. Kopia poprzedniej wersji 4K w local/gems/v98/test.glb. Model poza Git. Sprawdzono próbki na scenie, HTTP 200, 287 testów, typy i oba buildy. Do oceny w ruchu cień twarzy, łokcie, chwyt i koszt 8K. Bez pełnego utworu.

## Próba nowej wokalistki (lokalna, poza buildem)

Meshy OBJ 160k/4K po dopasowaniu ramion i przeniesieniu wag singer2 odtwarza 23 klipy. Sprawdzono jedną pozę na klip w Three.js bez mikrofonu. Wariant testowy w local/gems/v98/test.glb, plansza 26.png. Następnie sprawdzić chwyt mikrofonu, łokcie i przejścia na scenie. Model podmieniony lokalnie w local/meshy/singer2.glb i na 8090, poprzedni w local/gems/v98/previous.glb. Sprawdzono jedną pozę z mikrofonem na scenie i HTTP 200. Widoczne załamanie łokcia. Czeka na ocenę autora w ruchu.

## Gra 0.5.33

Lokalnie. Biblioteka 363 nagrań, 332 obsady, 20 instrumentalnych, 11 automatycznych. Bez znaczników czasu sam tytuł nie uruchamia śpiewu. Poprawiono światło, materiały, taniec, bas i pałeczki oraz wybór sterowania w kampanii. Przeszło 287 testów, typecheck i oba buildy. Sprawdzono próbki 9 animacji basu i 9 tańców, menu kampanii na profilu testowym. Pozostaje pełny utwór z padem i kontrola zbliżeń dłoni oraz szwów tekstury w ruchu.

## Gra 0.5.32

W próbie 35 SNG heurystyka spójnie dobrała 19/24 pojedynczych ról ze stemem i 0/7 z samym tekstem. 2 duety, 2 bez fraz. Ponowny pomiar sprawdził tabelę 33 przypisań, nie trafność na nieznanych utworach. 285 testów, typy, oba buildy, ukryte podglądy 12 tańców, 11 klipów śpiewu i Idle 3. Bez pełnej rozgrywki. Sprawdzić przejścia i skrajne pozy dłoni, brak osobnych kości palców wokalistki.

## Gra 0.5.31

Naprawiono ramiona w sześciu Idle i dodano jednorazowe pożegnanie. Sprawdzono klatki Idle, szeroki kadr i 284 testy. Do sprawdzenia pełna rozgrywka z krótkim outro i widoczność gestu pod wynikami. Instrumentaliści nadal bez Idle.

## Gra 0.5.30

Lokalne modele mają 10 animacji oczekiwania. Cofnięto wokalistów i dopasowano podest oraz kamery. 283 testy, typecheck i ukryty podgląd 16:9. Bez pełnego utworu. Do oceny przejścia przy pierwszym wokalu. Instrumentaliści nadal bez klipów Idle.

## Gra 0.5.29

Na 8090 poprawione ustawienie zespołu, chwyt mikrofonu i 21 tańców. 282 testy, oba buildy, ukryty podgląd 16:9 i pomiar osi mikrofonu w 2600 klatkach. Bez pełnego utworu. Oczekiwanie pozostaje statyczne, następnie wpiąć gotowe FBX Idle po dostarczeniu przez autora.

## Gra 0.5.28

Na 8090 panel animacji, oczekiwanie na muzykę i śpiew, poprawione materiały wokalistki oraz uchwyt mikrofonu. 281 testów, oba buildy, ukryty Electron i kadry śpiewu, test sterowania postacią, kroku i resetu. W Kryptonite cała osobna ścieżka przeanalizowana bez odsłuchu, aktywne fragmenty przypisane wokaliście. Brak testu pełnej rozgrywki i oceny trafności na całej bibliotece. Następnie sprawdzić inne utwory oraz chwyt w ręcznie wybranych animacjach.

## Gra 0.5.27

Na 8090 pięć osób. Dodano oboje wokalistów, mikrofony, śpiew, taniec i wybór roli. Przeszło 277 testów, oba buildy, ukryty podgląd w Electronie i analiza zmian ról na sześciu nagraniach. Nie weryfikowano trafności przypisania głosu na podstawie odsłuchu ani całej rozgrywki. Wysokość głosu nie identyfikuje osoby. Następnie ocena mikrofonów i przejść między animacjami w wolnej kamerze oraz na utworze.

## Gra 0.5.26

Na 8090 trio z gitarzystą Meshy po prawej. Osiem animacji i Red Explorer. Sprawdzono 271 testów, oba buildy, ukryty podgląd w Electronie, pomiary położenia palców przez 1152 klatki i nagranie 48 s. Bez testu całego utworu, dokładnego palcowania chartu i pełnej kontroli kolizji. Następnie ocena gitarzysty przez autora.

## Gra 0.5.25

Na 8090 poprawione oba chwyty pałeczek i kąt basistki. 270 testów i build:stage OK. Sprawdzono zbliżenia obu dłoni i basistki w ukrytym Electronie. Nie sprawdzono całego utworu. Następnie ocena w ruchu przez autora.

## Gra 0.5.24

Na 8090 basistka i perkusista z sześcioma klipami, zestawem Meshy i pałeczkami. Sprawdzono konwersję w Blenderze w tle, 270 testów, oba buildy, ukryty podgląd w Electronie i 28 s animacji w kilku kadrach. Bez testu całego utworu. Ruch pochodzi z klipów, bez synchronizacji z nutami chartu ani pełnego wykrywania kolizji. Następnie ocena chwytu, kontaktu z werblem i hi-hatem oraz pozycji na podeście przez autora.

## Gra 0.5.23

Zmiana kierunku zgięcia prawego łokcia bez zmiany celów dłoni. Sprawdzono 60 s animacji i boczne kadry, build:stage, 269 testów oraz symulację Print Screen, utraty fokusu i Escape w ukrytym Electronie. Do potwierdzenia systemowe wycinanie z aktywnym przechwyceniem kursora.

## Gra 0.5.22

Ukryty podgląd z wolną kamerą, bez toru i utworu. 269 testów, oba buildy i typy toru OK. W ukrytym Electronie sprawdzono blokadę na wyborze profilu, wejście z symulowanego menu bez profili, ruch, przeciąganie i powrót. Do sprawdzenia natywne przechwytywanie myszy w aktywnym oknie i ocena chwytu basistki.

## Gra 0.5.21

Na 8090 korekta obu ramion, dłoni i ułożenia basu po miksowaniu klipów. Sprawdzono 267 testów, oba buildy, typy toru, ukryty test gry, zbliżenia i próbki położenia dłoni przez 1440 klatek. Bez pełnego testu kolizji siatek ani indywidualnego palcowania. Następnie ocena chwytu przez autora przed kolejną postacią.

## Gra 0.5.20

Na 8090 tylko basistka Meshy z basem i dziewięcioma animacjami Mixamo. Poprzedni skład i publiczność usunięte z The Underground. Zwykły build bez postaci. Sprawdzono 267 testów, oba buildy, typy toru, opóźnienie wczytania, zbliżenie i szeroki plan w Electronie. Film 28 s pokazuje część cyklu. Brak testu pełnego utworu. Bas śledzi dłonie, palce nie odpowiadają nutom chartu. Przed kolejną postacią czekamy na ocenę autora. Modele poza repo, bez decyzji o publikacji.

## Gra 0.5.19

Na 8090 zmniejszono zakres ruchu WSE o połowę i ograniczono rozciąganie brzucha. W skrajnych pozach odległość między punktami talii na wysokości y + 0,35x = 1,08 m zmienia się o 4 mm zamiast 52 mm. Sprawdzono 266 testów, oba buildy, typy toru, ukryty test rozgrywki, trzy pozy i film 120/240 BPM. Bez testu całego utworu. Do oceny ruch na scenie i wybór gitarzysty oraz perkusisty.

## Gra 0.5.18

Na 8090 poprawiono kolana WSE w obu pozach. Sprawdzono porównania z przodu i z boku, film 12 s, ukryty test rozgrywki, 266 testów, oba buildy i typy toru. Bez testu całego utworu. Model ma jedną kość na nogę, ruch interpoluje dwie pozy. Nadal do wyboru gitarzysta i perkusista.

## Gra 0.5.17

Lokalne 8090. WSE zmienia skos bioder, z korektą kolan i zachowanym limitem tempa. Sprawdzono 266 testów, oba buildy, typy toru, klatki z jednej kamery, film 120/240 BPM oraz rozgrywkę w ukrytym Electronie. Nie testowano całego utworu. Następnie ocenić ruch w grze, nadal do wyboru gitarzysta i perkusista.

## Gra 0.5.16

Na 8090 ograniczono tempo ruchów, dodano taniec wokalistki, zmieniono pracę łokcia i nadgarstka gitarzysty. Dymek po 6 pudłach bez wejścia tylko bez dodatnich wyników, raz na profil w przeglądarce. 266 testów, oba buildy, typy toru, film 120/240 BPM i ukryty test dymka na 8090. Profile z wynikiem sprawdzone jednostkowo. Nie sprawdzono pełnego utworu na słabym GPU. Następnie ocenić ruchy i dobrać zamienników gitarzysty i perkusisty.

## Gra 0.5.15

Na 8090 lokalny kwartet z Claire i 38 Singing WSE Girl. Sprawdzono 260 testów, oba buildy, typy toru, opóźnione ładowanie w Electronie i ujęcia 16:9. Film 20 s bez dźwięku. Brak synchronizacji ust i testu całego utworu na słabym GPU. Claire zajmuje ok. 21,6 MB. Przed dystrybucją sprawdzić pochodzenie modeli poza deklaracją CC BY. Następnie dobrać gitarzystę i perkusistę, sprawdzić zakres pracy łokci i nadgarstków przy uderzeniach.

## Gra 0.5.14

Wariant lokalny na 8090. Przestawiono kwartet i kamery, zmieniono styl gitarzysty, wagi ręki basistki, ruch nadgarstków perkusisty i ustawienie ust. Sprawdzono szeroki plan 16:9 z torem, klatki zbliżeń, oba buildy, typy toru i 260 testów. Film poglądowy 20 s bez dźwięku. Brak testu całego utworu na słabym GPU. Dłonie basistki nadal bez indywidualnego ruchu palców. Usta wokalistki reagują na rytm i energię, bez synchronizacji z fonemami. Do decyzji autora pozostaje wybór wokalistki. Claire ma gotową mimikę, przed użyciem sprawdzić pochodzenie i prawa. Osobny test MPFB 2.0.18 w Blenderze 5.3.1 w tle wygenerował bazę z 52 kośćmi Mixamo. Widoczna przymiarka stroju jest statyczna i wymaga dopracowania. Nie dołączono jej do gry.

## Gra 0.5.13

Kwartet w lokalnym buildzie na 8090. Przeszło 259 testów, oba buildy, kontrola typów toru i test z opóźnioną perkusją w ukrytym Electronie. Przygotowano 20 s podglądu kamer bez dźwięku. Do dopracowania dłonie basistki i powiązanie wokalu z tekstem. Ruch reaguje na rytm i energię. Nie sprawdzono całego utworu na słabszym GPU. Następny krok to ocena nagrania przez autora. Nicos Tattoo pozostaje poza paczką ze względu na odniesienie do materiału A3 w FBX i niepotwierdzone prawa. Brak decyzji o publicznej dystrybucji kwartetu.

## Gra 0.5.12

Lokalny serwer testowy 8090 ma wariant z dodatkową obsadą. Utwór czeka na scenę. Poprawiono kadry, rozstawienie, chwyt pałeczek i licznik SOLO. Przeszło 258 testów, oba buildy i kontrola typów podglądu toru. Zwykły build bez lokalnych modeli. W ukrytym Electronie sprawdzono opóźnienie i błąd pobrania perkusistki, trzy fazy chwytu oraz wymuszoną solówkę z torem. Następny krok to zimny start i cały utwór na słabszym GPU. Prawa do dystrybucji lokalnej obsady pozostają niepotwierdzone.

## Gra 0.5.11

Wariant lokalny z dwoma gitarzystami, perkusistką, wokalistą, dwiema tancerkami, fotografką i trzema dodatkowymi modelami widowni sprawdzono w ukrytym Electronie. Solówkę wymuszono na próbnej partii. 255 testów, kontrola typów, build zwykły i lokalny przeszły. Po zwykłym buildzie potwierdzono brak paczki. Do sprawdzenia wydajność podczas całego utworu, szczególnie na słabszych GPU. Ruchy podążają za rytmem, nie odtwarzają dokładnej partii ani tekstu. Przed publiczną dystrybucją modeli trzeba ustalić prawa do źródeł. Ostatnie wydanie z EXE to v0.5.8.

## Gra 0.5.10

249 testów, kompilacja i kontrola typów toru przeszły. Ukryty Electron potwierdził wygładzanie, sprawdzono render sceny z torem i bez toru oraz relief. Animacja muzyków reaguje na rytm i energię, nie odwzorowuje konkretnych nut. Kolejny krok to ocena ruchu i wydajności na słabszym GPU w pełnym utworze. Ostatnie wydanie z EXE to v0.5.8.

## Gra 0.5.9

249 testów, build i kontrola typów toru przeszły. W ukrytym Electronie sprawdzono tarczę, aktywne wyszukiwanie i szczegóły przykładowego wyniku bez analizy. Do sprawdzenia pozostaje pełna analiza po utworze oraz zmiana sceny na dwóch urządzeniach. Ostatnie wydanie z EXE to v0.5.8.

## Gra 0.5.8

Kod 0.5.8 jest na GitHubie od a849ceb. Przygotowano wydanie v0.5.8, przenośny EXE x64 i 34 zrzuty PL/EN. Rock Theme Song uruchomiono w gotowym EXE, Edge i Firefoksie. Firefox bez okna zgłosił timeout renderowania w pierwszym przebiegu, ponowny test w 960×540 przeszedł. Pełny utwór i fizyczne kontrolery pozostają do sprawdzenia.

Przeszło 248 testów w 44 plikach, build oraz kontrola typów podglądu toru. W ukrytym Electronie sprawdzono logowanie, kolejkę osiągnięć, długi tytuł, SOLO 8 / 56 i odliczanie 12 s. Następnie sprawdzić powiadomienia w pełnej sesji wieloosobowej. Nadal otwarte testy wydajności sceny i gry na gitarze.

## Gra 0.5.7

Lokalnie 0.5.7 na 8090, GitHub 0.5.4. Przeszło 248 testów w 44 plikach, build oraz kontrola typów podglądu toru. Ukryty Electron potwierdził wagę 700, brak kursywy, położenie gwiazdek, trzymanie dwóch progów i działanie sceny w 16:9 oraz 32:9 z Ultra. Dwa modele Standard, sześć póz widowni, ręce muzyków dopasowane do gitar. Gesty widzów są stałe w obrębie kołyszącej się sylwetki. Dalej sprawdzić wydajność podczas całego utworu na docelowej karcie i ocenić ruch palców.

## Gra 0.5.6

Lokalnie 0.5.6 na 8090, GitHub 0.5.4. Przeszło 248 testów, build i kontrola typów podglądu toru. Ukryty Electron z przykładowymi rangami potwierdził wagę 900 i stałe położenie gwiazdek na liście. Wyniki i poradnik bez nowej kontroli wizualnej. Autor ocenia sylwetki muzyków jako zbyt obłe. Propozycja do próby w The Underground to MPFB z pakietami CC0 dla muzyków i Low Poly People Davida Jalberta dla tłumu. Bez importu modeli. Następny krok to sprawdzenie jednego gitarzysty w ruchu.

## Gra 0.5.5

Na GitHubie opublikowano 0.5.4 (695279b). Nowe modele 0.5.5 są lokalnie na 8090. Przeszło 248 testów w 44 plikach, build oraz kontrola typów podglądu toru. Sprawdzono grę w ukrytym Electronie w zwykłym świetle i z Ultra. Modele nadal stylizowane. Następny krok to ocena ruchu w pełnym utworze i pomiar wydajności na słabszym GPU. Poprzednie otwarte testy sprzętowe i językowe nadal aktualne.

## Gra 0.5.4

Poprawki interfejsu gotowe do publikacji. Przeszło 248 testów, build, kontrola typów toru i ukryty test wyboru gracza oraz animacji MISS. Do sprawdzenia na sprzęcie gracza. Następnie modele zespołu, widowni i kolumn w The Underground.

## Gra 0.5.3

Wersja lokalna na 8090, na GitHubie nadal 0.4.78. Ukończone progi trzymanych ogonów, menu i odnośniki, kursor, nicki, sortowanie, dymki, lista utworów i wyniki. Nowe ustawienia dostają The Underground. Bez migracji poprawnych wyborów graczy.

Przeszło 248 testów w 44 plikach, build i sprawdzenie typów podglądu toru. Ukryty Electron na 8090 potwierdził przełączanie dźwięku i pełnego ekranu w obie strony, żądania otwarcia właściwych adresów w nowych kartach, polskie nicki i układ list. W kontrolowanym akordzie sprawdzono wysokości obu progów po trafieniu, podczas trzymania, po zerwaniu, puszczeniu i zakończeniu. Następny krok to ocena na fizycznej gitarze. Nadal do sprawdzenia paczka PC, pozostałe języki i panel po zalogowaniu. Publikacja 0.5 czeka na decyzję autora.

## Gra 0.5.2

Lokalnie na 8090, GitHub nadal 0.4.78. Zmienione ikony SVG, typografia, okno szczegółów, ilustracje kampanii, poradnik, setlisty i wyniki. Przeszło 245 testów w 42 plikach oraz build. W ukrytym Electronie sprawdzono m.in. bibliotekę, ustawienia, sterowanie, profile, pomoc, informacje, rekordy, sklep, kampanię, lobby, wyniki, setlisty, /stats i logowanie /admin. W tymczasowej kampanii na 8090 sprawdzono Lavender Town Theme na średnim. Cztery równe pola trudności i opis mieszczą się bez przewijania. Dane kampanii i przykładowe wyniki były tylko w pamięci podglądu.

Do sprawdzenia pełna gra na sprzęcie, pozostałe stany i tłumaczenia okien, panel po zalogowaniu i paczka PC. Następny krok to ocena czytelności podczas gry na docelowym ekranie. Publikacja 0.5 i dalsza praca nad sceną czekają na autora.

## Gra 0.5.1

Lokalna wersja testowa 0.5.1 na 8090. Na GitHubie kod do 0.4.78. Dostępny prototyp The Underground w Ustawienia → Tło, poprawiony ekran startowy i lobby. Wersja 0.5 czeka na ocenę autora przed publikacją.

Przeszły 242 testy i build. W ukrytym oknie sprawdzono scenę 3D, Ultra, menu, lobby, angielskie etykiety, statystyki i logowanie do panelu (sam ekran). W izolowanym teście z fikcyjnym profilem kampania użyła kb2, a solo zachowało kb1. Do weryfikacji gra na gitarze i padzie, wydajność sceny w multiplayerze, panel po zalogowaniu i paczka PC. Następny krok po ocenie sceny to dopracowanie modeli i ruchów muzyków.

## Gra 0.5.0

0.4.78 wysłano na master w 57e3e94. Nowy wygląd 0.5 lokalnie, sprawdzono menu w 16:9 i 32:9, wybór utworu, ustawienia, wyniki, czarne tło, panoramę, statystyki i ekran logowania administratora. Następny krok to prototyp sceny 3D.

## Gra 0.4.78

Zamknięcie etapu 0.4.74–78. Poprawki gryfu, cząstek, whammy i wyboru sterowania w kampanii. Przeszły 242 testy, build i typy podglądu. Do oceny na sprzęcie gitara, pad i kilka osób. Dalej nowy interfejs 0.5 i prototyp sceny 3D.

## Gra 0.4.77

Lokalnie wyrównano rozmiary STRUM, HOPO i TAP oraz dodano wzór TAP. Zmiany 0.4.74–77 bez commita i pushu. Eksport obu GLB z kontrolą skali, 242 testy, build, typy podglądu i ukryty test Electron przeszły. Porównano w grze mieszane rzędy nut, gwiazdki i tryb 2D na sztucznej sekwencji. Dalej ocena czytelności podczas szybkiego utworu i test wieloosobowy. Sceny 3D pozostają propozycją, bez importu zasobów YARG.

## Gra 0.4.76

Lokalnie przebudowano wszystkie tory, reakcję na mnożnik i Ultra oraz poświatę ognia. Zmiany 0.4.74–76 bez commita i pushu. Przeszły 242 testy, build, typy gry i podglądu oraz ukryty test Electron wszystkich motywów, mnożników i stylów trafień. Sprawdzono kadry z gry z symulowanym akordem. Pozostaje ocena podczas gry kilku osób z różnymi kolorami Ultra i seriami. Przed testem na 8090 zrestartować starszy proces po zakończeniu bieżącej sesji.

## Gra 0.4.75

Lokalnie, bez commita i publikacji. Ogień Ultra jest domyślny. Podstawa płomienia śledzi przycisk 3D i rozjaśnia go owalną poświatą. Klasyczne iskry można założyć za darmo w grze i na /stats. Konto testowe ma dostęp do wszystkich 94 pozycji katalogu.

Przeszły 242 testy (w tym zakładanie bez środków i powrót do ognia), build, typy podglądu i ukryty test Electron. Porównano kadry z trafieniami na trzech progach, także w Ultra i z klasycznymi iskrami. Sprawdzono wersję 0.4.75 na porcie tymczasowym. Działający proces 8090 był w wersji 0.4.74 i wymaga ponownego uruchomienia do zmiany wyposażenia. Nie przerywano sesji gracza. Kolejny krok to ocena w ruchu po restarcie i test kilku graczy.

## Gra 0.4.74

Lokalnie, bez commita i publikacji. Dodano trzy tory z pająkami, Ogień Ultra w iskrach i smugi na brzegach toru w kolorze Ultra. Na profilu testowym w lokalnej bazie serwera 8090 przyznano jednorazowo wszystkie 94 pozycje sklepu bez obciążenia konta. Nie zmieniano kampanii ani danych innych graczy.

Sprawdzono 241 testów, build, typy podglądu, ukryty test Electron wszystkich motywów i iskier oraz sześć kadrów gry z symulowanym trafieniem i trzema paletami Ultra. Odczyt wyposażenia przez sklep i kontrola SQLite poprawne. Serwer 8090 podczas testu udostępniał 0.4.74 i nowe pozycje. Nie testowano logowania na rzeczywistym koncie ani kilku graczy jednocześnie. Dalej ocena efektów w ruchu i test kilku palet w grze wieloosobowej.

## Gra 0.4.73

Wersja źródłowa 0.4.73 obejmuje również integrację z 0.4.72. Gra i podgląd mają wspólny sposób wygładzania strun i linii rytmu, pełne krycie deski, wyrównany motyw siatki oraz zaokrąglone końce ogonów z korektą perspektywy. Poświata HOPO ma pełny rozmiar od pierwszej widocznej klatki.

Przeszły testy 241/241, kompilacja gry i sprawdzenie typów podglądu. Ukryty test Electron `--check` zakończony bez błędów w trzech proporcjach obrazu. W grze sprawdzono dwa motywy z testową sekwencją pięciu HOPO i trzech ogonów. Kadry w `local/gems/game-round-*.png`. Następnie ocenić w ruchu gęste utwory i wydajność czterech torów. Nie powtarzano testu multiplayer dla tej poprawki.

## Gra 0.4.72

Domyślne nuty, progi i ogony 3D działają w solo i multiplayer. Ustawienie „Nuty i progi” przełącza wszystkie tory na urządzeniu między 3D a klasycznym 2D. Lawa i Pęknięty lód mają osobne tekstury również w sklepie. Oba GLB, style.json i generator znajdują się w `tools/gems/`.

Sprawdzono TypeScript gry i podglądu, 241 testów, build Vite, ukryty test podglądu w trzech proporcjach oraz grę w Electronie. Kliknięcia w ustawieniach zmieniają tryb i zapis lokalny. Na dwóch torach porównano lawę z lodem, także z testową sekwencją HOPO, gwiazd i OPEN. Motywy nadano torom bezpośrednio w teście. Nie sprawdzono zakupów i logowania na rzeczywistym koncie.

Następny krok to ocena czytelności i płynności przy gęstych partiach na czterech torach na sprzęcie graczy. Blender tylko w tle, podglądy przekazywać w rozmowie.

## Historia prototypu do wersji 0.4.71

Gra i podgląd korzystają ze wspólnej deski `src/scene/trackSurface.ts`. W trybie dev drugi tab otrzymuje motyw pierwszego toru, iskry i paletę Ultra. W podglądzie są opcje „Tor · profil”, domyślna deska, 16 motywów i „Tryb Ultra”. Testy obejmują zmianę motywu, przesuwanie wzorów i symulowaną wiadomość z gry. Nie sprawdzono na koncie gracza.

Podgląd 3D ma wybór iskier ze sklepu, przycisk „Test trafienia”, żarzenie trzymanych ogonów i przesuwanie pudeł oraz zerwanych ogonów za progi. Wspólny efekt wydzielono z highway.ts do hitSparks.ts. Dev przekazuje też identyfikator iskier pierwszego toru. Testy gry 241/241. Nadal jest to symulacja bez oceniania wejścia gracza.

Blender tylko w tle, podglądy w rozmowie. Po korekcie proporcji STRUM ma szerokość progu, TAP ma grafit przycisku, HOPO mocniejszy blask, a ogon OPEN miękki zanik. Zaktualizowano oba GLB. Render `--sheet` oraz dziesięć kadrów `--check` w trzech proporcjach gotowe do oceny.

Na torze próbnym dodano połysk HOPO, obrót gwiazd, zaokrąglenia ogonów i kolory whammy Ultra. W `src/main.ts` tylko w trybie dev gra przekazuje paletę pierwszego toru do podglądu. Test Electrona zapisuje log bezpośrednio do pliku po błędzie EPIPE na zamkniętym wyjściu terminala. Starsze pliki .blend zachowano, aktualnym źródłem jest generator.

Gra 0.4.71. Prototyp 3D jest poza grą. Generator i instrukcja w `tools/gems/`, lokalna scena i rendery w `local/gems/`. Zmiany lokalne, bez publikacji.

W Blenderze 5.3.1 powstały zielony STRUM i animowany próg. Sprawdzono render studia i toru, skok przycisku w klatkach 1 i 19 oraz zmianę promienia środka w otwartym Blenderze i powrót do wartości początkowej. Podgląd na żywo obejmuje parametry JSON. Nie testowano gry, kod gry się nie zmienił.

Autor przyjął zielony STRUM i próg bez zmian. W osobnej scenie `Comparison.blend` są STRUM, HOPO, TAP i progi w pięciu kolorach. Sprawdzono render i położenie wszystkich przycisków w klatkach 1 i 19. Zapisano i zamknięto obydwa poprzednie podglądy. Autor prosi, by przy zmianie zadania zamykać poprzednie okna Blendera z zachowaniem zmian.

W `UltraOpen.blend` sprawdzono render 15 gwiazd oraz 6 belek. Podgląd zapisany i zamknięty.

Wyeksportowano 13 szablonów GLB, uruchomiono osobny tor w `tools/gems/` z 41 wariantami, dynamicznymi ogonami, whammy i zerwaniem. Instrukcja w `tools/gems/README.md`. Przeszły typecheck projektu i podglądu oraz test Electron z kadrami 16:9, 32:9 i 4:3. Do oceny z autorem czytelność w ruchu, zwłaszcza otwartych STRUM i HOPO. Dalej optymalizacja i integracja z rzeczywistym zegarem, logiką ocen i ustawieniami gry. Brak pomiaru wydajności w multiplayer.
