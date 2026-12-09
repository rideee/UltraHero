import { LANGUAGES, t, type TKey } from '../i18n';
import { BACKGROUNDS, defaultSettings, type Settings } from '../settings';
import { NOTE_SPEEDS } from '../scene/highway';
import { defaultBindings, GAME_ACTIONS, keyLabel, padLabel, rebind, type GameAction, type InputManager } from '../input/input';
import { esc, Screen, type Nav } from './screens';
import { fullscreenSupported, isFullscreen, onFullscreenChange, setFullscreen } from '../fullscreen';

/** Ustawienia gry (makieta `ustawienia`): ↑ ↓ wybór, ← → zmiana, Enter otwiera, Del przywraca domyślne. */

export interface SettingsActions {
  /** Ustawienia się zmieniły: zastosuj i zapisz. */
  changed(): void;
  calibrate(): void;
  controls(): void;
  back(): void;
  sfx(kind: 'move' | 'confirm' | 'back' | 'error'): void;
}

interface Row {
  label: TKey;
  desc: TKey;
  value(): string;
  adjust?(step: number): void;
  open?(): void;
  reset(): void;
}

function bar(v: number): string {
  const n = Math.round(v * 10);
  return `<span class="set-bar">${'■'.repeat(n)}<span class="off">${'■'.repeat(10 - n)}</span></span> ${Math.round(v * 100)}%`;
}

function choice<T>(options: T[], current: T, label: (o: T) => string): string {
  return options.map((o) => (o === current ? `<b class="on">${esc(label(o))}</b>` : `<span>${esc(label(o))}</span>`)).join(' | ');
}

export class SettingsScreen extends Screen {
  private selected = 0;
  private rows: Row[];

  constructor(
    parent: HTMLElement,
    s: Settings,
    private actions: SettingsActions,
  ) {
    super(parent, 'settings');
    const d = defaultSettings();
    const clamp = (v: number) => Math.round(Math.max(0, Math.min(1, v)) * 20) / 20;
    const cycle = <T>(list: T[], cur: T, step: number) => list[(list.indexOf(cur) + step + list.length) % list.length];
    this.rows = [
      {
        label: 'set.calibration',
        desc: 'set.desc.calibration',
        value: () => `${s.calibrationMs} ms <span class="set-btn">[ AUTO ]</span>`,
        adjust: (st) => (s.calibrationMs = Math.max(-300, Math.min(300, s.calibrationMs + st * 5))),
        open: () => actions.calibrate(),
        reset: () => (s.calibrationMs = d.calibrationMs),
      },
      {
        label: 'set.master',
        desc: 'set.desc.master',
        value: () => bar(s.masterVolume),
        adjust: (st) => {
          s.masterVolume = clamp(s.masterVolume + st * 0.1);
          if (s.masterVolume > 0) s.muted = false;
        },
        reset: () => (s.masterVolume = d.masterVolume),
      },
      {
        label: 'set.music',
        desc: 'set.desc.music',
        value: () => bar(s.musicVolume),
        adjust: (st) => {
          s.musicVolume = clamp(s.musicVolume + st * 0.1);
          if (s.musicVolume > 0) s.muted = false;
        },
        reset: () => (s.musicVolume = d.musicVolume),
      },
      {
        label: 'set.sfx',
        desc: 'set.desc.sfx',
        value: () => bar(s.sfxVolume),
        adjust: (st) => (s.sfxVolume = clamp(s.sfxVolume + st * 0.1)),
        reset: () => (s.sfxVolume = d.sfxVolume),
      },
      {
        label: 'set.speed',
        desc: 'set.desc.speed',
        value: () => choice(NOTE_SPEEDS, s.noteSpeed, (v) => `${v}×`),
        adjust: (st) => {
          const i = Math.max(0, NOTE_SPEEDS.indexOf(s.noteSpeed));
          s.noteSpeed = NOTE_SPEEDS[Math.max(0, Math.min(NOTE_SPEEDS.length - 1, i + st))];
        },
        reset: () => (s.noteSpeed = d.noteSpeed),
      },
      {
        label: 'set.mode',
        desc: 'set.desc.mode',
        value: () => esc(t(s.gamepadMode ? 'set.mode.gamepad' : 'set.mode.strum')),
        adjust: () => (s.gamepadMode = !s.gamepadMode),
        reset: () => (s.gamepadMode = d.gamepadMode),
      },
      {
        label: 'set.autoUltra',
        desc: 'set.desc.autoUltra',
        value: () => `[ ${esc(t(s.autoUltra ? 'set.on' : 'set.off'))} ]`,
        adjust: () => (s.autoUltra = !s.autoUltra),
        reset: () => (s.autoUltra = d.autoUltra),
      },
      {
        label: 'set.controls',
        desc: 'set.desc.controls',
        value: () => `<span class="set-btn">[ ${esc(t('set.controls.value'))} ]</span>`,
        open: () => actions.controls(),
        reset: () => (s.bindings = defaultBindings()),
      },
      {
        label: 'set.language',
        desc: 'set.desc.language',
        value: () => choice(LANGUAGES, s.language, (l) => (l === 'pl' ? 'POLSKI' : 'ENGLISH')),
        adjust: (st) => (s.language = cycle(LANGUAGES, s.language, st)),
        reset: () => (s.language = d.language),
      },
      ...(fullscreenSupported()
        ? [
            {
              label: 'set.fullscreen' as TKey,
              desc: 'set.desc.fullscreen' as TKey,
              value: () => `[ ${esc(t(isFullscreen() ? 'set.on' : 'set.off'))} ]`,
              adjust: () => void setFullscreen(!isFullscreen()),
              reset: () => void setFullscreen(false),
            },
          ]
        : []),
      {
        label: 'set.background',
        desc: 'set.desc.background',
        value: () => choice(BACKGROUNDS, s.background, (b) => t(`set.bg.${b}` as TKey)),
        adjust: (st) => (s.background = cycle(BACKGROUNDS, s.background, st)),
        reset: () => (s.background = d.background),
      },
      {
        label: 'set.colorblind',
        desc: 'set.desc.colorblind',
        value: () => `[ ${esc(t(s.colorblind ? 'set.on' : 'set.off'))} ]`,
        adjust: () => (s.colorblind = !s.colorblind),
        reset: () => (s.colorblind = d.colorblind),
      },
    ];
    this.el.addEventListener('click', (e) => {
      const row = (e.target as HTMLElement).closest<HTMLElement>('[data-i]');
      if (row) {
        const i = Number(row.dataset.i);
        const r = this.rows[i];
        this.selected = i;
        if (r.open) this.nav('confirm');
        else if (r.adjust) {
          // Kliknięcie w lewą połowę wartości zmniejsza, w prawą zwiększa.
          const rect = row.getBoundingClientRect();
          this.change(r, (e as MouseEvent).clientX < rect.left + rect.width * 0.6 ? -1 : 1);
        }
        return;
      }
      if ((e.target as HTMLElement).closest('[data-act="back"]')) this.nav('back');
    });
    onFullscreenChange(() => this.el.isConnected && this.render());
  }

  private change(r: Row, step: number): void {
    r.adjust!(step);
    this.actions.sfx('move');
    this.actions.changed();
    this.render();
  }

  render(): void {
    const sel = this.rows[this.selected];
    this.el.innerHTML =
      `<div class="screen-title">⚙ ${esc(t('set.title'))}</div>` +
      '<div class="set-body"><div class="screen-panel set-list">' +
      this.rows
        .map((r, i) => `<div class="set-row${i === this.selected ? ' sel' : ''}" data-i="${i}"><span class="set-label">${esc(t(r.label))}:</span> <span class="set-value">${r.value()}</span></div>`)
        .join('') +
      `</div><div class="screen-panel set-desc"><div class="set-desc-title">${esc(t(sel.label))}</div>${esc(t(sel.desc))}</div></div>` +
      `<div class="screen-hint"><button data-act="back">${esc(t('set.hint'))}</button></div>`;
  }

  nav(n: Nav): void {
    const r = this.rows[this.selected];
    switch (n) {
      case 'up':
      case 'down':
        this.selected = (this.selected + (n === 'up' ? -1 : 1) + this.rows.length) % this.rows.length;
        this.actions.sfx('move');
        return this.render();
      case 'left':
      case 'right':
        if (r.adjust) this.change(r, n === 'left' ? -1 : 1);
        return;
      case 'confirm':
        if (r.open) {
          this.actions.sfx('confirm');
          r.open();
        } else if (r.adjust) this.change(r, 1);
        return;
      case 'del':
        r.reset();
        this.actions.sfx('back');
        this.actions.changed();
        return this.render();
      case 'back':
        this.actions.sfx('back');
        return this.actions.back();
    }
  }
}

/** Zmiana klawiszy i przycisków pada dla akcji gry. */
export class ControlsScreen extends Screen {
  private selected = 0;
  /** Czekamy na klawisz dla tej akcji. */
  private waiting: GameAction | null = null;

  constructor(
    parent: HTMLElement,
    private s: Settings,
    private input: InputManager,
    private actions: { changed(): void; back(): void; sfx(kind: 'move' | 'confirm' | 'back' | 'error'): void },
  ) {
    super(parent, 'controls');
    this.el.addEventListener('click', (e) => {
      const row = (e.target as HTMLElement).closest<HTMLElement>('[data-i]');
      if (row) {
        this.selected = Number(row.dataset.i);
        this.nav('confirm');
      } else if ((e.target as HTMLElement).closest('[data-act="back"]')) this.nav('back');
    });
  }

  /** Pozycje: akcje gry i na końcu „przywróć domyślne”. */
  private get count(): number {
    return GAME_ACTIONS.length + 1;
  }

  hide(): void {
    super.hide();
    if (this.waiting) this.input.captureNext(null);
    this.waiting = null;
  }

  render(): void {
    const b = this.s.bindings;
    const rows = GAME_ACTIONS.map((a, i) => {
      const keys = b.keyboard[a].map(keyLabel).join(', ') || t('ctl.none');
      const pad = b.gamepad[a].map(padLabel).join(', ') || t('ctl.none');
      return `<div class="ctl-row${i === this.selected ? ' sel' : ''}${this.waiting === a ? ' wait' : ''}" data-i="${i}"><span>${esc(t(`act.${a}` as TKey))}</span><span>${esc(keys)}</span><span>${esc(pad)}</span></div>`;
    }).join('');
    const reset = `<div class="ctl-row ctl-reset${this.selected === GAME_ACTIONS.length ? ' sel' : ''}" data-i="${GAME_ACTIONS.length}"><span>${esc(t('ctl.reset'))}</span></div>`;
    const wait = this.waiting ? `<div class="ctl-wait">${esc(t('ctl.press', { action: t(`act.${this.waiting}` as TKey) }))}</div>` : '';
    this.el.innerHTML =
      `<div class="screen-title">${esc(t('ctl.title'))}</div>` +
      `<div class="screen-panel ctl-list"><div class="ctl-row ctl-head"><span></span><span>${esc(t('ctl.keyboard'))}</span><span>${esc(t('ctl.gamepad'))}</span></div>${rows}${reset}</div>` +
      wait +
      `<div class="screen-hint"><button data-act="back">${esc(t('ctl.hint'))}</button></div>`;
  }

  nav(n: Nav): void {
    if (this.waiting) return;
    switch (n) {
      case 'up':
      case 'down':
        this.selected = (this.selected + (n === 'up' ? -1 : 1) + this.count) % this.count;
        this.actions.sfx('move');
        return this.render();
      case 'confirm':
        if (this.selected === GAME_ACTIONS.length) return this.resetAll();
        return this.startCapture(GAME_ACTIONS[this.selected]);
      case 'del':
        if (this.selected === GAME_ACTIONS.length) return this.resetAll();
        {
          const a = GAME_ACTIONS[this.selected];
          const d = defaultBindings();
          this.s.bindings.keyboard[a] = d.keyboard[a];
          this.s.bindings.gamepad[a] = d.gamepad[a];
          this.actions.sfx('back');
          this.actions.changed();
          return this.render();
        }
      case 'back':
        this.actions.sfx('back');
        return this.actions.back();
    }
  }

  private resetAll(): void {
    this.s.bindings = defaultBindings();
    this.actions.sfx('confirm');
    this.actions.changed();
    this.render();
  }

  private startCapture(action: GameAction): void {
    this.waiting = action;
    this.actions.sfx('confirm');
    this.render();
    // Po klatce, żeby Enter / A, które otworzyły zmianę, nie zostały od razu przypisane.
    setTimeout(() => {
      if (this.waiting !== action) return;
      this.input.captureNext((device, code) => {
        this.waiting = null;
        if (device === 'keyboard' && code === 'Escape' && action !== 'pause') {
          this.actions.sfx('back');
        } else {
          if (device === 'keyboard') rebind(this.s.bindings, 'keyboard', action, code as string);
          else rebind(this.s.bindings, 'gamepad', action, code as number);
          this.actions.sfx('confirm');
          this.actions.changed();
        }
        this.render();
      });
    }, 150);
  }
}
