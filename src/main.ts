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
import { SongPlayer } from './audio/songPlayer';
import { createMetronomeBuffer, metronomeChart, METRONOME_BPM } from './audio/metronome';
import { FRET_ACTIONS, InputManager, type InputEvent } from './input/input';
import { Judge, type JudgeEvent } from './game/judge';
import { CALIBRATION_TAPS, calibrationMs } from './game/calibration';
import { loadSettings, saveSettings } from './settings';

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
const player = new SongPlayer(audio, createMetronomeBuffer(audio.ctx));
const input = new InputManager();

const chart = metronomeChart();
const judge = new Judge(chart.notes);
highway.setChart(chart, judge.noteState);
highway.speed = NOTE_SPEEDS.includes(settings.noteSpeed) ? settings.noteSpeed : 1.5;

type Mode = 'start' | 'play' | 'paused' | 'calibrate';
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
  audio.setMuted(settings.muted);
  hud.setStatus([
    settings.muted ? 'DŹWIĘK WYŁ. (M)' : '',
    settings.gamepadMode ? 'GAMEPAD MODE (T)' : 'TRYB ZE STRUMEM (T)',
  ].filter(Boolean));
}

function toggleSetting(key: 'muted' | 'gamepadMode'): void {
  settings[key] = !settings[key];
  saveSettings(settings);
  applyAudioAndStatus();
  if (key === 'gamepadMode') hud.setHint('');
}

function restartSong(): void {
  judge.reset();
  silentMisses = 0;
  playerInputSeen = false;
  hud.setHint('');
  highway.setChart(chart, judge.noteState);
  player.restart();
  hud.setStats(judge.stats);
}

function handleJudgeEvents(events: JudgeEvent[]): void {
  for (const e of events) {
    if (e.kind === 'hit') {
      highway.flashHit(e.group.mask, songTime);
      hud.showGrade(e.grade, Math.round(e.offset * 1000));
    } else {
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
  hud.setBanner('<div class="banner-title">PAUZA</div><div>Esc wznawia · R od nowa · C kalibracja</div>');
}

function enterCalibration(): void {
  mode = 'calibrate';
  calibrationTaps = [];
  calibrationResult = null;
  judge.reset();
  highway.setChart({ notes: [], beats: [] }, null);
  player.restart();
  player.play();
  drawCalibration();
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
  restartSong();
  player.pause();
  enterPlay();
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
      if (autoplay) return;
      const t = songTimeOf(e) - settings.calibrationMs / 1000;
      if (settings.gamepadMode) {
        if (fret >= 0 && e.pressed) {
          noteInput();
          handleJudgeEvents(judge.tap(t, fret, e.held));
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
  if (mode === 'start' || e.repeat) return;
  switch (e.code) {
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
  `utwór ${songTime.toFixed(3)} s / ${player.duration.toFixed(1)} s · ${mode}${autoplay ? ' · AUTOPLAY' : ''}`,
  `prędkość nut ${highway.speed}× (widać ${highway.lookahead.toFixed(2)} s)`,
  `audio ${audio.ctx.sampleRate} Hz, wyjście ${(audio.outputLatency * 1000).toFixed(0)} ms, kalibracja ${settings.calibrationMs} ms`,
  `pad: ${input.padName() ?? 'brak'}`,
  `Progi A S D F G · ${settings.gamepadMode ? 'gamepad mode: wciśnięcie = uderzenie' : 'strum ↑ ↓ Enter'} · Esc pauza`,
  'R od nowa · C kalibracja · P autoplay · +/- prędkość · M dźwięk · T gamepad mode / strum',
];

// Gra rytmiczna nie może grać w tle: przy ukryciu karty pauzujemy.
document.addEventListener('visibilitychange', () => {
  if (document.hidden && mode === 'play') enterPause();
});

showStartPrompt(ui.root, () => {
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

  if (mode === 'play' && player.playing) {
    handleJudgeEvents(autoplay ? judge.autoplay(songTime) : judge.advance(songTime - settings.calibrationMs / 1000));
    // Po końcu utworu testowego zaczynamy od nowa.
    if (songTime > player.duration + 0.5) restartSong();
  }
  if (mode === 'calibrate' && player.playing && songTime > player.duration) player.restart();

  highway.held = input.held;
  stage.update((now - start) / 1000);
  highway.update(songTime);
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
(window as unknown as { ultraHero: unknown }).ultraHero = { pixels, stage, highway, audio, player, judge, input, settings };
