# Zasoby zewnętrzne

Spis cudzych plików w repozytorium: skąd są i na jakiej licencji. Licencje sprawdzone na stronach źródłowych 2026-12-09.

## The Underground

[Modele zespołu i wyposażenia](assets/band/README.md) — Michał Kątnik (rideee), Ultra Hero, wykonane w Meshy (płatny plan autora). Statyczne modele, tekstury oraz gotowy zespół w `assets/band/live/` (szkielety, animacje, nagrania ruchu z Meshy, perkusja i głośniki) na CC BY 4.0. Repo nie zawiera animacji Mixamo.

Dawny lokalny kwartet (poza repozytorium, gra go już nie używa). Adaptations include mesh simplification, material and costume changes, rescaling, new rigs, posing and animation. All six models are listed under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).

- [Human](https://sketchfab.com/3d-models/human-5913acb8485d4ef09d0770d8d7d831ba) — doctortex
- [Standing Man](https://sketchfab.com/3d-models/standing-man-8401da7cb2564fc08681836cbeff39bc) — zhuoyi0904
- [38 Singing WSE Girl](https://sketchfab.com/3d-models/38--singing-wse-girl-fc4330b6e7e34474a2288b48a8fd4102) — eventdesignws
- [PRS Guitars SE Mark Holcomb SVN Signature](https://sketchfab.com/3d-models/prs-guitars-se-mark-holcomb-svn-signature-add216322a334a1e8934a3319ce9d154) — Paradax001
- [Bass Guitar](https://sketchfab.com/3d-models/bass-guitar-ee838e724a484bcfaf0d840d6839081e) — Tolu
- [Claire](https://sketchfab.com/3d-models/claire-707c7ab7155f45da951c70734639bc88) — AleksandarStankovic

Opcjonalna paczka testowa z 0.5.11 pozostaje poza repozytorium i standardowym buildem. Autorów i linki do źródeł zawiera lokalny plik `stage/credits.md` dołączany do wariantu testowego. Część wpisów w serwisie Sketchfab wskazuje na pochodzenie z innych gier. Sama deklaracja [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/legalcode.en) nie potwierdza praw publikującego do tych zasobów.

`assets/band/live/crowd-*.glb` — publiczność i tancerki: modele autora z Meshy, a w `shirt` i `plaid` także ubranie i dłonie oraz w `tank` i `wavy` ciało i ubranie z dwóch postaci zrobionych w MakeHuman, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/): [Human Model](https://sketchfab.com/3d-models/human-model-0ed1e0e984af44deb198033db1a2afbd) — jdvallejo, [walking and dancing woman](https://sketchfab.com/3d-models/walking-and-dancing-woman-87fcc917c1c049acac1e449fcad4dc9e) — Jamesaalam (bez animacji z tego pliku). Zmiany: użyte części, skala, mniej trójkątów, nowe tekstury, szkielet i ruchy.

`assets/stage/posters.webp` — plakaty zespołu, Michał Kątnik (rideee), zrobione z modeli zespołu przez `tools/posters.html`, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) jak modele.

`assets/stage/female.glb` i `assets/stage/male.glb` — adaptacje Superhero Female i Male z [Universal Base Characters](https://quaternius.com/packs/universalbasecharacters.html), Quaternius, [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/). [Kopia źródłowych glTF Standard](https://github.com/olccamy/CanvasPro/tree/master/assets/characters/quaternius/universal-base). Licencja sprawdzona 2026-12-19. Skrypt `tools/venue.py` łączy elementy postaci, dodaje kolorystykę strojów i eksportuje szkielety z geometrią. Gra dodaje fryzury, instrumenty i pozy.

## Muzyka

| Plik | Utwór | Autor | Źródło | Licencja |
|---|---|---|---|---|
| `assets/songs/megasong/song.mp3` | Megasong | Emma_MA | https://opengameart.org/content/megasong | CC0 1.0 |
| `assets/songs/rock-theme-song/song.wav` | Rock Theme Song | Umplix | https://opengameart.org/content/rock-theme-song | CC0 1.0 |
| `assets/songs/rock-theme-song/source/rock_theme_song.mid` | Rock Theme Song (MIDI) | Umplix | https://opengameart.org/content/rock-theme-song | CC0 1.0 |

CC0 nie wymaga podawania autorów; podajemy ich z grzeczności (również w napisach w grze).

Nazwy plików audio zmienione na układ Clone Hero (`song.*`); zawartość bez zmian.

## Charty (własne, CC BY-SA 4.0)

| Plik | Opis |
|---|---|
| `assets/songs/rock-theme-song/notes.chart`, `song.ini` | Wygenerowane z MIDI autora narzędziem `tools/midi_to_chart.py` (gitara i bas, 4 poziomy). |

## Czcionki

| Czcionka | Autor | Źródło | Licencja |
|---|---|---|---|
| Barlow Semi Condensed (700, nicki graczy i rangi, 900 Latin na tarczy) | The Barlow Project Authors | paczka npm `@fontsource/barlow-semi-condensed` | SIL Open Font License 1.1 |
| Exo 2 (400, 700; łacina i łacina rozszerzona): menu, HUD | Natanael Gama | paczka npm `@fontsource/exo-2` (Google Fonts) | SIL Open Font License 1.1 |
| VT323 (400): stopka, podpowiedzi | Peter Hull | paczka npm `@fontsource/vt323` (Google Fonts) | SIL Open Font License 1.1 |
| Jersey 10 (400): wynik, mnożnik, liczniki trafień, „ULTRA GOTOWE” w HUD | Sarah Cadigan-Fried | paczka npm `@fontsource/jersey-10` (Google Fonts) | SIL Open Font License 1.1 |
| New Rocker (400): pozycje i tytuły menu, tytuł utworu na ekranie wyników, nagłówki „Jak grać” | Pablo Impallari, Brenda Gallo, Rodrigo Fuenzalida | paczka npm `@fontsource/new-rocker` (Google Fonts) | SIL Open Font License 1.1 |

Czcionki są wkładane do builda przez Vite z `node_modules` (nie ładujemy ich z sieci). Licencja OFL pozwala ją rozpowszechniać z grą, także w grze na GPL.

## Opisy sprzętu

Układy przycisków i raportów gitar w `src/input/knownGuitars.ts` i `hidGuitars.ts` powstały według dokumentacji PlasticBand (TheNathannator, github.com/TheNathannator/PlasticBand). Przeniesione są tylko fakty o sprzęcie, bez kodu.

## Grafika autora projektu (CC BY-SA 4.0, jak własne zasoby)

| Plik | Opis |
|---|---|
| `assets/ui/logo.webp` | Logo ULTRA HERO (pixel art, przezroczyste tło), dostarczone przez autora 2026-12-09; przycięte do treści i zapisane jako WebP (jakość 92, pełna alfa). |
| `electron/icon.png`, `public/icon.png`, `public/favicon.png` | Ikona aplikacji „UH” (okrągła, pixel art), grafika autora 2026-12-09; przycięta i przeskalowana do 512 / 256 / 64 px, przezroczyste tło. Ikona `.exe`, karty przeglądarki i skrótu aplikacji. |
| `assets/ui/cursor-64.png`, `cursor-128.png` | Kursor: gitara autora (2026-12-09), przycięta, wyśrodkowana w kwadracie i zmniejszona (Lanczos) do 64 i 128 px (HiDPI). |
| `assets/ui/frets.webp` | Krążki progów (spoczynek, wciśnięty, trafienie × 5 kolorów), gładki arkusz autora z 2026-12-16 (wcześniej pikselowy z 2026-12-09); tło wycięte, komórki 512×256 (atlas 1536×1280), WebP 92. |
| `assets/ui/notes.webp` | Nuty (zwykła, gwiazdkowa z frazy Ultra × 5 kolorów), gładki arkusz autora z 2026-12-16 (wcześniej pikselowy z 2026-12-09), od 0.3.36 narysowany pod kątem kamery gry (~30°); komórki 384×224, WebP 92. |
| `assets/ui/notes-tap.webp` | Nuty TAP z czarnym środkiem (zwykła, gwiazdkowa), arkusz autora z 2026-12-16; układ jak `notes.webp`. |
| `assets/ui/notes-hopo.webp` | Nuty HOPO, jaśniejsze (zwykła, gwiazdkowa), arkusz autora z 2026-12-16; układ jak `notes.webp`. |
| `assets/stage/club/*.webp`, `assets/stage/club/crowd/*` | Scena KLUB (0.4): tło 32:9 `stage.webp` (Gemini, powiększone ×4 w Upscayl, model digital-art; składane przez `tools/club_assets.py`), muzycy `guitar`/`vocal`/`bass`/`drums` (arkusze 8×5 klatek) i 20 osób publiczności `crowd/p01–p20.webp` (8×4 klatki) + `crowd.json`. Grafiki autora z 2026-12-16: postacie wygenerowane w Gemini według promptów projektu, animowane lokalnie w Wan 2.2 (ComfyUI, pierwsza = ostatnia klatka, więc pętla się domyka), wycięte z zielonego tła i złożone przez `tools/wan_band.py`. CC BY-SA 4.0. |
| `assets/ui/tails.webp` | Ogony sustainów (zwykły, trzymany, trzymany z whammy × 5 kolorów), z arkusza autora; trapez wyprostowany do pasa, krawędzie wygładzone, kafel odbity w pionie, żeby się zapętlał. |
| `assets/ui/pause.webp` | Grafika „PAUZA” z gitarami (pixel art autora z 2026-12-09); czarne tło usunięte, poświata zamieniona na przezroczystość, 720 px szerokości. |
| `assets/ui/fail.webp` | Ikona ekranu PRZEGRANA: połamana gitara i pałka w pękniętej tarczy (pixel art autora z 2026-12-17), przycięta do treści, 256 px. |
| `assets/ui/star-gold.webp`, `star-grey.webp`, `star-white.webp` | Gwiazdki złota, szara i jasna do barwienia kolorem Ultra: rendery w Blenderze modelu 3D autora z Meshy (płatny plan, 2026-12-23), 128×128. |
| `assets/ui/songselect.webp` | Napis „WYBÓR UTWORU” z gitarami (pixel art autora z 2026-12-09), tło usunięte, 720 px. |
| `assets/ui/pause-en.webp`, `assets/ui/songselect-en.webp` | Angielskie napisy PAUSE i SONG SELECT, grafiki autora 2026-12-09; wycięte tło, przeskalowane do 720 px. |
| `assets/ui/highscores.webp`, `assets/ui/highscores-en.webp` | Napisy NAJLEPSZE WYNIKI i HIGH SCORES, grafiki autora 2026-12-09; przycięte, przeskalowane do 720 px. |
| `assets/ui/results/*.webp` | Ramka okien, belka tytułu i puchary ekranu wyników, wycięte z makiety autora 2026-12-11 (tło usunięte, środek ramki pusty). |
| `assets/ui/origin-builtin.webp`, `origin-metronome.webp`, `origin-stored.webp`, `origin-linked.webp` | Ikony pochodzenia utworu, grafiki autora 2026-12-09; przycięte do 96×96. |
