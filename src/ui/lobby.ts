/**
 * Lobby gry wieloosobowej (autor 2026-12-10): każdy gracz dołącza, naciskając próg lub strum na swoim urządzeniu
 * (pad; klawiatura według profilu sterowania, więc klawiatura numeryczna to osobne urządzenie). Każdy ustawia
 * gracza, profil sterowania, tryb, partię i poziom; nad wszystkim rywalizacja albo kooperacja. Ustawienia
 * zostają zapamiętane na kolejne sesje.
 */
import { DIFFICULTIES, INSTRUMENTS } from '../formats/model';
import { currentDevice, t, type TKey } from '../i18n';
import { cleanRuleset, RULESETS, type RulesetId } from '../game/ruleset';

/** Wiersze całej gry nad kartami graczy. */
const TOP_ROWS: string[] = ['mode', 'rules', 'fail', 'tempo'];
import type { ControlProfile } from '../input/controlProfiles';
import { choiceKey, type ControlChoice, type PrefsManager } from '../playerPrefs';
import type { InputManager } from '../input/input';
import { difficultyLabel, instrumentLabel, type LibraryEntry, type Part } from '../library/entry';
import type { Settings } from '../settings';
import { esc, nickHtml, Screen, type Nav } from './screens';
import { deviceIcon, strumIcon } from './playIcons';
import { cleanMods, KIND_MODS, MOD_FLAGS, modsSummary as summary, TEMPOS, toggleMod, type ModFlag, type Mods } from '../game/modifiers';
import { profileDevice } from '../game/playStyle';
import { allGamepads } from '../input/desktopPads';
import { isGuitarId } from '../input/knownGuitars';

const modsSummary = (m: Mods, strum: boolean) => summary(m, strum, t as (key: string, vars?: Record<string, string | number>) => string);

export type MpMode = 'versus' | 'coop';
export const MAX_PLAYERS = 4;
/** Gra wieloosobowa ma sens od dwóch graczy (autor 2026-12-10). */
export const MIN_PLAYERS = 2;

export interface LobbyPlayer {
  device: 'keyboard' | 'gamepad';
  /** Numer pada (Gamepad.index); klawiatura = null. */
  padIndex: number | null;
  /** Wybrany profil sterowania (`choiceKey`: `gracz/profil` albo id profilu przeglądarki). */
  controls: string;
  /** Profil gracza z serwera; null = gość. */
  playerId: string | null;
  instrument: string;
  difficulty: string;
  /** Modyfikatory gracza (bez tempa, które jest wspólne); zapisywane też w jego profilu. */
  mods?: Mods;
}

export interface LobbyMemory {
  mode: MpMode;
  /** Przegrana przy pustym pasku publiczności (autor 2026-12-17: wybór dla całej gry, domyślnie tak). */
  fail?: boolean;
  /** Tempo utworu dla całej gry (modyfikator, autor 2026-12-17, 0.4.21); brak = 100%. */
  tempo?: number;
  /** Zestaw zasad trafień dla wszystkich (0.6.7); brak = Klasyczny. */
  rules?: RulesetId;
  players: LobbyPlayer[];
}

/** Utwór kampanii ze znajomymi (autor 2026-12-23): właściciel trasy jest pierwszy i gra partią kampanii, reszta wybiera swoją. */
export interface LobbyCampaign {
  owner: LobbyPlayer & { playerId: string };
  choice: ControlChoice;
  fail: boolean;
  rules: RulesetId;
}

export interface LobbyDeps {
  settings: Settings;
  input: InputManager;
  prefs: PrefsManager;
  /** Zalogowani gracze (profil główny pierwszy). */
  sessions(): { id: string; nick: string }[];
  color(index: number, playerId: string | null): string;
  /** Mały awatar gracza (gotowy HTML). */
  face(playerId: string): string;
  start(memory: LobbyMemory): void;
  back(): void;
  changed(): void;
  sfx(kind: 'move' | 'confirm' | 'back' | 'error'): void;
}

type RowKind = 'mode' | 'rules' | 'fail' | 'tempo' | 'mods' | 'player' | 'controls' | 'gmode' | 'instrument' | 'difficulty' | 'play';
interface Row {
  kind: RowKind;
  p: number;
}

/** Klawisze nawigacji menu nigdy nie dołączają gracza. */
const NAV_CODES = new Set(['Enter', 'Escape', 'Backspace', 'Tab', 'Delete', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'F3', 'F8', 'F11', 'F12']);
const JOIN_ACTIONS = ['fret0', 'fret1', 'fret2', 'fret3', 'fret4', 'strumUp', 'strumDown'] as const;

export class LobbyScreen extends Screen {
  private entry: LibraryEntry | null = null;
  private firstPart: Part | null = null;
  mode: MpMode = 'versus';
  fail = true;
  tempo = 1;
  rules: RulesetId = 'classic';
  /** Notka o wspólnej kalibracji (0.4.25); pusta = każdy gracz ma swoją. */
  calibNote: () => string = () => '';
  /** Setlista zamiast utworu w nagłówku (0.4.41); null = zwykły utwór. */
  setlistLabel: () => string | null = () => null;
  players: LobbyPlayer[] = [];
  private camp: LobbyCampaign | null = null;
  private selected = 0;
  private info = '';
  /** Otwarta lista wyboru wartości wiersza (Enter na wierszu, autor 2026-12-17): zaznaczona pozycja. */
  private pick: number | null = null;

  constructor(
    parent: HTMLElement,
    private d: LobbyDeps,
  ) {
    super(parent, 'lobby');
    // Ramka zmniejsza się sama, gdy treść się nie mieści (autor 2026-12-17: z profilami było za duże).
    new ResizeObserver(() => this.fit()).observe(parent);
    this.el.addEventListener('click', (e) => {
      const el = e.target as HTMLElement;
      if (this.pick !== null) {
        const item = el.closest<HTMLElement>('[data-pick]');
        if (item) this.applyPick(Number(item.dataset.pick));
        else this.closePick();
        return;
      }
      const arrow = el.closest<HTMLElement>('[data-step]');
      const row = el.closest<HTMLElement>('[data-r]');
      // Wiersze właściciela kampanii są tylko do odczytu (`data-r` = -1).
      if (row && Number(row.dataset.r) < 0) return;
      if (row) this.selected = Number(row.dataset.r);
      if (arrow) return this.adjust(Number(arrow.dataset.step));
      if (el.closest('[data-act="play"]')) return this.nav('confirm');
      if (row) this.render();
    });
  }

  /** Otwiera lobby dla utworu; gracze z poprzedniej sesji wracają (pady tylko podłączone). */
  open(entry: LibraryEntry, part: Part, camp: LobbyCampaign | null = null): void {
    this.entry = entry;
    this.camp = camp;
    this.firstPart = part;
    const mem = this.d.settings.lobby;
    const pads = new Set(this.d.input.pads().map((p) => p.index));
    this.mode = mem?.mode === 'coop' ? 'coop' : 'versus';
    this.fail = mem?.fail !== false;
    this.rules = camp ? camp.rules : cleanRuleset(mem?.rules);
    this.tempo = TEMPOS.includes(mem?.tempo ?? 1) ? (mem?.tempo ?? 1) : 1;
    this.players = (mem?.players ?? [])
      .filter((p) => p.device === 'keyboard' || (p.padIndex !== null && pads.has(p.padIndex)))
      .slice(0, MAX_PLAYERS)
      .map((p) => ({ ...p, playerId: p.playerId && this.d.sessions().some((s) => s.id === p.playerId) ? p.playerId : null }));
    if (camp) {
      const o = camp.owner;
      const sameDevice = (p: LobbyPlayer): boolean => p.device === o.device && (o.device === 'gamepad' ? p.padIndex === o.padIndex : p.controls === o.controls);
      this.fail = camp.fail;
      this.players = [o, ...this.players.filter((p) => p.playerId !== o.playerId && !sameDevice(p)).slice(0, MAX_PLAYERS - 1)];
    }
    // Ten sam profil gracza tylko raz.
    const used = new Set<string>();
    for (const p of this.players) {
      if (this.isOwner(p)) {
        used.add(p.playerId!);
        continue;
      }
      if (p.playerId && used.has(p.playerId)) p.playerId = null;
      if (p.playerId) used.add(p.playerId);
      this.recall(p);
      this.fixControls(p);
      this.fixPart(p);
      p.mods = this.modsFor(p);
    }
    this.selected = this.players.length ? this.rows.findIndex((r) => r.kind === 'play') : 0;
    this.info = '';
    this.pick = null;
  }

  show(): void {
    super.show();
    this.d.input.rawListener = (device, code, padIndex) => this.onRaw(device, code, padIndex);
  }

  hide(): void {
    super.hide();
    this.d.input.rawListener = null;
  }

  /** Klawiatura w menu nie dochodzi do warstwy wejścia gry: dołączanie z klawiatury idzie tędy. */
  key(e: KeyboardEvent): boolean {
    // Shift+Tab: poprzedni gracz (sam Tab idzie przez nawigację jako 'alt').
    if (e.code === 'Tab' && e.shiftKey) {
      e.preventDefault();
      if (!e.repeat && this.pick === null) this.tab(-1);
      return true;
    }
    if (e.repeat) return false;
    if (this.onRaw('keyboard', e.code, -1)) {
      e.preventDefault();
      return true;
    }
    return false;
  }

  private isOwner(p: LobbyPlayer): boolean {
    return !!this.camp && p.playerId === this.camp.owner.playerId;
  }

  /** Wybór sterowania gracza (z jego profili; gość z profili zalogowanych albo przeglądarki). */
  private choice(p: LobbyPlayer): ControlChoice {
    if (this.isOwner(p)) return this.camp!.choice;
    return this.d.prefs.resolve(p.controls) ?? this.d.prefs.lastChoice(p.playerId);
  }

  private profile(p: LobbyPlayer): ControlProfile {
    return this.choice(p).cp;
  }

  /** Ostatnio używane sterowanie gracza (pasujące do jego urządzenia) oraz partia i poziom, także z gry solo. */
  private recall(p: LobbyPlayer): void {
    if (!p.playerId) return;
    const last = this.d.prefs.lastChoice(p.playerId);
    const b = last.cp.bindings;
    // Na klawiaturze profil wybiera klawisz dołączenia; przy dwóch graczach zmiana mogłaby zająć klawisze drugiego.
    const alone = this.players.every((q) => q === p || q.device !== 'keyboard');
    if (p.device === 'gamepad' ? b.gamepad.fret0.length > 0 : alone && b.keyboard.fret0.length > 0) p.controls = choiceKey(last);
    const { instrument, difficulty } = this.d.prefs.lastPart(p.playerId);
    p.instrument = instrument;
    p.difficulty = difficulty;
  }

  /** Sterowanie musi należeć do listy gracza (np. po zmianie gracza albo wylogowaniu): inaczej jego ostatnie. */
  private fixControls(p: LobbyPlayer): void {
    const ok = this.d.prefs.choicesFor(p.playerId).some((c) => choiceKey(c) === p.controls);
    if (!ok) p.controls = choiceKey(this.d.prefs.lastChoice(p.playerId));
  }

  /** Wszystkie profile sterowania, którymi można dołączyć: zalogowanych graczy albo przeglądarki. */
  private allChoices(): ControlChoice[] {
    return this.d.prefs.choicesFor(null);
  }

  private get rows(): Row[] {
    // W kampanii każdy gra na siebie, a tempo i modyfikatory wyznacza trasa.
    const rows: Row[] = this.camp ? [{ kind: 'fail', p: -1 }] : [{ kind: 'mode', p: -1 }, { kind: 'rules', p: -1 }, { kind: 'fail', p: -1 }, { kind: 'tempo', p: -1 }];
    const withPlayer = this.d.sessions().length > 0;
    this.players.forEach((q, p) => {
      if (this.isOwner(q)) return;
      if (withPlayer) rows.push({ kind: 'player', p });
      rows.push({ kind: 'controls', p }, { kind: 'gmode', p });
      if (!this.camp) rows.push({ kind: 'mods', p });
      rows.push({ kind: 'instrument', p }, { kind: 'difficulty', p });
    });
    rows.push({ kind: 'play', p: -1 });
    return rows;
  }

  // --- Dołączanie ---------------------------------------------------------------

  private onRaw(device: 'keyboard' | 'gamepad', code: string | number, padIndex: number): boolean {
    // Przy otwartej liście wyboru nikt nie dołącza (progi gitary to wtedy nawigacja).
    if (!this.isOpen || !this.entry || this.pick !== null) return false;
    if (device === 'keyboard') {
      if (NAV_CODES.has(code as string)) return false;
      // Klawisze z profilu sterowania gracza: dołącza ten gracz (jeśli jeszcze nie gra), inaczej gość.
      const taken = new Set(this.players.filter((p) => p.device === 'keyboard').map((p) => p.controls));
      const takenKeys = new Set(this.players.filter((p) => p.device === 'keyboard').flatMap((p) => JOIN_ACTIONS.flatMap((a) => this.profile(p).bindings.keyboard[a])));
      if (takenKeys.has(code as string)) return false;
      const prof = this.allChoices().find((c) => !taken.has(choiceKey(c)) && JOIN_ACTIONS.some((a) => c.cp.bindings.keyboard[a].includes(code as string)));
      if (!prof) return false;
      if (this.players.length >= MAX_PLAYERS) return this.full();
      this.join({ device: 'keyboard', padIndex: null, controls: choiceKey(prof) }, prof.owner);
      return true;
    }
    if (this.players.some((p) => p.device === 'gamepad' && p.padIndex === padIndex)) return false;
    if (this.players.length >= MAX_PLAYERS) return this.full();
    // Pad: profil z poprzedniej sesji dla tego pada, inaczej pierwszy wolny profil pada.
    const remembered = this.d.settings.lobby?.players.find((p) => p.device === 'gamepad' && p.padIndex === padIndex);
    const usedPads = new Set(this.players.filter((p) => p.device === 'gamepad').map((p) => p.controls));
    const all = this.allChoices();
    const pad = allGamepads().find((g) => g?.index === padIndex);
    const guitars = pad && isGuitarId(pad.id) ? all.filter((c) => profileDevice(c.cp) === 'guitar') : [];
    const padProfiles = guitars.length ? guitars : all.filter((c) => c.cp.template === 'pad1' || c.cp.template === 'pad2');
    const pick =
      (remembered && all.find((c) => choiceKey(c) === remembered.controls)) ??
      padProfiles.find((c) => !usedPads.has(choiceKey(c))) ??
      padProfiles[0] ??
      all[0];
    this.join({ device: 'gamepad', padIndex, controls: choiceKey(pick) }, pick.owner);
    return true;
  }

  private full(): boolean {
    this.d.sfx('error');
    return true;
  }

  /** Dołącza gracza; `owner` = właściciel profilu sterowania, którym dołączył (ten gracz, jeśli jeszcze nie gra). */
  private join(p: Pick<LobbyPlayer, 'device' | 'padIndex' | 'controls'>, owner: string | null = null): void {
    const used = new Set(this.players.map((q) => q.playerId).filter(Boolean));
    const free = owner && !used.has(owner) ? { id: owner } : this.d.sessions().find((s) => !used.has(s.id));
    const base = this.firstPart!;
    const player: LobbyPlayer = { ...p, playerId: free?.id ?? null, instrument: base.instrument, difficulty: base.difficulty };
    // Profil sterowania innego gracza zostaje tylko gościowi; gracz z profilem gra swoimi.
    if (player.playerId && owner !== player.playerId) {
      const own = this.d.prefs.choicesFor(player.playerId);
      const same = own.find((c) => c.cp.id === this.d.prefs.resolve(p.controls)?.cp.id);
      player.controls = choiceKey(same ?? this.d.prefs.lastChoice(player.playerId));
    }
    if (player.device === 'gamepad') this.recall(player);
    else if (player.playerId) Object.assign(player, this.d.prefs.lastPart(player.playerId));
    this.fixControls(player);
    this.fixPart(player);
    player.mods = this.modsFor(player);
    this.players.push(player);
    this.info = '';
    this.d.sfx('confirm');
    this.selected = this.rows.findIndex((r) => r.p === this.players.length - 1);
    this.render();
  }

  // --- Partie ---------------------------------------------------------------

  private instruments(): string[] {
    return INSTRUMENTS.filter((i) => this.entry!.parts.some((p) => p.instrument === i));
  }

  private difficulties(instrument: string): string[] {
    return DIFFICULTIES.filter((d) => this.entry!.parts.some((p) => p.instrument === instrument && p.difficulty === d));
  }

  /** Partia gracza musi istnieć w utworze: inaczej najbliższy poziom (albo pierwszy instrument). */
  private fixPart(p: LobbyPlayer): void {
    const insts = this.instruments();
    if (!insts.includes(p.instrument)) p.instrument = insts[0] ?? this.entry!.parts[0].instrument;
    const diffs = this.difficulties(p.instrument);
    if (!diffs.includes(p.difficulty)) {
      const want = DIFFICULTIES.indexOf(p.difficulty as never);
      p.difficulty = [...diffs].sort((a, b) => Math.abs(DIFFICULTIES.indexOf(a as never) - want) - Math.abs(DIFFICULTIES.indexOf(b as never) - want))[0] ?? diffs[0];
    }
  }

  /** Partia gracza z utworu (do gry). */
  partOf(p: LobbyPlayer): Part {
    const parts = this.entry!.parts;
    return parts.find((q) => q.instrument === p.instrument && q.difficulty === p.difficulty) ?? parts[0];
  }

  // --- Nazwy ---------------------------------------------------------------

  nameOf(p: LobbyPlayer, i: number): string {
    return this.d.sessions().find((s) => s.id === p.playerId)?.nick ?? t('mp.guest', { n: i + 1 });
  }

  private deviceLabel(p: LobbyPlayer): string {
    return p.device === 'keyboard' ? t('mp.keyboard') : t('mp.pad', { n: (p.padIndex ?? 0) + 1 });
  }

  // --- Ekran ---------------------------------------------------------------

  render(): void {
    if (!this.entry) return;
    const rows = this.rows;
    const sel = rows[this.selected] ?? rows[0];
    // Wiersz w stylu „Kto gra?” (autor 2026-12-17): panel, etykieta, wartość w okienku z ikonką.
    // Strzałek nie widać; lewa i prawa połowa okienka to niewidoczne pola kliknięcia ← →.
    const cell = (r: number, label: string, value: string, icon = '') => {
      const on = r === this.selected;
      return (
        `<div class="lb-row${on ? ' sel' : ''}" data-r="${r}"><span class="lb-label">${esc(label)}</span>` +
        `<span class="lb-value"><span class="lb-vt">${esc(value)}</span>${icon}<b data-step="-1"></b><b data-step="1"></b></span></div>`
      );
    };
    const mainId = this.d.sessions()[0]?.id;
    const modeIdx = rows.findIndex((r) => r.kind === 'mode');
    const failIdx = rows.findIndex((r) => r.kind === 'fail');
    const rulesIdx = rows.findIndex((r) => r.kind === 'rules');
    const tempoIdx = rows.findIndex((r) => r.kind === 'tempo');
    const cards: string[] = [];
    for (let i = 0; i < MAX_PLAYERS; i++) {
      const p = this.players[i];
      if (!p) {
        cards.push(`<div class="lb-card lb-empty"><div class="lb-join">${esc(t(i === this.players.length ? 'mp.join' : 'mp.free'))}</div></div>`);
        continue;
      }
      const ch = this.choice(p);
      const c = ch.cp;
      const own = this.isOwner(p);
      const kinds = ['player', 'controls', 'gmode', 'instrument', 'difficulty'] as const;
      const body = (own ? kinds.map((kind) => ({ r: { kind, p: i } as Row, ri: -1 })) : rows.map((r, ri) => ({ r, ri })))
        .filter(({ r }) => r.p === i)
        .map(({ r, ri }) => {
          switch (r.kind) {
            case 'player':
              return cell(
                ri,
                t('mp.player'),
                p.playerId ? this.nameOf(p, i) : t('mp.guestLabel'),
                p.playerId && p.playerId === mainId ? '<span class="mi-star">★</span>' : '',
              );
            case 'controls':
              return cell(ri, t('mp.controls'), this.d.prefs.label(ch, p.playerId), deviceIcon(p.device === 'keyboard' ? 'keyboard' : ch ? profileDevice(ch.cp, (p.padIndex != null ? allGamepads()[p.padIndex]?.id : '') ?? '') : 'gamepad'));
            case 'gmode':
              return cell(ri, t('mp.gmode'), t(c.gamepadMode ? 'cp.mode.pad' : 'cp.mode.strum'), strumIcon(!c.gamepadMode));
            case 'mods':
              return cell(ri, t('mods.row'), modsSummary(p.mods ?? {}, !c.gamepadMode));
            case 'instrument':
              return cell(ri, t('mp.instrument'), instrumentLabel(p.instrument));
            default:
              return cell(ri, t('mp.difficulty'), difficultyLabel(p.difficulty));
          }
        })
        .join('');
      cards.push(
        `<div class="lb-card${sel.p === i ? ' cur' : ''}${own ? ' own' : ''}"><div class="lb-head" style="color:${this.d.color(i, p.playerId)}">` +
          `<span class="lb-who">${p.playerId ? this.d.face(p.playerId) : ''}${i + 1}. ${nickHtml(this.nameOf(p, i))}</span><small>${esc(this.deviceLabel(p))}</small></div>${body}</div>`,
      );
    }
    const playIdx = rows.findIndex((r) => r.kind === 'play');
    const failIcon = this.fail ? '<span class="mi-on">✔</span>' : '<span class="mi-off">✖</span>';
    const onTop = !this.camp && TOP_ROWS.includes(sel.kind);
    const hint = t('mp.hint', { altDo: t(onTop ? 'mp.altTop' : 'mp.altPlayer'), okDo: t(sel.kind === 'play' ? 'mp.okPlay' : 'mp.okList') });
    this.el.innerHTML =
      `<div class="lb-frame">` +
      `<div class="lb-title">${esc(t(this.camp ? 'camp.friendsTitle' : 'mp.title'))}</div>` +
      (this.setlistLabel()
        ? `<div class="lb-song"><span class="lb-stitle">${esc(this.setlistLabel()!)}</span></div>`
        : `<div class="lb-song"><span class="lb-stitle">${esc(this.entry.title)}</span> <span class="lb-sartist">· ${esc(this.entry.artist)}</span></div>`) +
      `<div class="lb-mode">${this.camp ? '' : cell(modeIdx, t('mp.mode'), t(this.mode === 'versus' ? 'mp.versus' : 'mp.coop'))}${this.camp ? '' : cell(rulesIdx, t('mp.rules'), t(`rules.${this.rules}` as TKey).toUpperCase())}${cell(failIdx, t('fail.row'), t(this.fail ? 'fail.on' : 'fail.off'), failIcon)}${this.camp ? '' : cell(tempoIdx, t('mp.tempo'), `${Math.round(this.tempo * 100)}%`)}</div>` +
      `<div class="lb-desc">${esc(t(this.camp ? 'camp.friendsDesc' : this.mode === 'versus' ? 'mp.versusDesc' : 'mp.coopDesc'))}</div>` +
      (this.calibNote() ? `<div class="lb-calib">${esc(this.calibNote())}</div>` : '') +
      `<div class="lb-cards">${cards.join('')}</div>` +
      `<div class="lb-play${this.selected === playIdx ? ' sel' : ''}${this.players.length >= MIN_PLAYERS ? '' : ' off'}" data-r="${playIdx}" data-act="play">${esc(t('mp.play'))}</div>` +
      `<div class="lb-info">${this.info ? esc(this.info) : ''}</div>` +
      `</div>` +
      this.pickHtml() +
      `<div class="screen-hint"><span>${esc(hint + (currentDevice() === 'keyboard' ? t(this.camp ? 'camp.hintPage' : 'mp.hintPage') : ''))}</span></div>`;
    this.fit();
  }

  /**
   * Skala ramki: treść ma naturalną wysokość, a miejsce jest od góry ramki do podpowiedzi na dole
   * (na wyższych ekranach ramka schodzi o `--ui-extra`, czyli połowę dodatkowej wysokości).
   */
  private fit(): void {
    const frame = this.el.querySelector<HTMLElement>('.lb-frame');
    const layer = this.el.parentElement;
    if (!frame || !layer || !this.isOpen) return;
    const h = layer.clientHeight;
    const top = 10 + Math.max(0, h - 360) / 2;
    const room = h - 22 - top;
    frame.style.width = frame.style.left = frame.style.scale = '';
    const need = frame.offsetHeight;
    if (need <= room) return;
    // Ograniczeniem jest tylko wysokość: ramka szersza o odwrotność skali, więc po zmniejszeniu
    // nadal zajmuje całą szerokość (autor 2026-12-17: lobby było ściśnięte).
    const scale = Math.max(0.6, room / need);
    const width = frame.offsetWidth / scale;
    frame.style.width = `${width}px`;
    frame.style.left = `${(layer.clientWidth - width) / 2}px`;
    frame.style.scale = String(Math.max(0.6, room / frame.offsetHeight));
  }

  nav(n: Nav): void {
    if (this.pick !== null) return this.navPick(n);
    const rows = this.rows;
    switch (n) {
      case 'up':
      case 'down':
        this.selected = (this.selected + (n === 'up' ? -1 : 1) + rows.length) % rows.length;
        this.d.sfx('move');
        return this.render();
      case 'left':
      case 'right':
        return this.adjust(n === 'left' ? -1 : 1);
      // Tab / Ⓧ: na górze GRA ↔ PRZEGRANA, przy graczach następny gracz (autor 2026-12-17);
      // PageUp: wybór trybu gry; PageDown: przycisk GRAJ (autor 2026-12-10).
      case 'alt':
        return this.tab(1);
      case 'pageUp':
      case 'pageDown': {
        const to = rows.findIndex((r) => r.kind === (n === 'pageUp' ? (this.camp ? 'fail' : 'mode') : 'play'));
        if (to !== this.selected) this.d.sfx('move');
        this.selected = to;
        return this.render();
      }
      case 'confirm':
        // Enter gra tylko na przycisku GRAJ; na wierszu otwiera listę wartości (autor 2026-12-17).
        if (rows[this.selected]?.kind !== 'play') return this.openPick();
        if (this.players.length < MIN_PLAYERS) {
          this.info = t('mp.needPlayers', { n: MIN_PLAYERS });
          this.d.sfx('error');
          return this.render();
        }
        // Utwór kampanii zostawia tryb, przegraną i tempo zwykłej gry wieloosobowej bez zmian.
        this.d.settings.lobby = { mode: this.mode, fail: this.camp ? this.d.settings.lobby?.fail : this.fail, tempo: this.tempo, rules: this.camp ? this.d.settings.lobby?.rules : this.rules, players: this.players.map((p) => ({ ...p })) };
        this.d.changed();
        return this.d.start({ mode: this.mode, fail: this.fail, tempo: this.tempo, rules: this.rules, players: this.players.map((p) => ({ ...p })) });
      case 'del': {
        const r = rows[this.selected];
        if (!r || r.p < 0) return;
        this.players.splice(r.p, 1);
        this.selected = Math.min(this.selected, this.rows.length - 1);
        this.d.sfx('back');
        return this.render();
      }
      case 'back':
        this.d.sfx('back');
        return this.d.back();
    }
  }

  /** Fokus na pierwszy wiersz następnego (dir 1) albo poprzedniego (-1) gracza, w kółko. */
  private focusPlayer(dir: number): void {
    const n = this.players.length;
    if (!n) return this.d.sfx('error');
    const cur = this.rows[this.selected]?.p ?? -1;
    let next = cur < 0 ? (dir > 0 ? 0 : n - 1) : (cur + dir + n) % n;
    // Karta właściciela kampanii nie ma wierszy do zmiany.
    if (this.isOwner(this.players[next])) next = (next + dir + n) % n;
    const to = this.rows.findIndex((r) => r.p === next);
    if (to < 0) return this.d.sfx('error');
    this.selected = to;
    this.d.sfx('move');
    this.render();
  }

  /** Tab: w wierszu GRA / PRZEGRANA przełącza między nimi, inaczej fokus na następnego gracza. */
  private tab(dir: number): void {
    const kind = this.rows[this.selected]?.kind;
    if (!this.camp && kind && TOP_ROWS.includes(kind)) {
      const next = TOP_ROWS[(TOP_ROWS.indexOf(kind) + 1) % TOP_ROWS.length];
      this.selected = this.rows.findIndex((r) => r.kind === next);
      this.d.sfx('move');
      return this.render();
    }
    this.focusPlayer(dir);
  }

  /** Możliwe wartości wiersza: kolejność, bieżąca, nazwy i zapis. `null` = wiersz bez wartości (GRAJ). */
  /** Modyfikatory gracza bez tempa (tempo jest wspólne): z profilu gracza, gość zostaje przy swoich. */
  private modsFor(p: LobbyPlayer): Mods {
    if (this.camp) return {};
    const m = p.playerId ? this.d.prefs.mods(p.playerId) : cleanMods(p.mods);
    delete m.tempo;
    return m;
  }

  private options(r: Row): {
    values: unknown[];
    cur: unknown;
    label: (v: unknown) => string;
    apply: (v: unknown) => void;
    /** Lista do zaznaczania: Enter przełącza pozycję, lista zostaje otwarta. */
    multi?: boolean;
    isOn?: (v: unknown) => boolean;
  } | null {
    if (r.kind === 'mode')
      return { values: ['versus', 'coop'], cur: this.mode, label: (v) => t(v === 'versus' ? 'mp.versus' : 'mp.coop'), apply: (v) => (this.mode = v as MpMode) };
    if (r.kind === 'rules') return { values: [...RULESETS], cur: this.rules, label: (v) => t(`rules.${v}` as TKey), apply: (v) => (this.rules = v as RulesetId) };
    if (r.kind === 'fail') return { values: [true, false], cur: this.fail, label: (v) => t(v ? 'fail.on' : 'fail.off'), apply: (v) => (this.fail = v as boolean) };
    if (r.kind === 'tempo')
      return { values: [...TEMPOS], cur: this.tempo, label: (v) => `${Math.round((v as number) * 100)}%`, apply: (v) => (this.tempo = v as number) };
    if (r.kind === 'play') return null;
    const p = this.players[r.p];
    if (!p) return null;
    switch (r.kind) {
      case 'player': {
        const used = new Set(this.players.filter((q) => q !== p).map((q) => q.playerId));
        const values = [null, ...this.d.sessions().map((s) => s.id).filter((id) => !used.has(id))];
        return {
          values,
          cur: p.playerId,
          label: (v) => (v ? this.d.sessions().find((s) => s.id === v)?.nick ?? '?' : t('mp.guestLabel')),
          apply: (v) => {
            if (p.playerId === v) return;
            p.playerId = v as string | null;
            // Inny gracz = jego profile sterowania (ostatnio używany).
            p.controls = choiceKey(this.d.prefs.lastChoice(p.playerId));
            this.recall(p);
            this.fixControls(p);
            this.fixPart(p);
            p.mods = this.modsFor(p);
          },
        };
      }
      case 'controls': {
        // Klawiatura: profile z klawiszami progów, bez profili innych graczy klawiatury; pad: profile z przyciskami pada.
        const taken = new Set(this.players.filter((q) => q !== p && q.device === 'keyboard').map((q) => q.controls));
        const choices = this.d.prefs
          .choicesFor(p.playerId)
          .filter((c) => (p.device === 'keyboard' ? !taken.has(choiceKey(c)) && c.cp.bindings.keyboard.fret0.length > 0 : c.cp.bindings.gamepad.fret0.length > 0));
        return {
          values: choices.map(choiceKey),
          cur: p.controls,
          label: (v) => this.d.prefs.label(choices.find((c) => choiceKey(c) === v)!, p.playerId),
          apply: (v) => (p.controls = v as string),
        };
      }
      case 'mods': {
        // Lista do zaznaczania: Enter przełącza i lista zostaje otwarta.
        const strum = !this.choice(p).cp.gamepadMode;
        const cur = p.mods ?? {};
        return {
          values: MOD_FLAGS,
          cur: null,
          multi: true,
          isOn: (v) => cur[v as ModFlag] === true,
          label: (v) => t(`mods.${v as ModFlag}`) + (KIND_MODS.includes(v as ModFlag) && !strum ? ` (${t('mods.noStrum')})` : ''),
          apply: (v) => {
            const next: Mods = toggleMod(p.mods ?? {}, v as ModFlag);
            p.mods = next;
            if (p.playerId) this.d.prefs.setMods(p.playerId, { ...next, tempo: this.d.prefs.mods(p.playerId).tempo });
          },
        };
      }
      case 'gmode': {
        const ch = this.choice(p);
        return {
          values: [false, true],
          cur: ch.cp.gamepadMode,
          label: (v) => t(v ? 'cp.mode.pad' : 'cp.mode.strum'),
          apply: (v) => {
            if (ch.cp.gamepadMode === v) return;
            ch.cp.gamepadMode = v as boolean;
            this.d.prefs.save(ch.owner);
          },
        };
      }
      case 'instrument':
        return {
          values: this.instruments(),
          cur: p.instrument,
          label: (v) => instrumentLabel(v as string),
          apply: (v) => {
            p.instrument = v as string;
            this.fixPart(p);
          },
        };
      default:
        return { values: this.difficulties(p.instrument), cur: p.difficulty, label: (v) => difficultyLabel(v as string), apply: (v) => (p.difficulty = v as string) };
    }
  }

  private adjust(step: number): void {
    const r = this.rows[this.selected];
    const o = r && this.options(r);
    if (!o || !o.values.length) return;
    if (o.multi) return this.openPick();
    const i = Math.max(0, o.values.indexOf(o.cur));
    o.apply(o.values[(i + step + o.values.length) % o.values.length]);
    this.d.sfx('move');
    this.render();
  }

  // --- Lista wyboru (wygląd jak menu sortowania w wyborze utworu) ---------------

  private openPick(): void {
    const r = this.rows[this.selected];
    const o = r && this.options(r);
    if (!o || !o.values.length) return this.d.sfx('error');
    this.pick = Math.max(0, o.values.indexOf(o.cur));
    this.d.sfx('confirm');
    this.render();
  }

  private closePick(): void {
    this.pick = null;
    this.d.sfx('back');
    this.render();
  }

  private applyPick(i: number): void {
    const r = this.rows[this.selected];
    const o = r && this.options(r);
    if (o?.multi) {
      if (o.values[i] !== undefined) o.apply(o.values[i]);
      this.pick = i;
      this.d.sfx('move');
      return this.render();
    }
    this.pick = null;
    if (o && o.values[i] !== undefined) o.apply(o.values[i]);
    this.d.sfx('confirm');
    this.render();
  }

  private navPick(n: Nav): void {
    const o = this.options(this.rows[this.selected]);
    if (!o) return this.closePick();
    switch (n) {
      case 'up':
      case 'down':
      case 'pageUp':
      case 'pageDown': {
        const step = n === 'up' ? -1 : n === 'down' ? 1 : n === 'pageUp' ? -99 : 99;
        const next = Math.max(0, Math.min(o.values.length - 1, this.pick! + step));
        if (next === this.pick) return;
        this.pick = next;
        this.d.sfx('move');
        return this.render();
      }
      case 'confirm':
      case 'right':
        return this.applyPick(this.pick!);
      case 'back':
      case 'alt':
      case 'left':
        return this.closePick();
    }
  }

  private pickHtml(): string {
    if (this.pick === null) return '';
    const r = this.rows[this.selected];
    const o = r && this.options(r);
    if (!o) return '';
    const items = o.values
      .map((v, i) => {
        const tick = o.multi ? (o.isOn?.(v) ? '<span class="mi-on">✔</span> ' : '<span class="mi-off">✖</span> ') : '';
        return `<div class="ss-sortitem${i === this.pick ? ' on' : ''}${v === o.cur ? ' cur' : ''}" data-pick="${i}"><span class="ss-sortmark"></span>${tick}${esc(o.label(v))}</div>`;
      })
      .join('');
    return `<div class="ss-sortbox lb-pick"><div class="ss-sorttitle">${esc(this.rowLabel(r))}</div>${items}<div class="ss-sorthint">${esc(t('mp.pickHint'))}</div></div>`;
  }

  private rowLabel(r: Row): string {
    const name = r.p >= 0 ? `${this.nameOf(this.players[r.p], r.p)}: ` : '';
    const key = { mode: 'mp.mode', rules: 'rules.row', fail: 'fail.row', tempo: 'mp.tempo', mods: 'mods.row', player: 'mp.player', controls: 'mp.controls', gmode: 'mp.gmode', instrument: 'mp.instrument', difficulty: 'mp.difficulty', play: 'mp.play' } as const;
    return name + t(key[r.kind]);
  }
}

