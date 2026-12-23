# Plan rozwoju gry

Propozycje do przeczytania (2026-12-23, po 0.5.81). Nic z tej listy nie jest zaczęte. Każdy punkt można wybrać osobno.

## Gdzie gra stoi

Granie, kampania, sklep, statystyki, scena i launcher są gotowe. Brakuje przede wszystkim trzech rzeczy:

- **Różnicy między utworami.** Każdy gra się według tych samych zasad, zmienia się tylko chart i poziom.
- **Drogi dla początkujących.** Jest JAK GRAĆ, ale nikt nie uczy ręki HOPO, tapów ani akordów.
- **Grania razem na odległość.** Wspólny serwer pokazuje wyniki, ale zagrać razem można tylko przy jednym komputerze.

## Co proponuję, w tej kolejności

### 1. Cele utworu (mała praca, duży efekt)

Przed utworem gra pokazuje trzy małe cele dobrane do chartu i do Twoich wyników, np. „solówka bez pudła”, „combo 150”, „włącz Ultra w refrenie”, „o 5% lepiej niż ostatnio w drugiej zwrotce”. Za każdy jest trochę UC i doświadczenia, a w kampanii mały dodatek do wypłaty.

- Powód, żeby wrócić do znanego utworu, także gdy ma już 5 gwiazdek.
- Większość danych już jest: sekcje, solówki, combo, analiza po utworze.
- Cele nie mają terminu, więc to nie jest wyzwanie dnia.

### 2. Rywal na żywo przez serwer (średnia praca)

Dwie do czterech osób, każda przy swoim komputerze i na tym samym serwerze, gra ten sam utwór w tym samym czasie. Każdy widzi swój tor i wyniki pozostałych na żywo, tak jak dziś widzi ducha.

- Nie trzeba przesyłać dźwięku ani obrazu, tylko wynik parę razy na sekundę, więc opóźnienie internetu nie psuje grania.
- Podstawa istnieje: duch, powiadomienia na żywo, wspólna biblioteka.
- Później ten sam mechanizm dałby kampanię ze znajomymi na odległość.

### 3. Szkoła gitary (średnia praca)

Krótkie lekcje z ćwiczeniami, które gra układa sama: jeden próg, akordy, strum w dół i w górę, HOPO, tapy, długie nuty z whammy, Ultra. Każda lekcja ma trzy tempa i odznakę.

- Pomaga nowym graczom przejść z łatwego na średni i ze średniego na trudny.
- Przyda się też przy nowej gitarze.
- Dodatek: „Twoje słabe miejsca”, czyli lista najgorszych fragmentów z ostatnich tygodni z przyciskiem ĆWICZ.

### 4. Zdolności Ultra (średnia praca, wymaga wyważenia)

Do wyboru przed utworem, jedna naraz, coś jak moce w Guitar Hero: Warriors of Rock:

| Zdolność | Działanie |
|---|---|
| Klasyczna | jak dziś, mnożnik ×2 |
| Tarcza | w Ultra jedno pudło nie zrywa combo |
| Porwanie tłumu | publiczność rośnie szybciej, mnożnik mniejszy |
| Długi oddech | Ultra trwa dłużej, mnożnik mniejszy |

Wyniki z inną zdolnością muszą mieć osobną tabelę, tak jak dziś modyfikatory. Tabel robi się wtedy więcej, dlatego jest to dopiero czwarte.

### 5. Kampania z wyborem drogi (średnia praca)

- **Rozstaje:** po etapie wybór z dwóch miejsc, np. spokojny klub albo festiwal z trudniejszymi utworami i większą wypłatą.
- **Zespół z nazwą:** nazwa i logo na ekranie sceny, w gazetach i na stronie gracza.
- **Bus jako trofeum:** kolejne trasy ulepszają stary van w autokar. Sam obrazek, bez wpływu na wynik.
- **Trasy z zasadą:** „tylko ulubione”, „bez wymiany utworów”, „wszystko na niebiesko”. Do odblokowania po pierwszej kampanii.
- **Pula utworów:** wybór gatunku albo ulubionych przy dużej bibliotece.

### 6. Inne wyglądy interfejsu w sklepie (średnia praca)

Zmieniają się ramki, czcionka wyniku, licznik i pasek publiczności, a układ zostaje ten sam, więc nic nie zasłania nut. Propozycje własnych stylów: **arcade lat 80.**, **magnetofon** (wskazówki i taśma), **minimalny** (same liczby), **plakat koncertowy**.

Trzy style na początek. Każdy trzeba sprawdzić w grze na 1–4 graczy, więc koszt rośnie z ich liczbą. Style mają być własne, tylko w podobnym duchu, bo cudzych elementów nie wolno umieścić w publicznym repo.

### 7. Powtórka występu (średnia praca)

Gra zapisuje naciśnięcia, a potem odtwarza cały występ ze sceną i kamerami. Zapis jednego utworu to kilkadziesiąt kilobajtów. Ze strony wyniku można obejrzeć, jak zagrał to ktoś inny.

## Mniejsze rzeczy

- animowany licznik zarobku na wynikach
- grafika i kolor nicku w lobby i w „Kto gra?”
- efekt pełnego combo na wynikach
- Chart Forge: uzupełnianie trudności i naprawa długości utworu (opis w `projekt-gry.md`)

## Czego nie proponuję

- **Limity i nagrody za codzienne logowanie.** To gra dla znajomych, ma cieszyć, a nie pilnować.
- **Rzeczy ze sklepu, które pomagają w grze.** Sklep zmienia tylko wygląd i tak powinno zostać.
- **Kolejne modele na scenie.** Scena jest gotowa.

## Skreślone przez autora

Perkusja jako instrument, bitwa, wyzwanie dnia, nowe sceny, bar, klient w Godocie, dźwięki w sklepie, wygląd paska publiczności w sklepie, kolejne modele 3D sceny, granie bez serwera z dosyłaniem wyników.

## Odłożone

- **Mac i Linux:** po testach obecnych zmian, wtedy zapytać autora (`plan-launcher.md`).
- **Wydajność:** przypomnieć, gdy autor zapyta, co dalej (`plan-wydajnosc.md`).
- **Podpis paczek i launchera** (`plan-launcher.md`).

## Co wybrać najpierw

Punkt 1, potem 2. Cele odświeżają całą bibliotekę małym kosztem, a rywal na żywo daje coś, czego dziś w grze nie ma wcale.
