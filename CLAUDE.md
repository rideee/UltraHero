# Ultra Hero — notatki dla Claude

Rozmawiamy z autorem po polsku. Decyzje projektowe: `docs/projekt-gry.md` (czytaj najpierw, aktualizuj po każdym etapie). Zasoby cudze: `ASSETS.md`.

## Status

- Etap 1 (szkielet i skalowanie): **gotowy**, czeka na sprawdzenie przez autora.
- Następny: etap 2 (zegar audio i tor).

## Uruchamianie

- `npm install`, potem `npm run dev` → http://localhost:5173 (nakładka debugowa włączona w trybie dev, F3 przełącza; `?debug=0` / `?debug=1` wymusza).
- `npm test` (Vitest), `npm run typecheck`, `npm run build`.
- Podgląd w aplikacji: konfiguracja `ultrahero-dev` w `F:\AI_Workspace\Claude\.claude\launch.json`.

## Mapa kodu

- `src/render/viewport.ts`: czysta matematyka ekranu (skala, rozmiar renderu 640×360…1280×360 / 640×480, pozycja obszaru 16:9, pionowe FOV). Testy obok.
- `src/render/pixelRenderer.ts`: render do bufora w pikselach sztuki i powiększenie shaderem „sharp pixel” (sharp bilinear).
- `src/render/safeAreaOverlay.ts`: debugowa ramka obszaru 16:9 i przyciemnienie pasów dekoracyjnych.
- `src/scene/stage.ts`: zastępcza scena (kratownice, głośniki, reflektory, zespół, publiczność), szeroka na 32:9.
- `src/scene/highway.ts`: tor z 5 progami, własna kamera na wierzchu sceny, testowe nuty.
- `src/ui/uiLayer.ts`: warstwa HTML w stałych współrzędnych 640×360, przyklejona do obszaru 16:9.
- `src/ui/debugPanel.ts`: tekst debugowy (ekran, render, skala, FPS).
- `src/main.ts`: składanie wszystkiego i pętla klatek.

## Zasady, których pilnujemy

- Wszystko, co wpływa na grę (tor, nuty, wynik, napisy), jest tylko w środkowym 16:9. Boki i pasy u góry/dołu to wyłącznie dekoracja.
- Zasięg widoczności nut wyznacza `FAR_Z` toru, nie rozmiar ekranu.
- Kamery mają stałe pionowe FOV na 16:9 i szerszych; na węższych `verticalFovFor` zachowuje poziomy kadr.

## Testy (role)

- Zmiana w `viewport.ts` → `npm test`.
- Zmiana w renderze, scenie lub UI → `npm run typecheck` + podgląd w przeglądarce w 16:9, 32:9 i 4:3.
- Przed wydaniem: wszystko (`npm test`, `npm run build`, podgląd).

## Znane braki

- Zespół częściowo zasłonięty torem (poprawimy przy scenie w etapie 8).
- Nuty testowe przewijają się według zegara `performance.now()`; w etapie 2 przechodzimy na zegar Web Audio.
