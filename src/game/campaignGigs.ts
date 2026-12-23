// Występy między etapami kampanii (autor 2026-12-17/18, docs/kampania.md krok 4 część B, 0.4.63): teksty zdarzeń
// i propozycji na koniec trasy, modyfikatory i wybór utworu. Rodzaj, stawkę i wypłatę ustala serwer (`campaignRules.mjs`).
// SPDX-License-Identifier: GPL-3.0-or-later

import { EVENT_KINDS, MORE_KINDS, rng, stageSlice, type GigKind, type TourCandidate } from './campaign';
import type { Bilingual } from './campaignContent';
import { MORE_GIG } from './campaignStoryMore';
import type { Lang } from './campaignStory';
import type { Mods } from './modifiers';

const n = (pl: string, en: string): Bilingual => ({ pl, en });

/** {venue} = miejsce następnego koncertu, {song} = utwór, {nick} = rywal. */
const BASE_TEXT: Partial<Record<GigKind, readonly Bilingual[]>> = {
  crowd: [
    n('Pod sceną ktoś zaczyna skandować „{song}”. Po minucie skandują wszyscy, łącznie z ochroną. Nie ma tego w programie, ale kto by się przejmował programem?', 'Somebody by the stage starts chanting “{song}”. A minute later everybody does, security included. It is not on the setlist, but who cares about a setlist?'),
    n('Fani przynieśli transparent z prześcieradła: „{song}” albo nie wychodzimy. Prześcieradło jest duże, a fani wyglądają na wytrwałych.', 'The fans brought a bedsheet banner: “{song}” or we are not leaving. The sheet is big and the fans look patient.'),
  ],
  sponsor: [
    n('Sponsor ma jedno małe życzenie: „{song}”, bo to ulubiony kawałek prezesa. Prezes siedzi w pierwszym rzędzie i już wyjął portfel.', 'The sponsor has one small wish: “{song}”, the chairman’s favourite. The chairman is in the front row and the wallet is already out.'),
    n('Reklama ma się kręcić dziś wieczorem, a w tle ma lecieć „{song}”. Grane na żywo, bo na licencję zabrakło budżetu. Na zespół jakoś starczyło.', 'The commercial is being shot tonight with “{song}” in the background. Played live, because there was no budget for the licence. There was some for the band.'),
  ],
  radio: [
    n('Lokalne radio wpuszcza zespół na antenę: „{song}”, na żywo, bez poprawek. Realizator zapowiada, że słychać będzie każdą nutę. Każdą.', 'The local radio puts the band on air: “{song}”, live, no second takes. The engineer promises that every note will be heard. Every single one.'),
    n('Studio wielkości szafy, mikrofon wart więcej niż bus i „{song}” za trzy, dwie, jedną… Na antenie nie ma gdzie schować pomyłki.', 'A studio the size of a closet, a microphone worth more than the van and “{song}” in three, two, one… There is nowhere to hide a mistake on air.'),
  ],
  bet: [
    n('{nick} stoi przy barze i opowiada, że nikt nie zagra „{song}” lepiej. Barman przyjmuje zakłady. Cisza zapada dokładnie wtedy, gdy wchodzi zespół.', '{nick} is at the bar, telling everyone that nobody plays “{song}” better. The bartender is taking bets. The room goes quiet just as the band walks in.'),
    n('Na drzwiach garderoby wisi kartka: „{song}. Dzisiaj. Przegrany stawia.” Podpisano: {nick}.', 'There is a note on the dressing-room door: “{song}. Tonight. Loser pays.” Signed: {nick}.'),
  ],
  sound: [
    n('Padło zasilanie, agregat kaszle, a perkusista chce skończyć, zanim kaszlnie ostatni raz. „{song}” idzie dziś o 10% szybciej.', 'The power is out, the generator is coughing, and the drummer wants to finish before the last cough. “{song}” goes 10% faster tonight.'),
    n('Z głośników leci dym, akustyk udaje, że to efekt sceniczny. Trzeba zagrać „{song}”, zanim ktoś zadzwoni po straż: tempo 110%.', 'Smoke comes out of the speakers and the sound engineer pretends it is a stage effect. “{song}” has to be over before someone calls the fire brigade: tempo 110%.'),
  ],
  charity: [
    n('Koncert na nowy dach dla schroniska. Honorarium to zero Ultcoinów i jeden bardzo wdzięczny kundel. Za to w gazecie będzie zdjęcie, a sponsorzy czytają gazety.', 'A concert for a new animal-shelter roof. The fee is zero Ultcoins and one very grateful mutt. But there will be a photo in the paper, and sponsors read papers.'),
    n('Szkoła muzyczna zbiera na instrumenty i prosi o „{song}”. Nikt tu nie zapłaci, ale wieść o dobrym koncercie dojedzie na miejsce przed busem.', 'A music school is collecting money for instruments and asks for “{song}”. Nobody will pay here, but word of a good show will arrive before the van does.'),
  ],
  finale: [
    n('Światła już gasły, gdy do garderoby weszła osoba z walizką. Jeden utwór: „{song}”. Takiego wyzwania na tej trasie jeszcze nie było, a płacą jak za pół trasy. Walizka jest otwarta.', 'The lights were going down when someone walked into the dressing room with a briefcase. One song: “{song}”. This tour has not seen a challenge like that yet, and it pays like half of it. The briefcase is open.'),
    n('Trasa skończona, bus spakowany, a telefon dzwoni jeszcze raz. Ktoś chce „{song}”, dziś, w wersji, której rozsądni ludzie nie grają. Suma brzmi nierozsądnie.', 'The tour is over, the van is packed, and the phone rings once more. Somebody wants “{song}”, tonight, in the version sensible people do not play. The sum is not sensible either.'),
  ],
};

const KINDS: GigKind[] = [...EVENT_KINDS, ...MORE_KINDS, 'finale'];
export const GIG_TEXT = Object.fromEntries(KINDS.map((k) => [k, [...(BASE_TEXT[k] ?? []), ...(MORE_GIG[k] ?? [])]])) as unknown as Record<GigKind, readonly Bilingual[]>;

export function gigText(seed: number, stage: number, kind: GigKind, lang: Lang, vars: { song: string; nick: string }): string {
  const list = GIG_TEXT[kind];
  return list[Math.floor(rng((seed ^ Math.imul(stage + 501, 0x9e3779b1)) >>> 0)() * list.length)]![lang].replace(/\{(\w+)\}/g, (m, k: string) => (vars as Record<string, string>)[k] ?? m);
}

/** Modyfikatory występu: radio = Precyzja, awaria = tempo 110%. */
export const gigMods = (kind: GigKind | undefined): Mods => (kind === 'radio' ? { precision: true } : kind === 'sound' ? { tempo: 1.1 } : {});

/**
 * Utwór na zdarzenie po etapie `after`: spoza trasy, z poziomu następnego etapu ±1. Przy zakładzie najpierw utwory,
 * na których ktoś inny zostawił przebieg (do ±2 etapów); gdy takich nie ma, zwykły utwór (serwer zmieni zakład w prośbę sali).
 */
export function pickEventSong(pool: TourCandidate[], stages: number, after: number, used: Set<string>, rivals: Set<string> | null, rand: () => number = Math.random): TourCandidate | null {
  const near = (d: number): TourCandidate[] => {
    const out: TourCandidate[] = [];
    for (let s = Math.max(0, after - d); s <= Math.min(stages - 1, after + d); s++) out.push(...stageSlice(pool, stages, s));
    return out.filter((c) => !used.has(c.id));
  };
  const one = (list: TourCandidate[]): TourCandidate | null => list[Math.floor(rand() * list.length)] ?? null;
  if (rivals) for (const d of [1, 2]) {
    const hit = one(near(d).filter((c) => rivals.has(c.id)));
    if (hit) return hit;
  }
  return one(near(1)) ?? one(pool.filter((c) => !used.has(c.id)));
}

/**
 * Propozycja na koniec trasy: `pool` z poziomu o jeden trudniejszego, ale z łatwiejszych utworów (trzy najłatwiejsze
 * ósme części; autor 2026-12-18: sam wyższy poziom jest wyzwaniem), a przy ekspercie najtrudniejsza ósma część puli.
 */
export function pickFinaleSong(pool: TourCandidate[], expert: boolean, used: Set<string>, rand: () => number = Math.random): TourCandidate | null {
  const part = (expert ? [7] : [0, 1, 2]).flatMap((s) => stageSlice(pool, 8, s)).filter((c) => !used.has(c.id));
  const list = part.length ? part : pool.filter((c) => !used.has(c.id));
  return list[Math.floor(rand() * list.length)] ?? null;
}
