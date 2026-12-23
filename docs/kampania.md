# Kampania (plan, autor 2026-12-17)

Tryb kariery na wzór Guitar Hero 3: trasa koncertowa z etapami coraz trudniejszych utworów, pieniądze w Ultcoinach, historia między etapami, zapis wielu kampanii na serwerze. Dokument opisuje plan; po każdym zrobionym kroku dopisujemy „zrobione w 0.x.y”.

W 0.5.33 wybór schematu, strumu i przegranej jest niezależny dla bieżącej sesji każdego profilu. Przegrana domyślnie włączona.

W 0.4.78 dodano wybór schematu sterowania przed piosenką i występem. Zmiana nie nadpisuje preferencji solo.

## Co wiemy o karierze w Guitar Hero 3 (research 2026-12-17)

- Kariera solo ma **8 poziomów** (miejsc koncertowych), w każdym zestaw utworów. Liczba utworów do zaliczenia w poziomie zależy od wybranej trudności kariery; potem jest **bis** (utwór odblokowany dopiero po reszcie).
- Na końcach trzech poziomów są **pojedynki z bossami** (Tom Morello, Slash, Lou the Devil); bossów można grać tylko w karierze.
- Kariera kooperacji ma 6 poziomów, bez bossów i z innymi bisami.
- Miejsca koncertów: Backyard Bash, Mitch's Moose Lounge, Desert Rock Tour, Kaiju Megadome, Shanker's Island, Ye Olde Royal Odeon, Video Shoot, Lou's Inferno (od podwórka do piekła).
- **Pieniądze zależą od gwiazdek** (wyższa trudność płaci więcej). Po 5 gwiazdkach na danym poziomie utwór nic już nie płaci, a poprawa gwiazdek **zastępuje** wcześniejszą wypłatę zamiast się dodawać (płaci różnica). Kwoty z forów, niepotwierdzone: ok. $100 za 3★, $350 za 4★, $750 za 5★ plus premie za zaliczony poziom. Pieniądze idą na sklep (postacie, gitary, utwory dodatkowe).

Źródła: [Wikipedia: Guitar Hero III](https://en.wikipedia.org/wiki/Guitar_Hero_III:_Legends_of_Rock), [lista utworów GH3](https://en.wikipedia.org/wiki/List_of_songs_in_Guitar_Hero_III:_Legends_of_Rock), [Worth Playing: miejsca](https://worthplaying.com/article/2007/9/21/news/45284/), [Straight Dope: kwoty](https://boards.straightdope.com/t/guitar-hero-question/367153), [Super Cheats: trudność a kasa](https://www.supercheats.com/wii/questions/guitarhero3legendsofrock/104892/money.htm), [GiantBomb](https://www.giantbomb.com/games/3030-4031/).

## Decyzje autora (2026-12-17)

- **8 etapów** po 5 utworów, od najłatwiejszych do najtrudniejszych utworów biblioteki.
- **Bez bisów**: zamiast nich zdarzenia między etapami (prośba publiczności, oferta sponsora i inne, niżej).
- **Rywal-duch jako opcja** za dodatkowe Ultcoiny: przy utworze kampanii, jeśli na tym utworze, partii i poziomie jest zapisany duch (przebieg wyniku innego gracza), można go wyzwać.
- **Przegrana opcjonalna** (od 0.5.33). Gdy włączona, nieudane podejście nic nie płaci, można grać od nowa.
- **Płaci tylko poprawa**: utwór płaci różnicę, gdy pobijesz swoje gwiazdki; przy 5★ nic więcej.
- Zapis automatyczny po każdym utworze i zmianie etapu; **wiele kampanii naraz**, każda z własną nazwą (gra proponuje losową tematyczną, gracz może zmienić).
- Kampanie na serwerze, przypisane do profilu. Poziomu trudności nie da się zmienić w trakcie.
- W kampanii **nie ma utworów wbudowanych** (Rock Theme Song) ani metronomu.
- Waluta: **Ultcoin** (UC), konto na profilu gracza, widoczne w profilu i na /stats; na razie bez sklepu.
- Wszystkie statystyki i zdarzenia kampanii idą do bazy i dziennika.

## Założenia (do potwierdzenia przy budowie)

- Kampania wymaga zalogowanego profilu (serwer; aplikacja na komputer ma własny serwer). Bez serwera pozycji KAMPANIA nie ma.
- Przy tworzeniu gracz wybiera **instrument** (gitara, bas, rytm, klawisze; tylko te, które ma dość utworów) i **poziom** (łatwy, średni, trudny, ekspert). Oba stałe do końca.
- Tryb strumu ustawia się przed utworem lub występem. **Bez modyfikatorów** w kampanii, żeby wyniki były porównywalne. Lustro wolno (nie daje przewagi).
- Pula obejmuje partie prawdziwe i wygenerowane przez grę („(auto)”) (autor 2026-12-18, 0.4.54; wcześniej wygenerowane tylko przy mniej niż 40 prawdziwych). W utworze, który ma prawdziwą partię poziomu, gra się prawdziwą.
- Tylko solo; kampania w kooperacji może przyjść później (GH3 ma osobną).

## Jak powstaje trasa

1. **Pula**: utwory gracza (`isPlayerSong`, bez wbudowanych i metronomu) z partią wybranego instrumentu i poziomu, z obsługiwanym dźwiękiem.
2. **Trudność utworu**: `diff_guitar` itd. z song.ini (`intensity`, 0–6) to tylko wskazówka, bo nie każdy utwór ją ma. Dlatego skan liczy własną miarę z chartu dla każdej partii i poziomu: nuty na sekundę (średnio i w najgęstszych 10 s), udział akordów, HOPO i tapów, długość. Zapis w `SongSummary` (podbić `SCAN_VERSION`); wspólny indeks biblioteki na serwerze przeniesie to na inne urządzenia. Ta miara przyda się też w liście utworów (sortowanie po trudności).
3. **Etapy**: pula posortowana od najłatwiejszych, podzielona na 8 równych części (kwantyle); z każdej losowo 5 utworów bez powtórzeń. Losowanie z ziarnem zapisanym w kampanii (da się odtworzyć). Lista 40 utworów zapisana w kampanii, żeby zmiany w bibliotece jej nie psuły; utwór, który zniknął, zastępuje losowy z tej samej części. Niezaliczony utwór gracz może wymienić na inny losowy z tej samej części za 500 UC (autor, 0.4.60); długie utwory (od 6 minut) są wyróżnione na liście, nie wykluczane.
4. Za mała biblioteka (< 40 utworów): mniej etapów albo mniej utworów w etapie; poniżej 15 utworów kampanii nie da się zacząć (komunikat).

## Etap

- Ekran etapu: miejsce koncertu (nazwa, grafika), 5 utworów z gwiazdkami i wypłatą, pasek postępu do odblokowania następnego etapu, Ultcoiny.
- **Punkty etapu = suma najlepszych gwiazdek z utworów etapu** (0–25), liczą się tylko przejścia bez przegranej.
- **Próg: 12 gwiazdek**: 3 utwory po 4★ (bardzo dobrze) albo 4 utwory po 3★ (w miarę dobrze) wystarczą.
- **Zabezpieczenie**: przejście wszystkich 5 utworów otwiera następny etap niezależnie od gwiazdek.
- Po otwarciu następnego etapu stare utwory dalej można grać (poprawa gwiazdek = dopłata).
- **Rywal-duch**: przy utworze z zapisanym duchem (najlepszy przebieg innego gracza w tej samej tabeli pad / strum) przycisk WYZWIJ RYWALA. Wygrana daje premię +50% wypłaty utworu, raz na utwór; przegrana z duchem niczego nie zabiera.

## Między etapami

Po zaliczeniu etapu sekwencja ekranów z tekstem i grafiką obok:

1. **Podsumowanie trasy**: historyjka zależna od wyniku etapu (świetnie: ≥ 20★, dobrze: 12–19★, ledwo: zaliczony przez 5 przejść). Kilka wersji tekstu na wynik i etap, losowanych.
2. **Kontrakt sponsora**: losowa wymyślona firma z listy, przedpłata następnego etapu (Ultcoiny, większa przy lepszym wyniku), zaproszenie do miejsca następnego koncertu.
3. **Zdarzenie** (losowe, do przyjęcia albo odrzucenia; utwór spoza puli kampanii, z poziomu etapu ±1):
   - **Publiczność domaga się utworu** (prośba z sali): zwykła wypłata + premia za zadowolenie publiczności.
   - **Sponsor płaci za utwór**: wypłata ×1,5 – ×2.
   - **Radio na żywo**: utwór z Precyzją (węższe okna), premia za wynik.
   - **Zakład z rywalami**: zagraj utwór z rywalem-duchem; wygrana = duża premia, przegrana = strata części stawki.
   - **Awaria nagłośnienia**: utwór w tempie 110% („perkusista się spieszy”), premia za przetrwanie.
   - **Koncert charytatywny**: bez wypłaty, ale „sława” (wyższa przedpłata następnego sponsora).
4. **Nowe miejsce**: nazwa i grafika miejsca następnego etapu.

Po etapie 8: **propozycja na koniec trasy**: losowy utwór z biblioteki o poziom trudniejszy niż kampania (z łatwiejszych utworów tego poziomu, bo sam poziom jest wyzwaniem, autor 2026-12-18; ekspert: najtrudniejsza część puli; zawsze spoza kampanii) za dużą wypłatę; potem ekran końca trasy ze statystykami całej kampanii. Ukończoną kampanię można dalej przeglądać i poprawiać gwiazdki.

## Ultcoiny (propozycja do strojenia)

- Wypłata za utwór = podstawa za gwiazdki × mnożnik poziomu × mnożnik etapu.
- Podstawa: 1★ 25, 2★ 60, 3★ 120, 4★ 300, 5★ 600 UC.
- Poziom (od 0.5.38, autor: na średnim zarabiało się więcej niż na trudnym): łatwy ×0,375, średni ×0,75, trudny ×2, ekspert ×2,5. Na trudnym typowe jest 3★, na średnim 5★, więc sam dodatek 25% nie wystarczał.
- Etap: ×(1 + 0,25 × (etap − 1)), czyli etap 8 = ×2,75.
- Długość (autor 2026-12-18, 0.4.61): utwory od 6 minut płacą × (długość / 4 minuty), np. 6 min ×1,5, 8 min ×2, album 31 min ×7,7 (najwyżej ×15); krótsze ×1.
- Poprawa gwiazdek płaci różnicę między nową a starą wypłatą.
- Przedpłata sponsora: 200 × etap × (1,5 / 1 / 0,6 wg wyniku etapu).
- Premie: rywal +50%, zdarzenia ×1,5–2, propozycja na koniec ×3.
- Przykład (ekspert, same 4★): etap 1 = 5 × 450 = 2250 UC, etap 8 ≈ 6190 UC; cała kampania rzędu 50–80 tys. UC.
- Konto gracza = suma ze wszystkich kampanii; każda kampania pamięta własny zarobek. Ikonka Ultcoina: grafika do zrobienia (prompt niżej).

## Zapis i baza

- Tabela `campaigns`: id, profil, nazwa, instrument, poziom, ziarno, utwory etapów (JSON), etap bieżący, zdarzenia (JSON), Ultcoiny kampanii, utworzona, ostatnia gra, ukończona.
- Tabela `campaign_songs`: kampania, etap, utwór, najlepsze gwiazdki, najlepszy wynik, wypłata dotąd, rywal pokonany.
- Wyniki utworów kampanii lądują jak zwykłe w `scores` (z analizą, sekcjami, przebiegiem) z kolumną `campaign` (jak `setlist`), więc /stats i duchy działają bez zmian.
- Konto: `profiles.ultcoins` (albo suma z kampanii) i dziennik wypłat `ultcoin_log` (skąd, ile, kiedy), żeby dało się to później wydawać i sprawdzać.
- Dziennik zdarzeń: `campaignStart`, `campaignPlay` (utwór w kampanii), `campaignStage` (zaliczony etap), `campaignEvent`, `campaignRival`, `campaignFinish`. Widać je w /admin i w dzienniku w grze.
- Liczba kampanii bez limitu (autor 2026-12-18, 0.4.63; wcześniej do 20); usuwanie kampanii z potwierdzeniem (wyniki w `scores` zostają).

## Ekrany

- Menu główne: **KAMPANIA** (nad GRAJ SOLO). Lista kampanii gracza (nazwa, instrument, poziom, etap, Ultcoiny, ostatnia gra) + NOWA KAMPANIA; Del usuwa.
- Nowa kampania: NAZWA (losowa propozycja, Enter = wpisanie własnej, ← → = inna losowa), INSTRUMENT, POZIOM, START.
- Ekran etapu (opis wyżej), panel statystyk kampanii (← → zakładki): Ultcoiny, gwiazdki, wynik łączny, celność, combo, pełne combo, przegrane, czas gry, zadowolenie publiczności (średni pasek publiczności z utworów; trzeba go zacząć zapisywać), postęp etapów.
- Wyniki utworu w kampanii: dodatkowo wypłata (animowany licznik UC) i postęp etapu.
- Profil gracza (w grze i na /stats): stan konta Ultcoinów.
- /stats: zakładka Kampanie (kampanie graczy, postęp, zarobek, ranking po Ultcoinach).

## Treści do przygotowania

- **Nazwy kampanii**: ok. 150 par PL / EN w klimacie przykładów autora (trasa, przester, struny, wzmacniacze, humor o pudłach i nadgarstkach); bez powtórzeń w kampaniach jednego gracza, dopóki starczy.
- **Sponsorzy**: ok. 80 wymyślonych firm (struny, wzmacniacze, napoje energetyczne, busy, kable, kostki), z krótkim opisem do kontraktu.
- **Miejsca**: 8 poziomów × ok. 10 miejsc, od „Remiza OSP na wsi”, „Urodziny wujka w ogródku” przez kluby i festiwale po stadiony i „Koncert na orbicie”.
- **Historyjki**: szablony tekstów na każdy etap i wynik (świetnie / dobrze / ledwo) oraz na zdarzenia, w PL i EN.
- **Grafiki** (prompty do Gemini jak przy scenie KLUB, w `local/prompty/kampania/`): 8 miejsc (po jednym na poziom), kontrakt sponsora, start trasy, zdarzenia (prośba publiczności, radio, awaria, rywale), koniec trasy, ikonka Ultcoina (moneta z kostką gitarową i błyskawicą, kilka rozmiarów). Od 0.5.2 ilustracje trasy i moneta są wektorowe. Dawne prompty pikselowe traktować jako archiwalne.

## Osiągnięcia kampanii (autor 2026-12-17)

Kampania dokłada własne osiągnięcia do listy z 0.4.43 (`ACHIEVEMENTS` w `server/progress.mjs`, liczone wstecz jak reszta). Tylko za **ukończenie kampanii** i **zarobione Ultcoiny**, nie za poziom gracza:

- **Ukończenie**: pierwsza ukończona kampania („Pierwsza trasa”), 3 i 10 ukończonych kampanii, kampania ukończona bez żadnej przegranej, przyjęta i zagrana propozycja na koniec trasy, wszystkie utwory kampanii na 5★.
- **Pieniądze**: łączny zarobek 10 tys., 50 tys., 100 tys., 500 tys. i 1 mln UC; 40 tys. UC w jednej kampanii (od 0.5.38, wcześniej 100 tys.); wydatki w sklepie 50 tys., 100 tys. i 200 tys. UC.
- Liczone z tabel `campaigns` i `ultcoin_log` (data zdobycia = chwila ukończenia albo wypłaty, która przekroczyła próg); dymek w grze i karta na stronie gracza na /stats jak przy pozostałych osiągnięciach (nowa grupa `campaign`).

## Kolejność budowy (wersje 0.4.x)

1. **Dane**: miara trudności partii w skanie (`SCAN_VERSION`), generator trasy, wypłaty i próg etapu (czyste funkcje + testy), listy nazw, sponsorów i miejsc (PL / EN). **Zrobione w 0.4.48**: `src/game/difficulty.ts` (`chartRating`, `PartInfo.rating`, `SCAN_VERSION` 3), `src/game/campaign.ts` (trasa, wypłaty, próg, sponsor), `src/game/campaignContent.ts` (163 nazwy, 81 sponsorów, 8 × 10–11 miejsc). Pomiar na bibliotece autora: 358 partii eksperckich od 0,76 (In the End) do 13,34 (Eruption), średnia rośnie z `diff_guitar`; trasa z ziarnem 12345 ma średnie etapów 3,5 → 10,1.
2. **Serwer**: tabele, trasy API (lista, nowa, zapis postępu, usuwanie), konto Ultcoinów, dziennik; testy serwera. **Zrobione w 0.4.52**: tabele `campaigns`, `campaign_songs`, `ultcoin_log`, kolumna `scores.campaign`; trasy `/api/campaigns` (GET lista + konto, POST nowa), `/api/campaigns/:id` (GET, PATCH nazwa / zamiana utworu, DELETE), `/:id/play` (wpis w dzienniku), `/:id/result` (wypłata liczona przez serwer, etap, sponsor, koniec); `ultcoins` w `/api/me`; zasady w `server/campaignRules.mjs` (wspólne z grą). Zdarzenia i premie (rywal, propozycja na koniec) dojdą w kroku 4 (kolumna `events` czeka).
3. **Ekrany podstawowe**: KAMPANIA w menu, lista, nowa kampania, ekran etapu, granie utworu z zapisem i wypłatą, wyniki z Ultcoinami, autozapis. **Zrobione w 0.4.53**: kampanie należą do profilu głównego; ikonka Ultcoina na razie zastępcza (pikselowa moneta `ucIcon`), grafiki miejsc i licznik UC na wynikach (animowany) dojdą w krokach 4 i 6.
4. **Między etapami**: historyjka, sponsor, miejsce, zdarzenia, rywal-duch, propozycja na koniec, ekran końca trasy. **Część A zrobiona w 0.4.58**: historyjki (początek, po etapie wg oceny, finał), kontrakt sponsora, nowe miejsce, koniec trasy z liczbami, obrazki zastępcze z kodu. **Część B zrobiona w 0.4.63**: jedno zdarzenie po każdym etapie (kolejność rodzajów z ziarna, bez powtórek), rywal-duch pod F4 / View, propozycja na koniec. Ustalone przy budowie: publiczność do +50% wg średniego paska, radio do +100% wg celności, awaria + wypłata jak za 3★, zakład ze stawką = wypłata za 3★ pobieraną przy przyjęciu (wygrana oddaje ×3 i płaci za utwór, przegrana oddaje pół), charytatywny +20% następnej przedpłaty za każdą ★, koniec ×3. Nieudane podejście można powtórzyć (poza zakładem); dograny występ rozlicza się raz. Gdy na żadnym pasującym utworze nie ma ducha innego gracza, zakład zamienia się w prośbę publiczności.
5. **Statystyki**: panel kampanii, Ultcoiny w profilu, zakładka na /stats, dziennik w /admin. **Zrobione w 0.4.66**: zakładka STATYSTYKI za etapami, stan konta w menu PROFILE i na stronie gracza, zakładka Kampanie na /stats (ranking Ultcoinów, trasy ze szczegółami), średni pasek publiczności zapisywany przy wyniku; dziennik miał wpisy kampanii już od kroku 2.
6. **Grafiki**: prompty dla autora, wpięcie gotowych grafik i ikonki Ultcoina.
7. **Sklep**: katalog, zakupy na serwerze, ekran SKLEP z podglądem, przedmioty bez grafik; potem te z grafikami. **Część A zrobiona w 0.4.70**: kolory nicku, motywy toru, kolor Ultra, iskry, tytuły. **0.4.71**: 90 rzeczy, wyższe ceny, losowy wygląd, światła sceny w kolorze Ultra, sklep na /stats. Zostało: ramki i odznaki nicku, efekt pełnego combo, pasek publiczności, dźwięki, baner i akcent strony gracza, rzeczy z grafikami autora.
8. **Osiągnięcia kampanii**: ukończenie i zarobione Ultcoiny (sekcja wyżej), razem z krokiem 5 albo zaraz po nim. **Zrobione w 0.4.69** (12 osiągnięć, wstecz, zostają po usunięciu kampanii).

Niezależnie od kampanii: **logowanie na /stats i „Mój profil”** (sekcja niżej), część darmowa w dowolnej chwili, płatne style ze sklepem.

## Sklep za Ultcoiny (propozycja, autor 2026-12-17: „żeby dało się coś kupować dla profilu”)

### Zasady

- **Tylko wygląd i zabawa, nigdy przewaga.** Nic z kupionych rzeczy nie zmienia okien trafień, punktów, paska publiczności ani gwiazdek, więc tabele wyników zostają uczciwe.
- **Nic, co dziś jest za darmo, nie trafia za kasę.** Obecne tła, kolory, paleta dla daltonistów, lustro, modyfikatory i tryby zostają dostępne dla wszystkich.
- Zakupy należą do profilu (serwer), przedmioty zakłada się w profilu gracza (jak ustawienia gracza), więc działają na każdym urządzeniu i w grze wieloosobowej na torze tego gracza.
- Ceny tak, żeby jedna kampania na poziomie trudnym starczała na kilka rzeczy, a całość wymagała kilku kampanii: drobiazgi 1–3 tys. UC, średnie 5–15 tys., duże 20–40 tys.

### Pomysły (od najłatwiejszych do zrobienia)

**Bez nowych grafik (kolory i efekty w kodzie):**
- **Motywy toru**: kolor deski, linii i krawędzi toru (neon, chrom, lawa, las, retro CRT z liniami skanowania).
- **Kolor Ultra**: zamiast błękitu złoto, fiolet, zieleń toksyczna, tęcza.
- **Iskry trafień**: kształt i kolor (gwiazdki, płomienie, nuty, piksele, konfetti przy każdym trafieniu).
- **Efekt pełnego combo / rekordu**: fajerwerki, błyskawice, deszcz Ultcoinów na ekranie wyników.
- **Kolor nicku** (autor 2026-12-18): do kupienia za Ultcoiny w wielu wariantach, od tanich do drogich:
  - jednolite kolory z palety (kilkanaście odcieni, sprawdzonych pod czytelność na ciemnym tle gry i /stats);
  - gradienty (np. zachód słońca, neon, lód, ogień);
  - efekty: poświata, połysk przesuwający się po literach, tęcza, animowane płomienie (najdroższe).
  Gracz zakłada jeden kupiony kolor (zapis w profilu na serwerze, `PlayerPrefs.cosmetics.nickColor`) i **ten wybrany kolor widać zawsze i wszędzie**: w grze (menu główne, „Kto gra?”, lobby, HUD i tory w grze wieloosobowej, wyniki, najlepsze wyniki, setlisty, dymki na żywo, kampania) i na /stats (każde miejsce z nickiem, przez wspólną funkcję `nickLink`). Bez kupionego koloru zostaje dzisiejsze zachowanie (`playerColor`: kolory nut, potem losowe odcienie). W grze wieloosobowej, gdy dwóch graczy ma ten sam kolor, gra rozróżnia ich tylko na czas meczu (np. obwódka), nie zmieniając koloru. Serwer podaje założony kolor przy nicku w publicznych danych (jak wersję grafiki profilu), więc /stats i gra rysują go bez dodatkowych zapytań. Kupionych kolorów nie traci się; można je przełączać w SKLEP → PROFIL i na /stats w „Moim profilu”.
- **Ramka nicku i odznaka przy nicku** (np. czaszka, płomień, korona, kostka gitarowa) w tabelach wyników, lobby i na /stats.
- **Tytuł gracza** pod nickiem („Garażowy Bandyta”, „Pogromca Akordów”, „Legenda Remizy”); część tytułów tylko z osiągnięć (krok 6 planu 0.5), część do kupienia.
- ~~Pasek publiczności: inne kolory i wypełnienie~~ (skreślone przez autora 2026-12-23).

**Z nowymi grafikami autora (Gemini jak przy scenie KLUB):**
- **Krążki progów i nuty**: inne zestawy arkuszy (`frets.webp`, `notes*.webp`) w tym samym układzie (metal, kryształ, cukierki, czaszki); gra ma już podmianę arkuszy.
- **Awatar profilu**: obrazek przy nicku w menu, lobby, profilu i na /stats.
- **Belka i odznaka rangi na wynikach**: inne grafiki banera i skrzydeł.
- **Gitara gitarzysty na scenie KLUB**: inny kolor gitary (wymaga nowych klatek z Wan, więc później).
- **Nowe tła sceny**: gdy powstaną nowe sceny (autor odłożył), mogą być do kupienia albo do odblokowania w kampanii; obecne zostają za darmo.

**Strona profilu gracza na /stats (autor 2026-12-17: „profil w stats też do dostosowania za gotówkę”):**
- **Baner u góry profilu**: tło z gradientem albo motywem (neon, płomienie, scena, kosmos, kaseta), później grafiki autora; animowane warianty droższe.
- **Kolor akcentu strony**: ramki kart, wykresy i przyciski profilu w wybranym kolorze (wykresy tylko z palet sprawdzonych walidatorem kolorów, żeby zostały czytelne).
- **Ramka i efekt awatara**: poświata, płomienie, błyskawice, obracająca się płyta.
- **Gablota**: wybrane przez gracza najlepsze wyniki, osiągnięcia i trofea kampanii (bus, ukończone trasy) w kolejności, którą sam ustala; więcej miejsc w gablocie do kupienia.
- **Opis „o mnie”** (krótki tekst, za darmo) i **ulubiony utwór** z biblioteki z okładką w nagłówku.
- **Naklejki**: pikselowe naklejki rozrzucone na banerze (kostka, wzmacniacz, czaszka, serce, Ultcoin).
- **Plakietka zespołu**: nazwa i logo zespołu z kampanii przy nicku.
- **Licznik Ultcoinów na profilu**: zawsze widoczny (za darmo), ze złotym wyglądem dla najbogatszych.
- Ustawienia profilu zmienia się w grze (ekran SKLEP → zakładka PROFIL, podgląd na żywo) **albo na /stats po zalogowaniu** (sekcja niżej); serwer sprawdza, czy rzecz jest kupiona. Kupuje się zawsze za Ultcoiny zarobione w grze.

**Dźwięk (skreślone przez autora 2026-12-23):**
- **Dźwięk pudła** (kilka wariantów: stłumiona struna, zgrzyt, „buczenie” publiczności), dźwięki menu w innym stylu, okrzyk publiczności przy pełnym combo.

**Do kampanii (bez wpływu na wynik):**
- **Nazwa i logo zespołu** na ekranie LED sceny KLUB i w historyjkach kampanii.
- **Bus koncertowy** jako „trofeum” w panelu kampanii (kolejne ulepszenia: stary van → bus → autokar z naczepą); czysto kolekcjonerskie, widoczne w profilu i na /stats.
- **Kampania z wyzwaniem** (np. „Trasa bez pudła”, tylko ulubione, odwrócona kolejność etapów): odblokowanie nowego rodzaju trasy za Ultcoiny po ukończeniu pierwszej kampanii.

### Jak to zbudować

- Katalog przedmiotów w kodzie (`src/game/shop.ts`: id, kategoria, cena, nazwa PL / EN, co zmienia), testy cen i kategorii.
- Serwer: tabela `purchases` (profil, przedmiot, cena, data), saldo = zarobione (`ultcoin_log`) − wydane; zakup w jednej transakcji (sprawdzenie salda), wpis w dzienniku `shopBuy`. Zwrotów nie ma (albo „sprzedaż” za połowę ceny, do decyzji).
- Ustawienia gracza: założone przedmioty (`PlayerPrefs.cosmetics`: motyw toru, Ultra, iskry, kolor nicku, ramka, tytuł…).
- Ekran SKLEP w menu (przy profilu): zakładki kategorii, podgląd na żywo (tor z przykładowymi nutami, nick w ramce), cena, KUP / ZAŁÓŻ; saldo Ultcoinów u góry.
- /stats: nick z kolorem, ramką i tytułem wszędzie; strona profilu gracza (powstaje w kroku 6 planu 0.5) z banerem, akcentem, gablotą i naklejkami z zakupów, kolekcja kupionych rzeczy.
- Kolejność: najpierw rzeczy bez grafik (motywy toru, Ultra, iskry, kolor nicku, ramka, tytuł), potem awatary i zestawy nut, gdy autor zrobi grafiki.

## Logowanie na /stats i „Mój profil” (autor 2026-12-17)

Gracz loguje się na /stats tym samym nickiem i hasłem co w grze i zarządza **swoim** profilem. Da się to zrobić niezależnie od kampanii (część darmowa nawet przed nią).

- **Logowanie**: przycisk ZALOGUJ w nagłówku /stats (nick + hasło, ta sama blokada po 5 złych hasłach co w grze), osobny token strony (`sessionStorage`, jak panel administratora); WYLOGUJ. Zalogowany widzi przy swoim nicku przycisk „Mój profil”.
- **Mój profil, za darmo**:
  - **grafika profilu (awatar)**: wybór pliku, przycięcie do kwadratu i zmniejszenie w przeglądarce (np. 128×128 webp, do 64 KB), zapis na serwerze w tabeli `profile_look`; widoczna na stronie gracza, w tabeli graczy, a w grze przy nicku w menu, w lobby i w „Kto gra?”;
  - **opis „o mnie”** (do 300 znaków, zwykły tekst) i **ulubiony utwór** z biblioteki serwera;
  - **zmiana hasła** (stare + nowe) i lista zalogowanych urządzeń z wylogowaniem;
  - podgląd, jak profil widzą inni.
- **Mój profil, za Ultcoiny z gry** (sklep, sekcja wyżej): baner, kolor akcentu, ramka i efekt awatara, naklejki, gablota, style opisu (kolor, czcionka, ramka tekstu), kolor nicku, tytuł. Na /stats pokazujemy kupione rzeczy do założenia i resztę jako podgląd z ceną; kupuje się w grze (albo na /stats, jeśli sklep dostanie stronę WWW, do decyzji).
- **Bezpieczeństwo i porządek**: tylko obrazki (sprawdzany nagłówek pliku, ponowne kodowanie w przeglądarce i limit rozmiaru na serwerze), opis jako zwykły tekst; administrator w /admin może usunąć awatar albo opis gracza (wpis w dzienniku). Dziennik: `profileLook` (zmiana wyglądu), `statsLogin`.
- **Nick zawsze prowadzi do profilu** (autor 2026-12-18): każde miejsce na /stats, które pokazuje nazwę gracza (Wyniki, Najlepsze wyniki, Ostatnio grane, Teraz gra, Kooperacja, Setlisty i ich przebiegi, okno szczegółów wyniku, później kampanie i rankingi Ultcoinów), ma nick jako link do strony gracza `#player=<nick>`. Wyjątki: goście bez profilu i profile usunięte (zwykły tekst). Jedna funkcja w `src/web/stats.ts` (np. `nickLink(nick)`) używana wszędzie, żeby nowe widoki dostawały link same; w /admin nick prowadzi do szczegółów profilu w panelu.
- **Kolejność**: najpierw logowanie, awatar, opis i ulubiony utwór (osobna wersja 0.4.x, może być przed kampanią), potem płatne style razem ze sklepem. Linki nicków do profilu można zrobić od razu (strona gracza już jest od 0.4.43).

## Znajomi, szybka gra i nowe zdarzenia (autor 2026-12-23, 0.5.76–0.5.79)

- **Kampania dla 2–4 graczy**: kampania należy do jednego gracza, ale przed utworem może dodać do trzech znajomych. Do kampanii liczy się tylko jego wynik, a każdy zalogowany gracz dostaje wypłatę za własny wynik i poziom.
- **Zarobek w szybkiej grze**: 50 / 100 / 150 / 200 UC za ukończony utwór (łatwy / średni / trudny / ekspert), za niebieskie gwiazdki drugie tyle. Powtórka tego samego utworu w tym samym dniu płaci połowę.
- **Zdarzenia**: telewizja (5★ ×2,5, mniej ×0,5), krytyk (celność od 97% ×2, od 93% ×1,5, niżej ×0,75), ulica (od ×0,5 do ×2 za zadowoloną publiczność). Rodzaje nie powtarzają się w jednej trasie.
- **Teksty**: przygody w drodze, nagłówki gazet i drobny druk w umowach.

## Otwarte pytania (na później)

- Czy przy bardzo dużej bibliotece pozwolić wybrać gatunek / ulubione jako pulę kampanii.
