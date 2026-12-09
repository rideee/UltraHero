# Ultra Hero — notatki dla Claude

Rozmawiamy z autorem po polsku. Decyzje projektowe: `docs/projekt-gry.md` (czytaj najpierw, aktualizuj po każdym etapie). Zasoby cudze: `ASSETS.md`.

## Status

- Etap 1 (szkielet i skalowanie): gotowy, sprawdzony przez autora (poprawki: kierunek nut, neutralne linie torów).
- Etap 2 (zegar audio i tor): gotowy, autor potwierdził równą synchronizację.
- Etap 3 (wejście, trafienia, kalibracja): gotowy, autor gra w gamepad mode.
- Etap 4 (parser Clone Hero): gotowy, autor sprawdził na swoim utworze („mega dobrze”).
- Etap 5 (pełne mechaniki): gotowy, autor potwierdził („jest dobrze”).
- Etap 6 (import i biblioteka): gotowy (powiązany folder sprawdza autor w swoim Chrome/Edge).
- Etap 7 (ekrany z makiet): gotowy (poprawki autora: Start na padzie, układ pada, podpowiedzi zależne od urządzenia, ikony, pasek przewijania).
- Etap 8 (scena i grafika zastępcza): gotowy, czeka na wybór grafik z `docs/grafiki.md`.
- Etap 9 (szlif 0.1): **w toku** (wydajność i rozdzielczości sprawdzone, sekcje i solówki, SHA-1 w JS); skupiamy się na Chrome/Chromium; testy w Firefoksie i Edge na samym końcu, przed wydaniem 0.1.
- Etap 10 (serwer, Docker, aplikacja Electron): **w toku**, część 1 gotowa (utwory z folderu serwera, Docker z HTTPS, przenośny .exe); część 2: profile nick + PIN i wspólne wyniki.

## Uruchamianie

- Aplikacja: `npm run desktop` (okno Electron), `npm run dist:win` (przenośny .exe w `release/`). Serwer: `npm run build`, `SONGS_DIR=… npm run server`; Docker: `cd docker && docker compose up -d --build`. Test aplikacji bez klikania: uruchomić z `--remote-debugging-port=9333` i czytać stan/zrzuty przez CDP.

- `npm install`, potem `npm run dev` → http://localhost:5173 (nakładka debugowa włączona w trybie dev, F3 przełącza; `?debug=0` / `?debug=1` wymusza).
- `npm test` (Vitest), `npm run typecheck`, `npm run build`.
- Podgląd w aplikacji: konfiguracja `ultrahero-dev` w `F:\AI_Workspace\Claude\.claude\launch.json`.

## Mapa kodu

- `server/server.mjs`: serwer gry (tylko moduły Node): `dist/`, `/api/info` (`mode` home/local, nazwa folderu), `/api/songs` (lista plików utworów), `/api/songs/file?p=` (z Range, bez wychodzenia poza folder). `server/main.mjs` = start w Dockerze (`PORT`, `SONGS_DIR`, `SONGS_NAME` = nazwa folderu w grze). Test: `server/server.test.mjs`.
- `electron/`: aplikacja na komputer. `main.mjs` uruchamia serwer w trybie local na 127.0.0.1 (stały port 47821, bo ustawienia przeglądarki są przypisane do adresu), okno 1280×720, F11 pełny ekran, F12 narzędzia; folder w `config.json` w `userData`. `preload.cjs` daje grze `window.ultraHeroDesktop` (`pickFolder`, `clearFolder`). Ikona `icon.png` z logo. Pakowanie: `npm run dist:win` → `release/` (electron-builder, portable, bez `node_modules`).
- `docker/`: `docker-compose.yml` (gra + Caddy z `tls internal`, `default_sni`, bo przeglądarki nie wysyłają SNI dla adresów IP), `Caddyfile`, `.env.example`; `Dockerfile` w katalogu głównym. `docker/zimaos/`: wersja na serwer domowy (ZimaOS 192.168.1.20, SSH): compose z opisem `x-appstore` w `katalogu aplikacji`, Caddyfile w `/DATA/AppData/ultrahero/`, utwory z `/srv/muzyka` (w UI ZimaOS `/srv/muzyka`, tylko do odczytu). Wdrożenie i aktualizacja: `bash tools/deploy-zima.sh` (buduje obraz lokalnie, przesyła przez SSH, `docker compose up -d`). Gra: https://192.168.1.20:8443, http://192.168.1.20:8080. Folderu z muzyką autora nie zmieniamy (tylko on wrzuca utwory).
- `src/fullscreen.ts`: pełny ekran (pozycja PEŁNY EKRAN w ustawieniach, F11): w aplikacji okno Electron przez most (`getFullscreen`/`setFullscreen`, stan zapamiętany w `config.json`), w przeglądarce Fullscreen API z blokadą Esc (Keyboard Lock; wyjście: przytrzymanie Esc).
- `src/library/server.ts`: wykrywanie serwera (`fetchServerInfo`), pliki utworów z serwera jako `ScanFile`, `desktopBridge`. W `library.ts` przy serwerze folder jest po jego stronie (`scanServer`, pamięć skanu w `kv` `serverScan`); serwer domowy pokazuje „Utwory z serwera”, aplikacja pozwala wybrać/odłączyć folder.

- `src/render/viewport.ts`: czysta matematyka ekranu (skala, rozmiar renderu 640×360…1280×360 / 640×480, pozycja obszaru 16:9, pionowe FOV). Testy obok.
- `src/render/pixelRenderer.ts`: render do bufora w pikselach sztuki i powiększenie shaderem „sharp pixel” (sharp bilinear). Tor gry to osobna **gładka warstwa** (decyzja autora: łączymy style, scena pikselowa, tor czysty jak ramki menu): bufor ×`smoothScale` (do 3) z MSAA 4×, kolor przemnożony przez alfę, nakładany na scenę (`render(draw, drawSmooth)`). Iskry trafień są w tej warstwie, rozmiar ×`smoothScale` (`highway.setPixelScale`).
- `src/render/safeAreaOverlay.ts`: debugowa ramka obszaru 16:9 i przyciemnienie pasów dekoracyjnych.
- `src/scene/stage.ts`: zastępcza scena szeroka na 32:9 (kratownice, głośniki, reflektory, zespół po bokach toru, publiczność z rękami, dym, konfetti). `update(t, dt, {beat, energy, ultra})` co klatkę; `ultraBurst`, `cheer`, `celebrate`.
- `src/scene/particles.ts`: cząstki na `THREE.Points` ze stałą pulą (konfetti, iskry w pikselach renderu; dym miękki).
- `src/scene/highway.ts`: tor z 5 progami, własna kamera na wierzchu sceny; nuty, ogony sustainów i linie taktu liczone z czasu utworu, pule siatek, prędkości `NOTE_SPEEDS`. Krążki z grafik autora (`assets/ui/frets.webp`, `buildFretSprites`/`updateFretSprites`: płaszczyzny zwrócone do kamery; wciśnięty krążek siada w tor, trafienie pokazuje rozbłysk z grafiki, który rośnie i gaśnie, plus iskry; krążki rysowane bez testu głębi, zawsze nad torem). Nuty i ogony też z grafik autora (`assets/ui/notes.webp`, `tails.webp`, `buildNoteSprites`): nuta zwrócona do kamery, gwiazdkowa w frazie Ultra; ogon to kafel zapętlony w pionie (trzymany: błyskawice, z whammy: fala, wzór płynie), nietrzymany półprzezroczysty, oba końce zaokrąglone w shaderze (`roundTailEnds`, wymiary ze skali obiektu, jeden program dla wszystkich ogonów). Nuty spłaszczone z odległością i pochylone wzdłuż swojego toru (`placeFloorSprite`, wyliczenie w `docs/projekt-gry.md`). Nuty z fraz Ultra: nakładka z gwiazdką (`starSprites`) tylko delikatnie się mieni (bez zmiany rozmiaru; autor: pulsowanie rozpraszało). Dla daltonistów i dla nut open zostają kształty rysowane w kodzie. Te kształty cieniowane kolorami wierzchołków (wypukłość: `shadeRing`, `shadeBox`, `shadeAcross`) z miękkimi cieniami (tekstura z gradientu); HOPO jaśniejsze i niższe, tap ciemne, nuty z fraz Ultra błękitne, open fioletowa belka; w Ultra tor niebieski.
- `src/ui/uiLayer.ts`: warstwa HTML w stałych współrzędnych 640×360, przyklejona do obszaru 16:9.
- `src/ui/debugPanel.ts`: tekst debugowy (ekran, render, skala, FPS, stan utworu przez `extra`).
- `src/audio/songClock.ts`: zegar utworu z zegara dźwięku, pauza/wznowienie, płynny czas klatek. Testy obok.
- `src/audio/audioEngine.ts`: AudioContext, `audibleTime()` (getOutputTimestamp, z opóźnieniem wyjścia).
- `src/audio/songPlayer.ts`: odtwarzanie wielu ścieżek (stemów) naraz z rozbiegiem 2 s, głośność ścieżki, pauza, restart, `dispose`.
- `src/audio/metronome.ts`: utwór testowy (klik 120 BPM) i pasujący chart. Testy obok.
- `src/game/chart.ts`: model nut w sekundach (`ChartNote` z `kind` strum/hopo/tap, tor 5 = open, `BeatLine`, Ultra, solówki, sekcje), `lowerBound`.
- `src/formats/`: Clone Hero. `model.ts` (wspólny model w tickach), `tempoMap.ts` (tick → sekundy, linie taktu), `songIni.ts`, `chartFile.ts` (.chart), `midiFile.ts` + `midiChart.ts` (.mid), `sng.ts` (kontener .sng), `playable.ts` (partia → `Chart`: reguły HOPO/force/tap/open, sustain), `songPackage.ts` (folder/ZIP/.sng → `SongPackage`: metadane, chart, stemy audio, okładka), `reduce.ts` (łatwiejsze poziomy generowane z najtrudniejszego istniejącego, prośba autora: odstęp min. 0,14 / 0,24 / 0,42 s z pierwszeństwem mocnych miejsc taktu, akordy maks. 2 / 2 / 1, progi 5 / 4 / 3, średni i łatwy tylko strum; `withGeneratedParts` w `entry.ts` dokłada je do partii z `generated: true`, `chartFor` je liczy). Testy obok, charty i .sng budowane w testach.
- `src/library/`: biblioteka. `entry.ts` (wpis utworu: dane do listy + leniwe `load()`, `prepareEntry` dekoduje audio, `releaseEntry` zwalnia pamięć, formaty audio przeglądarki), `scan.ts` (`ScanFile`, `FileIndex`, skan folderów / .sng / ZIP bez czytania audio, pamięć skanu po `mtime`, `loadSongFiles`/`loadPackage`), `db.ts` (IndexedDB: `songs`, `songFiles`, `scanCache`, `kv`), `fsAccess.ts` (własne typy File System Access API, `walkFolder`), `library.ts` (klasa `Library`: wbudowane, zapisane, powiązany folder, import z duplikatami po SHA-1, usuwanie), `drop.ts` (przeciąganie, pliki wbudowane z `assets/songs` przez `import.meta.glob`). Testy: `scan.test.ts`, `fsAccess.test.ts`.
- Styl mieszany (decyzja autora): pixel art = logo, scena, ozdobniki, drobne napisy; gładko = tor, HUD, menu. Czcionki (OFL, `@fontsource/*`, importy w `main.ts`): Exo 2 400/700 do menu i HUD (domyślna w `.screen` i `.hud`), VT323 do stopki i podpowiedzi (`.screen-hint`, `.menu-footer`; rysuje się mniejsza, więc ~10px), logo to grafika autora `assets/ui/logo.webp` (`<img class="logo">` w `MainMenu`). Kursor: gitara autora `assets/ui/cursor-64/128.png` (64 px, decyzja autora; `image-set` na `html, body`, gorący punkt 4 4; elementy dziedziczą, `cursor: pointer` nie używamy). Menu (`ListMenu`) wyśrodkowane, zaznaczenie ▶ … ◀; menu główne bez tytułu (pusty `title`). Menu pauzy po polsku ma grafikę autora `assets/ui/pause.webp` zamiast napisu (`ListMenu.titleImage`); po angielsku napis PAUSED. W pauzie podpowiedź HUD jest schowana (`body.game-paused`). Wybór utworu po polsku ma w pasku u góry grafikę „WYBÓR UTWORU” (`assets/ui/songselect.webp`, pasek 40 px). Gwiazdki wszędzie (HUD, wyniki, najlepsze wyniki, poziom trudności) to grafiki autora: `starsHtml(n, total)` w `screens.ts` i klasa `.star-run` (jeden pas na kolor z powtarzanym tłem, żeby gwiazdki miały równe rozmiary przy skalowaniu). Napis „naciśnij dowolny klawisz” w VT323, 26 px. W HUD czcionką Jersey 10 (pikselowa, wybór autora z podglądu) są wynik, mnożnik, liczniki trafień, „ULTRA GOTOWE” i oceny trafień; rangi (S, A…) na wynikach, liście utworów i w najlepszych wynikach też (blok na końcu `style.css`). Okładka w wyborze utworu ma kwadratową ramkę. `font-weight: 900` nie używamy. Stopka menu ma adres repo `github.com/rideee/UltraHero`.
- `src/i18n.ts`: teksty PL/EN, `t('klucz', {zmienne})`, `setLanguage`; test kompletności w `highScores.test.ts`.
- `src/ui/screens.ts`: baza `Screen` (`render`, `nav`, `key`), `ListMenu`, `MainMenu` (z „naciśnij dowolny klawisz” przed gestem), `ResultsScreen` (ranga wyśrodkowana nad tabelą szczegółów), `HighScoresScreen`, `CreditsScreen` (= „Informacje o projekcie”: założenia, licencje, autorzy; przewijany).
- Menu główne: GRAJ SOLO (otwiera wybór utworu; decyzja autora: bez szybkiego startu ostatniego utworu i bez osobnej pozycji „wybór utworu”), USTAWIENIA, NAJLEPSZE WYNIKI, INFORMACJE O PROJEKCIE.
- Mysz w menu: prawy przycisk i boczny „wstecz” cofają (`mouseup` w `main.ts`); w podpowiedziach na klawiaturze „Backspace / PPM”.
- `src/ui/songSelect.ts`: wybór utworu w dwóch krokach (decyzja autora): lista (przewijanie bez dźwięku, słychać tylko podgląd) → Enter przenosi zaznaczenie na panel partii (instrument, poziom, GRAJ; ↑ ↓ wiersz, ← → zmiana) → Enter gra, Wróć wraca do listy. Do tego szukanie, okładka, najlepszy wynik, długość, podgląd audio po 450 ms (fragment 30 s z wyciszeniem na końcu, potem od nowa), folder, dodawanie, usuwanie Del/Y. Poziomy wygenerowane przez grę mają ikonkę robota (`robotIcon` w `icons.ts`) i notkę pod przyciskami; w nazwie partii dopisek „(auto)”.
- `src/ui/settingsScreen.ts`: `SettingsScreen` (kalibracja, głośności, prędkość, tryb gry, automatyczne Ultra, język, tło, daltoniści) i `ControlsScreen` (przechwytywanie klawisza/przycisku przez `input.captureNext`).
- `src/ui/icons.ts`: pikselowe ikony 8×8 jako SVG z map znaków (pochodzenie utworu: metronom, kostka = wbudowany, dyskietka = zapisany, teczka = folder).
- `src/audio/menuAudio.ts`: dźwięki menu (syntetyczne, własna głośność) i podgląd utworu.
- `src/game/highScores.ts`: najlepsze wyniki w localStorage (utwór + instrument + poziom, 5 najlepszych).
- `assets/songs/<utwór>/`: układ jak w Clone Hero (`song.ini`, `notes.chart`, `song.*`). Folder bez chartu jest pomijany (Megasong czeka na chart).
- `tools/midi_to_chart.py`: robi `notes.chart` z muzycznego MIDI (wysokości w takcie → progi, uproszczone poziomy).
- `src/game/judge.ts`: cała ocena gry. Okna Perfect ±45 / Good ±90 / OK ±140 ms, grupy-akordy, kotwiczenie, tolerancja strumu 60 ms, gamepad mode (`tap`, `openStrum`), HOPO/tap samym progiem (`fretChange`, HOPO tylko przy combo, nie przeskakują nut), overstrum, combo, sustainy (`frame` co klatkę: trzymanie, punkty, `tailState` do rysowania), frazy i wskaźnik Ultra, `activateUltra`, wynik, autoplay. Testy: `judge.test.ts`, `mechanics.test.ts`.
- `src/game/scoring.ts`: stałe punktacji i Ultra, `BeatClock` (sekundy → bity z linii taktu), mnożnik, gwiazdki, ranga.
- `src/game/calibration.ts`: mediana przesunięć uderzeń względem bitu. Testy obok.
- `src/input/input.ts`: warstwa akcji: akcje gry (`GameAction`, przypisania `Bindings` z ustawień, `rebind`) i nawigacja menu z pada na stałych przyciskach; czasy zdarzeń w skali `performance.now()`, maska progów w chwili zdarzenia, pad odpytywany co 4 ms. Klawiaturę w menu obsługuje nasłuch w `main.ts` (faza przechwytywania, stałe strzałki/Enter/Esc/Tab/Del).
- `src/settings.ts`: ustawienia w localStorage (kalibracja, prędkość nut, `gamepadMode`, głośności muzyki i efektów, język, tło, daltoniści, przypisania klawiszy, ostatni utwór i partia).
- `src/ui/hud.ts`: tymczasowy HUD (wynik i mnożnik w lewym górnym rogu, gwiazdki w prawym, pasek Ultra nad oceną, ocena, combo, liczniki, stan M/T, podpowiedź po 6 pudłach bez gry, baner pauzy/kalibracji, odliczanie do następnych nut (sama liczba sekund) przy przerwie ≥ 6 s, ocena trafienia przy dolnej krawędzi, suwak głośności ogólnej pod oknem pauzy, napis „ULTRA GOTOWE” (bez przycisku, lekko pulsuje) u góry toru przy pełnym pasku Ultra (włączyć można od połowy; przy włączonym `autoUltra`, domyślnym, pełny pasek sam włącza Ultra, więc napis prawie się nie pokazuje)). Tło ekranów menu i przyciemnienie pauzy to osobny element `.screen-dim` na cały ekran (warstwa UI ma `overflow: hidden` i kończy się na 16:9); `.screen` ma przezroczyste tło. W grze `body.hide-cursor` chowa kursor (wraca na 1,5 s po ruchu myszą). Ramka menu (`.menu-box`): stała szerokość według najdłuższego napisu ze strzałkami (każda pozycja ma niewidoczne ▶ ◀), zaokrąglona, półprzezroczysta. Ramki wszystkich ekranów zaokrąglone (blok na końcu `style.css`). Suwak głośności z własną gałką (pomarańczowa jak strzałki, wypełnienie przez `--v`).
- Głośność ogólna `masterVolume` (decyzja autora: zawsze pod ręką): mnoży muzykę i efekty; w menu pauzy ← → i suwak, w ustawieniach pierwszy wiersz głośności. `ListMenu.onAdjust` / `hintKey` do ← → w menu.
- `src/main.ts`: składanie wszystkiego, tryby (`start`, `menu`, `play`, `paused`, `results`, `calibrate`), stos ekranów (`pushScreen`/`popScreen`), pętla klatek. W menu tor i HUD są schowane.

## Zasady, których pilnujemy

- Wszystko, co wpływa na grę (tor, nuty, wynik, napisy), jest tylko w środkowym 16:9. Boki i pasy u góry/dołu to wyłącznie dekoracja.
- Zasięg widoczności nut wyznacza `FAR_Z` toru, nie rozmiar ekranu.
- Cienkie linie na torze rysujemy jako `LineSegments` (zawsze 1 piksel), nie jako wąskie paski: pasek węższy niż piksel renderu znika w oddali (tak „skróciła się” środkowa struna).
- Kamery mają stałe pionowe FOV na 16:9 i szerszych; na węższych `verticalFovFor` zachowuje poziomy kadr.

## Testy (role)

- Zmiana w `viewport.ts`, `songClock.ts`, `metronome.ts`, `chart.ts`, `judge.ts`, `calibration.ts`, `src/formats/*` → `npm test`.
- Zmiana w bibliotece lub wczytywaniu → `npm test` (skan, folder) + w przeglądarce: import przez `window.ultraHero.library.importFiles(memoryFiles(...))`, przeładowanie strony (utwór zostaje), wybór utworu, usuwanie. W przeglądarce aplikacji są zapisane utwory autora: nie usuwać ich, testową kopię usuwać tylko własną.
- Zmiana w ekranach → `npm run typecheck` + w przeglądarce `window.ultraHero.nav('down'|'confirm'|'back'…)`, `ultraHero.screen`, `ultraHero.mode`; zrzut ekranu. Zmieniając ustawienia w testach, przywrócić je (język, klawisze). Wbudowana przeglądarka aplikacji nie ma `showDirectoryPicker`: wybór folderu sprawdza autor w Chrome/Edge.
- Zmiana w wejściu lub ocenach → w przeglądarce symulowane uderzenia (`KeyboardEvent` w czasie nut przez `window.ultraHero`) albo autoplay (P).
- Zmiana w audio → dodatkowo odsłuch w przeglądarce: nuty przecinają linię razem z klikiem, także po pauzie.
- Zmiana w renderze, scenie lub UI → `npm run typecheck` + podgląd w przeglądarce w 16:9, 32:9 i 4:3.
- Przed wydaniem: wszystko (`npm test`, `npm run build`, podgląd), testy w Firefoksie i Edge oraz **przegląd ekranu „Informacje o projekcie”** (`cr.body` w `src/i18n.ts`, PL i EN): zaktualizować założenia, jeśli coś się zmieniło (prośba autora 2026-12-09).

## Znane braki

- Został tylko skrót testowy P (autoplay, w grze, działa tylko przy włączonej nakładce F3; wyłącza się przy każdym starcie/restarcie utworu, w HUD napis AUTOPLAY) i F3 (debug); reszta jest w menu i ustawieniach. W testach z `?debug=0` najpierw F3, potem P.
- Domyślna klawiatura (autor): progi A S D F G, strum Spacja / ↑ ↓ / Enter, Ultra X, whammy prawy Shift, pauza Esc; zmiana domyślnych = podbić `KEY_LAYOUT` w `settings.ts` i dopisać migrację.
- Domyślny pad (autor): progi LT LB RB RT A, krzyżak strum, Y/Back Ultra, prawa gałka whammy, Start pauza; zmiana domyślnego układu = podbić `PAD_LAYOUT` w `settings.ts` (resetuje zapisany układ pada). Podpowiedzi w menu zależą od ostatnio użytego urządzenia (`setDevice` w `i18n.ts`); Backspace i Esc cofają.
- Gitary USB działają, jeśli przeglądarka widzi je jako pad; przyciski przypisuje się w ustawieniach (nawigacja menu z pada jest na stałych przyciskach standardowego układu).
- Kalibracja jest jedna (oceny); osobne przesunięcie obrazu dodamy, jeśli będzie potrzebne.
- Dźwięk pudła usunięty na prośbę autora (był nieprzyjemny); przy pudle tylko napis. Wyciszanie ścieżki gitary przy pudle wróci z prawdziwymi utworami (etap 6), do decyzji autora.
- Scena w grze chodzi w bitach utworu (`BeatClock` z linii taktu), zapał publiczności `energy` liczy `main.ts` (trafienia +, pudła −, powolny powrót do 0,45). Grafiki zastępcze do podmiany: `docs/grafiki.md`.
- Sekcje i solówki: nazwa sekcji na chwilę u góry, licznik solówki i procent po niej (`updateSections` w `main.ts`); bonus za solówkę 100 pkt za trafioną nutę bez mnożnika (`SOLO_BONUS_PER_NOTE`, rozliczany w `Judge.frame` po końcu solówki, zdarzenie `solo`, `stats.soloBonus`; nie liczy się do gwiazdek).
- Nakładka debugowa (F3) pokazuje czas JS klatki i najdłuższą przerwę między klatkami; `ultraHero.debug.stats` do pomiarów z konsoli.
- Strona po http w sieci lokalnej nie ma `crypto.subtle`, File System Access ani (w części przeglądarek) pada: etap 10 musi dać HTTPS. ID utworów liczy `src/library/sha1.ts` (subtle albo JS, ten sam wynik).
- W trybie dev panel debugowania zasłania wynik w lewym górnym rogu (F3 chowa).
- Chart Rock Theme Song jest wygenerowany automatycznie; do ręcznej poprawki, jeśli autor zechce.
- Wyniki są tylko lokalne (w przeglądarce); ranking między graczami dojdzie z serwerem (etap 10).
- **Do zrobienia (autor 2026-12-09):** angielskie wersje grafik z napisami: „PAUSE” zamiast `assets/ui/pause.webp` i „SONG SELECT” zamiast `assets/ui/songselect.webp`; dopóki ich nie ma, po angielsku zostaje napis tekstem (`titleImage` w menu pauzy, `.ss-title.art` w wyborze utworu). Każda nowa grafika z tekstem potrzebuje wersji PL i EN.
- Ikony pochodzenia utworu (`src/ui/icons.ts`, 8×8) są tymczasowe: decyzja autora 2026-12-09, przerobimy je na ikony wyższej jakości i rozdzielczości (razem z docelową grafiką).
- Ekrany nie mają jeszcze grafik z makiet (miniatury okładek na liście, postać, konfetti): etap 8–9.
- Okładki utworów z folderu: `loadArt` w `scan.ts` (folder `album.*`, wycinek .sng, plik z ZIP-a); wcześniej .sng i ZIP z folderu nie miały okładek.
- Utwory w powiązanym folderze czytamy przy każdym starcie (skan z pamięcią po dacie zmiany chartu); ZIP-y w folderze są rozpakowywane przy każdym skanie.
