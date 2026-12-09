# Ultra Hero — dokument projektowy

Status: **planowanie** (nic jeszcze nie budujemy). Punkty oznaczone **(P)** to propozycje Claude, nie decyzje autora.

## Założenia podane przez autora (2026-12-09)

- Gra muzyczna, rytmiczna, w stylu gier z gitarą i spadającymi nutami na torze („highway”).
- Pixel art, ale w wysokiej rozdzielczości, pod współczesne monitory.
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
- **Charty**: format Clone Hero (`song.ini` + `notes.chart` lub `notes.mid` + pliki audio, np. `.ogg`/`.opus`/`.mp3`).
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

Później (0.2+): gitara USB z mapowaniem, multiplayer 2–4 tory, docelowa grafika.

## Otwarte pytania

- Kolejność etapów budowy 0.1 (do ustalenia w planie implementacji).
