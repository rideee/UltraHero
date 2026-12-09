import './style.css';
import { PixelRenderer } from './render/pixelRenderer';
import { SafeAreaOverlay } from './render/safeAreaOverlay';
import { Stage } from './scene/stage';
import { Highway } from './scene/highway';
import { UiLayer } from './ui/uiLayer';
import { DebugPanel } from './ui/debugPanel';

const canvas = document.querySelector<HTMLCanvasElement>('#game')!;
const app = document.querySelector<HTMLDivElement>('#app')!;

const pixels = new PixelRenderer(canvas);
const stage = new Stage();
const highway = new Highway();
const overlay = new SafeAreaOverlay();
const ui = new UiLayer(app);
const debug = new DebugPanel(ui.root);

const params = new URLSearchParams(location.search);
let debugOn = params.has('debug') ? params.get('debug') !== '0' : import.meta.env.DEV;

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

window.addEventListener('keydown', (e) => {
  if (e.code === 'F3') {
    e.preventDefault();
    debugOn = !debugOn;
    applyDebug();
  }
});

pixels.resize();
applyViewport();
applyDebug();

const start = performance.now();
function frame(now: number): void {
  if (pixels.resize()) applyViewport();
  const t = (now - start) / 1000;
  stage.update(t);
  highway.update(t);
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
(window as unknown as { ultraHero: unknown }).ultraHero = { pixels, stage, highway };
