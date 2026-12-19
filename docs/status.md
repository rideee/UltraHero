# Stan prac — 2026-12-19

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
