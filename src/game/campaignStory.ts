// Historyjki kampanii (autor 2026-12-17/18, docs/kampania.md krok 4, 0.4.58): początek trasy, po każdym etapie
// zależnie od wyniku i wielkości miejsca, koniec trasy. Teksty wybiera ziarno kampanii, więc przy ponownym
// oglądaniu są te same. Po polsku o zespole („zespół zagrał”), żeby nie zgadywać płci gracza.
// SPDX-License-Identifier: GPL-3.0-or-later

import { rng, type StageGrade } from './campaign';
import { MORE_FINALE, MORE_GRADE, MORE_INTRO, MORE_NEXT, MORE_SCENE, STORY_DEAL, STORY_PRESS, STORY_ROAD } from './campaignStoryMore';
import { SPONSORS, VENUES, type Bilingual, type Sponsor } from './campaignContent';

const n = (pl: string, en: string): Bilingual => ({ pl, en });

/** Początek trasy ({name} = kampania, {venue} = pierwsze miejsce). */
export const STORY_INTRO: readonly Bilingual[] = [
  n(
    'Salka prób znowu zalana, perkusista mieszka w busie, a na koncie zespołu jest dokładnie zero Ultcoinów. Idealny moment, żeby ruszyć w trasę. „{name}” właśnie się zaczyna.',
    'The rehearsal room is flooded again, the drummer lives in the van, and the band account holds exactly zero Ultcoins. The perfect moment to go on tour. “{name}” starts now.',
  ),
  n(
    'Ktoś znalazł w szufladzie kalendarz z kilkoma wolnymi terminami i nazwał to planem kariery. Wzmacniacz działa, jeśli go kopnąć. „{name}” rusza, a odwrotu już nie ma, bo plakaty są wydrukowane.',
    'Somebody found a calendar with a few free dates and called it a career plan. The amp works if you kick it. “{name}” is on, and there is no way back: the posters are already printed.',
  ),
  n(
    'Demo rozesłane do stu klubów. Odpisały dwa, w tym jeden z pytaniem, czy to pomyłka. Wystarczy. Bus zatankowany do połowy, struny nowe, nadgarstki wypoczęte. Czas na „{name}”.',
    'The demo went out to a hundred clubs. Two wrote back, one of them to ask if it was a mistake. Good enough. Half a tank in the van, new strings, rested wrists. Time for “{name}”.',
  ),
  n(
    'Sąsiedzi złożyli się na to, żeby zespół grał gdzie indziej. Tak oto „{name}” ma pierwszych sponsorów i bardzo mocny powód, żeby wyjechać jeszcze dziś.',
    'The neighbours chipped in so the band would play somewhere else. And so “{name}” has its first backers, and a very good reason to leave today.',
  ),
];

/** Co się działo na koncercie: po dwa opisy na poziom miejsca (jak `VENUES`). {venue} = miejsce, {best} = najlepszy utwór. */
export const STORY_SCENE: readonly (readonly Bilingual[])[] = [
  [
    n('„{venue}”: scena z palet, prąd z przedłużacza od sąsiada i ciocia w pierwszym rzędzie, która pytała o disco polo.', '“{venue}”: a stage made of pallets, power from the neighbour’s extension cord, and an aunt in the front row asking for wedding songs.'),
    n('„{venue}”: dwadzieścia trzy osoby na widowni, z czego cztery przyszły na kiełbasę. Wszystkie zostały do końca.', '“{venue}”: twenty-three people in the audience, four of whom came for the sausages. All of them stayed to the end.'),
  ],
  [
    n('„{venue}”: sufit tak nisko, że gryf gitary zostawił na nim autograf. Barman po raz pierwszy odłożył telefon.', '“{venue}”: a ceiling so low that the guitar neck left its autograph there. The bartender put his phone down for the first time ever.'),
    n('„{venue}”: odsłuch grał tylko po lewej, klimatyzacja tylko po prawej, a w środku zrobił się pierwszy prawdziwy młyn.', '“{venue}”: the monitor worked only on the left, the air conditioning only on the right, and in the middle the first real mosh pit broke out.'),
  ],
  [
    n('„{venue}”: kolejka do wejścia zawinęła się za róg, a ktoś na bramce pierwszy raz sprawdzał listę gości, na której naprawdę byli goście.', '“{venue}”: the queue went around the corner, and for once the guest list had actual guests on it.'),
    n('„{venue}”: w połowie koncertu spadł plakat, w trzech czwartych tynk. Realizator dźwięku uznał to za komplement.', '“{venue}”: halfway through the set a poster fell down, then some plaster. The sound engineer took it as a compliment.'),
  ],
  [
    n('„{venue}”: sześć godzin w busie, dwie na próbie i jedna, dla której warto było jechać. Tłum znał refreny.', '“{venue}”: six hours in the van, two at soundcheck and one that made it all worth it. The crowd knew the choruses.'),
    n('„{venue}”: zespół grający wcześniej zabrał statywy, następny zabrał publiczność z baru. Pod sceną zrobiło się ciasno.', '“{venue}”: the opening band took the mic stands, and you took everybody from the bar. It got crowded by the stage.'),
  ],
  [
    n('„{venue}”: trzy języki w jednym młynie, a wszyscy fałszowali ten sam refren. Muzyka naprawdę łączy.', '“{venue}”: three languages in one mosh pit, everyone singing the same chorus out of tune. Music does bring people together.'),
    n('„{venue}”: gitara poleciała innym samolotem i wylądowała pięć minut przed koncertem. Nawet nie zdążyła się rozstroić.', '“{venue}”: the guitar took another flight and landed five minutes before the show. It had no time to go out of tune.'),
  ],
  [
    n('„{venue}”: z tyłu sali widać było tylko światła telefonów, a z przodu tylko uniesione ręce.', '“{venue}”: from the back you could see only phone lights, from the front only raised hands.'),
    n('„{venue}”: garderoba miała własną garderobę. Ktoś z obsługi poprosił o autograf na kluczu francuskim.', '“{venue}”: the dressing room had its own dressing room. One of the crew asked for an autograph on a spanner.'),
  ],
  [
    n('„{venue}”: sejsmolodzy zadzwonili po trzecim utworze. Zapytali, czy będzie bis.', '“{venue}”: the seismologists called after the third song. They asked if there would be an encore.'),
    n('„{venue}”: ostatni rząd słyszał refren sekundę później niż pierwszy, więc cały stadion śpiewał w kanonie.', '“{venue}”: the last row heard the chorus a second after the first one, so the whole stadium sang in canon.'),
  ],
  [
    n('„{venue}”: tam, gdzie kończą się mapy tras koncertowych, ktoś dopisał Waszą nazwę markerem.', '“{venue}”: where the tour maps end, somebody wrote your name with a marker.'),
    n('„{venue}”: organizator powiedział, że tego nie da się zagrać. Potem stał z boku sceny i nie mówił już nic.', '“{venue}”: the promoter said it could not be played. Then he stood at the side of the stage and said nothing at all.'),
  ],
];

/** Jak poszło (ocena etapu); {best} = utwór z największą liczbą gwiazdek. */
export const STORY_GRADE: Record<StageGrade, readonly Bilingual[]> = {
  great: [
    n('Po „{best}” nikt nie chciał wyjść, łącznie z ochroną. Rano zespół był w gazecie, i to nie w kronice kryminalnej.', 'After “{best}” nobody wanted to leave, including security. In the morning the band was in the paper, and not in the crime section.'),
    n('„{best}” zabrzmiało tak, że nagranie z telefonu ma więcej wyświetleń niż oficjalny teledysk. Następne miejsca same zaczęły dzwonić.', '“{best}” sounded so good that a phone recording has more views than the official video. The next venues started calling by themselves.'),
    n('Publiczność skandowała nazwę zespołu jeszcze na parkingu. Przy „{best}” rozpłakał się nawet techniczny, choć twierdzi, że to dym.', 'The crowd chanted the band’s name all the way to the car park. During “{best}” even the tech cried, though he says it was the smoke.'),
  ],
  good: [
    n('Kilka nut poleciało w złą stronę, ale „{best}” uratowało wieczór. Koszulki się sprzedały, nawet te w rozmiarze XXS.', 'A few notes went the wrong way, but “{best}” saved the night. The T-shirts sold out, even the XXS ones.'),
    n('Solidny koncert. Po „{best}” ktoś krzyknął „jeszcze raz”, a ktoś inny go poparł, co statystycznie jest już ruchem społecznym.', 'A solid show. After “{best}” someone shouted “one more”, and someone else agreed, which is statistically a movement.'),
    n('Recenzja w lokalnym portalu: „głośno i z sercem”. „{best}” trafiło do podsumowania tygodnia, zaraz pod prognozą pogody.', 'The local review said “loud and with heart”. “{best}” made the weekly summary, right below the weather forecast.'),
  ],
  barely: [
    n('Było blisko. Przy „{best}” coś zaskoczyło, reszta wieczoru to walka z grawitacją i własnym kablem. Ale zespół dotrwał do końca.', 'It was close. “{best}” clicked, and the rest of the night was a fight against gravity and your own cable. But the band made it to the end.'),
    n('Pudła słychać było w sąsiedniej wsi. Mimo to po „{best}” ktoś bił brawo, i to nie była mama basisty. Jedziemy dalej.', 'The misses could be heard in the next village. Still, after “{best}” somebody clapped, and it was not the bassist’s mum. On we go.'),
    n('Organizator wypłacił honorarium z westchnieniem. „{best}” obroniło wieczór, a o reszcie w busie się nie rozmawia.', 'The promoter paid the fee with a sigh. “{best}” defended the evening, and the rest is not discussed in the van.'),
  ],
};

/** Zaproszenie do następnego miejsca (pod nazwą). */
export const STORY_NEXT: readonly Bilingual[] = [
  n('Klucze do busa, nowe struny i prosto na następny koncert. Na miejscu czeka pięć utworów, trudniejszych niż ostatnio.', 'Van keys, new strings, and straight to the next show. Five songs are waiting there, harder than last time.'),
  n('Plakaty już wiszą, a nazwa zespołu jest tym razem bez literówki. Setlista robi się poważniejsza.', 'The posters are up, and this time the band’s name is spelled right. The setlist is getting serious.'),
  n('Próba dźwięku o szesnastej, wejście od zaplecza. Realizator prosi, żeby tym razem nie kopać wzmacniacza.', 'Soundcheck at four, enter through the back. The engineer asks you not to kick the amp this time.'),
  n('Bilety schodzą szybciej niż zwykle. Warto rozgrzać nadgarstki, bo tempo rośnie.', 'Tickets are selling faster than usual. Warm up those wrists: the tempo is rising.'),
];

/** Pierwsze miejsce trasy (bez porównań z poprzednim koncertem). */
const STORY_FIRST = n(
  'Pierwszy koncert trasy. Próba dźwięku o szesnastej, wejście od zaplecza, a organizator do dziś myśli, że zamówił DJ-a.',
  'The first show of the tour. Soundcheck at four, enter through the back, and the promoter still thinks he booked a DJ.',
);

/** Koniec trasy, zależnie od gwiazdek z całej trasy. */
export const STORY_FINALE: Record<StageGrade, readonly Bilingual[]> = {
  great: [
    n('Ostatni akord wybrzmiewał tak długo, że ktoś zdążył postawić pomnik. „{name}” przechodzi do historii, a sąsiedzi z salki prób sprzedają dziś wycieczki pod drzwi.', 'The last chord rang so long that somebody had time to build a monument. “{name}” goes down in history, and the rehearsal-room neighbours now sell tours to your door.'),
    n('Koniec trasy. Bus trafi do muzeum, struny na aukcję, a zespół do podręczników, w rozdziale „głośno”. „{name}” to już legenda.', 'End of the tour. The van goes to a museum, the strings to an auction, and the band to the textbooks, in the chapter “loud”. “{name}” is a legend now.'),
  ],
  good: [
    n('Od pierwszej sceny do ostatniej: tysiące kilometrów, tysiące nut i tylko trochę przypalonych wzmacniaczy. „{name}” to trasa, o której będzie się opowiadać.', 'From the first stage to the last: thousands of miles, thousands of notes and only a few burnt amps. “{name}” is a tour people will talk about.'),
    n('Światła gasną, bus w końcu może ostygnąć. „{name}” zamyka się na plusie, a fani pytają już o następną trasę.', 'The lights go down and the van can finally cool off. “{name}” ends in the black, and the fans are already asking about the next tour.'),
  ],
  barely: [
    n('Nikt nie stawiał na to, że zespół dojedzie do końca. Dojechał. Na oparach, na trzech strunach i na czystym uporze. „{name}” ukończona.', 'Nobody bet on the band reaching the end. It did: on fumes, on three strings and on pure stubbornness. “{name}” is finished.'),
    n('Trasa skończona, a nadgarstki wniosły o rozwód. Gwiazdek można jeszcze trochę dozbierać, ale „{name}” ma swój finał i nikt go już nie zabierze.', 'The tour is over and the wrists have filed for divorce. There are still stars to collect, but “{name}” has its finale and nobody can take it away.'),
  ],
};

/** Poziom miejsc (0–7) dla etapu: krótsza trasa przeskakuje poziomy (tak samo wybiera miejsce `venueOf`). */
export const venueTier = (stage: number, stages: number): number => Math.min(STORY_SCENE.length - 1, Math.floor((stage * STORY_SCENE.length) / Math.max(1, stages)));

/** Nazwa miejsca koncertu na etapie (od 0), stała dla ziarna kampanii. */
export function tourVenue(c: { seed: number; stages: number }, stage: number, lang: Lang): string {
  const tier = VENUES[Math.min(VENUES.length - 1, Math.floor((stage * VENUES.length) / Math.max(1, c.stages)))]!;
  return tier[Math.floor(rng(c.seed + stage * 7919)() * tier.length)]![lang];
}

const byGrade = (a: Record<StageGrade, readonly Bilingual[]>, b: Record<StageGrade, readonly Bilingual[]>): Record<StageGrade, readonly Bilingual[]> => ({
  great: [...a.great, ...b.great],
  good: [...a.good, ...b.good],
  barely: [...a.barely, ...b.barely],
});
const INTRO = [...STORY_INTRO, ...MORE_INTRO];
const SCENE = STORY_SCENE.map((list, i) => [...list, ...(MORE_SCENE[i] ?? [])]);
const GRADE = byGrade(STORY_GRADE, MORE_GRADE);
const NEXT = [...STORY_NEXT, ...MORE_NEXT];
const FINALE = byGrade(STORY_FINALE, MORE_FINALE);

const pick = <T>(list: readonly T[], seed: number, salt: number): T => list[Math.floor(rng((seed ^ Math.imul(salt + 1, 0x9e3779b1)) >>> 0)() * list.length)]!;

/** Kolejny z potasowanej listy: w jednej trasie bez powtórek, dopóki lista starczy. */
function nth<T>(list: readonly T[], seed: number, salt: number, i: number): T {
  const rand = rng((seed ^ Math.imul(salt + 1, 0x85ebca6b)) >>> 0);
  const left = [...list];
  for (let k = left.length - 1; k > 0; k--) {
    const j = Math.floor(rand() * (k + 1));
    [left[k], left[j]] = [left[j]!, left[k]!];
  }
  return left[i % left.length]!;
}

/** Sponsor kontraktu po etapie (od 0): w jednej kampanii bez powtórzeń. */
export function sponsorOf(seed: number, stage: number): Sponsor {
  const rand = rng((seed ^ 0x5b0a5012) >>> 0);
  const left = [...SPONSORS];
  let s = left[0]!;
  for (let i = 0; i <= stage % SPONSORS.length; i++) s = left.splice(Math.floor(rand() * left.length), 1)[0]!;
  return s;
}

export type Lang = 'pl' | 'en';
const fill = (b: Bilingual, lang: Lang, vars: Record<string, string>): string => b[lang].replace(/\{(\w+)\}/g, (m, k: string) => vars[k] ?? m);

export const introText = (seed: number, lang: Lang, vars: { name: string; venue: string }): string => fill(pick(INTRO, seed, 100), lang, vars);
export function stageText(seed: number, stage: number, stages: number, grade: StageGrade, lang: Lang, vars: { venue: string; best: string }): string[] {
  return [fill(pick(SCENE[venueTier(stage, stages)]!, seed, 200 + stage), lang, vars), fill(nth(GRADE[grade], seed, 300, stage), lang, vars)];
}
/** Kolejne etapy po kolei, żeby ten sam tekst nie wracał od razu. */
export const nextText = (seed: number, stage: number, lang: Lang): string => (stage <= 0 ? STORY_FIRST : nth(NEXT, seed, 350, stage))[lang];
export const finaleText = (seed: number, grade: StageGrade, lang: Lang, vars: { name: string }): string => fill(pick(FINALE[grade], seed, 400), lang, vars);
/** Przygoda w drodze na etap `stage` (od 1). */
export const roadText = (seed: number, stage: number, lang: Lang): string => nth(STORY_ROAD, seed, 500, stage)[lang];
/** Nagłówek z gazety po etapie `stage` (od 0). */
export const pressText = (seed: number, stage: number, grade: StageGrade, lang: Lang): string => nth(STORY_PRESS[grade], seed, 600, stage)[lang];
/** Drobny druk w umowie ze sponsorem. */
export const dealText = (seed: number, stage: number, lang: Lang, sponsor: string): string => fill(nth(STORY_DEAL, seed, 700, stage), lang, { sponsor });
