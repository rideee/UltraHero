# Studio Ultra Hero

Od wersji 0.4.72 gra używa bezpośrednio plików `standard.glb`, `special.glb` oraz `style.json` z tego katalogu. Po eksporcie sprawdź grę oraz osobny podgląd. Materiały, oświetlenie i ogony są wspólne w `src/scene/gemAssets.ts`. W grze `src/scene/gemLayer.ts` grupuje instancje nut i korzysta z danych przekazanych przez `Highway`.

Zbliżenie progu w spoczynku i po wciśnięciu generuje polecenie `& $blender --background --factory-startup --python-exit-code 1 --python tools/gems/studio.py -- --frets` po ustawieniu ścieżki do Blendera jak poniżej. Wynik to `local/gems/frets.png`. Węzeł Press porusza środkowym przyciskiem i jego podstawą, srebrny pierścień i obręcz są stałe. Flaga `--sheet` zamiast `--frets` zapisuje porównanie pięciu kolorów w `local/gems/classic.png`.

Zgodnie z preferencją autora agent używa tylko trybu `--background` oraz ukrytych testów Electrona. Polecenia z `--live` poniżej są do ręcznego oglądania przez autora. Zrzuty z testów są w `local/gems/track-*.png`, a diagnostyka w `local/gems/preview.log`.

W katalogu głównym repozytorium uruchom w PowerShellu z Blenderem 5.3:

```powershell
$blender = 'C:\Program Files\Blender Foundation\Blender 5.3\blender.exe'
& $blender --background --factory-startup --python-exit-code 1 --python tools/gems/studio.py
& $blender local/gems/UltraHero.blend --python tools/gems/studio.py -- --live
```

Pierwsze polecenie Blendera generuje scenę i dwa rendery w ignorowanym przez Git katalogu `local/gems/`. Ponowne generowanie nadpisuje te pliki. Ręczne zmiany zapisz w osobnej kopii. Drugie polecenie otwiera okno z odświeżaniem. Samo otwarcie pliku .blend nie uruchamia obserwatora.

Osobna scena porównawcza zawiera od góry STRUM, HOPO, TAP i progi. Paleta w `style.json` jest wspólna dla generatora i toru testowego. Po zmianie kolorów wygeneruj scenę ponownie. Parametry wymiarów są wspólne.

```powershell
& $blender --background --factory-startup --python-exit-code 1 --python tools/gems/studio.py -- --compare
& $blender local/gems/Comparison.blend --python tools/gems/studio.py -- --live
```

W trybie Object Mode co pół sekundy sprawdzany jest zapis `style.json`. Można zmieniać liniowy RGB zieleni, promień środka, skalę wysokości nuty i metalowej obręczy oraz skok progu. Ostatnie ustawienia lub błąd trafiają do `local/gems/live.log`. Zmiany topologii wymagają ponownego generowania. Obserwator kończy pracę po przeładowaniu sceny.

Spacja odtwarza wciskanie progu. NumPad 0 przełącza widok kamery. Aby zmienić kamerę, zaznacz w Outlinerze 01 Studio, 02 Detail lub 03 Highway i użyj Ctrl + NumPad 0 nad widokiem 3D.

## Gwiazdy Ultra i nuty otwarte

```powershell
& $blender --background --factory-startup --python-exit-code 1 --python tools/gems/studio.py -- --specials
& $blender local/gems/UltraOpen.blend --python tools/gems/studio.py -- --live
```

W trzech grupach są kolejno gwiazdy, belki otwarte i belki otwarte we frazie Ultra. W każdej grupie od góry STRUM, HOPO i TAP. Ta scena jest statyczna. Na żywo można zmieniać wysokość modeli, promień środka gwiazd i zielony lakier. Parametry skoku i obręczy dotyczą poprzednich scen.

## Tor testowy Three.js

Po instalacji zależności wystarczy z katalogu projektu uruchomić `npm run dev -- --host 127.0.0.1 --port 5187` i otworzyć http://127.0.0.1:5187/tools/gems/ lub w drugim terminalu wykonać `node_modules\.bin\electron.cmd tools/gems/preview.cjs`. Flaga `--check` zamiast podglądu uruchamia test i zapisuje zrzuty w `local/gems/`. Wersja produkcyjna gry nie zawiera tej strony.

Spacja zatrzymuje i wznawia animację. Strzałki przesuwają ją o 25 ms. Suwak zatrzymuje odtwarzanie na wybranym czasie. Autogra symuluje trafienia. Po jej wyłączeniu nuty przechodzą przez progi. Whammy faluje podczas trzymania. Pętla zawiera zwykłe nuty, gwiazdy od 7,75 s, belki od 15,25 s i akord od 21,3 s ze środkowym ogonem zerwanym po 850 ms. Bez audio i obsługi kontrolera.

„Tor · profil”, „Ultra · profil” i „Iskry · profil” korzystają z pierwszego toru gry deweloperskiej otwartej w drugiej karcie tej samej przeglądarki pod tym samym adresem (protokół, host i port). Gra przesyła paletę Ultra oraz identyfikatory iskier i toru. Samodzielny podgląd startuje z domyślną deską, niebieskim Ultra i zwykłymi iskrami. Ręczny wybór nie modyfikuje profilu.

Lista „Tor” pozwala porównać motywy sklepu na tym samym zatrzymanym ujęciu. „Tryb Ultra” zmienia kolor deski i krawędzi oraz podwaja liczbę iskier, tak jak w grze. Iskry z własną paletą zachowują ją. Kolor whammy we frazie Ultra działa niezależnie od tego przełącznika.

„Test trafienia” włącza autogrę i zatrzymuje kadr 130 ms po trafieniu akordu. Zmieniaj iskry bez wznawiania odtwarzania. Podgląd symuluje ocenę Perfect i korzysta z tej samej klasy HitSparks co gra. Po wznowieniu środkowy ogon akordu gaśnie w 22,15 s. Wyłącz autogrę, by zobaczyć pudła i ciemnoszare ogony za progami.

Eksport z generatora po zmianie parametrów wykonuje `& $blender --background --factory-startup --python-exit-code 1 --python tools/gems/studio.py -- --export`. Nadpisuje dwa pliki GLB obok skryptu. Ręczne edycje scen .blend nie są źródłem eksportu. Współdzielone szablony obejmują zielone nuty, próg i gwiazdy oraz wszystkie belki. Paletę pozostałych torów nadaje Three.js. Ruch przycisku sterowany jest węzłem Press w lokalnej osi Y.

`gauge.glb` to tarcza licznika mnożnika z modelu autora z Meshy, zmniejszona przez `tools/gauge.py`. Lampki, cyfry i pasek publiczności rysuje `src/scene/trackGauge.ts`.
