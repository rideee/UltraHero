import { approachWhammy } from './gemAssets';
import * as THREE from 'three';
import { verticalFovFor } from '../render/viewport';
import { lowerBound, OPEN_LANE, type Chart } from '../game/chart';
import { NoteState, TailState } from '../game/judge';
import { HitSparks } from './hitSparks';
import { loadGems } from './gemAssets';
import { GemLayer } from './gemLayer';
import { sparkLook, ULTRA_DEFAULT, ultraAt, ultraBeam, ultraLook, type UltraLook, type Worn } from '../game/shopLook';
import { TrackSurface, HALF, LANES, LANE_W, NEAR_Z, FAR_Z, rawLaneX, beatLine } from './trackSurface';
import fretsUrl from '../../assets/ui/frets.webp';
import notesUrl from '../../assets/ui/notes.webp';
import notesTapUrl from '../../assets/ui/notes-tap.webp';
import notesHopoUrl from '../../assets/ui/notes-hopo.webp';
import tailsUrl from '../../assets/ui/tails.webp';

/**
 * Tor z nutami. Rysowany własną kamerą na wierzchu sceny.
 * Kamera ma stałe pionowe pole widzenia, więc na każdym ekranie tor wygląda tak samo
 * i zawsze mieści się w środkowym obszarze 16:9: szerszy monitor nie widzi nut wcześniej.
 *
 * Pozycja każdej nuty wynika wyłącznie z czasu utworu: z = -(czas nuty − czas utworu) × prędkość.
 * Nuta przecina linię trafień (z = 0) dokładnie w chwili, w której powinna zabrzmieć.
 */

const BASE_FOV = 45;
export const LANE_COLORS = [0x3ddc5a, 0xff4a4a, 0xffd23f, 0x3fa9ff, 0xff9a2e];
const NORMAL_COLORS = [...LANE_COLORS];
/** Paleta dla daltonistów (Okabe–Ito): różni się też jasnością, nie tylko odcieniem. */
const COLORBLIND_COLORS = [0x00c49a, 0xe8590c, 0xf5e663, 0x2f7fd8, 0xcc79a7];

/** Przełącza kolory progów (tablica `LANE_COLORS` jest czytana co klatkę). */
export function setColorblind(on: boolean): void {
  LANE_COLORS.splice(0, LANE_COLORS.length, ...(on ? COLORBLIND_COLORS : NORMAL_COLORS));
  colorblindOn = on;
}
/** Grafiki krążków są w kolorach zwykłej palety; dla daltonistów zostają krążki rysowane w kodzie. */
let colorblindOn = false;

/** Arkusz krążków (assets/ui/frets.webp): 3 kolumny (spoczynek, wciśnięty, trafienie) × 5 progów, komórka 512×256 (od 0.3.34 gładkie grafiki autora; kod liczy w proporcjach). */
const FRET_SHEET = { cols: 3, rows: 5 };
/** Szerokość obręczy w komórce (px z 256) → rozmiar płaszczyzny w świecie, żeby obręcz miała ~0,42 szerokości (tor 0,5). */
const FRET_SPRITE_W = 0.42 * (256 / 168);
/** Jak długo widać efekt trafienia (s). */
const HIT_FX_TIME = 0.28;
const SHEAR = new THREE.Matrix4();

/**
 * Zaokrąglone końce ogona: półkola o średnicy korpusu na obu końcach, z wygładzoną krawędzią.
 * Długość i szerokość ogona shader bierze ze skali obiektu, więc wszystkie ogony dzielą jeden program.
 */
function roundTailEnds(mat: THREE.MeshBasicMaterial): void {
  const bodyHalf = (TAIL_SHEET.bodyW / TAIL_SHEET.contentW / 2).toFixed(4);
  mat.customProgramCacheKey = () => 'tail-round-ends';
  mat.onBeforeCompile = (sh) => {
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', `#include <common>
varying vec2 vTailUv;
varying float vCap;`)
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
        vTailUv = uv;
        float tailW = length(modelMatrix[0].xyz);
        float tailL = max(length(modelMatrix[2].xyz), 1e-4);
        vCap = min(tailW * ${bodyHalf} / tailL, 0.5);`,
      );
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', `#include <common>
varying vec2 vTailUv;
varying float vCap;`)
      .replace(
        '#include <map_fragment>',
        `#include <map_fragment>
        {
          float dy = max(vTailUv.y - (1.0 - vCap), vCap - vTailUv.y) / max(vCap, 1e-4);
          if (dy > 0.0) {
            float dx = (vTailUv.x - 0.5) / ${bodyHalf};
            float r = length(vec2(dx, dy));
            float aa = max(fwidth(r), 1e-3);
            diffuseColor.a *= 1.0 - smoothstep(1.0 - aa, 1.0 + aa, r);
          }
        }`,
      );
  };
}

/** Nuty z grafik (assets/ui/notes.webp): kolumny zwykła i gwiazdkowa (fraza Ultra) × 5 progów, komórka 384×224 (od 0.3.33 gładkie grafiki autora w 2× rozdzielczości; kod liczy w proporcjach). */
const NOTE_SHEET = { cols: 2, rows: 5, cellW: 384, cellH: 224, bodyW: 260 };
const NOTE_SPRITE_W = 0.4 * (NOTE_SHEET.cellW / NOTE_SHEET.bodyW);
/**
 * Ogony z grafik (assets/ui/tails.webp): 15 kolumn (próg × [zwykły, trzymany, trzymany z whammy]),
 * kolumna 104 px (96 px treści + 8 px odstępu), korpus 64 px w środku; kafel 186 px zapętla się w pionie.
 * Krawędzie wyprostowane i wygładzone przy wycinaniu (schodki z pixel artu męczyły oko).
 */
const TAIL_SHEET = { cols: 15, colW: 104, gutter: 4, contentW: 96, bodyW: 64, tileH: 186, width: 1560 };
const TAIL_BODY_W = 0.2;
const TAIL_SPRITE_W = TAIL_BODY_W * (TAIL_SHEET.contentW / TAIL_SHEET.bodyW);
const TAIL_TILE_LEN = TAIL_SPRITE_W * (TAIL_SHEET.tileH / TAIL_SHEET.contentW);
const FADE_FROM = 0.6;
/** Koniec bieżącego toru (ustawiany przed liczeniem pozycji, jak lustro). */
let farZ = FAR_Z;
/** Kąt kamery nad torem (stopnie) i długość toru, dla których powstała gra. */
export const DEFAULT_TRACK_ANGLE = 31;
/** Jak długo nieoceniona nuta jest widoczna za linią trafień (s): do końca okna trafienia. */
const PAST_VISIBLE = 0.12;
const MISSED_COLOR = 0x4a4658;
const OPEN_COLOR = 0xb45aff;
const FLASH_TIME = 0.15;
/** Pasek publiczności przy prawej krawędzi toru: od trochę przed linią krążków w głąb toru. */
const METER_X = HALF + 0.19;
const METER_W = 0.047;
const METER_NEAR = 0.55;
const METER_LEN = 2.5;
const METER_LOW = new THREE.Color(0xffb84a);
const METER_HIGH = new THREE.Color(0x43fada);
const METER_WARN = new THREE.Color(0xff4a5a);
/** Przedłużenie deski w stronę gracza (gra wieloosobowa). */
const APRON_LEN = 8;
const MISS_FLASH = 0.28;
const MISS_RED = new THREE.Color(0xff2a3a);

/** Prędkości nut z ustawień (jak na makiecie). 1× = 5 jednostek toru na sekundę, czyli 2 s widoczności. */
export const NOTE_SPEEDS = [1, 1.5, 2, 2.5];
const UNITS_PER_SECOND = 5;

const NOTE_POOL = 96;
const BEAT_POOL = 32;
const TAIL_POOL = 48;
const TAIL_W = 0.14;

const WHITE = new THREE.Color(0xffffff);

/** Lustro bieżącego toru (ustawiane przez tor przed liczeniem pozycji, jak paleta daltonistów). */
let mirrorOn = false;

function laneX(lane: number): number {
  return -HALF + LANE_W * ((mirrorOn ? LANES - 1 - lane : lane) + 0.5);
}

function fadeFor(z: number): number {
  const from = farZ * FADE_FROM;
  if (z > from) return 1;
  return Math.max(0, 1 - (from - z) / (from - farZ));
}

export class Highway {
  private gems?: GemLayer;
  private loadingGems = false;
  private useGems = false;
  private droppedAt = new Map<number, number>();
  private longestTail = 0;

  setModels(on: boolean, renderer: THREE.WebGLRenderer): void {
    this.useGems = on;
    if (!on || this.gems || this.loadingGems) return;
    this.loadingGems = true;
    loadGems().then(() => {
      this.gems = new GemLayer(this.scene, renderer, NOTE_POOL);
      this.gems.root.visible = false;
    }).catch(error => console.warn('Ultra Hero: 3D unavailable, using 2D', error));
  }
  readonly scene = new THREE.Scene();
  readonly camera = new THREE.PerspectiveCamera(BASE_FOV, 16 / 9, 0.1, 100);
  /** Mnożnik prędkości nut (jeden z NOTE_SPEEDS). */
  speed = 1.5;
  /**
   * Paleta dla daltonistów tego toru (0.2.14: ustawienie gracza, w grze wieloosobowej każdy tor swoje);
   * null = ustawienie globalne z `setColorblind`.
   */
  colorblind: boolean | null = null;
  /** Lustro (autor 2026-12-17, 0.4.21): zielony próg po prawej; opcja gracza. */
  mirror = false;
  private placedMirror = false;
  /** Elementy stojące na progach (krążki, obręcze, cienie): przestawiane przy zmianie lustra. */
  private laneObjs: { obj: THREE.Object3D; lane: number }[] = [];

  /** Ustawia lustro dla obliczeń tego toru i przestawia krążki, gdy się zmieniło. */
  private useMirror(): void {
    mirrorOn = this.mirror;
    farZ = this.far;
    if (this.placedMirror === this.mirror) return;
    this.placedMirror = this.mirror;
    for (const { obj, lane } of this.laneObjs) obj.position.x = laneX(lane);
  }

  private chart: Chart = { notes: [], beats: [] };
  private notePool: THREE.Mesh[] = [];
  private noteShadows: THREE.Mesh[] = [];
  private beatPool: ReturnType<typeof beatLine>[] = [];
  private strikers: THREE.Mesh[] = [];
  private strikeLine!: THREE.Mesh;
  private pressDiscs: THREE.Mesh[] = [];
  /** Stan nut z oceniania (trafiona nuta znika, chybiona szarzeje). */
  private noteState: Uint8Array | null = null;
  /** Stan ogonów sustainów z oceniania (trzymany jasny, puszczony szary). */
  private tailState: Uint8Array | null = null;
  /** 1 = nuta należy do frazy Ultra. */
  private inPhrase = new Uint8Array(0);
  private tailPool: THREE.Mesh[] = [];
  private surface!: TrackSurface;

  get trackPreset(): string | undefined {
    return this.surface.preset;
  }
  /** Tryb Ultra włączony (tor zmienia kolor). */
  baseMultiplier = 1;
  ultraActive = false;
  private shade!: THREE.Mesh;
  /** Gracz odpadł (gra wieloosobowa): tor szary i przyciemniony. */
  out = false;
  private apron!: THREE.Mesh;
  /** Deska do dołu ekranu (gra wieloosobowa). */
  apronOn = false;
  private meterBack!: THREE.Mesh;
  private meterFill!: THREE.Mesh;
  private crowd: number | null = null;
  private crowdWarn = false;
  private meterStep = -1;
  /** Wychylenie whammy 0–1 (drganie trzymanego ogona). */
  whammy = 0;
  private wave = 0;
  /** Maska wciśniętych progów. */
  held = 0;
  /** Czas utworu ostatniego trafienia w każdym torze (do rozbłysku krążka). */
  private lastHit = new Array<number>(LANES).fill(-Infinity);

  constructor() {
    this.aim(DEFAULT_TRACK_ANGLE);
    this.buildBoard();
    this.buildStrikers();
    this.buildFretSprites();
    this.buildNoteSprites();
    this.buildPools();
  }

  private far = FAR_Z;
  private angle = DEFAULT_TRACK_ANGLE;

  /** Kamera obrócona wokół linii krążków, więc krążki zostają na swoim miejscu i w tym samym rozmiarze. */
  private aim(angle: number): void {
    const d = ((angle - DEFAULT_TRACK_ANGLE) * Math.PI) / 180;
    const turn = (y: number, z: number): [number, number, number] => [0, y * Math.cos(d) + z * Math.sin(d), z * Math.cos(d) - y * Math.sin(d)];
    this.camera.position.set(...turn(1.8, 3));
    this.camera.lookAt(...turn(0, -3.5));
    this.camera.updateMatrixWorld();
  }

  /** Ustawienia gracza: kąt toru (stopnie, większy = bardziej z góry) i długość (1 = zwykła). */
  setView(angle: number, length: number): void {
    if (this.angle !== angle) {
      this.angle = angle;
      this.aim(angle);
      this.updateLaneLean();
      const { y, z } = this.camera.position;
      this.fretBase.forEach((m) => m.lookAt(m.position.x, y, z));
    }
    if (this.far !== FAR_Z * length) {
      this.far = FAR_Z * length;
      this.surface.setFar(this.far);
      this.shade.scale.y = this.surface.board.scale.y;
      this.shade.position.z = this.surface.board.position.z;
    }
  }

  /** Ile sekund nuta jedzie od końca toru do linii trafień przy bieżącej prędkości. */
  get lookahead(): number {
    return -this.far / (UNITS_PER_SECOND * this.speed);
  }

  setChart(chart: Chart, noteState: Uint8Array | null = null, tailState: Uint8Array | null = null): void {
    this.surface.reset();
    this.wave = 0;
    this.chart = chart;
    this.noteState = noteState;
    this.tailState = tailState;
    this.inPhrase = new Uint8Array(chart.notes.length);
    this.droppedAt.clear();
    this.longestTail = 0;
    const phrases = chart.ultra ?? [];
    chart.notes.forEach((n, i) => {
      this.longestTail = Math.max(this.longestTail, n.length ?? 0);
      if (phrases.some((p) => n.time >= p.time - 0.002 && n.time < p.end)) this.inPhrase[i] = 1;
    });
    this.lastHit.fill(-Infinity);
    this.lastMiss = -Infinity;
  }

  /** Iskry przy krążkach (efekt trafienia); stały rozmiar w pikselach. */
  /** Tor rysuje się w buforze `k` razy gęstszym niż piksele sztuki: iskry zachowują rozmiar w pikselach sztuki. */
  setPixelScale(k: number): void {
    this.sparks.setPixelScale(k);
  }

  private sparks = new HitSparks();
  private sparkColor = new THREE.Color();
  private sparkId?: string;

  get sparkPreset(): string | undefined {
    return this.sparkId;
  }

  // Wygląd ze sklepu gracza tego toru (0.4.70).
  private ultraStyle = ULTRA_DEFAULT;
  private hitTint = { hitColor: { value: new THREE.Color() }, hitMix: { value: 0 } };

  /** Kolory Ultra tego toru (światła sceny świecą w nich razem z torem). */
  get ultraColors(): UltraLook {
    return this.ultraStyle;
  }

  setLook(worn: Worn): void {
    this.surface.setLook(worn);
    this.ultraStyle = ultraLook(worn);
    this.sparkId = worn.sparks;
    this.sparks.setStyle(sparkLook(worn));
  }

  /** Jasny kolor Ultra w tej chwili (kolory z `cycle` płyną z czasem). */
  private ultraColor(into: THREE.Color): THREE.Color {
    const [r, g, b] = ultraAt(this.ultraStyle, performance.now());
    return into.setRGB(r, g, b, THREE.SRGBColorSpace);
  }

  /** Rozbłysk krążków trafionych progów i iskry (więcej przy Perfect i w Ultra). */
  /** Pudło (autor 2026-12-16): linia trafień i krawędzie toru na chwilę czerwone. */
  flashMiss(t: number): void {
    this.lastMiss = t;
  }
  private lastMiss = -Infinity;

  flashHit(mask: number, t: number, perfect = false): void {
    if (this.colorblind !== null) setColorblind(this.colorblind);
    this.useMirror();
    if (!this.sparks.points.parent) this.scene.add(this.sparks.points);
    for (let lane = 0; lane < LANES; lane++) {
      if (!(mask & (1 << lane))) continue;
      if (t - this.lastHit[lane] > 0.05) this.hitSpin[lane]++;
      this.lastHit[lane] = t;
      const tint = this.sparks.usesFlame
        ? this.sparkColor.setRGB(...ultraBeam(this.ultraStyle, performance.now()), THREE.SRGBColorSpace)
        : this.ultraColor(this.sparkColor);
      this.sparks.burst(laneX(lane), LANE_COLORS[lane], perfect, this.ultraActive ? tint : undefined, !!(this.useGems && this.gems));
    }
  }

  /** Efekty w czasie rzeczywistym (iskry), niezależnie od czasu utworu. */
  tick(dt: number, t: number): void {
    this.wave = approachWhammy(this.wave, this.whammy, dt);
    this.sparks.update(dt, t);
  }

  /** Proporcje obrazu (renderW / renderH). */
  private aspect = 16 / 9;

  setAspect(renderW: number, renderH: number): void {
    this.aspect = renderW / renderH;
    this.camera.aspect = this.aspect;
    this.camera.fov = verticalFovFor(BASE_FOV, renderW, renderH);
    this.camera.updateProjectionMatrix();
    this.camera.updateMatrixWorld();
    this.updateLaneLean();
  }

  /** Rzut punktu toru bez przesunięcia z `place` (pełny kadr). */
  private projectPlain(x: number, z: number): THREE.Vector3 {
    const view = this.camera.view;
    const was = view?.enabled ?? false;
    if (view) view.enabled = false;
    this.camera.updateProjectionMatrix();
    const p = new THREE.Vector3(x, 0, z).project(this.camera);
    if (view) view.enabled = was;
    this.camera.updateProjectionMatrix();
    return p;
  }

  /** Szerokość toru na linii krążków jako ułamek szerokości obrazu (w pełnym rozmiarze). */
  widthFraction(): number {
    const a = this.projectPlain(-HALF - 0.1, 0);
    const b = this.projectPlain(HALF + 0.1, 0);
    return Math.min(1, (b.x - a.x) / 2);
  }

  /** Top edge after place(), including the player's highway scale. */
  horizonY(): number {
    return (1 - new THREE.Vector3(0, 0, this.far).project(this.camera).y) / 2;
  }

  /** Wysokość linii krążków na obrazie (0 = góra, 1 = dół) w pełnym rozmiarze. */
  strikeY(): number {
    return (1 - this.projectPlain(0, 0).y) / 2;
  }

  /**
   * Gra wieloosobowa: tor na ekranie ze środkiem w `center` (0–1 szerokości obrazu), linią krążków na wysokości
   * `strike` (0–1, bez podania: jak w pełnym kadrze) i w skali `scale`. Obraz toru się nie zmienia (ta sama
   * perspektywa), tylko przesuwa i zmniejsza; to, co wychodzi poza pas gracza, przycina `drawHighways`.
   */
  place(center: number, scale: number, strike?: number): void {
    const ys = this.strikeY();
    const sy = strike ?? ys;
    if (Math.abs(center - 0.5) < 1e-6 && scale >= 1 - 1e-6 && Math.abs(sy - ys) < 1e-6) {
      this.camera.clearViewOffset();
    } else {
      // Pełny kadr w proporcjach obrazu (setViewOffset ustawia aspect = fullWidth / fullHeight).
      const k = 1 / scale;
      const w = this.aspect;
      this.camera.setViewOffset(w, 1, (0.5 - center * k) * w, ys - sy * k, k * w, k);
    }
    this.camera.updateProjectionMatrix();
  }

  /** Ustawia tor dla czasu utworu `t` (sekundy). */
  update(t: number): void {
    if (this.colorblind !== null) setColorblind(this.colorblind);
    this.useMirror();
    const ups = UNITS_PER_SECOND * this.speed;
    const zFor = (time: number) => -(time - t) * ups;
    const until = t + this.lookahead;
    const gems = this.useGems ? this.gems : undefined;
    if (this.gems) this.gems.root.visible = !!gems;
    gems?.begin(this.mirror, colorblindOn ? LANE_COLORS : null);

    // Linie taktu.
    const beats = this.chart.beats;
    let used = 0;
    for (let i = lowerBound(beats, t - 0.2); i < beats.length && beats[i].time <= until && used < BEAT_POOL; i++) {
      const z = zFor(beats[i].time);
      if (z > NEAR_Z) continue;
      const line = this.beatPool[used++];
      line.visible = true;
      line.position.z = z;
      line.material.uniforms.strong.value = beats[i].downbeat ? 1 : 0;
    }
    for (let i = used; i < BEAT_POOL; i++) this.beatPool[i].visible = false;

    // Nuty.
    const notes = this.chart.notes;
    used = 0;
    let usedSprites = 0;
    const pastZ = gems ? 2.1 : NEAR_Z;
    const missedSpan = pastZ / ups;
    let models = 0;
    for (let i = lowerBound(notes, t - missedSpan); i < notes.length && notes[i].time <= until; i++) {
      const n = notes[i];
      const state = this.noteState?.[i] ?? NoteState.Pending;
      if (state === NoteState.Hit) continue;
      const since = t - n.time;
      // The late hit window can exceed PAST_VISIBLE. Keep the model moving until judgement.
      if (!gems && state === NoteState.Pending && since > PAST_VISIBLE) continue;
      const z = zFor(n.time);
      const open = n.lane === OPEN_LANE;
      if (gems) {
        if (models++ >= NOTE_POOL) break;
        gems.note(n.lane, open ? 0 : laneX(n.lane), z, n.kind ?? 'strum',
          !!this.inPhrase[i], state === NoteState.Missed, t, n.time);
        continue;
      }
      if (!open && !colorblindOn) {
        // Nuta z grafiki, zwrócona do kamery; HOPO jaśniejsza, tap ciemniejsza, pudło szare.
        if (usedSprites >= NOTE_POOL) continue;
        const sp = this.noteSprites[usedSprites++];
        sp.visible = true;
        this.placeFloorSprite(sp, laneX(n.lane), 0.05, z, 1);
        const sm = sp.material as THREE.MeshBasicMaterial;
        // Tap (autor 2026-12-16): ta sama nuta z czarnym środkiem, jak w innych grach tego typu.
        // HOPO (autor 2026-12-16, 0.3.34): własny jaśniejszy arkusz zamiast rozbielania w shaderze.
        const tex = n.kind === 'tap' ? this.noteTapTex : n.kind === 'hopo' ? this.noteHopoTex : this.noteTex;
        sm.map = tex[n.lane][0];
        const star = this.starSprites[usedSprites - 1];
        const special = !!this.inPhrase[i] && state !== NoteState.Missed;
        star.visible = special;
        if (special) {
          // Lekka animacja (autor: pulsowanie całej nuty rozpraszało): bez zmiany rozmiaru,
          // gwiazdka i błyskawice tylko delikatnie się mienią.
          const pulse = 0.5 + 0.5 * Math.sin(t * 9 + i * 0.9);
          star.matrix.copy(sp.matrix);
          star.matrixWorldNeedsUpdate = true;
          const stm = star.material as THREE.MeshBasicMaterial;
          stm.map = tex[n.lane][1];
          stm.opacity = fadeFor(z) * (0.7 + 0.3 * pulse);
          stm.color.setScalar(1 + 0.1 * pulse);
        }
        // HOPO wyraźnie bielsza (autor: mnożenie koloru prawie nie było widać na nasyconych nutach), tap ciemna.
        (sm.userData.tap as { value: boolean }).value = n.kind === 'tap';
        if (state === NoteState.Missed) sm.color.setRGB(0.35, 0.33, 0.4);
        else sm.color.setRGB(1, 1, 1);
        sm.opacity = fadeFor(z);
        continue;
      }
      if (used >= NOTE_POOL) continue;
      const mesh = this.notePool[used++];
      mesh.visible = true;
      // Open (bez progów) to belka przez cały tor.
      mesh.position.set(open ? 0 : laneX(n.lane), open ? 0.03 : 0.05, z);
      mesh.scale.set(open ? 6.6 : 1, open ? 0.5 : 1, 1);
      const mat = mesh.material as THREE.MeshBasicMaterial;
      if (state !== NoteState.Missed && this.inPhrase[i]) this.ultraColor(mat.color);
      else mat.color.setHex(state === NoteState.Missed ? MISSED_COLOR : open ? OPEN_COLOR : LANE_COLORS[n.lane]);
      // Wszystkie rodzaje mają taki sam rozmiar.
      if (state !== NoteState.Missed && n.kind === 'hopo') mat.color.lerp(WHITE, 0.45);
      if (state !== NoteState.Missed && n.kind === 'tap') mat.color.multiplyScalar(0.35);
      mat.opacity = fadeFor(z);
      const sh = this.noteShadows[used - 1];
      sh.visible = true;
      sh.position.set(mesh.position.x, 0.0042, z + 0.035);
      sh.scale.set(open ? 6.2 : 1, 1, 1);
      (sh.material as THREE.MeshBasicMaterial).opacity = 0.5 * mat.opacity;
    }
    for (let i = used; i < NOTE_POOL; i++) {
      this.notePool[i].visible = false;
      this.noteShadows[i].visible = false;
    }
    for (let i = usedSprites; i < NOTE_POOL; i++) {
      this.noteSprites[i].visible = false;
      this.starSprites[i].visible = false;
    }

    // Ogony sustainów: od nuty (albo od linii trafień, gdy trzymany) do końca.
    used = 0;
    let usedTailSprites = 0;
    const longest = this.longestTail + missedSpan;
    let modelTails = 0;
    let sustaining = 0;
    for (let i = lowerBound(notes, t - longest); i < notes.length && notes[i].time <= until; i++) {
      const n = notes[i];
      const len = n.length ?? 0;
      if (len <= 0) continue;
      const state = this.noteState?.[i] ?? NoteState.Pending;
      const tail = this.tailState?.[i] ?? TailState.None;
      const end = n.time + len;
      if (state === NoteState.Hit && tail === TailState.None) continue; // dograny do końca
      if (end < t - missedSpan) continue;
      const holding = state === NoteState.Hit && tail === TailState.Holding;
      if (holding && n.lane !== OPEN_LANE && t < end) sustaining |= 1 << n.lane;
      let start = holding ? Math.max(t, n.time) : n.time;
      if (gems && tail === TailState.Dropped) {
        if (!this.droppedAt.has(i)) this.droppedAt.set(i, t);
        start = this.droppedAt.get(i)!;
      }
      const zStart = Math.min(zFor(start), pastZ);
      const zEnd = Math.max(zFor(Math.min(end, until)), this.far);
      if (zStart - zEnd <= 0.01) continue;
      const open = n.lane === OPEN_LANE;
      const grey = state === NoteState.Missed || tail === TailState.Dropped;
      if (gems) {
        if (modelTails++ >= TAIL_POOL) continue;
        gems.tail(n.lane, open ? 0 : laneX(n.lane), zStart, zStart - zEnd, t, holding,
          grey, this.wave, this.inPhrase[i] ? this.ultraStyle : null);
        continue;
      }
      if (!open && !colorblindOn) {
        // Ogon z grafiki: zwykły; trzymany = z błyskawicami, z whammy = fala. Wzór jedzie razem z torem.
        if (usedTailSprites >= TAIL_POOL) continue;
        const sp = this.tailSprites[usedTailSprites++];
        sp.visible = true;
        const wob = holding ? 1 + 0.35 * this.wave * Math.sin(t * 40) : 1;
        const length = zStart - zEnd;
        sp.scale.set(TAIL_SPRITE_W * wob, 1, length);
        sp.position.set(laneX(n.lane), 0.01, (zStart + zEnd) / 2);
        const kind = holding ? (this.wave > 0.1 ? 2 : 1) : 0;
        // Nuta z gwiazdką z whammy (autor 2026-12-16): ogon w niebieskim kolorze Ultra (fala z niebieskiego toru).
        const ultraTail = kind === 2 && !!this.inPhrase[i];
        const map = (sp.material as THREE.MeshBasicMaterial).map!;
        map.offset.x = (((ultraTail ? 3 : n.lane) * 3 + kind) * TAIL_SHEET.colW + TAIL_SHEET.gutter) / TAIL_SHEET.width;
        map.repeat.y = length / TAIL_TILE_LEN;
        // Zjedzona część ogona (trzymany) + płynięcie efektu.
        map.offset.y = ((start - n.time) * ups) / TAIL_TILE_LEN + (kind ? t * 1.5 : 0);
        const tm = sp.material as THREE.MeshBasicMaterial;
        if (grey) tm.color.setRGB(0.4, 0.38, 0.45);
        else if (ultraTail) tm.color.setRGB(1.1, 1.6, 1.7);
        else if (this.inPhrase[i]) tm.color.setRGB(0.85, 1.05, 1.15);
        else tm.color.setRGB(1, 1, 1);
        // Nietrzymany ogon półprzezroczysty: odróżnia się od nut; trzymany pełny.
        tm.opacity = (holding ? 0.95 : 0.55) * fadeFor(zStart);
        continue;
      }
      if (used >= TAIL_POOL) continue;
      const mesh = this.tailPool[used++];
      mesh.visible = true;
      const wobble = holding ? 1 + 0.5 * this.wave * Math.sin(t * 40) : 1;
      mesh.scale.set((open ? LANE_W * LANES * 0.9 : TAIL_W) * wobble, 1, zStart - zEnd);
      mesh.position.set(open ? 0 : laneX(n.lane), 0.01, (zStart + zEnd) / 2);
      const mat = mesh.material as THREE.MeshBasicMaterial;
      if (!grey && this.inPhrase[i]) this.ultraColor(mat.color);
      else mat.color.setHex(grey ? MISSED_COLOR : open ? OPEN_COLOR : LANE_COLORS[n.lane]);
      if (!grey) mat.color.multiplyScalar(holding ? 1.3 : 0.95);
      // Przezroczystość jak u nuty (od początku ogona): ogon widać od razu razem z nutą.
      mat.opacity = (open ? 0.35 : 0.95) * fadeFor(zStart);
    }
    for (let i = used; i < TAIL_POOL; i++) this.tailPool[i].visible = false;
    for (let i = usedTailSprites; i < TAIL_POOL; i++) this.tailSprites[i].visible = false;

    this.surface.update(t, ups, this.ultraActive ? this.ultraStyle : null, this.out, performance.now(), this.baseMultiplier, this.beatFlash(t));
    this.shade.visible = this.out;
    this.apron.visible = this.apronOn;
    const showMeter = this.crowd !== null;
    this.meterBack.visible = this.meterFill.visible = showMeter;
    if (showMeter) {
      const v = Math.max(0, this.crowd!);
      // Wypełnienie budowane od nowa przy zmianie (co 1%), żeby zaokrąglenie się nie spłaszczało.
      const step = Math.round(v * 100);
      if (step !== this.meterStep) {
        this.meterStep = step;
        this.meterFill.geometry.dispose();
        this.meterFill.geometry = pillGeometry(METER_W, Math.max(METER_W, (METER_LEN * step) / 100));
      }
      this.meterFill.visible = step > 0;
      const fm = this.meterFill.material as THREE.MeshBasicMaterial;
      if (this.crowdWarn) fm.color.copy(METER_WARN).multiplyScalar(0.7 + 0.3 * Math.sin(performance.now() / 90));
      else fm.color.copy(METER_LOW).lerp(METER_HIGH, Math.min(1, v / 0.8));
      (this.meterBack.material as THREE.MeshBasicMaterial).color.setHex(this.crowdWarn ? 0x3a0a14 : 0x14283c);
    }

    // Krążki: wypełnione, gdy próg jest wciśnięty; rozbłysk przy trafieniu.
    if (gems) {
      for (const o of this.procFrets) o.visible = false;
      for (const o of this.pressDiscs) o.visible = false;
      for (let lane = 0; lane < LANES; lane++) {
        this.fretBase[lane].visible = this.fretHit[lane].visible = false;
        const since = t - this.lastHit[lane];
        const bit = 1 << lane;
        const flash = since < 0 ? 0 : Math.max(0, 1 - since / FLASH_TIME);
        const key = gems.press(lane, !!(this.held & bit), flash, !!(sustaining & bit));
        this.sparks.followKey(laneX(lane), key);
      }
    } else this.updateLegacyFrets(t);

    this.updateStrikeLine(t);
  }

  private updateLegacyFrets(t: number): void {
    this.strikers.forEach((s, lane) => {
      this.sparks.followKey(laneX(lane));
      const since = t - this.lastHit[lane];
      const flash = since >= 0 && since < FLASH_TIME ? 1 - since / FLASH_TIME : 0;
      const mat = s.material as THREE.MeshBasicMaterial;
      mat.color.setHex(LANE_COLORS[lane]).multiplyScalar(0.8 + flash * 1.2);
      s.scale.setScalar(1 + flash * 0.3);
      const disc = this.pressDiscs[lane];
      const pressed = (this.held & (1 << lane)) !== 0;
      disc.visible = pressed || flash > 0;
      (disc.material as THREE.MeshBasicMaterial).color.setHex(LANE_COLORS[lane]).multiplyScalar(pressed ? 0.7 : 0.4 + flash);
    });
    this.updateFretSprites(t);
  }

  private beatFlash(t: number): number {
    const beats = this.chart.beats;
    // Linia trafień błyska na każdy bit.
    const lastBeat = lowerBound(beats, t + 1e-6) - 1;
    return lastBeat >= 0 ? Math.max(0, 1 - (t - beats[lastBeat].time) / 0.12) : 0;
  }

  private updateStrikeLine(t: number): void {
    const beatFlash = this.beatFlash(t);
    const sinceMiss = t - this.lastMiss;
    const miss = sinceMiss >= 0 && sinceMiss < MISS_FLASH ? 1 - sinceMiss / MISS_FLASH : 0;
    const line = (this.strikeLine.material as THREE.MeshBasicMaterial).color;
    line.setScalar(0.55 + beatFlash * 0.45);
    if (miss > 0) {
      line.lerp(MISS_RED, miss);
      for (const e of this.surface.edges) e.material.color.lerp(MISS_RED, miss * 0.8);
    }
    this.strikeLine.scale.y = 1 + beatFlash * 1.5 + miss * 2.5;
  }

  private buildBoard(): void {
    this.surface = new TrackSurface(this.scene);
    const board = this.surface.board;
    // Gracz odpadł (pasek publiczności, 0.4.1): ciemna zasłona nad całym torem, nutami i krążkami.
    const shade = new THREE.Mesh(
      board.geometry,
      new THREE.MeshBasicMaterial({ color: 0x05030c, transparent: true, opacity: 0.82, depthTest: false, depthWrite: false, side: THREE.DoubleSide }),
    );
    shade.rotation.x = -Math.PI / 2;
    shade.position.set(0, 0.01, board.position.z);
    shade.renderOrder = 1000;
    shade.visible = false;
    this.shade = shade;
    this.scene.add(shade);

    // Przedłużenie deski do dołu ekranu (autor 2026-12-17): w grze wieloosobowej tory stoją wyżej i pod nimi
    // prześwitywała publiczność. Ten sam kolor co deska, bez zaniku.
    const apron = new THREE.Mesh(
      new THREE.PlaneGeometry(HALF * 2 + 0.2, APRON_LEN),
      this.surface.board.material,
    );
    apron.rotation.x = -Math.PI / 2;
    apron.position.set(0, 0, NEAR_Z + APRON_LEN / 2);
    apron.visible = false;
    this.apron = apron;
    this.scene.add(apron);

    // Pasek publiczności (autor 2026-12-17): leży na płaszczyźnie toru wzdłuż prawej krawędzi, więc idzie za
    // torem przy każdej szerokości, skali i układzie. Wypełnienie rośnie od strony gracza.
    // Zaokrąglone końce (autor 2026-12-17: „nie prostokątny”).
    const meterBack = new THREE.Mesh(
      pillGeometry(METER_W + 0.03, METER_LEN + 0.03, -0.015),
      new THREE.MeshBasicMaterial({ color: 0x0a0618, transparent: true, opacity: 0.85, depthWrite: false }),
    );
    meterBack.rotation.x = -Math.PI / 2;
    meterBack.position.set(METER_X, 0.004, METER_NEAR);
    const meterFill = new THREE.Mesh(pillGeometry(METER_W, METER_LEN), new THREE.MeshBasicMaterial({ color: 0x7dff8a, transparent: true, opacity: 0.95, depthWrite: false }));
    meterFill.rotation.x = -Math.PI / 2;
    meterFill.position.set(METER_X, 0.006, METER_NEAR);
    meterBack.renderOrder = 1.2;
    meterFill.renderOrder = 1.3;
    this.meterBack = meterBack;
    this.meterFill = meterFill;
    meterBack.visible = meterFill.visible = false;
    this.scene.add(meterBack, meterFill);
  }

  /** Pasek publiczności 0–1 (null chowa), `warn` = czerwony i pulsuje. */
  setCrowd(value: number | null, warn = false): void {
    this.crowd = value;
    this.crowdWarn = warn;
  }

  /** Miękki cień (czarna plama z rozmytym brzegiem) jako tekstura. */
  private static shadowTexture(): THREE.Texture {
    const c = document.createElement('canvas');
    c.width = c.height = 64;
    const g = c.getContext('2d')!;
    const grad = g.createRadialGradient(32, 32, 4, 32, 32, 32);
    grad.addColorStop(0, 'rgba(0,0,0,1)');
    grad.addColorStop(0.55, 'rgba(0,0,0,0.6)');
    grad.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = grad;
    g.fillRect(0, 0, 64, 64);
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  private shadowTex = Highway.shadowTexture();

  private shadowMesh(w: number, d: number, opacity: number): THREE.Mesh {
    const m = new THREE.Mesh(
      new THREE.PlaneGeometry(w, d),
      new THREE.MeshBasicMaterial({ map: this.shadowTex, color: 0x000000, transparent: true, opacity, depthWrite: false }),
    );
    m.rotation.x = -Math.PI / 2;
    return m;
  }

  /** Krążki z grafik: podstawa (spoczynek / wciśnięty) i nakładka efektu trafienia, zwrócone do kamery. */
  private fretBase: THREE.Mesh[] = [];
  private fretHit: THREE.Mesh[] = [];
  private fretTex: THREE.Texture[][] = [];
  /** Kolejne trafienia przesuwają efekt (żeby nie wyglądał identycznie za każdym razem). */
  private hitSpin: number[] = [0, 0, 0, 0, 0];
  /** Elementy krążków rysowanych w kodzie (dla daltonistów). */
  private procFrets: THREE.Object3D[] = [];

  /** Nuty i ogony z grafik (zwykła paleta; open i tryb dla daltonistów zostają w kodzie). */
  private noteSprites: THREE.Mesh[] = [];
  /** Nakładki z gwiazdką na nutach z fraz Ultra: przenikają się z nutą zwykłą (miganie gwiazdki). */
  private starSprites: THREE.Mesh[] = [];
  private noteTex: THREE.Texture[][] = [];
  private noteTapTex: THREE.Texture[][] = [];
  private noteHopoTex: THREE.Texture[][] = [];
  private tailSprites: THREE.Mesh[] = [];
  private tailSheet!: THREE.Texture;

  private static sheet(url: string, wrapY = false): THREE.Texture {
    const t = new THREE.TextureLoader().load(url);
    t.colorSpace = THREE.SRGBColorSpace;
    t.minFilter = THREE.LinearMipmapLinearFilter;
    t.magFilter = THREE.LinearFilter;
    t.anisotropy = 8;
    if (wrapY) t.wrapT = THREE.RepeatWrapping;
    return t;
  }

  /**
   * Nuta leżąca na torze: płaszczyzna zwrócona do kamery, bez spłaszczania (autor 2026-12-16, 0.3.36: grafiki są
   * narysowane pod kątem kamery, ~30°, więc wcześniejsze spłaszczanie z odległością zrobiło z nich płaskie płytki).
   * Zostaje ścięcie równoległe do linii toru: linie zewnętrznych torów są na ekranie pochylone
   * (dx/dy ≈ −0,54 na 1 jednostkę x), a grafika jest narysowana na wprost.
   */
  private placeFloorSprite(m: THREE.Mesh, x: number, y: number, z: number, size: number): void {
    const cam = this.camera.position;
    m.position.set(x, y, z);
    m.lookAt(x, cam.y, cam.z);
    m.scale.set(size, size, 1);
    m.updateMatrix();
    // Ścięcie: lokalne x przesuwa się z lokalnym y (płaszczyzna obrócona tylko wokół osi x, więc lokalne x = świat x).
    const s = this.laneLean * x;
    if (s !== 0) m.matrix.multiply(SHEAR.makeShear(0, 0, (s * m.scale.y) / m.scale.x, 0, 0, 0));
    m.matrixWorldNeedsUpdate = true;
  }

  /** Nachylenie linii toru na ekranie (dx/dy) na jednostkę x, liczone z kamery w `setAspect`. */
  private laneLean = 0;

  private updateLaneLean(): void {
    const a = new THREE.Vector3(1, 0, 0).project(this.camera);
    const b = new THREE.Vector3(1, 0, -1).project(this.camera);
    const dx = (b.x - a.x) * this.camera.aspect;
    const dy = b.y - a.y;
    this.laneLean = dy !== 0 ? dx / dy : 0;
  }

  /** The legacy sheet uses the same dark chevrons, in local cell coordinates. */
  private static noteMaterial(): THREE.MeshBasicMaterial {
    const mat = new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, depthTest: false });
    const tap = mat.userData.tap = { value: false };
    mat.onBeforeCompile = (sh) => {
      sh.uniforms.uTap = tap;
      sh.fragmentShader = 'uniform bool uTap;\n' + sh.fragmentShader.replace(
        '#include <map_fragment>', `#include <map_fragment>
        #ifdef USE_MAP
          if (uTap) {
            vec2 p = fract(vMapUv * vec2(${NOTE_SHEET.cols}.,${NOTE_SHEET.rows}.));
            float wave = 6.283185 * (p.y*6. - abs(fract(p.x*7.)-.5)*1.6);
            float fade = 1. - smoothstep(2.,5.,fwidth(wave));
            diffuseColor.rgb *= 1. - .36*fade*smoothstep(.15,.7,cos(wave));
          }
        #endif`);
    };
    return mat;
  }

  private buildNoteSprites(): void {
    const cells = (sheet: THREE.Texture, into: THREE.Texture[][]) => {
      for (let lane = 0; lane < LANES; lane++) {
        into.push(
          [0, 1].map((col) => {
            const t = sheet.clone();
            t.repeat.set(1 / NOTE_SHEET.cols, 1 / NOTE_SHEET.rows);
            t.offset.set(col / NOTE_SHEET.cols, 1 - (lane + 1) / NOTE_SHEET.rows);
            return t;
          }),
        );
      }
    };
    cells(Highway.sheet(notesUrl), this.noteTex);
    cells(Highway.sheet(notesTapUrl), this.noteTapTex);
    cells(Highway.sheet(notesHopoUrl), this.noteHopoTex);
    const geo = new THREE.PlaneGeometry(NOTE_SPRITE_W, NOTE_SPRITE_W * (NOTE_SHEET.cellH / NOTE_SHEET.cellW));
    for (let i = 0; i < NOTE_POOL; i++) {
      const m = new THREE.Mesh(geo, Highway.noteMaterial());
      m.visible = false;
      m.matrixAutoUpdate = false;
      m.renderOrder = 2.5;
      this.scene.add(m);
      this.noteSprites.push(m);
      const star = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, depthTest: false }));
      star.visible = false;
      star.matrixAutoUpdate = false;
      star.renderOrder = 2.6;
      this.scene.add(star);
      this.starSprites.push(star);
    }
    this.tailSheet = Highway.sheet(tailsUrl, true);
    const tailGeo = new THREE.PlaneGeometry(1, 1);
    tailGeo.rotateX(-Math.PI / 2);
    for (let i = 0; i < TAIL_POOL; i++) {
      const map = this.tailSheet.clone();
      map.repeat.x = TAIL_SHEET.contentW / TAIL_SHEET.width;
      const tmat = new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false });
      roundTailEnds(tmat);
      const m = new THREE.Mesh(tailGeo, tmat);
      m.visible = false;
      m.renderOrder = 1;
      this.scene.add(m);
      this.tailSprites.push(m);
    }
  }

  private buildFretSprites(): void {
    const sheet = new THREE.TextureLoader().load(fretsUrl);
    sheet.colorSpace = THREE.SRGBColorSpace;
    sheet.minFilter = THREE.LinearMipmapLinearFilter;
    sheet.magFilter = THREE.LinearFilter;
    sheet.anisotropy = 4;
    const cell = (col: number, row: number) => {
      const t = sheet.clone();
      t.repeat.set(1 / FRET_SHEET.cols, 1 / FRET_SHEET.rows);
      t.offset.set(col / FRET_SHEET.cols, 1 - (row + 1) / FRET_SHEET.rows);
      return t;
    };
    const geo = new THREE.PlaneGeometry(FRET_SPRITE_W, FRET_SPRITE_W / 2);
    for (let lane = 0; lane < LANES; lane++) {
      this.fretTex.push([cell(0, lane), cell(1, lane), cell(2, lane)]);
      // Krążki zawsze na wierzchu (bez testu głębi): tor nie przecina dolnej połowy grafiki.
      const mat = (map: THREE.Texture) => new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false, depthTest: false });
      const base = new THREE.Mesh(geo, mat(this.fretTex[lane][0]));
      base.position.set(rawLaneX(lane), 0.04, 0);
      // Zwrócony do kamery (bez skrętu w bok): grafika jest już narysowana w perspektywie z góry.
      base.lookAt(rawLaneX(lane), this.camera.position.y, this.camera.position.z);
      base.renderOrder = 3;
      this.scene.add(base);
      this.fretBase.push(base);
      this.laneObjs.push({ obj: base, lane });
      const hitMat = mat(this.fretTex[lane][2]);
      // Rozbłysk w kolorze Ultra gracza: jasność z grafiki, barwa z `hitTint` (siła 0 = grafika bez zmian).
      hitMat.onBeforeCompile = (sh) => {
        Object.assign(sh.uniforms, this.hitTint);
        sh.fragmentShader = `uniform vec3 hitColor;\nuniform float hitMix;\n${sh.fragmentShader}`.replace(
          '#include <map_fragment>',
          `#include <map_fragment>
          { float top = max(diffuseColor.r, max(diffuseColor.g, diffuseColor.b));
            float low = min(diffuseColor.r, min(diffuseColor.g, diffuseColor.b));
            diffuseColor.rgb = mix(diffuseColor.rgb, mix(hitColor * top * 1.3, vec3(top), smoothstep(0.35, 0.9, low / max(top, 0.001))), hitMix); }`,
        );
      };
      const hit = new THREE.Mesh(geo, hitMat);
      hit.position.copy(base.position);
      hit.quaternion.copy(base.quaternion);
      hit.renderOrder = 3.1;
      hit.visible = false;
      this.scene.add(hit);
      this.fretHit.push(hit);
      this.laneObjs.push({ obj: hit, lane });
    }
  }

  /** Krążki z grafik: wciśnięcie wciska krążek w tor, trafienie pokazuje rozbłysk z grafiki (rośnie i gaśnie). */
  private updateFretSprites(t: number): void {
    const sprites = !colorblindOn;
    for (const o of this.procFrets) o.visible = !sprites;
    const tinted = this.ultraActive && this.ultraStyle !== ULTRA_DEFAULT;
    this.hitTint.hitMix.value = tinted ? 1 : 0;
    if (tinted) this.hitTint.hitColor.value.setRGB(...ultraBeam(this.ultraStyle, performance.now()), THREE.SRGBColorSpace);
    if (sprites) for (const d of this.pressDiscs) d.visible = false;
    for (let lane = 0; lane < LANES; lane++) {
      const base = this.fretBase[lane];
      const hit = this.fretHit[lane];
      base.visible = sprites;
      if (!sprites) {
        hit.visible = false;
        continue;
      }
      const since = t - this.lastHit[lane];
      const fx = since >= 0 && since < HIT_FX_TIME ? 1 - since / HIT_FX_TIME : 0;
      const pressed = (this.held & (1 << lane)) !== 0;
      const bm = base.material as THREE.MeshBasicMaterial;
      bm.map = this.fretTex[lane][pressed || fx > 0 ? 1 : 0];
      // Wciśnięty krążek „siada” w tor, przy trafieniu podskakuje.
      const dip = pressed ? -0.012 : 0;
      const bounce = fx > 0 ? Math.sin((1 - fx) * Math.PI) * 0.02 : 0;
      base.position.y = 0.04 + dip + bounce;
      base.scale.setScalar(pressed ? 0.96 : 1);
      if (tinted) bm.color.copy(this.hitTint.hitColor.value).lerp(WHITE, 0.7);
      else bm.color.set(this.ultraActive ? 0xd8f8ff : 0xffffff);
      hit.visible = fx > 0;
      if (fx > 0) {
        const hm = hit.material as THREE.MeshBasicMaterial;
        hm.opacity = Math.min(1, fx * 1.6);
        const grow = 1 + (1 - fx) * 0.25;
        hit.scale.set(grow * (this.hitSpin[lane] % 2 ? -1 : 1), grow, 1);
        hit.position.y = base.position.y + 0.01;
      }
    }
  }

  private buildStrikers(): void {
    this.strikeLine = new THREE.Mesh(
      new THREE.PlaneGeometry(HALF * 2 + 0.1, 0.05),
      new THREE.MeshBasicMaterial({ color: 0xffffff }),
    );
    this.strikeLine.rotation.x = -Math.PI / 2;
    this.strikeLine.position.set(0, 0.004, 0);
    this.scene.add(this.strikeLine);

    for (let lane = 0; lane < LANES; lane++) {
      // Cień pod krążkiem (lekko w stronę kamery) i ciemne „gniazdo” w środku: krążek odstaje od toru.
      const shadow = this.shadowMesh(0.62, 0.62, 0.55);
      shadow.position.set(rawLaneX(lane), 0.0045, 0.03);
      this.scene.add(shadow);
      this.laneObjs.push({ obj: shadow, lane });
      const socket = new THREE.Mesh(new THREE.CircleGeometry(0.155, 40), new THREE.MeshBasicMaterial({ color: 0x05030c, transparent: true, opacity: 0.55 }));
      socket.rotation.x = -Math.PI / 2;
      socket.position.set(rawLaneX(lane), 0.0048, 0);
      this.scene.add(socket);
      this.procFrets.push(socket);
      this.laneObjs.push({ obj: socket, lane });

      // Obręcz wypukła: jasna w połowie szerokości, ciemniejsza przy brzegach, jaśniejsza od strony światła (dalszej).
      const ringGeo = new THREE.RingGeometry(0.15, 0.22, 48, 6);
      shadeRing(ringGeo, 0.15, 0.22);
      const ring = new THREE.Mesh(ringGeo, new THREE.MeshBasicMaterial({ color: LANE_COLORS[lane], vertexColors: true }));
      ring.rotation.x = -Math.PI / 2;
      ring.position.set(rawLaneX(lane), 0.006, 0);
      this.scene.add(ring);
      this.strikers.push(ring);
      this.laneObjs.push({ obj: ring, lane });
      this.procFrets.push(ring);

      const discGeo = new THREE.CircleGeometry(0.15, 40, 0, Math.PI * 2);
      shadeDisc(discGeo, 0.15);
      const disc = new THREE.Mesh(
        discGeo,
        new THREE.MeshBasicMaterial({ color: LANE_COLORS[lane] }),
      );
      disc.rotation.x = -Math.PI / 2;
      disc.position.set(rawLaneX(lane), 0.005, 0);
      (disc.material as THREE.MeshBasicMaterial).vertexColors = true;
      disc.visible = false;
      this.scene.add(disc);
      this.pressDiscs.push(disc);
      this.laneObjs.push({ obj: disc, lane });
    }
  }

  private buildPools(): void {
    const noteGeo = new THREE.BoxGeometry(0.36, 0.08, 0.16, 6, 1, 3);
    shadeBox(noteGeo, 0.36, 0.16);
    for (let i = 0; i < NOTE_POOL; i++) {
      const mesh = new THREE.Mesh(noteGeo, new THREE.MeshBasicMaterial({ transparent: true, vertexColors: true }));
      mesh.visible = false;
      mesh.renderOrder = 2;
      this.scene.add(mesh);
      this.notePool.push(mesh);
      // Miękki cień nuty na torze.
      const sh = this.shadowMesh(0.56, 0.34, 0.5);
      sh.visible = false;
      sh.renderOrder = 1.5;
      this.scene.add(sh);
      this.noteShadows.push(sh);
    }
    // Ogony: płaski prostokąt 1×1 skalowany do szerokości i długości.
    const tailGeo = new THREE.PlaneGeometry(1, 1, 8, 1);
    tailGeo.rotateX(-Math.PI / 2);
    // Ogon zaokrąglony w przekroju: jasny środek, ciemniejsze brzegi.
    shadeAcross(tailGeo);
    for (let i = 0; i < TAIL_POOL; i++) {
      const mesh = new THREE.Mesh(tailGeo, new THREE.MeshBasicMaterial({ transparent: true, vertexColors: true }));
      mesh.visible = false;
      mesh.renderOrder = 1;
      this.scene.add(mesh);
      this.tailPool.push(mesh);
    }
    for (let i = 0; i < BEAT_POOL; i++) {
      this.beatPool.push(beatLine(this.scene));
    }
  }
}

// --- Cieniowanie w kolorach wierzchołków (styl gładki: wypukłość bez oświetlenia sceny) ---

function setColors(geo: THREE.BufferGeometry, shade: (x: number, y: number, z: number, i: number) => number): void {
  const pos = geo.getAttribute('position');
  const colors = new Float32Array(pos.count * 3);
  for (let i = 0; i < pos.count; i++) {
    const v = shade(pos.getX(i), pos.getY(i), pos.getZ(i), i);
    colors[i * 3] = colors[i * 3 + 1] = colors[i * 3 + 2] = v;
  }
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
}

/** Obręcz krążka (geometria w płaszczyźnie XY, potem obrócona): wypukła, światło od strony toru (y+). */
function shadeRing(geo: THREE.BufferGeometry, inner: number, outer: number): void {
  setColors(geo, (x, y) => {
    const r = Math.hypot(x, y);
    const t = (r - inner) / (outer - inner);
    const bulge = Math.sin(Math.PI * Math.min(1, Math.max(0, t)));
    const light = 0.5 + 0.5 * (y / r);
    return 0.5 + 0.45 * bulge + 0.12 * light * bulge;
  });
}

/** Wypełnienie krążka: jaśniejszy środek. */
function shadeDisc(geo: THREE.BufferGeometry, radius: number): void {
  setColors(geo, (x, y) => 1.15 - 0.45 * (Math.hypot(x, y) / radius));
}

/** Nuta (prostopadłościan): jasna góra z łagodnym spadkiem ku brzegom, ciemniejszy przód i boki. */
function shadeBox(geo: THREE.BufferGeometry, w: number, d: number): void {
  const normal = geo.getAttribute('normal');
  setColors(geo, (x, _y, z, i) => {
    const ny = normal.getY(i);
    const nz = normal.getZ(i);
    if (ny > 0.5) {
      const edge = Math.max(Math.abs(x) / (w / 2), Math.abs(z) / (d / 2));
      return 1.1 - 0.35 * edge * edge;
    }
    if (ny < -0.5) return 0.35;
    if (nz > 0.5) return 0.62;
    return 0.72;
  });
}

/** Ogon: jasny środek, ciemniejsze brzegi w poprzek (x od −0,5 do 0,5). */
function shadeAcross(geo: THREE.BufferGeometry): void {
  setColors(geo, (x) => 1.1 - 0.5 * (2 * Math.abs(x)) ** 2);
}

/** Prostokąt z półokrągłymi końcami w płaszczyźnie XY: szerokość `w`, od y = `from` do y = `from + len`. */
function pillGeometry(w: number, len: number, from = 0): THREE.ShapeGeometry {
  const r = Math.min(w / 2, len / 2);
  const x0 = -w / 2;
  const x1 = w / 2;
  const y0 = from;
  const y1 = from + len;
  const sh = new THREE.Shape();
  sh.moveTo(x0, y0 + r);
  sh.lineTo(x0, y1 - r);
  sh.absarc(0, y1 - r, r, Math.PI, 0, true);
  sh.lineTo(x1, y0 + r);
  sh.absarc(0, y0 + r, r, 0, Math.PI, true);
  return new THREE.ShapeGeometry(sh, 8);
}
