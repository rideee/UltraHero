/**
 * Zestawy zasad trafień (0.6.4–0.6.7, docs/plan-0.6.md). „Klasyczny” celuje w Clone Hero (czego on nie podaje, bierzemy
 * z YARG Casual, decyzja autora 2026-12-25), „Uproszczony” to dokładnie gra sprzed 0.6. `Judge` czyta wszystko stąd.
 * Każdy zestaw ma osobne tabele wyników. Zmiana liczb = RULES w server/compat.mjs.
 */
export type RulesetId = 'classic' | 'simple';
export const RULESETS: RulesetId[] = ['classic', 'simple'];

export interface Ruleset {
  id: RulesetId;
  /** Połowy okien (s): Perfect, Good, OK (najdalsze trafienie). */
  window: { perfect: number; good: number; ok: number };
  /** Czasy dla gracza: przy innym tempie utworu zostają te same (inaczej liczone w czasie utworu). */
  playerTime: boolean;
  /** Ile po strumie można docisnąć progi; to samo, gdy w oknie nie ma nuty. */
  strum: number;
  strumEmpty: number;
  /** Strum tuż po HOPO / tapie zagranym progiem nie jest overstrumem. */
  hopoStrum: number;
  /** Próg trzymany od wcześniej zalicza HOPO i tap. */
  heldHits: boolean;
  /** Strum może ominąć nutę: zawsze albo tylko bez combo. */
  strumSkips: boolean;
  /** Niższe progi wolno trzymać też przy akordach HOPO i tap. */
  anchorChords: boolean;
  /** Inne nuty grają się normalnie przy trzymanej długiej. */
  extendedSustains: boolean;
  /** Zapas przy puszczaniu długiej nuty. */
  release: number;
  /** Długi akord płaci jak jedna nuta (nuty różnej długości osobno). */
  chordTailOnce: boolean;
  /** Długi akord trwa, dopóki gracz trzyma choć jeden jego próg (jak w Clone Hero); puszczona nuta gaśnie sama. */
  partialChords: boolean;
  /** Overstrum psuje frazę Ultra i zrywa trzymane nuty. */
  overstrumBreaks: boolean;
  /** Overstrum przed pierwszą nutą, w przerwie od tylu sekund i po ostatniej nie karze; 0 = karze zawsze. */
  restGap: number;
  /** Pełny pasek Ultra starcza na tyle taktów; 0 = `ultraBeats` bitów. */
  ultraBars: number;
  ultraBeats: number;
  /** Whammy ładuje pełny pasek w tyle bitów. */
  whammyBeats: number;
  /** Bonus za solówkę liczy się do gwiazdek. */
  soloStars: boolean;
  /** Progi gwiazdek: wynik ÷ wynik bez mnożnika. */
  stars: readonly number[];
}

export const RULES: Record<RulesetId, Ruleset> = {
  classic: {
    id: 'classic',
    window: { perfect: 0.0225, good: 0.045, ok: 0.07 },
    playerTime: true,
    strum: 0.05,
    strumEmpty: 0.03,
    hopoStrum: 0.08,
    heldHits: true,
    strumSkips: false,
    anchorChords: true,
    extendedSustains: true,
    release: 0.025,
    chordTailOnce: true,
    partialChords: true,
    overstrumBreaks: true,
    restGap: 9,
    ultraBars: 8,
    ultraBeats: 32,
    whammyBeats: 30,
    soloStars: false,
    stars: [0.24, 0.48, 1, 2, 2.8],
  },
  simple: {
    id: 'simple',
    window: { perfect: 0.045, good: 0.09, ok: 0.14 },
    playerTime: false,
    strum: 0.06,
    strumEmpty: 0,
    hopoStrum: 0.1,
    heldHits: false,
    strumSkips: true,
    anchorChords: false,
    extendedSustains: false,
    release: 0.08,
    chordTailOnce: false,
    partialChords: false,
    overstrumBreaks: false,
    restGap: 0,
    ultraBars: 0,
    ultraBeats: 32,
    whammyBeats: 32,
    soloStars: true,
    stars: [0.21, 0.46, 0.77, 2.2, 3.5],
  },
};

export const DEFAULT_RULESET: RulesetId = 'classic';
/** Zapisany wybór; nieznany albo brak = Klasyczny. */
export const cleanRuleset = (v: unknown): RulesetId => (v === 'simple' ? 'simple' : 'classic');

/**
 * Zestaw w kluczu tabeli wyników (`mods`): Klasyczny dopisuje `classic` na początku, a brak dopisku to Uproszczony.
 * Dzięki temu wyniki sprzed 0.6 same trafiają do tabel Uproszczonego.
 */
export const CLASSIC_KEY = 'classic';
export const withRuleset = (mods: string, id: RulesetId): string => (id === 'classic' ? [CLASSIC_KEY, mods].filter(Boolean).join('+') : mods);
export const rulesetOf = (mods: string | null | undefined): RulesetId => ((mods ?? '').split('+').includes(CLASSIC_KEY) ? 'classic' : 'simple');
/** Same modyfikatory, bez zestawu zasad. */
export const plainMods = (mods: string | null | undefined): string => (mods ?? '').split('+').filter((p) => p && p !== CLASSIC_KEY).join('+');
