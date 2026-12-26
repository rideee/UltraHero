# Plan: płynniejsza gra bez utraty jakości

Stan (2026-12-23, 0.5.72): **punkty 1 i 2 zrobione**, punkty 3–5 czekają na liczby z laptopa i decyzję autora. Poziom wybiera sama gra, a gracz może go zmienić. Zrobione wcześniej: automatyczna ostrość sceny, limit klatek i oszczędniejsza publiczność (0.5.70), dowolny limit, płaski mnożnik i te same ustawienia w launcherze (0.5.71).

0.6.25: gracz sam ustawia najwyższą liczbę klatek koncertu (KLATKI KONCERTU), a scena rysuje się pasami w kolejnych klatkach. Pomiary w `docs/status.md`. 0.6.26: CO DRUGA KLATKA do wyboru na każdym monitorze, a automatycznie na szybkich znów w całości.

## Co ile kosztuje

RTX 4070, 1920×1080, zwykły kadr, Ultra włączone. Ta sama klatka rysowana wiele razy pod pełnym obciążeniem karty, cała trwa 1,66 ms. Udziały nie sumują się do 100%, bo elementy się zasłaniają, a światła liczą się na wszystkich powierzchniach.

| Element | Ile klatki zabiera | Uwagi |
|---|---|---|
| Podłoga, ściana, wzmacniacze, perkusja, kratownice | ok. 36% | drogie, bo każdy piksel liczy wszystkie lampy |
| Dziewięć świateł (w tym pięć reflektorów) | ok. 25% | trzy reflektory mniej = ok. 13% |
| Wygładzanie krawędzi sceny (MSAA ×4) | ok. 26% | ×2 zamiast ×4 oddaje ok. 11% |
| Zespół | ok. 17% | pięć szczegółowych postaci |
| Publiczność i tancerki | ok. 13% | **w ujęciu zza zespołu ok. 53%** |
| Snopy światła i poświaty | ok. 3% | nie ma co ruszać |
| Ściany sali | ok. 0% | w zwykłym kadrze prawie ich nie widać |

Inne porównania w tych samych warunkach:

- Ostrość sceny „Niska”: klatka krótsza o ok. jedną trzecią.
- Statyczny obraz zamiast koncertu: klatka krótsza o ok. dwie trzecie.
- Nuty 2D zamiast 3D: bez zauważalnej różnicy na tej karcie i na starym laptopie autora (ok. 40 kl./s w niskiej jakości w obu wersjach).
- **Procesor sztucznie spowolniony 6 razy:** koncert 72 kl./s, statyczny obraz 240 kl./s. Na starym laptopie koncert hamuje więc też procesor, a nie tylko karta. Niższa rozdzielczość tego nie naprawi, mniej ruchomych postaci tak.

To pomiar na mocnej karcie. Na zintegrowanej proporcje mogą być inne, dlatego krok 1 zaczyna się od zebrania liczb z laptopa.

## Po pomiarach zgubionych klatek (2026-12-25, 0.6.10)

Od tej wersji gra sama zapisuje spóźnione klatki, a test wydajności gra utwór próbny ze wszystkim, co może się pojawić. Aplikacja, 5120×1440, limit 120, jakość wysoka:

| Utwór | Przed | Po |
|---|---|---|
| Próbny, 42 s | 13 zgubionych, najgorsze pół sekundy 102–112 kl./s | 0 zgubionych, 120 kl./s |
| Raining Blood, ekspert, 219 s | 72 zgubione, 110 kl./s | 6 zgubionych, 114 kl./s |
| My Happy Ending, ekspert, 253 s | nie mierzono | 5 zgubionych, 116 kl./s |

Przyczyny: obrazki zegara i czasu wysyłane na kartę co sekundę oraz publiczność zza zespołu z trójkątami mniejszymi niż piksel. Zostały pojedyncze klatki, które zatrzymuje coś poza grą. Punkty 3–6 są mniej pilne.

### Po 0.6.11 (2026-12-25)

Pierwszeństwo procesów gry przed programami w tle. „Raining Blood”: 0 zgubionych klatek. „My Happy Ending”: 13 i 5 w dwóch przebiegach, za każdym razem w innych miejscach. Dlaczego karta zajęta w połowie i tak gubi klatki: zajętość to średnia, a liczy się każda klatka z osobna. Przy 120 kl./s ma ona 8,3 ms na przejście przez grę, silnik okna, kartę i system. Gdy choć jedno z nich raz się zatrzyma, monitor pokazuje poprzedni obraz, a wolna moc karty nie pomaga.

### Po 0.6.24 (2026-12-25): punkty 3, 5 i 6 zrobione

- **Scena rzadziej niż nuty (6):** od ok. 165 kl./s. Utwór próbny, 240 Hz, bez limitu, cztery przebiegi: 178 i 170 zgubionych klatek zwykle, 10 i 7 z rzadszą sceną. Średni czas karty 3,3 → 1,6 ms. Przy limicie 120 nic się nie zmienia, bo scena miałaby tylko 60 kl./s.
- **Światło (3):** lampy liczą się tylko tam, gdzie świecą, bez zmiany obrazu: 16–20% krótsza klatka. Wypalanie światła w teksturach niepotrzebne.
- **Wyostrzanie (5):** druga część FSR 1 (RCAS), bez mierzalnego kosztu.
- **Procesor (4):** rzadsza scena zdejmuje połowę jego pracy przy scenie. Przeliczanie położeń nieruchomych rzeczy to 0,05 ms, więc zostaje jak było.

## Propozycja, od najlepszego stosunku zysku do pracy

### 1. Jedno ustawienie JAKOŚĆ i próba przy pierwszym uruchomieniu (zrobione, 0.5.72)

Dziś słaby komputer startuje z pełnym koncertem i gracz sam musi znaleźć właściwe opcje.

| | Niska | Średnia | Wysoka (jak dziś) |
|---|---|---|---|
| Tło | statyczny obraz | koncert | koncert |
| Nuty | 3D (od 0.5.74) | 3D | 3D |
| Publiczność | – | połowa | pełna |
| Tancerki | – | tak | tak |
| Reflektory | – | 2 | 5 |
| Wygładzanie sceny | – | ×2 | ×4 |

- Gra przy pierwszym uruchomieniu przez parę sekund mierzy koncert i proponuje poziom. Wybór zostaje do zmiany w ustawieniach i w launcherze.
- Zmiana pojedynczej opcji pokazuje „Własna”.
- Gdy klatki giną mimo najniższej ostrości, gra po utworze proponuje niższy poziom, zamiast tylko rozmazywać scenę.

### 2. Osobne opcje sceny (zrobione, 0.5.72)

- **PUBLICZNOŚĆ:** pełna, połowa, tylko pierwsze rzędy, brak.
- **TANCERKI:** włączone, wyłączone.
- **UJĘCIA KAMERY:** wszystkie albo tylko od strony widowni. Najdroższe jest ujęcie zza zespołu (ok. 1,6 raza więcej niż zwykłe), więc to tani sposób na równe klatki.
- **WYGŁADZANIE KRAWĘDZI:** ×4, ×2, brak.

Wszystko na komputer, nie na profil, w jednym miejscu z ostrością i limitem.

### 3. Lżejsze światło bez zmiany wyglądu

Największa oszczędność, której gracz nie powinien zauważyć, ale wymaga pracy i porównania zrzutów.

- **Podłoga, ściana, kratownice i wzmacniacze** mają światło stałe wypalone w teksturze, a na żywo liczą tylko kolor lamp. Zysk najwyżej ok. 25% klatki.
- **Reflektor tylko dla swojego muzyka.** Dziś każdy z pięciu liczy się dla każdego piksela sceny.
- **Prostszy materiał** tam, gdzie nie widać połysku (three.js: `MeshLambertMaterial` zamiast `MeshStandardMaterial`).

### 4. Mniej pracy procesora

- Ruch postaci na scenie liczony co drugą klatkę powyżej 120 kl./s, a na poziomie średnim zawsze. Nuty dalej w każdej klatce.
- Muzycy poza kadrem bez liczenia kości.
- Łączenie nieruchomych części sceny w mniej obiektów (dziś jest ich ponad sto).
- Lżejsze wersje wokalistów do zwykłego kadru: ich pliki mają 6,7 i 7,7 MB, reszta zespołu 1–4 MB.

### 5. Lepsze powiększanie obrazu sceny

Przy ostrości poniżej 100% scena jest dziś zwyczajnie rozciągana. AMD FSR 1 robi to z wyostrzeniem krawędzi, ma otwarty kod i istnieją przeróbki dla WebGL. Wtedy 70% ostrości wyglądałoby bliżej pełnej. Dodatkowe przejście też kosztuje, więc decyduje pomiar na laptopie. Napisy i nuty zostają w pełnej rozdzielczości ekranu.

### 6. Scena rzadziej niż nuty (najciekawszy pomysł, 2026-12-23)

Scena i tor rysują się dziś do osobnych obrazów, ale oba w każdej klatce. Tor jest tani, scena droga. Gdyby scena odświeżała się co drugą klatkę, a nuty zawsze, to:

- przy 240 Hz scena miałaby 120 kl./s, czego przy ruchu muzyków nie widać, a nuty dalej 240,
- przy 60 Hz scena zostaje w każdej klatce, więc nic się nie zmienia,
- na słabym komputerze scena mogłaby mieć 30 kl./s, a nuty 60, zamiast wszystkiego po 40.

Obraz sceny już leży w osobnej teksturze (`backTarget`), więc pominięta klatka to samo naklejenie poprzedniej. Ruch postaci i publiczności też liczyłby się rzadziej, więc odpoczywa również procesor.

**Ryzyko:** klatki byłyby na przemian ciężkie i lekkie. Jeśli ciężka nie zmieści się w czasie jednego odświeżenia monitora, zysk będzie mniejszy. Dlatego najpierw próba z pomiarem zgubionych klatek w 5120×1440 przy 240 Hz, a dopiero potem opcja dla graczy. Przejazdy kamery i rozbłyski Ultra trzeba obejrzeć osobno.

## Natywna rozdzielczość

Już tak jest: nuty, tor i napisy rysują się w pełnej rozdzielczości monitora, a scena w tej samej pomnożonej przez OSTROŚĆ SCENY. Obniżanie rozdzielczości całej gry pogorszyłoby nuty, a tor jest tani. Na bardzo słabym komputerze można dodać do niskiej jakości tor w 75%, jeśli liczby z laptopa to uzasadnią.

## Czego nie proponuję

- **WebGPU:** testy na forum three.js pokazują dziś wolniejszy procesor i pierwszą klatkę przy wielu obiektach.
- **Cienie w czasie rzeczywistym:** nie ma ich i nie dokładamy.
- **Mniej snopów światła:** kosztują ok. 3%, a robią klimat.

## Kolejność i sprawdzenie

1. Liczby z laptopa (F3 w trzech ustawieniach): koncert, statyczny obraz, statyczny obraz z nutami 2D. Do tego nazwa karty.
2. Opcje sceny (punkt 2), potem JAKOŚĆ (punkt 1), bo z nich korzysta.
3. Światło (punkt 3) i procesor (punkt 4), każde z pomiarem i zrzutami przed i po.
4. FSR tylko wtedy, gdy laptop dalej potrzebuje niskiej ostrości.

**Po testach autora (2026-12-23)** wydajność nie jest pilna: 120 kl./s trzyma równo, 4K na średniej 60, laptop w niskiej ok. 40. Gdy wrócimy do tematu, zacząć od punktu 6, bo daje najwięcej bez zmiany wyglądu, potem punkt 4 i 3.

Cel: równe 60 kl./s na zwykłym laptopie z ostatnich lat w jakości średniej, a na starym w niskiej. Na monitorze 240 Hz pełna ostrość także w Ultra.

## Źródła

- [MDN: dobre praktyki WebGL](https://developer.mozilla.org/en-US/docs/Web/API/WebGL_API/WebGL_best_practices) (mniejszy bufor, poziomy jakości)
- [forum three.js: światła a wydajność](https://discourse.threejs.org/t/point-lights-and-performance-revisited/49316)
- [forum three.js: WebGPU przy wielu obiektach](https://discourse.threejs.org/t/webgpurenderer-2x-slower-cpu-and-5-10x-slower-first-frame-than-webglrenderer-on-many-mesh-scenes-r183-same-on-both-backends/91904)
- [AMD FSR 1](https://gpuopen.com/manuals/fidelityfx_sdk/techniques/super-resolution-spatial/), [FSR w three.js](https://discourse.threejs.org/t/integrating-fsr-support-into-three-js-using-postprocess/66689)
