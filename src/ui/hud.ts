import type { Grade, JudgeStats } from '../game/judge';
import { t } from '../i18n';
import { starsHtml } from './screens';

const LABELS: Record<Grade | 'overstrum', string> = {
  perfect: 'PERFECT!',
  good: 'GOOD',
  ok: 'OK',
  miss: 'MISS',
  overstrum: 'MISS',
};

/**
 * Tymczasowy HUD rozgrywki (w obszarze 16:9): ocena ostatniego uderzenia, combo i liczniki.
 * Docelowy wygląd z makiety (wynik, mnożnik, gwiazdki) dochodzi w etapach 5 i 7.
 */
export class Hud {
  private judgement: HTMLDivElement;
  private combo: HTMLDivElement;
  private counters: HTMLDivElement;
  private banner: HTMLDivElement;
  private status: HTMLDivElement;
  private hint: HTMLDivElement;
  private progress: HTMLDivElement;

  private readonly note = document.createElement('div');

  constructor(parent: HTMLElement) {
    const root = document.createElement('div');
    root.className = 'hud';
    root.innerHTML = `
      <div class="hud-judgement"></div>
      <div class="hud-counters"></div>
      <div class="hud-banner"></div>
      <div class="hud-status"></div>
      <div class="hud-hint"></div>
      <div class="hud-section"></div>
      <div class="hud-resume" style="display:none"></div>
      <div class="hud-track-info">
        <div class="hud-ultra-ready"></div>
        <div class="hud-solo"></div>
        <div class="hud-countdown"></div>
      </div>
      <div class="hud-score"><div class="hud-score-value">0000000</div><div class="hud-combo"></div><div class="hud-ghost"></div></div>
      <div class="hud-stars"></div>
      <div class="hud-progress"><div class="hud-progress-bar"><i></i></div><span></span></div>
      <div class="hud-ultra"><div class="hud-ultra-fill"></div><div class="hud-ultra-half"></div></div>
      <label class="hud-volume"><b></b> <input type="range" min="0" max="100" step="5"><span></span></label>`;
    parent.appendChild(root);
    this.note.className = 'menu-toast';
    this.note.hidden = true;
    parent.appendChild(this.note);
    this.judgement = root.querySelector('.hud-judgement')!;
    this.combo = root.querySelector('.hud-combo')!;
    this.ghost = root.querySelector('.hud-ghost')!;
    this.counters = root.querySelector('.hud-counters')!;
    this.banner = root.querySelector('.hud-banner')!;
    this.status = root.querySelector('.hud-status')!;
    this.hint = root.querySelector('.hud-hint')!;
    this.countdown = root.querySelector('.hud-countdown')!;
    this.scoreValue = root.querySelector('.hud-score-value')!;
    this.stars = root.querySelector('.hud-stars')!;
    this.progress = root.querySelector('.hud-progress')!;
    this.ultra = root.querySelector('.hud-ultra')!;
    this.ultraFill = root.querySelector('.hud-ultra-fill')!;
    this.volumeInput = root.querySelector('.hud-volume input')!;
    this.volumeValue = root.querySelector('.hud-volume span')!;
    this.volumeInput.addEventListener('input', () => {
      const v = Number(this.volumeInput.value) / 100;
      this.volumeValue.textContent = `${Math.round(v * 100)}%`;
      this.volumeInput.style.setProperty('--v', `${Math.round(v * 100)}%`);
      this.onVolume?.(v);
    });
    // Strzałki to strum: suwak nie może zatrzymać fokusu klawiatury.
    this.volumeInput.addEventListener('change', () => this.volumeInput.blur());
    this.volumeInput.addEventListener('pointerup', () => this.volumeInput.blur());
  }

  /**
   * Próba generalna pod kurtyną (0.5.73): kopia HUD-u ze wszystkimi napisami naraz, prawie przezroczysta.
   * Pierwszy napis danego rodzaju zatrzymywał kartę na 13–16 ms w środku utworu, bo dopiero wtedy powstawał jego program.
   */
  rehearse(host: HTMLElement): void {
    const copy = this.element.cloneNode(true) as HTMLElement;
    copy.classList.add('hud-rehearsal');
    copy.style.display = '';
    const fill = (at: string, html: string, cls = '') => {
      const el = copy.querySelector<HTMLElement>(at);
      if (!el) return;
      el.innerHTML = html;
      el.style.display = '';
      if (cls) el.classList.add(...cls.split(' '));
    };
    fill('.hud-judgement', 'PERFECT', 'pop');
    copy.querySelector<HTMLElement>('.hud-judgement')!.dataset.grade = 'perfect';
    fill('.hud-section', 'Refren 12', 'show');
    fill('.hud-ultra-ready', t('ultra.ready'));
    fill('.hud-solo', '<span>SOLO</span>87%<small>12 / 48</small>');
    fill('.hud-countdown', '3');
    fill('.hud-resume', '321');
    fill('.hud-combo', '128 COMBO');
    fill('.hud-hint', 'Ultra');
    fill('.hud-ghost', '<span class="hud-ghost-t">👻 Ultra <b>+1234</b></span><i class="hud-ghost-bar"><em style="width:40%;left:50%"></em></i>');
    // Zwykłe gwiazdki i komplet w kolorze Ultra (ranga S).
    fill('.hud-stars', starsHtml(3, 5) + starsHtml(5, 5, true));
    fill('.karaoke', '<div class="kar-line"><span class="sung">Ultra</span> <span>Hero</span></div><div class="kar-next"><span>Ultra Hero</span></div>', 'show');
    // Pasek Ultra w każdym stanie: pierwsze wypełnienie i pierwszy błysk to osobne programy karty.
    const bar = copy.querySelector<HTMLElement>('.hud-ultra')!;
    bar.classList.remove('ready', 'active', 'flash');
    copy.querySelector<HTMLElement>('.hud-ultra-fill')!.style.width = '37.5%';
    ['ready', 'active', 'flash', 'ready flash'].forEach((state, i) => {
      const other = bar.cloneNode(true) as HTMLElement;
      other.classList.add(...state.split(' '));
      other.style.marginTop = `${(i + 1) * -24}px`;
      bar.after(other);
    });
    host.append(copy);
  }

  private ghost: HTMLDivElement;
  private ghostShown = '';

  /** Pojedynek z duchem (0.4.27): różnica do rywala pod wynikiem; null chowa. */
  setGhost(diff: number | null, nick: string, lean = 0): void {
    const key = diff == null ? '' : `${nick}|${Math.floor(diff)}|${lean.toFixed(3)}`;
    if (key === this.ghostShown) return;
    this.ghostShown = key;
    if (diff == null) {
      this.ghost.innerHTML = '';
      this.ghost.className = 'hud-ghost';
      return;
    }
    const d = Math.floor(diff);
    this.ghost.className = `hud-ghost ${d > 0 ? 'ahead' : d < 0 ? 'behind' : 'even'}`;
    const name = document.createElement('span');
    name.textContent = nick;
    const val = document.createElement('b');
    val.textContent = `${d > 0 ? '+' : d < 0 ? '−' : '±'}${Math.abs(d).toLocaleString('pl-PL')}`;
    // Pasek przewagi (autor 2026-12-17, 0.4.28): od środka w prawo na zielono, w lewo na czerwono.
    const bar = document.createElement('i');
    bar.className = 'hud-ghost-bar';
    const fill = document.createElement('em');
    const w = Math.abs(lean) * 50;
    fill.style.width = `${w.toFixed(2)}%`;
    fill.style.left = lean >= 0 ? '50%' : `${(50 - w).toFixed(2)}%`;
    bar.appendChild(fill);
    const text = document.createElement('span');
    text.className = 'hud-ghost-t';
    text.append('👻 ', name, ' ', val);
    this.ghost.replaceChildren(text, bar);
  }

  private countdown: HTMLDivElement;
  private scoreValue: HTMLDivElement;
  private stars: HTMLDivElement;
  private ultra: HTMLDivElement;
  private ultraFill: HTMLDivElement;
  private shown = { score: -1, ultraOn: false, stars: -1, meter: -1, ready: false };

  /** Wynik; mnożnik pokazuje licznik przy torze, `trackGauge.ts` (woła się co klatkę; DOM zmienia się tylko przy zmianie wartości). */
  setScore(score: number): void {
    const s = Math.floor(score);
    if (s !== this.shown.score) {
      this.shown.score = s;
      this.scoreValue.textContent = String(s).padStart(7, '0');
    }
  }

  /** Pasek postępu utworu pod gwiazdkami (autor 2026-12-16): wypełnienie i czas do końca. */
  setProgress(t: number, duration: number): void {
    const root = this.progress;
    const p = duration > 0 ? Math.max(0, Math.min(1, t / duration)) : 0;
    const left = Math.max(0, Math.ceil(duration - Math.max(0, t)));
    const text = `-${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}`;
    root.style.setProperty('--p', p.toFixed(4));
    const span = root.querySelector('span')!;
    if (span.textContent !== text) span.textContent = text;
  }

  /** Gwiazdki 0–5. */
  setStars(count: number, top = false): void {
    const key = top ? count + 10 : count;
    if (key === this.shown.stars) return;
    this.shown.stars = key;
    this.stars.innerHTML = starsHtml(count, 5, top);
  }

  /** Wskaźnik Ultra 0–1; `ready` = można włączyć, `active` = trwa. */
  setUltra(meter: number, ready: boolean, active: boolean): void {
    const m = Math.round(meter * 200) / 200;
    if (m === this.shown.meter && ready === this.shown.ready && active === this.shown.ultraOn) return;
    this.shown.ultraOn = active;
    this.shown.meter = m;
    this.shown.ready = ready;
    this.ultraFill.style.width = `${m * 100}%`;
    this.ultra.classList.toggle('ready', ready && !active);
    this.ultra.classList.toggle('active', active);
  }

  /** Krótki rozbłysk paska Ultra (ukończona fraza). */
  flashUltra(): void {
    this.ultra.classList.remove('flash');
    void this.ultra.offsetWidth;
    this.ultra.classList.add('flash');
  }
  private volumeInput: HTMLInputElement;
  private volumeValue: HTMLSpanElement;
  private lastCountdown = '';
  /** Wołane przy przesuwaniu suwaka głośności (0…1). */
  onVolume?: (volume: number) => void;

  /** Suwak głośności widać tylko w pauzie. */
  showVolume(on: boolean): void {
    this.volumeInput.parentElement!.style.display = on ? '' : 'none';
    this.volumeInput.parentElement!.querySelector('b')!.textContent = t('hud.music');
  }

  /** W menu chowamy cały HUD rozgrywki. */
  setVisible(on: boolean): void {
    this.judgement.parentElement!.style.display = on ? '' : 'none';
    if (on) this.note.hidden = true;
  }

  setVolume(volume: number): void {
    this.volumeInput.value = String(Math.round(volume * 100));
    this.volumeValue.textContent = `${Math.round(volume * 100)}%`;
    this.volumeInput.style.setProperty('--v', `${Math.round(volume * 100)}%`);
  }

  /** Nazwa sekcji utworu (np. „Refren”) na chwilę u góry ekranu. */
  /** Główny element HUD (karaoke wstawia się do niego, żeby pauza była nad nim). */
  get element(): HTMLDivElement {
    return this.judgement.parentElement as HTMLDivElement;
  }

  showSection(name: string): void {
    const el = this.element.querySelector<HTMLDivElement>('.hud-section')!;
    el.textContent = name;
    el.classList.remove('show');
    void el.offsetWidth;
    el.classList.add('show');
  }

  private lastUltraReady: string | null = '';
  /** „Ultra gotowe” u góry ekranu; `null` chowa. */
  setUltraReady(text: string | null): void {
    if (text === this.lastUltraReady) return;
    this.lastUltraReady = text;
    const el = this.element.querySelector<HTMLDivElement>('.hud-ultra-ready')!;
    el.textContent = text ?? '';
    el.style.display = text ? '' : 'none';
  }

  private lastSolo = '';
  /** Licznik solówki (HTML); `null` chowa. */
  setSolo(html: string | null): void {
    const text = html ?? '';
    if (text === this.lastSolo) return;
    this.lastSolo = text;
    const el = this.element.querySelector<HTMLDivElement>('.hud-solo')!;
    el.innerHTML = text;
    el.style.display = text ? '' : 'none';
  }

  /** Odliczanie do następnych nut: sama liczba sekund; `null` chowa. */
  setCountdown(seconds: number | null): void {
    const text = seconds === null ? '' : String(seconds);
    if (text === this.lastCountdown) return;
    this.lastCountdown = text;
    this.countdown.innerHTML = text;
    this.countdown.style.display = text ? '' : 'none';
  }

  private lastResume: number | null = null;
  /** Odliczanie po pauzie (0.6.25): duża cyfra nad torem, także przy kilku graczach; `null` chowa. */
  setResume(seconds: number | null): void {
    if (seconds === this.lastResume) return;
    this.lastResume = seconds;
    const el = this.element.querySelector<HTMLDivElement>('.hud-resume')!;
    el.textContent = seconds === null ? '' : String(seconds);
    el.style.display = seconds === null ? 'none' : '';
  }

  showGrade(grade: Grade | 'overstrum', offsetMs?: number): void {
    const el = this.judgement;
    el.textContent = LABELS[grade];
    el.dataset.grade = grade;
    el.title = offsetMs === undefined ? '' : `${offsetMs > 0 ? '+' : ''}${offsetMs} ms`;
    // Restart animacji.
    el.classList.remove('pop');
    void el.offsetWidth;
    el.classList.add('pop');
  }

  setStats(s: JudgeStats): void {
    this.combo.textContent = s.combo >= 2 ? `${s.combo} COMBO` : '';
    this.counters.innerHTML =
      `<span class="c-perfect">P ${s.perfect}</span> <span class="c-good">G ${s.good}</span> ` +
      `<span class="c-ok">O ${s.ok}</span> <span class="c-miss">M ${s.miss}</span> <span class="c-over">X ${s.overstrum}</span>`;
  }

  /** Mały stan w rogu (np. wyciszenie, gamepad mode). */
  setStatus(items: string[]): void {
    this.status.replaceChildren(...items.map((i) => Object.assign(document.createElement('span'), { textContent: i })));
  }

  /** Podpowiedź u dołu ekranu; pusty tekst chowa. */
  setHint(html: string): void {
    window.clearTimeout(this.toastTimer);
    this.hint.classList.remove('miss-help');
    this.hint.innerHTML = html;
    this.hint.style.display = html ? '' : 'none';
  }

  private toastTimer = 0;
  private noteTimer = 0;

  showMissHint(text: string): void {
    this.toast(text, 7500);
    this.hint.classList.add('miss-help');
  }

  /** Krótki komunikat u dołu ekranu (znika sam). */
  toast(text: string, ms = 3500): void {
    this.setHint(text.replace(/[<>&]/g, (c) => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;' })[c]!));
    // W menu HUD jest schowany, więc ten sam komunikat pokazuje osobny dymek nad ekranami (0.5.64).
    this.note.textContent = text;
    this.note.hidden = !text || this.element.style.display !== 'none';
    window.clearTimeout(this.toastTimer);
    window.clearTimeout(this.noteTimer);
    this.toastTimer = window.setTimeout(() => this.setHint(''), ms);
    this.noteTimer = window.setTimeout(() => (this.note.hidden = true), ms);
  }

  /** Duży napis na środku (pauza, kalibracja); pusty tekst chowa. */
  setBanner(html: string): void {
    this.banner.innerHTML = html;
    this.banner.style.display = html ? '' : 'none';
  }
}
