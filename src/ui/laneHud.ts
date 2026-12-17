/**
 * HUD jednego toru w grze wieloosobowej: nick gracza, wynik z mnożnikiem, gwiazdki, pasek Ultra, ocena trafienia
 * i combo. Leży w osobnej warstwie na cały ekran (tory na ultrawide wychodzą poza 16:9) i jedzie za swoim torem.
 * Wewnątrz współrzędne w pikselach sztuki, jak w HUD solo.
 */
import type { Grade, JudgeStats } from '../game/judge';
import type { Viewport } from '../render/viewport';
import type { LaneSlot } from '../render/laneLayout';
import { t } from '../i18n';
import { esc, starsHtml } from './screens';

const LABELS: Record<Grade | 'overstrum', string> = { perfect: 'PERFECT!', good: 'GOOD', ok: 'OK', miss: 'MISS', overstrum: 'MISS' };

/** Warstwa na cały ekran dla HUD-ów torów. */
export class LaneLayer {
  readonly root: HTMLDivElement;
  constructor(parent: HTMLElement) {
    this.root = document.createElement('div');
    this.root.className = 'lane-layer';
    parent.appendChild(this.root);
  }
  set visible(on: boolean) {
    this.root.style.display = on ? '' : 'none';
  }
}

export class LaneHud {
  /** Część jadąca ze skalą toru: Ultra, combo, ocena. */
  readonly el: HTMLDivElement;
  /** Wynik, nick i gwiazdki w czytelnym rozmiarze u góry pasa gracza (autor 2026-12-10). */
  private info: HTMLDivElement;
  private nameEl: HTMLDivElement;
  private scoreEl: HTMLSpanElement;
  private multEl: HTMLSpanElement;
  private starsEl: HTMLDivElement;
  /** Podpis klawiszy gracza pod wynikiem (autor 2026-12-10: każdy widzi swoje klawisze). */
  private keysEl: HTMLDivElement;
  private keysOn = false;
  private ultraEl: HTMLDivElement;
  private ultraFill: HTMLDivElement;
  private readyEl: HTMLDivElement;
  private gradeEl: HTMLDivElement;
  private comboEl: HTMLDivElement;
  private shown = { score: -1, mult: -1, ultraOn: false, team: false, stars: -1, meter: -1, ready: false, readyText: '' };

  constructor(layer: LaneLayer) {
    this.el = document.createElement('div');
    this.el.className = 'lane-hud';
    this.el.innerHTML =
      `<div class="lh-ultra"><div class="lh-ultra-fill"></div><div class="lh-ultra-half"></div></div>` +
      `<div class="lh-crowd"><i></i></div><div class="lh-out"></div>` +
      `<div class="lh-ready"></div><div class="lh-combo"></div><div class="lh-grade"></div>`;
    this.info = document.createElement('div');
    this.info.className = 'lane-info';
    this.info.innerHTML =
      `<div class="lh-name"></div><div class="lh-score"><span class="lh-value">0000000</span><span class="lh-mult"></span></div>` +
      `<div class="lh-stars"></div><div class="lh-keys"></div>`;
    layer.root.appendChild(this.el);
    layer.root.appendChild(this.info);
    this.nameEl = this.info.querySelector('.lh-name')!;
    this.scoreEl = this.info.querySelector('.lh-value')!;
    this.multEl = this.info.querySelector('.lh-mult')!;
    this.starsEl = this.info.querySelector('.lh-stars')!;
    this.keysEl = this.info.querySelector('.lh-keys')!;
    this.ultraEl = this.el.querySelector('.lh-ultra')!;
    this.ultraFill = this.el.querySelector('.lh-ultra-fill')!;
    this.readyEl = this.el.querySelector('.lh-ready')!;
    this.gradeEl = this.el.querySelector('.lh-grade')!;
    this.comboEl = this.el.querySelector('.lh-combo')!;
    this.crowdEl = this.el.querySelector('.lh-crowd')!;
  }

  private crowdEl: HTMLDivElement;
  private crowdShown = '';
  /** Pasek publiczności toru (0–1; null chowa), `out` = gracz odpadł: tor szary i napis ODPADŁ. */
  setCrowd(value: number | null, warn: boolean, out: boolean): void {
    const key = value === null ? 'off' : `${Math.round(value * 100)}|${warn}|${out}`;
    if (key === this.crowdShown) return;
    this.crowdShown = key;
    this.crowdEl.classList.toggle('off', value === null);
    this.crowdEl.classList.toggle('warn', warn);
    if (value !== null) this.crowdEl.style.setProperty('--v', `${Math.round(value * 100)}%`);
    this.el.classList.toggle('out', out);
    this.info.classList.toggle('out', out);
    this.el.querySelector('.lh-out')!.textContent = out ? t('fail.out') : '';
  }

  dispose(): void {
    this.el.remove();
    this.info.remove();
  }

  /** Podpis klawiszy (HTML) pokazywany na początku utworu i w pauzie. */
  setKeys(html: string): void {
    this.keysEl.innerHTML = html;
  }

  showKeys(on: boolean): void {
    if (on === this.keysOn) return;
    this.keysOn = on;
    this.keysEl.classList.toggle('on', on);
  }

  setName(name: string, color: string): void {
    this.nameEl.innerHTML = esc(name);
    this.nameEl.style.color = color;
  }

  /**
   * Ustawia HUD toru: pas gracza `slot`, `scale` toru, `laneWidth` (ułamek renderu w pełnym rozmiarze), `strikeY`
   * (linia krążków w pełnym kadrze 0–1). Część toru skaluje się wokół linii krążków jak tor; wynik i gwiazdki
   * stoją u góry pasa w rozmiarze HUD solo.
   */
  place(v: Viewport, slot: LaneSlot, scale: number, laneWidth: number, strikeY: number): void {
    const dpr = window.devicePixelRatio || 1;
    const k = (v.scale * scale) / dpr;
    const x = (v.offsetX + slot.center * v.renderW * v.scale) / dpr;
    const y = (v.offsetY + slot.strike * v.renderH * v.scale) / dpr;
    const bandW = (slot.right - slot.left) * v.renderW;
    this.info.style.width = `${Math.min(bandW - 8, 300)}px`;
    this.info.style.left = `${x}px`;
    this.info.style.top = `${(v.offsetY + slot.top * v.renderH * v.scale) / dpr}px`;
    this.info.style.transform = `translateX(-50%) scale(${v.scale / dpr})`;
    const pct = `${(strikeY * 100).toFixed(3)}%`;
    this.el.style.width = `${laneWidth * v.renderW}px`;
    this.el.style.height = `${v.renderH}px`;
    this.el.style.left = `${x}px`;
    this.el.style.top = `${y}px`;
    this.el.style.transformOrigin = `50% ${pct}`;
    this.el.style.transform = `translate(-50%, -${pct}) scale(${k})`;
  }

  /** `team`: Ultra wzmocnione przez wspólne Ultra w kooperacji (znaczek przy mnożniku). */
  setScore(score: number, multiplier: number, ultraActive: boolean, team = false): void {
    const s = Math.floor(score);
    if (s !== this.shown.score) {
      this.shown.score = s;
      this.scoreEl.textContent = String(s).padStart(7, '0');
    }
    if (multiplier !== this.shown.mult || ultraActive !== this.shown.ultraOn || team !== this.shown.team) {
      this.shown.mult = multiplier;
      this.shown.ultraOn = ultraActive;
      this.shown.team = team;
      this.multEl.textContent = multiplier > 1 ? `×${multiplier}` : '';
      this.multEl.classList.toggle('ultra', ultraActive);
      this.multEl.classList.toggle('team', team);
    }
  }

  setStars(count: number): void {
    if (count === this.shown.stars) return;
    this.shown.stars = count;
    this.starsEl.innerHTML = starsHtml(count);
  }

  setUltra(meter: number, ready: boolean, active: boolean): void {
    const m = Math.round(meter * 200) / 200;
    if (m === this.shown.meter && ready === this.shown.ready && active === this.shown.ultraOn) return;
    this.shown.meter = m;
    this.shown.ready = ready;
    this.ultraFill.style.width = `${m * 100}%`;
    this.ultraEl.classList.toggle('ready', ready && !active);
    this.ultraEl.classList.toggle('active', active);
  }

  setUltraReady(on: boolean): void {
    const text = on ? t('ultra.ready') : '';
    if (text === this.shown.readyText) return;
    this.shown.readyText = text;
    this.readyEl.textContent = text;
  }

  flashUltra(): void {
    this.ultraEl.classList.remove('flash');
    void this.ultraEl.offsetWidth;
    this.ultraEl.classList.add('flash');
  }

  showGrade(grade: Grade | 'overstrum'): void {
    this.gradeEl.textContent = LABELS[grade];
    this.gradeEl.dataset.grade = grade;
    this.gradeEl.classList.remove('pop');
    void this.gradeEl.offsetWidth;
    this.gradeEl.classList.add('pop');
  }

  setStats(s: JudgeStats): void {
    this.comboEl.textContent = s.combo >= 2 ? `${s.combo} COMBO` : '';
  }
}
