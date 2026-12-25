// Zasady kampanii wspólne dla gry i serwera (autor 2026-12-17/18, docs/kampania.md): wypłaty w Ultcoinach,
// próg etapu, przedpłata sponsora. Serwer liczy wypłaty sam (klient podaje tylko gwiazdki), gra pokazuje te same liczby.
// SPDX-License-Identifier: GPL-3.0-or-later

export const STAGES = 8;
export const PER_STAGE = 5;
/** Etap zaliczony od tylu gwiazdek (3 × 4★ albo 4 × 3★), niezależnie od tego przejście wszystkich utworów etapu. */
export const STAGE_STARS = 12;
export const GREAT_STARS = 20;

/** Wypłata za gwiazdki (UC), poziom trudności, etap (propozycja z planu, do strojenia). */
export const PAY_STARS = [0, 25, 60, 120, 300, 600];
/**
 * Trudny i ekspert płacą dużo więcej, bo na trudnym typowe jest 3★ zamiast 5★ (3★ to 1/5 wypłaty za 5★):
 * na 80 utworach z kampanii utwór trudny dawał średnio 152 UC, a średni 354. Teraz wychodzi podobnie.
 */
export const PAY_DIFFICULTY = { easy: 0.375, medium: 0.75, hard: 2, expert: 2.5 };
export const PAY_STAGE_STEP = 0.25;
/**
 * Zestaw zasad (0.6.7): w Klasycznym okno jest o połowę węższe, więc ta sama gra daje mniej gwiazdek. Na 119 zapisanych
 * grach wypłata spadłaby średnio 1,1–1,7 raza, a po wprawie Klasyczny ma dawać trochę więcej niż Uproszczony.
 */
export const PAY_RULES = { classic: 1.5, simple: 1 };
export const SPONSOR_BASE = 200;
export const SPONSOR_GRADE = { great: 1.5, good: 1, barely: 0.6 };
/** Premia za pokonanie rywala-ducha (część wypłaty utworu, raz na utwór). */
export const RIVAL_BONUS = 0.5;
/** Mnożnik propozycji na koniec trasy. */
export const FINALE_MULT = 3;

/** Wymiana niezaliczonego utworu etapu na inny losowy (autor 2026-12-18, 0.4.60), z konta Ultcoinów. */
export const REROLL_COST = 500;

const round5 = (v) => Math.round(v / 5) * 5;

/** Od tylu minut utwór płaci więcej i jest wyróżniony na liście (autor 2026-12-18, 0.4.61). */
export const LONG_SONG_MS = 6 * 60e3;
/** Długość zwykłego utworu: dłuższy płaci tyle, ile takich utworów się w nim mieści. */
export const USUAL_SONG_MS = 4 * 60e3;
export const LENGTH_MULT_MAX = 15;

/** Mnożnik wypłaty za długość: do 6 minut 1, dalej długość / 4 min (6 min = 1,5, album 31 min = 7,7). */
export function lengthMult(lengthMs) {
  const ms = Number(lengthMs) || 0;
  return ms >= LONG_SONG_MS ? Math.min(LENGTH_MULT_MAX, Math.round((ms / USUAL_SONG_MS) * 10) / 10) : 1;
}

/** Wypłata za utwór (UC): gwiazdki × poziom trudności × etap (1-based) × długość, zaokrąglona do 5. */
export function songPay(stars, difficulty, stage, lengthMs = 0, rules = 'simple') {
  const base = PAY_STARS[Math.max(0, Math.min(5, Math.floor(Number(stars) || 0)))];
  return round5(base * (PAY_DIFFICULTY[difficulty] ?? 1) * (1 + PAY_STAGE_STEP * (Math.max(1, stage) - 1)) * lengthMult(lengthMs) * (PAY_RULES[rules] ?? 1));
}

/** Ile dopłacić po nowym przejściu: płaci tylko poprawa gwiazdek (różnica wypłat), jak w GH3. */
export function payImprovement(oldStars, newStars, difficulty, stage, lengthMs = 0, rules = 'simple') {
  return newStars > oldStars ? songPay(newStars, difficulty, stage, lengthMs, rules) - songPay(oldStars, difficulty, stage, lengthMs, rules) : 0;
}

/** Trasy z zasadą (0.6.22), od drugiej kampanii: bez wymiany utworów albo utwór zaliczają tylko niebieskie gwiazdki. */
export const TOUR_RULES = { noswap: 1.1, blue: 1.5 };
/** Festiwal zamiast spokojnego klubu: trudniejsze utwory na etapie i tyle razy większa wypłata. */
export const FEST_PAY = 1.25;
export const isBlue = (r) => r.stars >= 5 && r.accuracy >= BLUE_ACCURACY;
/** Wybrana droga na etap `stage` (od 0): 'fest', 'calm' albo undefined. */
export const roadAt = (events, stage) => events.find((e) => e.type === 'road' && e.stage === stage)?.choice;
export const tourMult = (rule, events, stage) => (TOUR_RULES[rule] ?? 1) * (roadAt(events, stage) === 'fest' ? FEST_PAY : 1);
export const roundPay = (n) => round5(n);

/** Suma najlepszych gwiazdek z przejść bez przegranej. */
export const stageStars = (songs) => songs.reduce((a, s) => a + (s.passed ? s.stars : 0), 0);

/** Etap zaliczony: próg gwiazdek albo przejście wszystkich utworów (zabezpieczenie przed zablokowaniem). */
export function stagePassed(songs) {
  return songs.length > 0 && (stageStars(songs) >= STAGE_STARS || songs.every((s) => s.passed));
}

export function stageGrade(songs) {
  const st = stageStars(songs);
  return st >= GREAT_STARS ? 'great' : st >= STAGE_STARS ? 'good' : 'barely';
}

/** Przedpłata sponsora po zaliczeniu etapu `stage` (1-based). */
export function sponsorAdvance(stage, grade, fame = 1) {
  return round5(SPONSOR_BASE * stage * (SPONSOR_GRADE[grade] ?? 1) * fame);
}

/** Zdarzenia między etapami (0.4.63): prośba publiczności, płatny utwór sponsora, radio, zakład, awaria, koncert charytatywny. */
export const EVENT_KINDS = ['crowd', 'sponsor', 'radio', 'bet', 'sound', 'charity'];
/** Dalsze rodzaje (0.5.79); starsza gra ich nie zna, więc serwer losuje je tylko, gdy gra o nie prosi. */
export const MORE_KINDS = ['tv', 'critic', 'street'];
/** Telewizja: 5★ płaci tyle razy więcej, mniej gwiazdek tylko tę część. */
export const TV_WIN = 2.5;
export const TV_MISS = 0.5;
/** Krytyk: mnożnik od progu celności, poniżej najniższego `CRITIC_LOW`. */
export const CRITIC_STEPS = [[0.97, 2], [0.93, 1.5]];
export const CRITIC_LOW = 0.75;
/** Ulica: od połowy wypłaty przy pustym pasku publiczności do dwukrotnej przy pełnym. */
export const STREET_BASE = 0.5;
export const STREET_CROWD = 1.5;
/** Publiczność: premia do tylu wypłaty utworu przy pełnym pasku przez cały utwór. */
export const CROWD_BONUS = 0.5;
/** Radio: premia do tylu wypłaty utworu przy celności 100%. */
export const RADIO_BONUS = 1;
/** Awaria: za dogranie do końca dochodzi wypłata jak za 3★. */
export const SOUND_STARS = 3;
/** Zakład: wygrana oddaje stawkę tyle razy, przegrana tylko tę część. */
export const BET_WIN = 3;
export const BET_LOSS = 0.5;
/** Koncert charytatywny: o tyle za gwiazdkę rośnie następna przedpłata sponsora. */
export const CHARITY_FAME = 0.2;

/**
 * Rodzaj zdarzenia po etapie `stage` (od 1): kolejność z ziarna kampanii, bez powtórek, póki starczy.
 * `used` = rodzaje, które już były na tej trasie; podaje je gra znająca `MORE_KINDS`, wtedy losujemy ze wszystkich.
 */
export function eventKind(seed, stage, stages, used = null) {
  const kinds = used ? [...EVENT_KINDS, ...MORE_KINDS] : [...EVENT_KINDS];
  let a = (Number(seed) ^ 0x5bd1e995) >>> 0;
  for (let i = kinds.length - 1; i > 0; i--) {
    a = (Math.imul(a, 1664525) + 1013904223) >>> 0;
    const j = Math.floor((a / 4294967296) * (i + 1));
    [kinds[i], kinds[j]] = [kinds[j], kinds[i]];
  }
  if (used) {
    const fit = kinds.filter((k) => k !== 'charity' || stage < stages - 1);
    return fit.find((k) => !used.includes(k)) ?? fit[(stage - 1) % fit.length];
  }
  const kind = kinds[(stage - 1) % kinds.length];
  // Przed ostatnim etapem nie ma już sponsora, któremu można zaimponować.
  return kind === 'charity' && stage >= stages - 1 ? 'crowd' : kind;
}

/** Mnożnik utworu sponsora: 1,5, 1,75 albo 2. */
export const sponsorMult = (seed, stage) => 1.5 + (((Number(seed) >>> 0) + stage) % 3) * 0.25;

/** Etap (od 1), według którego płaci występ po etapie `after`. */
export const gigStage = (after, stages) => Math.min(stages, after + 1);

/** Stawka zakładu: wypłata za 3★. */
export const betStake = (difficulty, stage, lengthMs = 0, rules = 'simple') => songPay(3, difficulty, stage, lengthMs, rules);

/** Poziom propozycji na koniec trasy: o jeden trudniejszy. */
export function harderLevel(difficulty) {
  const all = Object.keys(PAY_DIFFICULTY);
  return all[Math.min(all.length - 1, all.indexOf(difficulty) + 1)];
}

/**
 * Wypłata za dograny występ. `r`: stars, accuracy (0–1), crowd (średni pasek publiczności 0–1), won (zakład).
 * Stawka zakładu schodzi z konta przy przyjęciu, więc tu wraca wielokrotność albo część.
 */
export function gigPay(gig, r, stage, lengthMs = 0) {
  const base = songPay(r.stars, gig.difficulty, stage, lengthMs, gig.rules);
  switch (gig.kind) {
    case 'crowd':
      return round5(base * (1 + CROWD_BONUS * Math.max(0, Math.min(1, r.crowd ?? 0))));
    case 'sponsor':
      return round5(base * (gig.mult ?? 1.5));
    case 'radio':
      return round5(base * (1 + RADIO_BONUS * Math.max(0, Math.min(1, r.accuracy ?? 0))));
    case 'sound':
      return base + songPay(SOUND_STARS, gig.difficulty, stage, lengthMs, gig.rules);
    case 'bet':
      return r.won ? base + gig.stake * BET_WIN : round5(gig.stake * BET_LOSS);
    case 'tv':
      return round5(base * (r.stars >= 5 ? TV_WIN : TV_MISS));
    case 'critic':
      return round5(base * (CRITIC_STEPS.find(([from]) => (r.accuracy ?? 0) >= from)?.[1] ?? CRITIC_LOW));
    case 'street':
      return round5(base * (STREET_BASE + STREET_CROWD * Math.max(0, Math.min(1, r.crowd ?? 0))));
    case 'finale':
      return base * FINALE_MULT;
    default:
      return 0;
  }
}

/**
 * Zarobek poza kampanią (autor 2026-12-23): za ukończony utwór, a za niebieskie gwiazdki drugie tyle.
 * Pierwsze granie utworu danego dnia płaci całość, powtórki połowę.
 */
export const QUICK_PAY = { easy: 50, medium: 100, hard: 150, expert: 200 };
/** Celność niebieskich gwiazdek (ranga S); razem z nimi musi być 5★. */
export const BLUE_ACCURACY = 0.98;

/** Za każdy z trzech celów utworu (0.6.21); drugi raz tego samego dnia za ten utwór połowa. */
export const GOAL_PAY = { easy: 10, medium: 20, hard: 30, expert: 40 };
export function goalPay(goals, difficulty, repeat = false, rules = 'simple') {
  const all = Math.max(0, Math.min(3, goals || 0)) * round5((GOAL_PAY[difficulty] ?? 0) * (PAY_RULES[rules] ?? 1));
  return repeat ? round5(all / 2) : all;
}

export function quickPay({ stars, accuracy }, difficulty, repeat = false, rules = 'simple') {
  if (!(stars >= 1)) return 0;
  const base = QUICK_PAY[difficulty] ?? 0;
  const all = stars >= 5 && accuracy >= BLUE_ACCURACY ? base * (1 + (PAY_RULES[rules] ?? 1)) : base;
  return repeat ? round5(all / 2) : all;
}

/**
 * Wypłata gracza zaproszonego do utworu kampanii: jego gwiazdki i jego poziom, etap z trasy właściciela.
 * Zakład z rywalem dotyczy tylko właściciela, więc gość dostaje zwykłą wypłatę; koncert charytatywny nie płaci nikomu.
 */
export function guestPay(r, difficulty, stage, lengthMs = 0, gig = null, rules = 'simple') {
  const kind = gig?.kind === 'bet' ? undefined : gig?.kind;
  return kind ? gigPay({ kind, difficulty, mult: gig.mult, rules }, r, stage, lengthMs) : songPay(r.stars, difficulty, stage, lengthMs, rules);
}

/** Premia za pokonanie rywala-ducha w utworze. */
export const rivalPay = (stars, difficulty, stage, lengthMs = 0, rules = 'simple') => round5(songPay(stars, difficulty, stage, lengthMs, rules) * RIVAL_BONUS);
