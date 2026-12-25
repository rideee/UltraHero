# Plan 0.6: gitary i silnik trafień

Stan na 2026-12-25, po 0.5.83. Nic z tego planu nie jest jeszcze zaczęte. Podstawa: cztery dokumenty z rozmowy o różnicach względem YARG, sprawdzone tutaj z naszym kodem, kodem [YARG.Core](https://github.com/YARC-Official/YARG.Core) i opisami gitar [PlasticBand](https://github.com/TheNathannator/PlasticBand).

Cel: kto gra w Clone Hero albo YARG, podłącza swoją gitarę i od razu trafia tak samo jak tam. Wzorem dla nowych domyślnych zasad jest **Clone Hero** (autor 2026-12-25); YARG uzupełnia to, czego Clone Hero nie publikuje.

## Skąd wzięło się okno ±140 ms

Pierwsza wersja miała ±110 ms. 2026-12-09 autor zgłosił same pudła i za małą tolerancję, więc okno poszerzono do ±140 ms. Kilka minut później okazało się, że przyczyną był tryb ze strumem, a testy szły bez strumu. Poszerzone okno jednak zostało. Liczbę wybrał Claude, a autor nie zatwierdzał konkretnej wartości.

W kodzie YARG też stoi `0.14`, ale to **całe** okno, czyli ±70 ms. Nasze jest dokładnie dwa razy szersze.

## Co się potwierdziło

| Ustalenie | Wynik sprawdzenia |
|---|---|
| Okno ±140 ms, w YARG i Clone Hero ±70 ms | tak |
| Trzymana długa nuta przeszkadza w następnych | tak, odtworzone: czerwona przy trzymanej zielonej zrywa ogon zielonej, a zielona przy trzymanej czerwonej nie zalicza się wcale |
| Trzymany próg nie zalicza następnego HOPO | tak, odtworzone (w YARG Casual zalicza, w YARG Default nie) |
| Strum przeskakuje nuty w trakcie combo | tak, odtworzone |
| Brak ochrony przed przypadkowymi progami (ghosting) | tak |
| Kalibracja nie uwzględnia tempa utworu | tak: przy 150% i kalibracji 100 ms ocena myli się o 50 ms utworu |
| Każde urządzenie Mad Catz i PDP uchodzi za gitarę, także perkusja | tak |

## Poprawki do tamtych dokumentów

- **YARG Casual ma 60 ms na dociśnięcie progu po strumie, nie 50.** 50 ms ma YARG Default, tyle samo podaje autor CHOpt dla Clone Hero.
- **Identyfikator PDP Jaguar jest już znany** (`0E6F:0170`), więc etap „odczytaj VID:PID” odpada.
- **CRKD używa tego samego raportu co gitary Rock Band 4.** Dziś nasz filtr go odrzuca i zostaje kreator. Wystarczy dopisać `3651:4161` i `3958:4161`.
- **Clone Hero 1.1** ma domyślnie ograniczenie „dwa ghosty na nutę”, które zrywa combo, ale nie blokuje następnej nuty.

## Czego w nich brakowało

| Zasada | U nas dziś | YARG |
|---|---|---|
| Okno przy zmienionym tempie | liczone w czasie utworu, więc przy 150% robi się węższe (±93 ms) | stałe dla gracza |
| Overstrum w trakcie długiej nuty | nuta trwa dalej | zrywa trzymane nuty |
| Overstrum we frazie Ultra | fraza dalej się liczy | fraza przepada |
| Puszczenie długiej nuty przed końcem | 80 ms zapasu | 25 ms |
| Strum przed pierwszą nutą i w długiej przerwie | overstrum | bez kary |
| Bonus za solówkę a gwiazdki | wlicza się do gwiazdek | Clone Hero liczy gwiazdki bez niego |

# Część A: gitary (0.6.0–0.6.3)

## 0.6.0: znane gitary Xbox One działają od razu

- Nowy `src/input/knownGuitars.ts`: lista modeli po VID:PID zamiast samego producenta.
- Mad Catz Stratocaster `0738:4161`, PDP Jaguar `0E6F:0170`, Riffmaster `0E6F:0248`, CRKD `3651:4161` i `3958:4161`. Riffmaster dostaje też gałkę do menu.
- Perkusje (`0E6F:0171`, `0738:4262`) nie udają już gitary.
- Testy na zapisanych raportach. Nakładka Shift + F3 pokazuje model i VID:PID.

Gotowe, gdy testy przechodzą, a prawdziwa gitara gra cały utwór bez kreatora.

## 0.6.1: gotowy profil gitary

- Przy pierwszym podłączeniu znanej gitary gra pokazuje „Wykryto: …” i proponuje gotowy profil ze strumem: progi górne i dolne, strum, whammy, przechył = Ultra.
- Nie zmienia zapisanych profili. Kreator zostaje dla nieznanych gitar.
- Próg przechyłu do ustawienia, bo różni się między egzemplarzami.

## 0.6.2: gitary Xbox 360 i adaptery

- Przeglądarka widzi je jako zwykły pad. Aplikacja może zapytać Windows o rodzaj urządzenia (XInput: gitara 6, gitara GH 7, bas 11), więc rozpozna je sama.
- Wymaga zmiany modułu natywnego, czyli nowego launchera i podniesienia `ENGINE`.
- W przeglądarce: pytanie „To gitara?”, gdy pad zachowuje się jak gitara, i ten sam gotowy profil.

## 0.6.3: gitary PS3, PS4, PS5 i Wii

- Odczyt przez WebHID w aplikacji, Chrome i Edge (strona po HTTPS albo na tym samym komputerze), według opisów PlasticBand.
- Oznaczone jako „niesprawdzone”, dopóki ktoś nie potwierdzi na sprzęcie. Przycisk kopiuje dane gitary do zgłoszenia.
- Poza zakresem: gitary sześcioprogowe, pro gitara, perkusja.

Kod i tabele z PlasticBand-Unity są na licencji MIT: przy przenoszeniu dopisać autora i treść licencji w `ASSETS.md`.

# Część B: silnik (0.6.4–0.6.8)

## Dwa zestawy zasad zamiast trzech

**Klasyczny** (domyślny, jak najbliżej Clone Hero) i **Uproszczony** (dokładnie dzisiejsza gra; nazwa autora 2026-12-25). Opis w grze: „Zasady z wersji sprzed 0.6: szersze okno trafień i mniej kar. Tu są też Twoje dawne wyniki”. Różnice między YARG a Clone Hero są małe, a każdy zestaw to osobne tabele wyników, razy strum i modyfikatory. Trzeci, ścisły **YARG**, można dołożyć później jako same liczby.

| Zasada | Klasyczny | Uproszczony |
|---|---|---|
| Okno | ±70 ms | ±140 ms |
| Perfect / Good / OK | 22,5 / 45 / 70 ms | 45 / 90 / 140 ms |
| Strum przed dociśnięciem progu | 50 ms | 60 ms |
| Strum tuż przed oknem nuty | 30 ms zapasu | overstrum |
| Strum po HOPO zagranym progiem | 80 ms | 100 ms |
| Trzymany próg zalicza HOPO i tap | tak | nie |
| Długie nuty zachodzące na inne | poprawnie | jak dziś |
| Przeskakiwanie nut strumem | tylko przy combo 0 | zawsze |
| Niższe progi przy akordach HOPO i tap | wolno trzymać | nie wolno |
| Overstrum | zrywa długie nuty i frazę Ultra | tylko combo |
| Puszczenie długiej nuty | 25 ms zapasu | 80 ms |
| Ghosting | limit dwóch na nutę | bez limitu |

Wartości, których Clone Hero nie podaje, bierzemy z YARG. To przybliżenie, więc w nazwie nie ma „Clone Hero”. Punkty, mnożniki i progi gwiazdek zostają na razie wspólne.

### Który zestaw YARG jest bliżej Clone Hero

Żaden w całości, każdy w czym innym:

| Zasada | Clone Hero | YARG Default | YARG Casual |
|---|---|---|---|
| Okno | ±70 ms | ±70 ms | ±70 ms |
| Dociśnięcie progu po strumie | ok. 50 ms | **50 ms** | 60 ms |
| Trzymany próg zalicza HOPO | tak | nie | **tak** |
| Przypadkowe progi | limit dwóch na nutę | każdy zbędny blokuje HOPO | bez ograniczeń |

Bierzemy więc czasy z Default, HOPO z trzymanego progu z Casual, a limit przypadkowych progów z samego Clone Hero. Niepewne zostają czas strumu po HOPO (Clone Hero go nie podaje) i dokładne brzmienie 50 ms: rozstrzyga je porównanie w 0.6.8.

## 0.6.4: zabezpieczenie i kalibracja

- `src/game/ruleset.ts` z dzisiejszymi wartościami, `Judge` czyta je stamtąd. Nagrane przebiegi pilnują, żeby Uproszczony dawał co do punktu ten sam wynik.
- Kalibracja mnożona przez tempo. To błąd w każdym zestawie, więc naprawa obejmuje oba.
- Zapis naciśnięć z każdej gry. Pozwoli później oglądać powtórki i porównywać zasady na prawdziwej grze.

## 0.6.5: zasady Klasycznego

Każda z osobnym testem, jeszcze bez wyboru w grze. Okno w Klasycznym trzyma stałą liczbę milisekund także przy innym tempie.

## 0.6.6: osobne wyniki

**Dawnych wyników nie przeliczamy.** Baza nie ma naciśnięć, tylko wynik, celność, combo i rozkład przesunięć trafień. Z rozkładu wiadomo, ile trafień wypadłoby poza ±70 ms, ale nie wiadomo, gdzie: nie da się więc odtworzyć combo, mnożnika, Ultra ani długich nut. Do tego gracz trafiałby inaczej, gdyby gra od razu pokazywała mu pudła. Rozkład ma tylko część wyników. W zapisanych grach w nowym oknie mieści się zwykle ok. 95% trafień na średnim i ok. 86% na trudnym, więc wyniki z obu zestawów nie są porównywalne.

- Kolumna `ruleset` w `scores`, `setlist_runs` i `coop_scores`; pusta = Uproszczony. Dawne wyniki zostają nietknięte.
- Zestaw wchodzi do tabel, duchów, rekordów i /stats. Nazwa zestawu stoi przy tabeli, a domyślnie otwiera się tabela zestawu, w którym gracz gra. Dawne wyniki są w tabelach „Uproszczony”, nowe tabele zaczynają się puste.
- Baza na serwerze zmienia się sama przy pierwszym starcie nowej wersji, po kopii robionej przed wdrożeniem. Poziom gracza, osiągnięcia i rekordy w Uproszczonym nie znikają. `API` i `RULES` w górę: starsza aplikacja nie wyśle wyniku do złej tabeli.
- Kampania: zdobyte gwiazdki, postęp i UC zostają. Dalsze występy liczą się według wybranego zestawu.

## 0.6.7: Klasyczny domyślny

- Wybór w ustawieniach gracza, w „Kto gra?” i w lobby. Jednorazowa informacja, co się zmieniło i jak wrócić do Uproszczonego.
- Propozycja kalibracji przed pierwszym utworem, bo przy ±70 ms zła kalibracja od razu daje pudła.
- Sprawdzić, jak zmieniają się gwiazdki i zarobek na tych samych przebiegach, i w razie potrzeby poprawić progi.

## 0.6.8: porównanie z Clone Hero i YARG

Te same charty w trzech grach, gitara i klawiatura, także przy 150%. Potem strojenie liczb i wydanie.

# Część C: później

1. **Filtry utworów** (gatunek, lata, autor chartu, partia, trudność, długość, postęp gracza). Przy kilkuset utworach przydadzą się najbardziej.
2. Modyfikatory: wszystko HOPO, wszystko tap; płynne tempo, także poniżej 100%.
3. Trill, tremolo i Big Rock Ending: parsery, ocena i tor. YARG ma je domyślnie włączone, więc bez nich część utworów liczy się inaczej.
4. Powtórki z zapisanych naciśnięć.
5. Mnożnik basu ×6 jak w YARG i gwiazdki bez bonusu za solówkę: razem, bo zmieniają punktację.

# Ryzyka

- **Gra wyda się dużo trudniejsza.** Okno jest o połowę węższe. Pomagają informacja, powrót do Uproszczonego i kalibracja.
- **Granie bez strumu na padzie.** Clone Hero i YARG są robione pod strum. Okno i długie nuty będą te same, reszta zasad strumu tu nie działa.
- **Brak sprzętu.** Poza Jaguarem opieramy się na cudzych opisach.

Źródła: [YARG.Core](https://github.com/YARC-Official/YARG.Core), [PlasticBand](https://github.com/TheNathannator/PlasticBand), [CHOpt](https://genericmadscientist.github.io/posts/how-chopt-works/), opisy wydań i słownik na stronach Clone Hero.
