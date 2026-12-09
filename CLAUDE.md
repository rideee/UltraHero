# Ultra Hero — notatki dla Claude

Rozmawiamy z autorem po polsku. Decyzje projektowe: `docs/projekt-gry.md` (czytaj najpierw, aktualizuj po każdym etapie). Zasoby cudze: `ASSETS.md`.

## Status

- Etap 1 (szkielet i skalowanie): gotowy, sprawdzony przez autora (poprawki: kierunek nut, neutralne linie torów).
- Etap 2 (zegar audio i tor): **gotowy**, czeka na sprawdzenie przez autora (ze słuchawkami/głośnikami).
- Następny: etap 3 (wejście i trafienia, kalibracja).

## Uruchamianie

- `npm install`, potem `npm run dev` → http://localhost:5173 (nakładka debugowa włączona w trybie dev, F3 przełącza; `?debug=0` / `?debug=1` wymusza).
- `npm test` (Vitest), `npm run typecheck`, `npm run build`.
- Podgląd w aplikacji: konfiguracja `ultrahero-dev` w `F:\AI_Workspace\Claude\.claude\launch.json`.

## Mapa kodu

- `src/render/viewport.ts`: czysta matematyka ekranu (skala, rozmiar renderu 640×360…1280×360 / 640×480, pozycja obszaru 16:9, pionowe FOV). Testy obok.
- `src/render/pixelRenderer.ts`: render do bufora w pikselach sztuki i powiększenie shaderem „sharp pixel” (sharp bilinear).
- `src/render/safeAreaOverlay.ts`: debugowa ramka obszaru 16:9 i przyciemnienie pasów dekoracyjnych.
- `src/scene/stage.ts`: zastępcza scena (kratownice, głośniki, reflektory, zespół, publiczność), szeroka na 32:9.
- `src/scene/highway.ts`: tor z 5 progami, własna kamera na wierzchu sceny; nuty i linie taktu liczone z czasu utworu, pule siatek, prędkości `NOTE_SPEEDS`.
- `src/ui/uiLayer.ts`: warstwa HTML w stałych współrzędnych 640×360, przyklejona do obszaru 16:9.
- `src/ui/debugPanel.ts`: tekst debugowy (ekran, render, skala, FPS, stan utworu przez `extra`).
- `src/ui/startPrompt.ts`: ekran „kliknij, żeby włączyć dźwięk” (wymóg przeglądarek); zastąpi go menu w etapie 7.
- `src/audio/songClock.ts`: zegar utworu z zegara dźwięku, pauza/wznowienie, płynny czas klatek. Testy obok.
- `src/audio/audioEngine.ts`: AudioContext, `audibleTime()` (getOutputTimestamp, z opóźnieniem wyjścia).
- `src/audio/songPlayer.ts`: odtwarzanie z rozbiegiem 2 s, pauza, restart.
- `src/audio/metronome.ts`: utwór testowy (klik 120 BPM) i pasujący chart. Testy obok.
- `src/game/chart.ts`: model nut w sekundach (`ChartNote`, `BeatLine`), `lowerBound`.
- `src/main.ts`: składanie wszystkiego i pętla klatek.

## Zasady, których pilnujemy

- Wszystko, co wpływa na grę (tor, nuty, wynik, napisy), jest tylko w środkowym 16:9. Boki i pasy u góry/dołu to wyłącznie dekoracja.
- Zasięg widoczności nut wyznacza `FAR_Z` toru, nie rozmiar ekranu.
- Kamery mają stałe pionowe FOV na 16:9 i szerszych; na węższych `verticalFovFor` zachowuje poziomy kadr.

## Testy (role)

- Zmiana w `viewport.ts`, `songClock.ts`, `metronome.ts`, `chart.ts` → `npm test`.
- Zmiana w audio → dodatkowo odsłuch w przeglądarce: nuty przecinają linię razem z klikiem, także po pauzie.
- Zmiana w renderze, scenie lub UI → `npm run typecheck` + podgląd w przeglądarce w 16:9, 32:9 i 4:3.
- Przed wydaniem: wszystko (`npm test`, `npm run build`, podgląd).

## Znane braki

- Zespół częściowo zasłonięty torem (poprawimy przy scenie w etapie 8).
- Sterowanie testowe (Spacja, R, 1–4, ↑↓) jest tymczasowe, do zastąpienia warstwą akcji w etapie 3.
- Publiczność podskakuje według zegara klatek, nie utworu (zsynchronizujemy w etapie 8).
- Brak kalibracji opóźnienia gracza (etap 3); na razie tylko opóźnienie raportowane przez przeglądarkę.
