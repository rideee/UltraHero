import './style.css';
import { PixelRenderer } from './render/pixelRenderer';
import { SafeAreaOverlay } from './render/safeAreaOverlay';
import { Stage } from './scene/stage';
import { Highway, NOTE_SPEEDS } from './scene/highway';
import { UiLayer } from './ui/uiLayer';
import { DebugPanel } from './ui/debugPanel';
import { Hud } from './ui/hud';
import { showStartPrompt } from './ui/startPrompt';
import { AudioEngine } from './audio/audioEngine';
import { LEAD_IN, SongPlayer } from './audio/songPlayer';
import { METRONOME_BPM } from './audio/metronome';
import { FRET_ACTIONS, InputManager, type InputEvent } from './input/input';
import { Judge, type JudgeEvent } from './game/judge';
import { rankFor, starsFor, ULTRA_MIN_TO_ACTIVATE } from './game/scoring';
import { CALIBRATION_TAPS, calibrationMs } from './game/calibration';
import { loadSettings, saveSettings } from './settings';
import { lowerBound, type Chart } from './game/chart';
import { chartFor, partLabel, prepareEntry, releaseEntry, type LibraryEntry, type Part } from './library/entry';
import { Library } from './library/library';
import { fetchBuiltInFiles, readDrop } from './library/drop';
import { memoryFiles, type ScanFile } from './library/scan';
import { LibraryPanel } from './ui/libraryPanel';

const canvas = document.querySelector<HTMLCanvasElement>('#game')!;
const app = document.querySelector<HTMLDivElement>('#app')!;

const pixels = new PixelRenderer(canvas);
const stage = new Stage();
const highway = new Highway();
const overlay = new SafeAreaOverlay();
const ui = new UiLayer(app);
const hud = new Hud(ui.root);
const debug = new DebugPanel(ui.root);

const settings = loadSettings();
const audio = new AudioEngine();
const input = new InputManager();

// Bieżący utwór. Zaczynamy od metronomu; biblioteka (wbudowane, zapisane, folder) dochodzi w tle.
const library = new Library();
let currentEntry: LibraryEntry = library.entries[0];
let part: Part = currentEntry.parts[0];
let player = new SongPlayer(audio, []);
let chart: Chart = chartFor(currentEntry, part);
let judge = newJudge(chart);
highway.setChart(chart, judge.noteState, judge.tailState);
/** Wynik bazowy bieżącej partii (do gwiazdek) i czy pokazano już podsumowanie. */
let baseScore = judge.baseScore();
let resultShown = false;

function newJudge(c: Chart): Judge {
  return new Judge(c.notes, { ultra: c.ultra, beats: c.beats });
}
let loading: Promise<void> = Promise.resolve();
highway.speed = NOTE_SPEEDS.includes(settings.noteSpeed) ? settings.noteSpeed : 1.5;

type Mode = 'start' | 'play' | 'paused' | 'calibrate' | 'library';
let mode: Mode = 'start';
let autoplay = false;
let calibrationTaps: number[] = [];
let calibrationResult: number | null = null;
/** Do podpowiedzi: ile pudeł z rzędu bez żadnego uderzenia gracza. */
let silentMisses = 0;
let playerInputSeen = false;

const params = new URLSearchParams(location.search);
let debugOn = params.has('debug') ? params.get('debug') !== '0' : import.meta.env.DEV;
let songTime = player.clock.raw();

function applyDebug(): void {
  overlay.visible = debugOn;
  debug.visible = debugOn;
}

function applyViewport(): void {
  const v = pixels.viewport;
  stage.setAspect(v.renderW, v.renderH);
  highway.setAspect(v.renderW, v.renderH);
  overlay.setViewport(v);
  ui.setViewport(v);
  debug.setViewport(v);
}

function setSpeed(speed: number): void {
  highway.speed = speed;
  settings.noteSpeed = speed;
  saveSettings(settings);
}

function changeSpeed(step: number): void {
  const i = NOTE_SPEEDS.indexOf(highway.speed);
  setSpeed(NOTE_SPEEDS[Math.min(NOTE_SPEEDS.length - 1, Math.max(0, i + step))]);
}

function applyAudioAndStatus(): void {
  audio.setVolume(settings.musicVolume, settings.muted);
  hud.setVolume(settings.musicVolume);
  hud.setStatus([
    settings.muted ? 'DŹWIĘK WYŁ. (M)' : '',
    settings.gamepadMode ? 'GAMEPAD MODE (T)' : 'TRYB ZE STRUMEM (T)',
  ].filter(Boolean));
}

function setMusicVolume(v: number): void {
  settings.musicVolume = Math.round(Math.max(0, Math.min(1, v)) * 20) / 20;
  if (settings.musicVolume > 0) settings.muted = false;
  saveSettings(settings);
  applyAudioAndStatus();
}
hud.onVolume = setMusicVolume;

/** Odliczanie, gdy do następnych nut zostało dużo czasu (przerwa w partii gitary). */
const COUNTDOWN_MIN_GAP = 6;
function updateCountdown(): void {
  if (mode !== 'play' || chart.notes.length === 0) return hud.setCountdown(null);
  const t = songTime;
  const i = lowerBound(chart.notes, t);
  if (i >= chart.notes.length) return hud.setCountdown(null);
  const next = chart.notes[i].time;
  // Koniec poprzedniej nuty (z sustainem); przed pierwszą nutą przerwa liczy się od początku.
  let prevEnd = -LEAD_IN;
  for (let j = i - 1; j >= 0 && j >= i - 8; j--) prevEnd = Math.max(prevEnd, chart.notes[j].time + (chart.notes[j].length ?? 0));
  const remaining = next - t;
  if (next - prevEnd < COUNTDOWN_MIN_GAP || remaining <= 0.5 || t < prevEnd) return hud.setCountdown(null);
  hud.setCountdown(Math.ceil(remaining));
}

function toggleSetting(key: 'muted' | 'gamepadMode'): void {
  settings[key] = !settings[key];
  saveSettings(settings);
  applyAudioAndStatus();
  if (key === 'gamepadMode') hud.setHint('');
}

/** Ładuje utwór z biblioteki (i partię); zachowuje tryb gry. */
function loadEntry(entry: LibraryEntry, wanted?: Part): Promise<void> {
  loading = loading.then(async () => {
    if (entry.origin !== 'metronome' && !entry.stems) hud.toast(`Wczytuję „${entry.title}”…`, 10000);
    let stems;
    try {
      stems = await prepareEntry(audio.ctx, entry);
    } catch (e) {
      hud.toast(`Nie można wczytać „${entry.title}”: ${(e as Error).message}`);
      return;
    }
    const wasPlaying = player.playing || mode === 'play';
    player.dispose();
    if (currentEntry !== entry) releaseEntry(currentEntry);
    currentEntry = entry;
    const parts = entry.parts;
    part = parts.find((p) => wanted && p.instrument === wanted.instrument && p.difficulty === wanted.difficulty) ?? parts[0];
    player = new SongPlayer(audio, stems);
    chart = chartFor(entry, part);
    restartSong();
    if (wasPlaying && mode === 'play') player.play();
    hud.toast(`${entry.title} · ${entry.artist} · ${partLabel(part)}`);
  });
  return loading;
}

/** Następna partia: `instrument` zmienia instrument, w przeciwnym razie poziom trudności. */
function cyclePart(instrument: boolean): void {
  const parts = currentEntry.parts;
  const same = (p: Part) => (instrument ? p.difficulty === part.difficulty : p.instrument === part.instrument);
  let candidates = parts.filter(same);
  if (instrument && candidates.length <= 1) candidates = parts.filter((p, i, all) => all.findIndex((q) => q.instrument === p.instrument) === i);
  if (candidates.length <= 1) return;
  const i = candidates.findIndex((p) => p.instrument === part.instrument && p.difficulty === part.difficulty);
  void loadEntry(currentEntry, candidates[(i + 1) % candidates.length]);
}

/** Podsumowanie po ostatniej nucie (pełny ekran wyników dochodzi w etapie 7). */
function showResult(): void {
  resultShown = true;
  const s = judge.stats;
  const stars = starsFor(s.score, baseScore);
  const acc = judge.accuracy();
  hud.setBanner(
    `<div class="banner-title">KONIEC UTWORU</div>` +
      `<div class="banner-result">${Math.floor(s.score)} pkt · ${'★'.repeat(stars)}${'☆'.repeat(5 - stars)} · ranga ${rankFor(acc)}</div>` +
      `<div>trafione ${Math.round(acc * 100)}% · najdłuższe combo ${s.maxCombo} · frazy Ultra ${s.phrasesHit}/${judge.phraseCount}</div>` +
      `<div class="banner-small">R od nowa · B biblioteka · N następny utwór</div>`,
  );
}

function restartSong(): void {
  silentMisses = 0;
  playerInputSeen = false;
  hud.setHint('');
  judge = newJudge(chart);
  baseScore = judge.baseScore();
  resultShown = false;
  if (mode === 'play') hud.setBanner('');
  highway.setChart(chart, judge.noteState, judge.tailState);
  player.restart();
  hud.setStats(judge.stats);
}

function handleJudgeEvents(events: JudgeEvent[]): void {
  for (const e of events) {
    if (e.kind === 'hit') {
      highway.flashHit(e.group.mask, songTime);
      hud.showGrade(e.grade, Math.round(e.offset * 1000));
    } else if (e.kind === 'phrase') {
      hud.flashUltra();
    } else if (e.kind === 'ultraOn') {
      hud.flashUltra();
    } else if (e.kind === 'miss' || e.kind === 'overstrum') {
      hud.showGrade(e.kind === 'miss' ? 'miss' : 'overstrum');
      if (e.kind === 'miss' && !playerInputSeen && ++silentMisses === 6) {
        hud.setHint(
          settings.gamepadMode
            ? 'Wciśnij próg (A S D F G), gdy nuta dojedzie do krążka.'
            : 'Trzymaj próg (A S D F G) i uderz strum (↑ ↓ / Enter), gdy nuta dojedzie do krążka. ' +
                'Wolisz same progi (gamepad mode)? Naciśnij T.',
        );
      }
    }
  }
  if (events.length) hud.setStats(judge.stats);
}

// --- Tryby --------------------------------------------------------------

function enterPlay(): void {
  mode = 'play';
  hud.setBanner('');
  player.play();
}

function enterPause(): void {
  mode = 'paused';
  player.pause();
  hud.setBanner('<div class="banner-title">PAUZA</div><div>Esc wznawia · R od nowa · B biblioteka · C kalibracja</div>');
}

// --- Biblioteka ------------------------------------------------------------

const panel = new LibraryPanel(ui.root, library, {
  play: (entry) => {
    panel.close();
    mode = 'play';
    hud.setBanner('');
    void loadEntry(entry);
  },
  close: () => {
    panel.close();
    enterPause();
  },
  importFiles: (files) => void importFiles(files),
  message: (text) => hud.toast(text),
});

function openLibrary(): void {
  if (mode === 'start' || mode === 'calibrate' || panel.isOpen) return;
  player.pause();
  mode = 'library';
  hud.setBanner('');
  panel.open(currentEntry.id);
}

/** Zapisuje utwory z plików w przeglądarce; jeśli coś doszło i nie ma otwartej biblioteki, gra pierwszy nowy. */
async function importFiles(files: ScanFile[]): Promise<void> {
  hud.toast('Szukam utworów…', 60000);
  const before = new Set(library.entries.map((e) => e.id));
  const r = await library.importFiles(files);
  if (r.errors.length) console.warn('Błędy importu:', r.errors);
  const parts = [`Zapisano ${r.added} utw.`];
  if (r.duplicates) parts.push(`już były: ${r.duplicates}`);
  if (r.errors.length) parts.push(`błędy: ${r.errors.length} (konsola)`);
  hud.toast(r.added || r.duplicates || r.errors.length ? parts.join(' · ') : 'Nie znaleziono utworów (notes.chart / notes.mid / .sng).');
  const added = library.entries.find((e) => !before.has(e.id));
  if (added && mode !== 'calibrate' && !panel.isOpen) {
    mode = 'play';
    hud.setBanner('');
    void loadEntry(added);
  }
}

/** Utwór i partia sprzed kalibracji (kalibracja zawsze gra metronom). */
let beforeCalibration: { entry: LibraryEntry; part: Part } | null = null;

function enterCalibration(): void {
  if (mode !== 'calibrate') beforeCalibration = { entry: currentEntry, part };
  mode = 'calibrate';
  calibrationTaps = [];
  calibrationResult = null;
  drawCalibration();
  void loadEntry(library.entries[0]).then(() => {
    if (mode !== 'calibrate') return;
    highway.setChart({ notes: [], beats: [] }, null);
    player.restart();
    player.play();
  });
}

function drawCalibration(): void {
  if (calibrationResult !== null) {
    hud.setBanner(
      `<div class="banner-title">KALIBRACJA</div><div>Wynik: <b>${calibrationResult} ms</b> (obecnie ${settings.calibrationMs} ms)</div>` +
        '<div>Enter zapisz · R powtórz · Esc anuluj</div>',
    );
    return;
  }
  hud.setBanner(
    '<div class="banner-title">KALIBRACJA</div><div>Nie patrz na ekran. Uderzaj strum (↑ ↓ / Enter / krzyżak) w rytm klików.</div>' +
      `<div>${calibrationTaps.length} / ${CALIBRATION_TAPS}</div><div class="banner-small">Esc anuluj</div>`,
  );
}

function leaveCalibration(save: boolean): void {
  if (save && calibrationResult !== null) {
    settings.calibrationMs = calibrationResult;
    saveSettings(settings);
  }
  const prev = beforeCalibration ?? { entry: library.entries[0], part };
  beforeCalibration = null;
  mode = 'play';
  hud.setBanner('');
  void loadEntry(prev.entry, prev.part);
}

// --- Wejście -------------------------------------------------------------

function noteInput(): void {
  if (playerInputSeen) return;
  playerInputSeen = true;
  hud.setHint('');
}

/** Czas utworu (bez kalibracji) w chwili zdarzenia wejścia. */
function songTimeOf(e: InputEvent): number {
  return player.clock.rawAgo((performance.now() - e.time) / 1000);
}

function onAction(e: InputEvent): void {
  const strum = e.pressed && (e.action === 'strumUp' || e.action === 'strumDown');
  const fret = FRET_ACTIONS.indexOf(e.action);
  switch (mode) {
    case 'play': {
      if (e.pressed && e.action === 'pause') return enterPause();
      if (e.pressed && e.action === 'ultra') return handleJudgeEvents(judge.activateUltra());
      if (autoplay) return;
      const t = songTimeOf(e) - settings.calibrationMs / 1000;
      if (settings.gamepadMode) {
        if (fret >= 0 && e.pressed) {
          noteInput();
          handleJudgeEvents(judge.tap(t, fret, e.held));
        } else if (strum) {
          // Strum w gamepad mode gra nuty open.
          handleJudgeEvents(judge.openStrum(t));
        }
      } else if (strum) {
        noteInput();
        handleJudgeEvents(judge.strum(t, e.held));
      } else if (fret >= 0) {
        handleJudgeEvents(judge.fretChange(t, e.held));
      }
      return;
    }
    case 'paused':
      if (e.pressed && (e.action === 'pause' || e.action === 'confirm')) enterPlay();
      return;
    case 'library':
      // Klawiaturę obsługuje sam panel; tu tylko pad.
      if (!e.pressed || e.source !== 'gamepad') return;
      if (e.action === 'up') panel.move(-1);
      else if (e.action === 'down') panel.move(1);
      else if (e.action === 'confirm' || e.action === 'fret0') panel.confirm();
      else if (e.action === 'back' || e.action === 'pause' || e.action === 'fret1') panel.back();
      return;
    case 'calibrate':
      if (e.pressed && e.action === 'back') return leaveCalibration(false);
      if (calibrationResult !== null) {
        if (e.pressed && e.action === 'confirm') leaveCalibration(true);
        return;
      }
      if (strum) {
        const t = songTimeOf(e);
        if (t < 0) return;
        calibrationTaps.push(t);
        if (calibrationTaps.length >= CALIBRATION_TAPS) {
          calibrationResult = calibrationMs(calibrationTaps, 60 / METRONOME_BPM);
          if (calibrationResult === null) calibrationTaps = [];
          else player.pause();
        }
        drawCalibration();
      }
      return;
  }
}

// Skróty testowe (nie są akcjami gry): F3 debug, R od nowa, C kalibracja, P autoplay, +/- prędkość.
window.addEventListener('keydown', (e) => {
  if (e.code === 'F3') {
    e.preventDefault();
    debugOn = !debugOn;
    applyDebug();
    return;
  }
  if (mode === 'start' || e.repeat || panel.isOpen) return;
  if (e.target instanceof HTMLInputElement) return;
  switch (e.code) {
    case 'KeyB':
      openLibrary();
      break;
    case 'KeyR':
      if (mode === 'calibrate') {
        if (calibrationResult !== null) enterCalibration();
      } else {
        restartSong();
        if (mode === 'paused') enterPlay();
      }
      break;
    case 'KeyC':
      if (mode !== 'calibrate') enterCalibration();
      break;
    case 'KeyP':
      autoplay = !autoplay;
      break;
    case 'KeyN':
      if (mode !== 'calibrate') {
        const list = library.entries;
        void loadEntry(list[(list.indexOf(currentEntry) + 1) % list.length]);
      }
      break;
    case 'KeyI':
      if (mode !== 'calibrate') cyclePart(true);
      break;
    case 'KeyL':
      if (mode !== 'calibrate') cyclePart(false);
      break;
    case 'BracketLeft':
      setMusicVolume(settings.musicVolume - 0.1);
      break;
    case 'BracketRight':
      setMusicVolume(settings.musicVolume + 0.1);
      break;
    case 'KeyM':
      toggleSetting('muted');
      break;
    case 'KeyT':
      toggleSetting('gamepadMode');
      break;
    case 'Equal':
    case 'NumpadAdd':
      changeSpeed(1);
      break;
    case 'Minus':
    case 'NumpadSubtract':
      changeSpeed(-1);
      break;
  }
});

debug.extra = () => [
  `${currentEntry.title} (${library.entries.indexOf(currentEntry) + 1}/${library.entries.length}) · ${partLabel(part)}`,
  `utwór ${songTime.toFixed(3)} s / ${player.duration.toFixed(1)} s · ${mode}${autoplay ? ' · AUTOPLAY' : ''}`,
  `prędkość nut ${highway.speed}× (widać ${highway.lookahead.toFixed(2)} s)`,
  `audio ${audio.ctx.sampleRate} Hz, wyjście ${(audio.outputLatency * 1000).toFixed(0)} ms, kalibracja ${settings.calibrationMs} ms`,
  `pad: ${input.padName() ?? 'brak'}`,
  `Progi A S D F G · ${settings.gamepadMode ? 'gamepad mode: wciśnięcie = uderzenie' : 'strum ↑ ↓ Enter'} · Esc pauza`,
  'Spacja Ultra · prawy Shift whammy · strum gra open (gamepad mode)',
  'R od nowa · C kalibracja · P autoplay · +/- prędkość · M dźwięk · T gamepad mode / strum',
  'B biblioteka · [ ] głośność · N następny utwór · I instrument · L poziom · przeciągnij folder / ZIP / .sng na okno',
];

// Gra rytmiczna nie może grać w tle: przy ukryciu karty pauzujemy.
document.addEventListener('visibilitychange', () => {
  if (document.hidden && mode === 'play') enterPause();
});

// Metronom od razu, biblioteka w tle.
void loadEntry(library.entries[0]);
void fetchBuiltInFiles()
  .catch(() => new Map<string, Uint8Array>())
  .then((files) => library.init(files))
  .then(() => {
    const n = library.entries.length - 1;
    const folder =
      library.folderState === 'prompt' ? ' · folder z muzyką czeka na zgodę (B → Przywróć dostęp)' : library.folderName ? ` · folder: ${library.folderName}` : '';
    hud.toast(`Biblioteka: ${n} utw. (B otwiera)${folder}`, 6000);
  });

// Przeciąganie paczek (folder, ZIP, .sng) na okno gry: zapisują się w przeglądarce.
window.addEventListener('dragover', (e) => {
  e.preventDefault();
  if (e.dataTransfer) e.dataTransfer.dropEffect = 'copy';
});
window.addEventListener('drop', (e) => {
  e.preventDefault();
  if (!e.dataTransfer) return;
  hud.toast('Czytam pliki…', 60000);
  void readDrop(e.dataTransfer).then((files) => importFiles(memoryFiles(files, Date.now())));
});

showStartPrompt(ui.root, () => {
  // Kliknięcie to gest gracza: dobry moment, żeby poprosić o dostęp do zapamiętanego folderu.
  if (library.folderState === 'prompt') void library.restoreAccess();
  void audio.unlock().then(() => enterPlay());
});

pixels.resize();
applyViewport();
applyDebug();
hud.setStats(judge.stats);
hud.setBanner('');
hud.setHint('');
applyAudioAndStatus();

const start = performance.now();
let last = start;
function frame(now: number): void {
  if (pixels.resize()) applyViewport();
  const dt = (now - last) / 1000;
  last = now;

  songTime = player.clock.frame(dt);
  for (const e of input.drain()) onAction(e);

  if (mode === 'play' && player.playing && player.duration > 0) {
    const judgeTime = autoplay ? songTime : songTime - settings.calibrationMs / 1000;
    handleJudgeEvents(judge.frame(judgeTime, input.held, input.whammy, autoplay));
    if (judge.finished && !resultShown && chart.notes.length > 0) showResult();
    // Po końcu utworu testowego zaczynamy od nowa.
    if (songTime > player.duration + 0.5) restartSong();
  }
  if (mode === 'calibrate' && player.playing && player.duration > 0 && songTime > player.duration) player.restart();

  highway.held = input.held;
  highway.whammy = input.whammy;
  highway.ultraActive = judge.ultraActive;
  hud.setScore(judge.stats.score, judge.multiplier, judge.ultraActive);
  hud.setStars(starsFor(judge.stats.score, baseScore));
  hud.setUltra(judge.ultraMeter, judge.ultraMeter >= ULTRA_MIN_TO_ACTIVATE, judge.ultraActive);
  stage.update((now - start) / 1000);
  highway.update(songTime);
  updateCountdown();
  pixels.render((gl) => {
    gl.render(stage.scene, stage.camera);
    gl.clearDepth();
    gl.render(highway.scene, highway.camera);
    overlay.render(gl);
  });
  debug.tick(now);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// Dostęp do stanu z konsoli przy testach.
(window as unknown as { ultraHero: unknown }).ultraHero = {
  pixels,
  stage,
  highway,
  audio,
  input,
  settings,
  library,
  panel,
  loadEntry,
  get currentEntry() {
    return currentEntry;
  },
  get player() {
    return player;
  },
  get judge() {
    return judge;
  },
  get chart() {
    return chart;
  },
};
