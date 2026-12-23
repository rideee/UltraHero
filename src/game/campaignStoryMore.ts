// Dalsze teksty kampanii (0.5.79): dokładane do list z `campaignStory.ts` i `campaignGigs.ts`, plus trzy nowe rodzaje:
// przygoda w drodze, nagłówek prasowy po koncercie i drobny druk w umowie. Po polsku o zespole, bez płci gracza.
// SPDX-License-Identifier: GPL-3.0-or-later
import type { GigKind, StageGrade } from './campaign';
import type { Bilingual } from './campaignContent';

const n = (pl: string, en: string): Bilingual => ({ pl, en });

export const MORE_INTRO: readonly Bilingual[] = [
  n('Wróżka z jarmarku zobaczyła w kuli osiem scen, dużo dymu i mandat za parkowanie. Mandat już przyszedł. „{name}” zaczyna się zgodnie z planem.', 'A fortune teller saw eight stages, lots of smoke and a parking ticket. The ticket has already arrived. “{name}” starts right on schedule.'),
  n('Zespół miał zagrać jeden koncert i wrócić na kolację. Kolacja wystygła, bus ruszył, a na masce ktoś napisał palcem „{name}”.', 'The band was going to play one show and be home for dinner. Dinner is cold, the van is moving, and somebody has written “{name}” in the dust on the bonnet.'),
  n('Wszystkie oszczędności poszły na jeden dobry kabel. Reszta sprzętu jest pożyczona, a „{name}” ma to spłacić. Z odsetkami i z bisem.', 'All the savings went into one good cable. The rest of the gear is borrowed, and “{name}” has to pay it back. With interest and an encore.'),
  n('Menedżer odszedł do zespołu weselnego, zostawiając notes z numerami i jedną radę: „głośniej”. Na tej radzie stoi cała „{name}”.', 'The manager left for a wedding band and left behind a notebook of phone numbers and one piece of advice: “louder”. “{name}” is built on that advice.'),
  n('Plan był prosty: osiem przystanków, zero spóźnień. Bus nie odpalił za pierwszym razem, więc plan jest już ciekawszy. Rusza „{name}”.', 'The plan was simple: eight stops, no delays. The van did not start the first time, so the plan is already more interesting. Here goes “{name}”.'),
  n('Ktoś wrzucił do sieci nagranie z próby. Trzysta wyświetleń, z czego dwieście to babcia perkusisty. Popyt jest, czas na „{name}”.', 'Somebody posted a rehearsal video. Three hundred views, two hundred of them by the drummer’s gran. There is demand. Time for “{name}”.'),
  n('Na mapie osiem kółek zrobionych czerwonym flamastrem i jedna plama po kawie. Plama wygląda na najlepszy koncert. „{name}” wyrusza.', 'Eight circles in red marker on the map, and one coffee stain. The stain looks like the best show of all. “{name}” sets off.'),
  n('Kto zaczyna od remizy, ten kończy w kosmosie, mówi stare przysłowie, które basista wymyślił dziś rano. „{name}” to sprawdzi.', 'He who starts at the fire station ends in space, says an old proverb the bassist made up this morning. “{name}” will put it to the test.'),
];

/** Po trzy na poziom miejsca, w kolejności `VENUES`. */
export const MORE_SCENE: readonly (readonly Bilingual[])[] = [
  [
    n('„{venue}”: przed koncertem trzeba było wygonić kury, po koncercie wróciły same i zostały na bis.', '“{venue}”: the hens had to be chased out before the show. They came back on their own and stayed for the encore.'),
    n('„{venue}”: honorarium wypłacono w bigosie, z góry i w słoikach. Zespół uznał to za uczciwą stawkę.', '“{venue}”: the fee was paid in stew, in advance and in jars. The band considered it a fair rate.'),
    n('„{venue}”: sołtys zapowiedział zespół pod złą nazwą, ale z takim zapałem, że nikt go nie poprawiał.', '“{venue}”: the mayor announced the band under the wrong name, but with such passion that nobody corrected him.'),
  ],
  [
    n('„{venue}”: na ścianie wisiał zakaz grania głośno, podpisany w 1987 roku. Wzmacniacz zdjął go pierwszym akordem.', '“{venue}”: a “no loud music” sign had hung there since 1987. The amp took it down with the first chord.'),
    n('„{venue}”: scena miała metr na dwa, więc wokal stał na podwórku. Podwórko też klaskało.', '“{venue}”: the stage was three feet by six, so the singer stood in the yard. The yard clapped too.'),
    n('„{venue}”: stały klient od lat siedzi tyłem do sceny. Tego wieczoru obrócił krzesło.', '“{venue}”: one regular has sat with his back to the stage for years. Tonight he turned his chair around.'),
  ],
  [
    n('„{venue}”: szatnia skończyła numerki przed supportem, a kurtki wisiały na lampach.', '“{venue}”: the cloakroom ran out of numbers before the opening act, and coats hung from the lamps.'),
    n('„{venue}”: ktoś rzucił na scenę trampka. Drugi przyszedł pocztą z podziękowaniem.', '“{venue}”: somebody threw a sneaker on stage. The other one came by post with a thank-you note.'),
    n('„{venue}”: światła sterowane były z telefonu kuzyna. Kiedy zadzwoniła jego mama, cała sala zrobiła się różowa.', '“{venue}”: the lights were run from somebody’s cousin’s phone. When his mum called, the whole room went pink.'),
  ],
  [
    n('„{venue}”: deszcz zaczął padać przy pierwszym refrenie i nikt nie poszedł do domu. Błoto też skakało.', '“{venue}”: the rain started in the first chorus and nobody went home. Even the mud was jumping.'),
    n('„{venue}”: na stoisku z koszulkami ustawiła się kolejka dłuższa niż do kiełbasek. To się w tym kraju nie zdarza.', '“{venue}”: the T-shirt queue was longer than the one for sausages. That does not happen in this country.'),
    n('„{venue}”: helikopter telewizji zagłuszył intro, więc zespół zagrał je jeszcze raz. Głośniej niż helikopter.', '“{venue}”: a TV helicopter drowned out the intro, so the band played it again. Louder than the helicopter.'),
  ],
  [
    n('„{venue}”: na telebimie było widać każdy grymas, a akustyk w trzecim utworze zaczął tańczyć i nie przestał.', '“{venue}”: every grimace showed on the big screen, and in the third song the sound engineer started dancing and never stopped.'),
    n('„{venue}”: tłum zrobił przejście przez środek tylko po to, żeby zderzyć się dokładnie na werblu.', '“{venue}”: the crowd opened a path down the middle just to collide exactly on the snare.'),
    n('„{venue}”: catering przygotował osiem rodzajów sera i ani jednego przedłużacza. Zagrano na serze i dobrych chęciach.', '“{venue}”: the catering had eight kinds of cheese and not a single extension cord. The show ran on cheese and good will.'),
  ],
  [
    n('„{venue}”: tłumacz próbował przekładać zapowiedzi między utworami, ale po drugim riffie nikt już go nie potrzebował.', '“{venue}”: an interpreter tried to translate the talk between songs. After the second riff nobody needed one.'),
    n('„{venue}”: ktoś przyleciał z drugiego końca świata z transparentem. Na odwrocie był adres hotelu, na wszelki wypadek.', '“{venue}”: a fan flew in from the other side of the world with a banner. The hotel address was on the back, just in case.'),
    n('„{venue}”: nagłośnienie miało więcej kanałów niż kablówka. Zespół zajął wszystkie.', '“{venue}”: the sound desk had more channels than cable TV. The band used them all.'),
  ],
  [
    n('„{venue}”: kiedy zgasły światła, zapaliło się pięćdziesiąt tysięcy telefonów i jedna zapalniczka. Zapalniczka dostała brawa.', '“{venue}”: when the lights went out, fifty thousand phones lit up, and one lighter. The lighter got an ovation.'),
    n('„{venue}”: nad sceną przeleciały myśliwce. Nikt ich nie zamawiał, piloci po prostu chcieli posłuchać.', '“{venue}”: fighter jets flew over the stage. Nobody had ordered them, the pilots just wanted to listen.'),
    n('„{venue}”: fala przeszła przez trybuny cztery razy, a za piątym porwała fotografa.', '“{venue}”: the wave went round the stands four times, and on the fifth it took the photographer along.'),
  ],
  [
    n('„{venue}”: grawitacja odpuściła w drugim refrenie. Perkusista twierdzi, że to on ją poprosił.', '“{venue}”: gravity gave up in the second chorus. The drummer claims he had asked it to.'),
    n('„{venue}”: w loży honorowej siedziały trzy legendy i coś, co miało macki. Biło brawo najdłużej.', '“{venue}”: in the box of honour sat three legends and something with tentacles. It clapped the longest.'),
    n('„{venue}”: echo wróciło dopiero po koncercie i okazało się, że zagrało własną solówkę.', '“{venue}”: the echo came back only after the show, and it turned out to have played a solo of its own.'),
  ],
];

export const MORE_GRADE: Record<StageGrade, readonly Bilingual[]> = {
  great: [
    n('„{best}” rozbrzmiewało jeszcze godzinę po koncercie, bo tłum śpiewał je w tramwajach. Motorniczy dzwonił w rytmie.', '“{best}” went on for an hour after the show, because the crowd sang it on the trams. The drivers rang their bells in time.'),
    n('Organizator chciał podać rękę, ale najpierw musiał ją odkleić od czoła. „{best}” przejdzie tu do historii lokalu.', 'The promoter wanted to shake hands but first had to take his off his forehead. “{best}” goes down in the history of the place.'),
    n('Trzy zespoły, które miały grać jutro, odwołały występy. „Po czymś takim jak »{best}« to bez sensu”, podały w oświadczeniu.', 'Three bands booked for tomorrow have cancelled. “After something like ‘{best}’ there is no point,” they said in a statement.'),
  ],
  good: [
    n('Przy „{best}” śpiewały trzy pierwsze rzędy, a czwarty udawał, że zna słowa. Dobry znak przed dalszą drogą.', 'The first three rows sang along to “{best}”, and the fourth pretended to know the words. A good sign for the road.'),
    n('Dwie struny mniej, jedna wizytówka więcej. „{best}” wpadło w ucho komuś, kto zna kogoś.', 'Two strings fewer, one business card more. “{best}” caught the ear of somebody who knows somebody.'),
    n('Ochrona nuciła „{best}” przy składaniu barierek. Fałszywie, ale szczerze.', 'Security hummed “{best}” while folding the barriers. Out of tune, but sincerely.'),
  ],
  barely: [
    n('Gitara się rozstroiła, wokal zgubił zwrotkę, a „{best}” i tak dojechało do końca na siłę woli.', 'The guitar went out of tune, the singer lost a verse, and “{best}” still reached the end on sheer willpower.'),
    n('Realizator nagrał cały koncert i obiecał nikomu nie pokazywać. „{best}” zostawi sobie na dzwonek.', 'The engineer recorded the whole show and promised not to play it to anyone. He is keeping “{best}” as a ringtone.'),
    n('Brawa były krótkie, ale były. Po „{best}” ktoś nawet wstał, choć możliwe, że do toalety.', 'The applause was short, but it was there. After “{best}” somebody even stood up, though possibly to go to the toilet.'),
  ],
};

export const MORE_NEXT: readonly Bilingual[] = [
  n('Organizator prosi o listę życzeń do garderoby. Zespół wpisał: ręczniki, woda, cisza przed burzą.', 'The promoter wants a list of wishes for the dressing room. The band wrote: towels, water, the calm before the storm.'),
  n('Na miejscu czeka większa scena, większe głośniki i wymówki, które przestaną działać.', 'A bigger stage is waiting, bigger speakers, and excuses that will stop working.'),
  n('Ktoś już koczuje pod bramą z termosem. Lepiej, żeby było warto.', 'Somebody is already camping by the gate with a thermos. It had better be worth it.'),
  n('W programie pięć utworów. Ostatni ma dopisek ołówkiem: „powodzenia”.', 'Five songs on the bill. The last one has a note in pencil: “good luck”.'),
  n('Nowe miejsce, nowe nagłośnienie i ta sama zasada: jak się pomylić, to z przekonaniem.', 'New place, new sound system, same rule: if you miss, miss with conviction.'),
  n('Lokalny zespół rozgrzewający jest niepokojąco dobry. Trzeba to przebić.', 'The local opening band is worryingly good. That has to be topped.'),
  n('Bilety poszły w jeden wieczór. Teraz wypada zagrać tak, jakby to było normalne.', 'Tickets went in one evening. Now the thing to do is play as if that were normal.'),
  n('Scenograf pyta, czy ogień ma być z lewej, czy z prawej. Odpowiedź brzmi: tak.', 'The set designer asks whether the fire should be on the left or on the right. The answer is yes.'),
];

export const MORE_FINALE: Record<StageGrade, readonly Bilingual[]> = {
  great: [
    n('Ostatnie światło zgasło, a brawa trwały dalej, więc ktoś zapalił je z powrotem. „{name}” kończy się dopiero wtedy, gdy zabraknie prądu.', 'The last light went out but the applause went on, so somebody turned it back on. “{name}” ends only when the power does.'),
    n('W salce prób powieszono tabliczkę: „Tu zaczęła się »{name}«”. Sąsiad z dołu poprosił o drugą, na swoje drzwi.', 'There is now a plaque in the rehearsal room: “‘{name}’ began here”. The downstairs neighbour asked for one on his own door.'),
  ],
  good: [
    n('Licznik w busie się przekręcił, struny poszły trzy razy na wymianę, a „{name}” zapisze się w pamięci i w uszach.', 'The van’s odometer rolled over, the strings were changed three times, and “{name}” will stay in the memory and in the ears.'),
    n('Osiem scen, jeden bus, zero żalu. No, może jeden: że „{name}” już się skończyła.', 'Eight stages, one van, no regrets. Well, maybe one: that “{name}” is over.'),
  ],
  barely: [
    n('Statystyki mówią jedno, blizny na palcach drugie. „{name}” dotarła do mety, a meta była pod górę.', 'The statistics say one thing, the scars on the fingers another. “{name}” reached the finish line, and the finish line was uphill.'),
    n('Bus zgasł dziesięć metrów za ostatnią sceną. Wyczucie czasu: idealne. „{name}” zaliczona.', 'The van died ten metres past the last stage. Perfect timing. “{name}” is done.'),
  ],
};

/** Przygoda w drodze na następny koncert; {venue} = dokąd. */
export const STORY_ROAD: readonly Bilingual[] = [
  n('Bus zepsuł się w polu kukurydzy. Rolnik naprawił go w zamian za jeden utwór zagrany krowom. Dały tego dnia więcej mleka.', 'The van broke down in a cornfield. A farmer fixed it in exchange for one song played to his cows. They gave more milk that day.'),
  n('Nawigacja poprowadziła przez rzekę. Bus nie umie pływać, ale perkusja, jak się okazało, owszem.', 'The satnav took a route through a river. The van cannot swim. The drum kit, it turns out, can.'),
  n('Na stacji benzynowej ktoś poprosił o autograf. Chciał podpis na odbiorze paczki, ale autograf też wziął.', 'At a petrol station somebody asked for an autograph. He wanted a signature for a parcel, but he kept the autograph too.'),
  n('Policja zatrzymała bus do kontroli. Skończyło się na pouczeniu i wspólnym refrenie na poboczu.', 'The police pulled the van over. It ended with a warning and a joint chorus on the hard shoulder.'),
  n('Hotel miał jeden pokój, jedno łóżko i siedem kotów. Najlepiej wyspały się koty.', 'The hotel had one room, one bed and seven cats. The cats slept best.'),
  n('Basista zasnął na stacji i dojechał autostopem z zespołem disco. Wrócił z cekinami i nowym spojrzeniem na groove.', 'The bassist fell asleep at a service station and hitched a ride with a disco band. He came back with sequins and new views on groove.'),
  n('Na granicy celnik otworzył futerał, spojrzał, zamknął i zapytał tylko, czy w programie jest solówka. Jest.', 'At the border a customs officer opened the guitar case, looked, closed it and only asked if there would be a solo. There will.'),
  n('Przez dwieście kilometrów trwała kłótnia, kto wybiera muzykę. Wygrał silnik.', 'For two hundred kilometres there was an argument about who picks the music. The engine won.'),
  n('Ktoś zostawił w busie kanapkę na trzy dni. Nadano jej imię i miejsce na liście gości.', 'Somebody left a sandwich in the van for three days. It now has a name and a place on the guest list.'),
  n('Objazd, remont, objazd objazdu. W nagrodę zachód słońca, przy którym powstał riff na bis.', 'A detour, roadworks, a detour from the detour. The reward: a sunset that gave the band a riff for the encore.'),
  n('Radio puściło Waszą piosenkę akurat w tunelu. Nikt nie słyszał, ale wszyscy przysięgają, że leciała.', 'The radio played your song right inside a tunnel. Nobody heard it, but everyone swears it was on.'),
  n('Zapasowe koło okazało się talerzem perkusyjnym. Talerz dał radę, ale zakręty brzmiały jak finał koncertu.', 'The spare wheel turned out to be a cymbal. It held, but every bend sounded like the end of a show.'),
  n('Techniczny nauczył się wiązać supły z internetu. Teraz potrzebny jest ktoś, kto nauczy się je rozwiązywać.', 'The tech learned to tie knots from the internet. Now somebody has to learn to untie them.'),
  n('Mgła była taka, że bus przez godzinę jechał za własnym światłem. Dojechał przed czasem.', 'The fog was so thick that the van followed its own headlights for an hour. It arrived early.'),
  n('W barze przy trasie grała kapela, która zna wszystkie Wasze błędy i gra je w aranżacji. Szacunek.', 'A band in a roadside bar knew all your mistakes and played them as arrangements. Respect.'),
  n('Zatrzask w bagażniku puścił i statyw odjechał własną drogą. Podobno ma już własną trasę.', 'The boot latch gave way and a mic stand rolled off on its own. Word is it has a tour of its own now.'),
  n('Autostopowiczka okazała się dziennikarką muzyczną. Od tej chwili nikt w busie nie powiedział niczego głupiego przez całe cztery minuty.', 'The hitchhiker turned out to be a music journalist. From then on nobody in the van said anything stupid for four whole minutes.'),
  n('Na parkingu odbył się nieplanowany koncert dla sześciu ciężarówek. Wszystkie zatrąbiły na bis.', 'There was an unplanned show in a lorry park for six trucks. All of them honked for an encore.'),
  n('Burza odcięła prąd w całym miasteczku, więc próba odbyła się przy świecach i na pudle po pizzy.', 'A storm cut the power in the whole town, so the rehearsal was held by candlelight, on a pizza box.'),
  n('Mechanik wycenił naprawę na dwa akordy i zdjęcie. Tak niskiego rachunku ten bus jeszcze nie widział.', 'The mechanic priced the repair at two chords and a photo. This van has never seen such a low bill.'),
  n('Pralnia pomyliła worki. Zespół jedzie dalej w strojach kapeli ludowej i musi przyznać, że są wygodne.', 'The laundry mixed up the bags. The band travels on dressed as a folk ensemble and has to admit the outfits are comfortable.'),
  n('Zgubiony kapodaster znalazł się w kanapce. Kanapka nastroiła się o dwa progi wyżej.', 'The lost capo was found in a sandwich. The sandwich is now tuned two frets up.'),
  n('Postój na widokowym zakręcie: pięć minut ciszy, jedno zdjęcie i zgodna decyzja, że cisza jest przereklamowana.', 'A stop on a scenic bend: five minutes of silence, one photo and a unanimous decision that silence is overrated.'),
  n('Prom odpłynął bez zespołu, ale ze sprzętem. Sprzęt podobno bawił się świetnie.', 'The ferry left without the band but with the gear. The gear reportedly had a great time.'),
];

/** Nagłówek po koncercie i gazeta, zależnie od oceny. */
export const STORY_PRESS: Record<StageGrade, readonly Bilingual[]> = {
  great: [
    n('„Sufit wymaga remontu. Było warto.” — Kurier Wzmacniacza', '“The ceiling needs repairs. It was worth it.” — The Amplifier Courier'),
    n('„Pięć progów, zero litości” — Dziennik Pogo', '“Five frets, zero mercy” — The Mosh Daily'),
    n('„Nasz recenzent wrócił bez głosu i bez buta” — Głos Pierwszego Rzędu', '“Our reviewer came back without a voice and without a shoe” — Front Row Voice'),
    n('„Wreszcie coś, o czym można napisać bez »niestety«” — Tygodnik Riff', '“At last something to write about without the word ‘unfortunately’” — Riff Weekly'),
    n('„Świadkowie mówią o cudzie. Realizator mówi o gainie.” — Echo Kulis', '“Witnesses speak of a miracle. The engineer speaks of gain.” — Backstage Echo'),
    n('„Prosimy oddać barierki” — ogłoszenie miejskie', '“Please return the barriers” — a notice from the city'),
    n('„Dziesięć na dziesięć. Skala się skończyła.” — Magazyn Przester', '“Ten out of ten. We have run out of scale.” — Overdrive Magazine'),
  ],
  good: [
    n('„Głośno, uczciwie, z jednym kablem za krótkim” — Kurier Wzmacniacza', '“Loud, honest, one cable too short” — The Amplifier Courier'),
    n('„Noga chodziła sama, głowa trochę później” — Dziennik Pogo', '“The foot moved by itself, the head a little later” — The Mosh Daily'),
    n('„Nie wszyscy zapamiętają setlistę, wszyscy zapamiętają refren” — Tygodnik Riff', '“Not everyone will remember the setlist. Everyone will remember the chorus” — Riff Weekly'),
    n('„Porządny koncert, porządny pisk w uszach” — Echo Kulis', '“A proper show, a proper ringing in the ears” — Backstage Echo'),
    n('„Poszlibyśmy drugi raz, gdyby ktoś zapłacił za bilet” — Głos Pierwszego Rzędu', '“We would go again if somebody paid for the ticket” — Front Row Voice'),
    n('„Zespół rośnie. Rachunek za prąd też.” — Magazyn Przester', '“The band is growing. So is the power bill.” — Overdrive Magazine'),
  ],
  barely: [
    n('„Koncert się odbył” — Kurier Wzmacniacza', '“A concert took place” — The Amplifier Courier'),
    n('„Odważna interpretacja znanych nut” — Dziennik Pogo', '“A brave interpretation of familiar notes” — The Mosh Daily'),
    n('„Serce na miejscu, palce w podróży” — Tygodnik Riff', '“Heart in the right place, fingers on a journey” — Riff Weekly'),
    n('„Najlepiej zabrzmiała cisza między utworami, reszta też miała momenty” — Echo Kulis', '“The silence between songs sounded best, though the rest had its moments” — Backstage Echo'),
    n('„Zapamiętajcie tę nazwę. Sprawdzimy za rok.” — Magazyn Przester', '“Remember that name. We will check again in a year.” — Overdrive Magazine'),
    n('„Bufet dopisał” — Głos Pierwszego Rzędu', '“The buffet was good” — Front Row Voice'),
  ],
};

/** Drobny druk w umowie; {sponsor} = nazwa. */
export const STORY_DEAL: readonly Bilingual[] = [
  n('Drobny druk: logo sponsora ma być widoczne, gdy perkusista mruga.', 'Small print: the sponsor’s logo must be visible whenever the drummer blinks.'),
  n('Drobny druk: raz na koncert trzeba powiedzieć „{sponsor}” z przekonaniem.', 'Small print: “{sponsor}” has to be said once per show, with conviction.'),
  n('Drobny druk: zakaz rzucania produktami sponsora w publiczność. Zespół negocjuje.', 'Small print: no throwing the sponsor’s products at the audience. The band is negotiating.'),
  n('Drobny druk: w razie pudła winne jest nagłośnienie, nigdy {sponsor}.', 'Small print: if a note is missed, the sound system is to blame, never {sponsor}.'),
  n('Drobny druk: zdjęcie z prezesem, uśmiech obowiązkowy, zęby opcjonalne.', 'Small print: a photo with the chairman, smile required, teeth optional.'),
  n('Drobny druk: bus zostaje oklejony. Po drugiej stronie nadal widać reklamę hydraulika.', 'Small print: the van gets stickers. The plumber’s ad is still visible on the other side.'),
  n('Drobny druk: zapas produktów na całą trasę, czyli na jakieś dwa dni.', 'Small print: a supply of products for the whole tour, so for about two days.'),
  n('Drobny druk: solówka ma trwać co najmniej tyle, ile spot reklamowy.', 'Small print: the solo must last at least as long as the commercial.'),
  n('Drobny druk: umowa podpisana kostką do gitary, bo nikt nie miał długopisu.', 'Small print: signed with a guitar pick, because nobody had a pen.'),
  n('Drobny druk: {sponsor} pokrywa straty w strunach, ale nie w godności.', 'Small print: {sponsor} covers losses in strings, but not in dignity.'),
  n('Drobny druk: siostrzeniec dyrektora ma prawo wejść na scenę z tamburynem. Raz.', 'Small print: the director’s nephew may come on stage with a tambourine. Once.'),
  n('Drobny druk: ulubiony kolor sponsora to głośny.', 'Small print: the sponsor’s favourite colour is loud.'),
  n('Drobny druk: przy pięciu gwiazdkach {sponsor} stawia pizzę. Przy czterech też, ale mniejszą.', 'Small print: for five stars {sponsor} buys pizza. For four as well, but a smaller one.'),
  n('Drobny druk: spór rozstrzyga pojedynek na gitary w obecności prawnika z zatyczkami w uszach.', 'Small print: disputes are settled by a guitar duel in the presence of a lawyer with earplugs.'),
];

export const MORE_GIG: Partial<Record<GigKind, readonly Bilingual[]>> = {
  crowd: [
    n('Dziecko na barana u taty trzyma kartkę: „{song}, proszę”. Kto odmówi, ten nie ma serca albo gitary.', 'A kid on dad’s shoulders holds a sign: “{song}, please”. Whoever refuses has no heart, or no guitar.'),
    n('W ankiecie na żywo „{song}” zdobyło 97% głosów. Pozostałe 3% to barman, który chce iść do domu.', 'In a live poll “{song}” got 97% of the votes. The other 3% is the bartender, who wants to go home.'),
  ],
  sponsor: [
    n('Sponsor otwiera sklep i potrzebuje huku na wstążkę. „{song}”, nożyczki, pięć minut roboty.', 'The sponsor is opening a shop and needs a bang for the ribbon. “{song}”, a pair of scissors, five minutes of work.'),
    n('Dział marketingu zrobił badania: przy „{song}” ludzie kupują o 40% więcej. Nikt nie wie czego.', 'Marketing did some research: with “{song}” on, people buy 40% more. Nobody knows of what.'),
  ],
  radio: [
    n('Audycja nocna, trzech słuchaczy, ale jeden z nich prowadzi wytwórnię. „{song}”, na żywo, bez powtórek.', 'A late-night show with three listeners, one of whom runs a record label. “{song}”, live, no retakes.'),
    n('Prezenter obiecał słuchaczom „{song}” zagrane co do nuty. Obiecał też, że zapyta zespół. To drugie robi teraz.', 'The host promised listeners “{song}”, note for note. He also promised to ask the band. That is what he is doing now.'),
  ],
  bet: [
    n('{nick} twierdzi, że „{song}” zagra nawet z zamkniętymi oczami. Wystarczy pokazać, że z otwartymi można lepiej.', '{nick} claims to play “{song}” with eyes closed. All it takes is to show that open eyes do it better.'),
    n('Tablica wyników w klubie ma nad „{song}” jedno imię: {nick}. Kreda leży obok i czeka.', 'The club’s scoreboard has one name above “{song}”: {nick}. The chalk is right there, waiting.'),
  ],
  sound: [
    n('Konsoleta przegrzała się i wszystko leci odrobinę za szybko. „{song}” też. Kto nadąży, ten dostaje dopłatę.', 'The mixing desk has overheated and everything runs a little too fast. “{song}” as well. Those who keep up get extra.'),
    n('Za dwanaście minut wyłączają prąd na całej ulicy. „{song}” trzeba zmieścić, więc metronom dostaje kawę.', 'In twelve minutes the power goes off in the whole street. “{song}” has to fit in, so the metronome gets a coffee.'),
  ],
  charity: [
    n('Dom kultury zbiera na nową scenę, bo stara pamięta Wasz poprzedni koncert. „{song}” za darmo i za przeprosiny.', 'The community centre is raising money for a new stage, because the old one remembers your last show. “{song}”, for free and as an apology.'),
    n('Strażacy proszą o „{song}” na festynie dla dzieci. Zapłacą przejażdżką na sygnale, a o tym zawsze piszą gazety.', 'The firefighters ask for “{song}” at a children’s fair. They pay with a ride with the siren on, and papers always write about that.'),
  ],
  finale: [
    n('Kurier przyniósł kopertę bez nadawcy: bilet, tytuł „{song}” i kwotę, przy której perkusista usiadł. A już siedział.', 'A courier brought an envelope with no sender: a ticket, the title “{song}” and a sum that made the drummer sit down. He was already sitting.'),
    n('Legenda, która zwykle nie dzwoni, zadzwoniła. „{song}”, jeden raz, trudniejsza wersja. „Zobaczymy”, powiedziała i odłożyła słuchawkę.', 'A legend who never calls has called. “{song}”, once, the harder version. “We’ll see,” said the voice, and hung up.'),
  ],
  tv: [
    n('Telewizja śniadaniowa wpuszcza zespół między przepisem na zupę a pogodą. „{song}” ma być idealne, bo powtórek nie będzie, a zupa już kipi.', 'Breakfast TV squeezes the band in between a soup recipe and the weather. “{song}” has to be perfect: there are no retakes, and the soup is boiling over.'),
    n('Finał na żywo, cztery kamery i jury z tabliczkami. Za „{song}” na pięć gwiazdek płacą po królewsku, za cztery dają uścisk dłoni.', 'A live final, four cameras and a jury with score cards. They pay royally for a five-star “{song}”. For four stars you get a handshake.'),
    n('Reżyser odlicza na palcach, a w słuchawce ktoś szepcze: „oglądają nas miliony”. „{song}” albo wszystko, albo grosze.', 'The director counts down on his fingers, and somebody whispers in the earpiece: “millions are watching”. “{song}”: all, or pennies.'),
  ],
  critic: [
    n('Krytyk, który od dziesięciu lat nikogo nie pochwalił, usiadł przy stoliku z notesem. „{song}”. Każde pudło to jeden przymiotnik.', 'A critic who has not praised anyone in ten years is sitting at a table with a notebook. “{song}”. Every miss is one more adjective.'),
    n('Profesor akademii muzycznej liczy nuty na głos. Przy „{song}” chce doliczyć do końca i nikogo nie skreślić.', 'A professor from the music academy counts notes out loud. With “{song}” he wants to reach the end without crossing anyone out.'),
    n('Na widowni siedzi autorka bloga „Nuta w nutę”. Lubi celność, nie lubi wymówek. „{song}” na początek.', 'The author of the blog “Note for Note” is in the audience. She likes accuracy and dislikes excuses. “{song}” to begin with.'),
  ],
  street: [
    n('Futerał otwarty, chodnik pełen, przechodnie w biegu. „{song}” musi ich zatrzymać, zanim zmieni się światło.', 'The case is open, the pavement is full, the passers-by are in a hurry. “{song}” has to stop them before the lights change.'),
    n('Pod dworcem spóźnił się pociąg i trzysta osób nie ma co robić. „{song}”, kapelusz na ziemię i niech decydują portfele.', 'The train is late and three hundred people at the station have nothing to do. “{song}”, a hat on the ground, and let the wallets decide.'),
    n('Artysta z żonglerką oddał miejsce na deptaku za kanapkę. „{song}” za to, co wpadnie do kapelusza: im weselej, tym ciężej.', 'A juggler gave up his spot on the promenade for a sandwich. “{song}” for whatever lands in the hat: the merrier the crowd, the heavier the hat.'),
  ],
};
