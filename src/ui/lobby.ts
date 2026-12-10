/**
 * Lobby gry wieloosobowej (autor 2026-12-10): każdy gracz dołącza, naciskając próg lub strum na swoim urządzeniu
 * (pad; klawiatura według profilu sterowania, więc klawiatura numeryczna to osobne urządzenie). Każdy ustawia
 * gracza, profil sterowania, tryb, partię i poziom; nad wszystkim rywalizacja albo kooperacja. Ustawienia
 * zostają zapamiętane na kolejne sesje.
 */
import { DIFFICULTIES, INSTRUMENTS } from '../formats/model';
import { currentDevice, t } from '../i18n';
import { controlName, type ControlProfile } from '../input/controlProfiles';
import type { InputManager } from '../input/input';
import { difficultyLabel, instrumentLabel, type LibraryEntry, type Part } from '../library/entry';
import type { Settings } from '../settings';
import { esc, Screen, type Nav } from './screens';

export type MpMode = 'versus' | 'coop';
export const MAX_PLAYERS = 4;
/** Gra wieloosobowa ma sens od dwóch graczy (autor 2026-12-10). */
export const MIN_PLAYERS = 2;

export interface LobbyPlayer {
  device: 'keyboard' | 'gamepad';
  /** Numer pada (Gamepad.index); klawiatura = null. */
  padIndex: number | null;
  controls: string;
  /** Profil gracza z serwera; null = gość. */
  playerId: string | null;
  instrument: string;
  difficulty: string;
}

export interface LobbyMemory {
  mode: MpMode;
  players: LobbyPlayer[];
}

export interface LobbyDeps {
  settings: Settings;
  input: InputManager;
  /** Zalogowani gracze (profil główny pierwszy). */
  sessions(): { id: string; nick: string }[];
  color(index: number, playerId: string | null): string;
  start(memory: LobbyMemory): void;
  back(): void;
  changed(): void;
  sfx(kind: 'move' | 'confirm' | 'back' | 'error'): void;
}

type RowKind = 'mode' | 'player' | 'controls' | 'gmode' | 'instrument' | 'difficulty' | 'play';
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
  players: LobbyPlayer[] = [];
  private selected = 0;
  private info = '';

  constructor(
    parent: HTMLElement,
    private d: LobbyDeps,
  ) {
    super(parent, 'lobby');
    this.el.addEventListener('click', (e) => {
      const el = e.target as HTMLElement;
      const arrow = el.closest<HTMLElement>('[data-step]');
      const row = el.closest<HTMLElement>('[data-r]');
      if (row) this.selected = Number(row.dataset.r);
      if (arrow) return this.adjust(Number(arrow.dataset.step));
      if (el.closest('[data-act="play"]')) return this.nav('confirm');
      if (el.closest('[data-act="back"]')) return this.nav('back');
      if (row) this.render();
    });
  }

  /** Otwiera lobby dla utworu; gracze z poprzedniej sesji wracają (pady tylko podłączone). */
  open(entry: LibraryEntry, part: Part): void {
    this.entry = entry;
    this.firstPart = part;
    const mem = this.d.settings.lobby;
    const pads = new Set(this.d.input.pads().map((p) => p.index));
    this.mode = mem?.mode === 'coop' ? 'coop' : 'versus';
    this.players = (mem?.players ?? [])
      .filter((p) => p.device === 'keyboard' || (p.padIndex !== null && pads.has(p.padIndex)))
      .filter((p) => this.profiles.some((c) => c.id === p.controls))
      .slice(0, MAX_PLAYERS)
      .map((p) => ({ ...p, playerId: p.playerId && this.d.sessions().some((s) => s.id === p.playerId) ? p.playerId : null }));
    // Ten sam profil gracza tylko raz.
    const used = new Set<string>();
    for (const p of this.players) {
      if (p.playerId && used.has(p.playerId)) p.playerId = null;
      if (p.playerId) used.add(p.playerId);
      this.fixPart(p);
    }
    this.selected = this.players.length ? this.rows.findIndex((r) => r.kind === 'play') : 0;
    this.info = '';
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
      if (!e.repeat) this.focusPlayer(-1);
      return true;
    }
    if (e.repeat) return false;
    if (this.onRaw('keyboard', e.code, -1)) {
      e.preventDefault();
      return true;
    }
    return false;
  }

  private get profiles(): ControlProfile[] {
    return this.d.settings.controlProfiles;
  }

  private profile(id: string): ControlProfile {
    return this.profiles.find((c) => c.id === id) ?? this.profiles[0];
  }

  private get rows(): Row[] {
    const rows: Row[] = [{ kind: 'mode', p: -1 }];
    const withPlayer = this.d.sessions().length > 0;
    this.players.forEach((_, p) => {
      if (withPlayer) rows.push({ kind: 'player', p });
      rows.push({ kind: 'controls', p }, { kind: 'gmode', p }, { kind: 'instrument', p }, { kind: 'difficulty', p });
    });
    rows.push({ kind: 'play', p: -1 });
    return rows;
  }

  // --- Dołączanie ---------------------------------------------------------------

  private onRaw(device: 'keyboard' | 'gamepad', code: string | number, padIndex: number): boolean {
    if (!this.isOpen || !this.entry) return false;
    if (device === 'keyboard') {
      if (NAV_CODES.has(code as string)) return false;
      const taken = new Set(this.players.filter((p) => p.device === 'keyboard').map((p) => p.controls));
      const prof = this.profiles.find((c) => !taken.has(c.id) && JOIN_ACTIONS.some((a) => c.bindings.keyboard[a].includes(code as string)));
      if (!prof) return false;
      if (this.players.length >= MAX_PLAYERS) return this.full();
      this.join({ device: 'keyboard', padIndex: null, controls: prof.id });
      return true;
    }
    if (this.players.some((p) => p.device === 'gamepad' && p.padIndex === padIndex)) return false;
    if (this.players.length >= MAX_PLAYERS) return this.full();
    // Pad: profil z poprzedniej sesji dla tego pada, inaczej pierwszy wolny profil pada.
    const remembered = this.d.settings.lobby?.players.find((p) => p.device === 'gamepad' && p.padIndex === padIndex)?.controls;
    const usedPads = new Set(this.players.filter((p) => p.device === 'gamepad').map((p) => p.controls));
    const padProfiles = this.profiles.filter((c) => c.template === 'pad1' || c.template === 'pad2');
    const controls =
      (remembered && this.profiles.some((c) => c.id === remembered) ? remembered : undefined) ??
      padProfiles.find((c) => !usedPads.has(c.id))?.id ??
      padProfiles[0]?.id ??
      this.profiles[0].id;
    this.join({ device: 'gamepad', padIndex, controls });
    return true;
  }

  private full(): boolean {
    this.d.sfx('error');
    return true;
  }

  private join(p: Pick<LobbyPlayer, 'device' | 'padIndex' | 'controls'>): void {
    const used = new Set(this.players.map((q) => q.playerId).filter(Boolean));
    const free = this.d.sessions().find((s) => !used.has(s.id));
    const base = this.firstPart!;
    const player: LobbyPlayer = { ...p, playerId: free?.id ?? null, instrument: base.instrument, difficulty: base.difficulty };
    this.fixPart(player);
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
    const cell = (r: number, label: string, value: string) => {
      const on = r === this.selected;
      return (
        `<div class="lb-row${on ? ' sel' : ''}" data-r="${r}"><span class="lb-label">${esc(label)}</span>` +
        `<span class="lb-value"><b data-step="-1">${on ? '◀' : ''}</b>${esc(value)}<b data-step="1">${on ? '▶' : ''}</b></span></div>`
      );
    };
    const modeIdx = rows.findIndex((r) => r.kind === 'mode');
    const cards: string[] = [];
    for (let i = 0; i < MAX_PLAYERS; i++) {
      const p = this.players[i];
      if (!p) {
        cards.push(`<div class="lb-card lb-empty"><div class="lb-join">${esc(t(i === this.players.length ? 'mp.join' : 'mp.free'))}</div></div>`);
        continue;
      }
      const c = this.profile(p.controls);
      const body = rows
        .map((r, ri) => ({ r, ri }))
        .filter(({ r }) => r.p === i)
        .map(({ r, ri }) => {
          switch (r.kind) {
            case 'player':
              return cell(ri, t('mp.player'), p.playerId ? this.nameOf(p, i) : t('mp.guestLabel'));
            case 'controls':
              return cell(ri, t('mp.controls'), controlName(c, this.profiles));
            case 'gmode':
              return cell(ri, t('mp.gmode'), t(c.gamepadMode ? 'cp.mode.pad' : 'cp.mode.strum'));
            case 'instrument':
              return cell(ri, t('mp.instrument'), instrumentLabel(p.instrument));
            default:
              return cell(ri, t('mp.difficulty'), difficultyLabel(p.difficulty));
          }
        })
        .join('');
      cards.push(
        `<div class="lb-card${sel.p === i ? ' cur' : ''}"><div class="lb-head" style="color:${this.d.color(i, p.playerId)}">` +
          `<span>${i + 1}. ${esc(this.nameOf(p, i))}</span><small>${esc(this.deviceLabel(p))}</small></div>${body}</div>`,
      );
    }
    const playIdx = rows.findIndex((r) => r.kind === 'play');
    this.el.innerHTML =
      `<div class="screen-title">${esc(t('mp.title'))}</div>` +
      `<div class="lb-song"><span class="lb-stitle">${esc(this.entry.title)}</span> <span class="lb-sartist">· ${esc(this.entry.artist)}</span></div>` +
      `<div class="lb-mode">${cell(modeIdx, t('mp.mode'), t(this.mode === 'versus' ? 'mp.versus' : 'mp.coop'))}</div>` +
      `<div class="lb-desc">${esc(t(this.mode === 'versus' ? 'mp.versusDesc' : 'mp.coopDesc'))}</div>` +
      `<div class="lb-cards">${cards.join('')}</div>` +
      `<div class="lb-play${this.selected === playIdx ? ' sel' : ''}${this.players.length >= MIN_PLAYERS ? '' : ' off'}" data-r="${playIdx}" data-act="play">${esc(t('mp.play'))}</div>` +
      (this.info ? `<div class="lb-info">${esc(this.info)}</div>` : '') +
      `<div class="screen-hint"><button data-act="back">${esc(t('mp.hint') + (currentDevice() === 'keyboard' ? t('mp.hintPage') : ''))}</button></div>`;
  }

  nav(n: Nav): void {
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
      // Tab / Ⓧ: fokus na następnego gracza; PageUp: wybór trybu gry; PageDown: przycisk GRAJ (autor 2026-12-10).
      case 'alt':
        return this.focusPlayer(1);
      case 'pageUp':
      case 'pageDown': {
        const to = rows.findIndex((r) => r.kind === (n === 'pageUp' ? 'mode' : 'play'));
        if (to !== this.selected) this.d.sfx('move');
        this.selected = to;
        return this.render();
      }
      case 'confirm':
        if (this.players.length < MIN_PLAYERS) {
          this.info = t('mp.needPlayers', { n: MIN_PLAYERS });
          this.d.sfx('error');
          return this.render();
        }
        this.d.settings.lobby = { mode: this.mode, players: this.players.map((p) => ({ ...p })) };
        this.d.changed();
        return this.d.start({ mode: this.mode, players: this.players.map((p) => ({ ...p })) });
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
    const next = cur < 0 ? (dir > 0 ? 0 : n - 1) : (cur + dir + n) % n;
    this.selected = this.rows.findIndex((r) => r.p === next);
    this.d.sfx('move');
    this.render();
  }

  private adjust(step: number): void {
    const r = this.rows[this.selected];
    if (!r) return;
    const cyc = <T>(list: T[], cur: T): T => list[(Math.max(0, list.indexOf(cur)) + step + list.length) % list.length];
    if (r.kind === 'mode') this.mode = this.mode === 'versus' ? 'coop' : 'versus';
    else if (r.kind === 'play') return;
    else {
      const p = this.players[r.p];
      if (r.kind === 'player') {
        const used = new Set(this.players.filter((q) => q !== p).map((q) => q.playerId));
        const options = [null, ...this.d.sessions().map((s) => s.id).filter((id) => !used.has(id))];
        p.playerId = cyc(options, p.playerId);
      } else if (r.kind === 'controls') {
        // Klawiatura: profile z klawiszami progów, bez profili innych graczy klawiatury; pad: profile z przyciskami pada.
        const taken = new Set(this.players.filter((q) => q !== p && q.device === 'keyboard').map((q) => q.controls));
        const options = this.profiles
          .filter((c) =>
            p.device === 'keyboard' ? !taken.has(c.id) && c.bindings.keyboard.fret0.length > 0 : c.bindings.gamepad.fret0.length > 0,
          )
          .map((c) => c.id);
        if (options.length) p.controls = cyc(options, p.controls);
      } else if (r.kind === 'gmode') {
        const c = this.profile(p.controls);
        c.gamepadMode = !c.gamepadMode;
        this.d.changed();
      } else if (r.kind === 'instrument') {
        p.instrument = cyc(this.instruments(), p.instrument);
        this.fixPart(p);
      } else if (r.kind === 'difficulty') {
        p.difficulty = cyc(this.difficulties(p.instrument), p.difficulty);
      }
    }
    this.d.sfx('move');
    this.render();
  }
}

