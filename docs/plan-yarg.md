# Czego nie mamy, a ma YARG

Porównanie z 2026-12-25: Ultra Hero 0.6.15 i YARG 0.15.0 (`YARG` f5bfbe6, `YARG.Core` 6450892), na podstawie kodu obu gier. Samego YARG nie uruchamiałem. Nic z tej listy nie jest zaczęte, każdy punkt można wybrać osobno.

## W skrócie

| Kolejność | Dodatek | Praca | Dlaczego |
|---|---|---|---|
| 1 | Filtry i lepsze szukanie utworów | średnia | przy 700 utworach lista jest za długa, a potrzebne dane już mamy |
| 2 | Pauza po odłączeniu gitary, wyrównanie głośności | mała | dziś odłączony pad psuje cały występ, a utwory z różnych źródeł grają różnie głośno |
| 3 | Ćwiczenie od dowolnego miejsca | średnia | dziś można wybrać tylko całe sekcje |
| 4 | Powtórki występów | średnia | naciśnięcia zapisujemy od 0.6.7, brakuje odtwarzania |
| 5 | Koncert na życzenie | mała | wspólne wybieranie utworów w kilka osób |
| 6 | Nowe modyfikatory i płynne tempo | mała | więcej sposobów na znany utwór |
| 7 | Wspólne frazy Ultra w kooperacji | średnia | nagroda za zagranie frazy razem |
| 8 | Drobne wygody | mała | podgląd naciśnięć, mniej błysków, głośność ścieżek |
| 9 | Tremolo i wielki finał | duża | prawie żaden sprawdzony utwór ich nie używa |

## Jak YARG filtruje utwory

- **Ekran filtrów** z grupami: gatunek, podgatunek, dekada, liczba głosów, źródło (z jakiej gry), autor chartu, trudność osobno dla każdego gracza, długość, playlisty. Przy każdej wartości stoi liczba utworów, a zaznaczyć można kilka naraz.
- **Szukanie w polu:** `artist:`, `album:`, `genre:`, `year:`, `charter:`, `source:`, `folder:` i nazwa instrumentu, łączone średnikiem. Cudzysłów oznacza dokładną nazwę, bez niego gra wybacza literówki i pomija znaki diakrytyczne.
- **Porządkowanie gatunków:** osobny moduł sprowadza dziesiątki zapisów z plików do krótkiej listy.
- **Lista:** skok do sekcji, losowy utwór, 10 polecanych (najczęściej grane i ich wykonawcy), własne playlisty.

U nas są: sortowanie na 7 sposobów, ulubione, skok po grupach i szukanie zwykłego ciągu znaków w tytule, wykonawcy i albumie.

## 1. Filtry i szukanie

Ekran w stylu „Kto gra?”, otwierany z listy utworów. Wartości z liczbą utworów, kilka naraz, jeden przycisk czyści wszystko.

- **Gatunek:** pliki przykładowej biblioteki 702 utworów mają 113 różnych zapisów („hard rock”, „heavy metal”, „metalcore”…). Potrzebna własna tabela, która zbierze je w ok. 12 grup.
- **Dekada, autor chartu, partia, długość, poziom [UHR].** Gatunek i rok ma w tej bibliotece każdy utwór, autora chartu 700, a [UHR] wszystkie. Indeks ma już te pola, więc nie trzeba skanować od nowa.
- **Moje postępy**, czego YARG w filtrach nie ma: niegrane, poniżej 5 gwiazdek, bez niebieskich gwiazdek, bez pełnego combo.
- **Szukanie** bez polskich znaków i z drobną literówką, do tego skróty `gatunek:`, `rok:`, `autor:`.
- **LOSUJ** z tego, co zostało po filtrach.
- Ten sam filtr później w setliście (losowe utwory) i przy zakładaniu kampanii (np. „tylko metal”).

## 2. Pauza po odłączeniu i głośność

- **Odłączony pad albo gitara** w trakcie utworu włącza pauzę. Dziś utwór gra dalej i lecą pudła. W grze wieloosobowej pauza dla wszystkich, z nickiem gracza.
- **Wyrównanie głośności:** gra mierzy głośność przy wczytywaniu utworu i ustawia wszystkie podobnie. YARG robi to w trakcie grania. U nas lepiej raz, przed startem, żeby nic nie liczyło się podczas utworu.

## 3. Ćwiczenie od dowolnego miejsca

- **Z pauzy:** ĆWICZ TO MIEJSCE, czyli ostatnie 10 sekund w pętli. Tak działa YARG. My mamy to tylko po przegranej i dla całej sekcji.
- **Własny początek i koniec** zamiast całych sekcji.
- **Tempo w trakcie** co 5%, bez wychodzenia z ćwiczeń. Dziś jest pięć stałych wartości.

## 4. Powtórki

YARG zapisuje każdą grę, pokazuje historię, odtwarza ją i pozwala zagrać razem z zapisem.

- Od 0.6.7 serwer trzyma naciśnięcia wyników. Trzeba dodać odtwarzanie z torem, sceną i przewijaniem.
- Najpierw poprawka: zapis musi po odtworzeniu dawać dokładnie ten sam wynik. To samo potrzebne jest do przeliczania wyników po zmianie zasad.
- Z wyniku na /stats przycisk OBEJRZYJ w grze.

## 5. Koncert na życzenie

W YARG to „Play a Show”: gra pokazuje pięć propozycji, np. „coś z lat 80.”, „krótki utwór”, „losowy wykonawca”, a gracze wybierają przed upływem czasu. Wybrane utwory tworzą koncert.

U nas pasuje do setlist w grze wieloosobowej: każdy głosuje kolorem progu. Kategorie biorą się z filtrów, więc najpierw punkt 1.

## 6. Modyfikatory i tempo

- **Wszystko HOPO** i **wszystko tap** obok obecnego „wszystko strumem”.
- **Nuty open jako zielone** dla tych, którym przeszkadzają.
- **Tempo płynnie**, także poniżej 100%. YARG pozwala od 10%. Dziś mamy 100, 110, 125 i 150%.

Każda zmiana ułatwiająca grę musi mieć osobną tabelę, a wolniejsze tempo nie powinno płacić UC.

## 7. Wspólne frazy Ultra

Gdy kilku graczy ma frazę w tym samym miejscu i wszyscy ją zagrają, dostają więcej Ultra. Takie miejsca dla gitary i basu ma 126 z 1971 sprawdzonych plików z nutami, więc efekt będzie widać co któryś utwór. Zmienia punktację kooperacji.

## 8. Drobne wygody

- podgląd wciśniętych progów na ekranie, przydatny przy sprawdzaniu gitary i do nagrań
- mniej błysków dla osób wrażliwych na migające światło
- osobna głośność gitary, basu, perkusji i wokalu, gdy utwór ma osobne ścieżki
- własne playlisty (dziś są setlisty i ulubione)
- grany utwór w statusie na Discordzie, tylko w aplikacji i domyślnie wyłączone

## 9. Tremolo i wielki finał

YARG obsługuje pasy tremolo i trylu oraz finał z dowolnym graniem. W 1971 sprawdzonych plikach pasy na gitarze na ekspercie ma **jeden** utwór, a oznaczonego finału nie ma **żaden**. Plików `.sng` w tym pomiarze nie było. Dlatego jest to na końcu, choć w planie 0.6 stało wyżej.

## Czego nie proponuję

- **Mnożnik basu ×6.** Tak ma YARG. Naszym wzorem jest Clone Hero, a zmiana zepsułaby porównanie wyników basu.
- **Śpiew do mikrofonu, prawdziwe klawisze, gitara sześcioprogowa.** Każde to osobna gra w grze: własny tor, ocena i sprzęt.
- **Perkusja.** Skreślona przez autora.
- **Sterowanie światłami (DMX, Stage Kit), pliki z konsol, własne sceny graczy.** Dużo pracy dla bardzo małej grupy.

## Co mamy, a czego w kodzie YARG nie znalazłem

Kampania ze sklepem i osiągnięciami, wspólny serwer z profilami i stroną /stats, granie w przeglądarce, uzupełnianie brakujących poziomów, analiza wyczucia rytmu po utworze, rywal z zapisanym przebiegiem punktów. Tego nie trzeba gonić, raczej łączyć z nowymi rzeczami, np. filtr w kampanii i powtórki na /stats.

## Proponowane wydania

| Wersja | Zawartość |
|---|---|
| 0.7.0 | filtry, szukanie, LOSUJ |
| 0.7.1 | pauza po odłączeniu, wyrównanie głośności |
| 0.7.2 | ćwiczenie od dowolnego miejsca, tempo co 5% |
| 0.7.3 | powtórki |
| 0.7.4 | koncert na życzenie, filtr w setliście i kampanii |
| później | modyfikatory, wspólne frazy, wygody |

Cele utworu i granie na żywo przez serwer z `plan-rozwoju.md` nadal są dobrymi pomysłami. YARG nie ma celów utworu, więc nic tu nie zmieniają. Można je wstawić między te wydania.

YARG jest na licencji LGPL/GPL 3, zgodnej z naszą, ale piszemy własny kod: tamten jest w C# dla Unity.

Źródła: [YARG](https://github.com/YARC-Official/YARG), [YARG.Core](https://github.com/YARC-Official/YARG.Core).
