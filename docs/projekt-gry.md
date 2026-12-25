# Ultra Hero — dokument projektowy

## Styl 0.5

- 0.5.74 — Niska jakość to statyczny obraz, ale nuty zostają 3D: na starym laptopie 2D nie dodało klatek (ok. 40 w obu).
- 0.5.73 — Dobór jakości ma być widoczny: TEST WYDAJNOŚCI z wynikiem zamiast cichej próby. Ustawienia dzielą się na GRA I DŹWIĘK oraz GRAFIKA. Średnia i najniższa liczba klatek liczą się dla jednego utworu.
- 0.5.72 — Jakość obrazu jest ustawieniem komputera, nie profilu: automatyczna (domyślna), wysoka, średnia, niska, a po ręcznej zmianie własna. Bardzo słabego sprzętu nie gonimy kosztem wyglądu: dostaje statyczny obraz i nuty 2D.
- 0.5.71 — Limit klatek: dowolna liczba od 30, wartości równe dla monitora są tylko podpowiedzią. Licznik domyślnie na dole po prawej stronie toru. Mnożnik płaski, bez modelu 3D. Ustawienia obrazu wspólne dla gry i launchera.
- 0.5.70 — Płynność ważniejsza niż ostrość tła: gdy karta nie nadąża, scena traci trochę ostrości, a nuty nigdy. Limit klatek tylko w wartościach, które monitor pokaże równo. F3 to licznik klatek dla gracza.
- 0.5.69 — Pierwsze wydanie dla launchera: gra jako paczka, launcher 1.2.1 jako ZIP. „Latest” na GitHubie to zawsze wydanie launchera, bo od niego zaczyna gracz.
- 0.5.68 — W trakcie utworu nic się nie doczytuje: scena i tory są gotowe przed startem. Tancerki tańczą zawsze, najwyżej wolniej. W aplikacji można mieć kilka folderów z utworami. Launcher aktualizuje sam siebie i podbija własną wersję przy każdej zmianie.
- 0.5.67 — Wydajemy tylko launcher (folder w ZIP-ie, bez instalatora) i paczkę gry, bez osobnego .exe gry. Gra leży w folderze launchera i domyślnie wczytuje się z komputera. Pięć gwiazdek z rangą S w kolorze Ultra gracza.
- 0.5.66 — Launcher (plan i pierwsza wersja, bez wydania): ten sam silnik co gra, gra jako paczka z wydania na GitHubie. Scena to ustawienie komputera ważniejsze niż tło z profilu.
- 0.5.65 — Poziom i osiągnięcia widać w menu tylko dla profilu głównego: przycisk obok skrótów i okienko po kliknięciu. SKLEP wraca do menu głównego. Pasek Ultra wygląda jak rząd ekranów OLED.
- 0.5.64 — Aplikacja może brać grę z komputera, a z serwera tylko dane (SKĄD BRAĆ GRĘ). Przez jedno wydanie .exe to wybór gracza, potem ma być domyślne. Przy innych zasadach punktów zawsze gra z serwera.
- 0.5.63 — Menu główne ma najwyżej pięć pozycji: GRAJ, USTAWIENIA, INFORMACJE, PROFILE, WYJDŹ (aplikacja); reszta w podmenu. NAJLEPSZE WYNIKI są w GRAJ, SKLEP w PROFILE. Licznik mnożnika czarny i mały. Publiczność ciemna i matowa.
- 0.5.62 — Światła na scenie mają mieć źródło, które widać: paski przy ekranie to tuby LED w obudowach, snopy wychodzą z ruchomych lamp. Odsłuchy stoją głośnikiem do muzyków, jak na koncercie. Bez pomarańczowych słupów.
- 0.5.61 — Mnożnik i pasek publiczności na wzór Stage Tour: po lewej stronie toru, licznik z modelu autora, w Ultra w kolorach Ultra, pasek z ikoną publiczności. Na serwerze domowym utwory dodaje i odświeża administrator, gracze mają te przyciski domyślnie ukryte; aplikacja lokalna bez zmian. Bez ujęć kamery podobnych do zwykłego kadru. Publiczność bez czapek.
- 0.5.60 — Pierwsze rzędy publiczności i tancerki mają być szczegółowe, dalej mniej, ale bez drastycznych cięć. Publiczność w półcieniu, lampy z sali świecą w stronę sceny. Jedna tancerka zostaje w oryginale. Wokaliści nigdy nie robią naraz tego samego. Lista wykonawców w repo może pokazywać, czyją muzykę ma autor. Klient w Godocie odpada, plan aplikacji w `docs/plan-aplikacja.md`.
- 0.5.59 — Bez baru i barmana, w ich miejscu publiczność i podesty tancerek pod tylną ścianą. Publiczność ma być różnorodna, z dobrymi twarzami. Do repo tylko modele z pewną licencją: własne z Meshy i zasoby MakeHuman.
- 0.5.58 — Publiczność rozsiana grupkami, w ciemności, tancerki na podestach w sali, barman z przerobionego modelu widza. W zwykłym kadrze tylko ciemne sylwetki po bokach toru. Godzina na zegarze na ścianie, na ekranie czas do końca utworu. Drzwi tylko z prawej strony sali.
- 0.5.56 — Cały zespół publiczny w repo (cel autora: gra z repo wygląda tak samo jak na jego serwerze). Klub ma salę, widownia dojdzie później i ma stać w ciemności. Ekran sceny: godzina, tytuł, wykonawca. Kto śpiewa: MusicBrainz domyślnie włączone. Utwór bez wokalu = oboje tańczą.
- 0.5.37 — Zamknięto otwory pod pachami wokalistki. Wydzielenie samych klipów to rozważany pomysł, bez zmian w budowaniu gry.
- 0.5.36 — Wyższa oś kolan wokalistki Bustier, zachowane trajektorie stóp. Zmiana tylko w prywatnym pakiecie i jego manifeście.
- 0.5.35 — Skompresowany zespół, szczegółowa basistka i korekta połączeń ramion z włosami wokalistki. Zgodność paczki animowanej weryfikuje manifest. W publicznym repo pozostają statyczne glTF.
- Próba optymalizacji wokalistki — połączenie identycznych wierzchołków i WebP bez redukcji trójkątów. Wybór jakości pozostaje otwarty.
- Autor udostępnia swoje statyczne modele i tekstury w assets/band na CC BY 4.0 z podaniem autora i repozytorium.
- 0.5.34 — Lokalne testy nowej wokalistki Bustier z pełnym materiałem PBR na 8090.
- Próba po 0.5.33 — nowy model wokalistki wymaga przeniesienia wag, można zachować dotychczasowe animacje. Wokalistka 160k/4K na lokalnej scenie do oceny autora, poza publicznym wydaniem.
- 0.5.33 — Rozszerzona obsada wg nagrania, ciemniejszy klub ze światłami Ultra, poprawki ruchu zespołu. Kampania osobno wybiera schemat, strum i przegraną.
- 0.5.32 — Obsada według vocal_gender, następnie wykonawcy i tytułu, na końcu heurystyka. Zachować wszystkie 12 tańców wokalistki.
- 0.5.31 — Pożegnanie obojga wokalistów na końcu utworu, potem powrót do Idle.
- 0.5.30 — Wokaliści czekają w ruchu do pierwszego wokalu. Obie pozycje cofnięte. Wyższy podest między słupami z trzema stopniami po prawej.
- 0.5.29 — Gitary bliżej krawędzi, wokalista po lewej nieco głębiej, wokalistka po prawej. Nie tworzyć ruchów oczekiwania, autor poszuka gotowych klipów Mixamo.
- 0.5.28 — Zespół czeka na dźwięk, wokaliści na pierwszy śpiew. Podgląd sceny z niezależnym sterowaniem animacjami. Dla osobnej ścieżki wokalu stała rola szacowana z całego utworu.
- 0.5.27 — Wokalista i wokalistka na scenie razem. Podczas śpiewu druga osoba tańczy, w przerwach tańczą oboje. Autor chce podgląd w wolnej kamerze bez nagrywania filmów.
- 0.5.26 — Po prawej z przodu gitarzysta z Red Explorer, po lewej basistka. Osiem animacji gitarzysty. Solówki mogą pokazywać oboje.
- 0.5.25 — Podparcie pałeczek między kciukiem i wskazującym. Basistka obrócona o kolejne 0,17 rad w kierunku toru.
- 0.5.24 — Po akceptacji basistki drugi muzyk w lokalnym The Underground to perkusista z zestawem Meshy i dwiema kopiami pałeczki. Kolejne osoby po ocenie autora.
- 0.5.23 — Podgląd zamyka tylko Escape. Zrzuty ekranu mają zachować pozycję kamery. Cofnięty prawy łokieć basistki.
- 0.5.22 — Ukryty podgląd The Underground tylko z menu głównego. Bez utworu, toru i interfejsu. Nie pokazywać skrótu w grze.
- 0.5.21 — Zachować dziewięć ruchów basistki i dopasowywać obie ręce do basu po zmieszaniu animacji.
- 0.5.20 — The Underground budujemy od nowa po jednej postaci. Bez publiczności i dawnego składu. Najpierw ocena basistki Meshy z basem i dziewięcioma animacjami Mixamo.
- 0.5.19 — Mniejsze wychylenia wokalistki WSE wokół środka sylwetki i zachowanie szerokości talii podczas tańca.
- 0.5.18 — Kolana WSE mają zginać się do przodu przy przenoszeniu ciężaru. Bez bocznego załamania podudzia.
- 0.5.17 — Przy tańcu WSE zmieniać również skos miednicy i linię pasa w obie strony. Zachować ruch nóg i górnej części ciała.
- 0.5.16 — Kołysanie wokalistki i gra gitarzysty w wolniejszym rytmie przy szybkich utworach. Pomoc po pudłach w prawym dolnym rogu tylko dla początkujących.
- 0.5.15 — Lokalna próba Claire na basie Tolu i 38 Singing WSE Girl na wokalu. Autor chce następnie wymienić gitarzystę i perkusistę. Pierwszą próbę MPFB odłożono ze względu na wygląd.
- 0.5.14 — Kwartet w szerokim planie 16:9. Basistka po lewej, gitarzysta po prawej. MPFB przetestowany jako możliwe źródło własnych postaci, bez decyzji o wymianie składu.
- 0.5.13 — Lokalna próba kwartetu. Standing Man z PRS, Human na perkusji z tatuażami i koszulką Ultra Hero, Punk Ink Girl z basem Tolu, Singer WSE przy statywie. Bez fotografki, tancerek i dodatkowych modeli widowni z poprzedniego pakietu.
- 0.5.12 — The Underground czeka na przygotowanie sceny i utworu pod ekranem ładowania. Zbliżenia zostawiają środek dla toru. Kolumny po bokach przy ścianie, tancerki w tle, fotografka pod sceną. Przed dystrybucją modeli pochodzących z innych gier trzeba potwierdzić uprawnienia licencjodawcy.
- 0.5.11 — W grze jednoosobowej The Underground zmienia ujęcia i na każdą solówkę losuje jednego gitarzystę. Tor pozostaje nieruchomy. Osobna kompilacja lokalna obsługuje dodatkowe modele zespołu i widowni. W trybie wieloosobowym i przy ograniczeniu ruchu w systemie zachowujemy szeroki kadr.

- 0.5.10 — The Underground ma animowane gesty publiczności, ruchy dłoni dopasowane do gitar, poprawione stroje, gładsze obręcze głośników i wygładzanie krawędzi sceny. Litery ocen na tarczy mają metaliczny relief.

- 0.5.9 — Tarcza wyniku używa prostej odmiany Barlow Semi Condensed Black. Wyszukiwanie, wykresy i szczegóły wyniku mają spójną granatowo-turkusową paletę. Każdy profil zaczyna od The Underground i zapamiętuje własny wybór sceny. We wspólnej grze tło wybiera pierwszy gracz.

- Wydanie v0.5.8 obejmuje przenośną aplikację Electron dla Windows x64 i galerię w obu README. Do publicznych zrzutów używamy osobnej biblioteki i fikcyjnych danych.

- 0.5.8 — Powiadomienia na żywo pojawiają się pojedynczo, na ekranie wyników w nagłówku. Licznik solówki i odliczanie mają półprzezroczyste tło i trzymają się górnej krawędzi toru.

- 0.5.7 — Wysunięte progi mają pełne boki w kolorze pasa. Rangi używają prostego Barlow Semi Condensed Bold. Muzycy i publiczność w The Underground korzystają z modeli Quaternius.

- 0.5.6 — Litery rang na liście utworów, w wynikach i poradniku mają krój Barlow Semi Condensed Black Italic.

- 0.5.5 — The Underground ma dwóch wyraźnie różnych muzyków, profilowane gitary, zróżnicowaną publiczność z animowanymi gestami oraz szczegółowe kolumny.

- 0.5.4 — Usunięto stare strzałki i cienie wyboru gracza. Mniejsze oceny trafień pozostają pod paskiem Ultra. Kursor ma białe wypełnienie.

Od 0.5.3 domyślne tło gry to The Underground. Zachowujemy wcześniej zapisany wybór oraz stałą panoramę menu. Trafiony próg pozostaje wysunięty przez czas trzymania ogona. Błysk nadal wygasa po trafieniu. Nicki mają osobny pogrubiony krój i odstępy z kropką w menu. F8 i pełny ekran można kliknąć, a statystyki serwera i repozytorium otwierają się w nowej karcie. Lista utworów ma pełne krycie, wyniki są zwartą tabelą.

Od 0.5.2 interfejs korzysta z ikon wektorowych. Na ekranach z dużą ilością danych zachowujemy wyraźne tytuły, mniejsze podpisy i stałe kolumny. Ikony w tekście skalujemy do rozmiaru pisma. Wybór utworu i kampania pokazują tego samego robota przy poziomach wygenerowanych z trudniejszych.

Pierwsza scena 3D The Underground od 0.5.1 jest osobną opcją tła. Ma reagować na rytm, energię publiczności i wybrany kolor Ultra. Modele muzyków są prototypowe.

Od 0.5.0 nowoczesny interfejs na podstawie makiet autora. Panoramiczne stałe tło menu, neonowe ramki i logo, ciemna ikona, spójne statystyki i administracja. W grze wybór czerni, statycznej panoramy i starych scen Legacy. Dotychczasowy wybór tła pozostaje zapisany.

## Zarobek i kampania ze znajomymi (autor 2026-12-23, 0.5.76)

- Kampania należy do jednego gracza, a do każdego utworu można dołączyć do trzech osób. Do trasy liczy się wynik właściciela, wypłatę dostaje każdy profil za to, co sam zagrał i na jakim poziomie.
- Szybka gra płaci drobne: 50 / 100 / 150 / 200 UC za ukończony utwór i drugie tyle za niebieskie gwiazdki, powtórki tego samego dnia za połowę.
- Skreślone przez autora: dźwięki i wygląd paska publiczności w sklepie, granie bez serwera z późniejszym dosłaniem wyników, perkusja, tryb bitwa, wyzwanie dnia, dodatkowe sceny, bar, klient w Godocie, kolejne modele na scenie.

## Kampania i efekty gryfu (0.4.78)

Przed każdym utworem i występem kampanii gracz wybiera schemat. Wybór zapamiętany w sesji oddzielnie od solo. Wciśnięcie podświetla próg, trafienie wysuwa przycisk. Whammy narasta i gaśnie płynnie. Wszystkie tory się przesuwają. Ultra rozświetla pełne krawędzie i większą część graweru.

## Czytelność nut (0.4.77, 2026-12-19)

STRUM, HOPO i TAP w obrębie danego kształtu zawsze mają równą skalę. HOPO odróżnia biała poświata w 3D, TAP ma grafitowy czubek i ciemniejszą jodełkę w barwie nuty. Dotyczy też gwiazdek. W 2D pozostają osobne arkusze z wyrównaną skalą i wzorem TAP.

Sceny koncertowe 3D są do rozważenia. [Warunki YARC](https://yarg.in/legal/terms) odsyłają do licencji poszczególnych repozytoriów. W [Venue-Releases](https://github.com/YARC-Official/Venue-Releases) nie potwierdzono licencji pozwalającej na redystrybucję paczek w Ultra Hero. Propozycja to własna scena w Blenderze i Three.js z materiałami CC0.

## Podświetlenie gryfu (0.4.76, 2026-12-19)

Domyślny tor i 19 motywów ze sklepu mają ciemne tło i grawer. Seria ×2–×4 stopniowo rozświetla wzór przy progach, który pulsuje w rytm bitów. Po zerwaniu serii efekt wygasa. Aktywne Ultra niezależnie rozświetla dół gryfu i iskry w kolorze z profilu. Własne wzory inspirowane dynamiką YARG. Bez zmian punktacji. Zamiast desek, szachownicy i taśmy są Gotycka katedra, Celtycki splot i Runy północy z tymi samymi identyfikatorami i cenami. Lawa i lód mają subtelniejsze szczeliny. Podstawa ognia dopasowana do perspektywy progu.

## Domyślny efekt trafienia (0.4.75, 2026-12-19)

Decyzją autora Ogień Ultra działa domyślnie, także bez profilu. Dawny efekt pozostaje w sklepie jako darmowe Klasyczne iskry. Gracze z wybranym innym efektem zachowują go. W 3D podstawa ognia śledzi ruch przycisku progu. Miękka elipsa wypełnia środek i pozostawia widoczną obręcz.

## Motywy z pająkami i ogień (0.4.74, 2026-12-19)

Na podstawie wskazówek autora i obserwacji rozgrywki Raining Blood powstały trzy własne desenie. Srebrny tkacz, Krwawa wdowa i Szmaragdowy jad są dostępne wśród torów. Ogień Ultra w kategorii iskier pojawia się po trafieniu. Zwykle jest złoty, w Ultra przejmuje kolor gracza. Dotychczasowe Płomienie pozostają osobnym efektem. Podczas Ultra na obu krawędziach każdego toru widać smugi i iskry niezależnie od zakupu efektu trafienia. Kolor pochodzi z bieżącej palety Ultra, także przy animowanych kolorach.

## Nuty i progi 3D (0.4.73, 2026-12-19)

Na prośbę autora deska zasłania scenę na całej długości. Gra i podgląd mają wspólne wygładzone struny i linie rytmu. Podgląd ma równe odstępy, a gra zachowuje czasy i akcenty z utworu. Poświata HOPO jest widoczna od wejścia nuty. Kształt końcówki ogona uwzględnia skrót perspektywiczny, a OPEN zachowuje miękki zanik.

Po akceptacji toru próbnego przez autora modele działają w grze solo i wieloosobowej. Domyślnie włączone 3D można zmienić w ustawieniach „Nuty i progi” dla całego urządzenia. Przy braku modeli gra korzysta z 2D. Każdy tor reaguje na swój stan ocen, wciśnięte progi i wyposażenie gracza. Lawa ma żarzące się szczeliny między płytami skały, Pęknięty lód ma szron i cienkie rysy. Gra i sklep używają tych samych generowanych tekstur.

Podgląd i gra rysują deskę, struny, krawędzie oraz wzory wspólnym kodem `TrackSurface`. W podglądzie motyw pochodzi z pierwszego toru gry dev lub z ręcznego wyboru. Porównywanie motywów nie zmienia wyposażenia gracza. Przełącznik Ultra symuluje jego wpływ na deskę, krawędzie i iskry.

Trafienie włącza cząsteczki wybrane przez gracza. Gra i tor próbny używają `src/scene/hitSparks.ts`. W podglądzie można wybrać dowolny efekt sklepu i zatrzymać ujęcie trafionego akordu. Trzymane ogony żarzą się w kolorze nuty lub whammy Ultra. Po pudle nuta jedzie za próg razem z ciemnoszarym ogonem. Po zerwaniu od linii trafienia odjeżdża pozostała szara część ogona.

Aktualny wariant po zrzutach Clone Hero od autora zastępuje poprzednie próby z otworami i bocznymi listwami. Progi mają cienką kolorową obręcz, wklęsły srebrny pierścień i ruchomy grafitowy przycisk na kolorowej podstawie. Nuty mają ścięty stożek, jasną podstawę i mniejszy środek. TAP i gwiazdy TAP mają ten sam grafitowy materiał co przyciski. OPEN ma wąski fioletowy pasek na ciemnej ramce ze srebrnym spodem. Paleta jest ciemniejsza, bez emisji lakieru.

Pozostałe ustalenia to mocniejsza biała poświata HOPO, zaokrąglone końce sustainów i lekki obrót gwiazd. Ogon OPEN zanika przy wolnym końcu na około 10 pikselach renderu. Whammy we frazie Ultra korzysta przez `ultraBeam` z założonej palety danego gracza (domyślnie niebieska, także motywy animowane).

Tor testowy `tools/gems/` odtwarza 24 s syntetycznych nut w Three.js. Ogony to wstęgi deformowane w shaderze, skracane do linii trafienia. Do oceny w grze pozostają czytelność i wydajność przy dużej gęstości nut na czterech torach.

Do oceny po korekcie proporcji na torze 3D ustawiono średnicę STRUM 0,430 i progu 0,42966 przy szerokości pasa 0,5. HOPO i TAP mają skalę 0,90 względem podstawowego kształtu. Skok przycisku pozostał bez zmian.

Autor chce sprawdzić w Blenderze własne modele inspirowane okrągłymi nutami GH3, Clone Hero i YARG. Najpierw zielony STRUM i wciskany próg do wspólnej oceny. Generator w `tools/gems/studio.py`, parametry w `tools/gems/style.json`. Perspektywa testowa odpowiada bazowej kamerze toru w 16:9. Należy sprawdzić czytelność także w ruchu i przy podziale ekranu.

Prototyp `UltraOpen.blend` obejmuje pięć kolorów gwiazd i fioletowe nuty otwarte w trzech wariantach. Belki mają szerokość 2,376 jednostki jak w grze. Gwiazdki na końcach i jasna krawędź wyróżniają frazę Ultra. Propozycja dla sustainów to główka 3D i dynamiczna wstęga z efektami trzymania i whammy w Three.js. Zachować czytelność przy alternatywnej palecie i personalizacji. Obecne arkusze pozostają w grze na etapie prototypu.

Status: **planowanie** (nic jeszcze nie budujemy). Punkty oznaczone **(P)** to propozycje Claude, nie decyzje autora.

## Założenia podane przez autora (2026-12-09)

- Gra muzyczna, rytmiczna, w stylu gier z gitarą i spadającymi nutami na torze („highway”).
- **Styl graficzny mieszany** (decyzja autora 2026-12-09):
  - **Pixel art** (w wysokiej rozdzielczości, pod współczesne monitory): logo, scena (zespół, publiczność, kratownice, światła), ozdobniki i drobne napisy (stopka, podpowiedzi).
  - **Gładko** (wektorowo, z wygładzaniem krawędzi): interfejs i rdzeń gry, czyli tor z nutami, krążki, ogony, linie, HUD, menu i ich teksty.
  - Czcionki: czytelna gładka do menu i HUD, pikselowa tylko do mniej istotnych napisów.
- Interfejs skaluje się w proporcjach 16:9 i jest wyśrodkowany; na ekranach ultrawide i szerszych nic się nie rozciąga.
- Działa w przeglądarce; później prosta instalacja w kontenerze (m.in. ZimaOS).
- Technologia: three.js, chyba że inna będzie lepiej uzasadniona.
- Makiety ekranów: `docs/mockups/` (menu główne, wybór utworu, ustawienia, rozgrywka, wyniki).

## Technologia (P)

- **three.js** zostaje. Tor z nutami w makietach jest w perspektywie, więc prawdziwa kamera 3D daje go za darmo i płynnie przy dowolnej prędkości nut. Pixel art idzie jako tekstury z filtrowaniem `NearestFilter`, a scena, publiczność i zespół to płaskie sprite'y w 3D albo warstwa 2D.
- Alternatywa, którą odrzucam: PixiJS lub Phaser (czyste 2D). Perspektywę toru trzeba by udawać ręcznie, a to więcej pracy niż zysk.
- **TypeScript + Vite**: szybki serwer deweloperski i statyczny build.
- **Web Audio API** jako jedyne źródło czasu gry (`AudioContext.currentTime`), z kalibracją opóźnienia audio i wejścia. To jest najważniejsza część techniczna: od niej zależy, czy trafienia „czują się” dobrze.
- **Gamepad API** dla padów i gitar USB (większość gitar widzi się w przeglądarce jako pad), klawiatura zawsze.
- **Interfejs**: osobna warstwa (HTML/CSS albo canvas) w wyśrodkowanym kontenerze 16:9, skalowana całkowitymi lub ułamkowymi krokami; po bokach na ultrawide tło sceny lub ciemne pasy.
- **Kontener**: build statyczny w obrazie nginx (kilkanaście MB), plik `docker-compose.yml` do zaimportowania w ZimaOS. Jeśli dojdzie wspólna tablica wyników, mały serwer (Node) w tym samym obrazie.

## Decyzje (2026-12-09)

### Treści
- **Muzyka**: gra nie zawiera utworów. Gracz importuje własne paczki.
- **Charty**: formaty Clone Hero w dwóch postaciach:
  - **folder** (lub ZIP z folderem): `song.ini` + `notes.chart` lub `notes.mid` + audio + okładka;
  - **plik `.sng`**: pojedynczy kontener Clone Hero/YARG z tymi samymi danymi w środku (metadane zamiast `song.ini`, chart, audio, okładka; zawartość zamaskowana prostym XOR-em, bez szyfrowania). Rozpakowujemy go w przeglądarce.
- **Utwory przykładowe w grze** (zatwierdzone 2026-12-09): dwa wbudowane utwory na licencji CC0, żeby dało się zagrać od razu po uruchomieniu. Pliki w `assets/songs/`, opis w `ASSETS.md`.
  - **Rock Theme Song** (Umplix, OpenGameArt, wav 24-bit, 0:30, 120 BPM, MIDI ze ścieżkami Guitar, Bass, Drumset): z MIDI robimy dokładny chart gitary i basu. Samouczek i test kalibracji.
  - W buildzie gry audio konwertujemy do `.ogg`/`.opus` (mniejsze pliki).
  - Własne charty do nich: CC BY-SA 4.0. Autorów i źródła wpisujemy w `ASSETS.md`, mimo że CC0 tego nie wymaga.
- **Audio**: `.ogg`, `.opus`, `.mp3`, `.wav`, także jako osobne ścieżki (`song`, `guitar`, `bass`, `rhythm` itd.) miksowane w grze; ścieżka gitary gracza cichnie przy pudle.
- **Biblioteka**: oba sposoby: wspólny folder na serwerze (wolumen kontenera) i prywatne paczki w przeglądarce (IndexedDB). W 0.1 tylko przeglądarka.
- **Instrumenty**: gitara prowadząca oraz bas/rytmiczna (ten sam tor 5 progów, inna ścieżka charta). Bez perkusji i wokalu.
- **Mechaniki**: pełny zestaw z chartów: poziomy Easy/Medium/Hard/Expert, sustain, akordy, HOPO, tap, open note i tryb **Ultra** (odpowiednik star power, z wskaźnikiem jak na makiecie).
- **Porażka**: nie ma. Gracz nigdy nie przegrywa utworu; liczą się wynik, gwiazdki i ranga. Wskaźnik publiczności („ROCKIN!”) jest tylko ozdobą i reakcją tłumu.

### Gracze
- **Sterowanie**: klawiatura, pad (Gamepad API), gitara USB (mapowanie przycisków w ustawieniach).
- **Multiplayer**: lokalnie 2–4 tory obok siebie, każdy z własnym kontrolerem i instrumentem. W 0.1 solo, kod gotowy na kilka torów.
- **Profile**: nick + PIN.
- **Wyniki**: serwer w kontenerze trzyma wspólną tablicę wyników danej instalacji; przeglądarka ma kopię lokalną jako zapas.

### Grafika i interfejs
- **Rozdzielczość wewnętrzna**: 640×360. Skala ×3 = 1080p, ×4 = 1440p, ×6 = 4K.
- **Skalowanie**: skalę wyznacza wysokość ekranu, a obszar gry 16:9 jest zawsze na środku. Gdy skala nie wychodzi całkowita (1366×768, 1600×900), skala ułamkowa z ostrym filtrem „sharp pixel”, bez rozmycia. Nic się nigdy nie rozciąga.
- **Ekrany szersze niż 16:9 (21:9, 32:9)**: dodatkowe piksele po bokach pokazują więcej sceny, a nie czarne pasy:
  - Rozgrywka: kamera ma stałe pionowe pole widzenia, więc szerszy ekran odsłania dalszą część sceny: kolumny głośników, kratownice, światła, kolejnych ludzi z publiczności, dym i konfetti. Tło rysujemy (lub generujemy proceduralnie) do 32:9, czyli 1280×360 pikseli sztuki.
  - Menu i ekrany wyników: panele zostają w 16:9 na środku, tło (scena, światła, publiczność) ciągnie się na całą szerokość.
  - Szerzej niż 32:9: dopiero wtedy ciemne pasy.
- **Zasada uczciwości**: wszystko, co wpływa na grę, jest tylko w środkowym 16:9: tor z nutami, czas widoczności nut, wynik, mnożnik, wskaźnik Ultra i wszystkie napisy. Boki są wyłącznie dekoracją, bez żadnej informacji o grze. Szerszy ekran nie widzi nut wcześniej ani niczego więcej.
- **Multiplayer**: 2–4 tory mieszczą się w środkowym 16:9 także na ultrawide (P), żeby układ nie zależał od monitora.
- **Ekrany węższe niż 16:9 (16:10, 4:3)**: skalę wyznacza szerokość, obszar gry 16:9 na środku, a nadmiar u góry i u dołu pokazuje więcej kratownic i sceny (P).
- **Grafika**: na start proceduralne placeholdery (rysowane kodem), potem podmiana na grafiki autora. Claude przygotuje listę plików z wymiarami.
- **Perspektywa sprite'ów toru (wyliczenie 2026-12-09)**: grafiki krążków i nut autora są narysowane pod kątem ~26,6° (pomiar obręczy: zewnętrzna elipsa 169×93 px i otwór 112×33 px, R+r = 2·sin θ…). Kamera toru (0; 1,8; 3) patrzy na linię krążków pod 30,3°, czyli przy krążkach grafika pasuje (różnica ~12%). Dalej tor widać coraz bardziej z boku: z = −2 → 19,3°, −4 → 14,0°, −6 → 11,0°, −10 → 7,7°, więc płaska nuta powinna być 0,74 / 0,54 / 0,43 / 0,30 wysokości z linii krążków. Do tego linie torów są na ekranie pochylone: dx/dy = −0,27 dla x = ±0,5 i −0,54 dla x = ±1. Samo sin spłaszczało jednak za mocno (autor), bo nuta to bryła: wg profilu grafiki góra ~50% wysokości skraca się jak sin kąta, skos 45° ~30% jak sin(kąt+45°), pionowa ścianka ~20% jak cos kąta. Nuty (i nakładki z gwiazdką) dostają więc spłaszczenie z tej sumy, względem kąta przy krążkach (z = −4 → 0,73, koniec toru → 0,61; zakres 0,45–1,05) i ścięcie równoległe do linii toru (`placeFloorSprite` w `highway.ts`). Krążki zostają bez ścięcia (pionowe ścianki obręczy nie powinny się pochylać), ogony leżą płasko na torze, więc mają perspektywę z geometrii.
- **Nuty pod kątem kamery (autor 2026-12-16, 0.3.36)**: autor wygenerował nowe arkusze nut (zwykłe, HOPO, TAP) narysowane pod kątem ~30°, jak kamera widzi linię krążków (prompt w prywatnym `local/prompty/`). Spłaszczanie nut z odległością usunięte (robiło z nut płaskie płytki); zostało tylko ścięcie wzdłuż linii toru na zewnętrznych torach.
- **Generowane poziomy trudności (2026-12-09)**: gdy utwór ma tylko eksperta (albo brakuje niektórych łatwiejszych), gra sama robi brakujące łatwiejsze poziomy z najtrudniejszego istniejącego (`formats/reduce.ts`): rzadsze nuty (pierwszeństwo bitów, potem ósemek), prostsze akordy, mniej progów, na średnim i łatwym bez HOPO. Takie poziomy są oznaczone ikonką robota (decyzja autora). Wyniki zapisują się jak dla zwykłego poziomu.
- **Język**: angielski i polski, wybór w ustawieniach; teksty w plikach tłumaczeń od początku.
- **Unikamy cudzych znaków**: żadnych nazw, logotypów ani wyglądu konkretnych istniejących gier i marek sprzętu (np. napisy na wzmacniaczach z makiet do zmiany).

### Projekt
- **Repozytorium**: publiczne na GitHubie. Kod GPL-3.0-or-later, własne assety CC BY-SA 4.0, cudze według `ASSETS.md`.

## Wersja 0.1

Cel: pierwsza grywalna wersja, testowana lokalnie (serwer deweloperski Vite).

- Wszystkie ekrany z makiet: menu główne, wybór utworu, ustawienia, rozgrywka, wyniki.
- Import paczki Clone Hero w przeglądarce, zapis w IndexedDB.
- Gra solo na klawiaturze i padzie, pełne mechaniki chartów.
- Wynik, gwiazdki, ranga; najlepsze wyniki lokalnie.
- Grafika placeholderowa.

**Na samym końcu, przed wydaniem release**: serwer (wspólny folder utworów, tablica wyników, profile nick + PIN) i obraz Dockera z `docker-compose.yml` dla ZimaOS.

Później (0.2+): gitara USB z mapowaniem, multiplayer 2–4 tory (w tym **dwóch graczy na jednej klawiaturze**: jeden lewą częścią, drugi prawą, z osobnymi przypisaniami klawiszy; pomysł autora 2026-12-09), docelowa grafika.

**Układ torów w grze wieloosobowej (decyzja autora 2026-12-09):** na ekranach ultrawide i szerszych kolejne tory stoją obok siebie w pełnym rozmiarze (nie zmniejszamy ich), zawsze wyśrodkowane względem ekranu; na 16:9 też musi to dobrze wyglądać. Układ zmienia się w locie: zwężenie okna do 16:9 w trakcie gry musi działać, poszerzenie znowu wykorzystuje miejsce. Najbardziej przydatne przy 3–4 graczach; przy 2 też, jeśli wygląda lepiej.

**Przy wydaniu (prośba autora 2026-12-09):** na GitHubie ładna, szczegółowa instrukcja po polsku i angielsku, ze zrzutami ekranu z gry: jak uruchomić grę u siebie (przeglądarka, aplikacja .exe) i jak wdrożyć ją na serwerze (Docker).

## Etapy budowy 0.1 (P)

Każdy etap kończy się czymś, co autor uruchamia i sprawdza (`npm run dev` w przeglądarce). Logikę (parser, punktacja, czas) sprawdzają testy automatyczne (Vitest), a ekrany w różnych proporcjach zrzuty z przeglądarki. Do testów używamy wyłącznie własnych, wygenerowanych utworów testowych (proste dźwięki i nuty), bez cudzej muzyki w repozytorium.

1. **Szkielet i skalowanie.** Vite + TypeScript + three.js. Renderowanie w 640×360 (do 1280×360 na 32:9) i powiększanie ostrym filtrem. Środkowe 16:9 na każdym ekranie, boki jako rozszerzenie sceny. Nakładka debugowa pokazuje granicę 16:9 i aktualną skalę.
   *Sprawdzasz:* zmieniasz rozmiar okna i proporcje (16:9, 21:9, 32:9, 16:10); nic się nie rozciąga ani nie rozmywa.
2. **Zegar audio i tor.** Odtwarzanie przez Web Audio, które odmierza czas gry. Tor 3D z 5 progami, przewijanie nut z wybraną prędkością, testowy utwór z metronomem.
   *Sprawdzasz:* nuty trafiają w linię dokładnie w rytm klików, także po pauzie i przy różnych prędkościach.
3. **Wejście i trafienia.** Klawiatura i pad przez wspólną warstwę akcji (progi, strum, whammy, Ultra, nawigacja). Okna trafień Perfect/Good/OK/Miss. Kalibracja opóźnienia audio i wejścia.
   *Sprawdzasz:* grasz testowy utwór klawiaturą i padem, kalibracja ustawia się sensownie.
4. **Parser Clone Hero.** Kontener `.sng`, `song.ini`, `notes.chart` i `notes.mid`: tempo, metrum, poziomy, gitara i bas, sekcje, frazy Ultra. Testy na własnych chartach testowych. *Zrobione:* parsery w `src/formats/`, wczytywanie paczek przeciągnięciem (folder, ZIP, `.sng`) już w tym etapie (trwała biblioteka w etapie 6), odtwarzanie wielu ścieżek naraz, Rock Theme Song z chartem wygenerowanym z MIDI autora (`tools/midi_to_chart.py`).
   *Sprawdzasz:* wrzucasz swoje paczki; nuty pokrywają się z tym, co znasz z Clone Hero.
5. **Pełne mechaniki.** Sustain z whammy, akordy, HOPO, tap, open note, tryb Ultra (zbieranie i aktywacja), mnożnik, punktacja, gwiazdki, ranga. *Zrobione:* zasady w `src/game/judge.ts` i `scoring.ts`: nuta 50 pkt, sustain 25 pkt za bit, mnożnik co 10 combo do ×4, Ultra ×2 (fraza +25%, whammy na sustainie z frazy, włączenie od 50%, pełny wskaźnik = 8 taktów; domyślnie pełny wskaźnik sam włącza Ultra, do wyłączenia w ustawieniach — decyzja autora 2026-12-09), gwiazdki z wyniku względem bazowego (progi 0,21 / 0,46 / 0,77 / 1,85 / 3,08), ranga S–D z celności. W gamepad mode open gra się strumem; whammy z klawiatury to prawy Shift.
   *Sprawdzasz:* grasz trudniejsze utwory; HOPO i tap działają jak oczekujesz, wynik się zgadza.
6. **Import i biblioteka.** Wgrywanie paczek jako folder, ZIP lub pliki `.sng` (także wiele naraz), osobne ścieżki audio miksowane w grze, zapis w IndexedDB, okładki, usuwanie, sprawdzanie formatów audio obsługiwanych przez przeglądarkę. Do tego **powiązany folder z muzyką** (decyzja 2026-12-09): gracz wskazuje swój folder (np. Songs z Clone Hero) w oknie wyboru, gra skanuje podfoldery i pamięta folder w przeglądarce (File System Access API, uchwyt w IndexedDB; czyta pliki z dysku bez kopiowania, przy kolejnej wizycie co najwyżej jedno kliknięcie zgody). Działa w Chrome i Edge; w Firefoksie i Safari wybrany folder kopiujemy do IndexedDB. Pełny dostęp do folderu na dysku daje serwer z etapu 10. *Zrobione:* `src/library/` (skan bez czytania audio, pamięć skanu, IndexedDB, powiązany folder, import z przeciągnięcia i z okna wyboru plików, usuwanie, wykrywanie duplikatów, sprawdzanie formatów audio) i tymczasowy panel biblioteki pod klawiszem B (do zastąpienia ekranem wyboru utworu w etapie 7).
   *Sprawdzasz:* importujesz kilkanaście paczek, odświeżasz stronę, wszystko jest na miejscu.
7. **Ekrany z makiet.** Menu główne, wybór utworu (podgląd audio, najlepszy wynik, poziom i instrument), ustawienia (głośności, kalibracja, prędkość nut, klawisze, język, tło, tryb dla daltonistów), wyniki, pauza. Obsługa całości klawiaturą i padem. Teksty po angielsku i po polsku. *Zrobione:* menu główne (obecnie: GRAJ SOLO → wybór utworu, USTAWIENIA, NAJLEPSZE WYNIKI, INFORMACJE O PROJEKCIE zamiast „wyjdź”, bo przeglądarki nie da się zamknąć), wybór utworu z podglądem audio, ustawienia z opisem pozycji po prawej (zamiast podglądu toru z makiety), zmiana klawiszy i przycisków pada, pauza, wyniki z najlepszymi lokalnymi (zamiast tabeli online z makiety; ranking dojdzie z serwerem). Autoplay nie zapisuje wyników. Czcionka na razie systemowa monospace; pikselowa przy szlifie (etap 9). Ikony pochodzenia utworu na liście (metronom, kostka, dyskietka, teczka) są tymczasowe 8×8: autor chce je później przerobić na wyższą jakość i rozdzielczość (2026-12-09).
   *Sprawdzasz:* przechodzisz całą pętlę menu → wybór → gra → wyniki bez myszy.
8. **Scena i grafika zastępcza.** Proceduralny zespół, publiczność reagująca na grę, światła, dym, konfetti, efekty trafień, rozszerzenie sceny na ultrawide. Lista grafik do podmiany z wymiarami (`docs/grafiki.md`). *Zrobione:* zespół rozstawiony po bokach toru (wokal, gitara, bas, klawisze, perkusja na podeście), ruchy w bitach utworu; publiczność skacze na bit i podnosi ręce zależnie od zapału (rośnie z trafieniami, spada przy pudłach); reflektory pulsują na bit, w Ultra przechodzą w błękit; dym; konfetti co 50 combo, przy Ultra i przy wyniku S/A; iskry przy trafieniach; w menu scena chodzi spokojnie w 120 BPM. Lista grafik: `docs/grafiki.md`.
   *Sprawdzasz:* wygląd na 16:9 i ultrawide; wybierasz, które grafiki robisz najpierw.
9. **Szlif 0.1.** Wydajność (stałe klatki na słabszym sprzęcie), Chrome i silnik Chromium (decyzja autora 2026-12-09: skupiamy się na Chromium; Firefox i Edge testujemy na samym końcu, przed wydaniem 0.1), różne rozdzielczości, poprawki z Twoich testów. *W toku:* pomiar klatki w nakładce debugowej (ok. 1 ms JS na klatkę, 240 FPS na sprzęcie autora, także przy konfetti), sprawdzone 16:9, 16:10, 4:3, 21:9, 32:9; na telefonie w pionie prośba o obrócenie; nazwy sekcji i licznik solówki w grze, bonus za solówkę (100 pkt za trafioną nutę); czcionki: gładka do menu i HUD, pikselowa do drobnych napisów (pierwsza próba z Pixelify Sans wszędzie była za mało czytelna); tor gry jako gładka warstwa w wyższej rozdzielczości nad pikselową sceną; SHA-1 bez `crypto.subtle` (strona po http w sieci lokalnej). Firefox, Edge i Safari: na samym końcu, przed wydaniem.
10. **Serwer i Docker (przed wydaniem).** Na sam koniec projektu (przed wydaniem): przejrzeć ekran „Informacje o projekcie” w menu i zaktualizować opisane tam założenia, jeśli coś się zmieniło (prośba autora 2026-12-09). Mały serwer Node z bazą SQLite: wspólny folder utworów, profile nick + PIN, tablica wyników. Obraz Dockera i `docker-compose.yml` dla ZimaOS, z wolumenami na utwory i bazę.
    **Dwa buildy (decyzja autora 2026-12-09):** ten sam serwer (`server/server.mjs`, sam Node bez zależności) chodzi w Dockerze (tryb `home`, folder z utworami jako wolumen) i w aplikacji na komputer **Electron** z własnym oknem (tryb `local`, serwer na `127.0.0.1:47821`, folder wybierany systemowym oknem, przenośny `.exe`). Gra sama wykrywa serwer (`/api/info`) i wtedy bierze utwory z jego folderu zamiast z File System Access API; bez serwera działa jak dotąd. *Zrobione (część 1):* serwer (gra + utwory z folderu, odczyt wycinków przez Range), wykrywanie w grze, Docker + `docker/docker-compose.yml` z HTTPS przez Caddy (lokalne CA), aplikacja Electron i `npm run dist:win`. Ikona aplikacji „UH” od autora; pełny ekran w ustawieniach (aplikacja i przeglądarka). *Część 2 (zrobione 2026-12-09):* profile i wspólne wyniki w pliku JSON na wolumenie (zamiast SQLite: bez natywnych modułów, ten sam kod w Electronie). Decyzje autora: profil z hasłem (zamiast PIN-u), zakłada go każdy na ekranie po „naciśnij dowolny klawisz”, gra wymaga profilu (bez gościa), urządzenie pamięta zalogowanego do wylogowania; hasła na serwerze jako skróty scrypt (nieodczytywalne, administrator może usunąć profil albo ustawić nowe hasło); gracze widzą wyniki innych graczy tego serwera; administrator (hasło w zmiennej `ADMIN_PASSWORD` Dockera, w aplikacji ustawiane przy pierwszym wejściu) zakłada i usuwa profile, zmienia hasła. Aplikacja .exe ma własne, lokalne profile. Poprawki autora (2026-12-09): kilka profili zalogowanych naraz na urządzeniu (pod lokalną grę wieloosobową), lista profili nie jest publiczna (logowanie przez wpisanie nicku), profil główny gra solo i jest zawsze pierwszy, przy GRAJ okienko „kto gra?” z zalogowanych (domyślnie główny), WYLOGUJ z wyborem albo wszystkich (czyści pamięć przeglądarki), menu: GRAJ SOLO, WIELU GRACZY, NAJLEPSZE WYNIKI, USTAWIENIA, INFORMACJE, PROFILE, WYLOGUJ; zalogowani pikselową czcionką nad podpowiedzią; tablica wyników domyślnie wszyscy gracze po utworze (trudniejszy poziom i wyższy wynik wyżej).
    **Wymóg (z etapu 9):** gra musi iść po **HTTPS** albo z `localhost`. Po zwykłym `http://adres-ip` przeglądarki wyłączają „bezpieczne” funkcje: wybór folderu (File System Access), w części przeglądarek pad (Gamepad API), `crypto.subtle` (to ostatnie już obchodzimy). Plan: kontener z certyfikatem (np. Caddy z własnym CA / certyfikat z ZimaOS) albo dostęp przez domenę z HTTPS.
    *Sprawdzasz:* stawiasz kontener na ZimaOS, grasz z dwóch urządzeń, wyniki są wspólne.

Potem wydanie 0.1, zawsze po Twojej zgodzie.

**Stan 2026-12-09:** etapy 1–10 gotowe, wersja 0.1.0 przygotowana: testy (104), Edge, nowy przenośny .exe, instrukcja po angielsku (`README.md`) i polsku (`README.pl.md`) ze zrzutami ekranu (`docs/screenshots/`, zrobione na czystym serwerze z przykładowymi graczami). **Wydane 2026-12-09 jako v0.1.0** (GitHub Releases, przenośny .exe; autor sprawdził też Firefoksa). Następny: 0.2.

**Wersja 0.2.0 wydana 2026-12-10** (gra wieloosobowa, kooperacja, profile sterowania; Edge i Firefox sprawdzone). Następna: 0.3 (wygodne przypisywanie gitary USB, docelowe grafiki). **Kreator gitary USB zrobiony 2026-12-10 (0.2.13)**: autor nie ma gitary, więc sprawdzony tylko na udawanym padzie; grafiki jeszcze nie (autor). **Wersja 0.3.0 wydana 2026-12-10**: kreator gitary USB, ustawienia graczy na serwerze, baza SQLite, każdy wynik z ikonkami urządzenia i strumu, strony /stats i /admin, dymki na żywo, dziennik zdarzeń. Następne: docelowe grafiki sceny i zespołu.

**0.2, krok 1 (2026-12-10): profile sterowania** (prośba autora). Domyślnie strum Spacja, whammy Q. Akcja może mieć kilka klawiszy i przycisków (naciśnięcie dodaje, ponowne zdejmuje). Profile sterowania (co najmniej 4, pod 4 graczy; najwyżej 8): Klawiatura 1 (A S D F G, Spacja, X, Q), Klawiatura 2 = numeryczna (Num 7 8 9 − +, Num 0 / Num ,, Num Enter, Num 1), Pad 1, Pad 2 (autor: dwa profile klawiatury, nie trzy); każdy ma też przyciski pada i własny tryb gry (bez strumu / ze strumem). Zarządzanie w Ustawienia → Sterowanie. Przed każdą grą, także solo, okienko „Kto gra?”: gracz (przy kilku zalogowanych), profil sterowania, tryb; gra pamięta ostatni profil każdego gracza. 

**0.2, krok 2 (2026-12-10): gra wieloosobowa lokalna** (decyzje autora): oba tryby do wyboru (rywalizacja: każdy na siebie, ranking; kooperacja: wspólny wynik zespołu), 2–4 graczy, każdy swoja partia i poziom w tym samym utworze. Przed grą każdy naciska próg/strum na swoim urządzeniu; klawiatura z dwoma profilami (lewa część i numeryczna) liczy się jako dwa urządzenia. Gra pamięta ustawienia lobby z poprzedniej sesji. Tory obok siebie według zasady układu niżej (na 16:9 przy 4 graczach skala ok. 0,36, przy 2 ok. 0,74; na 32:9 dwa tory w pełnym rozmiarze). Poprawki autora (2026-12-10): 4 graczy na 16:9 w siatce 2×2 (każdy tor dokładnie ćwiartka ekranu), na szerokich ekranach w rzędzie; wyniki i gwiazdki czytelne u góry pasa gracza, skalowane tylko tor, Ultra i combo; gałki pada w menu jak krzyżak; domyślny pad: strum obiema gałkami góra/dół, whammy gałkami lewo/prawo; nowe profile sterowania bez klawiszy; w lobby Tab (pad X) = następny gracz, Shift+Tab poprzedni, PgUp = tryb gry, PgDn = GRAJ; start dopiero od 2 graczy. Tabela kooperacji (autor 2026-12-10): w najlepszych wynikach zakładka KOOPERACJA obok MOJE i WSZYSCY GRACZE; zapisuje wynik drużyny i skład; gość, który grał z profilem, też jest w wyniku. Wspólne Ultra (autor 2026-12-10, tylko kooperacja): gdy kilku graczy ma Ultra włączone naraz, każdy z nich ma współczynnik Ultra ×3 (dwóch) albo ×4 (trzech, czterech) zamiast ×2; w rywalizacji zwykłe ×2. Odpadania, mnożnika zespołu i przekazywania Ultra na razie nie robimy. Podpowiedzi klawiszy (autor 2026-12-10): pod wynikiem każdego gracza jego profil, progi, strum (w trybie ze strumem) i Ultra, przez 6 s od startu utworu i w pauzie.

## Otwarte pytania

- Brak.

## Plan 0.4 (autor 2026-12-11)

Grafiki sceny i publiczności odkładamy. Gdy kiedyś przyjdą, obecna scena z kodu (`src/scene/stage.ts`) zostaje jako osobna opcja tła w ustawieniach, nie jest zastępowana.

Kolejność (każdy krok to osobna wersja 0.3.x, na końcu wydanie 0.4.0 po pytaniu autora):

1. **Wybór utworu: szybka lista, ulubione, sortowanie.** (gotowe w 0.3.1–0.3.2; ulubione należą do profilu domyślnego na urządzeniu, decyzja autora 2026-12-11; serduszko autora pod F4 / pad View, klawisz do zmiany w ustawieniach; Tab / pad X otwiera menu sortowania na środku ekranu, nowe sortowanie od góry listy; Home/End) Lista rysuje tylko widoczne wiersze (płynnie przy kilku tysiącach utworów). Gwiazdka „ulubione” przy utworze (należy do profilu gracza, jak inne ustawienia gracza; bez serwera w przeglądarce). Sortowanie: wykonawca, tytuł, ostatnio grane, najczęściej grane, ostatnio dodane, trudność. Filtr: tylko ulubione.
2. **Tryb ćwiczeń** (gotowe w 0.3.3: własne rozciąganie WSOLA zamiast SoundTouch, bez nowych zależności; w pauzie ZMIEŃ ĆWICZENIE). Przycisk ĆWICZ w panelu partii obok GRAJ. Wybór fragmentu (od sekcji do sekcji; utwory bez sekcji: kawałki po ok. 20 s), tempo 100 / 90 / 75 / 60 / 50% **z zachowaniem wysokości dźwięku** (rozciąganie dźwięku w czasie, np. SoundTouch na LGPL), pętla z krótkim rozbiegiem przed fragmentem. Wyniki z ćwiczeń się nie zapisują i nie trafiają do statystyk.
3. **Wyniki z podziałem na sekcje** (gotowe w 0.3.5: zakładka SEKCJE na ekranie wyników, najsłabsza zaznaczona, Enter ćwiczy sekcję). Na ekranie wyników lista sekcji z chartu (albo kawałków po ok. 20 s) z procentem trafień i liczbą pudeł, najsłabsza wyróżniona; przycisk „Ćwicz tę sekcję” otwiera tryb ćwiczeń na niej. Bez zapisu sekcji na serwerze.
4. **Karaoke** (gotowe w 0.3.9: tekst z .chart i PART VOCALS z .mid, pasek u góry w grze solo, opcja KARAOKE). Gdy chart ma tekst (zdarzenia `lyric` w .chart, PART VOCALS w .mid), w grze solo u góry ekranu bieżąca linijka ze słowami podświetlanymi w rytmie i następna mniejsza pod spodem. Bez punktacji, dla osób, które oglądają i śpiewają. Opcja KARAOKE w ustawieniach, domyślnie włączona.
5. **Perkusja** (odrzucona przez autora 2026-12-17 po wydaniu 0.4.0; nowe sceny i tła też odłożone). Najpierw ocena pracy: osobny tor z 4 padami i stopą, charty perkusji (.chart `[ExpertDrums]`, .mid PART DRUMS, cymbale pro), klawiatura/pad i perkusje elektroniczne (Web MIDI). Decyzja autora po ocenie.

## Plan 0.5: rozgrywka (autor 2026-12-17)

Po wydaniu 0.4.0 autor skupia się na rozgrywce. Bez perkusji, bez nowych scen, bez trybów „bitwa” i „wyzwanie dnia”. Każdy krok to osobna wersja 0.4.x, na końcu wydanie 0.5.0 po pytaniu autora. Zasada ogólna: gra zbiera jak najwięcej danych o każdej rozgrywce, a /stats je pokazuje (autor: „dużo zbierania informacji o wszystkim podczas gry i eksponowanie tego w stats”).

1. **Pasek publiczności i przegrana** (zrobione w 0.4.1: `CrowdMeter` w `src/game/crowdMeter.ts`, start 70%, pudło −3,5%, overstrum −2%, trafienie +2–3%; gwizdów jako dźwięku nie ma, scena przy czerwonym pasku stoi)**.** Pasek przy torze rośnie przy trafieniach i spada przy pudłach; scena reaguje (przy niskim stanie gwizdy, publiczność stoi). Pasek przy zerze = przegrana: utwór staje, ekran PRZEGRANA (JESZCZE RAZ / ĆWICZ TEN FRAGMENT / WYJDŹ). **Przegrana domyślnie włączona**, ale wyrozumiała: kilka pudeł z rzędu nie może kończyć utworu, przegrywa się dopiero przy dłuższej słabej grze. Przełącznik **na wierzchu**, jak tryb strumu: wiersz PRZEGRANA w okienku „Kto gra?”, pamiętany w profilu gracza; w lobby gry wieloosobowej ustawienie dla całej gry (obok rywalizacja / kooperacja). Kooperacja: gracz z pustym paskiem ma szary tor, drużyna przegrywa dopiero, gdy odpadną wszyscy, a włączenie Ultra przez innego gracza go wskrzesza. Rywalizacja: przegrany odpada, utwór gra dalej dla reszty. Ćwiczenia nigdy nie kończą się przegraną.
2. **Modyfikatory i osobne tabele** (część A zrobiona w 0.4.21: modyfikatory w grze, wiersz w „Kto gra?” i w lobby (tempo w lobby dla całej gry), lustro jako ustawienie gracza, zestaw zapisany przy wyniku; część B zrobiona w 0.4.22: osobne tabele w grze, na wynikach, w wyborze utworu, w najlepszych wynikach i na /stats; kooperacja bez podziału)**.** Wiersz MODYFIKATORY w okienku „Kto gra?” (lista do zaznaczania, skrót w wierszu) i na karcie gracza w lobby; zaznaczenie pamiętane w profilu gracza, bez wchodzenia w ustawienia. Modyfikatory: **Precyzja** (węższe okna), **Nagła śmierć** (jedno pudło kończy), **Tempo utworu** 110 / 125 / 150% (bez zmiany wysokości dźwięku), **Wszystko strumem** (HOPO i tapy trzeba strumować). Bez ukrytych i nagłych nut (autor: niefajne). Każdy zestaw modyfikatorów ma osobne wyniki i statystyki. **Tryb bez strumu (gamepad mode) też ma osobne tabele** od trybu ze strumem (autor: daje wyraźną przewagę; dziś wyniki są mieszane, zostaje ikonka); gamepad mode zostaje domyślny dla nowych graczy na klawiaturze. **Lustro** (tor odwrócony) to nie modyfikator, tylko opcja profilu gracza, wyniki w zwykłych tabelach (nie daje przewagi). W pauzie bez dodatkowych informacji.
3. **Analiza po utworze i mądrzejsze ćwiczenia** (zrobione w 0.4.24: zakładka ANALIZA z propozycją kalibracji, analiza przy każdym wyniku na serwerze, w szczegółach wyniku na /stats i w grze, TEMPO ROŚNIE w ćwiczeniach o +5% / +10% do 100%)**.** Zakładka ANALIZA na wynikach: za wcześnie / za późno (rozkład, średnia w ms), pudła na progach, rodzaje nut (pojedyncze, akordy, HOPO, tapy, sustainy), propozycja poprawki kalibracji z przyciskiem. Wszystkie szczegóły rozgrywki zapisywane na serwerze; na /stats kliknięcie w zapis gry pokazuje **absolutnie wszystko** (analiza, sekcje, modyfikatory, urządzenie). Ćwiczenia: tempo rośnie samo po czystym przejściu sekcji.
4. **Pojedynek z duchem.** Zapis przebiegu wyniku w czasie przy każdym rekordzie. Rywal do wyboru w „Kto gra?”: brak, mój rekord, rekord serwera (dla wybranej partii i poziomu), wybrany gracz; im więcej opcji, tym lepiej. Różnica na żywo przy wyniku, rozstrzygnięcie na ekranie wyników. Duch zawsze z tymi samymi modyfikatorami i trybem strumu. **Zrobione w 0.4.27** (przebieg zapisuje się od tej wersji, więc starsze wyniki nie mają duchów; tylko solo, bez ćwiczeń).
5. **Setlisty i maraton** w grze solo i wieloosobowej: dodawanie utworów w wyborze utworu, gotowe losowe zestawy (np. z ulubionych), przerwa z odliczaniem między utworami, podsumowanie zestawu, zapisane setlisty w profilu z własną tabelą wyników łącznych. **Część A zrobiona w 0.4.30** (solo: ekran SETLISTA z przycisku w panelu utworu, losowe z ulubionych / z biblioteki, przerwa 5–30 s lub bez, pominięcie przegranego utworu, podsumowanie); **Część B zrobiona w 0.4.32** (zapis w profilu, wczytanie swojej albo cudzej rozegranej setlisty, tabela każdej setlisty na tryb i modyfikatory, wszystkie przebiegi na /stats w zakładce Setlisty); **0.4.33**: własne nazwy, publiczne / prywatne, zapis na serwerze, przeglądarka WCZYTAJ (MOJE / WSZYSTKIE, szukanie, autor), zmiana partii i przesuwanie utworów w setliście. **0.4.41**: setlisty w grze wieloosobowej (lobby, każdy swoją partią, wyniki i podsumowanie z sumami graczy, przebieg każdego gracza z profilem w bazie). Krok zrobiony.
6. **Poziom gracza i osiągnięcia** (zrobione w 0.4.43: doświadczenie i poziomy do 99, 20 osiągnięć liczonych wstecz z zapisanych wyników, złote dymki w grze, poziom przy nickach w menu, strona gracza na /stats)**.** Poziom z doświadczenia jak w Diablo (punkty za ukończone utwory, rosnące progi kolejnych poziomów, nie „1 utwór = 1 poziom”), liczony wstecz dla istniejących profili z zapisanych wyników. Osiągnięcia ogólne, niezależne od poziomu trudności: 100% celności, pełne combo, wszystkie frazy Ultra, bezbłędna solówka, liczba rozegranych utworów, godziny gry, pokonany duch, ukończona setlista, utwór z Nagłą śmiercią, utwór w tempie 125%, osiągnięcia za poziom gracza. **Bez** osiągnięć za dni z rzędu (zmuszają do wchodzenia) i za kooperację (nie każdy gra z kimś). Dymek w grze przy zdobyciu. /stats: profile z poziomem; strona profilu z ostatnio granymi, wszystkimi wynikami i rekordami, osiągnięciami.
7. **Kampania** na wzór kariery z Guitar Hero 3 (autor 2026-12-17): 8 etapów po 5 utworów z biblioteki od najłatwiejszych do najtrudniejszych, próg 12 gwiazdek albo przejście wszystkich 5, przegrana zawsze włączona, Ultcoiny (płaci tylko poprawa gwiazdek), historyjki, sponsorzy i zdarzenia między etapami zamiast bisów, opcjonalny rywal-duch, wiele zapisanych kampanii na profil na serwerze. Pełny plan: `docs/kampania.md`.

## Chart Forge: zakładka TRUDNOŚĆ (plan, autor 2026-12-18; zrobione w Chart Forge 1.1.0)

Chart Forge (`forge/`, osobny program obok gry, dziś generuje brakujące poziomy) dostaje drugą zakładkę: uzupełnianie trudności utworu w plikach biblioteki.

- **Co liczy**: trudność każdego instrumentu tą samą oceną co gra od 0.4.48 (`chartRating` i `ratingLevel` w `src/game/difficulty.ts`: gęstość nut, akordy, HOPO i tapy, skala 0–6 jak w Clone Hero). Liczona z najtrudniejszej prawdziwej partii instrumentu (poziomy wygenerowane się nie liczą). Wspólny kod z grą, więc po zapisie oba paski trudności w wyborze utworu pokazują to samo.
- **Co zapisuje**: pola `diff_guitar`, `diff_bass`, `diff_rhythm`, `diff_keys` dla instrumentów, które utwór ma (`diff_band` jako średnia, jeśli brak). W folderze: `song.ini` (dopisanie linii w sekcji `[song]`, reszta pliku i kolejność bez zmian; brak pliku = nowy). W `.sng`: metadane w nagłówku, reszta pliku bajt w bajt (jak podmiana chartu w `sngWrite.ts`).
- **Tryby**:
  - **tylko brakujące** (domyślnie): pola, których w pliku nie ma albo mają -1;
  - **zastąp oceną gry** (opcja, tylko na życzenie): nadpisuje także istniejące wartości; przed zapisem podgląd „stara → nowa” dla każdego utworu i instrumentu, z możliwością odznaczenia pojedynczych.
- **Zapis** jak przy poziomach: kopia do nowego folderu / nowego pliku albo podmiana na miejscu z kopią `.bak`, zapis przez plik tymczasowy.
- **Formaty**: wszystko, co Forge już czyta (foldery z `notes.chart` / `notes.mid` i `.sng`); ZIP tylko do odczytu, więc pomijany z notką.
- **Lista**: utwory z brakami na górze, kolumny: instrument, wartość w pliku, ocena gry, różnica; filtr „tylko brakujące / wszystkie / różnica ≥ 2”.
- Testy tylko na kopiach w scratchpadzie; folderu autora program nie zmienia bez jego kliknięcia.

## Chart Forge: zakładka DŁUGOŚĆ (plan, autor 2026-12-18; zrobione w Chart Forge 1.1.0)

Kolejna opcja poprawiania plików w Chart Forge: prawdziwy czas trwania utworu (`song_length`). Gra od 0.4.60 sama liczy długość z nut, gdy wpis jest zły (`songLengthOf` w `src/formats/songPackage.ts`), ale plików nie zmienia; Forge naprawia je na stałe, więc poprawny czas zobaczą też inne programy (Clone Hero).

- **Co liczy**: długość nagrania z plików audio (najdłuższa ścieżka; dla `.ogg` i `.opus` z ostatniej strony pliku, dla `.mp3` i `.wav` z nagłówków, bez dekodowania całości). Gdy audio nie da się odczytać: koniec chartu, jak w grze.
- **Co uznaje za błąd**: brak wpisu albo 0, wpis krótszy niż ostatnia nuta, wpis różny od nagrania o więcej niż 3 s. W bibliotece autora 2026-12-18 siedem takich utworów: My Hero (425 minut), Sk8er Boi, Africa, Forty-Six and 2 (brak), Whole Lotta Love, Mary On A Cross i „…of the Night (Repeating Solo Version)” (za krótka).
- **Co zapisuje**: `song_length` w milisekundach. W folderze: `song.ini` (zmiana albo dopisanie jednej linii, reszta bez zmian); w `.sng`: metadane w nagłówku, reszta pliku bajt w bajt. Wspólny zapis metadanych z zakładką TRUDNOŚĆ.
- **Lista**: błędne na górze, kolumny: w pliku, z nagrania, z nut, różnica; podgląd „stara → nowa” i odznaczanie pojedynczych utworów przed zapisem.
- **Zapis, formaty i testy** jak w zakładce TRUDNOŚĆ (kopia albo podmiana z `.bak`, ZIP pomijany z notką, testy tylko na kopiach).

## Decyzje autora z 2026-12-25

- Launcher obsługuje kilka serwerów, każdy z własnym przyciskiem i własnym „skąd brać grę”. Ustawienia podzielone na zakładki.
- Nowe domyślne zasady trafień mają być jak najbliżej Clone Hero. Dzisiejsze zostają jako „Uproszczony”, z opisem, że to zasady z poprzednich wersji.
- Ocena trafień ma być zgodna z Clone Hero i YARG, żeby gracz tych gier od razu czuł się u nas jak w domu. Dawne okno ±140 ms nie było decyzją autora. Najpierw obsługa większej liczby gitar, potem silnik, wersje 0.6.x. Plan: `docs/plan-0.6.md`.
- W bibliotece mogą być różne wersje tego samego utworu (covery, koncerty, remiksy).

## Decyzje autora z 2026-12-23 (0.5.76–0.5.81)

- **Kampania ze znajomymi:** do czterech graczy. Liczy się wynik właściciela, każdy profil dostaje wypłatę za własny wynik i poziom.
- **Szybka gra:** płaci mniej niż kampania (do 200 UC na ekspercie, drugie tyle za niebieskie gwiazdki), powtórka za połowę.
- **Sklep:** tory i iskry mają dorównać domyślnym, więcej przejść kolorów Ultra, animowane nicki i ozdoby obok nicku, bo na krótkim nicku efektów nie widać.
- **Strona gracza:** podstawowy wygląd za darmo, reszta za UC. Lepiej pokazane osiągnięcia i więcej ich.
- **Kampania:** więcej tekstów, zdarzeń i sponsorów.
- **Scena jest gotowa:** bez nowych modeli i geometrii.
- **Skreślone:** dźwięki i pasek publiczności w sklepie, perkusja, bitwa, wyzwanie dnia, nowe sceny, bar, klient w Godocie, granie bez serwera z dosyłaniem wyników.
- **Odłożone:** Mac i Linux (zapytać po testach), wydajność (przypomnieć przy pytaniu „co dalej”). Dalsze propozycje: `plan-rozwoju.md`.

### Zasady trafień i gitary (autor 2026-12-25, 0.6.7)

- Nowe domyślne zasady **Klasyczne** są jak najbliżej Clone Hero; czego ono nie podaje, bierzemy z YARG Casual. Dostają je wszyscy gracze, a **Uproszczone** (gra sprzed 0.6) można wybrać z powrotem.
- Kampania pyta o zasady na początku i trzyma się ich do końca. Dawne kampanie po staremu. Klasyczne mają się opłacać: kampania płaci w nich ×1,5.
- W grze wieloosobowej jeden zestaw dla wszystkich. Dawnych wyników nie przeliczamy, mają osobne tabele.

### Po testach na gitarze (autor 2026-12-25, 0.6.8)

- Puszczenie jednej nuty trzymanego akordu nie zrywa drugiej. Zły wyższy próg zrywa, jak w Clone Hero.
- Sterowanie, z którym zaczęto utwór, obowiązuje do końca, także gdy pauzę obsłuży się innym sprzętem.
- Najlepsze wyniki pokazują domyślnie wszystkie tabele. Aplikacja pamięta miejsce okna.
- W sklepie można oznaczać ulubione i losować wygląd tylko z nich.

### Zapis klatek i pełny test wydajności (autor 2026-12-25, 0.6.10)

- Gra zapisuje spóźnione klatki każdego utworu, żeby spadki dało się sprawdzić po fakcie.
- Test wydajności gra utwór próbny ze zmianami ujęć, Ultra, gwiazdkami i wszystkim, co może się pojawić w trakcie grania.

### Publiczność z bliska i szerokie ekrany (autor 2026-12-25, 0.6.11)

- Publiczność nie może straszyć z bliska: dłonie mają stawy, pozy są naturalne. Oszczędności dla karty nie mogą być widoczne.
- Ekrany szersze niż 16:9 nie rozciągają sceny na brzegach.
- 0.6.12: pozy publiczności muszą wyglądać naturalnie z boku i z tyłu, bo stamtąd patrzy kamera. W pierwszych rzędach tylko najlepsze modele. Zaokrąglenie obrazu wybiera gracz. W GRAJ pierwsza jest szybka gra solo.
- 0.6.13: zagięcie sceny wybiera się krzywizną monitora (np. 1000R), nie procentami. Ręce publiczności mają być gładkie także w środku sali.
- 0.6.14: obraz nie jest nikomu domyślnie zaginany (większość graczy ma płaskie 16:9). Krzywiznę wybiera sam gracz z wygiętym monitorem.
- Zakres po 0.6.15 (autor 2026-12-25): wszystko z `plan-yarg.md` i `plan-rozwoju.md` w wersjach 0.6.x, bez przerw. Skreślone: zdolności Ultra, tremolo i wielki finał, utwór Megasong. Na sam koniec: launcher na Maca i Linuksa oraz podpisy. Chart Forge zostaje osobnym programem, launcher prowadzi do jego strony.
