# Grafiki do podmiany

## Od 0.5.56: cały zespół w repo

Każdy build bierze zespół z `assets/band/live/*.glb` (rockstar, guitarist, drummer, kit, singer, singer2, amp). Nie ma już osobnej wersji z prywatną paczką ani skryptów do Mixamo. Opisy oznaczone „historyczne” poniżej dotyczą usuniętych skryptów, są w historii git.

- Wokalista: `tools/frontman.py`, wokalistka: `tools/vocalist.py`, wspólny kod `tools/singer.py` i `tools/performer.py`. Ruch z eksportu Meshy: `tools/meshy_motion.py`. Style obojga (bity klipów, tańce spokojne, żywe i wolne) w `src/scene/vocalPerformer.ts`.
- Ruchome lampy: `tools/moving_head.py <plik z Meshy>`; ustawienie w `fixtures` w `underground.ts` i `PLACES` w `hallLamps.ts`. Odsłuch, barierka i kinkiet: `tools/amp.py`, ustawienie przez `many()` w `underground.ts`.
- Głośniki: `tools/amp.py <plik z Meshy>`; ustawienie w `stacks` w `underground.ts`.
- Zestaw perkusyjny: `kit.glb` to skompresowany `assets/band/kit.gltf`.
- Kompresja wszystkich: polecenie `@gltf-transform/cli` z opisu 0.5.42, przy modelach bez animacji tak samo.
- Sala klubu: `src/scene/clubHall.ts` (sama geometria z kodu, światła malowane).
- Ekran z czasem do końca, tytułem, wykonawcą i słupkami: `src/scene/stageScreen.ts`. Zegar na ścianie: `src/scene/wallClock.ts` (cyfry) i `clock.glb` (obudowa).
- Publiczność i tancerki (`crowd-*.glb`): `tools/people.py <folder źródeł> <nazwa> <osoba.blend>` składa osobę i jej teksturę, `tools/audience.py <nazwa> <osoba.blend> <surowy.glb> <podgląd.blend>` dodaje szkielet i ruchy. Nowa osoba: przepis w `PEOPLE` i `MASKS`, stawy w `BODIES`, wpis w `MODELS` w `crowdPlan.ts` z jasnościami wypisanymi przez `people.py` (`SHADES`) i nazwą twarzy (`face`). Tańce z klipów wokalistów przez `tools/clip_motion.py` → `hall-motion.npz`. Miejsca w `src/scene/crowdPlan.ts`, rysowanie w `src/scene/crowd.ts`. Kompresja jak u zespołu, z `--simplify false --texture-size 2048`. Blender potrafi się wywrócić przy podglądach w EEVEE (sterownik karty), wtedy Cycles na procesorze.
- Zegar: `tools/amp.py`, potem `--simplify-ratio .25 --simplify-error .002`.
- Plakaty `assets/stage/posters.webp` (cztery obok siebie, każdy 2:3): `tools/posters.html` w `npm run dev`.

## Od 0.5.37 (historyczne)

Przy unoszeniu rąk wokalistki sprawdzaj obie pachy z boku na kontrastowym tle. Zachowaj wszystkie 160 000 ścian. Wygładzaj wagi po sąsiedztwie siatki zamiast wycinać rozciągnięte trójkąty.

## Od 0.5.36 (historyczne)

Bustier w układzie modelu o wysokości 1,902 ma osie kolan w (±0,128, −0,344, −0,007). Przy zmianie aktualizuj macierze pozycji spoczynkowej, wagi i ścieżki translacji, następnie przelicz obroty obu nóg z zachowaniem pozycji i orientacji stóp. Kontrola w dance7 przy 8,72 s i dance17 przy 5,76 s.

## Od 0.5.35 (historyczne)

Modele lokalne korzystają z Meshopt i WebP. Dla obu nowych postaci zachowaj materiały VocalistBustier i GothicBassist. Kolor 4K, normalne i ORM 2K. Przy podmianie siatki oddziel włosy i ubranie od wag ramion. Sprawdzaj dance11 przy 1,68 s i dance9 przy 1,76 s. Publiczne modele eksportuj tylko z atrybutami pozycji, normalnych, UV i indeksami. Usuń również niepodpięte dane animacji z buforów.

## Od 0.5.34 (historyczne)

Lokalna Bustier ma kolor 8K, normalne 4K i wspólną mapę 2K z AO wypalonym w Blenderze oraz chropowatością i metalicznością z Meshy. Nazwa materiału VocalistBustier pozwala zachować oryginalne ustawienia.

## Od 0.5.33 (historyczne)

The Underground używa pięciu reflektorów i słabszego światła otoczenia. Postaci mają wspólną niemetaliczną bazę materiału. Zachowujemy mapy detali. W underground.ts sprawdzaj kontakt butów z podłogą, obrót wokalisty, odstęp basu od ud i chwyt pałeczek także w przejściach między klipami.

## Od 0.5.32 (historyczne)

soften_shoulders wygładza wpływy ramion na klatkę piersiową w konwerterze Meshy. Wokalistka ma jeden łańcuch Index na dłoń bez kości kciuka. Przed aktualizacją miksera przywrócić obroty sprzed korekty. Pozycję bioder stosować dopiero po korekcie chwytu. Idle 3 wokalisty odsuwa dłonie od spodni.

## Od 0.5.31 (historyczne)

Idle wokalisty używają T-pose, model A-pose. Dopasowanie w match_rest_pose. Perkusita/Standing Greeting.fbx daje obu postaciom gest wave (5,08 s z wstępem). W automacie pomijamy wstęp i przesuwamy fazę o 0,16 s.

## Od 0.5.30 (historyczne)

Konwerter dodaje *Idle*.fbx z katalogów wokalistów (6 i 4 klipy). Tryb podglądu pozwala wybrać je ręcznie. Podest pomiędzy słupami ma 3 stopnie.

## Od 0.5.29 (historyczne)

Konwerter wokalistów dodaje samodzielne tańce i pomija wstępy Start oraz duplikaty. Obecny zestaw ma 9 tańców wokalisty i 12 wokalistki. W automacie losowa kolejność bez powtórek i zmiana po maksymalnie 8 s, ręcznie pełne klipy. Brak neutralnych animacji czekania.

## Od 0.5.28 (historyczne)

Przy ponownej konwersji wokalistki umieścić w jej folderze także oryginalny ZIP Vocalist z FBX i mapami koloru, metaliczności, chropowatości i normalnych. Eksport samego Mixamo gubi mapy powierzchni. Uchwyt mikrofonu zakotwiczony w dłoni, usta wyznaczają kierunek.

W wolnej kamerze panel steruje każdą postacią osobno. Po wyjściu obowiązuje automatyczny dobór animacji. Instrumenty czekają na dźwięk, wokaliści do pierwszej wykrytej frazy, potem oboje tańczą podczas przerw. Bez żadnych wskazówek wokalu pozostają w pozycji oczekiwania. Na ścieżce vocals decyzja o obsadzie zapada raz na podstawie próbek z całego nagrania. vocal_gender ma pierwszeństwo. To nadal przybliżenie i nie wykrywa zmian osoby w duetach.

## Od 0.5.27 (historyczne)

Uruchom Blender z opcjami `--background --factory-startup --disable-autoexec --python-exit-code 1 --python tools/meshy_vocals.py -- "<folder Meshy>"`. Wymagane podfoldery Wokalista i Wokalistka z animowanymi FBX oraz archiwum Wireless_Mic w pierwszym z nich. Skrypt tworzy singer.glb, singer2.glb i mic.glb w local/meshy do npm run build:stage. Wokalista ma pięć ujęć śpiewu, wokalistka sześć. Każde ma cztery tańce. Wolna kamera pokazuje na zmianę solowe role, taniec i duet. Nie nagrywać filmów bez prośby autora.

W grze źródłem czasu jest osobna ścieżka vocals, następnie PART VOCALS (nuty MIDI 36–84), następnie linie karaoke. Przy braku danych oboje tańczą. Opcjonalne vocal_gender w song.ini lub metadanych SNG przyjmuje male, female, duet albo both. Bez tego ustawienia działa przybliżony wybór według wysokości wokalu lub nut, przy samym tekście naprzemiennie według fragmentów. To nie jest identyfikacja osoby ani synchronizacja ust z fonemami.

## Od 0.5.46: wokalistka bez Mixamo

`tools/vocalist.py` bierze modele singer2 i mic, `singer2-rig.npz` oraz nagrany ruch `singer2-motion.npz` (z FBX z Meshy robi go `tools/meshy_motion.py`), wynik po kompresji (jak u basistki) to `assets/band/live/singer2.glb`. Szkielet, wagi i kroki: `tools/performer.py`. Podgląd kadrów: `tools/bassist_preview.py`. Wokalista tak samo, z `tools/frontman.py`.

## Od 0.5.43: gitarzysta bez Mixamo

Tak samo jak basistka (niżej), tylko `tools/guitarist.py`, modele guitarist i explorer, `guitarist-rig.npz` i wynik `assets/band/live/guitarist.glb`. Wspólny kod obojga: `tools/string_player.py`. Liczba bitów klipów: `GUITAR_BEATS`. Opis z `meshy_bass.py --lead` niżej jest historyczny.

## Od 0.5.42: basistka bez Mixamo

`tools/bassist.py` bierze modele rockstar i instrument z assets/band oraz stawy i wagi z `assets/band/live/bassist-rig.npz` (rig Meshy autora, bez animacji). Kompresja jak u perkusisty, ale z teksturami 4096:

```
blender --background --factory-startup --disable-autoexec --python-exit-code 1 --python tools/bassist.py -- bassist-raw.glb preview.blend
npx @gltf-transform/cli@4.5.1 optimize bassist-raw.glb assets/band/live/rockstar.glb --compress meshopt --texture-compress webp --texture-size 4096 --simplify false --join false --flatten false --palette false --instance false
```

Skrypt wypisuje odległość opuszków od strun, zgięcie nadgarstków i zapas długości rąk i nóg. Kadry: `tools/bassist_preview.py`. Po zmianie liczby bitów poprawić `BASS_BEATS` w `src/scene/beatPerformer.ts`.

## Od 0.5.40: perkusista bez Mixamo

`tools/drummer.py` liczy szkielet, wagi, chwyt i klipy z modeli w assets/band. Wynik trzeba skompresować:

```
blender --background --factory-startup --disable-autoexec --python-exit-code 1 --python tools/drummer.py -- drummer-raw.glb preview.blend
npx @gltf-transform/cli@4.5.1 optimize drummer-raw.glb assets/band/live/drummer.glb --compress meshopt --texture-compress webp --texture-size 2048 --simplify false --join false --flatten false --palette false --instance false
```

Skrypt wypisuje błąd każdego uderzenia, zgięcie nadgarstka i odległość pałeczek od rąk. Kadry kontrolne: `tools/drummer_preview.py`. Rytmy zmienia się w `GROOVES` (uderzenia w bitach). Po zmianie liczby bitów poprawić `GROOVE_BEATS` w `src/scene/beatPerformer.ts`. Stary `tools/meshy_drums.py` opisuje dawną wersję.

## Od 0.5.26 (historyczne)

Gitarzysta wymaga ośmiu Guitar Playing*.fbx oraz archiwów Male_Rocker i Red_Explorer (OBJ). Uruchom Blender z opcjami `--background --factory-startup --disable-autoexec --python-exit-code 1 --python tools/meshy_bass.py -- "<folder gitarzysty>" --lead`, potem npm run build:stage. W local/meshy powstaną guitarist.glb i explorer.glb. Para jest opcjonalna. Pozycja gitary wynika z położenia bioder, kierunku barków i ruchu rąk. Szkielet ma osobne kości palców. Wspólne funkcje dla obu gitar to teraz addStringPlayer i stringArm.

## Od 0.5.24 (historyczne)

Po przygotowaniu basistki można dodać perkusistę. Uruchom Blender z opcjami `--background --factory-startup --disable-autoexec --python-exit-code 1 --python tools/meshy_drums.py -- "<folder perkusisty>"`. Wejście to sześć Playing Drums*.fbx z osadzoną postacią oraz ZIP Rock_Drum_Kit i Wooden_Drumstick z FBX i teksturami. Skrypt tworzy drummer.glb, kit.glb i stick.glb w local/meshy. Po konwersji uruchom npm run build:stage. Wariant z samą basistką wymaga braku wszystkich trzech plików perkusji.

W addDrummer pałeczka ma czubek w kierunku +X. Punkty uderzeń dotyczą tego konkretnego werbla i hi-hatu. Po zmianie skali sprawdzić chwyt z góry i wysokość końcówek z boku.

## Od 0.5.21 (historyczne)

Bas Meshy ma oś Y wzdłuż gryfu i Z ku strunom. Pozycja barku steruje pochyleniem korpusu. Przy zmianie instrumentu ponownie dostroić położenie dłoni i kierunki zginania palców w bassArm. Szkielet ma wspólny łańcuch dla czterech palców i oddzielny kciuk. Sprawdzić również pionowy chwyt i przejścia.

## Od 0.5.20 (historyczne)

Z katalogu repo uruchom Blender z opcjami `--background --factory-startup --disable-autoexec --python-exit-code 1 --python tools/meshy_bass.py -- "<folder basistki>"`. Folder ma zawierać dziewięć animowanych FBX Guitar Playing oraz archiwa Meshy Rockstar FBX i Bass ZIP. Kolejność nazw plików ustala numery klipów. Skrypt tworzy local/meshy/rockstar.glb i instrument.glb. Następnie npm run build:stage. W zwykłym buildzie klub pozostaje pusty. Poprzednie składy poniżej są archiwalne.

## Od 0.5.17 (historyczne)

Lokalna wokalistka ma asymetrię wpisaną w siatkę. Od 0.5.19 przy ładowaniu obliczane są trzy pozy w środkowej połowie zakresu. Brzuch obraca się wraz z pasem. singerLeg wylicza ugięcie z długości uda i podudzia dla każdej pozy. Sprawdzać z przodu i z boku. Porównywać przy pełnej energii z jednej kamery na bitach 3, 4 i 5 w tempie 120 BPM. Nie wymaga ponownego eksportu GLB.

## Od 0.5.15 (historyczne)

Claire używa szkieletu CC, map krycia włosów i kości palców. W 38 Singing WSE Girl mikrofon ma wagi dłoni bone_palm_r. Po zmianie źródła sprawdzić w zbliżeniu oba końce mikrofonu. Nie stosować dawnej deformacji ust.

## Od 0.5.14 (historyczne)

Wspólne pozycje kwartetu `bandMarks` w venueCamera.ts. Rola instrumentu pozostaje stała mimo zamiany stron. Zmiana wag ramienia basistki wymaga ponownego wygenerowania rhythm.glb skryptem tools/quartet.py. Przy zmianie modelu należy ponownie wyznaczyć granice ramion i współrzędne ust w pozycji spoczynkowej. Wokalistka ma przybliżony ruch ust sterowany energią i rytmem. Próba MPFB była oddzielna od gry. Podstawowe zasoby MPFB są CC0, dodatki oceniać oddzielnie.

## Od 0.5.13 (historyczne)

Lokalny kwartet ma pierwszeństwo przed dawnym pakietem. Źródła z ASSETS.md rozpakuj wraz z wewnętrznymi ZIP do podfolderów `local/quartet-source/` — `lead` Standing Man FBX, `drums` Human FBX, `claire` Claire FBX, `wse38` 38 Singing WSE Girl OBJ, `prs` PRS FBX, `bass` Tolu FBX. W każdym pozostaw jeden model i jego tekstury. Z katalogu repo uruchom Blender 5.3 w tle z opcjami `--background --factory-startup --disable-autoexec --python-exit-code 1 --python tools/quartet.py`, następnie `npm run build:stage`. Wyniki w `local/quartet` oraz źródła są ignorowane przez Git. Koszulki i tatuaże nakłada gra. Mikrofon i ręce wokalistki stanowią część jednej siatki.

## Od 0.5.12

W The Underground cel zbliżenia leży w bocznej ćwiartce kadru. Położenie tancerek i kamera korzystają ze wspólnego punktu `dancerMark`. Pałeczki są dziećmi kości dłoni, wzdłuż lokalnej osi Z. Sprawdzaj chwyt w fazie podniesienia i opuszczenia, kadry z torem oraz start na zimnym cache.

## Od 0.5.11 (historyczne)

`npm run build:stage` tworzy w `dist` wariant do testów z prywatną paczką w ignorowanym `local/stage/`. Wymagane są `lead.glb` i `rhythm.glb` ze szkieletem `bone_pelvis` oraz stawami wymienionymi w `stageBones`. Dodatkowe role to `drums`, `singer`, `dance`, `dance2`, `photo`, `fan`, `fan2`, `fan3`, `marauder` i `flying` z rozszerzeniem GLB. Fotografka to statyczna siatka po konwersji z OBJ, z animowanym obrotem i błyskiem aparatu. Obok modeli trzymamy `credits.md`. Zwykłe `npm run build` przywraca wersję bez paczki. Same pliki modeli nie przechodzą z repozytorium na inny komputer.

## Od 0.5.10

The Underground ma animowane gesty publiczności, ruchy dłoni dopasowane do gitar, poprawione stroje, gładsze obręcze głośników i wygładzanie krawędzi sceny. Litery ocen na tarczy mają metaliczny relief.

## Od 0.5.9

Tarcza wyniku używa prostej odmiany Barlow Semi Condensed Black. Wyszukiwanie, wykresy i szczegóły wyniku mają spójną granatowo-turkusową paletę. Każdy profil zaczyna od The Underground i zapamiętuje własny wybór sceny. We wspólnej grze tło wybiera pierwszy gracz.

## Od 0.5.8

Powiadomienia na żywo pojawiają się pojedynczo, na ekranie wyników w nagłówku. Licznik solówki i odliczanie mają półprzezroczyste tło i trzymają się górnej krawędzi toru.

## Od 0.5.7

Wysunięte progi mają pełne boki w kolorze pasa. Rangi używają prostego Barlow Semi Condensed Bold. Muzycy i publiczność w The Underground korzystają z modeli Quaternius.

## Od 0.5.6

Litery rang na liście utworów, w wynikach i poradniku mają krój Barlow Semi Condensed Black Italic.

## Od 0.5.5

The Underground ma dwóch wyraźnie różnych muzyków, profilowane gitary, zróżnicowaną publiczność z animowanymi gestami oraz szczegółowe kolumny.

## Od 0.5.4

Usunięto stare strzałki i cienie wyboru gracza. Mniejsze oceny trafień pozostają pod paskiem Ultra. Kursor ma białe wypełnienie.

## Od 0.5.3

Kursor gry `assets/ui/arrow.svg` ma 46 × 50 px, z punktem kliknięcia (3, 3). Nicki używają Barlow Semi Condensed 700 z polskimi znakami przez `src/nicks.css`. Kolory i animacje graczy nadal pochodzą ze sklepu.

## Ikony i kampania od 0.5.2

Własne SVG w `src/ui/symbol.ts`, `icons.ts`, `playIcons.ts`, `buttonIcons.ts`. Wymiary domyślne są jawne, a klasa `.px-icon` ma 1 em. Pełny rozmiar rodzica tylko w wyznaczonym polu źródła utworu. Schematy w „Jak grać” to CSS i SVG. Ilustracje fabularne w `src/ui/campaignArt.ts` mają proporcje 4:3 i są generowane z ziarna trasy.

## The Underground od 0.5.1

Własna geometria Three.js, materiały i proceduralna tekstura muru w `src/scene/underground.ts`. Na środku ekran z logo gry, po bokach muzycy i światła. Przy dalszych pracach nad modelami i animacją zachować czytelność toru w 16:9 i 32:9.

## Interfejs od 0.5.0

Grafiki dostarczone przez autora. assets/ui/venue.webp to panorama 32:9, neon.webp to logo, frame.webp jest ramką menu. Ciemny wariant ikony trafia do electron/icon.png, public/icon.png i public/favicon.png. Poniższe starsze plany dotyczą grafiki Legacy.

## Historyczne założenia grafik Legacy

Lista grafik, które gra rysowała kodem (placeholdery z etapu 8), z wymiarami w **pikselach sztuki**.
Gra renderuje obraz 640×360 (16:9) i powiększa go ostrym filtrem; na ekranach 32:9 obraz ma 1280×360, na 4:3 640×480.
Dlatego grafiki rysujemy 1:1 w tych pikselach, bez wygładzania.

## Zasady

- Format PNG, przezroczystość tam, gdzie obiekt nie wypełnia prostokąta. Paleta dowolna (najlepiej ograniczona, spójna z makietami).
- Wymiary poniżej to propozycja; mogą być inne, byle stałe w obrębie jednej grupy (np. wszyscy członkowie zespołu w tej samej klatce).
- Animacje jako arkusz klatek w jednym rzędzie (klatki tej samej szerokości, od lewej).
- Licencja własnych grafik: CC BY-SA 4.0. Cudze tylko z wpisem w `ASSETS.md`.
- Pliki wrzucamy do `assets/art/<grupa>/`. Podmiana w kodzie jest po mojej stronie.

## 1. Scena (tło rozgrywki i menu)

| Plik | Wymiary | Klatki | Co to jest | Dziś w kodzie |
|---|---|---|---|---|
| `stage/back.png` | 1280×240 | 1 | Tylna ściana sceny z kratownicą górną; środek 640 px to kadr 16:9, boki widać tylko na ultrawide | ciemny prostopadłościan + linie |
| `stage/deck.png` | 1280×48 | 1 | Przód podestu sceny (krawędź z neonem) | pudełko + fioletowa listwa |
| `stage/truss.png` | 24×200 | 1 | Pionowa wieża kratownicy (powtarzana co ~90 px) | linie |
| `stage/speakers.png` | 40×96 | 1 | Kolumna głośników (3 skrzynie) | pudełka + koła |
| `stage/lamp.png` | 16×12 | 2 | Reflektor na belce: zgaszony i zapalony | kostka świecąca |
| `stage/beam.png` | 64×256 | 1 | Snop światła (biały, gradient do przezroczystości; kolor nadaje gra) | stożek addytywny |
| `stage/riser.png` | 96×40 | 1 | Podest perkusji | pudełko |

## 2. Zespół

Każda postać w tej samej klatce **48×64** (perkusista 80×64, bo z zestawem). Gra przesuwa i podbija postacie w rytm; klatki mają pokazać ruch rąk i głowy.

| Plik | Klatki | Animacje (kolejno w rzędzie) |
|---|---|---|
| `band/guitar.png` | 12 | stoi (2), gra na ósemki (4), headbang (4), skok w Ultra (2) |
| `band/bass.png` | 10 | stoi (2), gra (4), headbang (4) |
| `band/vocals.png` | 8 | śpiewa przy statywie (4), ręka w górę przy dużym zapale (4) |
| `band/keys.png` | 8 | gra (4), kiwa głową (4) |
| `band/drums.png` | 8 | rytm (4), uderzenie w talerze (4) |

## 3. Publiczność

Postacie widziane od tyłu, sylwetki z kolorowymi koszulkami. Gra rozstawia około 470 osób w 5 rzędach, więc warianty powtarzają się, a kolory koszulek może zmieniać kod.

| Plik | Wymiary | Klatki | Co to jest |
|---|---|---|---|
| `crowd/people.png` | 24×40 | 6 wariantów × 3 pozy = 18 | stoi, w skoku, ręce w górę (rząd: wariant 1 stoi/skok/ręce, wariant 2…) |
| `crowd/props.png` | 8×8 | 4 | telefon z latarką, zapalniczka, „rogi” z dłoni, szalik (opcjonalnie) |

## 4. Tor i nuty

| Plik | Wymiary | Klatki | Co to jest | Dziś w kodzie |
|---|---|---|---|---|
| `highway/board.png` | 128×256 | 1 | Powtarzalna tekstura toru (powtarza się w głąb) | ciemny prostokąt + linie |
| `highway/note.png` | 24×12 | 5 kolorów × 4 rodzaje = 20 | zwykła, HOPO (jaśniejsza, niższa), tap (ciemna), nuta z frazy Ultra | prostopadłościany |
| `highway/open.png` | 160×10 | 2 | Belka nuty open: zwykła i z frazy Ultra | fioletowa belka |
| `highway/striker.png` | 32×16 | 5 kolorów × 3 stany = 15 | krążek: spoczynek, wciśnięty, rozbłysk trafienia | pierścień + dysk |
| `highway/tail.png` | 8×32 | 5 kolorów × 2 = 10 | ogon sustainu (powtarzalny w pionie): trzymany i upuszczony | pasek |
| `highway/hit.png` | 32×32 | 4 | Rozbłysk trafienia nad krążkiem | sam rozbłysk krążka + iskry |

Kolory progów: zielony, czerwony, żółty, niebieski, pomarańczowy. Tryb dla daltonistów zmienia odcienie. Jeśli grafiki mają być kolorowane przez kod, wystarczy wersja w odcieniach szarości.

## 5. Efekty

| Plik | Wymiary | Klatki | Co to jest |
|---|---|---|---|
| `fx/spark.png` | 3×3 | 2 | iskra trafienia (dziś piksel 2×2) |
| `fx/confetti.png` | 4×4 | 6 | kawałki konfetti w różnych obrotach (dziś piksel 2×2 z „mruganiem”) |
| `fx/smoke.png` | 64×64 | 1 | kłąb dymu, biały na przezroczystym (kolor z świateł nadaje gra) |
| `fx/ultra.png` | 128×64 | 4 | napis/rozbłysk przy włączeniu Ultra (opcjonalnie) |

## 6. Interfejs

| Plik | Wymiary | Co to jest | Dziś |
|---|---|---|---|
| `ui/logo.webp` | 1237×728 | logo ULTRA HERO (gitary, błyskawice) | **gotowe**: grafika autora (2026-12-09) |
| `ui/frame.png` | 24×24 (9-slice, rogi 8×8) | ramka okien menu | ramka CSS |
| `ui/panel.png` | 24×24 (9-slice) | panel szczegółów / wyników | ramka CSS |
| `ui/row.png` | 24×22 (9-slice) | wiersz listy utworów: zwykły i zaznaczony (2 klatki) | gradient CSS |
| `ui/origin.png` | 32×32 × 4 | ikony pochodzenia utworu: metronom (test), kostka (wbudowany), dyskietka (zapisany), teczka (folder). **Autor chce tu wyższą jakość i rozdzielczość niż obecne 8×8.** | SVG 8×8 z kodu |
| `ui/buttons.png` | 12×12 × 12 | przyciski w podpowiedziach: A, B, X, Y, krzyżak ↑↓←→, Start, Enter, Backspace, Tab, Del | znaki Ⓐ Ⓑ i nazwy klawiszy |
| `ui/ranks.png` | 96×96 × 5 | litery rang S A B C D na ekran wyników | tekst CSS |
| `ui/stars.png` | 12×12 × 2 | gwiazdka pełna i pusta | znaki ★ ☆ |
| `ui/ultra-bar.png` | 140×10 × 2 | pasek Ultra: pusty i pełny | CSS |
| `ui/art-empty.png` | 84×84 | okładka zastępcza dla utworów bez okładki | paski CSS |
| `ui/results-hero.png` | 64×96 | postać z gitarą na ekranie wyników (z makiety) | brak |
| `ui/font.png` | 6×10 na znak | czcionka pikselowa z polskimi znakami (ąćęłńóśźż ĄĆĘŁŃÓŚŹŻ), cyframi i interpunkcją | systemowa monospace |

## Propozycja kolejności

1. **Tor i nuty** (sekcja 4): na nie gracz patrzy cały czas.
2. **Interfejs**: logo, ramki, czcionka, ikony pochodzenia.
3. **Zespół i publiczność**: najwięcej pracy, ale daje klimat makiet.
4. **Scena i efekty**.

Kolejność wybiera autor.
