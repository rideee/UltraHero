import fretsUrl from '../../assets/ui/frets.webp';
import notesUrl from '../../assets/ui/notes.webp';
import notesTapUrl from '../../assets/ui/notes-tap.webp';
import notesHopoUrl from '../../assets/ui/notes-hopo.webp';
import tailsUrl from '../../assets/ui/tails.webp';
import { currentDevice, t, type Key } from '../i18n';
import { keyLabel, padLabel, type Bindings, type GameAction } from '../input/input';
import { esc, Screen, starsHtml, type Nav } from './screens';

/**
 * „JAK GRAĆ” (prośba autora 2026-12-09): wszystkie mechaniki z grafikami z gry (nuty, krążki, ogony
 * z `assets/ui`) i klawiszami z ustawień gracza (klawiatura albo pad, zależnie od ostatnio użytego
 * urządzenia), z uwzględnieniem trybu gry (pad: same progi / gitara: próg + strum) i automatycznego Ultra.
 */

export interface HowToOptions {
  bindings: Bindings;
  gamepadMode: boolean;
  autoUltra: boolean;
}

// Wycinki arkuszy w pikselach interfejsu (640×360). Nuty: komórka 384×224 → 30×17,5; krążki 512×256 → 32×16;
// ogony: kolumna 104 px, kafel 186 px wysokości → 13×23,25.
const NOTE = { w: 30, h: 17.5, cols: 2, rows: 5 };
const FRET = { w: 32, h: 16, cols: 3, rows: 5 };
const TAIL = { w: 13, h: 23.25, cols: 15 };

function note(lane: number, opts: { star?: boolean; kind?: 'hopo' | 'tap'; y?: number; x?: number } = {}): string {
  const col = opts.star ? 1 : 0;
  const small = opts.kind ? 0.85 : 1;
  const sheet = opts.kind === 'tap' ? notesTapUrl : opts.kind === 'hopo' ? notesHopoUrl : notesUrl;
  return (
    `<span class="ht-sprite" style="left:${opts.x ?? laneX(lane)}px;top:${opts.y ?? 4}px;width:${NOTE.w * small}px;height:${NOTE.h * small}px;` +
    `background-image:url(${sheet});background-size:${NOTE.w * NOTE.cols * small}px ${NOTE.h * NOTE.rows * small}px;` +
    `background-position:${-col * NOTE.w * small}px ${-lane * NOTE.h * small}px;"></span>`
  );
}

function fret(lane: number, state = 0, y = 30): string {
  return (
    `<span class="ht-sprite" style="left:${laneX(lane) - 1}px;top:${y}px;width:${FRET.w}px;height:${FRET.h}px;` +
    `background-image:url(${fretsUrl});background-size:${FRET.w * FRET.cols}px ${FRET.h * FRET.rows}px;` +
    `background-position:${-state * FRET.w}px ${-lane * FRET.h}px"></span>`
  );
}

/** Ogon sustainu: 0 zwykły, 1 trzymany, 2 trzymany z whammy. */
function tail(lane: number, variant: number, top: number, height: number): string {
  return (
    `<span class="ht-sprite ht-tail" style="left:${laneX(lane) + (NOTE.w - TAIL.w) / 2}px;top:${top}px;width:${TAIL.w}px;height:${height}px;` +
    `background-image:url(${tailsUrl});background-size:${TAIL.w * TAIL.cols}px ${TAIL.h}px;` +
    `background-position:${-(lane * 3 + variant) * TAIL.w}px 0"></span>`
  );
}

function laneX(lane: number): number {
  return 4 + lane * 32;
}

/** Mały tor z krążkami: tło sekcji z grafiką. */
function board(inner: string, frets: number[] = [0, 1, 2, 3, 4], height = 50, state: (lane: number) => number = () => 0): string {
  return `<div class="ht-board" style="height:${height}px">${inner}${frets.map((l) => fret(l, state(l), height - 20)).join('')}</div>`;
}

export class HowToScreen extends Screen {
  private sel = 0;
  private count = 0;
  constructor(
    parent: HTMLElement,
    private options: () => HowToOptions,
    private onBack: () => void,
  ) {
    super(parent, 'howto');
  }

  /** Klawisze akcji z ustawień gracza dla ostatnio użytego urządzenia. */
  private keys(action: GameAction): string {
    const o = this.options();
    const pad = currentDevice() === 'gamepad';
    const labels = pad ? o.bindings.gamepad[action].map(padLabel) : o.bindings.keyboard[action].map(keyLabel);
    if (!labels.length) labels.push(t('how.unbound'));
    return labels.map((l) => `<kbd>${esc(l)}</kbd>`).join(' / ');
  }

  private section(id: string, art: string, vars: Record<string, string> = {}, textKey?: string): string {
    return (
      `<div class="ht-sec" data-i="${this.count++}"><div class="ht-art">${art}</div><div class="ht-text">` +
      `<div class="ht-title">${esc(t(`how.${id}.title` as Key))}</div>` +
      `<p>${t((textKey ?? `how.${id}.text`) as Key, vars)}</p></div></div>`
    );
  }

  render(): void {
    this.count = 0;
    const o = this.options();
    const k = (a: GameAction) => this.keys(a);
    const frets = [0, 1, 2, 3, 4].map((i) => k(`fret${i}` as GameAction)).join(' ');
    const strum = [k('strumDown'), k('strumUp')].join(' / ');
    const mode = o.gamepadMode ? 'pad' : 'strum';
    const fretLabels = `<div class="ht-keys">${[0, 1, 2, 3, 4]
      .map((i) => `<span style="left:${laneX(i)}px">${this.keys(`fret${i}` as GameAction).split(' / ')[0]}</span>`)
      .join('')}</div>`;

    const sections = [
      this.section('goal', board(note(1, { y: 2 }) + note(3, { y: 12 }), undefined, 50) + fretLabels, { frets }),
      this.section('note', board(note(2, { y: 9 }), undefined, 50, (l) => (l === 2 ? 1 : 0)), { fret: k('fret2'), strum }, `how.note.${mode}`),
      this.section('chord', board(note(0, { y: 9 }) + note(1, { y: 9 }), undefined, 50, (l) => (l <= 1 ? 1 : 0)), {}, `how.chord.${mode}`),
      this.section('sustain', board(tail(3, 1, 0, 30) + note(3, { y: 22 }), undefined, 58, (l) => (l === 3 ? 1 : 0))),
      this.section('whammy', board(tail(4, 2, 0, 30) + note(4, { y: 22 }), undefined, 58, (l) => (l === 4 ? 1 : 0)), { whammy: k('whammy') }),
      this.section(
        'hopo',
        board(note(0, { y: 14 }) + note(2, { y: 16, kind: 'hopo', x: laneX(2) + 2 }) + note(4, { y: 16, kind: 'tap', x: laneX(4) + 2 })) +
          `<div class="ht-labels"><span style="left:${laneX(0)}px">${esc(t('how.lbl.strum'))}</span><span style="left:${laneX(2)}px">HOPO</span><span style="left:${laneX(4)}px">TAP</span></div>`,
        {},
        `how.hopo.${mode}`,
      ),
      this.section('open', board('<span class="ht-open"></span>'), { strum }),
      this.section('phrase', board(note(1, { y: 0, star: true }) + note(2, { y: 6, star: true, kind: 'hopo', x: laneX(2) + 2 }) + note(3, { y: 12, star: true, kind: 'tap', x: laneX(3) + 2 }))),
      this.section(
        'ultra',
        `<div class="ht-ultra"><div class="ht-meter"><span></span></div><div class="ht-ultra-key">${k('ultra')}</div></div>`,
        { ultra: k('ultra') },
        o.autoUltra ? 'how.ultra.auto' : 'how.ultra.manual',
      ),
      this.section('teamUltra', `<div class="ht-big ht-team">×3</div>`),
      this.section('combo', `<div class="ht-big">×4</div>`),
      this.section('overstrum', `<div class="ht-big ht-miss">MISS</div>`, { strum }, `how.overstrum.${mode}`),
      this.section('crowd', `<div class="ht-crowd"><span></span></div>`),
      this.section('mods', `<div class="ht-big ht-team">125%</div>`),
      this.section('solo', `<div class="ht-big ht-solo">SOLO<small>87%</small></div>`),
      this.section('stars', `<div class="ht-stars">${starsHtml(4, 5)}<div class="ht-rank rank-S">S</div></div>`),
      this.section('pause', `<div class="ht-ultra-key ht-pause">${k('pause')}</div>`, { pause: k('pause') }),
    ];
    const device = currentDevice() === 'gamepad' ? t('how.devicePad') : t('how.deviceKeyboard');
    // Od 0.4.15 (autor 2026-12-17) w stylu ustawień i najlepszych wyników: ramka, złoty tytuł, sekcje jako panele,
    // ↑ ↓ zaznacza sekcję (lista przewija się za nią); Enter niczego nie zamyka.
    const scroll = this.el.querySelector('.howto-body')?.scrollTop ?? 0;
    this.el.innerHTML =
      `<div class="hx-frame ht-frame"><div class="hx-title">${esc(t('how.title'))}</div>` +
      `<div class="howto-body"><div class="ht-intro">${esc(t('how.intro', { device }))}</div>${sections.join('')}</div></div>` +
      `<div class="screen-hint"><span>${esc(t('how.hint'))}</span></div>`;
    const body = this.el.querySelector<HTMLElement>('.howto-body')!;
    body.scrollTop = scroll;
    this.sel = Math.min(this.sel, this.count - 1);
    this.mark(false);
  }

  show(): void {
    this.sel = 0;
    super.show();
    const body = this.el.querySelector<HTMLElement>('.howto-body');
    if (body) body.scrollTop = 0;
  }

  /** Zaznaczona sekcja; przy ruchu przewija tak, żeby była cała widoczna (pierwsza: od samej góry z opisem). */
  private mark(scroll: boolean): void {
    const body = this.el.querySelector<HTMLElement>('.howto-body');
    if (!body) return;
    body.querySelector('.ht-sec.sel')?.classList.remove('sel');
    const el = body.querySelector<HTMLElement>(`.ht-sec[data-i="${this.sel}"]`);
    if (!el) return;
    el.classList.add('sel');
    if (!scroll) return;
    const top = this.sel === 0 ? 0 : el.offsetTop - body.offsetTop - 2;
    const bottom = el.offsetTop - body.offsetTop + el.offsetHeight + 2;
    if (top < body.scrollTop) body.scrollTop = top;
    else if (bottom > body.scrollTop + body.clientHeight) body.scrollTop = bottom - body.clientHeight;
  }

  nav(n: Nav): void {
    const step = n === 'up' ? -1 : n === 'down' ? 1 : n === 'pageUp' ? -4 : n === 'pageDown' ? 4 : 0;
    if (step) {
      this.sel = Math.max(0, Math.min(this.count - 1, this.sel + step));
      return this.mark(true);
    }
    if (n === 'back') this.onBack();
  }
}
