import './style.css';
import { PixelRenderer } from './render/pixelRenderer';
import { SafeAreaOverlay } from './render/safeAreaOverlay';
import { Stage } from './scene/stage';
import { Highway, NOTE_SPEEDS } from './scene/highway';
import { UiLayer } from './ui/uiLayer';
import { DebugPanel } from './ui/debugPanel';
import { showStartPrompt } from './ui/startPrompt';
import { AudioEngine } from './audio/audioEngine';
import { SongPlayer } from './audio/songPlayer';
import { createMetronomeBuffer, metronomeChart } from './audio/metronome';

const canvas = document.querySelector<HTMLCanvasElement>('#game')!;
const app = document.querySelector<HTMLDivElement>('#app')!;

const pixels = new PixelRenderer(canvas);
const stage = new Stage();
const highway = new Highway();
const overlay = new SafeAreaOverlay();
const ui = new UiLayer(app);
const debug = new DebugPanel(ui.root);

const audio = new AudioEngine();
const player = new SongPlayer(audio, createMetronomeBuffer(audio.ctx));
highway.setChart(metronomeChart());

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

function changeSpeed(step: number): void {
  const i = NOTE_SPEEDS.indexOf(highway.speed);
  highway.speed = NOTE_SPEEDS[Math.min(NOTE_SPEEDS.length - 1, Math.max(0, i + step))];
}

debug.extra = () => [
  `utwór ${songTime.toFixed(3)} s / ${player.duration.toFixed(1)} s · ${player.playing ? 'gra' : 'pauza'}`,
  `prędkość nut ${highway.speed}× (widać ${highway.lookahead.toFixed(2)} s)`,
  `audio ${audio.ctx.sampleRate} Hz, opóźnienie wyjścia ${(audio.outputLatency * 1000).toFixed(0)} ms`,
  'Spacja pauza · R od nowa · 1–4 / ↑↓ prędkość',
];

window.addEventListener('keydown', (e) => {
  if (e.code === 'F3') {
    e.preventDefault();
    debugOn = !debugOn;
    applyDebug();
    return;
  }
  if (!audio.unlocked || e.repeat) return;
  switch (e.code) {
    case 'Space':
      e.preventDefault();
      player.toggle();
      break;
    case 'KeyR':
      player.restart();
      break;
    case 'ArrowUp':
      changeSpeed(1);
      break;
    case 'ArrowDown':
      changeSpeed(-1);
      break;
    default: {
      const digit = /^Digit([1-4])$/.exec(e.code);
      if (digit) highway.speed = NOTE_SPEEDS[Number(digit[1]) - 1];
    }
  }
});

// Gra rytmiczna nie może grać w tle: przy ukryciu karty pauzujemy.
document.addEventListener('visibilitychange', () => {
  if (document.hidden) player.pause();
});

showStartPrompt(ui.root, () => {
  void audio.unlock().then(() => player.play());
});

pixels.resize();
applyViewport();
applyDebug();

const start = performance.now();
let last = start;
function frame(now: number): void {
  if (pixels.resize()) applyViewport();
  const dt = (now - last) / 1000;
  last = now;

  songTime = player.clock.frame(dt);
  // Po końcu utworu testowego zaczynamy od nowa.
  if (player.playing && songTime > player.duration + 0.5) player.restart();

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
(window as unknown as { ultraHero: unknown }).ultraHero = { pixels, stage, highway, audio, player };
