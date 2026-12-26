// Czcionki (styl mieszany): Exo 2 do menu i HUD, VT323 do drobnych napisów.
import type { TKey } from './i18n';
import { desktopBridge, fetchSinger } from './library/server';
import { allGamepads, desktopPads, desktopRaw, startDesktopPads } from './input/desktopPads';
import { deviceIcon, strumIcon } from './ui/playIcons';
import failIconUrl from '../assets/ui/fail.webp';
import '@fontsource/exo-2/latin-400.css';
import '@fontsource/exo-2/latin-ext-400.css';
import '@fontsource/exo-2/latin-700.css';
import '@fontsource/exo-2/latin-ext-700.css';
import '@fontsource/vt323/latin-400.css';
import '@fontsource/vt323/latin-ext-400.css';
// Jersey 10: liczby i napisy w HUD (wybór autora z podglądu 2026-12-09).
import '@fontsource/jersey-10/latin-400.css';
// New Rocker (OFL-1.1, wybór autora 2026-12-09): menu i tytuł utworu na ekranie wyników.
import '@fontsource/new-rocker/latin-400.css';
import '@fontsource/new-rocker/latin-ext-400.css';
import '@fontsource/jersey-10/latin-ext-400.css';
import './style.css';
import './neon.css';
import { setHudStyle } from './hudStyles';
import { loadGems } from './scene/gemAssets';
import { FreeCamera } from './scene/freeCamera';
import { bendLens } from './scene/venueCamera';
import { bendFor } from './render/viewport';
import { Underground } from './scene/underground';
import { warmUp } from './scene/warmUp';
import { musicStarted, vocalAt, type Singer } from './scene/vocalCue';
import { cast } from './scene/performer';
import venueUrl from '../assets/ui/venue.webp';
import * as THREE from 'three';
import { PixelRenderer } from './render/pixelRenderer';
import { Limiter, Refresh, SceneScale, scenePace } from './render/pace';
import { chooseLevel, lower, PRESETS, SongFlow, type Level } from './render/quality';
import { FpsCounter } from './ui/fpsCounter';
import { SafeAreaOverlay } from './render/safeAreaOverlay';
import { ClubStage } from './scene/club';
import { SongVideo } from './scene/songVideo';
import { Stage } from './scene/stage';
import { Highway, setColorblind } from './scene/highway';
import { UiLayer } from './ui/uiLayer';
import { DebugPanel } from './ui/debugPanel';
import { Hud } from './ui/hud';
import { AudioEngine } from './audio/audioEngine';
import { LEAD_IN, SongPlayer, type Stem } from './audio/songPlayer';
import { METRONOME_BPM } from './audio/metronome';
import { FRET_ACTIONS, GAME_ACTIONS, InputManager, keyLabel, padLabel, type GameAction, type InputEvent, type InputSlot, type NavAction } from './input/input';
import { Judge, NoteState, type JudgeEvent } from './game/judge';
import { CrowdMeter } from './game/crowdMeter';
import { baseMultiplier, BeatClock, rankFor, SOLO_BONUS_PER_NOTE, starsFor, teamUltraFactor, ULTRA_FACTOR, ULTRA_MIN_TO_ACTIVATE } from './game/scoring';
import { claimMissHint } from './game/firstMiss';
import { addScore, addTeamScore, bestScore, loadScores, loadTeams, saveScores, saveTeams, scoreKey, tableOf } from './game/highScores';
import { guitarOf, idsOf, isGuitarId, looksLikeGuitar } from './input/knownGuitars';
import { hidRaw, startHidGuitars } from './input/hidGuitars';
import { controlName, guitarProfileName, MAX_CONTROL_PROFILES, newControlProfile } from './input/controlProfiles';
import { deviceOf, emptyUse, profileDevice, type PlayDevice } from './game/playStyle';
import { CALIBRATION_TAPS, calibrationMs } from './game/calibration';
import { activeControls, applyDisplay, backgroundHere, displayOf, isClub, loadSettings, saveSettings as store, useLevel, type Settings } from './settings';
import { lowerBound, type Chart } from './game/chart';
import { AnalysisRecorder, calibSuggestion } from './game/analysis';
import { PRACTICE_RATES, PRACTICE_STEPS, moveRange, nextPracticeRate, rangeHere, stepRate, practiceAudioSpan, practiceChart, practiceSections, sectionStats, weakestSection, type PracticeRange, type PracticeSection } from './game/practice';
import { practiceStems } from './audio/practiceAudio';
import { evenGain, loudness } from './audio/loudness';
import { stemVolume } from './audio/stemMix';
import { InputViewer } from './ui/inputViewer';
import { Unison, UNISON_GAIN } from './game/unison';
import { BAND_COLORS, BAND_LOGOS, BAND_NAME_MAX, bandSvg, cleanBand, type Band } from './bandLogo';
import { BUS_AT, busSvg, busTier } from './ui/busArt';
import { RoomBoard, RoomScreen, type Room, type RoomPlayer, type RoomRow } from './ui/roomScreen';
import type { SongFilter } from './library/songFilter';
import { goalDone, goalsFor, hashOf, type Goal } from './game/goals';
import { LESSON_PASS, LESSON_TEMPOS, lessonEntry, LESSONS } from './game/lessons';
import { moveItem, nextSetlistName, pickRandom, RANDOM_COUNTS, SETLIST_BREAKS, SETLIST_MAX, setlistKey, type SavedSetlistInfo, type SetlistItemInfo, type SetlistRef, type SetlistResult, type SetlistRun } from './game/setlist';
import { SetlistBrowserScreen, TextPromptScreen, type SetlistTab } from './ui/setlistScreens';
import { CampaignScreen } from './ui/campaignScreen';
import { face, playerCardHtml, playerChip, type PlayerCard } from './ui/playerCard';
import { ShopScreen } from './ui/shopScreen';
import { cssHex, rollWorn, type UltraLook, type Worn } from './game/shopLook';
import { isRandom, RANDOM_KINDS } from '../server/shop.mjs';
import { CampaignStoryScreen } from './ui/campaignStoryScreen';
import { festSongs, TOUR_RULES, type TourRule, buildTour, MIN_SONGS, newSeed, pickUnused, repairTour, STAGE_STARS, stageStars, rerollChoices, tourShape, CHARITY_FAME, eventKind, harderLevel, quickPay, BLUE_ACCURACY, type TourCandidate } from './game/campaign';
import { gigMods, pickEventSong, pickFinaleSong } from './game/campaignGigs';
import { CAMPAIGN_NAMES } from './game/campaignContent';
import { tourVenue } from './game/campaignStory';
import type { WeakSpots, CampaignGig, CampaignSongRef, CampaignSongState, CampaignStageEvent, CampaignState } from './profiles';
import { INSTRUMENTS, type Difficulty, type Instrument } from './formats/model';
import { SetlistSummaryScreen, type SetlistMpPlayer } from './ui/setlistSummary';
import { progressDiff, progressOf, type Progress, type ScoreFeats } from '../server/progress.mjs';
import { DIFFICULTIES } from './formats/model';
import { PlayTimer, type PlayStart } from './game/playTime';
import { ghostLean, ghostOptions, ghostScoreAt, pickGhost, tableStrum, TimelineRecorder, type Ghost, type GhostChoice } from './game/ghost';
import { cleanRuleset, RULES, rulesetOf, RULESETS, withRuleset, type RulesetId } from './game/ruleset';
import type { RecentScore } from './ui/screens';
import { dbGet, dbPut } from './library/db';
import { MAX_LOG, readLog, type LoggedInput } from './game/inputLog';
import { Playback, replay, Run } from './game/run';
import { activeMods, KIND_MODS, MOD_FLAGS, modChart, stepTempo as nextTempo, toggleMod, modsKey, modsOfKey, modsSummary, PRECISION_SCALE, tempoOf, type ModFlag, type Mods } from './game/modifiers';
import { audioUnsupported, chartFor, decoding, partLabel, partStem, prepareEntry, releaseEntry, type LibraryEntry, type Part } from './library/entry';
import { Library } from './library/library';
import { fetchBuiltInFiles, readDrop } from './library/drop';
import { memoryFiles, type ScanFile } from './library/scan';
import { SongSelect } from './ui/songSelect';
import { FilterScreen } from './ui/filterScreen';
import { ShowScreen } from './ui/showScreen';
import { propose, SHOW_COUNTS, type ShowSong } from './game/show';
import { decadeOf, filterCount, genreOf, matchesFilter } from './library/songFilter';
import { gigAfter, ProfileClient } from './profiles';
import { Karaoke } from './ui/karaoke';
import { LIVE_CLIENT, LiveFeed } from './live';
import { ProfileScreen, type ProfileMode } from './ui/profileScreen';
import { HowToScreen } from './ui/howToScreen';
import { isPlayerSong } from './ui/songSelect';
import { iconize } from './ui/buttonIcons';
import { setUltraColor } from './ui/ultraStar';
import { nickHtml, CreditsScreen, esc, formatScore, HighScoresScreen, playIconsHtml, starsHtml, ListMenu, MainMenu, ResultsScreen, type MenuItem, type Nav, type ResultData, type Screen } from './ui/screens';
import { fullscreenIcon, ghostIcon, macCmdGlyph, macCtrlGlyph, muteIcon, volumeIcon } from './ui/icons';
import { fullscreenSupported, isFullscreen, onFullscreenChange, toggleFullscreen } from './fullscreen';
import { type ControlProfile } from './input/controlProfiles';
import { choiceKey, PrefsManager, type ControlChoice } from './playerPrefs';
import { laneLayout, type LaneLayout } from './render/laneLayout';
import { LaneHud, LaneLayer } from './ui/laneHud';
import { LobbyScreen, type LobbyCampaign, type LobbyMemory, type LobbyPlayer, type MpMode } from './ui/lobby';
import { MpResultsScreen, type MpResultRow } from './ui/mpResults';
import { ControlsScreen, SettingsScreen } from './ui/settingsScreen';
import { BenchmarkScreen } from './ui/benchmarkScreen';
import { FrameLog, saveFrames, type FrameReport } from './render/frameLog';
import { testEntry, testScript } from './game/testSong';
import { MenuAudio, type Sfx } from './audio/menuAudio';
import { currentDevice, fullscreenKey, language, padIsGuitar, setDevice, setGuitarPad, setLanguage, t, type Device, type Key } from './i18n';
import { stripIcons } from './ui/buttonIcons';

const canvas = document.querySelector<HTMLCanvasElement>('#game')!;
const app = document.querySelector<HTMLDivElement>('#app')!;

const pixels = new PixelRenderer(canvas);
const stage = new Stage();
/** Scena KLUB z grafik autora (0.4, test); grafiki ładuje przy pierwszym użyciu. */
const club = new ClubStage();
const songVideo = new SongVideo();
const highway = new Highway();
const overlay = new SafeAreaOverlay();
// Tło ekranów menu i przyciemnienie pauzy na cały ekran (także pasy poza 16:9), pod warstwą interfejsu.
const screenDim = document.createElement('div');
screenDim.className = 'screen-dim';
app.appendChild(screenDim);
/** Kursor chowamy w grze; ruch myszą pokazuje go na chwilę. */
let lastMouseMove = 0;
/**
 * Kursor (0.4.50, autor 2026-12-18): znika przy sterowaniu klawiaturą, padem albo gitarą (wszędzie, nie tylko w grze),
 * wraca od razu przy ruchu, kliknięciu albo kółku myszy. W grze dodatkowo chowa się po 1,5 s bez ruchu myszą.
 */
let lastKeyInput = 0;
let mouseX = -1;
let mouseY = -1;
function mouseTouched(e: Event): void {
  // Chrome wysyła sztuczny mousemove po przerysowaniu pod kursorem (w tym samym miejscu): ten nie przywraca kursora.
  if (e.type === 'mousemove') {
    const m = e as MouseEvent;
    if (m.clientX === mouseX && m.clientY === mouseY) return;
    mouseX = m.clientX;
    mouseY = m.clientY;
  }
  lastMouseMove = performance.now();
  document.body.classList.remove('hide-cursor');
}
for (const ev of ['mousemove', 'mousedown', 'wheel'] as const) window.addEventListener(ev, mouseTouched, { passive: true, capture: true });
window.addEventListener(
  'keydown',
  () => {
    lastKeyInput = performance.now();
    document.body.classList.add('hide-cursor');
  },
  { capture: true, passive: true },
);
// HUD torów gry wieloosobowej pod ekranami menu (warstwa na cały ekran: tory wychodzą poza 16:9).
const laneLayer = new LaneLayer(app);
laneLayer.visible = false;
const ui = new UiLayer(app);
const hud = new Hud(ui.root);
const debug = new DebugPanel(ui.root);
const fpsCounter = new FpsCounter(document.body);
const inputViewer = new InputViewer(document.body);
/** Płynność (0.5.70): odświeżanie monitora i ostrość sceny dobierana do czasu karty. */
const refresh = new Refresh();
const sceneScale = new SceneScale();
const limiter = new Limiter();

const settings = loadSettings();
// Aplikacja: obraz na tym komputerze ustawia też launcher (0.5.71).
{
  const saved = desktopBridge()?.getDisplay?.() ?? {};
  settings.scene = desktopBridge()?.getScene?.() ?? settings.scene;
  // Zapis sprzed 0.5.72 nie ma jakości: kto wybrał obraz albo nuty 2D, zostaje przy swoim.
  if (desktopBridge()?.getDisplay && saved.quality === undefined && settings.quality === 'auto' && (saved.models3D === false || settings.scene === 'still')) saved.quality = 'own';
  applyDisplay(settings, saved);
}
let displaySent = '';
function saveSettings(s: Settings): void {
  store(s);
  const display = displayOf(s), text = JSON.stringify(display);
  if (text !== displaySent) void desktopBridge()?.setDisplay?.(display);
  displaySent = text;
}
saveSettings(settings);
highway.setModels(settings.models3D, pixels.gl);
// Kto gra bieżący utwór solo (okienko „Kto gra?” przed każdą grą); null = profil główny / bez profili.
let playerId: string | null = null;
/** Gracz solo: wybrany w „Kto gra?”, inaczej profil główny; null = bez profili (przeglądarka). */
function soloPlayer(): string | null {
  return (playerId && profiles.session(playerId) ? playerId : profiles.sessions[0]?.profile.id) ?? null;
}
/** Właściciel ustawień gry solo (profil gracza albo przeglądarka). */
const soloOwner = () => prefs.owner(soloPlayer());
/** Ulubione utwory należą do profilu domyślnego na urządzeniu (autor 2026-12-11), bez zalogowanych do przeglądarki. */
const favoritesOwner = () => prefs.owner(profiles.sessions[0]?.profile.id ?? null);
/** Profil sterowania używany teraz (wybierany przed grą w okienku „Kto gra?”; 0.2.14: z profilu gracza). */
let campRun: CampRun | null = null;
/**
 * Sterowanie wybrane w „Kto gra?” obowiązuje przez cały utwór i wszystkie powtórki (autor 2026-12-25): pauza obsłużona
 * klawiaturą, zmiana w menu ani odświeżenie profilu z serwera nie zamienia gitary na klawiaturę.
 */
let songChoice: { player: string | null; key: string } | null = null;
const controls = () => {
  if (campRun) return campRun.choice.cp;
  const who = soloPlayer();
  const kept = songChoice?.player === who ? prefs.choicesFor(who).find((c) => choiceKey(c) === songChoice!.key) : undefined;
  return (kept ?? prefs.lastChoice(who)).cp;
};
// Wyciszenie (F8) działa do przeładowania strony; głośność na stałe jest w ustawieniach.
settings.muted = false;
setLanguage(settings.language);
setColorblind(settings.colorblind);
// Na ekranie pionowym (telefon) gra byłaby malutka: prosimy o obrócenie.
const rotateHint = document.createElement('div');
rotateHint.className = 'rotate-hint';
app.appendChild(rotateHint);
const audio = new AudioEngine();
const menuAudio = new MenuAudio(audio.ctx, audio.master);
const input = new InputManager(activeControls(settings).bindings);
// Gitary Xbox One z aplikacji na komputer (GameInput, autor 2026-12-13).
startDesktopPads();
startHidGuitars();
// Wyniki: bez serwera lokalnie w przeglądarce, z serwerem wyniki zalogowanego profilu (etap 10).
let scores = loadScores();
/** Wyniki drużyn z kooperacji bez serwera (z serwerem są wspólne na serwerze). */
const teams = loadTeams();
const profiles = new ProfileClient();
/** Ustawienia graczy z bazy (0.2.14): sterowanie, prędkość nut, daltoniści, automatyczne Ultra, kalibracja. */
const prefs = new PrefsManager(settings, profiles, () => saveSettings(settings));
const darkScene = new THREE.Scene();
darkScene.background = new THREE.Color(0x0b0a1a);
let underground: Underground | undefined;
let inspection: FreeCamera | undefined;
let captured = false;
let selectedArtist=1;
const stageTools=document.createElement('aside');
stageTools.id='stage-tools';
stageTools.hidden=true;

function controlArtist(code:string){
  if(code==='KeyH'){stageTools.hidden=!stageTools.hidden;return;}
  if(/^Digit[1-5]$/.test(code)) selectedArtist=Number(code.slice(-1))-1;
  else if(code==='ArrowUp'||code==='ArrowDown')
    selectedArtist=(selectedArtist+(code==='ArrowUp'?-1:1)+cast.length)%cast.length;
  else underground?.performers[cast[selectedArtist]]?.control(code);
}

function showStageTools(stage:Underground){
  if(stageTools.hidden) return;
  const pl=language()==='pl';
  const names=pl?['Basistka','Wokalista','Wokalistka','Perkusista','Gitarzysta']
    :['Bass','Vocals L','Vocals R','Drums','Guitar'];
  const labels=pl?{play:'Gra',sing:'Śpiew',dance:'Taniec',wait:'Czekanie',wave:'Pożegnanie'}:{play:'Play',sing:'Sing',dance:'Dance',wait:'Idle',wave:'Wave'};
  const info=stage.performers[cast[selectedArtist]]?.status;
  const mode=info?.paused?'Ⅱ':info?.manual?'↻':'AUTO';
  const line=info ? labels[info.kind]+' '+info.index+'/'+info.count+'   ·   '+info.time.toFixed(2)+' / '+info.duration.toFixed(1)+' s   '+mode
    : stage.assetsReady ? (pl?'Brak modelu':'No model') : '…';
  const text=(selectedArtist+1)+'   '+names[selectedArtist]+'   ↑ ↓\n'+line+'\n'+
    (pl?'← →  animacja    P  pauza    .  klatka\nHome  od początku    R  auto    H  ukryj':
        '← →  clip    P  pause    .  step\nHome  restart    R  auto    H  hide');
  if(stageTools.textContent!==text) stageTools.textContent=text;
}

function closeInspection(): void {
  if (!inspection) return;
  inspection = undefined;
  stageTools.remove();
  if(underground) for(const deck of Object.values(underground.performers)) deck.reset();
  captured = false;
  if (document.pointerLockElement === canvas) document.exitPointerLock();
  document.body.classList.remove('inspecting-stage', 'hide-cursor');
  lastMouseMove = performance.now();
  syncMenuMusic();
}

function lockCamera(): void {
  // Dragging still works when the browser denies pointer lock.
  void canvas.requestPointerLock?.()?.catch(() => {});
}

document.addEventListener('pointerlockchange', () => {
  if (document.pointerLockElement === canvas) {
    if (inspection) captured = true;
    else document.exitPointerLock();
  } else captured = false; // Screen capture and focus changes also release pointer lock.
});
window.addEventListener('blur', () => inspection?.keys.clear());
window.addEventListener('keyup', e => {
  // A browser can consume Escape keydown when releasing pointer lock.
  if (inspection && e.code === 'Escape') closeInspection();
  else inspection?.keys.delete(e.code);
}, true);
window.addEventListener('mousemove', e => {
  if (!inspection) return;
  if (captured || e.buttons & 1) inspection.look(e.movementX, e.movementY);
}, true);
canvas.addEventListener('mousedown', () => {
  if (inspection && !captured) lockCamera();
});
const blackScene = new THREE.Scene();
blackScene.background = new THREE.Color(0);
const house = new THREE.Scene();
const panorama = new THREE.TextureLoader().load(venueUrl);
panorama.colorSpace = THREE.SRGBColorSpace;
house.background = panorama;
/** Koncert ze zwykłej kamery; na szerokim ekranie obraz jest po drodze zaginany, żeby nie rozciągał brzegów. */
/** Poprzednia klatka pokazała obraz sceny jeszcze raz (HALF SCENE, 0.6.24). */
let keptScene = false;
let sceneAt = 0;
const wholeView = new THREE.Matrix4();
function renderConcert(gl: THREE.WebGLRenderer, stage: Underground) {
  const { camera } = stage, { strip } = pixels;
  if (strip) {
    // Sam pas obrazu: kamera ma już przesunięcie i zagięcie ujęcia, więc zwężamy gotową macierz.
    const p = camera.projectionMatrix, e = p.elements, k = strip[2] / strip[1], mid = (2 * strip[0] + strip[1]) / strip[2] - 1;
    wholeView.copy(p);
    for (let i = 0; i < 16; i += 4) e[i] = k * (e[i]! - mid * e[i + 3]!);
    camera.projectionMatrixInverse.copy(p).invert();
    // Od drugiego pasa nic się nie ruszyło, więc położenia rzeczy zostają z pierwszego.
    stage.scene.matrixWorldAutoUpdate = strip[0] === 0;
    gl.render(stage.scene, camera);
    stage.scene.matrixWorldAutoUpdate = true;
    p.copy(wholeView);
    camera.projectionMatrixInverse.copy(p).invert();
  } else gl.render(stage.scene, camera);
  pixels.lens = stage.lens;
  stage.curve = settings.curve;
}
function renderHouse(gl: THREE.WebGLRenderer) {
  const {renderW, renderH} = pixels.viewport;
  const ratio = renderW/renderH / (32/9);
  panorama.repeat.set(Math.min(1,ratio),Math.min(1,1/ratio));
  panorama.offset.set((1-panorama.repeat.x)/2,(1-panorama.repeat.y)/2);
  gl.render(house,stage.camera);
}

// Bieżący utwór. Zaczynamy od metronomu; biblioteka (wbudowane, zapisane, folder) dochodzi w tle.
const library = new Library();
// Pliki serwera, których nie da się grać, trafiają do dziennika administratora (autor 2026-12-10).
library.onServerIssues = (issues) => profiles.reportLibraryIssues(issues);
library.onServerIndex = (songs) => profiles.saveLibraryIndex(songs);
/** Metronom (utwór testowy i kalibracja); na liście jest na końcu, więc szukamy go po pochodzeniu. */
const metronomeOf = (): LibraryEntry => library.entries.find((e) => e.origin === 'metronome') ?? library.entries[0];
let currentEntry: LibraryEntry = metronomeOf();
let part: Part = currentEntry.parts[0];
let player = new SongPlayer(audio, []);
let chart: Chart = chartFor(currentEntry, part);
let judge = newJudge(chart);
/** Przebieg gry każdego sędziego: stała siatka klatek i zapis naciśnięć (`run.ts`). */
const runs = new WeakMap<Judge, Run>();
function runOf(j: Judge): Run {
  let r = runs.get(j);
  if (!r) runs.set(j, (r = new Run(j)));
  return r;
}
highway.setChart(chart, judge.noteState, judge.tailState);
/** Wynik bazowy bieżącej partii (do gwiazdek) i czy pokazano już podsumowanie. */
let baseScore = judge.baseScore();
let resultShown = false;
/** Czas utworu, po którym pokażemy wyniki (chwilę po ostatniej nucie). */
let resultAt: number | null = null;
/** Czy w tym podejściu grał autoplay (wtedy wyniku nie zapisujemy). */
let autoplayUsed = false;
/** Tryb ćwiczeń (autor 2026-12-11): fragment, tempo, pętla; null = zwykła gra. Wyniki się nie zapisują. */
let practice: (PracticeRange & { label: string; step: number }) | null = null;
/** Oglądana powtórka (0.6.18); null = zwykła gra. */
let watching: { log: LoggedInput[]; mods: string; nick: string; play: Playback | null; back: { stack: Screen[]; mode: Mode; shown: boolean; failed: number | null } } | null = null;
/** Ostatnia zagrana gra solo, do OBEJRZYJ na wynikach. */
let lastPlay: SavedPlay | null = null;
/**
 * Pasek publiczności solo (autor 2026-12-17, 0.4.1) i czy gracz może przegrać (wiersz PRZEGRANA w „Kto gra?”,
 * zapisany w profilu gracza; w grze wieloosobowej wybór w lobby dla całej gry). W ćwiczeniach nie ma przegranej.
 */
const meter = new CrowdMeter();
/** Analiza gry solo (autor 2026-12-17, 0.4.24). */
const analysis = new AnalysisRecorder();
let failOn = true;
/** Czas utworu, w którym gracz (albo cały zespół) przegrał; null = gra trwa. */
let failedAt: number | null = null;
function canFail(): boolean {
  if (practice || lesson || autoplay || autoplayUsed) return false;
  return mp ? mp.memory.fail !== false : failOn;
}

/** Modyfikatory gry solo (z profilu gracza, ustawiane w `restartSong`; Wszystko strumem tylko ze strumem). */
let soloMods: Mods = {};
// --- Pojedynek z duchem (autor 2026-12-17, 0.4.27, plan 0.5 krok 4) ---
/** Id podłączonej gitary, gdy wszystkie podłączone pady to gitary (ikonka przy profilu sterowania); inaczej ''. */
function onlyGuitarPad(): string {
  const pads = allGamepads().filter((g): g is Gamepad => !!g && g.connected);
  return pads.length && pads.every((g) => isGuitarId(g.id)) ? pads[0]!.id : '';
}
/** Przebieg wyniku tej gry (solo), zapisywany przy wyniku. */
const timeline = new TimelineRecorder();
/** Czas faktycznego grania (0.4.55): każde podejście, także przegrane, przerwane i ćwiczenia. */
const playTimer = new PlayTimer((who, r, closing) => profiles.playTime(who.profileId, who.token, r, closing));
/** Rywal wybrany w „Kto gra?” dla partii `key` (tylko solo, bez ćwiczeń). */
let activeGhost: { key: string; ghost: Ghost } | null = null;
const LOCAL_GHOSTS = 'ultrahero.ghosts';
const LOCAL_GHOSTS_MAX = 200;

/** Duchy bez serwera: najlepszy przebieg każdej tabeli partii w tej przeglądarce. */
function localGhosts(): Record<string, Ghost> {
  try {
    const v = JSON.parse(localStorage.getItem(LOCAL_GHOSTS) ?? '{}');
    return v && typeof v === 'object' ? v : {};
  } catch {
    return {};
  }
}
function localGhostList(key: string): Ghost[] {
  return Object.entries(localGhosts())
    .filter(([k]) => k.startsWith(`${key}\n`))
    .map(([, g]) => g);
}
function saveLocalGhost(key: string, g: Ghost): void {
  const all = localGhosts();
  // Od 0.4.29 każdy wynik (jak na serwerze), najnowsze `LOCAL_GHOSTS_MAX`.
  all[`${key}\n${g.table}\n${g.date}`] = g;
  const ids = Object.keys(all).sort((a, b) => all[b]!.date - all[a]!.date);
  for (const old of ids.slice(LOCAL_GHOSTS_MAX)) delete all[old];
  try {
    localStorage.setItem(LOCAL_GHOSTS, JSON.stringify(all));
  } catch {
    /* pełna pamięć: bez ducha */
  }
}
/** Rywal bieżącej gry solo albo null. */
function ghostNow(): Ghost | null {
  if (mp || practice || !activeGhost) return null;
  return activeGhost.key === scoreKey(currentEntry.id, part.instrument, part.difficulty) ? activeGhost.ghost : null;
}
const ghostName = (g: Ghost) => g.nick || t('gh.local');

/** Nagłówek kolumn tabeli wyboru ducha. */
function ghostHead(): string {
  const c = (k: Key, cls: string) => `<span class="${cls}">${esc(t(k))}</span>`;
  return (
    '<span class="ss-sortmark"></span>' +
    c('gh.col.who', 'gh-n') +
    c('gh.col.score', 'gh-s') +
    c('gh.col.rank', 'gh-r') +
    c('gh.col.stars', 'gh-st') +
    c('gh.col.acc', 'gh-a') +
    c('gh.col.combo', 'gh-c') +
    c('gh.col.play', 'gh-d') +
    c('gh.col.date', 'gh-t')
  );
}

/** Wiersz tabeli wyboru ducha: opcja (brak / mój rekord / rekord / konkretny wynik) i jej duch. */
function ghostRow(c: GhostChoice, g: Ghost | null, table: string): string {
  const special = c === 'none' ? t('gh.none') : c === 'mine' ? t('gh.mine') : c === 'top' ? t('gh.topList') : null;
  if (!g) return `<span class="gh-n gh-special">${esc(special ?? t('gh.none'))}</span>`;
  const name = special ? `<b class="gh-special">${esc(special)}</b> ${esc(ghostName(g))}` : esc(ghostName(g));
  const other = tableStrum(g.table) !== tableStrum(table) ? ' gh-other' : '';
  const date = new Date(g.date);
  const when = `${date.toLocaleDateString(language() === 'pl' ? 'pl-PL' : 'en-GB')} ${date.toLocaleTimeString(language() === 'pl' ? 'pl-PL' : 'en-GB', { hour: '2-digit', minute: '2-digit' })}`;
  return (
    `<span class="gh-n">${name}</span>` +
    `<span class="gh-s">${formatScore(g.score)}</span>` +
    `<span class="gh-r${g.rank ? ` rank-${esc(g.rank)}` : ''}">${esc(g.rank ?? '–')}</span>` +
    `<span class="gh-st">${g.stars != null ? starsHtml(g.stars, 5, g.rank === 'S') : '–'}</span>` +
    `<span class="gh-a">${g.accuracy != null ? `${(g.accuracy * 100).toFixed(1)}%` : '–'}</span>` +
    `<span class="gh-c">${g.maxCombo ?? '–'}</span>` +
    `<span class="gh-d${other}">${playIconsHtml(g.device, tableStrum(g.table))}</span>` +
    `<span class="gh-t">${esc(g.date > 1e12 ? when : '–')}</span>`
  );
}
/** Przegrana przez Nagłą śmierć (napis na ekranie PRZEGRANA). */
let suddenFail = false;

function newJudge(c: Chart, m: Mods = {}, rules: RulesetId = 'simple', rate = 1): Judge {
  return new Judge(c.notes, { rules: RULES[rules], rate, ultra: c.ultra, beats: c.beats, solos: c.solos, windowScale: m.precision ? PRECISION_SCALE : 1, allStrum: m.allStrum === true });
}

/** Tempo utworu (modyfikator): solo z profilu gracza, w grze wieloosobowej wybór w lobby dla całej gry. */
function wantedTempo(): number {
  if (testSong || lesson) return 1;
  if (watching) return tempoOf(modsOfKey(watching.mods));
  return roomRun ? 1 : mp ? (mp.memory.tempo ?? 1) : campRun ? tempoOf(gigMods(campRun.gig?.kind)) : tempoOf(prefs.mods(soloOwner()));
}

/**
 * Tabela, w której zagra gracz solo (autor 2026-12-17, 0.4.22): tryb ostatnio wybranego profilu sterowania i jego
 * modyfikatory. Według niej wybór utworu pokazuje najlepszy wynik i rekord, a najlepsze wyniki otwierają się na niej.
 */
function currentTable(): string {
  const owner = soloOwner();
  const strum = !prefs.lastChoice(soloPlayer()).cp.gamepadMode;
  return tableOf({ strum, mods: withRuleset(modsKey(activeMods(prefs.mods(owner), strum)), prefs.rules(owner)) });
}

/** Zestaw zasad tej gry (0.6.7): kampania ma swój na całą trasę, lobby jeden dla wszystkich, solo z ustawień gracza. */
function rulesNow(): RulesetId {
  if (watching) return rulesetOf(watching.mods);
  return roomRun ? roomRun.rules : campRun ? cleanCampRules(campRun.camp.rules) : mp ? cleanRuleset(mp.memory.rules) : prefs.rules(soloOwner());
}
const cleanCampRules = (v: RulesetId | undefined): RulesetId => (v === 'classic' ? 'classic' : 'simple');

/** Zapis naciśnięć do wyniku. */
function inputsOf(j: Judge): string | undefined {
  const { log } = runOf(j);
  if (log.empty) return undefined;
  const text = log.toString();
  return text.length <= MAX_LOG ? text : undefined;
}

/** Klucz modyfikatorów wyniku (tempo = faktyczne tempo odtwarzania). */
function modsOf(L?: Lane): string {
  const m = L ? L.mods : soloMods;
  return withRuleset(modsKey({ ...m, tempo: player.rate }), (L?.judge ?? judge).rules.id);
}

/** Tor jednego gracza w grze wieloosobowej (tor 0 to `highway`, `judge`, `chart` i `part`). */
interface Lane {
  slot: number;
  part: Part;
  chart: Chart;
  judge: Judge;
  highway: Highway;
  hud: LaneHud;
  controls: ControlProfile;
  playerId: string | null;
  /** Czyje ustawienia gry ma tor (prędkość, daltoniści, kalibracja, automatyczne Ultra): profil gracza albo przeglądarka. */
  owner: string | null;
  name: string;
  color: string;
  baseScore: number;
  /** Pasek publiczności gracza (autor 2026-12-17, 0.4.1). */
  meter: CrowdMeter;
  /** Modyfikatory gracza (karta w lobby); tempo jest wspólne (`mp.memory.tempo`). */
  mods: Mods;
  /** Analiza gry gracza (zakładka ANALIZA, zapis na serwerze). */
  analysis: AnalysisRecorder;
  /** Bezbłędna solówka w tym podejściu (osiągnięcie, 0.4.43). */
  soloClean?: boolean;
  /** Suma paska publiczności w czasie (utwór kampanii ze znajomymi). */
  crowdSum?: number;
}
/** Bezbłędna solówka gracza solo w tym podejściu (osiągnięcie, 0.4.43). */
let soloClean = false;
/** Postęp bez serwera przed ostatnim zapisem (dymki osiągnięć, 0.4.43). */
let localProg: Progress | null = null;
/** Gra wieloosobowa (autor 2026-12-10: 2–4 tory, rywalizacja albo kooperacja); null = solo. */
let mp: { mode: MpMode; lanes: Lane[]; memory: LobbyMemory; layout?: LaneLayout } | null = null;
/** Tory graczy 2–4 (tworzone raz, potem używane ponownie). */
const extraHighways: Highway[] = [];
/** Wybór utworu otwarty z WIELU GRACZY: GRAJ prowadzi do lobby. */
let multiMode = false;

let loading: Promise<void> = Promise.resolve();
highway.speed = prefs.noteSpeed(null);

/** start: menu główne przed pierwszym gestem; menu: ekrany bez gry; results: wyniki po utworze. */
type Mode = 'start' | 'menu' | 'play' | 'paused' | 'results' | 'calibrate';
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
/** Bity utworu dla sceny (publiczność, światła) i zapał publiczności 0–1. */
let beatClock = new BeatClock(chart.beats);
let energy = 0.5;
/** Bit sceny poza grą (menu, pauza): 120 BPM z zegara klatek. */
let freeBeat = 0;

function applyDebug(): void {
  overlay.visible = debugOn;
  debug.visible = debugOn;
}

function applyViewport(): void {
  const v = pixels.viewport;
  stage.setAspect(v.renderW, v.renderH);
  highway.setAspect(v.renderW, v.renderH);
  highway.setPixelScale(pixels.smoothScale);
  overlay.setViewport(v);
  ui.setViewport(v);
  debug.setViewport(v);
  layoutLanes();
}

/** Tory obok siebie (ultrawide: pełny rozmiar, wąski ekran: mniejsze), HUD-y nad torami; zmienia się w locie. */
function layoutLanes(): void {
  const v = pixels.viewport;
  if (!mp) {
    highway.place(0.5, prefs.highwayScale(soloOwner()));
    hud.element.style.setProperty('--track-top', `${highway.horizonY() * ui.height}px`);
    return;
  }
  for (const L of mp.lanes) {
    L.highway.setAspect(v.renderW, v.renderH);
    L.highway.setPixelScale(pixels.smoothScale);
  }
  // Szerokość na linii krążków z zapasem; dół toru szerszy od pasa gracza przycina `drawHighways`.
  const w = highway.widthFraction() * 1.1;
  const ys = highway.strikeY();
  // Największy rozmiar z ustawienia SZEROKOŚĆ TORU gracza, jak w grze solo.
  const own = mp.lanes.map((L) => prefs.highwayScale(L.owner));
  const lay = laneLayout(mp.lanes.length, w, ys, Math.max(...own));
  mp.layout = lay;
  mp.lanes.forEach((L, i) => {
    const s = lay.slots[i];
    const scale = Math.min(lay.scale, own[i]);
    L.highway.place(s.center, scale, s.strike);
    L.hud.place(v, s, scale, w, ys);
  });
}

function applyAudioAndStatus(): void {
  if (loudness.on !== settings.evenVolume) {
    loudness.on = settings.evenVolume;
    player.setGain(evenGain(currentEntry.stems));
  }
  audio.setVolume(settings.masterVolume * settings.musicVolume, settings.muted);
  applyMix();
  menuAudio.setSfxVolume(settings.masterVolume * settings.sfxVolume, settings.muted);
  hud.setVolume(settings.masterVolume);
  hud.setStatus(watching ? [t('watch.badge', { nick: watching.nick || t('watch.you') })] : autoplay ? ['AUTOPLAY'] : []);
  muteBadge.textContent = t('hud.muted');
  muteBadge.style.display = settings.muted ? '' : 'none';
  document.body.classList.toggle('muted', settings.muted);
}

/** Znaczek wyciszenia w rogu, widoczny wszędzie (w menu HUD jest schowany). */
const muteBadge = document.createElement('div');
muteBadge.className = 'mute-badge';
muteBadge.style.display = 'none';
ui.root.appendChild(muteBadge);

function toggleMute(): void {
  settings.muted = !settings.muted;
  mainMenu.el.querySelector('[data-shortcut="mute"]')?.setAttribute('aria-pressed', String(settings.muted));
  applyAudioAndStatus();
}

/** Chwilowy wskaźnik głośności po globalnym klawiszu (autor 2026-12-10). */
const volumeBadge = document.createElement('div');
volumeBadge.className = 'volume-badge';
ui.root.appendChild(volumeBadge);
let volumeBadgeTimer = 0;
function showVolumeBadge(): void {
  const pct = Math.round(settings.masterVolume * 100);
  volumeBadge.innerHTML = `${volumeIcon}<span class="vb-bar"><span style="width:${pct}%"></span></span><span>${pct}%</span>`;
  volumeBadge.classList.add('on');
  clearTimeout(volumeBadgeTimer);
  volumeBadgeTimer = window.setTimeout(() => volumeBadge.classList.remove('on'), 1200);
}

/** Klawisz używany teraz przez grę (w czasie gry): taki zostaje dla gracza, nie zmienia głośności. */
function gameUsesKey(code: string): boolean {
  const lists = mp
    ? mp.memory.players.flatMap((p, i) => (p.device === 'keyboard' ? [mp!.lanes[i].controls.bindings.keyboard] : []))
    : [controls().bindings.keyboard];
  return lists.some((k) => Object.values(k).some((codes) => codes.includes(code)));
}

/** Globalne klawisze głośności: krok 5%, zwraca kierunek albo 0. */
function volumeStepOf(code: string): number {
  if (settings.volumeUpKeys.includes(code)) return 1;
  if (settings.volumeDownKeys.includes(code)) return -1;
  return 0;
}
function stepVolume(step: number): void {
  setMasterVolume(settings.masterVolume + step * 0.05);
  showVolumeBadge();
  if (mode !== 'play') sfx('move');
}

/** Przypisania wejścia: solo = bieżący profil sterowania, gra wieloosobowa = slot na gracza. */
function applyInput(): void {
  if (!mp) return input.setBindings(controls().bindings, controls().tilt);
  const slots: InputSlot[] = mp.memory.players.map((p, i) => {
    const c = mp!.lanes[i].controls;
    return p.device === 'keyboard'
      ? { keyboard: c.bindings.keyboard, gamepad: null, padIndex: null }
      : { keyboard: null, gamepad: c.bindings.gamepad, padIndex: p.padIndex, tilt: c.tilt };
  });
  input.setSlots(slots);
}

// Podgląd 3D w drugiej karcie dev dostaje wygląd pierwszego toru bez danych profilu.
const previewUltra = import.meta.env.DEV && typeof BroadcastChannel !== 'undefined'
  ? new BroadcastChannel('uh-preview-ultra') : null;
function sendPreviewUltra(): void {
  const active = mp?.lanes[0]?.highway ?? highway;
  previewUltra?.postMessage({ theme: active.ultraColors, sparks: active.sparkPreset, track: active.trackPreset });
}
if (previewUltra) previewUltra.onmessage = ({ data }) => {
  if (data === 'request') sendPreviewUltra();
};

/** Ustawienia gry graczy na torach: solo gracz z „Kto gra?”, w grze wieloosobowej każdy tor swojego gracza. */
function applyPlayerPrefs(): void {
  const lanes = mp ? mp.lanes.map((L) => ({ hw: L.highway, owner: L.owner })) : [{ hw: highway, owner: soloOwner() }];
  for (const { hw, owner } of lanes) {
    hw.speed = prefs.noteSpeed(owner);
    hw.setModels(settings.models3D, pixels.gl);
    hw.colorblind = prefs.colorblind(owner);
    hw.mirror = prefs.mirror(owner);
    hw.setLook(wornBy(owner));
    hw.setView(prefs.trackAngle(owner), prefs.trackLength(owner));
  }
  if (previewUltra) sendPreviewUltra();
  for (const L of mp?.lanes ?? []) L.hud.setUltraColors(cssHex(L.highway.ultraColors.light), cssHex(L.highway.ultraColors.fill));
  setColorblind(prefs.colorblind(lanes[0].owner));
  // Pasek Ultra w kolorze gracza (sklep, 0.4.70).
  const look = highway.ultraColors;
  // Ten sam kolor mają gwiazdki przy randze S, także na ekranach menu.
  setUltraColor([hud.element, ui.root], cssHex(look.light));
  hud.element.style.setProperty('--ultra-d', cssHex(look.fill));
  setHudStyle(hud.element, wornBy(soloOwner()).hud);
  for (const L of mp?.lanes ?? []) L.hud.setStyle(wornBy(L.owner).hud);
  layoutLanes();
}

/** Kolory Ultra sceny: gracza, który je włączył; gdy ma je kilku naraz, zmieniają się co 2 s. */
function ultraStageLook(): UltraLook {
  const on = mp ? mp.lanes.filter((L) => L.judge.ultraActive) : [];
  return (on[Math.floor(performance.now() / 2000) % (on.length || 1)]?.highway ?? highway).ultraColors;
}

/** Wylosowane rzeczy graczy z założonym „losowym” (losuje `restartSong`). */
const rolled = new Map<string, Worn>();
const lastRolled = new Map<string, Worn>();

/** Założone rzeczy ze sklepu gracza (gość / przeglądarka = zwykły wygląd). */
function wornBy(owner: string | null): Worn {
  const shop = owner ? profiles.session(owner)?.shop : undefined;
  if (!owner || !shop) return {};
  const last = rolled.get(owner) ?? {};
  const out = { ...shop.worn };
  for (const k of RANDOM_KINDS) {
    if (!isRandom(out[k])) continue;
    // Nowe losowanie tylko, gdy `restartSong` je zażądał albo rzecz nie była jeszcze losowana.
    out[k] = last[k] ?? rollWorn(shop.worn, shop, lastRolled.get(owner))[k];
    rolled.set(owner, { ...rolled.get(owner), [k]: out[k] });
  }
  return out;
}

/** Kalibracja toru (ms): gracz na tym urządzeniu. */
/**
 * Czyja kalibracja obowiązuje na torze: solo gracza, w grze wieloosobowej gracza toru albo, przy WSPÓLNEJ
 * KALIBRACJI (autor 2026-12-17, 0.4.25), profilu głównego (bez zalogowanych przeglądarki).
 */
function calibOwnerOf(L?: Lane): string | null {
  if (!L) return soloOwner();
  return settings.sharedCalib ? prefs.owner(profiles.sessions[0]?.profile.id ?? null) : L.owner;
}
function calibrationOf(L?: Lane): number {
  return prefs.calibration(calibOwnerOf(L));
}
/** Kalibracja w sekundach utworu: opóźnienie sprzętu jest stałe, więc przy szybszym tempie to więcej utworu (0.6.4). */
const calibLag = (L?: Lane): number => (calibrationOf(L) / 1000) * player.rate;

/** Stosuje wszystkie ustawienia (po zmianie w ekranie ustawień) i zapisuje je. */
let appliedLanguage = settings.language;
function applySettings(): void {
  applyPlayerPrefs();
  applyInput();
  if (settings.language !== appliedLanguage) {
    appliedLanguage = settings.language;
    setLanguage(settings.language);
    rotateHint.textContent = t('rotate');
    songSelect.relabel();
    for (const sc of stack) sc.render();
  }
  applyAudioAndStatus();
  layoutLanes();
  saveSettings(settings);
}

function sfx(kind: Sfx): void {
  menuAudio.play(kind);
}

/** Głośność ogólna (suwak i ← → w menu pauzy, wiersz w ustawieniach). */
function setMasterVolume(v: number): void {
  settings.masterVolume = Math.round(Math.max(0, Math.min(1, v)) * 20) / 20;
  if (settings.masterVolume > 0) settings.muted = false;
  saveSettings(settings);
  applyAudioAndStatus();
}
hud.onVolume = setMasterVolume;


/** Sekcje i solówki: nazwa sekcji na chwilę u góry, licznik trafień w solówce. */
let sectionIdx = -1;
function sectionName(raw: string): string {
  const s = raw.replace(/^section\s+/i, '').replace(/_/g, ' ').trim();
  return s.charAt(0).toUpperCase() + s.slice(1);
}
function updateSections(): void {
  if (mode !== 'play') return hud.setSolo(null);
  const now = songTime;
  const sections = chart.sections ?? [];
  let i = sectionIdx;
  while (i + 1 < sections.length && sections[i + 1].time <= now) i++;
  if (i !== sectionIdx) {
    // Po przewinięciu lub restarcie nie pokazujemy zaległych nazw.
    if (i >= 0 && now - sections[i].time < 1) hud.showSection(sectionName(sections[i].name));
    sectionIdx = i;
  }
  const solo = (chart.solos ?? []).find((s) => now >= s.time - 0.5 && now < s.end + 2.5);
  if (!solo) return hud.setSolo(null);
  const from = lowerBound(chart.notes, solo.time - 0.001);
  const to = lowerBound(chart.notes, solo.end);
  const total = to - from;
  if (total === 0) return hud.setSolo(null);
  let hit = 0;
  for (let k = from; k < to; k++) if (judge.noteState[k] === NoteState.Hit) hit++;
  if (now < solo.end) return hud.setSolo(now >= solo.time ? t('solo.live', { hit, total }) : t('solo.live', { hit: 0, total }));
  const pct = Math.round((hit / total) * 100);
  const word = pct === 100 ? 'solo.perfect' : pct >= 90 ? 'solo.great' : pct >= 75 ? 'solo.good' : 'solo.ok';
  hud.setSolo(`${t('solo.done', { pct })}<small>${t(word)} · ${t('solo.bonus', { bonus: (hit * SOLO_BONUS_PER_NOTE).toLocaleString() })}</small>`);
}

/** Odliczanie, gdy do następnych nut zostało dużo czasu (przerwa w partii gitary). */
const COUNTDOWN_MIN_GAP = 6;
function updateCountdown(): void {
  const back = mode === 'play' && rewinding();
  hud.setResume(back ? Math.min(RESUME_BACK, Math.ceil((resumeAt! - songTime) / player.rate)) : null);
  if (back || mode !== 'play' || chart.notes.length === 0) return hud.setCountdown(null);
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

/** Utwory, które gra właśnie ładuje do grania (nie wolno ich zwolnić, choć nie są jeszcze `currentEntry`). */
const loadingEntries = new Set<LibraryEntry>();

/**
 * Zwalnia pamięć utworu, jeśli nic go nie używa (autor 2026-12-16, 0.3.39: podgląd albo muzyka w menu zwalniały
 * utwór w trakcie jego ładowania do gry, bo nie był jeszcze `currentEntry`; zostawał dźwięk bez chartu,
 * a `chartFor` dawał wtedy nuty metronomu).
 */
function releaseIfUnused(e: LibraryEntry | null): void {
  if (!e || e === currentEntry || e === previewEntry || e === menuMusicEntry || loadingEntries.has(e)) return;
  releaseEntry(e);
}

/**
 * Dźwięk i chart utworu naraz; gdyby coś zwolniło chart po drodze, wczytuje go jeszcze raz. Utwór zostaje
 * w `loadingEntries`: zdejmuje go wywołujący, gdy ustawi już `currentEntry`.
 */
async function loadFully(entry: LibraryEntry): Promise<Stem[]> {
  loadingEntries.add(entry);
  try {
    return await loadOnce(entry);
  } catch (e) {
    // Druga próba po zwolnieniu wszystkiego, co zostało w pamięci (dekodowanie pada, gdy jej brakuje).
    console.warn('Ultra Hero: ponawiam wczytywanie', entry.title, e);
    stopMenuMusic();
    void startPreview(null);
    for (const x of library.entries) if (x.stems || x.pkg) releaseIfUnused(x);
    if (entry !== currentEntry) releaseEntry(entry);
    await new Promise((r) => setTimeout(r, 400));
    return loadOnce(entry);
  }
}
async function loadOnce(entry: LibraryEntry): Promise<Stem[]> {
  const stems = await prepareEntry(audio.ctx, entry);
  if (entry.origin !== 'metronome' && !entry.pkg) entry.pkg = (await entry.load()) ?? undefined;
  if (entry.origin !== 'metronome' && !entry.pkg) throw new Error(t('toast.noChart'));
  entry.stems = stems;
  return stems;
}

/** Utwór się nie wczytał: komunikat i powrót tam, skąd gracz przyszedł (kampania albo wybór utworu). */
function loadFailed(entry: LibraryEntry, e: unknown): void {
  const text = t('toast.cannotLoad', { title: entry.title, msg: (e as Error).message });
  console.warn('Ultra Hero:', text, e);
  hud.toast(text);
  if (mode !== 'play') return;
  if (roomRun) {
    void roomAct('done', { failed: true });
    openRoom();
  } else if (campRun) openCampaignAfterSong();
  else openSongSelectFromMenu();
  menuNote(text);
}

/** Kto śpiewa w utworze według serwera: pytanie raz na wykonawcę i rok, w trakcie wczytywania. */
const singers = new Map<string, Singer | null | undefined>();
const singerKey = (e: LibraryEntry) => `${e.artist}|${e.pkg?.meta.year ?? ''}`;
function askSinger(e: LibraryEntry): void {
  const key = singerKey(e);
  if (!library.server || !isPlayerSong(e, library.entries) || !e.artist || singers.has(key)) return;
  singers.set(key, undefined);
  void fetchSinger(e.artist, e.pkg?.meta.year ?? '', profiles.sessions[0]?.token).then((s) => {
    if (s) singers.set(key, s);
    else singers.delete(key);
  });
}
/** Kto śpiewa w tej chwili (scena The Underground). */
function vocalNow(time: number) {
  const e = currentEntry;
  return vocalAt(player, chart, time, e.pkg?.meta.raw.vocal_gender, e.artist, e.title, singers.get(singerKey(e)) ?? undefined);
}

/** Ładuje utwór z biblioteki (i partię); zachowuje tryb gry. */
function loadEntry(entry: LibraryEntry, wanted?: Part): Promise<void> {
  // Błąd w środku nie może zablokować następnych utworów (`loading` zostawało odrzucone aż do odświeżenia strony).
  loading = loading.then(async () => {
    if (entry.origin !== 'metronome' && !entry.stems) hud.toast(t('toast.loading', { title: entry.title }), 10000);
    let stems;
    try {
      stems = await loadFully(entry);
    } catch (e) {
      return loadFailed(entry, e);
    }
    const wasPlaying = player.playing || mode === 'play';
    const gain = evenGain(stems);
    // Modyfikator tempa (autor 2026-12-17, 0.4.21): ścieżki rozciągnięte bez zmiany wysokości, jak w ćwiczeniach.
    const rate = mode === 'play' ? wantedTempo() : 1;
    if (rate !== 1) {
      hud.toast(t('mods.tempoPrep', { rate: Math.round(rate * 100) }), 30000);
      try {
        const end = Math.max(...stems.map((s) => s.buffer.duration));
        stems = await practiceStems(audio.ctx, stems, 0, end, rate);
      } catch (e) {
        return loadFailed(entry, e);
      }
      hud.toast('', 1);
    }
    practice = null;
    player.dispose();
    const old = currentEntry;
    currentEntry = entry;
    if (old !== entry) releaseIfUnused(old);
    const parts = entry.parts;
    part = parts.find((p) => wanted && p.instrument === wanted.instrument && p.difficulty === wanted.difficulty) ?? parts[0];
    player = new SongPlayer(audio, stems, { rate, gain });
    chart = chartFor(entry, part);
    if (mp) setLaneCharts(entry);
    restartSong();
    if (gameBackground() === 'underground') {
      askSinger(entry);
      // Szukanie śpiewu w całym nagraniu trwa ułamek sekundy, więc teraz, a nie w trakcie grania.
      vocalNow(-60);
    }
    if (wasPlaying && mode === 'play') playWhenReady();
    if (mode === 'play') hud.toast(mp ? `${entry.title} · ${entry.artist}` : `${entry.title} · ${entry.artist} · ${partLabel(part)}`);
  }).catch((e) => loadFailed(entry, e)).finally(() => loadingEntries.delete(entry));
  return loading;
}

/** Wyniki po ostatniej nucie: zapis najlepszych (bez autoplay i metronomu) i ekran wyników. */
function showResults(): void {
  if (testSong) return endTestSong(true);
  if (lesson) return endLesson();
  if (watching) return endWatch();
  if (mp) return showMpResults();
  resultShown = true;
  const st = judge.stats;
  const acc = judge.accuracy();
  const stars = starsFor(judge.starScore, baseScore, judge.rules);
  const rank = rankFor(acc);
  const key = scoreKey(currentEntry.id, part.instrument, part.difficulty);
  // Wynik należy do tego, kto grał (wybór po GRAJ), domyślnie profil główny.
  const player = (playerId && profiles.session(playerId)) || profiles.sessions[0] || null;
  const table = player ? player.scores : scores;
  // Osobne tabele (autor 2026-12-17, 0.4.22): tryb strumu i zestaw modyfikatorów tej gry.
  const tableId = tableOf({ strum: !controls().gamepadMode, mods: modsOf() });
  const prevBest = bestScore(table, key, tableId);
  // Trafienia w sekcjach (autor 2026-12-11): zakładka SEKCJE na wynikach, „Ćwicz tę sekcję” i zapis w bazie serwera.
  resultSections = practiceSections(chart, 0);
  const secStats = sectionStats(chart, resultSections, (i) => judge.noteState[i] === NoteState.Hit);
  // Analiza (autor 2026-12-17, 0.4.24): zakładka ANALIZA i zapis na serwerze; poprawka kalibracji tylko bez autoplay.
  const soloAnalysis = analysis.result();
  const calibNow = calibrationOf();
  const calibNext = autoplayUsed ? null : calibSuggestion(soloAnalysis, calibNow);
  let place = -1;
  const tl = timeline.finish(st.score);
  const ghost = ghostNow();
  const goalsMet = autoplayUsed ? [] : goals.map((g) => goalDone(g, { maxCombo: st.maxCombo, accuracy: acc, stars, phrases: st.phrasesHit, perfect: st.perfect / Math.max(1, judge.groups.length), soloClean, sections: secStats }));
  const goalCount = goalsMet.filter(Boolean).length;
  const feats = { ...featsOf(judge, soloClean, !!ghost && st.score > ghost.score), ...(goalCount ? { goals: goalCount } : {}) };
  if (!autoplayUsed && currentEntry.origin !== 'metronome' && st.score > 0) {
    saveLocalGhost(key, {
      nick: player?.profile.nick ?? '',
      score: Math.floor(st.score),
      date: Date.now(),
      table: tableId,
      timeline: tl,
      accuracy: acc,
      stars,
      rank,
      maxCombo: st.maxCombo,
      device: playStyleOf(0, controls()).device,
    });
    place = addScore(
      table,
      key,
      { title: currentEntry.title, artist: currentEntry.artist, instrument: part.instrument, difficulty: part.difficulty },
      { score: Math.floor(st.score), stars, rank, accuracy: acc, maxCombo: st.maxCombo, date: Date.now(), ...playStyleOf(0, controls()), mods: modsOf(), feats },
    );
    if (player) {
      // Sekcje idą tylko na serwer (szczegóły pokazuje /stats), lokalna tabela ich nie trzyma.
      const rec = { ...table[key]!.scores[place]!, setlist: setRun && !setRun.show && setRun.items[setRun.index]?.entry === currentEntry ? setRun.key : undefined, campaign: campRun && campRun.song.id === currentEntry.id ? campRun.camp.id : undefined, analysis: soloAnalysis ?? undefined, timeline: tl, inputs: inputsOf(judge), play: playTimer.idOf(player.profile.id), sections: secStats.map((x) => { const nm = resultSections[x.index]!.name; return { name: nm ? sectionName(nm).slice(0, 80) : null, hit: x.hit, total: x.total }; }) };
      // Najpierw czas gry: serwer liczy postęp z wyniku razem z domkniętym podejściem.
      const pid = player.profile.id;
      const info = { title: currentEntry.title, artist: currentEntry.artist, instrument: part.instrument, difficulty: part.difficulty };
      void playTimer
        .end('finished')
        .then(() => profiles.submit(pid, key, info, rec))
        .then((uc) => {
          void loadWeak(pid);
          if (profiles.goalsPaid && results.data === shown) {
            shown.goalsPaid = profiles.goalsPaid;
            results.render();
          }
          showQuickPay(uc, { stars, accuracy: acc }, part);
        })
        .catch(() => hud.toast(t('pf.err.network'), 5000))
        .finally(() => loadBoard(key));
    } else {
      saveScores(scores);
      checkLocalProgress();
    }
  }
  void playTimer.end('finished');
  if (profiles.available && place < 0) loadBoard(key);
  songSelect.clearRecords();
  lastPlay = { entry: currentEntry, part, nick: player?.profile.nick ?? '', mods: modsOf(), score: Math.floor(st.score), date: Date.now(), inputs: autoplayUsed ? undefined : inputsOf(judge) };
  if (!profiles.available) saveLocalReplay(lastPlay);
  const shown: ResultData = results.data = {
    goals: autoplayUsed ? [] : goals.map((g, i) => ({ text: goalText(g), done: goalsMet[i]! })),
    watch: !!lastPlay.inputs && currentEntry.origin !== 'metronome',
    title: currentEntry.title,
    partText: partLabel(part),
    score: st.score,
    fullCombo: !autoplayUsed && !!feats.fc,
    newBest: place >= 0 && (!prevBest || Math.floor(st.score) > prevBest.score),
    maxCombo: st.maxCombo,
    accuracy: acc,
    counts: { perfect: st.perfect, good: st.good, ok: st.ok, miss: st.miss },
    stars,
    rank,
    phrases: `${st.phrasesHit} / ${judge.phraseCount}`,
    top: table[key]?.scores ?? [],
    place,
    autoplay: autoplayUsed,
    board: null,
    me: player?.profile.nick ?? null,
    current: place >= 0 ? (table[key]?.scores[place]?.date ?? null) : null,
    notSaved: autoplayUsed ? null : currentEntry.origin === 'metronome' ? 'metronome' : st.score <= 0 ? 'zero' : null,
    sections: secStats.map((s) => ({ label: sectionLabel(resultSections, s.index), hit: s.hit, total: s.total })),
    weakest: weakestSection(secStats),
    table: tableId,
    analysis: soloAnalysis,
    ghost: ghost ? { nick: ghostName(ghost), score: ghost.score } : null,
    calib: calibNext == null ? null : { current: calibNow, suggested: calibNext, set: prefs.calibSet(soloOwner()).name },
  };
  // Setlista (0.4.30): wynik utworu do podsumowania, napis i odliczanie do następnego.
  if (setRun && setRun.items[setRun.index]?.entry === currentEntry) {
    if (autoplayUsed) setRun.auto = true;
    setRun.results[setRun.index] = { title: currentEntry.title, artist: currentEntry.artist, part: partLabel(part), score: st.score, stars, rank, accuracy: acc, maxCombo: st.maxCombo };
    results.data.setlist = setNoteText();
  }
  // Kampania (0.4.53): wypłata i postęp etapu z serwera, napis pod oknami wyników.
  const campDone = campRun && campRun.song.id === currentEntry.id && !autoplayUsed ? campRun : null;
  if (campDone) results.data.setlist = t('camp.noteSaving');
  // Drobny zarobek poza kampanią (0.5.76): kwotę podaje serwer po zapisie wyniku.
  if (player && !campDone && !setRun && !results.data.notSaved && !autoplayUsed) results.data.setlist = t('pay.saving');
  mode = 'results';
  setStack([results]);
  if (setRun) startSetCountdown();
  if (roomRun) {
    const total = roomScreen.room?.players.filter((p) => !p.done).length ?? 0;
    void roomAct('done', { score: Math.floor(st.score), stars, accuracy: acc });
    if (total > 1) menuNote(t('room.finalWait'));
  }
  if (campDone) void submitCampaignResult(campDone, { stars, score: Math.floor(st.score), accuracy: acc, crowd: crowdOf(), rivalScore: !campDone.gig && ghost ? ghost.score : undefined });
  energy = ({ S: 1, A: 0.85, B: 0.65, C: 0.45 } as Record<string, number>)[rank] ?? 0.25;
  if (rank === 'S' || rank === 'A') {
    stage.celebrate(rank === 'S' ? 6 : 3);
    club.celebrate(rank === 'S' ? 6 : 3);
  }
  sfx('confirm');
}

/** Zarobek z ostatniego utworu poza kampanią (dopisek do napisu setlisty). */
let quickPaid = 0;
const payOf = (uc: number): string => t('pay.got', { uc: formatScore(uc) });
function showQuickPay(uc: number, r: { stars: number; accuracy: number }, p: Part): void {
  if (campRun || top() !== results) return;
  quickPaid = uc;
  if (setRun) return setResultsNote(setNoteText());
  const full = quickPay(r, p.difficulty as Difficulty, false, judge.rules.id);
  results.setNote(!uc ? t(r.stars ? 'pay.short' : 'pay.none') : payOf(uc) + (r.stars >= 5 && r.accuracy >= BLUE_ACCURACY ? ` · ${t('pay.blue')}` : '') + (uc < full ? ` · ${t('pay.repeat')}` : ''));
}

/** Czym i jak grał gracz w slocie (autor 2026-12-10): urządzenie z jego zdarzeń w tym podejściu, tryb z profilu sterowania. */
function playStyleOf(slot: number, cp: ControlProfile): { device: PlayDevice; strum: boolean } {
  return { device: deviceOf(input.usage[slot] ?? emptyUse(), cp), strum: !cp.gamepadMode };
}

/** Tabela najlepszych graczy z serwera na ekran wyników. */
function loadBoard(key: string): void {
  void profiles
    .board(key)
    .then((rows) => {
      if (!results.data) return;
      results.data.board = rows;
      if (top() === results) results.render();
    })
    .catch(() => undefined);
}

/** Ścieżka nagrania z partią gracza (kooperacja gra na ścieżce gitary). */
function stemOfPart(p: Part): string {
  return partStem(p.instrument);
}
/** Ścieżki wyciszone po pudle (opcja WYCISZANIE PRZY PUDLE, autor 2026-12-10: domyślnie wyłączona). */
const mutedStems = new Set<string>();
function muteStem(stem: string, on: boolean): void {
  if (on === mutedStems.has(stem)) return;
  if (on) mutedStems.add(stem);
  else mutedStems.delete(stem);
  player.setStemVolume(stem, mixOf(stem) * (on ? 0.12 : 1));
}
/** Głośność ścieżki z ustawień części zespołu; „moja partia” to partie wszystkich graczy. */
function mixOf(stem: string): number {
  const mine = (mp ? mp.lanes.map((L) => L.part) : [part]).map(stemOfPart);
  return stemVolume(stem, player.stems.length, mine, settings.stemMix);
}
function applyMix(): void {
  if (mode === 'calibrate') return;
  for (const st of player.stems) player.setStemVolume(st.name, mixOf(st.name) * (mutedStems.has(st.name) ? 0.12 : 1));
}

/** Whammy na trzymanym sustainie zmienia dźwięk ścieżki partii (bez niej całego utworu); autor 2026-12-16. */
let whammySent = -1;
function updateWhammyAudio(): void {
  let amount = 0;
  let stem: string | null = null;
  if (mode === 'play' && player.playing) {
    const lanes = mp ? mp.lanes.map((L) => ({ j: L.judge, w: input.whammyOf(L.slot), p: L.part })) : [{ j: judge, w: whammyNow(), p: part }];
    for (const l of lanes) {
      if (!l.j.sustaining || l.w <= amount) continue;
      amount = l.w;
      const name = stemOfPart(l.p);
      stem = player.stems.some((st) => st.name === name) ? name : null;
    }
  }
  const key = amount < 0.03 ? 0 : Math.round(amount * 40) / 40;
  if (key === whammySent) return;
  if (!whammySent || !key) frameLog.note('whammy', performance.now());
  whammySent = key;
  player.setWhammy(stem, key);
}

function restartSong(): void {
  resumeAt = null;
  lostKnown.clear();
  // Losowy wygląd: inny na każde podejście (powtórki fragmentu w ćwiczeniach bez zmian).
  if (!(practice && playTimer.kind === 'practice') && rolled.size) {
    for (const [id, w] of rolled) lastRolled.set(id, w);
    rolled.clear();
    applyPlayerPrefs();
  }
  // Nowe podejście; powtórki fragmentu w ćwiczeniach to jedno.
  if (!(practice && playTimer.kind === 'practice')) void playTimer.end('quit');
  input.resetUsage();
  mutedStems.clear();
  applyMix();
  sectionIdx = -1;
  beatClock = new BeatClock(chart.beats);
  energy = 0.5;
  meter.reset();
  analysis.reset();
  timeline.reset();
  crowdSum = 0;
  crowdTime = 0;
  quickPaid = 0;
  soloClean = false;
  // Stan postępu bez serwera przed zapisem wyniku (dymki osiągnięć po wyniku).
  if (!profiles.available && !localProg) localProg = localProgress();
  // Kampania ma własny wybór przegranej, niezależny od solo.
  failOn = !watching && !roomRun && (campRun?.fail ?? prefs.failOn(soloOwner()));
  failedAt = null;
  suddenFail = false;
  soloMods = lesson || roomRun ? {} : watching ? modsOfKey(watching.mods) : campRun ? gigMods(campRun.gig?.kind) : activeMods(prefs.mods(soloOwner()), !controls().gamepadMode);
  silentMisses = 0;
  playerInputSeen = false;
  hud.setHint('');
  const lane0 = mp?.lanes.find((L) => L.highway === highway);
  const rules = rulesNow();
  // Modyfikatory rodzaju nut zmieniają same nuty, więc tor, ocena i wyniki widzą to samo.
  if (mp) for (const L of mp.lanes) {
    L.chart = modChart(L.chart, L.mods);
    if (L.highway === highway) chart = L.chart;
  }
  else chart = modChart(chart, soloMods);
  judge = newJudge(chart, lane0 ? lane0.mods : soloMods, rules, player.rate);
  baseScore = judge.baseScore();
  resultShown = false;
  resultAt = null;
  // Autoplay nie przechodzi na kolejne podejście ani utwór.
  autoplay = false;
  autoplayUsed = false;
  if (watching) {
    watching.play = new Playback(judge, watching.log);
    playerInputSeen = true;
  }
  applyAudioAndStatus();
  if (mode === 'play') hud.setBanner('');
  highway.setChart(chart, judge.noteState, judge.tailState);
  if (mp) {
    for (const L of mp.lanes) {
      if (L.highway === highway) {
        L.judge = judge;
        L.chart = chart;
      } else {
        L.judge = newJudge(L.chart, L.mods, rules, player.rate);
        L.highway.setChart(L.chart, L.judge.noteState, L.judge.tailState);
      }
      L.baseScore = L.judge.baseScore();
      L.meter.reset();
      L.analysis.reset();
      L.soloClean = false;
      L.crowdSum = 0;
      L.hud.setStats(L.judge.stats);
      L.hud.setScore(0);
    }
  }
  setGoals();
  campBand = campRun ? prefs.band(campRun.profileId) : undefined;
  unison = mp?.mode === 'coop' ? new Unison(mp.lanes.map((L) => L.chart.ultra ?? [])) : null;
  player.restart();
  hud.setStats(judge.stats);
}
let unison: Unison | null = null;

/** Najkrótsza solówka, która liczy się do osiągnięcia „Bezbłędna solówka”. */
const SOLO_CLEAN_MIN = 10;

/** Średnie zadowolenie publiczności w podejściu do utworu kampanii. */
const crowdOf = (lane?: Lane): number => (crowdTime > 0 ? Math.min(1, (lane ? (lane.crowdSum ?? 0) : crowdSum) / crowdTime) : 0);

/** Wyczyny wyniku do osiągnięć (0.4.43): pełne combo, wszystkie frazy Ultra, solówka, duch, długość gry. */
function featsOf(j: Judge, solo: boolean, ghostWin: boolean, lane?: Lane): ScoreFeats {
  const st = j.stats;
  const f: ScoreFeats = { sec: Math.max(1, Math.round(player.duration / (player.rate || 1))) };
  if (st.miss === 0 && st.overstrum === 0 && st.maxCombo > 0) f.fc = true;
  if (j.phraseCount > 0 && st.phrasesHit >= j.phraseCount) f.ultra = true;
  if (solo) f.solo = true;
  if (ghostWin) f.ghost = true;
  if (campRun && crowdTime > 0) f.crowd = crowdOf(lane);
  return f;
}

function handleJudgeEvents(events: JudgeEvent[], lane?: Lane): void {
  const hw = lane?.highway ?? highway;
  const h = lane?.hud ?? hud;
  const j = lane?.judge ?? judge;
  const m = lane?.meter ?? meter;
  for (const e of events) {
    // Gracz, który odpadł (gra wieloosobowa), nie ma już sygnałów pudła ani wpływu na publiczność.
    if (m.failed && e.kind !== 'solo') continue;
    (lane?.analysis ?? analysis).record(e, player.rate);
    if (e.kind === 'solo' && e.total >= SOLO_CLEAN_MIN && e.hit === e.total) {
      if (lane) lane.soloClean = true;
      else soloClean = true;
    }
    if (e.kind === 'hit') {
      m.hit(e.grade);
      if (mutedStems.size) muteStem(stemOfPart(lane?.part ?? part), false);
      hw.flashHit(e.group.mask, songTime, e.grade === 'perfect');
      if (lane) lane.hud.showGrade(e.grade);
      else {
        const ms = Math.round((e.offset * 1000) / player.rate);
        hud.showGrade(e.grade, ms);
        inputViewer.offset(ms);
      }
      energy = Math.min(1, energy + (e.grade === 'perfect' ? 0.035 : 0.02) / (mp ? mp.lanes.length : 1));
      const combo = j.stats.combo;
      if (combo > 0 && combo % 50 === 0) {
        stage.cheer();
        club.cheer();
      }
    } else if (e.kind === 'phrase') {
      h.flashUltra();
      if (lane && mp?.mode === 'coop' && unison) {
        const alive = mp.lanes.flatMap((L, i) => (L.meter.failed ? [] : [i]));
        if (unison.hit(mp.lanes.indexOf(lane), e.group.phrase, alive)) {
          for (const i of alive) runOf(mp.lanes[i]!.judge).addUltra(UNISON_GAIN);
          hud.showSection(t('ultra.unison'));
        }
      }
    } else if (e.kind === 'ultraOn') {
      h.flashUltra();
      stage.ultraBurst(hw.ultraColors);
      club.ultraBurst();
      // Kooperacja: Ultra gracza w grze wskrzesza tych, którzy odpadli (autor 2026-12-17).
      if (mp?.mode === 'coop') {
        for (const L of mp.lanes) {
          if (!L.meter.failed) continue;
          L.meter.revive();
          hud.toast(t('fail.revived', { name: L.name }), 2500);
        }
      }
    } else if (e.kind === 'miss' || e.kind === 'overstrum') {
      if (!autoplay && prefs.missMute(lane ? lane.owner : soloOwner())) muteStem(stemOfPart(lane?.part ?? part), true);
      h.showGrade(e.kind === 'miss' ? 'miss' : 'overstrum');
      // Sygnał pudła (autor 2026-12-16): czerwony błysk linii trafień, dźwięk, wibracja pada gracza.
      hw.flashMiss(songTime);
      if (!autoplay) {
        if (!testSong && prefs.missSound(lane ? lane.owner : soloOwner())) menuAudio.playMiss();
        const prof = lane ? lane.controls : controls();
        if (prof?.rumble !== false && !watching) input.rumble(lane?.slot ?? 0);
      }
      energy = Math.max(0, energy - (e.kind === 'miss' ? 0.12 : 0.05) / (mp ? mp.lanes.length : 1));
      // Nagła śmierć (modyfikator): pierwsze pudło lub overstrum kończy grę gracza; w ćwiczeniach nie.
      if (!autoplay && !autoplayUsed && !practice && !watching && !m.failed && (lane ? lane.mods : soloMods).sudden) {
        m.value = 0;
        m.failed = true;
        if (!lane) suddenFail = true;
        playerFailed(lane);
      } else if (!autoplay && m.miss(e.kind)) {
        if (canFail()) playerFailed(lane);
        else m.failed = false;
      }
      if (!mp && !practice && !autoplayUsed && !m.failed && e.kind === 'miss' && !playerInputSeen && ++silentMisses === 6) {
        const id = soloPlayer();
        if (!claimMissHint(id, id ? profiles.session(id)!.scores : scores)) continue;
        const pad = currentDevice() === 'gamepad';
        const label = (a: GameAction) =>
          pad ? controls().bindings.gamepad[a].map(padLabel) : controls().bindings.keyboard[a].map(keyLabel);
        const keys = FRET_ACTIONS.map((a) => label(a as GameAction)[0] ?? '?').join(' ');
        const strum = [...label('strumUp'), ...label('strumDown')].join(' / ');
        hud.showMissHint(controls().gamepadMode ? t('hint.gamepad', { keys, strum }) : t('hint.strum', { keys, strum }));
      }
    }
  }
  if (events.length) h.setStats(j.stats);
  for (const e of events) if (e.kind === 'miss' || e.kind === 'phrase' || e.kind === 'solo') frameLog.note(e.kind, performance.now());
}

// --- Ekrany i tryby -----------------------------------------------------------

/** Stos ekranów: na wierzchu ten, który dostaje nawigację; „wróć” zdejmuje go i pokazuje poprzedni. */
const stack: Screen[] = [];

function top(): Screen | undefined {
  return stack[stack.length - 1];
}

function setStack(list: Screen[]): void {
  for (const sc of stack) sc.hide();
  stack.length = 0;
  for (const sc of list) pushScreen(sc);
  syncMenuMusic();
}

// --- Muzyka w menu (prośba autora 2026-12-09): losowy utwór z biblioteki gracza (bez metronomu i wbudowanych),
// gra w menu i jego ekranach, cichnie w wyborze utworu (tam są podglądy), w grze, pauzie i na wynikach.
let menuMusicEntry: LibraryEntry | null = null;
let menuMusicToken = 0;
let menuMusicKey: string | undefined;

/**
 * Muzyka historii między etapami kampanii: utwór proponowanego występu, a bez propozycji losowy z następnego
 * etapu (po ostatnim z całej trasy). undefined = zwykła muzyka menu.
 */
function storyMusic(): { key: string; pool: LibraryEntry[] } | undefined {
  const c = top() === campStory ? campStory.state : null;
  if (!c) return undefined;
  const gig = gigAfter(c, campStory.afterStage);
  const offered = gig && (gig.state === 'offer' || gig.state === 'accepted') ? gig.song.id : null;
  const next = c.songs.filter((s) => s.stage === campStory.afterStage);
  const ids = offered ? [offered] : (next.length ? next : c.songs).map((s) => s.id);
  const pool = library.entries.filter((e) => ids.includes(e.id) && !audioUnsupported(e));
  return pool.length ? { key: `${c.id}|${ids.join('|')}`, pool } : undefined;
}
function wantsMenuMusic(): boolean {
  return !inspection && mode === 'menu' && !mainMenu.waiting && stack.length > 0 && !stack.includes(songSelect) && (top() === campStory || !(stack.includes(campaignScreen) && campaignScreen.view === 'stage'));
}
function syncMenuMusic(): void {
  // Na menu głównym skróty klawiszy zostają w rogu, a znaczek wyciszenia schodzi pod nie (autor 2026-12-10).
  document.body.classList.toggle('on-main-menu', (mode === 'menu' || mode === 'start') && top() === mainMenu);
  if (!wantsMenuMusic()) {
    if (menuMusicEntry) stopMenuMusic();
    return;
  }
  if (menuMusicEntry && menuMusicKey !== storyMusic()?.key) stopMenuMusic();
  if (!menuMusicEntry) void startMenuMusic();
}
function stopMenuMusic(): void {
  menuMusicToken++;
  menuAudio.stopMusic();
  mainMenu.setNowPlaying(null);
  const e = menuMusicEntry;
  menuMusicEntry = null;
  releaseIfUnused(e);
}
async function startMenuMusic(previous: LibraryEntry | null = null): Promise<void> {
  const story = storyMusic();
  menuMusicKey = story?.key;
  const pool = story?.pool ?? library.entries.filter((e) => isPlayerSong(e, library.entries) && !audioUnsupported(e));
  const choices = pool.length > 1 ? pool.filter((e) => e !== previous) : pool;
  if (!choices.length) return;
  const entry = choices[Math.floor(Math.random() * choices.length)];
  const token = ++menuMusicToken;
  menuMusicEntry = entry;
  try {
    const stems = await prepareEntry(audio.ctx, entry);
    if (token !== menuMusicToken) return releaseIfUnused(entry);
    if (!wantsMenuMusic()) return stopMenuMusic();
    menuAudio.startMusic(stems, () => {
      if (token !== menuMusicToken) return;
      menuMusicEntry = null;
      mainMenu.setNowPlaying(null);
      releaseIfUnused(entry);
      if (wantsMenuMusic()) void startMenuMusic(entry);
    });
    mainMenu.setNowPlaying({ title: entry.title, artist: entry.artist });
  } catch {
    if (token === menuMusicToken) menuMusicEntry = null;
    releaseIfUnused(entry);
  }
}

function pushScreen(sc: Screen): void {
  top()?.hide();
  if (mode === 'paused') pauseTouched = true;
  stack.push(sc);
  if (sc === songSelect) {
    songSelect.favorites = prefs.favorites(favoritesOwner());
    // Pamięć profilu (autor 2026-12-16): ostatni filtr / sortowanie i ostatni utwór.
    songSelect.sort = prefs.songSort(favoritesOwner());
    songSelect.preferredId = prefs.lastSong(favoritesOwner());
    const last = prefs.lastPart(favoritesOwner());
    songSelect.instrument = last.instrument;
    songSelect.difficulty = last.difficulty;
    songSelect.open();
  } else sc.show();
  syncMenuMusic();
}

function popScreen(): void {
  const sc = stack.pop();
  sc?.hide();
  if (sc === songSelect || sc === campaignScreen) menuAudio.stopPreview();
  const prev = top();
  if (prev === pauseMenu) {
    prev.show();
  } else if (prev) prev.show();
  syncMenuMusic();
}

/** W utworze podpowiedzi przycisków są dla sprzętu z profilu sterowania, a nie dla tego, czym gracz wyszedł z pauzy. */
function deviceOfControls(): void {
  if (mp) return;
  const cp = controls();
  const device = profileDevice(cp, onlyGuitarPad());
  if (device === 'guitar') setGuitarPad(true);
  setDevice(device === 'keyboard' ? 'keyboard' : 'gamepad');
}

/** `warm`: utwór już szedł i nic się nie zmieniło, więc rusza od razu, bez kurtyny. */
function enterPlay(warm = false): void {
  setStack([]);
  menuAudio.stopPreview();
  mode = 'play';
  deviceOfControls();
  hideMenuNote();
  hud.setBanner('');
  void loading.then(() => { if (mode !== 'play') return;
    if (warm) player.play();
    else playWhenReady();
  });
}

/**
 * Powrót z pauzy jak w innych grach (autor 2026-12-26): utwór cofa się o 3 sekundy i gra, a do chwili pauzy trwa odliczanie.
 * Ten kawałek jest już oceniony, więc silnik czeka i nic się w nim nie liczy.
 */
const RESUME_BACK = 3;
/** Uderzenie w pierwszą nutę po powrocie może być trochę przed czasem. */
const RESUME_EARLY = 0.07;
let resumeAt: number | null = null;
const rewinding = (t = songTime): boolean => resumeAt !== null && t < resumeAt;
function resumePlay(): void {
  if (mode === 'paused' && !watching && !player.playing) {
    const from = Math.max(songTime, resumeAt ?? songTime);
    const back = Math.max(player.startAt, from - RESUME_BACK * player.rate);
    resumeAt = from - back > 0.3 ? from : null;
    // Przycisk pada przychodzi w środku klatki: `songTime` sprzed cofnięcia od razu kończył odliczanie (0.6.27).
    if (resumeAt !== null) player.seek((songTime = back));
  }
  enterPlay(resumeAt !== null && !pauseTouched && (primed || gameBackground() !== 'underground'));
}
/** W pauzie był otwarty inny ekran (ustawienia mogły zmienić obraz), więc przed grą scena przygotowuje się od nowa. */
let pauseTouched = false;

/** Pady graczy, które zniknęły w trakcie utworu (0.6.17); puste = zwykła pauza. */
let lostPads: { slot: number; id: string; index: number; back: boolean }[] = [];
let lostCheckAt = 0;
/** Gracze, którzy grają dalej mimo odłączonego pada: jedna pauza wystarczy, dopóki pad nie wróci. */
const lostKnown = new Set<number>();
const padName = (id: string) => guitarOf(id)?.name ?? (id.replace(/\s*\(.*$/, '').trim() || t('pad.unknown'));
/** Odłączony pad albo gitara: pauza dla wszystkich i napis, czyje to urządzenie. */
function checkLostPads(now: number): void {
  if (now < lostCheckAt || testSong || watching || autoplay || (mode !== 'play' && !(mode === 'paused' && lostPads.length))) return;
  lostCheckAt = now + 200;
  if (mode === 'play') {
    if (!player.playing) return;
    const lost = Array.from({ length: input.slotCount }, (_, slot) => slot)
      .filter((slot) => !mp?.lanes[slot]?.meter.failed)
      .flatMap((slot) => { const p = input.lostPad(slot); if (!p) lostKnown.delete(slot); return p && !lostKnown.has(slot) ? [{ slot, ...p, back: false }] : []; });
    if (!lost.length) return;
    enterPause();
    lostPads = lost; for (const p of lost) (input.dropPad(p.index), lostKnown.add(p.slot));
    sfx('error');
    return pauseMenu.render();
  }
  let changed = false;
  for (const p of lostPads) {
    // Po ponownym podłączeniu ten sam pad może dostać inny numer.
    const seat = mp?.memory.players[p.slot];
    if (seat && input.lostPad(p.slot)) {
      const taken = new Set(mp!.memory.players.map((x) => x.padIndex));
      const again = allGamepads().find((g) => g?.connected && g.id === p.id && !taken.has(g.index));
      if (again) {
        seat.padIndex = again.index;
        applyInput();
      }
    }
    const back = !input.lostPad(p.slot) || (!mp && allGamepads().some((g) => g?.connected && g.id === p.id));
    if (back !== p.back) {
      p.back = back;
      changed = true;
    }
  }
  if (changed && top() === pauseMenu) pauseMenu.render();
}

function enterPause(): void {
  if (mode !== 'play') return;
  if (testSong) return endTestSong(false);
  mode = 'paused';
  pauseTouched = false;
  player.pause();
  lostPads = [];
  pauseRate = practice?.rate ?? 1;
  goalsBox.classList.toggle('show', goals.length > 0);
  if (roomRun) {
    pauseMenu.items = [PAUSE_ITEMS[0], PAUSE_ITEMS[2], ROOM_LEAVE_ITEM];
    pauseMenu.selected = 0;
    return setStack([pauseMenu]);
  }
  const own = !practice && !watching && !mp && !campRun && !setRun && rangeHere(chart, songTime);
  pauseMenu.items = lesson ? [PAUSE_ITEMS[0], PAUSE_ITEMS[1], PAUSE_ITEMS[2], LESSON_ITEM] : watching ? [PAUSE_ITEMS[0], PAUSE_ITEMS[1], SEEK_ITEM, WATCH_END_ITEM] : practice ? [...PAUSE_ITEMS.slice(0, 2), RATE_ITEM, PRACTICE_ITEM, WHOLE_ITEM, ...PAUSE_ITEMS.slice(2)] : own ? [...PAUSE_ITEMS.slice(0, 2), HERE_ITEM, ...PAUSE_ITEMS.slice(2)] : [...PAUSE_ITEMS];
  pauseMenu.selected = 0;
  setStack([pauseMenu]);
}

function toMainMenu(): void {
  leaveRoom();
  lesson = null;
  songChoice = null;
  cancelSetRun();
  campRun = null;
  disposeMp();
  multiMode = false;
  player.pause();
  menuAudio.stopPreview();
  mode = 'menu';
  mainMenu.reset();
  setStack([mainMenu]);
}

/** Wybór utworu: z menu głównego (pod spodem menu) albo z pauzy. */
function openSongSelectFromMenu(): void {
  player.pause();
  if (mode === 'paused') return pushScreen(songSelect);
  mode = 'menu';
  setStack([mainMenu, songSelect]);
}

/**
 * Zgłasza start utworu (dymki na żywo i dziennik → statystyki „gier”). Autor 2026-12-10: każde podejście
 * się liczy, także „zagraj ponownie” z pauzy i z wyników.
 */
function announceRetry(): void {
  if (!profiles.available || !currentEntry || currentEntry.origin === 'metronome') return;
  if (mp) {
    const sender = mp.lanes.find((L) => L.playerId && profiles.session(L.playerId));
    if (sender) live.announcePlay(profiles.session(sender.playerId!)!.token, currentEntry.title, currentEntry.artist, mp.mode, mp.lanes.filter((L) => L !== sender).map((L) => L.name), { lengthMs: currentEntry.lengthMs });
    return;
  }
  const who = (playerId && profiles.session(playerId)) || profiles.sessions[0];
  if (who) live.announcePlay(who.token, currentEntry.title, currentEntry.artist, 'solo', [], playDetail(currentEntry, part));
}

/** Partia, poziom i długość utworu do „Teraz gra” na /stats. */
function playDetail(entry: LibraryEntry, p: Part | null): { part?: string; difficulty?: string; lengthMs?: number } {
  return { part: p?.instrument, difficulty: p?.difficulty, lengthMs: entry.lengthMs };
}

/** Gra utwór od początku (zapamiętuje go jako ostatnio grany). */
function playSong(entry: LibraryEntry, wanted: Part): void {
  lesson = null;
  if (!campRun && songChoice?.player !== soloPlayer()) songChoice = { player: soloPlayer(), key: choiceKey(prefs.lastChoice(soloPlayer())) };
  // Utwór spoza setlisty kończy setlistę (0.4.30).
  if (!setlistStarting) cancelSetRun();
  if (!campStarting) campRun = null;
  if (!roomStarting) roomRun = null;
  settings.lastSong = entry.id;
  saveSettings(settings);
  const who = profiles.available ? (playerId && profiles.session(playerId)) || profiles.sessions[0] : null;
  if (who) live.announcePlay(who.token, entry.title, entry.artist, 'solo', [], playDetail(entry, wanted));
  setStack([]);
  menuAudio.stopPreview();
  mode = 'play';
  deviceOfControls();
  hideMenuNote();
  player.pause();
  hud.setBanner('');
  if (!practice && entry === currentEntry && part.instrument === wanted.instrument && part.difficulty === wanted.difficulty && player.rate === wantedTempo()) {
    restartSong();
    playWhenReady();
  } else {
    // Poprzedni utwór po wynikach dalej biegnie: bez zatrzymania pętla klatek zaczynała go od nowa w trybie gry
    // na czas wczytywania nowego, jego nuty szły jako pudła i publiczność wygwizdywała gracza (autor 2026-12-17, 0.4.29).
    void loadEntry(entry, wanted);
  }
}

const mainMenu = new MainMenu(
  ui.root,
  'mainmenu',
  () => t(mainMenu.place === 'root' ? 'menu.title' : (`menu.${mainMenu.place}` as TKey)),
  [],
  null,
  () => sfx('move'),
);
mainMenu.onLeave = () => sfx('back');
/**
 * Menu główne z podmenu (autor 2026-12-23, 0.5.63): GRAJ (solo, kampania, wielu graczy, wyniki), USTAWIENIA,
 * INFORMACJE (jak grać, o projekcie), PROFILE (mój profil, zarządzanie, wylogowanie), SKLEP, a w aplikacji WYJDŹ.
 */
mainMenu.menus = () => {
  const go = (key: TKey, run: () => void): MenuItem => ({ label: () => t(key), run: () => (sfx('confirm'), run()) });
  const back: MenuItem = { label: () => t('menu.back'), run: () => (sfx('back'), mainMenu.open('root')) };
  const logged = profiles.available && profiles.sessions.length > 0;
  return {
    root: [
      go('menu.play', () => mainMenu.open('play')),
      // Sklep między GRAJ a USTAWIENIA (autor 2026-12-23, 0.5.65).
      ...(logged ? [go('menu.shop', () => pushScreen(shopScreen))] : []),
      go('menu.options', () => pushScreen(settingsScreen)),
      go('menu.info', () => mainMenu.open('info')),
      // Bez zalogowanego gracza podmenu miałoby jedną pozycję, więc od razu profile.
      ...(profiles.available ? [go('menu.profile', () => (logged ? mainMenu.open('profile') : openProfiles('manage')))] : []),
      ...(desktopBridge()?.quit ? [{ label: () => t('menu.quit'), run: () => (sfx('back'), desktopBridge()?.quit?.()) }] : []),
    ],
    play: [
      go('menu.solo', () => ((multiMode = false), pushScreen(songSelect))),
      ...(profiles.available ? [go('menu.campaign', () => openCampaigns())] : []),
      go('menu.multi', () => ((multiMode = true), pushScreen(songSelect))),
      ...(logged ? [go('menu.rooms', () => openRooms())] : []),
      go('menu.show', () => openShow()),
      go('menu.school', () => openSchool()),
      go('menu.highScores', () => openHighScores()),
      back,
    ],
    info: [go('menu.howto', () => pushScreen(howTo)), go('menu.credits', () => pushScreen(credits)), back],
    // MÓJ PROFIL: to samo okienko co przycisk u góry, dla gry na padzie i gitarze.
    profile: logged ? [go('menu.card', () => mainMenu.toggleCard(true)), go('menu.manage', () => openProfiles('manage')), go('menu.logout', () => openProfiles('logout')), back] : [],
  };
};

/** Tempo ćwiczeń ustawiane w pauzie; nowe tempo wymaga przygotowania dźwięku, więc działa po wznowieniu. */
let pauseRate = 1;
function resumePractice(): void {
  sfx('confirm');
  if (!practice || Math.abs(pauseRate - practice.rate) < 1e-6) return resumePlay();
  practiceRate = pauseRate;
  startPractice(currentEntry, part, { from: practice.from, to: practice.to, rate: pauseRate }, practice.label);
}
/** Powtórka: chwila utworu (← → co 5 s) i powrót tam, skąd ją włączono. */
const SEEK_ITEM: MenuItem = { label: () => t('watch.pos'), value: () => `◀ ${formatClock(Math.max(0, songTime))} / ${formatClock(player.duration)} ▶`, run: () => (sfx('confirm'), enterPlay()) };
const WATCH_END_ITEM: MenuItem = { label: () => t('watch.end'), run: () => (sfx('back'), endWatch()) };
const RATE_ITEM: MenuItem = { label: () => t('pr.tempo'), value: () => `◀ ${Math.round(pauseRate * 100)}% ▶`, run: () => resumePractice() };
/** ĆWICZ TO MIEJSCE: ostatnie 10 sekund przed pauzą, w pętli. */
const HERE_ITEM: MenuItem = {
  label: () => t('pause.here'),
  run: () => {
    const r = rangeHere(chart, songTime);
    if (!r) return sfx('error');
    sfx('confirm');
    practiceMemory = { key: `${currentEntry.id}|${part.instrument}|${part.difficulty}`, ...r };
    startPractice(currentEntry, part, { ...r, rate: practiceRate }, rangeLabel(r));
  },
};
const LESSON_ITEM: MenuItem = { label: () => t('school.back'), run: () => (sfx('back'), openSchool()) };
const WHOLE_ITEM: MenuItem = { label: () => t('pause.whole'), run: () => (sfx('confirm'), playSong(currentEntry, part)) };
const ROOM_LEAVE_ITEM: MenuItem = { label: () => t('room.leave'), run: () => (sfx('back'), toMainMenu()) };
const PAUSE_ITEMS: MenuItem[] = [
  { label: () => t('pause.resume'), run: () => (practice ? resumePractice() : (sfx('confirm'), resumePlay())) },
  { label: () => t('pause.restart'), run: () => (sfx('confirm'), restartSong(), practice || watching || announceRetry(), enterPlay()) },
  { label: () => t('pause.options'), run: () => (sfx('confirm'), pushScreen(settingsScreen)) },
  { label: () => t('pause.songSelect'), run: () => (sfx('confirm'), campRun ? openCampaignAfterSong() : pushScreen(songSelect)) },
  { label: () => t('pause.mainMenu'), run: () => (sfx('back'), toMainMenu()) },
];
/** W ćwiczeniach pauza ma dodatkowo „ZMIEŃ ĆWICZENIE” (fragment i tempo bez wracania do listy). */
const PRACTICE_ITEM: MenuItem = { label: () => t('pause.practice'), run: () => (sfx('confirm'), void openPractice(currentEntry, part, true)) };
const pauseMenu = new ListMenu(
  ui.root,
  'pausemenu',
  () => t('pause.title'),
  [...PAUSE_ITEMS],
  () => (sfx('back'), practice ? resumePractice() : resumePlay()),
  () => sfx('move'),
);
pauseMenu.hintKey = 'pause.hint';
pauseMenu.subtitle = () => lostPads.map((p) => {
  const name = padName(p.id), nick = mp?.lanes[p.slot]?.name;
  return `${nick ? `${nick}: ` : ''}${t(p.back ? 'pause.padBack' : 'pause.padLost', { name })}`;
}).join(' · ');
// Grafika autora „PAUZA” (po polsku); po angielsku zostaje napis.
pauseMenu.onAdjust = (step) => {
  if (pauseMenu.items[pauseMenu.selected] === SEEK_ITEM) {
    sfx('move');
    seekWatch(step * 5);
    return pauseMenu.render();
  }
  if (pauseMenu.items[pauseMenu.selected] === RATE_ITEM) {
    const next = stepRate(pauseRate, step);
    sfx(next === pauseRate ? 'error' : 'move');
    pauseRate = next;
    return pauseMenu.render();
  }
  setMasterVolume(settings.masterVolume + step * 0.05);
  sfx('move');
};

const songSelect = new SongSelect(ui.root, library, {
  play: (entry, p) => (roomPick ? pickRoomSong(entry, p) : multiMode ? openLobby(entry, p) : choosePlayerAndPlay(entry, p)),
  back: () => popScreen(),
  preview: (entry) => void startPreview(entry),
  importFiles: (files) => void importFiles(files),
  message: (text) => hud.toast(text),
  sfx,
  partChanged: (p) => {
    prefs.setLastPart(favoritesOwner(), p);
  },
  toggleFavorite: (id) => prefs.toggleFavorite(favoritesOwner(), id),
  sortChanged: (sort) => prefs.setSongSort(favoritesOwner(), sort),
  remember: (id) => prefs.setLastSong(favoritesOwner(), id),
  favoriteKeys: () => settings.favoriteKeys,
  practice: (entry, p) => void openPractice(entry, p, false),
  canPractice: () => !multiMode && !roomPick,
  filters: () => openFilters(),
  setlist: (entry, p) => openSetlist(entry, p),
  setlistCount: () => setlist.length,
  setlistAdd: (entry, p) => quickAddToSetlist(entry, p),
});
/** Filtry biblioteki (0.6.16): wracają do listy utworów. */
const filterScreen = new FilterScreen(ui.root, sfx);
songSelect.lists = () => new Map(mySaved.map((l) => [l.name, new Set(l.items.map((x) => x.id))]));
async function openFilters(): Promise<void> {
  sfx('confirm');
  await refreshMySaved();
  if (top() !== songSelect) return;
  filterScreen.start({
    songs: songSelect.filterSongs(),
    ctx: songSelect.filterContext(),
    filter: songSelect.filter,
    done: (f) => (songSelect.setFilter(f), popScreen()),
  });
  pushScreen(filterScreen);
}
songSelect.scores = scores;
songSelect.table = () => currentTable();
songSelect.sort = settings.songSort;
songSelect.instrument = settings.lastInstrument;
songSelect.difficulty = settings.lastDifficulty;

const settingsScreen = new SettingsScreen(ui.root, settings, {
  changed: applySettings,
  calibrate: (owner) => enterCalibration(owner, 'audio'),
  calibrateVideo: (owner) => enterCalibration(owner, 'video'),
  controls: () => pushScreen(controlsScreen),
  captureKey: (done) => input.captureNext(done && ((device, code) => done(device === 'keyboard' ? (code as string) : null))),
  back: () => popScreen(),
  refreshRate: () => refresh.hz,
  // W pauzie scena należy do utworu, więc test jest tylko z menu.
  test: () => (mode === 'menu' ? () => pushScreen(benchmarkScreen) : null),
  sfx,
}, prefs);
const benchmarkScreen = new BenchmarkScreen(ui.root, {
  song: () => startTestSong(),
  close: () => {
    underground?.hold();
    // Scena stoi w ostatnim sprawdzanym poziomie: następny koncert ustawi ją i wgra od nowa.
    primed = false;
    popScreen();
  },
  apply: (r) => {
    settings.quality = 'auto';
    setLevel(r.best);
  },
  refreshRate: () => refresh.hz,
  sfx,
});
const controlsScreen = new ControlsScreen(
  ui.root,
  input,
  { changed: applySettings, back: () => popScreen(), sfx, owner: () => settingsScreen.currentOwner },
  prefs,
);
const highScores = new HighScoresScreen(ui.root, () => (sfx('back'), popScreen()));
highScores.defaultTable = () => currentTable();
// Domyślnie WSZYSCY GRACZE (autor 2026-12-10); wyniki serwera przychodzą po otwarciu ekranu, więc zakładka
// przełącza się na nie po ich nadejściu, chyba że gracz sam już zmienił zakładkę.
let hsTabChosen = false;
highScores.onTab = () => {
  hsTabChosen = true;
  sfx('move');
};

function openHighScores(): void {
  highScores.watchOf = (d, found) => {
    if (d.team) return null;
    const src = found ?? (d as RecentScore);
    if (src.replay && src.key && src.nick) {
      const at = partOfKey(src.key), { key, nick, date } = src;
      return at && (() => {
        profiles.replay(key, nick, date).then((inputs) => watchPlay({ ...at, nick, mods: src.mods ?? '', score: src.score, inputs })).catch(() => (sfx('error'), menuNote(t('watch.none'), 3000)));
      });
    }
    const r = localReplays.find((x) => x.score === d.score && Math.abs(x.date - d.date) < 2000);
    const at = r && partOfKey(r.key);
    return at ? () => void watchPlay({ ...at, ...r }) : null;
  };
  highScores.table = scores;
  highScores.boards = null;
  highScores.teams = profiles.available ? null : Object.values(teams);
  highScores.tab = 'all';
  hsTabChosen = false;
  highScores.me = profiles.profile?.nick ?? null;
  highScores.reset();
  highScores.loadRecent = profiles.available ? (page, q) => profiles.recentScores(page, q) : null;
  pushScreen(highScores);
  if (!profiles.available) return;
  void profiles
    .allBoards()
    .then((b) => {
      highScores.boards = b;
      if (!hsTabChosen) highScores.tab = 'all';
      if (top() === highScores) highScores.render();
    })
    .catch(() => undefined);
  void profiles
    .coopAll()
    .then((c) => {
      highScores.teams = c;
      if (top() === highScores) highScores.render();
    })
    .catch(() => undefined);
}

// --- Profile (etap 10): logowanie po „naciśnij dowolny klawisz”, gra tylko na profilu. ---
const profileScreen = new ProfileScreen(ui.root, {
  client: profiles,
  loggedIn: () => {
    applyProfile();
    setStack([mainMenu]);
  },
  changed: () => applyProfile(),
  cancel: () => popScreen(),
  sfx,
});

function openProfiles(mode: ProfileMode): void {
  pushScreen(profileScreen);
  profileScreen.open(mode);
}

/**
 * „Kto gra?” (autor 2026-12-10): przed każdą grą, także solo, wybór gracza (przy kilku zalogowanych), profilu
 * sterowania i trybu gry, żeby ktoś inny mógł zagrać na swoich przyciskach bez wchodzenia w ustawienia.
 * 0.2.14: profile sterowania należą do gracza, więc lista zmienia się razem z graczem.
 * ↑ ↓ wiersz, ← → zmiana, Enter gra. Zaznaczenie startuje na GRAJ, więc jedno Enter gra jak wcześniej.
 */
const playerPick = new ListMenu(ui.root, 'playerpick', () => t('ps.title'), [], () => (sfx('back'), popScreen()), () => sfx('move'));
playerPick.hintKey = 'ps.hint';

/**
 * Profile klawiatury nie mają pada, a profile pada klawiszy (autor 2026-12-10, 0.2.15): gdy ostatni profil nie
 * pasuje do urządzenia, którym gracz właśnie gra, „Kto gra?” podsuwa pierwszy pasujący (widać to w okienku).
 */
function fitDevice(choice: ControlChoice, list: ControlChoice[]): ControlChoice {
  const dev = currentDevice() === 'gamepad' ? 'gamepad' : 'keyboard';
  const fits = (c: ControlChoice) => (dev === 'gamepad' ? c.cp.bindings.gamepad.fret0.length > 0 : c.cp.bindings.keyboard.fret0.length > 0);
  return fits(choice) ? choice : list.find((c) => c.owner === choice.owner && fits(c)) ?? list.find(fits) ?? choice;
}

function choosePlayerAndPlay(entry: LibraryEntry, wanted: Part, start: () => void = () => playSong(entry, wanted), practiceStart = false): void {
  const many = profiles.sessions.length >= 2;
  let pickPlayer = Math.max(0, profiles.sessions.findIndex((x) => x.profile.id === soloPlayer()));
  const who = () => profiles.sessions[pickPlayer]?.profile.id ?? null;
  // Zawsze ostatnio używany profil, także gdy gracz chodzi po menu innym urządzeniem niż to, na którym gra.
  const lastFor = (id: string | null) => prefs.lastChoice(id);
  let choice: ControlChoice = lastFor(who());
  // Rywale (pojedynek z duchem, 0.4.27): z serwera albo z tej przeglądarki; tabela z trybu i modyfikatorów gracza.
  const gKey = scoreKey(entry.id, wanted.instrument, wanted.difficulty);
  let ghosts: Ghost[] = profiles.available ? [] : localGhostList(gKey);
  if (profiles.available)
    void profiles
      .ghosts(gKey)
      .then((list) => {
        ghosts = list;
        if (top() === playerPick) playerPick.render();
      })
      .catch(() => undefined);
  const myNick = () => (who() ? (profiles.session(who()!)?.profile.nick ?? null) : null);
  const gTable = () => {
    const strum = !choice.cp.gamepadMode;
    return tableOf({ strum, mods: withRuleset(modsKey(activeMods(prefs.mods(who()), strum)), prefs.rules(who())) });
  };
  const gOptions = () => ghostOptions(ghosts, myNick(), gTable());
  const gPicked = () => pickGhost(ghosts, prefs.ghost(who()), myNick(), gTable());
  const gLabel = (): string => {
    const c: GhostChoice = prefs.ghost(who());
    const g = gPicked();
    if (!g) return t(gOptions().length > 1 ? 'gh.none' : 'gh.empty');
    if (c === 'mine') return `${t('gh.mine')} ${formatScore(g.score)}`;
    if (c === 'top') return t('gh.top', { nick: ghostName(g) });
    return `${ghostName(g)} ${formatScore(g.score)}`;
  };
  /** Opis opcji na liście RYWAL; inny tryb strumu niż gracza dopisany (od 0.4.28 można grać z takim duchem). */
  const gOptionLabel = (c: GhostChoice): string => {
    if (c === 'none') return t('gh.none');
    const g = pickGhost(ghosts, c, myNick(), gTable());
    if (!g) return t('gh.none');
    const mode = tableStrum(g.table) !== tableStrum(gTable()) ? ` (${t(tableStrum(g.table) ? 'cp.mode.strum' : 'cp.mode.pad')})` : '';
    if (c === 'mine') return `${t('gh.mine')} · ${formatScore(g.score)}${mode}`;
    if (c === 'top') return `${t('gh.topList')} · ${ghostName(g)} · ${formatScore(g.score)}${mode}`;
    return `${ghostName(g)} · ${formatScore(g.score)}${mode}`;
  };
  // Enter na GRAJ gra; na pozostałych wierszach otwiera listę wartości (autor 2026-12-17, 0.4.28), ← → zmienia.
  const play = () => {
    sfx('confirm');
    disposeMp();
    playerId = who();
    prefs.remember(playerId, choice);
    songChoice = { player: soloPlayer(), key: choiceKey(choice) };
    if (playerId && playerId !== favoritesOwner()) prefs.setLastPart(playerId, wanted);
    const g = gPicked();
    activeGhost = g ? { key: gKey, ghost: g } : null;
    applySettings();
    start();
  };
  const items: MenuItem[] = [];
  const rows: ((step: number) => void)[] = [];
  if (many) {
    items.push({
      label: () => t('ps.player'),
      value: () => profiles.sessions[pickPlayer].profile.nick,
      valueHtml: () => `${whoFace(who())}${nickHtml(profiles.sessions[pickPlayer].profile.nick)}`,
      valueIcon: () => (pickPlayer === 0 ? '<span class="mi-star">★</span>' : ''),
      run: () => play(),
      list: () => ({
        labels: profiles.sessions.map((x, i) => (i === 0 ? `★ ${x.profile.nick}` : x.profile.nick)),
        cur: pickPlayer,
        pick: (i) => {
          pickPlayer = i;
          choice = lastFor(who());
        },
      }),
    });
    rows.push((st) => {
      const n = profiles.sessions.length;
      pickPlayer = (pickPlayer + st + n) % n;
      choice = lastFor(who());
    });
  }
  items.push({
    label: () => t('ps.controls'),
    value: () => prefs.label(choice, who()),
    valueIcon: () => deviceIcon(profileDevice(choice.cp, onlyGuitarPad())),
    run: () => play(),
    list: () => {
      const list = prefs.choicesFor(who());
      return { labels: list.map((c) => prefs.label(c, who())), cur: list.findIndex((c) => choiceKey(c) === choiceKey(choice)), pick: (i) => (choice = list[i]!) };
    },
  });
  rows.push((st) => {
    const list = prefs.choicesFor(who());
    const i = list.findIndex((c) => choiceKey(c) === choiceKey(choice));
    choice = list[(Math.max(0, i) + st + list.length) % list.length];
  });
  items.push({
    label: () => t('ps.mode'),
    value: () => t(choice.cp.gamepadMode ? 'cp.mode.pad' : 'cp.mode.strum'),
    valueIcon: () => strumIcon(!choice.cp.gamepadMode),
    run: () => play(),
    list: () => ({
      labels: [t('cp.mode.strum'), t('cp.mode.pad')],
      cur: choice.cp.gamepadMode ? 1 : 0,
      pick: (i) => {
        choice.cp.gamepadMode = i === 1;
        prefs.save(choice.owner);
      },
    }),
  });
  rows.push(() => {
    choice.cp.gamepadMode = !choice.cp.gamepadMode;
    prefs.save(choice.owner);
  });
  // ZASADY trafień (0.6.7): osobne tabele, w kampanii stałe dla trasy.
  items.push({
    label: () => t('rules.row'),
    value: () => t(`rules.${prefs.rules(who())}`),
    run: () => play(),
    list: () => ({ labels: RULESETS.map((x) => `${t(`rules.${x}`)} · ${t(`rules.${x}.short`)}`), cur: RULESETS.indexOf(prefs.rules(who())), pick: (i) => prefs.setRules(who(), RULESETS[i]!) }),
  });
  rows.push(() => prefs.setRules(who(), prefs.rules(who()) === 'classic' ? 'simple' : 'classic'));
  // PRZEGRANA na wierzchu (autor 2026-12-17), zapamiętana w profilu gracza; w ćwiczeniach i tak jej nie ma.
  items.push({
    label: () => t('fail.row'),
    value: () => t(prefs.failOn(who()) ? 'fail.on' : 'fail.off'),
    valueIcon: () => (prefs.failOn(who()) ? '<span class="mi-on">✔</span>' : '<span class="mi-off">✖</span>'),
    run: () => play(),
    list: () => ({ labels: [t('fail.on'), t('fail.off')], cur: prefs.failOn(who()) ? 0 : 1, pick: (i) => prefs.setFailOn(who(), i === 0) }),
  });
  rows.push(() => prefs.setFailOn(who(), !prefs.failOn(who())));
  // MODYFIKATORY (autor 2026-12-17, plan 0.5 krok 2): Enter otwiera listę do zaznaczania, w wierszu skrót.
  items.push({ label: () => t('mods.row'), value: () => modsSummary(prefs.mods(who()), !choice.cp.gamepadMode, tAny), run: () => openMods(who(), () => choice.cp.gamepadMode) });
  rows.push(() => openMods(who(), () => choice.cp.gamepadMode));
  // RYWAL (0.4.27): duch z tej samej tabeli; w ćwiczeniach go nie ma.
  if (!practiceStart) {
    items.push({
      label: () => t('gh.row'),
      value: () => gLabel(),
      valueIcon: () => (gPicked() ? ghostIcon : ''),
      run: () => play(),
      list: () => {
        const opts = gOptions();
        const picked = opts.map((c) => (c === 'none' ? null : pickGhost(ghosts, c, myNick(), gTable())));
        return {
          labels: opts.map(gOptionLabel),
          cur: opts.indexOf(prefs.ghost(who())),
          pick: (i) => prefs.setGhost(who(), opts[i]!),
          // Tabela ze szczegółami (autor 2026-12-17, 0.4.29): kto, wynik, ranga, gwiazdki, celność, combo, sprzęt i tryb, data.
          cls: 'gh-pick',
          head: ghostHead(),
          row: (i) => ghostRow(opts[i]!, picked[i]!, gTable()),
          // PgUp / PgDn, pomarańczowy próg + strum: następny / poprzedni gracz (pierwszy jego wynik na liście).
          jump: (i, dir) => {
            // Gracze w kolejności rankingu (po najlepszym wyniku); skok na najlepszy wynik następnego / poprzedniego.
            const first = new Map<string, number>();
            opts.forEach((c, k) => {
              const g = picked[k];
              if (c.startsWith('nick:') && g && !first.has(g.nick)) first.set(g.nick, k);
            });
            const order = [...first.values()];
            const cur = opts[i]!.startsWith('nick:') ? first.get(picked[i]!.nick)! : -1;
            const at = order.indexOf(cur);
            if (at < 0) return dir > 0 ? (order[0] ?? i) : 0;
            const next = at + dir;
            return next < 0 ? 0 : (order[next] ?? i);
          },
        };
      },
    });
    rows.push((st) => {
      const opts = gOptions();
      const cur = opts.indexOf(prefs.ghost(who()));
      prefs.setGhost(who(), opts[(Math.max(0, cur) + st + opts.length) % opts.length]!);
    });
  }
  items.push({ label: () => t('ps.play'), run: () => play() });
  playerPick.items = items;
  playerPick.onAdjust = (st) => {
    const row = rows[playerPick.selected];
    if (!row) return;
    row(st);
    sfx('move');
    playerPick.render();
  };
  playerPick.selected = items.length - 1;
  pushScreen(playerPick);
}

/** Lista modyfikatorów gracza (z „Kto gra?”): Precyzja, Nagła śmierć, Wszystko strumem, tempo, GOTOWE. */
const modsMenu = new ListMenu(ui.root, 'playerpick modsmenu', () => t('mods.title'), [], () => (sfx('back'), popScreen()), () => sfx('move'));
modsMenu.hintKey = 'mods.hint';
modsMenu.subtitle = () => t('mods.sub');
const tAny = t as (key: string, vars?: Record<string, string | number>) => string;

function openMods(owner: string | null, padMode: () => boolean): void {
  sfx('confirm');
  const m = () => prefs.mods(owner);
  const flip = (f: ModFlag) => {
    prefs.setMods(owner, toggleMod(m(), f));
  };
  const tick = (on: boolean) => (on ? '<span class="mi-on">✔</span>' : '<span class="mi-off">✖</span>');
  const flagItem = (f: ModFlag): MenuItem => ({
    label: () => t(`mods.${f}`),
    value: () => (KIND_MODS.includes(f) && padMode() ? t('mods.noStrum') : t(m()[f] ? 'set.on' : 'set.off')),
    valueIcon: () => tick(m()[f] === true),
    run: () => (flip(f), sfx('move'), modsMenu.render()),
  });
  const stepTempo = (st: number) => {
    prefs.setMods(owner, { ...m(), tempo: nextTempo(tempoOf(m()), st) });
  };
  modsMenu.items = [
    ...MOD_FLAGS.map(flagItem),
    { label: () => t('mods.tempo'), value: () => `${Math.round(tempoOf(m()) * 100)}%`, run: () => (stepTempo(1), sfx('move'), modsMenu.render()) },
    { label: () => t('mods.done'), run: () => (sfx('confirm'), popScreen()) },
  ];
  modsMenu.onAdjust = (st) => {
    const i = modsMenu.selected;
    if (i < MOD_FLAGS.length) flip(MOD_FLAGS[i]);
    else if (i === MOD_FLAGS.length) stepTempo(st);
    else return;
    sfx('move');
    modsMenu.render();
  };
  modsMenu.selected = 0;
  pushScreen(modsMenu);
}

// --- Setlisty i maraton (autor 2026-12-17, 0.4.30, plan 0.5 krok 5 część A) ------------------------

interface SetItem {
  entry: LibraryEntry;
  part: Part;
}
/** Bieżąca setlista. */
let setlist: SetItem[] = [];
/** Nazwa bieżącej setlisty (zapisanej, wczytanej albo wpisanej); '' = nowa, bez nazwy. */
let setName = '';
/** Zapisane setlisty gracza (profil albo przeglądarka); nazwa bieżącej setlisty z tej listy = NADPISZ (0.4.38). */
let mySaved: SavedSetlistInfo[] = [];
/** Zapisana setlista gracza o tej samej nazwie (wielkość liter bez znaczenia); każdy gracz ma własne nazwy. */
const savedMatch = (): SavedSetlistInfo | null => (setName ? (mySaved.find((x) => x.name.toLowerCase() === setName.toLowerCase()) ?? null) : null);
function refreshMySaved(): Promise<void> {
  return fetchSetlists('mine', '')
    .then((l) => {
      mySaved = l;
      if (setlistMenu.isOpen) buildSetlistMenu();
    })
    .catch(() => undefined);
}

/** Chwilowy napis na środku ekranu w menu (np. „Zapisano”). */
let menuNoteEl: HTMLElement | null = null;
let menuNoteTimer = 0;
/** Komunikat z menu nie może zostać nad torem. */
function hideMenuNote(): void {
  window.clearTimeout(menuNoteTimer);
  menuNoteEl?.remove();
}
function menuNote(text: string, ms = 1800): void {
  if (!menuNoteEl) {
    menuNoteEl = document.createElement('div');
    menuNoteEl.className = 'menu-note';
  }
  ui.root.appendChild(menuNoteEl); // zawsze na wierzchu ekranów
  menuNoteEl.textContent = stripIcons(text);
  menuNoteEl.classList.remove('on');
  void menuNoteEl.offsetWidth;
  menuNoteEl.classList.add('on');
  window.clearTimeout(menuNoteTimer);
  menuNoteTimer = window.setTimeout(() => menuNoteEl?.classList.remove('on'), ms);
}
/** Publiczna (widoczna dla wszystkich w WCZYTAJ → WSZYSTKIE) czy prywatna. */
let setPublic = true;
const LOCAL_SETRUNS = 'ultrahero.setlistRuns';
const LOCAL_SETRUNS_MAX = 300;
const LOCAL_SETLISTS = 'ultrahero.setlists';

/** Przebiegi setlist bez serwera (0.4.32). */
function localSetRuns(): SetlistRun[] {
  try {
    const v = JSON.parse(localStorage.getItem(LOCAL_SETRUNS) ?? '[]');
    return Array.isArray(v) ? v : [];
  } catch {
    return [];
  }
}
function saveLocalSetRun(r: SetlistRun): void {
  queueMicrotask(() => checkLocalProgress());
  const all = [r, ...localSetRuns()].slice(0, LOCAL_SETRUNS_MAX);
  try {
    localStorage.setItem(LOCAL_SETRUNS, JSON.stringify(all));
  } catch {
    /* pełna pamięć */
  }
}
/** Zapisane setlisty bez profilu na serwerze (przeglądarka); liczba gier i rekord z przebiegów w przeglądarce. */
function localSetlists(): SavedSetlistInfo[] {
  let list: SavedSetlistInfo[] = [];
  try {
    const v = JSON.parse(localStorage.getItem(LOCAL_SETLISTS) ?? '[]');
    if (Array.isArray(v)) list = v;
  } catch {
    /* uszkodzony zapis */
  }
  const runs = localSetRuns();
  return list.map((s) => {
    const rs = runs.filter((r) => r.key === s.key).sort((x, y) => y.score - x.score);
    return { ...s, author: '', plays: rs.length, best: rs[0]?.score ?? null, bestNick: rs[0]?.nick ?? null };
  });
}
function storeLocalSetlists(list: SavedSetlistInfo[]): void {
  try {
    localStorage.setItem(LOCAL_SETLISTS, JSON.stringify(list.slice(0, 100)));
  } catch {
    /* pełna pamięć */
  }
}
const setRefs = (items: readonly SetItem[]): SetlistRef[] => items.map((x) => ({ id: x.entry.id, instrument: x.part.instrument, difficulty: x.part.difficulty }));
const setInfos = (items: readonly SetItem[]): SetlistItemInfo[] => items.map((x) => ({ id: x.entry.id, title: x.entry.title, artist: x.entry.artist, instrument: x.part.instrument, difficulty: x.part.difficulty }));
/** Profil, do którego należą setlisty (gracz solo z sesją na serwerze); null = przeglądarka. */
const setOwner = () => (soloPlayer() && profiles.session(soloPlayer()!) ? soloPlayer() : null);

/** Setlisty do przeglądarki WCZYTAJ: MOJE (serwer albo przeglądarka) i WSZYSTKIE publiczne z serwera. */
async function fetchSetlists(tab: SetlistTab, q: string): Promise<SavedSetlistInfo[]> {
  const owner = setOwner();
  if (tab === 'all') return profiles.savedSetlists(null, q);
  if (owner) return profiles.savedSetlists(owner, q);
  const needle = q.trim().toLowerCase();
  return localSetlists().filter((s) => !needle || `${s.name} ${s.items.map((i) => `${i.title} ${i.artist}`).join(' ')}`.toLowerCase().includes(needle));
}
/** Utwór zaznaczony w wyborze utworu, gdy otwarto SETLISTĘ (wiersz + DODAJ). */
let setPending: SetItem | null = null;
let setBreakIdx = 0;
let setRandomIdx = 1;
/** Granie setlisty: utwory, bieżący indeks, wyniki, klucz i nazwa, tabela (tryb i modyfikatory), start, prywatna. */
let setRun: {
  items: SetItem[];
  index: number;
  results: SetlistResult[];
  key: string;
  name: string;
  table: string;
  started: number;
  auto?: boolean;
  private: boolean;
  /** Koncert na życzenie (0.6.19): utwory dochodzą po głosowaniach, a przebieg nie trafia do tabel setlist. */
  show?: { total: number; songs: Map<string, LibraryEntry> };
  /** Gra wieloosobowa (0.4.41): ustawienia z lobby, klucze setlisty graczy (ich partie), wyniki torów i gracze. */
  mp?: LobbyMemory;
  mpKeys?: string[];
  mpRows?: MpResultRow[][];
  mpPlayers?: { name: string; color: string; playerId: string | null; table: string; device: string }[];
} | null = null;
/** Setlista czekająca w lobby na start gry wieloosobowej (GRAJ SETLISTĘ w trybie WIELU GRACZY). */
let lobbySetlist: SetItem[] | null = null;
let setlistStarting = false;
let setTimer = 0;
let setLeft = 0;

const setBreak = () => SETLIST_BREAKS[setBreakIdx]!;

const setlistMenu = new ListMenu(ui.root, 'playerpick setlistmenu', () => t('sl.title'), [], () => (sfx('back'), popScreen(), songSelect.render()), () => sfx('move'));
setlistMenu.hintKey = 'sl.hint';
// Bez utworów miejsce na listę zostaje puste (autor 0.4.37: ramka ma stałą wysokość).
setlistMenu.emptyGroup = { group: 'songs', at: () => (setPending ? 1 : 0) };
setlistMenu.subtitle = () => {
  const name = setName || t('sl.unsaved');
  if (!setlist.length) return `${name} · ${t('sl.empty')}`;
  const sec = setlist.reduce((s, x) => s + (x.entry.lengthMs ?? 0) / 1000, 0) + setBreak() * (setlist.length - 1);
  return `${name} · ${t('sl.length', { n: setlist.length, time: formatClock(sec) })}`;
};

const textPrompt = new TextPromptScreen(ui.root, () => (sfx('back'), popScreen()));
/** Okienko z nazwą; po zatwierdzeniu wraca do menu setlisty i woła `ok`. */
function askName(title: string, value: string, ok: (v: string) => void): void {
  textPrompt.open(title, value, (v) => {
    popScreen();
    ok(v);
  });
  sfx('confirm');
  pushScreen(textPrompt);
}

const setlistBrowser = new SetlistBrowserScreen(ui.root, {
  load: fetchSetlists,
  hasAll: () => profiles.available,
  pick: (s) => {
    popScreen();
    loadSetlist(s);
  },
  remove: async (s) => {
    const owner = setOwner();
    if (owner) await profiles.deleteSetlist(owner, s.id).catch(() => menuNote(t('pf.err.network'), 4000));
    else storeLocalSetlists(localSetlists().filter((x) => x.id !== s.id));
    mySaved = mySaved.filter((x) => x.id !== s.id);
    sfx('back');
    menuNote(t('sl.deleted', { name: s.name }), 2500);
  },
  back: () => (sfx('back'), popScreen(), buildSetlistMenu()),
  sfx,
});

/** Nazwa przebiegu: nazwa setlisty albo pierwszy utwór (+ liczba pozostałych). */
function runName(items: readonly SetItem[]): string {
  if (setName) return setName;
  const first = items[0]!.entry.title;
  return (items.length > 1 ? `${first} +${items.length - 1}` : first).slice(0, 60);
}

/** Wczytanie setlisty (swojej albo cudzej): utwory szukane w bibliotece po id, partia po instrumencie i poziomie. */
function loadSetlist(s: SavedSetlistInfo): void {
  const items: SetItem[] = [];
  let missing = 0;
  for (const r of s.items) {
    const e = library.entries.find((x) => x.id === r.id);
    if (!e || !e.parts.length || audioUnsupported(e)) {
      missing++;
      continue;
    }
    const p = e.parts.find((x) => x.instrument === r.instrument && x.difficulty === r.difficulty) ?? setPartFor(e, { instrument: r.instrument, difficulty: r.difficulty } as Part);
    items.push({ entry: e, part: p });
  }
  if (!items.length) {
    sfx('error');
    menuNote(t('sl.missingAll'), 3000);
    return;
  }
  setlist = items;
  setName = s.name;
  // Swoja ma tę nazwę na liście gracza (NADPISZ); cudza to punkt wyjścia: ZAPISZ zrobi własną kopię.
  setPublic = setlistBrowser.tab === 'mine' ? s.public : true;
  sfx('confirm');
  menuNote(missing ? t('sl.loadedMissing', { name: s.name, n: missing }) : t('sl.loaded', { name: s.name }), 3000);
  buildSetlistMenu();
}

/** Zapis pod nazwą `name`: istniejąca setlista gracza o tej nazwie zostaje nadpisana, inna nazwa = nowa setlista. */
async function saveSetlist(name: string): Promise<void> {
  if (!setlist.length) {
    sfx('error');
    menuNote(t('sl.empty'), 2500);
    return;
  }
  const same = mySaved.find((x) => x.name.toLowerCase() === name.toLowerCase()) ?? null;
  const body = { key: setlistKey(setRefs(setlist)), name, items: setInfos(setlist), public: setPublic };
  const owner = setOwner();
  const now = Date.now();
  let id: string;
  try {
    if (owner) id = await profiles.saveSetlist(owner, same ? { ...body, id: same.id } : body);
    else {
      const list = localSetlists();
      id = same?.id ?? (crypto.randomUUID?.() ?? `${now}-${Math.random().toString(16).slice(2)}`);
      const rec: SavedSetlistInfo = { id, ...body, author: '', created: same?.created ?? now, updated: now, plays: 0, best: null, bestNick: null };
      storeLocalSetlists([rec, ...list.filter((x) => x.id !== id)]);
    }
  } catch {
    sfx('error');
    menuNote(t('pf.err.network'), 3000);
    return;
  }
  mySaved = [{ id, ...body, author: '', created: same?.created ?? now, updated: now, plays: same?.plays ?? 0, best: same?.best ?? null, bestNick: same?.bestNick ?? null }, ...mySaved.filter((x) => x.id !== id)];
  setName = name;
  sfx('confirm');
  menuNote(t(same ? 'sl.overwritten' : 'sl.saved', { name }));
  buildSetlistMenu();
}

async function deleteSavedSetlist(): Promise<void> {
  const m = savedMatch();
  if (!m) return sfx('error');
  const owner = setOwner();
  if (owner) {
    try {
      await profiles.deleteSetlist(owner, m.id);
    } catch {
      sfx('error');
      menuNote(t('pf.err.network'), 3000);
      return;
    }
  } else storeLocalSetlists(localSetlists().filter((x) => x.id !== m.id));
  mySaved = mySaved.filter((x) => x.id !== m.id);
  sfx('back');
  menuNote(t('sl.deleted', { name: m.name }));
  buildSetlistMenu();
}

/** Część utworu do setlisty: jak w zaznaczonym utworze (instrument i poziom), inaczej ten sam instrument, inaczej pierwsza. */
function setPartFor(entry: LibraryEntry, like: Part | null): Part {
  const parts = entry.parts;
  return (
    (like && parts.find((p) => p.instrument === like.instrument && p.difficulty === like.difficulty)) ||
    (like && parts.find((p) => p.instrument === like.instrument)) ||
    parts[0]!
  );
}

function addToSetlist(items: SetItem[]): void {
  let added = 0;
  for (const it of items) {
    if (setlist.length >= SETLIST_MAX) break;
    if (setlist.some((x) => x.entry === it.entry)) continue;
    setlist.push(it);
    added++;
  }
  if (!added) {
    sfx('error');
    menuNote(t(setlist.length >= SETLIST_MAX ? 'sl.full' : 'sl.already', { n: SETLIST_MAX }), 2500);
  } else {
    sfx('confirm');
    menuNote(t('sl.added', { n: setlist.length }), 2000);
  }
  buildSetlistMenu();
}

/** Szybkie dorzucenie z wyboru utworu (autor 0.4.39): bez zapisu, do bieżącej setlisty (pusta = nowa). */
function quickAddToSetlist(entry: LibraryEntry, p: Part): void {
  if (setlist.some((x) => x.entry === entry)) {
    sfx('error');
    return menuNote(t('sl.already'), 1800);
  }
  if (setlist.length >= SETLIST_MAX) {
    sfx('error');
    return menuNote(t('sl.full', { n: SETLIST_MAX }), 2200);
  }
  setlist.push({ entry, part: p });
  sfx('confirm');
  menuNote(t('sl.quickAdded', { title: entry.title, n: setlist.length }), 1800);
}

function addRandom(favOnly: boolean): void {
  const favs = new Set(prefs.favorites(favoritesOwner()));
  // Losowanie trzyma się filtrów z listy utworów (0.6.16).
  const fctx = songSelect.filterContext();
  const pool = library.entries.filter((e) => isPlayerSong(e, library.entries) && !audioUnsupported(e) && e.parts.length && (!favOnly || favs.has(e.id)) && (favOnly || !filterCount(songSelect.filter) || matchesFilter(e, songSelect.filter, fctx)));
  if (!pool.length) {
    sfx('error');
    menuNote(t(favOnly ? 'sl.noFav' : 'sl.empty'), 2500);
    return;
  }
  const like = setPending?.part ?? null;
  const picked = pickRandom(pool, RANDOM_COUNTS[setRandomIdx]!, (e) => setlist.some((x) => x.entry === e));
  addToSetlist(picked.map((e) => ({ entry: e, part: setPartFor(e, like) })));
}

function openSetlist(entry: LibraryEntry, p: Part): void {
  setPending = { entry, part: p };
  refreshMySaved();
  buildSetlistMenu();
  setlistMenu.selected = 0;
  pushScreen(setlistMenu);
}

/** Indeks pierwszego utworu w menu (za wierszem + DODAJ). */
const setBase = () => (setPending ? 1 : 0);

/** Wiersz utworu: ← → poziom (ten sam instrument), PgUp/PgDn (pomarańczowy + strum, Shift + ↑ ↓) przesuwa, Del usuwa. */
function moveSetSong(i: number, dir: -1 | 1): void {
  const at = moveItem(setlist, i, dir);
  if (at === i) return sfx('error');
  sfx('move');
  buildSetlistMenu();
  setlistMenu.selected = setBase() + at;
  setlistMenu.render();
}
function removeSetSong(i: number): void {
  setlist.splice(i, 1);
  sfx('back');
  buildSetlistMenu();
  setlistMenu.selected = setlist.length ? setBase() + Math.min(i, setlist.length - 1) : setBase();
  setlistMenu.render();
}
function stepSetDifficulty(i: number, st: number): void {
  const it = setlist[i]!;
  const same = it.entry.parts.filter((p) => p.instrument === it.part.instrument);
  if (same.length < 2) return sfx('error');
  const k = same.indexOf(it.part);
  it.part = same[(k + st + same.length) % same.length]!;
  sfx('move');
  setlistMenu.render();
}

function buildSetlistMenu(): void {
  const items: MenuItem[] = [];
  const adjust: ((step: number) => void)[] = [];
  const noAdjust = () => undefined;
  if (setPending) {
    const pend = setPending;
    items.push({ label: () => t('sl.add'), value: () => pend.entry.title, run: () => addToSetlist([pend]) });
    adjust.push(noAdjust);
  }
  setlist.forEach((it, i) => {
    items.push({
      label: () => `${i + 1}. ${it.entry.title}`,
      value: () => partLabel(it.part),
      cls: () => 'sl-item',
      group: 'songs',
      run: () => undefined,
      // Enter: wybór partii (instrument i poziom) z listy.
      list: () => ({
        labels: it.entry.parts.map((p) => partLabel(p)),
        cur: it.entry.parts.indexOf(it.part),
        pick: (k) => {
          it.part = it.entry.parts[k] ?? it.part;
        },
      }),
    });
    adjust.push((st) => stepSetDifficulty(i, st));
  });
  const stepRandom = (st: number) => (setRandomIdx = (setRandomIdx + st + RANDOM_COUNTS.length) % RANDOM_COUNTS.length);
  items.push({ group: 'opts', label: () => t('sl.randomFav'), value: () => String(RANDOM_COUNTS[setRandomIdx]), run: () => addRandom(true) });
  adjust.push(stepRandom);
  items.push({ group: 'opts', label: () => t('sl.random'), value: () => String(RANDOM_COUNTS[setRandomIdx]), run: () => addRandom(false) });
  adjust.push(stepRandom);
  items.push({
    group: 'opts',
    label: () => t('sl.break'),
    value: () => (setBreak() ? `${setBreak()} s` : t('sl.breakNone')),
    run: () => undefined,
    list: () => ({ labels: SETLIST_BREAKS.map((b) => (b ? `${b} s` : t('sl.breakNone'))), cur: setBreakIdx, pick: (k) => (setBreakIdx = k) }),
  });
  adjust.push((st) => (setBreakIdx = (setBreakIdx + st + SETLIST_BREAKS.length) % SETLIST_BREAKS.length));
  items.push({
    group: 'meta',
    label: () => t('sl.name'),
    value: () => setName || '–',
    run: () => askName(t('sl.name'), setName || nextSetlistName(t('sl.base'), []), (v) => ((setName = v), buildSetlistMenu())),
  });
  adjust.push(noAdjust);
  const togglePublic = () => {
    setPublic = !setPublic;
    sfx('move');
    setlistMenu.render();
  };
  items.push({ group: 'meta', label: () => t('sl.public'), value: () => (setPublic ? `✔ ${t('sl.publicYes')}` : `✖ ${t('sl.publicNo')}`), run: togglePublic });
  adjust.push(togglePublic);
  // Zapis: edytowana zapisana = ZAPISZ (nadpisz) + ZAPISZ JAKO NOWĄ; niezapisana = ZAPISZ (z nazwą).
  // Bez nazwy ZAPISZ pyta o nazwę; z nazwą zapisuje od razu (nazwa gracza już zapisana = NADPISZ).
  const saveNow = () => (setName ? void saveSetlist(setName) : askName(t('sl.save'), nextSetlistName(t('sl.base'), mySaved.map((x) => x.name)), (v) => void saveSetlist(v)));
  // Przyciski zapisu, wczytania i czyszczenia w jednym rzędzie (autor 0.4.34): ↑ ↓ (strum) dalej idzie po kolei,
  // ← → przechodzi w rzędzie.
  const rowStart = items.length;
  const inRow = (st: number) => {
    const end = items.length - 1; // GRAJ SETLISTĘ nie należy do rzędu
    const next = setlistMenu.selected + st;
    if (next < rowStart || next >= end) return;
    setlistMenu.selected = next;
  };
  if (savedMatch()) {
    items.push({ label: () => t('sl.saveOver'), group: 'actions', run: saveNow });
    items.push({ label: () => t('sl.deleteSaved'), group: 'actions', cls: () => 'sl-danger', run: () => void deleteSavedSetlist() });
  } else items.push({ label: () => t('sl.save'), group: 'actions', run: saveNow });
  items.push({ label: () => t('sl.load'), group: 'actions', run: () => (sfx('confirm'), pushScreen(setlistBrowser)) });
  items.push({
    group: 'actions',
    label: () => t('sl.clear'),
    run: () => {
      if (!setlist.length && !setName) return sfx('error');
      sfx('back');
      setlist = [];
      setName = '';
      setPublic = true;
      buildSetlistMenu();
    },
  });
  while (adjust.length < items.length) adjust.push(inRow);
  items.push({ label: () => t('sl.play'), cls: () => 'sl-play', run: () => startSetlist() });
  adjust.push(noAdjust);
  setlistMenu.items = items;
  setlistMenu.onAdjust = (st) => {
    const f = adjust[setlistMenu.selected];
    if (!f || f === noAdjust) return;
    f(st);
    sfx('move');
    setlistMenu.render();
  };
  setlistMenu.onOther = (n) => {
    const i = setlistMenu.selected - setBase();
    if (i < 0 || i >= setlist.length) return false;
    if (n === 'pageUp' || n === 'pageDown') return moveSetSong(i, n === 'pageUp' ? -1 : 1), true;
    if (n === 'del') return removeSetSong(i), true;
    return false;
  };
  setlistMenu.selected = Math.min(setlistMenu.selected, items.length - 1);
  if (setlistMenu.isOpen) setlistMenu.render();
}

function startSetlist(): void {
  if (!setlist.length) {
    sfx('error');
    hud.toast(t('sl.empty'), 2500);
    return;
  }
  const first = setlist[0]!;
  showPlan = null;
  // Wielu graczy (0.4.41): lobby jak przy zwykłym utworze, GRAJ zaczyna zestaw.
  if (multiMode) return openLobby(first.entry, first.part, [...setlist]);
  // „Kto gra?” bez wiersza RYWAL (jak w ćwiczeniach); GRAJ zaczyna zestaw.
  choosePlayerAndPlay(first.entry, first.part, () => {
    beginSetRun([...setlist]);
  }, true);
}

function beginSetRun(items: SetItem[], mpMem?: LobbyMemory): void {
  setRun = { items, index: 0, results: [], key: setlistKey(setRefs(items)), name: runName(items), table: currentTable(), started: Date.now(), private: !setPublic, ...(showPlan ? { name: t('show.name'), show: showPlan } : {}) };
  showPlan = null;
  if (mpMem) {
    // Każdy gracz gra swoim instrumentem i poziomem (najbliższa partia utworu), więc ma własny klucz setlisty.
    setRun.mp = mpMem;
    setRun.mpRows = [];
    setRun.mpKeys = mpMem.players.map((p) => setlistKey(items.map((it) => {
      const q = partNear(it.entry, p.instrument, p.difficulty, it.part);
      return { id: it.entry.id, instrument: q.instrument, difficulty: q.difficulty };
    })));
  }
  playSetItem(0);
}

/** Partia utworu dla gracza: ten instrument i poziom, inaczej ten instrument na najbliższym poziomie, inaczej zapasowa. */
function partNear(entry: LibraryEntry, instrument: string, difficulty: string, fallback?: Part): Part {
  const ps = entry.parts;
  const exact = ps.find((q) => q.instrument === instrument && q.difficulty === difficulty);
  if (exact) return exact;
  const want = DIFFICULTIES.indexOf(difficulty as never);
  const same = ps.filter((q) => q.instrument === instrument).sort((a, b) => Math.abs(DIFFICULTIES.indexOf(a.difficulty) - want) - Math.abs(DIFFICULTIES.indexOf(b.difficulty) - want));
  return same[0] ?? fallback ?? ps[0]!;
}

function playSetItem(i: number): void {
  if (!setRun) return;
  const it = setRun.items[i]!;
  setRun.index = i;
  activeGhost = null;
  setlistStarting = true;
  try {
    if (setRun.mp) startMp(it.entry, setRun.mp, it.part);
    else playSong(it.entry, it.part);
  } finally {
    setlistStarting = false;
  }
}

function setNoteText(): string | null {
  if (!setRun) return null;
  const paid = quickPaid && !setRun.mp ? `${payOf(quickPaid)} · ` : '';
  const pos = setRun.index + 1;
  const total = setTotal();
  if (setRun.index >= total - 1) return paid + t('sl.last', { pos, total });
  if (!setRun.items[setRun.index + 1]) return paid + t('show.next', { pos, total });
  const title = setRun.items[setRun.index + 1]!.entry.title;
  return paid + (setBreak() && setLeft > 0 ? t('sl.next', { pos, total, title, sec: setLeft }) : t('sl.nextWait', { pos, total, title }));
}

/** Ekran wyników bieżącego utworu setlisty (solo albo gra wieloosobowa). */
const setResultsScreen = () => (setRun?.mp ? mpResults : results);
function setResultsNote(text: string | null): void {
  setResultsScreen().setNote(text);
}

function stopSetCountdown(): void {
  if (setTimer) window.clearInterval(setTimer);
  setTimer = 0;
}

function startSetCountdown(): void {
  stopSetCountdown();
  if (!setRun || setRun.show || setRun.index >= setRun.items.length - 1 || !setBreak()) {
    setLeft = 0;
    setResultsNote(setNoteText());
    return;
  }
  setLeft = setBreak();
  setResultsNote(setNoteText());
  setTimer = window.setInterval(() => {
    // Gracz zszedł z ekranu wyników (menu, ćwiczenie sekcji): odliczanie staje.
    if (!setRun || top() !== setResultsScreen()) return stopSetCountdown();
    setLeft--;
    if (setLeft <= 0) return nextSetSong();
    setResultsNote(setNoteText());
  }, 1000);
}

function nextSetSong(): void {
  stopSetCountdown();
  if (!setRun) return;
  if (setRun.index >= setTotal() - 1) return openSetlistSummary();
  if (!setRun.items[setRun.index + 1]) return openShowRound();
  playSetItem(setRun.index + 1);
}

function skipSetSong(): void {
  if (!setRun) return;
  const it = setRun.items[setRun.index]!;
  setRun.results[setRun.index] = { title: it.entry.title, artist: it.entry.artist, part: partLabel(it.part), score: 0, stars: 0, rank: '-', accuracy: 0, maxCombo: 0, failed: true };
  if (setRun.mp && mp) {
    // Wszyscy odpadli: każdy tor bez wyniku.
    setRun.mpRows![setRun.index] = mp.lanes.map((L) => ({ name: L.name, color: L.color, part: partLabel(L.part), score: 0, stars: 0, rank: '-', accuracy: 0, maxCombo: 0, failed: true }));
    rememberMpPlayers();
  }
  nextSetSong();
}

/** Ile utworów ma zestaw; koncert na życzenie dokłada je po drodze. */
const setTotal = (): number => setRun!.show?.total ?? setRun!.items.length;

// Koncert na życzenie (0.6.19, autor 2026-12-25).
let showPlan: { total: number; songs: Map<string, LibraryEntry> } | null = null;
let showCount = 1;
const showScreen = new ShowScreen(ui.root, sfx);
const showMenu = new ListMenu(ui.root, 'playerpick showmenu', () => t('show.title'), [], () => (sfx('back'), popScreen()), () => sfx('move'));
showMenu.subtitle = () => t(filterCount(songSelect.filter) ? 'show.subFilter' : 'show.sub');
showMenu.hintKey = 'mods.hint';
// --- Cele utworu, szkoła gitary i słabe miejsca (0.6.21, autor 2026-12-25) --------------
let goals: Goal[] = [];
const goalsBox = document.createElement('div');
goalsBox.className = 'hud-goals';
hud.element.append(goalsBox);
const goalText = (g: Goal): string => t(`goal.${g.kind}` as TKey, { n: 'n' in g ? g.n : 0, p: 'p' in g ? g.p : 0, name: 'name' in g ? g.name : '' });
/** Cele na to podejście: zależą od liczby zapisanych gier, więc po przegranej zostają te same. */
function setGoals(): void {
  goals = [];
  goalsBox.classList.remove('show');
  if (mp || practice || lesson || testSong || watching || mode === 'calibrate' || currentEntry.origin === 'metronome' || !prefs.goals(soloOwner())) return;
  const session = playerId ? profiles.session(playerId) : profiles.sessions[0];
  const key = scoreKey(currentEntry.id, part.instrument, part.difficulty);
  const list = (session ? session.scores : scores)[key]?.scores ?? [];
  const own = currentTable();
  const mine = list.filter((r) => tableOf(r) === own);
  const best = mine.length ? { accuracy: Math.max(...mine.map((r) => r.accuracy)), stars: Math.max(...mine.map((r) => r.stars)), maxCombo: Math.max(...mine.map((r) => r.maxCombo)) } : undefined;
  const sections = practiceSections(chart, 0).map((s) => ({ name: s.name ? sectionName(s.name) : '', time: s.time, end: s.end }));
  goals = goalsFor(chart, { groups: judge.groups.length, phrases: judge.phraseCount, best, sections, last: weak.last[key] }, hashOf(`${key}#${list.length}`));
  goalsBox.innerHTML = `<b>${esc(t('goal.title'))}</b>${goals.map((g) => `<span>${esc(goalText(g))}</span>`).join('')}`;
  goalsBox.classList.toggle('show', goals.length > 0);
}
/** Cele widać przed pierwszymi nutami i w pauzie. */
function hideGoals(): void {
  if (goalsBox.classList.contains('show') && songTime > GOALS_SECONDS && mode === 'play') goalsBox.classList.remove('show');
}
const GOALS_SECONDS = 5;

let weak: WeakSpots = { spots: [], last: {} };
async function loadWeak(id: string | null): Promise<void> {
  try {
    weak = id ? await profiles.weak(id) : { spots: [], last: {} };
  } catch {
    // Starszy serwer: cele dobierają sekcję losowo, a listy słabych miejsc nie ma.
  }
}

/** Zespół właściciela kampanii na ekranie sceny; bierzemy go raz na utwór, bo ekran rysuje się od nowa przy zmianie. */
let campBand: Band | undefined;
let lesson: { index: number; tempo: number } | null = null;
let lessonTempo = 0;
const schoolMenu = new ListMenu(ui.root, 'playerpick schoolmenu', () => t('school.title'), [], () => (sfx('back'), popScreen()), () => sfx('move'));
schoolMenu.hintKey = 'school.hint';
schoolMenu.subtitle = () => {
  const l = LESSONS[schoolMenu.selected];
  if (!l) return t('school.weakSub');
  return t(`school.${l.id}.d` as TKey) + (l.strum && prefs.lastChoice(soloPlayer()).cp.gamepadMode ? ` ${t('school.needStrum')}` : '');
};
schoolMenu.onAdjust = (st) => {
  if (schoolMenu.selected >= LESSONS.length) return;
  lessonTempo = (lessonTempo + st + LESSON_TEMPOS.length) % LESSON_TEMPOS.length;
  sfx('move');
  schoolMenu.render();
};
const lessonName = (i: number): string => `${i + 1}. ${t(`school.${LESSONS[i]!.id}` as TKey)}`;
function openSchool(): void {
  lesson = null;
  player.pause();
  mode = 'menu';
  schoolMenu.items = [
    ...LESSONS.map((l, i): MenuItem => ({
      label: () => lessonName(i),
      group: 'lessons',
      value: () => '',
      valueIcon: () => LESSON_TEMPOS.map((x, k) => `<i class="sch-t${(prefs.lessons(soloOwner())[l.id] ?? 0) & (1 << k) ? ' got' : ''}${k === lessonTempo && schoolMenu.selected === i ? ' on' : ''}">${Math.round(x * 100)}%</i>`).join(''),
      run: () => startLesson(i, lessonTempo),
    })),
    ...(profiles.available && profiles.sessions.length ? [{ label: () => t('school.weak'), run: () => openWeak() }] : []),
  ];
  setStack([mainMenu, schoolMenu]);
}
function startLesson(index: number, tempo: number): void {
  const l = LESSONS[index]!;
  sfx('confirm');
  cancelSetRun();
  campRun = null;
  watching = null;
  disposeMp();
  songChoice = { player: soloPlayer(), key: choiceKey(prefs.lastChoice(soloPlayer())) };
  lesson = { index, tempo };
  lessonTempo = tempo;
  setStack([]);
  mode = 'play';
  deviceOfControls();
  player.pause();
  hud.setBanner('');
  void loadEntry(lessonEntry(l, LESSON_TEMPOS[tempo]!, t(`school.${l.id}` as TKey), audio.ctx));
}
const lessonMenu = new ListMenu(ui.root, 'failmenu lessonmenu', () => t(lessonPassed ? 'school.passed' : 'school.notYet'), [], () => (sfx('back'), openSchool()), () => sfx('move'));
let lessonPassed = false;
let lessonResult = 0;
lessonMenu.subtitle = () => (lesson ? `${lessonName(lesson.index)} · ${Math.round(LESSON_TEMPOS[lesson.tempo]! * 100)}% · ${t('school.result', { p: Math.floor(lessonResult * 100), need: LESSON_PASS * 100 })}` : '');
function endLesson(): void {
  const now = lesson!;
  resultShown = true;
  lessonResult = autoplayUsed ? 0 : judge.accuracy();
  lessonPassed = lessonResult >= LESSON_PASS;
  if (lessonPassed) {
    const marks = prefs.lessons(soloOwner());
    const id = LESSONS[now.index]!.id;
    prefs.setLessons(soloOwner(), { ...marks, [id]: (marks[id] ?? 0) | (1 << now.tempo) });
  }
  // Po zaliczeniu najpierw szybsze tempo, potem następna lekcja.
  const next = now.tempo + 1 < LESSON_TEMPOS.length ? { index: now.index, tempo: now.tempo + 1 } : now.index + 1 < LESSONS.length ? { index: now.index + 1, tempo: 0 } : null;
  lessonMenu.items = [
    ...(lessonPassed && next ? [{ label: () => (next.index === now.index ? t('school.faster', { p: Math.round(LESSON_TEMPOS[next.tempo]! * 100) }) : t('school.next')), run: () => startLesson(next.index, next.tempo) }] : []),
    { label: () => t('school.again'), run: () => startLesson(now.index, now.tempo) },
    ...(!lessonPassed && now.tempo ? [{ label: () => t('school.slower'), run: () => startLesson(now.index, now.tempo - 1) }] : []),
    { label: () => t('school.back'), run: () => (sfx('back'), openSchool()) },
  ];
  lessonMenu.selected = 0;
  mode = 'results';
  setStack([lessonMenu]);
  sfx(lessonPassed ? 'confirm' : 'back');
}

const weakMenu = new ListMenu(ui.root, 'playerpick weakmenu', () => t('school.weak'), [], () => (sfx('back'), popScreen()), () => sfx('move'));
weakMenu.hintKey = 'school.weakHint';
weakMenu.subtitle = () => t(weakMenu.items.length ? 'school.weakSub' : 'school.weakNone');
async function openWeak(): Promise<void> {
  sfx('confirm');
  await loadWeak(profiles.sessions[0]?.profile.id ?? null);
  if (top() !== schoolMenu) return;
  weakMenu.items = weak.spots.flatMap((w): MenuItem[] => {
    const id = w.key.split('|').slice(0, -2).join('|');
    const entry = library.entries.find((e) => e.id === id && !library.isHidden(e));
    const p = entry?.parts.find((x) => x.instrument === w.instrument && x.difficulty === w.difficulty);
    if (!entry || !p) return [];
    return [{
      label: () => `${w.title} · ${w.name ?? t('school.part', { n: w.index + 1 })}`,
      group: 'weak',
      value: () => `${Math.floor((w.hit / w.total) * 100)}% · ${partLabel(p)}`,
      run: () => (sfx('confirm'), void openPractice(entry, p, false, w.index)),
    }];
  });
  weakMenu.selected = 0;
  pushScreen(weakMenu);
}

function openShow(): void {
  sfx('confirm');
  const rows = [() => (multiMode = !multiMode), (st: number) => (showCount = (showCount + st + SHOW_COUNTS.length) % SHOW_COUNTS.length)];
  const change = (i: number, st: number) => (rows[i]?.(st), sfx('move'), showMenu.render());
  showMenu.items = [
    { label: () => t('show.players'), value: () => t(multiMode ? 'show.multi' : 'show.solo'), run: () => change(0, 1) },
    { label: () => t('show.songs'), value: () => String(SHOW_COUNTS[showCount]), run: () => change(1, 1) },
    { label: () => t('show.start'), run: () => startShow() },
  ];
  showMenu.onAdjust = (st) => showMenu.selected < 2 && change(showMenu.selected, st);
  showMenu.selected = 2;
  multiMode = false;
  pushScreen(showMenu);
}

/** Utwory gracza do propozycji, z filtrami z listy utworów. */
function showSongs(): ShowSong[] {
  const ctx = songSelect.filterContext();
  return songSelect.filterSongs()
    .filter((e) => isPlayerSong(e, library.entries) && !audioUnsupported(e) && matchesFilter(e, songSelect.filter, ctx))
    .map((e) => ({ id: e.id, title: e.title, artist: e.artist, genre: genreOf(e.genre), decade: decadeOf(e.year), lengthMs: e.lengthMs, favorite: songSelect.favorites.has(e.id), unplayed: ctx.progress!(e).includes('unplayed') }));
}

function startShow(): void {
  songSelect.favorites = prefs.favorites(favoritesOwner());
  const songs = new Map(library.entries.map((e) => [e.id, e]));
  if (showSongs().length < SHOW_COUNTS[showCount]!) {
    sfx('error');
    return menuNote(t('show.few'), 4000);
  }
  sfx('confirm');
  showPlan = { total: SHOW_COUNTS[showCount]!, songs };
  openShowRound();
}

/** Głosowanie na następny utwór: pierwszy wybiera się z listy, potem głosują wszyscy progami. */
function openShowRound(): void {
  const plan = setRun?.show ?? showPlan;
  if (!plan) return;
  const index = setRun ? setRun.items.length : 0;
  const proposals = propose(showSongs(), new Set(setRun?.items.map((x) => x.entry.id)));
  if (!proposals.length) return openSetlistSummary();
  const lanes = setRun?.mp && mp ? mp.lanes : [];
  showScreen.start({
    proposals,
    index,
    total: plan.total,
    voters: lanes.map((L) => ({ name: L.name, color: L.color })),
    keyVote: (code) => {
      for (const L of lanes) {
        if (setRun!.mp!.players[L.slot]?.device !== 'keyboard') continue;
        const fret = FRET_ACTIONS.findIndex((a) => L.controls.bindings.keyboard[a as GameAction].includes(code));
        if (fret >= 0) return { slot: lanes.indexOf(L), fret };
      }
      return null;
    },
    back: () => popScreen(),
    pick: (i) => {
      const entry = plan.songs.get(proposals[i]!.song.id)!;
      const p = partNear(entry, ...lastPartOf());
      popScreen();
      if (setRun) {
        setRun.items.push({ entry, part: p });
        return playSetItem(index);
      }
      if (multiMode) return openLobby(entry, p, [{ entry, part: p }]);
      choosePlayerAndPlay(entry, p, () => beginSetRun([{ entry, part: p }]), true);
    },
  });
  pushScreen(showScreen);
}
const lastPartOf = (): [string, string] => {
  const { instrument, difficulty } = prefs.lastPart(soloPlayer() ?? favoritesOwner());
  return [instrument, difficulty];
};

function cancelSetRun(): void {
  stopSetCountdown();
  setRun = null;
}


// --- Kampania (autor 2026-12-17/18, docs/kampania.md krok 3) ---
/** Grany utwór kampanii (null = zwykła gra). */
interface CampRun {
  fail: boolean;
  choice: ControlChoice;
  profileId: string;
  camp: CampaignState;
  song: CampaignSongRef & { stage: number };
  /** Występ między etapami (0.4.63). */
  gig?: CampaignGig;
}
/** Średni pasek publiczności z podejścia (premia za zadowolenie publiczności). */
let crowdSum = 0;
let crowdTime = 0;
/** Właśnie rozliczony występ: po wynikach historia idzie dalej od następnej strony. */
let campGigDone: CampaignGig | null = null;
/** Trwa pobieranie ducha przed grą. */
let campLoading = false;

/** `playSong` z kampanii nie kończy kampanii (jak `setlistStarting`). */
let campStarting = false;
/** Ostatni wynik zaliczył etap (po DALEJ ekran pokazuje nowy etap). */
let campCleared = false;
/** Kampanie należą do profilu głównego (pierwszego zalogowanego). */
const campProfile = () => profiles.sessions[0] ?? null;
/**
 * Ocena łatwiejszego poziomu wygenerowanego przez grę: część oceny najtrudniejszej prawdziwej partii
 * (mediany z biblioteki autora, 283 utwory na gitarę: 0,28 / 0,48 / 0,74).
 */
const GEN_RATING: Record<Difficulty, number> = { easy: 0.28, medium: 0.48, hard: 0.74, expert: 1 };

/** Partia kampanii w utworze (instrument i poziom kampanii; najpierw prawdziwa, potem wygenerowana). */
function campaignPartOf(entry: LibraryEntry, instrument: string, difficulty: string): Part | null {
  const parts = entry.parts.filter((p) => p.instrument === instrument && p.difficulty === difficulty);
  return parts.find((p) => !p.generated) ?? parts[0] ?? null;
}

/** Utwory do kampanii: gracza (bez wbudowanych, metronomu i ukrytych), z tą partią, także wygenerowaną „(auto)” (autor 2026-12-18). */
/** Pula zapisanej trasy: jej filtr i zawsze utwory, które już na niej są. */
function campaignPoolOf(c: CampaignState): TourCandidate[] {
  const all = campaignPool(c.instrument, c.difficulty);
  if (!c.pool) return all;
  const fits = new Set(campaignPool(c.instrument, c.difficulty, c.pool).map((x) => x.id));
  const onTour = new Set(c.songs.map((x) => x.id));
  return all.filter((x) => fits.has(x.id) || onTour.has(x.id));
}
function campaignPool(instrument: string, difficulty: string, filter: SongFilter = {}): TourCandidate[] {
  const pool: TourCandidate[] = [];
  const ctx = songSelect.filterContext();
  for (const e of library.entries) {
    if (!isPlayerSong(e, library.entries) || audioUnsupported(e) || library.isHidden(e) || !matchesFilter(e, filter, ctx)) continue;
    const p = campaignPartOf(e, instrument, difficulty);
    if (!p) continue;
    if (!p.generated && p.rating != null) {
      pool.push({ id: e.id, title: e.title, artist: e.artist, rating: p.rating });
      continue;
    }
    const top = Math.max(0, ...e.parts.filter((x) => x.instrument === instrument && !x.generated && x.rating != null).map((x) => x.rating!));
    if (top > 0) pool.push({ id: e.id, title: e.title, artist: e.artist, rating: top * GEN_RATING[difficulty as Difficulty] });
  }
  return pool;
}

/** Miejsce koncertu etapu: poziom miejsc według etapu, wybór z ziarna kampanii (zawsze to samo). */
function venueOf(c: { seed: number; stages: number }, stage: number): string {
  return tourVenue(c, stage, settings.language === 'pl' ? 'pl' : 'en');
}

/** Stan kampanii z serwera; utwory, których nie ma już w bibliotece, zamienia na podobne z tej samej części puli. */
async function loadCampaign(id: string): Promise<CampaignState> {
  const who = campProfile();
  if (!who) throw new Error('session');
  let c = await profiles.campaign(who.profile.id, id);
  const pool = campaignPoolOf(c);
  const stages = Array.from({ length: c.stages }, (_, s) => c.songs.filter((x) => x.stage === s).sort((a, b) => a.pos - b.pos).map((x) => x.id));
  const { tour, swaps } = repairTour({ stages, seed: c.seed }, pool);
  void tour;
  for (const [old, next] of swaps) {
    const song = next && pool.find((p) => p.id === next);
    // Zaliczony utwór usunięty z biblioteki zostaje na trasie z gwiazdkami i zarobkiem (0.6.9).
    if (!song || c.songs.find((x) => x.id === old)?.passed) continue;
    c = await profiles.updateCampaign(who.profile.id, id, { swap: { old, song: { id: song.id, title: song.title, artist: song.artist } } }).catch(() => c);
  }
  return c;
}

/** Utwory oddane w tej sesji: kolejne losowanie ich nie zwraca, póki są inne. */
const rerolledSongs = new Set<string>();

/** Wymiana utworu za 500 UC (autor 2026-12-18, 0.4.60): losowy z tej samej części puli; płaci i pilnuje konta serwer. */
async function rerollCampaignSong(c: CampaignState, s: CampaignSongState): Promise<{ camp: CampaignState } | { error: TKey }> {
  const who = campProfile();
  const free = rerollChoices(campaignPoolOf(c), c.stages, s.stage, new Set(c.songs.map((x) => x.id)), rerolledSongs);
  const pick = free[Math.floor(Math.random() * free.length)];
  if (!who) return { error: 'camp.loadErr' };
  if (!pick) return { error: 'camp.rerollNone' };
  if (c.rule === 'noswap') return { error: 'rule.noswapNo' };
  try {
    const camp = await profiles.updateCampaign(who.profile.id, c.id, { reroll: { old: s.id, song: { id: pick.id, title: pick.title, artist: pick.artist } } });
    rerolledSongs.add(s.id);
    menuNote(t('camp.rerolled', { song: pick.title }));
    return { camp };
  } catch {
    return { error: 'camp.loadErr' };
  }
}

const campaignScreen = new CampaignScreen(ui.root, {
  reroll: (c, s) => rerollCampaignSong(c, s),
  load: () => {
    const who = campProfile();
    return who ? profiles.campaigns(who.profile.id) : Promise.resolve({ campaigns: [], ultcoins: 0 });
  },
  open: (id) => loadCampaign(id),
  create: () => openNewCampaign(),
  band: () => openBand(),
  bus: (n) => busOf(n),
  bandHtml: () => {
    const b = prefs.band(campProfile()?.profile.id ?? null);
    return b ? `${bandSvg(b)}<span>${esc(b.name)}</span>` : `<span class="none">${esc(t('band.create'))}</span>`;
  },
  remove: async (id) => {
    const who = campProfile();
    if (!who) return;
    sfx('back');
    await profiles.deleteCampaign(who.profile.id, id).catch(() => sfx('error'));
  },
  play: (c, s, rival) => void playCampaignSong(c, s, { rival }),
  gig: (c, g) => (g.state === 'accepted' ? void playGig(c, g) : (sfx('confirm'), openStory(c, g.stage, 'gig'))),
  hasGig: (c, g) => !!gigEntry(c, g),
  rivals: async (c) => {
    const who = campProfile();
    const table = campTable();
    const list = who ? await profiles.campaignRivals(who.profile.id, c.id) : [];
    return new Map(list.filter((r) => r.table === table).map((r) => [r.id, { nick: r.nick, score: r.score }]));
  },
  stats: async (c) => {
    const who = campProfile();
    if (!who) throw new Error('session');
    return profiles.campaignStats(who.profile.id, c.id);
  },
  favoriteKeys: () => settings.favoriteKeys,
  has: (songId) => {
    const c = campaignScreen.camp;
    const e = library.entries.find((x) => x.id === songId);
    return !!e && !!c && !audioUnsupported(e) && !!campaignPartOf(e, c.instrument, c.difficulty);
  },
  venue: (c, stage) => venueOf(c, stage),
  length: (id) => library.entries.find((x) => x.id === id)?.lengthMs,
  owner: () => campProfile()?.profile.nick ?? '',
  back: () => (sfx('back'), popScreen()),
  story: (c, after) => (sfx('confirm'), openStory(c, after)),
  opened: (c) => showPendingStory(c),
  preview: (id) => void startPreview(library.entries.find((x) => x.id === id) ?? null),
  viewChanged: () => syncMenuMusic(),
  art: async (id) => (await library.entries.find((x) => x.id === id)?.art?.()) ?? null,
  info: (c, id) => {
    const entry = library.entries.find((x) => x.id === id);
    const p = entry && campaignPartOf(entry, c.instrument, c.difficulty);
    if (!entry || !p) return null;
    return { entry, part: p, best: bestScore(campProfile()?.scores ?? {}, scoreKey(id, p.instrument, p.difficulty), campTable()) };
  },
  record: async (c, id) => (await profiles.board(scoreKey(id, c.instrument, c.difficulty))).find((r) => tableOf(r) === campTable()) ?? null,
  sfx,
});

/** Historyjki między etapami (0.4.58): po zaliczonym etapie same, potem na życzenie (Del / żółty próg na etapie). */
const campStory = new CampaignStoryScreen(ui.root, {
  venue: (c, stage) => venueOf(c, stage),
  lang: () => (settings.language === 'pl' ? 'pl' : 'en'),
  festSongs: (c, stage) => festFor(c, stage),
  road: async (c, stage, choice) => {
    const who = campProfile();
    if (!who) return { error: 'camp.loadErr' };
    const songs = choice === 'fest' ? festFor(c, stage)?.map((s) => ({ id: s.id, title: s.title, artist: s.artist })) : undefined;
    try {
      return { camp: await profiles.updateCampaign(who.profile.id, c.id, { road: { stage, choice, songs } }) };
    } catch {
      return { error: 'camp.loadErr' };
    }
  },
  bus: () => busOf(campaignScreen.tours),
  done: () => {
    // Ekran etapu pod spodem dostaje propozycję albo odpowiedź na nią.
    const c = campStory.state;
    if (c && campaignScreen.camp?.id === c.id) campaignScreen.update(c);
    popScreen();
  },
  length: (id) => library.entries.find((x) => x.id === id)?.lengthMs,
  has: (g, c) => !!gigEntry(c, g),
  answer: (c, g, accept) => answerGig(c, g, accept),
  playGig: (c, g) => void playGig(c, g),
  changed: () => syncMenuMusic(),
  sfx,
});
/** Utwory na festiwal: ta sama propozycja przy każdym otwarciu strony. */
function festFor(c: CampaignState, stage: number): TourCandidate[] | null {
  const used = new Set([...c.songs.map((s) => s.id), ...c.events.flatMap((e) => (e.type === 'gig' ? [e.song.id] : []))]);
  return festSongs(campaignPoolOf(c), c.stages, stage, used, c.songs.filter((s) => s.stage === stage).length, c.seed);
}
const bandColor = (): string => BAND_COLORS[prefs.band(campProfile()?.profile.id ?? null)?.color ?? 0];
function busOf(tours: number): { art: string; name: string; next: string } {
  const tier = busTier(tours);
  const need = BUS_AT[tier + 1];
  return { art: busSvg(tier, bandColor()), name: t(`bus.${tier}` as TKey), next: need === undefined ? t('bus.top') : t('bus.next', { n: need - tours }) };
}

/** Zespół gracza (0.6.22): nazwa, znak i kolor. */
const bandMenu = new ListMenu(ui.root, 'playerpick bandmenu', () => t('band.title'), [], () => (sfx('back'), popScreen()), () => sfx('move'));
bandMenu.hintKey = 'mods.hint';
bandMenu.subtitle = () => t('band.sub');
function openBand(): void {
  const who = campProfile()?.profile.id ?? null;
  if (!who) return sfx('error');
  sfx('confirm');
  const now: Band = { ...(prefs.band(who) ?? { name: '', logo: 0, color: 0 }) };
  const save = () => prefs.setBand(who, cleanBand(now));
  const step = (k: 'logo' | 'color', n: number, st: number) => ((now[k] = (now[k] + st + n) % n), save(), sfx('move'), bandMenu.render());
  const rename = () => {
    sfx('confirm');
    textPrompt.open(t('band.nameTitle'), now.name, (v) => {
      now.name = v.trim().slice(0, BAND_NAME_MAX);
      save();
      sfx('confirm');
      popScreen();
    });
    pushScreen(textPrompt);
  };
  bandMenu.items = [
    { label: () => t('band.name'), value: () => now.name || t('band.none'), run: rename },
    { label: () => t('band.logo'), value: () => '', valueIcon: () => bandSvg(now), run: () => step('logo', BAND_LOGOS.length, 1) },
    { label: () => t('band.color'), value: () => '', valueIcon: () => `<i class="band-c" style="background:${BAND_COLORS[now.color]}"></i>`, run: () => step('color', BAND_COLORS.length, 1) },
    { label: () => t('band.done'), run: () => (sfx('confirm'), popScreen()) },
  ];
  bandMenu.onAdjust = (st) => (bandMenu.selected === 1 ? step('logo', BAND_LOGOS.length, st) : bandMenu.selected === 2 ? step('color', BAND_COLORS.length, st) : undefined);
  bandMenu.selected = 0;
  pushScreen(bandMenu);
}

// Granie na żywo przez serwer (0.6.23): każdy przy swoim komputerze, bez modyfikatorów i bez przegranej; wynik zapisuje się jak zwykły.
let roomRun: { code: string; rules: RulesetId; loaded: boolean; sent: number } | null = null;
let roomStarting = false;
/** Prowadzący wybiera utwór w zwykłej liście. */
let roomPick = false;
const roomScores = new Map<string, { score: number; combo: number }>();
const roomBoard = new RoomBoard(ui.root);
const roomMe = (): (typeof profiles.sessions)[number] | undefined => profiles.sessions[0];
const roomScreen = new RoomScreen(ui.root, {
  sfx,
  me: () => roomMe()?.profile.nick ?? '',
  create: () => (sfx('confirm'), void roomAct('create', { rules: prefs.rules(roomMe()?.profile.id ?? null) }).then(roomPart)),
  join: (code) => (sfx('confirm'), void roomAct('join', { code }).then(roomPart)),
  typeCode: () => {
    sfx('confirm');
    textPrompt.open(t('room.codeTitle'), '', (v) => {
      popScreen();
      void roomAct('join', { code: v.trim().toUpperCase() }).then(roomPart);
    });
    pushScreen(textPrompt);
  },
  back: () => {
    sfx('back');
    if (!roomScreen.room) return popScreen();
    leaveRoom();
    void loadRooms();
  },
  rows: (r) => {
    const me = roomMe()!, id = me.profile.id, mine = r.players.find((p) => p.nick === me.profile.nick);
    if (!mine) return [];
    const host = r.host === mine.nick, busy = r.phase !== 'lobby';
    const entry = library.entries.find((e) => e.id === r.song?.id);
    const parts = entry?.parts ?? [];
    const set = (p: Partial<Part> & { ready?: boolean }) => void roomAct('set', p);
    const instruments = [...new Set(parts.map((p) => p.instrument))];
    const levels = DIFFICULTIES.filter((d) => parts.some((p) => p.instrument === mine.instrument && p.difficulty === d));
    const turn = <T,>(list: T[], cur: T, st: number): T => list[(Math.max(0, list.indexOf(cur)) + st + list.length) % list.length]!;
    const choice = prefs.lastChoice(id), choices = prefs.choicesFor(id);
    const control = (st: number) => {
      const i = choices.findIndex((c) => choiceKey(c) === choiceKey(choice));
      prefs.remember(id, choices[(Math.max(0, i) + st + choices.length) % choices.length]!);
    };
    const strum = () => ((choice.cp.gamepadMode = !choice.cp.gamepadMode), prefs.save(choice.owner));
    const instrument = (st: number) => {
      const inst = turn(instruments, mine.instrument, st);
      const p = partNear(entry!, inst, mine.difficulty);
      if (p) set({ instrument: p.instrument, difficulty: p.difficulty });
    };
    const level = (st: number) => set({ difficulty: turn(levels, mine.difficulty, st) });
    const others = r.players.filter((p) => p !== mine);
    const start: RoomRow = host
      ? { label: t('room.start'), main: true, off: busy || !entry || !others.length || others.some((p) => !p.ready), run: () => (sfx('confirm'), void roomAct('start')) }
      : { label: t(mine.ready ? 'room.unready' : 'room.imReady'), main: true, off: busy || !entry, run: () => (sfx('confirm'), set({ ready: !mine.ready })) };
    return [
      start,
      {
        label: t('room.song'),
        value: r.song ? `${r.song.title}${entry ? '' : ` · ${t('room.missing')}`}` : t(host ? 'room.choose' : 'room.hostPicks'),
        off: !host || busy,
        run: () => {
          sfx('confirm');
          roomPick = true;
          multiMode = false;
          pushScreen(songSelect);
        },
      },
      { label: t('rules.row'), value: t(`rules.${r.rules}`), off: !host || busy, run: () => void roomAct('rules', { rules: r.rules === 'classic' ? 'simple' : 'classic' }), step: () => void roomAct('rules', { rules: r.rules === 'classic' ? 'simple' : 'classic' }) },
      { label: t('room.part'), value: t(`inst.${mine.instrument}`), off: busy || instruments.length < 2, run: () => instrument(1), step: instrument },
      { label: t('room.level'), value: t(`diff.${mine.difficulty}`), off: busy || levels.length < 2, run: () => level(1), step: level },
      { label: t('ps.controls'), value: prefs.label(choice, id), run: () => control(1), step: control },
      { label: t('ps.mode'), value: t(choice.cp.gamepadMode ? 'cp.mode.pad' : 'cp.mode.strum'), run: strum, step: strum },
      { label: t('room.leave'), run: () => (sfx('back'), leaveRoom(), void loadRooms()) },
    ];
  },
});

/** Prośba do serwera; odmowa pokazuje powód na ekranie pokoju. */
async function roomAct(action: string, more: Record<string, unknown> = {}): Promise<boolean> {
  const me = roomMe();
  if (!me) return false;
  try {
    const r = await profiles.room(me.profile.id, { ...more, action, client: LIVE_CLIENT });
    if (r.room !== undefined) onRoom(r.room);
    return true;
  } catch (e) {
    if (action === 'score') return false;
    const code = (e as Error).message;
    roomScreen.note = t(code === 'full' ? 'room.errFull' : code === 'busy' ? 'room.errBusy' : code === 'none' ? 'room.errNone' : 'room.err');
    if (code === 'none' && roomScreen.room) roomScreen.set(null);
    if (roomScreen.isOpen) roomScreen.render();
    return false;
  }
}
/** Po wejściu do pokoju: partia i poziom, na których ostatnio grał ten gracz. */
function roomPart(ok: boolean): void {
  const p = prefs.lastPart(roomMe()?.profile.id ?? null);
  if (ok && p) void roomAct('set', { instrument: p.instrument, difficulty: p.difficulty });
}
async function loadRooms(): Promise<void> {
  const me = roomMe();
  if (!me || roomScreen.room) return;
  roomScreen.list = await profiles.rooms(me.profile.id).catch(() => []);
  if (roomScreen.isOpen) roomScreen.render();
}
function openRooms(): void {
  roomScreen.note = '';
  roomScreen.list = null;
  pushScreen(roomScreen);
  void loadRooms();
}
// Lista pokoi odświeża się sama, dopóki jest na ekranie.
window.setInterval(() => top() === roomScreen && !roomScreen.room && void loadRooms(), 3000);
function leaveRoom(): void {
  roomRun = null;
  roomPick = false;
  roomBoard.stop();
  if (!roomScreen.room) return;
  roomScreen.set(null);
  void roomAct('leave');
}
/** Powrót do pokoju po utworze. */
function openRoom(): void {
  roomRun = null;
  roomBoard.stop();
  player.pause();
  mode = 'menu';
  mainMenu.reset();
  setStack([mainMenu, roomScreen]);
}
function pickRoomSong(entry: LibraryEntry, p: Part): void {
  sfx('confirm');
  popScreen();
  prefs.setLastPart(roomMe()?.profile.id ?? null, p);
  void roomAct('song', { song: { id: entry.id, title: entry.title, artist: entry.artist } }).then((ok) => ok && void roomAct('set', { instrument: p.instrument, difficulty: p.difficulty }));
}
/** Ostatni stan pokoju; odpowiedź na własną prośbę i to samo zdarzenie z kanału mogą przyjść w dowolnej kolejności. */
function onRoom(room: Room | null): void {
  const before = roomScreen.room;
  if (!room && roomRun) return;
  roomScreen.note = '';
  roomScreen.set(room);
  if (!room) return;
  const me = roomMe();
  const mine = room.players.find((p) => p.nick === me?.profile.nick);
  // Nowy utwór może nie mieć wybranej partii: bierzemy najbliższą.
  if (mine && room.song && room.phase === 'lobby') {
    const e = library.entries.find((x) => x.id === room.song!.id);
    const near = e && partNear(e, mine.instrument, mine.difficulty);
    if (near && (near.instrument !== mine.instrument || near.difficulty !== mine.difficulty)) void roomAct('set', { instrument: near.instrument, difficulty: near.difficulty });
  }
  if (room.last && before?.phase === 'playing' && room.phase === 'lobby' && top() === results) {
    const at = room.last.players.findIndex((p) => p.nick === me?.profile.nick);
    if (at >= 0) menuNote(t('room.final', { n: at + 1, total: room.last.players.length }));
  }
  if (room.phase === 'loading' && before?.phase !== 'loading' && mine && !mine.loaded && !mine.done && !roomRun) startRoomSong(room, mine);
}
function startRoomSong(room: Room, mine: RoomPlayer): void {
  const me = roomMe()!, entry = library.entries.find((e) => e.id === room.song?.id), p = entry && partNear(entry, mine.instrument, mine.difficulty);
  if (!entry || !p) return void roomAct('done', { failed: true });
  const choice = prefs.lastChoice(me.profile.id);
  disposeMp();
  roomPick = false;
  playerId = me.profile.id;
  activeGhost = null;
  songChoice = { player: soloPlayer(), key: choiceKey(choice) };
  roomRun = { code: room.code, rules: room.rules, loaded: false, sent: 0 };
  roomScores.clear();
  roomBoard.start(room.players.map((x) => x.nick), me.profile.nick);
  applySettings();
  roomStarting = true;
  playSong(entry, p);
  roomStarting = false;
}
/** Utwór jest gotowy: mówimy o tym serwerowi i czekamy na resztę. */
function roomGo(): boolean {
  if (!roomRun) return true;
  if (!roomRun.loaded) {
    roomRun.loaded = true;
    void roomAct('loaded');
    hud.toast(t('room.waitAll'), 40000);
  }
  if (roomScreen.room?.phase === 'loading') return false;
  hud.toast(t('room.go'), 1500);
  return true;
}
function roomFrame(now: number): void {
  if (!roomRun || (mode !== 'play' && mode !== 'paused')) {
    if (!roomBoard.el.hidden) roomBoard.stop();
    return;
  }
  const me = roomMe()?.profile.nick;
  if (now - roomRun.sent > 1000 && player.playing && !resultShown) {
    roomRun.sent = now;
    void roomAct('score', { score: judge.stats.score, combo: judge.stats.combo, stars: starsFor(judge.starScore, baseScore, judge.rules) });
  }
  roomBoard.update(now, (roomScreen.room?.players ?? []).map((p) => {
    const s = p.nick === me ? { score: Math.floor(judge.stats.score), combo: judge.stats.combo } : (p.done ?? roomScores.get(p.nick));
    return { nick: p.nick, score: s?.score ?? 0, combo: s && 'combo' in s ? s.combo : 0, out: !!p.done };
  }));
}
/** Obejrzane w tej sesji: odpowiedź serwera sprzed oznaczenia nie otwiera historyjki drugi raz. */
const storySeen = new Set<string>();

function openStory(c: CampaignState, after: number, from: 'start' | 'gig' | 'afterGig' = 'start'): void {
  menuAudio.stopPreview();
  campStory.open(c, after, from);
  pushScreen(campStory);
  void offerGig(c, after).then((fresh) => fresh && campStory.update(fresh));
}

/** Utwór występu w bibliotece (z partią na poziomie występu). */
function gigEntry(c: CampaignState, g: CampaignGig): { entry: LibraryEntry; part: Part } | null {
  const entry = library.entries.find((e) => e.id === g.song.id);
  const p = entry && !audioUnsupported(entry) ? campaignPartOf(entry, c.instrument, g.difficulty) : null;
  return entry && p ? { entry, part: p } : null;
}

/**
 * Propozycja występu po ostatnio zaliczonym etapie (0.4.63): utwór losuje gra, resztę ustala i zapisuje serwer.
 * null = już jest, nie ten etap, brak utworu albo sieci.
 */
async function offerGig(c: CampaignState, after: number): Promise<CampaignState | null> {
  const who = campProfile();
  if (!who || after < 1 || after !== (c.finished ? c.stages : c.stage) || gigAfter(c, after)) return null;
  const table = campTable();
  const used = new Set([...c.songs.map((s) => s.id), ...c.events.flatMap((e) => (e.type === 'gig' ? [e.song.id] : []))]);
  try {
    let pick: TourCandidate | null;
    if (after >= c.stages) pick = pickFinaleSong(campaignPool(c.instrument, harderLevel(c.difficulty as Difficulty)), c.difficulty === 'expert', used);
    else {
      const bet = eventKind(c.seed, after, c.stages, c.events.flatMap((e) => (e.type === 'gig' ? [e.kind] : []))) === 'bet';
      const rivals = bet ? new Set((await profiles.campaignRivals(who.profile.id, c.id)).filter((r) => r.table === table).map((r) => r.id)) : null;
      pick = pickEventSong(campaignPoolOf(c), c.stages, after, used, rivals);
    }
    if (!pick) return null;
    const id = pick.id;
    const lengthMs = library.entries.find((e) => e.id === id)?.lengthMs;
    return await profiles.campaignGig(who.profile.id, c.id, { stage: after, song: { id, title: pick.title, artist: pick.artist }, table, lengthMs, more: true });
  } catch {
    return null;
  }
}

async function answerGig(c: CampaignState, g: CampaignGig, accept: boolean): Promise<{ camp: CampaignState } | { error: TKey }> {
  const who = campProfile();
  if (!who) return { error: 'camp.loadErr' };
  try {
    const camp = await profiles.campaignGig(who.profile.id, c.id, { stage: g.stage, accept });
    if (campaignScreen.camp?.id === camp.id) campaignScreen.update(camp);
    return { camp };
  } catch (e) {
    return { error: (e as { code?: string }).code === 'money' ? 'gig.poor' : 'camp.loadErr' };
  }
}

/** Ostatni zaliczony etap bez obejrzanej historyjki: pokaż ją (tylko znad ekranu etapu). */
function showPendingStory(c: CampaignState): void {
  if (top() !== campaignScreen || campaignScreen.view !== 'stage') return;
  const todo = c.events.filter((e): e is CampaignStageEvent => e.type === 'stage' && !e.seen && !storySeen.has(`${c.id}:${e.stage}`));
  const last = todo[todo.length - 1];
  if (!last) return void showMissingGig(c);
  const who = campProfile();
  for (const e of todo) {
    storySeen.add(`${c.id}:${e.stage}`);
    if (who) void profiles.updateCampaign(who.profile.id, c.id, { seen: e.stage }).catch(() => undefined);
  }
  openStory(c, last.stage);
}

/** Historyjka obejrzana, ale propozycji po niej nie było (kampanie sprzed 0.4.63, chwilowy brak sieci): przychodzi teraz sama. */
async function showMissingGig(c: CampaignState): Promise<void> {
  const after = c.finished ? c.stages : c.stage;
  const fresh = await offerGig(c, after);
  if (!fresh || top() !== campaignScreen || campaignScreen.view !== 'stage' || campaignScreen.camp?.id !== c.id) return;
  campaignScreen.update(fresh);
  openStory(fresh, after, 'gig');
}

/** Tabela wyników kampanii: tryb strumu gracza, zawsze bez modyfikatorów. */
const campaignChoices = new Map<string, ControlChoice>();
const campaignFail = new Map<string, boolean>();
function campaignChoice(id: string) {
  const list = prefs.choicesFor(id);
  const last = prefs.lastChoice(id);
  const saved = campaignChoices.get(id);
  const current = list.find(c => choiceKey(c) === choiceKey(last)) ?? last;
  return saved && choiceKey(saved) === choiceKey(current) ? { ...current, cp: { ...current.cp, gamepadMode: saved.cp.gamepadMode } } : current;
}
const campTable = (): string => {
  const who = campProfile();
  const cp = campRun?.choice.cp ?? (who && campaignChoice(who.profile.id).cp);
  const strum = cp ? !cp.gamepadMode : currentTable().startsWith('strum');
  return tableOf({ strum, mods: withRuleset('', cleanCampRules((campRun?.camp ?? campaignScreen.camp)?.rules)) });
};
const campControls = new ListMenu(ui.root, 'playerpick', () => t('ps.controls'), [],
  () => (sfx('back'), popScreen()), () => sfx('move'));

function openCampaigns(): void {
  if (!campProfile()) return sfx('error');
  campaignScreen.openList();
  pushScreen(campaignScreen);
}

/** Po utworze kampanii (DALEJ, WYJDŹ z przegranej, pauza): ekran etapu z aktualnym stanem. */
function openCampaignAfterSong(): void {
  player.pause();
  menuAudio.stopPreview();
  // Ekran ma najświeższy stan (`update` po każdym wyniku); potem jeszcze raz z serwera, gdyby wynik szedł w tle.
  const seen = campaignScreen.camp;
  const c = seen && (!campRun || seen.id === campRun.camp.id) ? seen : (campRun?.camp ?? null);
  // Właśnie zaliczony etap: pokazujemy nowy etap, inaczej etap zagranego utworu z nim zaznaczonym.
  const played = campCleared ? undefined : campRun?.song.id;
  campCleared = false;
  const gig = campRun?.gig;
  const gigDone = campGigDone;
  campGigDone = null;
  campRun = null;
  disposeMp();
  mode = 'menu';
  if (c) campaignScreen.showCampaign(c, played, gig && Math.min(gig.stage, c.stages - 1));
  else campaignScreen.openList();
  setStack([mainMenu, campaignScreen]);
  // Po rozliczonym występie dalszy ciąg historii: nowe miejsce albo koniec trasy.
  if (c && gigDone && (gigDone.kind === 'finale' || gigDone.stage === c.stage)) openStory(c, gigDone.stage, 'afterGig');
  else if (c) showPendingStory(c);
  const who = campProfile();
  if (c && who)
    void profiles
      .campaign(who.profile.id, c.id)
      .then((fresh) => {
        if (campaignScreen.camp?.id !== fresh.id) return;
        campaignScreen.update(fresh);
        showPendingStory(fresh);
      })
      .catch(() => undefined);
}

/** Duch rywala: przebieg o tym wyniku albo najlepszy innego gracza w trybie strumu gracza, bez modyfikatorów. */
async function rivalGhost(key: string, score?: number): Promise<Ghost | null> {
  const me = campProfile()?.profile.nick;
  const list = (await profiles.ghosts(key).catch(() => [])).filter((g) => g.nick !== me && g.table === campTable() && g.timeline.length).sort((a, b) => b.score - a.score);
  return list.find((g) => g.score === score) ?? list[0] ?? null;
}

const playGig = (c: CampaignState, g: CampaignGig): Promise<void> => playCampaignSong(c, { ...g.song, stage: Math.min(g.stage, c.stages - 1) }, { gig: g, rival: g.kind === 'bet' });

/** Urządzenie, którym właściciel kampanii gra w tym profilu sterowania. */
function deviceFor(choice: ControlChoice): Pick<LobbyPlayer, 'device' | 'padIndex'> {
  const pads = input.pads();
  const { keyboard, gamepad } = choice.cp.bindings;
  const pad = gamepad.fret0.length > 0 && pads.length > 0 && (!keyboard.fret0.length || currentDevice() === 'gamepad');
  return pad ? { device: 'gamepad', padIndex: pads[0].index } : { device: 'keyboard', padIndex: null };
}

async function playCampaignSong(c: CampaignState, s: CampaignSongRef & { stage: number }, opts: { gig?: CampaignGig; rival?: boolean } = {}): Promise<void> {
  const who = campProfile();
  const entry = library.entries.find((e) => e.id === s.id);
  const p = entry && campaignPartOf(entry, c.instrument, opts.gig?.difficulty ?? c.difficulty);
  if (!who || !entry || !p || campLoading) return sfx('error');
  const id = who.profile.id;
  const list = prefs.choicesFor(id);
  const selected = campaignChoice(id);
  campControls.subtitle = () => entry.title;
  let index = Math.max(0, list.findIndex(cp => choiceKey(cp) === choiceKey(selected)));
  let pad = selected.cp.gamepadMode;
  let fail = campaignFail.get(id) ?? true;
  const choose = (): ControlChoice => {
    const source = list[index];
    const choice = { ...source, cp: { ...source.cp, gamepadMode: pad } };
    campaignChoices.set(id, choice);
    prefs.remember(id, source);
    campaignFail.set(id, fail);
    popScreen();
    return choice;
  };
  const start = () => void begin(choose());
  // Znajomi w utworze kampanii (autor 2026-12-23): trasa jest właściciela, każdy zarabia za swoją grę.
  const friends = () => {
    const choice = choose();
    openLobby(entry, p, null, {
      owner: { ...deviceFor(choice), controls: choiceKey(choice), playerId: id, instrument: p.instrument, difficulty: p.difficulty, mods: {} },
      choice,
      fail,
      rules: cleanCampRules(c.rules),
    }, (memory) => void begin(choice, memory));
  };
  campControls.items = [
    {
      label: () => t('ps.controls'), value: () => prefs.label(list[index], id),
      valueIcon: () => deviceIcon(profileDevice(list[index].cp, onlyGuitarPad())),
      list: () => ({ labels: list.map(c => prefs.label(c, id)), cur: index, pick: i => { index = i; } }),
      run: start,
    },
    {
      label: () => t('ps.mode'), value: () => t(pad ? 'cp.mode.pad' : 'cp.mode.strum'),
      valueIcon: () => strumIcon(!pad),
      list: () => ({ labels: [t('cp.mode.strum'), t('cp.mode.pad')], cur: +pad, pick: i => { pad = i === 1; } }),
      run: start,
    },
    {
      label: () => t('fail.row'), value: () => t(fail ? 'fail.on' : 'fail.off'),
      list: () => ({ labels: [t('fail.on'), t('fail.off')], cur: fail ? 0 : 1, pick: i => { fail = i === 0; } }),
      run: start,
    },
    // Pojedynek z rywalem jest jeden na jednego.
    ...(opts.rival ? [] : [{ label: () => t('camp.friends'), run: friends }]),
    { label: () => t('ps.play'), run: start },
  ];
  campControls.onAdjust = step => {
    switch (campControls.selected) {
      case 0: index = (index + step + list.length) % list.length; break;
      case 1: pad = !pad; break;
      case 2: fail = !fail; break;
      default: return;
    }
    sfx('move');
    campControls.render();
  };
  campControls.selected = campControls.items.length - 1;
  pushScreen(campControls);
  async function begin(choice: ControlChoice, memory?: LobbyMemory) {
    if (!who || !entry || !p || campLoading || who !== campProfile()) return;
    sfx('confirm');
    const gKey = scoreKey(entry.id, p.instrument, p.difficulty);
    let ghost: Ghost | null = null;
    if (opts.rival) {
      const from = top();
      campLoading = true;
      ghost = await rivalGhost(gKey, opts.gig?.rival?.score);
      campLoading = false;
      // Gracz wyszedł z ekranu, zanim przyszedł duch.
      if (top() !== from) return;
    }
    disposeMp();
    multiMode = false;
    playerId = who.profile.id;
    activeGhost = ghost && { key: gKey, ghost };
    campRun = { choice, fail: memory ? memory.fail !== false : fail, profileId: who.profile.id, camp: c, song: s, gig: opts.gig };
    applySettings();
    campCleared = false;
    campGigDone = null;
    void profiles.campaignPlay(who.profile.id, c.id, s.id);
    campStarting = true;
    try {
      const mods = gigMods(opts.gig?.kind);
      if (memory) startMp(entry, { ...memory, mode: 'versus', tempo: tempoOf(mods), players: memory.players.map((x) => ({ ...x, mods })) });
      else playSong(entry, p);
    } finally {
      campStarting = false;
    }
  }
}

/** Napis kampanii na wynikach, solo albo ze znajomymi. */
function campNote(text: string): void {
  if (top() === results) results.setNote(text);
  else if (top() === mpResults) mpResults.setNote(text);
}

/** Wynik utworu do kampanii: serwer liczy wypłatę i etap; napis na wynikach i nowy stan ekranu etapu. */
async function submitCampaignResult(run: CampRun, body: { failed?: boolean; stars?: number; score?: number; accuracy?: number; crowd?: number; rivalScore?: number }): Promise<void> {
  try {
    const r = await profiles.campaignResult(run.profileId, run.camp.id, { songId: run.song.id, gig: run.gig?.stage, lengthMs: library.entries.find((e) => e.id === run.song.id)?.lengthMs, ...body });
    run.camp = r.campaign;
    if (r.cleared && !r.finished) campCleared = true;
    if (r.gig && !r.settled && r.gig.state !== 'accepted') campGigDone = r.gig;
    campaignScreen.update(r.campaign);
    showPendingStory(r.campaign);
    if (body.failed) return;
    const mine = mp && mpResults.data?.rows.find((_, i) => mp!.lanes[i]?.playerId === run.profileId);
    if (mine) mpResults.setPaid(mine, r.paid + r.rival);
    if (r.gig) {
      const uc = formatScore(r.paid);
      const note = r.settled
        ? t('camp.noteSettled')
        : r.gig.kind === 'charity'
          ? t('camp.noteCharity', { pct: Math.round(r.gig.stars * CHARITY_FAME * 100) })
          : r.gig.kind === 'bet'
            ? t(r.gig.state === 'done' ? 'camp.noteBetWon' : 'camp.noteBetLost', { uc })
            : t('camp.noteGig', { kind: t(`gig.k.${r.gig.kind}` as TKey), uc });
      return campNote(note);
    }
    const stage = run.song.stage + 1;
    const songs = r.campaign.songs.filter((x) => x.stage === run.song.stage);
    const vars = { stage, uc: formatScore(r.paid), stars: stageStars(songs), need: STAGE_STARS };
    let note = t(r.paid ? 'camp.notePaid' : 'camp.noteNoPay', vars);
    if (r.finished) note = t('camp.noteFinished', { uc: formatScore(r.campaign.ultcoins) });
    else if (r.short) note = t('rule.short');
    else if (r.cleared) note = t('camp.noteCleared', { stage: r.cleared, uc: formatScore(r.sponsor) });
    if (r.rival) note += ` · ${t('camp.noteRival', { uc: formatScore(r.rival) })}`;
    else if (body.rivalScore && (body.score ?? 0) <= body.rivalScore) note += ` · ${t('camp.noteRivalLost')}`;
    campNote(note);
  } catch {
    if (!body.failed) campNote(t('camp.noteErr'));
  }
}

/** NOWA KAMPANIA: nazwa (losowa tematyczna albo własna), instrument, poziom, ZACZNIJ TRASĘ. */
// --- Wykryta gitara (0.6.1, autor 2026-12-25): raz proponujemy gotowy profil, zapisanych nie ruszamy ---
let guitarFound = '';
const guitarMenu = new ListMenu(ui.root, 'playerpick guitarmenu', () => t('gtr.title'), [], () => (sfx('back'), popScreen()), () => sfx('move'));
guitarMenu.subtitle = () => guitarFound;
let guitarCheckAt = 0;
/** Sprzęt widziany przy poprzednim sprawdzeniu; null = jeszcze nie sprawdzano. */
let padsSeen: Set<string> | null = null;
/** Dymek „… została podłączona”: tylko w menu, w trakcie utworu nowy sprzęt zapamiętujemy po cichu. */
function watchPads(): void {
  const now = new Map([...allGamepads()].filter((g): g is Gamepad => !!g && g.connected).map((g) => [`${g.index}|${g.id}`, g.id]));
  if (padsSeen && mode === 'menu') for (const [key, id] of now) if (!padsSeen.has(key)) {
    const model = guitarOf(id);
    const name = model?.name ?? (id.replace(/\s*\(.*$/, '').trim() || t('pad.unknown'));
    live.show({ type: 'pad', guitar: !!model || isGuitarId(id), name });
  }
  padsSeen = new Set(now.keys());
}
function checkGuitar(now: number): void {
  checkLostPads(now);
  if (now < guitarCheckAt) return;
  guitarCheckAt = now + 1000;
  watchPads();
  if (top() !== mainMenu || mode !== 'menu') return;
  if (checkRules()) return;
  const gp = allGamepads().find((g) => g && g.connected && (guitarOf(g.id) || looksLikeGuitar(g)));
  if (!gp) return;
  const model = guitarOf(gp.id);
  const key = model?.key || idsOf(gp.id) || model?.name || gp.id.slice(0, 80);
  const owner = prefs.owner(soloPlayer());
  const mine = prefs.controlsOf(owner);
  const named = guitarProfileName(model);
  // Gotowy profil z wersji 0.6.7 nazywał się po prostu „Gitara”: dostaje nazwę podłączonej gitary.
  const plain = mine.filter((p) => p.template === 'guitar' && !p.name);
  if (named && plain.length === 1 && !mine.some((p) => p.name === named)) {
    plain[0]!.name = named;
    prefs.save(owner);
    applySettings();
  }
  if (settings.guitarsAsked.includes(key) || mine.some((p) => p.name === named || (!named && profileDevice(p) === 'guitar'))) return;
  settings.guitarsAsked.push(key);
  saveSettings(settings);
  guitarFound = model?.name ?? t('gtr.looks');
  guitarMenu.items = [
    {
      label: () => t('gtr.yes'),
      run: () => {
        popScreen();
        const list = prefs.controlsOf(owner);
        if (list.length >= MAX_CONTROL_PROFILES) return menuNote(t('gtr.full', { n: list.length }), 5000);
        const cp = newControlProfile('guitar');
        cp.name = named;
        list.push(cp);
        prefs.save(owner);
        prefs.remember(soloPlayer(), { owner, cp });
        applySettings();
        sfx('confirm');
        menuNote(t('gtr.added', { name: named ?? t('cp.default.guitar') }), 5000);
      },
    },
    { label: () => t('gtr.no'), run: () => (sfx('back'), popScreen()) },
  ];
  guitarMenu.selected = 0;
  pushScreen(guitarMenu);
}

// --- Nowe zasady trafień (0.6.7, autor 2026-12-25): raz mówimy, co się zmieniło, i proponujemy kalibrację ---
let rulesOld = false;
const rulesMenu = new ListMenu(ui.root, 'playerpick rulesmenu', () => t(rulesOld ? 'rules.newTitle' : 'rules.calTitle'), [], () => (sfx('back'), popScreen()), () => sfx('move'));
rulesMenu.subtitle = () => t(rulesOld ? 'rules.newText' : 'rules.calText');
function checkRules(): boolean {
  const owner = prefs.owner(soloPlayer());
  if (prefs.rulesSeen(owner)) return false;
  prefs.setRulesSeen(owner);
  const table = owner ? (profiles.session(owner)?.scores ?? {}) : scores;
  rulesOld = Object.keys(table).length > 0;
  if (!rulesOld && prefs.calibration(owner) !== 0) return false;
  rulesMenu.items = [
    ...(rulesOld ? [{ label: () => t('rules.keep'), run: () => (sfx('confirm'), popScreen()) }] : []),
    { label: () => t('rules.calibrate'), run: () => (popScreen(), enterCalibration(owner, 'audio')) },
    rulesOld
      ? { label: () => t('rules.back'), run: () => (prefs.setRules(owner, 'simple'), applySettings(), sfx('back'), popScreen(), menuNote(t('rules.backDone'), 4000)) }
      : { label: () => t('rules.skip'), run: () => (sfx('back'), popScreen()) },
  ];
  rulesMenu.selected = 0;
  pushScreen(rulesMenu);
  return true;
}

const campNewMenu = new ListMenu(ui.root, 'playerpick campnew', () => t('camp.newTitle'), [], () => (sfx('back'), popScreen()), () => sfx('move'));
campNewMenu.subtitle = () => t('camp.newSub');
campNewMenu.hintKey = 'camp.newHint';

function openNewCampaign(): void {
  const who = campProfile();
  if (!who) return sfx('error');
  sfx('confirm');
  const lang = () => (settings.language === 'pl' ? 'pl' : 'en');
  // Nazwy bez powtórzeń w kampaniach gracza, dopóki starczy (lista z serwera przy otwarciu).
  const used = new Set<number>();
  let nameIdx = pickUnused(CAMPAIGN_NAMES, used).index;
  let custom: string | null = null;
  void profiles
    .campaigns(who.profile.id)
    .then((r) => {
      const names = new Set(r.campaigns.map((c) => c.name.toLocaleLowerCase()));
      CAMPAIGN_NAMES.forEach((n, i) => (names.has(n.pl.toLocaleLowerCase()) || names.has(n.en.toLocaleLowerCase())) && used.add(i));
      if (!custom && used.has(nameIdx)) nameIdx = pickUnused(CAMPAIGN_NAMES, used).index;
      if (top() === campNewMenu) campNewMenu.render();
    })
    .catch(() => undefined);
  const name = () => custom ?? CAMPAIGN_NAMES[nameIdx]![lang()];
  const reroll = () => {
    custom = null;
    used.add(nameIdx);
    nameIdx = pickUnused(CAMPAIGN_NAMES, used).index;
  };
  const last = prefs.lastPart(who.profile.id);
  const insts = INSTRUMENTS.filter((i): i is Exclude<Instrument, 'coop'> => i !== 'coop');
  const diffs: Difficulty[] = ['easy', 'medium', 'hard', 'expert'];
  let inst = insts.find((i) => i === last.instrument) ?? 'guitar';
  let diff: Difficulty = last.difficulty as Difficulty;
  if (!diffs.includes(diff)) diff = 'medium';
  let rules: RulesetId = prefs.rules(who.profile.id);
  let poolFilter: SongFilter = {};
  let rule: TourRule | undefined;
  const ruleList = [undefined, 'noswap', 'blue'] as const;
  const ruleName = (r: TourRule | undefined) => (r ? `${t(`rule.${r}`)} · ${t('rule.pay', { mult: TOUR_RULES[r].toLocaleString(settings.language === 'pl' ? 'pl-PL' : 'en-US') })}` : t('rule.none'));
  const poolSize = () => campaignPool(inst, diff, poolFilter).length;
  const rows: ((st: number) => void)[] = [];
  const items: MenuItem[] = [];
  items.push({
    label: () => t('camp.name'),
    value: () => name(),
    run: () =>
      (textPrompt.open(t('camp.nameTitle'), name(), (v) => {
        custom = v;
        sfx('confirm');
        popScreen();
      }),
      pushScreen(textPrompt)),
  });
  rows.push(() => reroll());
  items.push({
    label: () => t('camp.instrument'),
    value: () => t(`inst.${inst}` as Key),
    run: () => undefined,
    list: () => ({ labels: insts.map((i) => `${t(`inst.${i}` as Key)} (${campaignPool(i, diff, poolFilter).length})`), cur: insts.indexOf(inst), pick: (i) => (inst = insts[i]!) }),
  });
  rows.push((st) => (inst = insts[(insts.indexOf(inst) + st + insts.length) % insts.length]!));
  items.push({
    label: () => t('camp.difficulty'),
    value: () => t(`diff.${diff}` as Key),
    run: () => undefined,
    list: () => ({ labels: diffs.map((d) => `${t(`diff.${d}` as Key)} (${campaignPool(inst, d, poolFilter).length})`), cur: diffs.indexOf(diff), pick: (i) => (diff = diffs[i]!) }),
  });
  rows.push((st) => (diff = diffs[(diffs.indexOf(diff) + st + diffs.length) % diffs.length]!));
  items.push({
    label: () => t('rules.row'),
    value: () => t(`rules.${rules}`),
    run: () => undefined,
    list: () => ({ labels: RULESETS.map((x) => `${t(`rules.${x}`)} · ${t(`rules.${x}.camp`)}`), cur: RULESETS.indexOf(rules), pick: (i) => (rules = RULESETS[i]!) }),
  });
  rows.push(() => (rules = rules === 'classic' ? 'simple' : 'classic'));
  items.push({
    label: () => t('camp.songs'),
    value: () => {
      const n = poolSize();
      const shape = tourShape(n);
      return shape ? t('camp.songsN', { n, stages: shape.stages }) : t('camp.tooFew', { n, min: MIN_SONGS });
    },
    run: () => {
      sfx('confirm');
      filterScreen.start({
        songs: songSelect.filterSongs(),
        ctx: songSelect.filterContext(),
        filter: poolFilter,
        groups: ['extra', 'genre', 'decade', 'list', 'length'],
        done: (f) => ((poolFilter = f), popScreen()),
      });
      pushScreen(filterScreen);
    },
  });
  rows.push(() => undefined);
  // Trasy z zasadą od drugiej kampanii (0.6.22).
  if (campaignScreen.tours > 0) {
    items.push({
      label: () => t('rule.row'),
      value: () => ruleName(rule),
      run: () => undefined,
      list: () => ({ labels: ruleList.map((r) => (r ? `${ruleName(r)} · ${t(`rule.${r}.d`)}` : ruleName(r))), cur: ruleList.indexOf(rule), pick: (i) => (rule = ruleList[i]) }),
    });
    rows.push((st) => (rule = ruleList[(ruleList.indexOf(rule) + st + ruleList.length) % ruleList.length]));
  }
  items.push({ label: () => t('camp.start'), run: () => void startNewCampaign() });
  let busy = false;
  async function startNewCampaign(): Promise<void> {
    if (busy) return;
    const pool = campaignPool(inst, diff, poolFilter);
    const tour = buildTour(pool, newSeed());
    if (!tour) {
      sfx('error');
      return menuNote(t('camp.tooFew', { n: pool.length, min: MIN_SONGS }));
    }
    busy = true;
    sfx('confirm');
    const byId = new Map(pool.map((p) => [p.id, p]));
    try {
      const c = await profiles.createCampaign(who!.profile.id, {
        name: name().slice(0, 48),
        instrument: inst,
        difficulty: diff,
        rules,
        rule,
        ...(filterCount(poolFilter) ? { pool: poolFilter } : {}),
        seed: tour.seed,
        stages: tour.stages.map((ids) => ids.map((id) => ({ id, title: byId.get(id)!.title, artist: byId.get(id)!.artist }))),
      });
      campaignScreen.showCampaign(c);
      setStack([mainMenu, campaignScreen]);
      openStory(c, 0);
    } catch (e) {
      sfx('error');
      menuNote(t('camp.loadErr'));
    } finally {
      busy = false;
    }
  }
  campNewMenu.items = items;
  campNewMenu.onAdjust = (st) => {
    const row = rows[campNewMenu.selected];
    if (!row) return;
    row(st);
    sfx('move');
    campNewMenu.render();
  };
  campNewMenu.selected = items.length - 1;
  pushScreen(campNewMenu);
}

const setlistSummary = new SetlistSummaryScreen(
  ui.root,
  () => {
    sfx('confirm');
    const items = setRun?.items ?? setlist;
    if (!items.length) return;
    // Gra wieloosobowa: jeszcze raz przez lobby (ktoś może dołączyć albo zmienić partię).
    if (setRun?.mp) return openLobby(items[0]!.entry, items[0]!.part, [...items]);
    // Jeszcze raz przez „Kto gra?” (inny gracz albo tryb = inna tabela).
    choosePlayerAndPlay(items[0]!.entry, items[0]!.part, () => beginSetRun([...items]), true);
  },
  () => {
    sfx('back');
    cancelSetRun();
    openSongSelectFromMenu();
  },
  () => sfx('move'),
);

function openSetlistSummary(): void {
  stopSetCountdown();
  if (!setRun) return openSongSelectFromMenu();
  const run = setRun;
  setlistSummary.mp = null;
  if (run.mp) return openMpSetlistSummary(run);
  // Brakujące (np. wyjście z gry w środku) jako przegrane.
  setlistSummary.results = run.items.map(
    (it, i) => run.results[i] ?? { title: it.entry.title, artist: it.entry.artist, part: partLabel(it.part), score: 0, stars: 0, rank: '-', accuracy: 0, maxCombo: 0, failed: true },
  );
  // Przebieg do tabeli setlisty (0.4.32): serwer dla gracza z profilem, bez serwera przeglądarka.
  const res = setlistSummary.results;
  const done = res.filter((r) => !r.failed);
  const who = profiles.session(soloPlayer() ?? '');
  const rec: SetlistRun = {
    nick: who?.profile.nick ?? '',
    key: run.key,
    name: run.name,
    items: setInfos(run.items),
    results: res.map((r) => (r.failed ? { failed: true as const } : { score: Math.floor(r.score), stars: r.stars, rank: r.rank, accuracy: r.accuracy, maxCombo: r.maxCombo })),
    score: done.reduce((a, r) => a + Math.floor(r.score), 0),
    stars: done.reduce((a, r) => a + r.stars, 0),
    accuracy: done.length ? done.reduce((a, r) => a + r.accuracy, 0) / done.length : 0,
    done: done.length,
    total: res.length,
    table: run.table,
    breakS: setBreak(),
    duration: Date.now() - run.started,
    device: playStyleOf(0, controls()).device,
    date: Date.now(),
  };
  setlistSummary.current = rec;
  const priv = run.private;
  setlistSummary.board = null;
  setlistSummary.notSaved = false;
  const show = (runs: SetlistRun[]) => {
    setlistSummary.board = runs.filter((r) => r.table === rec.table);
    if (setlistSummary.isOpen) setlistSummary.render();
  };
  if (run.show) show([rec]);
  else if (run.auto) {
    // Autoplay: przebieg bez zapisu (jak zwykłe wyniki), tabela tylko do podglądu.
    setlistSummary.notSaved = true;
    if (profiles.available) void profiles.setlistBoard(rec.key).then((runs) => show([...runs, rec].sort((a, b) => b.score - a.score)), () => show([rec]));
    else show([...localSetRuns().filter((r) => r.key === rec.key), rec].sort((a, b) => b.score - a.score));
  } else if (who) {
    const { nick: _n, score: _s, stars: _st, accuracy: _a, done: _d, total: _t, date: _dt, ...body } = rec;
    void profiles
      .submitSetlistRun(who.profile.id, { ...body, private: priv })
      .catch(() => hud.toast(t('pf.err.network'), 5000))
      .then(() => profiles.setlistBoard(rec.key))
      .then((runs) => show(runs ?? []))
      .catch(() => show([rec]));
  } else if (profiles.available) {
    // Gość bez profilu na serwerze: tabela bez zapisu.
    void profiles.setlistBoard(rec.key).then((runs) => show([...runs, rec].sort((a, b) => b.score - a.score)), () => show([rec]));
  } else {
    saveLocalSetRun(rec);
    show(localSetRuns().filter((r) => r.key === rec.key).sort((a, b) => b.score - a.score || a.date - b.date));
  }
  player.pause();
  mode = 'menu';
  setStack([mainMenu, setlistSummary]);
  sfx('confirm');
}

/** Gracze bieżącej gry wieloosobowej w setliście (do podsumowania i zapisu przebiegów). */
function rememberMpPlayers(): void {
  if (!setRun || !mp) return;
  setRun.mpPlayers = mp.lanes.map((L) => ({
    name: L.name,
    color: L.color,
    playerId: L.playerId,
    table: tableOf({ strum: !L.controls.gamepadMode, mods: modsOf(L) }),
    device: playStyleOf(L.slot, L.controls).device,
  }));
}

/**
 * Podsumowanie setlisty gry wieloosobowej (0.4.41): wiersz utworu = zwycięzca (rywalizacja) albo zespół (kooperacja),
 * z prawej sumy graczy. Każdy gracz z profilem zapisuje własny przebieg (swój klucz setlisty i tabela), bez serwera
 * przebiegi zapisują się w przeglądarce.
 */
function openMpSetlistSummary(run: NonNullable<typeof setRun>): void {
  const mem = run.mp!;
  const players = run.mpPlayers ?? mem.players.map((p, i) => ({ name: lobby.nameOf(p, i), color: laneColor(i, p.playerId), playerId: p.playerId, table: 'pad', device: p.device }));
  const rowsOf = (i: number): MpResultRow[] =>
    run.mpRows?.[i] ?? players.map((p) => ({ name: p.name, color: p.color, part: '', score: 0, stars: 0, rank: '-', accuracy: 0, maxCombo: 0, failed: true }));
  const coop = mem.mode === 'coop';
  setlistSummary.results = run.items.map((it, i) => {
    const rows = rowsOf(i);
    const alive = rows.filter((r) => !r.failed);
    const base = { title: it.entry.title, artist: it.entry.artist };
    if (!alive.length) return { ...base, part: partLabel(it.part), score: 0, stars: 0, rank: '-', accuracy: 0, maxCombo: 0, failed: true };
    const acc = alive.reduce((a, r) => a + r.accuracy, 0) / alive.length;
    if (coop) {
      const score = rows.reduce((a, r) => a + r.score, 0);
      return { ...base, part: t('mpres.team'), score, stars: Math.round(alive.reduce((a, r) => a + r.stars, 0) / alive.length), rank: rankFor(acc), accuracy: acc, maxCombo: Math.max(...alive.map((r) => r.maxCombo)) };
    }
    const win = [...alive].sort((a, b) => b.score - a.score)[0]!;
    const draw = alive.filter((r) => r.score === win.score).length > 1;
    return { ...base, part: draw ? t('mpres.draw') : t('mpres.winner', { name: win.name }), score: win.score, stars: win.stars, rank: win.rank, accuracy: win.accuracy, maxCombo: win.maxCombo };
  });
  const sums: SetlistMpPlayer[] = players.map((p, pi) => {
    const mine = run.items.map((_, i) => rowsOf(i)[pi]).filter((r): r is MpResultRow => !!r && !r.failed);
    return {
      name: p.name,
      color: p.color,
      score: mine.reduce((a, r) => a + Math.floor(r.score), 0),
      stars: mine.reduce((a, r) => a + r.stars, 0),
      done: mine.length,
      total: run.items.length,
      accuracy: mine.length ? mine.reduce((a, r) => a + r.accuracy, 0) / mine.length : 0,
    };
  });
  setlistSummary.mp = { mode: mem.mode, players: sums };
  setlistSummary.current = null;
  setlistSummary.board = null;
  setlistSummary.notSaved = !!run.auto;
  if (!run.auto && !run.show) {
    players.forEach((p, pi) => {
      const res = run.items.map((_, i) => rowsOf(i)[pi]);
      const items = run.items.map((it) => {
        const q = partNear(it.entry, mem.players[pi]?.instrument ?? it.part.instrument, mem.players[pi]?.difficulty ?? it.part.difficulty, it.part);
        return { id: it.entry.id, title: it.entry.title, artist: it.entry.artist, instrument: q.instrument, difficulty: q.difficulty };
      });
      const body = {
        key: run.mpKeys?.[pi] ?? run.key,
        name: run.name,
        items,
        results: res.map((r) => (!r || r.failed ? { failed: true as const } : { score: Math.floor(r.score), stars: r.stars, rank: r.rank, accuracy: r.accuracy, maxCombo: r.maxCombo })),
        table: p.table,
        breakS: setBreak(),
        duration: Date.now() - run.started,
        device: p.device,
      };
      const who = p.playerId ? profiles.session(p.playerId) : null;
      if (who) void profiles.submitSetlistRun(who.profile.id, { ...body, private: run.private }).catch(() => hud.toast(t('pf.err.network'), 5000));
      else if (!profiles.available) {
        const s = sums[pi]!;
        saveLocalSetRun({ ...body, nick: p.name, score: s.score, stars: s.stars, accuracy: s.accuracy, done: s.done, total: s.total, date: Date.now() });
      }
    });
  }
  player.pause();
  disposeMp();
  mode = 'menu';
  setStack([mainMenu, setlistSummary]);
  sfx('confirm');
}

// --- Powtórki (0.6.18, autor 2026-12-25) --------------------------------------------

interface SavedPlay {
  entry: LibraryEntry;
  part: Part;
  nick: string;
  mods: string;
  score: number;
  date: number;
  inputs?: string;
}
type LocalReplay = Omit<SavedPlay, 'entry' | 'part' | 'inputs'> & { key: string; inputs: string };
/** Tyle ostatnich powtórek trzyma gra bez serwera. */
const LOCAL_REPLAYS = 50;
let localReplays: LocalReplay[] = [];
void dbGet<LocalReplay[]>('kv', 'replays').then((r) => (localReplays = Array.isArray(r) ? r : [])).catch(() => undefined);
function saveLocalReplay(p: SavedPlay): void {
  if (!p.inputs || p.entry.origin === 'metronome') return;
  localReplays = [{ key: scoreKey(p.entry.id, p.part.instrument, p.part.difficulty), nick: p.nick, mods: p.mods, score: p.score, date: p.date, inputs: p.inputs }, ...localReplays].slice(0, LOCAL_REPLAYS);
  void dbPut('kv', localReplays, 'replays').catch(() => undefined);
}

/** Partia z klucza wyniku; id utworu może mieć w sobie kreskę. */
function partOfKey(key: string): { entry: LibraryEntry; part: Part } | null {
  const [difficulty, instrument, ...id] = key.split('|').reverse();
  const entry = library.entries.find((e) => e.id === id.reverse().join('|'));
  const p = entry?.parts.find((x) => x.instrument === instrument && x.difficulty === difficulty);
  return entry && p ? { entry, part: p } : null;
}

/** Oglądanie zapisanej gry: ten sam tor i scena, a naciśnięcia z zapisu. Wraca na ekran, z którego ją włączono. */
async function watchPlay(p: Omit<SavedPlay, 'date'>): Promise<void> {
  if (!p.inputs) return sfx('error');
  sfx('confirm');
  stopSetCountdown();
  const back = { stack: [...stack], mode, shown: resultShown, failed: failedAt };
  playerId ??= profiles.profile?.id ?? null;
  watching = { log: readLog(p.inputs), mods: p.mods, nick: p.nick, play: null, back };
  setStack([]);
  menuAudio.stopPreview();
  mode = 'play';
  deviceOfControls();
  hideMenuNote();
  hud.setBanner('');
  player.pause();
  await loadEntry(p.entry, p.part);
  if (!watching) return;
  // Nuty utworu mogły się od tamtej gry zmienić: wtedy powtórka pokazuje co innego niż wynik.
  const same = Math.floor(replay(chart.notes, { rules: RULES[rulesNow()], rate: player.rate, ultra: chart.ultra, beats: chart.beats, solos: chart.solos, windowScale: soloMods.precision ? PRECISION_SCALE : 1, allStrum: soloMods.allStrum === true }, p.inputs).stats.score) === p.score;
  hud.toast(same ? t('watch.hint') : t('watch.changed'), 6000);
}

/** Skok w powtórce: silnik liczy grę od początku do nowej chwili, w ułamku sekundy. */
function seekWatch(step: number): void {
  if (!watching?.play) return;
  const to = Math.max(0, Math.min(player.duration - 1, songTime + step));
  judge = newJudge(chart, soloMods, rulesNow(), player.rate);
  watching.play = new Playback(judge, watching.log);
  watching.play.advance(to);
  highway.setChart(chart, judge.noteState, judge.tailState);
  player.seek(to);
  songTime = to;
  sectionIdx = -1;
  resultAt = null;
  hud.setStats(judge.stats);
}

function endWatch(): void {
  const w = watching;
  if (!w) return;
  watching = null;
  player.pause();
  hud.toast('', 1);
  mode = w.back.mode;
  resultShown = w.back.shown;
  failedAt = w.back.failed;
  applyAudioAndStatus();
  setStack(w.back.stack);
}

// --- Tryb ćwiczeń (0.3.3, autor 2026-12-11) ---------------------------------------

const practiceMenu = new ListMenu(ui.root, 'practicemenu', () => t('pr.title'), [], () => (sfx('back'), popScreen()), () => sfx('move'));
practiceMenu.hintKey = 'pr.hint';
practiceMenu.repeatAdjust = true;
/** Ostatnie tempo ćwiczeń (do następnego ćwiczenia w tej sesji). */
let practiceRate = 0.75;
/** Ostatni krok rosnącego tempa (0 = wyłączone). */
let practiceStep = 0;
/** Ćwiczenie przygotowuje nowe tempo (pętla w `frame` czeka). */
let practiceBusy = false;
/** Ostatni fragment (utwór, partia, od, do w sekundach), żeby „ZMIEŃ ĆWICZENIE” zaczynało od bieżącego. */
let practiceMemory: { key: string; from: number; to: number } | null = null;
const rangeLabel = (r: { from: number; to: number }) => `${formatClock(r.from)} – ${formatClock(r.to)}`;

function formatClock(sec: number): string {
  const s = Math.max(0, Math.round(sec));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}
function sectionLabel(sections: PracticeSection[], i: number): string {
  const s = sections[i];
  if (s.name) return sectionName(s.name);
  // Nienazwany początek przed pierwszą sekcją albo kawałek utworu bez sekcji.
  return sections.some((x) => x.name) ? t('pr.begin') : t('pr.chunk', { n: i + 1, time: formatClock(s.time) });
}
function practiceText(): string {
  return practice ? t('pr.label', { range: practice.label, rate: Math.round(practice.rate * 100) }) : '';
}

/** Ekran ćwiczeń: OD, DO, TEMPO, ĆWICZ. Z pauzy (`fromPause`) start bez „Kto gra?”. */
async function openPractice(entry: LibraryEntry, wanted: Part, fromPause: boolean, only?: number): Promise<void> {
  if (!entry.pkg && entry.origin !== 'metronome') {
    hud.toast(t('toast.loading', { title: entry.title }), 10000);
    try {
      entry.pkg = (await entry.load()) ?? undefined;
    } catch (e) {
      hud.toast(t('toast.cannotLoad', { title: entry.title, msg: (e as Error).message }));
      return;
    }
    hud.toast('', 1);
  }
  const p = entry.parts.find((x) => x.instrument === wanted.instrument && x.difficulty === wanted.difficulty) ?? wanted;
  const full = chartFor(entry, p);
  const sections = practiceSections(full, (entry.lengthMs ?? 0) / 1000);
  if (sections.length === 0) {
    sfx('error');
    hud.toast(t('pr.noNotes'));
    return;
  }
  const key = `${entry.id}|${p.instrument}|${p.difficulty}`;
  // Sekcje to skróty, a początek i koniec można przesunąć co sekundę (0.6.17).
  const last = full.notes[full.notes.length - 1]!;
  const end = Math.max((entry.lengthMs ?? 0) / 1000, last.time + (last.length ?? 0) + 1);
  let own = only !== undefined && sections[only] ? { from: sections[only]!.time, to: sections[only]!.end } : practiceMemory?.key === key ? { from: practiceMemory.from, to: practiceMemory.to } : { from: sections[0].time, to: sections[sections.length - 1].end };
  let a = Math.max(0, sections.findIndex((s) => s.end > own.from + 0.01));
  let b = Math.max(a, sections.findIndex((s) => s.end >= own.to - 0.01));
  let r = Math.max(0, PRACTICE_RATES.findIndex((x) => Math.abs(x - practiceRate) < 1e-6));
  let st = Math.max(0, PRACTICE_STEPS.findIndex((x) => Math.abs(x - practiceStep) < 1e-6));
  const go = () => {
    sfx('confirm');
    practiceRate = PRACTICE_RATES[r];
    practiceStep = PRACTICE_STEPS[st];
    if (!full.notes.some((n) => n.time >= own.from && n.time < own.to)) return sfx('error');
    practiceMemory = { key, ...own };
    const range = { ...own, rate: PRACTICE_RATES[r] };
    const whole = Math.abs(own.from - sections[a].time) < 0.01 && Math.abs(own.to - sections[b].end) < 0.01;
    const label = !whole ? rangeLabel(own) : a === b ? sectionLabel(sections, a) : `${sectionLabel(sections, a)} – ${sectionLabel(sections, b)}`;
    const begin = () => startPractice(entry, p, range, label);
    if (fromPause) begin();
    else choosePlayerAndPlay(entry, p, begin, true);
  };
  // Od 0.4.19 (autor 2026-12-17) w stylu „Kto gra?”: wiersze z okienkiem wartości, ĆWICZ złote jak GRAJ.
  practiceMenu.items = [
    { label: () => t('pr.from'), value: () => sectionLabel(sections, a), run: go },
    { label: () => t('pr.to'), value: () => sectionLabel(sections, b), run: go },
    { label: () => t('pr.start0'), value: () => formatClock(own.from), run: go },
    { label: () => t('pr.end0'), value: () => formatClock(own.to), run: go },
    { label: () => t('pr.tempo'), value: () => `${Math.round(PRACTICE_RATES[r] * 100)}%`, run: go },
    { label: () => t('pr.auto'), value: () => (PRACTICE_STEPS[st] ? `+${Math.round(PRACTICE_STEPS[st] * 100)}%` : t('pr.autoOff')), run: go },
    { label: () => t('pr.start'), run: go },
  ];
  practiceMenu.onAdjust = (d) => {
    const n = sections.length;
    if (practiceMenu.selected === 0) {
      a = (a + d + n) % n;
      if (b < a) b = a;
      own = { from: sections[a].time, to: sections[b].end };
    } else if (practiceMenu.selected === 1) {
      b = (b + d + n) % n;
      if (a > b) a = b;
      own = { from: sections[a].time, to: sections[b].end };
    } else if (practiceMenu.selected === 2 || practiceMenu.selected === 3) own = moveRange(own, practiceMenu.selected === 2 ? 'from' : 'to', d, end);
    else if (practiceMenu.selected === 4) r = PRACTICE_RATES.indexOf(stepRate(PRACTICE_RATES[r], d));
    else if (practiceMenu.selected === 5) st = (st + d + PRACTICE_STEPS.length) % PRACTICE_STEPS.length;
    else return;
    sfx('move');
    practiceMenu.render();
  };
  practiceMenu.selected = practiceMenu.items.length - 1;
  pushScreen(practiceMenu);
}

/** Ćwiczy fragment: wycina audio z rozbiegiem, rozciąga je do tempa (bez zmiany wysokości) i gra w pętli. */
function startPractice(entry: LibraryEntry, wanted: Part, range: PracticeRange, label: string, note?: string): void {
  lesson = null;
  disposeMp();
  setStack([]);
  menuAudio.stopPreview();
  mode = 'play';
  deviceOfControls();
  hideMenuNote();
  hud.setBanner('');
  player.pause();
  loading = loading.then(async () => {
    hud.toast(note ?? t('pr.preparing'), 30000);
    try {
      const stems = await loadFully(entry);
      const span = practiceAudioSpan(range);
      const cut = await practiceStems(audio.ctx, stems, span.offset, span.end, range.rate);
      player.dispose();
      const old = currentEntry;
      currentEntry = entry;
      if (old !== entry) releaseIfUnused(old);
      part = entry.parts.find((x) => x.instrument === wanted.instrument && x.difficulty === wanted.difficulty) ?? entry.parts[0];
      // Zegar startuje przed fragmentem (nuty muszą dojechać), dźwięk od początku rozbiegu.
      player = new SongPlayer(audio, cut, { rate: range.rate, offset: span.offset, startAt: Math.min(span.offset, range.from - LEAD_IN), gain: evenGain(stems) });
      practice = { ...range, label, step: practiceStep };
      practiceBusy = false;
      chart = practiceChart(chartFor(entry, part), range.from, range.to);
      restartSong();
      if (mode === 'play') playWhenReady();
      hud.toast(practiceText(), 4000);
    } catch (e) {
      practiceBusy = false;
      loadFailed(entry, e);
    } finally {
      loadingEntries.delete(entry);
    }
  });
}

// --- Gra wieloosobowa (0.2) ------------------------------------------------------

/** Kolor gracza w grze wieloosobowej: profil ma swój kolor, gość kolor nuty swojego miejsca. */
function laneColor(i: number, playerId: string | null): string {
  return playerId ? playerColor(playerId) : NOTE_HEX[i % NOTE_HEX.length];
}

let lobbyEntry: LibraryEntry | null = null;
/** Start z lobby utworu kampanii zamiast zwykłej gry. */
let lobbyStart: ((m: LobbyMemory) => void) | null = null;
const lobby = new LobbyScreen(ui.root, {
  settings,
  input,
  prefs,
  sessions: () => profiles.sessions.map((x) => ({ id: x.profile.id, nick: x.profile.nick })),
  color: laneColor,
  face: (id) => whoFace(id),
  start: (m) => (lobbyStart ? lobbyStart(m) : lobbySetlist ? beginSetRun(lobbySetlist, m) : lobbyEntry && startMp(lobbyEntry, m)),
  back: () => popScreen(),
  changed: () => saveSettings(settings),
  sfx,
});

function openLobby(entry: LibraryEntry, p: Part, items: SetItem[] | null = null, camp: LobbyCampaign | null = null, start: ((m: LobbyMemory) => void) | null = null): void {
  sfx('confirm');
  lobbyEntry = entry;
  lobbySetlist = items;
  lobbyStart = start;
  lobby.open(entry, p, camp);
  pushScreen(lobby);
}

/** Partie i charty torów dla wczytanego utworu (tor 0 = globalne `part` i `chart`). */
function setLaneCharts(entry: LibraryEntry): void {
  if (!mp) return;
  for (const L of mp.lanes) {
    const want = L.part;
    L.part = entry.parts.find((q) => q.instrument === want.instrument && q.difficulty === want.difficulty) ?? entry.parts[0];
    L.chart = L.highway === highway ? chart : chartFor(entry, L.part);
  }
}

/**
 * Podpis klawiszy gracza przy torze (autor 2026-12-10): profil, progi, strum (w trybie ze strumem) i Ultra
 * z jego urządzenia. Wspólny przedrostek „Num” piszemy raz.
 */
function laneKeysHtml(choice: ControlChoice, device: 'keyboard' | 'gamepad', playerOf: string | null): string {
  const c = choice.cp;
  const list = (a: GameAction) => (device === 'keyboard' ? c.bindings.keyboard[a].map(keyLabel) : c.bindings.gamepad[a].map(padLabel));
  const frets = (FRET_ACTIONS as GameAction[]).map((a) => list(a)[0] ?? '—');
  const num = frets.every((f) => f.startsWith('Num '));
  const fretText = num ? `Num ${frets.map((f) => f.slice(4)).join(' ')}` : frets.join(' ');
  const parts = [`<b>${esc(fretText)}</b>`];
  const strum = [...new Set([...list('strumUp'), ...list('strumDown')])].slice(0, 2);
  if (!c.gamepadMode && strum.length) parts.push(`strum ${esc(strum.join(' / '))}`);
  const ultra = list('ultra')[0];
  if (ultra) parts.push(`Ultra ${esc(ultra)}`);
  return `<span class="lk-name">${esc(prefs.label(choice, playerOf))}</span> ${parts.join(' · ')}`;
}

/** Start gry wieloosobowej z lobby. */
function startMp(entry: LibraryEntry, memory: LobbyMemory, setPart?: Part): void {
  // Utwór spoza setlisty kończy setlistę (jak w `playSong`).
  if (!setlistStarting) cancelSetRun();
  if (!campStarting) campRun = null;
  disposeMp();
  sfx('confirm');
  const lanes: Lane[] = memory.players.map((p, i) => {
    const host = !!campRun && p.playerId === campRun.profileId;
    const choice = host ? campRun!.choice : (prefs.resolve(p.controls) ?? prefs.lastChoice(p.playerId));
    const c = choice.cp;
    if (!host) prefs.remember(p.playerId, choice);
    if (p.playerId && !host) prefs.setLastPart(p.playerId, p);
    const owner = prefs.owner(p.playerId);
    let hw = highway;
    if (i > 0) hw = extraHighways[i - 1] ??= new Highway();
    const name = lobby.nameOf(p, i);
    const color = laneColor(i, p.playerId);
    const laneHud = new LaneHud(laneLayer);
    laneHud.setName(name, color);
    laneHud.setKeys(laneKeysHtml(choice, p.device, p.playerId));
    return { slot: i, part: partNear(entry, p.instrument, p.difficulty, setPart), chart, judge, highway: hw, hud: laneHud, controls: c, playerId: p.playerId, owner, name, color, baseScore: 0, meter: new CrowdMeter(), analysis: new AnalysisRecorder(), mods: activeMods(p.mods ?? {}, !c.gamepadMode) };
  });
  mp = { mode: memory.mode, lanes, memory };
  applyPlayerPrefs();
  const sender = profiles.available ? lanes.find((L) => L.playerId && profiles.session(L.playerId)) : undefined;
  if (sender) live.announcePlay(profiles.session(sender.playerId!)!.token, entry.title, entry.artist, memory.mode, lanes.filter((L) => L !== sender).map((L) => L.name), { lengthMs: entry.lengthMs });
  document.body.classList.add('mp');
  applyInput();
  layoutLanes();
  settings.lastSong = entry.id;
  saveSettings(settings);
  setStack([]);
  menuAudio.stopPreview();
  mode = 'play';
  deviceOfControls();
  hideMenuNote();
  player.pause();
  hud.setBanner('');
  // Po ćwiczeniach gracz ma wycięte i rozciągnięte audio (autor 2026-12-17: kooperacja zaczęła w tempie ćwiczeń
  // od fragmentu), więc wtedy utwór wczytuje się od nowa (`loadEntry` kończy ćwiczenia).
  if (!practice && entry === currentEntry && entry.stems && entry.pkg && player.rate === wantedTempo()) {
    part = lanes[0].part;
    chart = chartFor(entry, part);
    setLaneCharts(entry);
    restartSong();
    playWhenReady();
  } else {
    // Ćwiczenia i poprzedni utwór po wynikach grają dalej, dopóki nie wczyta się nowy: zatrzymać je od razu (0.4.29).
    void loadEntry(entry, lanes[0].part);
  }
}

/** Koniec gry wieloosobowej: tor solo wraca na środek, wejście na bieżący profil sterowania. */
function disposeMp(): void {
  if (!mp) return;
  for (const L of mp.lanes) {
    L.hud.dispose();
    L.highway.out = false;
    L.highway.apronOn = false;
  }
  mp = null;
  document.body.classList.remove('mp');
  laneLayer.visible = false;
  layoutLanes();
  applyInput();
  applyPlayerPrefs();
}

const mpResults = new MpResultsScreen(
  ui.root,
  () => {
    sfx('confirm');
    if (campRun) return openCampaignAfterSong();
    // Setlista (0.4.41): DALEJ = następny utwór albo podsumowanie po ostatnim.
    if (setRun?.mp) return nextSetSong();
    openSongSelectFromMenu();
  },
  () => {
    sfx('confirm');
    stopSetCountdown();
    restartSong();
    announceRetry();
    enterPlay();
  },
);
// Wspólna kalibracja (autor 2026-12-17, 0.4.25): notka w lobby, czyja kalibracja obowiązuje.
// Setlista w lobby (0.4.41): nagłówek z nazwą i liczbą utworów; każdy gracz gra swoją partią (najbliższą w utworze).
lobby.setlistLabel = () => (showPlan ? t('show.name') : lobbySetlist ? t('sl.lobby', { name: runName(lobbySetlist), n: lobbySetlist.length }) : null);
lobby.calibNote = () => {
  if (!settings.sharedCalib) return '';
  const main = profiles.sessions[0];
  const owner = prefs.owner(main?.profile.id ?? null);
  return t('mp.sharedCalib', { name: main ? `${main.profile.nick} (${prefs.calibSet(owner).name})` : t('mp.sharedCalibBrowser'), audio: prefs.calibration(owner), video: prefs.videoOffset(owner) });
};

/** Wyniki gry wieloosobowej; każdy wynik zapisuje się graczowi z profilem (bez serwera lokalnie). */
function showMpResults(): void {
  const m = mp!;
  resultShown = true;
  const camp = campRun && campRun.song.id === currentEntry.id && !autoplayUsed ? campRun : null;
  const rows: MpResultRow[] = m.lanes.map((L) => {
    const st = L.judge.stats;
    const acc = L.judge.accuracy();
    return { name: L.name, color: L.color, ultra: cssHex(L.highway.ultraColors.light), part: partLabel(L.part), score: st.score, stars: starsFor(L.judge.starScore, L.baseScore, L.judge.rules), rank: rankFor(acc), accuracy: acc, maxCombo: st.maxCombo, failed: L.meter.failed };
  });
  const playIds = m.lanes.map((L) => (L.playerId ? playTimer.idOf(L.playerId) : undefined));
  const timed = playTimer.end((id) => (m.lanes.some((L) => L.playerId === id && L.meter.failed) ? 'failed' : 'finished'));
  if (!autoplayUsed && currentEntry.origin !== 'metronome') {
    m.lanes.forEach((L, i) => {
      const r = rows[i];
      // Gracz, który odpadł, nie ma wyniku do tabel (autor 2026-12-17).
      if (r.score <= 0 || r.failed) return;
      const key = scoreKey(currentEntry.id, L.part.instrument, L.part.difficulty);
      const meta = { title: currentEntry.title, artist: currentEntry.artist, instrument: L.part.instrument, difficulty: L.part.difficulty };
      const rec = { score: Math.floor(r.score), stars: r.stars, rank: r.rank, accuracy: r.accuracy, maxCombo: r.maxCombo, date: Date.now(), ...playStyleOf(L.slot, L.controls), mods: modsOf(L), feats: featsOf(L.judge, !!L.soloClean, false, L) };
      const session = L.playerId ? profiles.session(L.playerId) : null;
      if (session) {
        const place = addScore(session.scores, key, meta, rec);
        const setKey = setRun?.mp && !setRun.show && setRun.items[setRun.index]?.entry === currentEntry ? setRun.mpKeys?.[i] : undefined;
        if (place >= 0) {
          const sent = { ...session.scores[key]!.scores[place]!, setlist: setKey, inputs: inputsOf(L.judge), play: playIds[i], analysis: L.analysis.result() ?? undefined, ...(!camp ? {} : L.playerId === camp.profileId ? { campaign: camp.camp.id } : { tour: { id: camp.camp.id, gig: camp.gig?.stage } }) };
          const mine = L.playerId === camp?.profileId;
          void timed.then(() => profiles.submit(session.profile.id, key, meta, sent)).then((uc) => mine || mpResults.setPaid(r, uc)).catch(() => hud.toast(t('pf.err.network'), 5000));
        }
      } else if (!profiles.available) {
        addScore(scores, key, meta, rec);
        saveScores(scores);
      }
    });
    if (!profiles.available) checkLocalProgress();
    songSelect.clearRecords();
  }
  const teamScore = rows.reduce((sum, r) => sum + r.score, 0);
  const teamStars = m.lanes.reduce((sum, L) => sum + L.judge.starScore, 0);
  const teamBase = m.lanes.reduce((sum, L) => sum + L.baseScore, 0);
  if (m.mode === 'coop' && !autoplayUsed && currentEntry.origin !== 'metronome' && teamScore > 0) saveTeam(m.lanes, teamScore, starsFor(teamStars, teamBase, judge.rules));
  mpResults.data = {
    title: currentEntry.title,
    mode: m.mode,
    rows,
    team: m.mode === 'coop' ? { score: teamScore, stars: starsFor(teamStars, teamBase, judge.rules) } : null,
    autoplay: autoplayUsed,
    pay: !autoplayUsed && currentEntry.origin !== 'metronome' && m.lanes.some((L) => L.playerId && profiles.session(L.playerId)),
  };
  const ownLane = camp ? m.lanes.findIndex((L) => L.playerId === camp.profileId) : -1;
  if (camp && ownLane >= 0) mpResults.data.setlist = t(rows[ownLane].failed ? 'camp.friendsLost' : 'camp.noteSaving');
  const inSet = !!setRun?.mp && setRun.items[setRun.index]?.entry === currentEntry;
  if (inSet) {
    if (autoplayUsed) setRun!.auto = true;
    setRun!.mpRows![setRun!.index] = rows;
    rememberMpPlayers();
    mpResults.data.setlist = setNoteText();
  }
  mode = 'results';
  setStack([mpResults]);
  if (camp && ownLane >= 0) {
    const r = rows[ownLane];
    void submitCampaignResult(camp, r.failed ? { failed: true } : { stars: r.stars, score: Math.floor(r.score), accuracy: r.accuracy, crowd: crowdOf(m.lanes[ownLane]) });
  }
  if (inSet) startSetCountdown();
  const best = rows.some((r) => r.rank === 'S') ? 'S' : rows.some((r) => r.rank === 'A') ? 'A' : 'B';
  energy = best === 'S' ? 1 : best === 'A' ? 0.85 : 0.6;
  if (best !== 'B') {
    stage.celebrate(best === 'S' ? 6 : 3);
    club.celebrate(best === 'S' ? 6 : 3);
  }
  sfx('confirm');
}

// --- Przegrana (autor 2026-12-17, 0.4.1) ------------------------------------------------

/** Pasek gracza doszedł do zera: solo koniec utworu, w grze wieloosobowej gracz odpada (koniec, gdy odpadną wszyscy). */
function playerFailed(lane?: Lane): void {
  if (lane && mp && mp.lanes.some((L) => !L.meter.failed)) {
    hud.toast(t('fail.outToast', { name: lane.name }), 2500);
    return;
  }
  failSong();
}

const failMenu = new ListMenu(ui.root, 'failmenu', () => t(mp ? (mp.mode === 'coop' ? 'fail.teamTitle' : 'fail.title') : 'fail.title'), [], () => quitFailed(), () => sfx('move'));
failMenu.icon = () => failIconUrl;
failMenu.subtitle = () =>
  failedAt === null
    ? ''
    : (campPassed() ? `${t('camp.failKept')} ` : '') + t(suddenFail ? 'mods.suddenAt' : 'fail.at', { time: formatClock(failedAt), pct: player.duration > 0 ? Math.min(100, Math.round((failedAt / player.duration) * 100)) : 0 });

/** Utwór kampanii zaliczony wcześniej: przegrana powtórka niczego nie zabiera. */
const campPassed = (): boolean => !!campRun && (campRun.gig ? campGigDone?.state === 'done' : !!campRun.camp.songs.find((s) => s.id === campRun!.song.id)?.passed);

function quitFailed(): void {
  sfx('back');
  cancelSetRun();
  if (campRun) return openCampaignAfterSong();
  openSongSelectFromMenu();
}

/** Ekran PRZEGRANA: JESZCZE RAZ, ĆWICZ TEN FRAGMENT (solo, sekcja z chwili przegranej), WYJDŹ. Wynik się nie zapisuje. */
function failSong(): void {
  void playTimer.end('failed');
  failedAt = songTime;
  resultShown = true;
  player.pause();
  mode = 'results';
  energy = 0.05;
  const items: MenuItem[] = [{ label: () => t('fail.retry'), run: () => (sfx('confirm'), restartSong(), announceRetry(), enterPlay()) }];
  if (!mp) {
    const sections = practiceSections(chart, (currentEntry.lengthMs ?? 0) / 1000);
    let idx = -1;
    for (let i = 0; i < sections.length; i++) if (sections[i].time <= songTime) idx = i;
    if (idx >= 0) {
      const s = sections[idx];
      items.push({
        label: () => t('fail.practice'),
        run: () => (sfx('confirm'), startPractice(currentEntry, part, { from: s.time, to: s.end, rate: practiceRate }, sectionLabel(sections, idx))),
      });
    }
  }
  // Setlista (0.4.30): przegrany utwór można pominąć i grać dalej.
  if (setRun) items.push({ label: () => t('sl.skip'), run: () => (sfx('confirm'), skipSetSong()) });
  items.push({ label: () => t('fail.quit'), run: () => quitFailed() });
  failMenu.items = items;
  failMenu.selected = 0;
  setStack([failMenu]);
  menuAudio.playMiss();
  // Kampania: nieudane podejście się liczy (statystyki), nic nie płaci.
  if (campRun && !practice && !autoplayUsed && campRun.song.id === currentEntry.id) void submitCampaignResult(campRun, { failed: true });
}

/**
 * Wynik drużyny do tabeli kooperacji (autor 2026-12-10): z serwerem, gdy w składzie jest choć jeden profil (goście
 * zapisują się razem z nim); bez serwera lokalnie.
 */
function saveTeam(lanes: Lane[], score: number, stars: number): void {
  const key = currentEntry.id;
  const info = { title: currentEntry.title, artist: currentEntry.artist };
  if (profiles.available) {
    const sender = lanes.find((L) => L.playerId && profiles.session(L.playerId));
    if (!sender) return;
    const players = lanes.map((L) =>
      L.playerId && profiles.session(L.playerId)
        ? { profileId: L.playerId, instrument: L.part.instrument, difficulty: L.part.difficulty, ...playStyleOf(L.slot, L.controls), mods: modsOf(L) }
        : { nick: L.name, instrument: L.part.instrument, difficulty: L.part.difficulty, ...playStyleOf(L.slot, L.controls), mods: modsOf(L) },
    );
    void profiles.submitTeam(sender.playerId!, key, info, { score: Math.floor(score), stars, players }).catch(() => hud.toast(t('pf.err.network'), 5000));
    return;
  }
  const players = lanes.map((L) => ({ nick: L.name, instrument: L.part.instrument, difficulty: L.part.difficulty, guest: true, ...playStyleOf(L.slot, L.controls), mods: modsOf(L) }));
  addTeamScore(teams, key, info, { score: Math.floor(score), stars, date: Date.now(), players });
  saveTeams(teams);
}

/** Wyniki i menu według zalogowanego profilu. */
function applyProfile(): void {
  void loadWeak(profiles.sessions[0]?.profile.id ?? null);
  void profiles.refreshLooks(true).then(() => top() === mainMenu && mainMenu.render());
  scores = profiles.profile ? profiles.scores : loadScores();
  songSelect.scores = scores;
  songSelect.clearRecords();
  songSelect.recordFor = profiles.available ? (key) => profiles.board(key).then((rows) => rows.find((r) => tableOf(r) === currentTable()) ?? null) : null;
  mainMenu.refreshItems();
  if (top() === mainMenu) mainMenu.render();
  // Ustawienia gry należą do graczy (0.2.14): po zalogowaniu albo zmianie profilu głównego bierzemy jego.
  if (!mp) applySettings();
}

/** SKLEP (0.4.70): rzeczy profilu głównego za Ultcoiny z kampanii. */
const shopScreen = new ShopScreen(ui.root, {
  owner: () => {
    const s = profiles.sessions[0];
    return s ? { nick: s.profile.nick, color: playerColor(s.profile.id), avatar: mainPlayer()?.avatar } : null;
  },
  state: () => ({ ...(profiles.sessions[0]?.shop ?? { owned: [], worn: {} }), ultcoins: profiles.sessions[0]?.ultcoins ?? 0 }),
  refresh: async () => {
    const s = profiles.sessions[0];
    if (s) await profiles.refreshShop(s.profile.id);
    applyPlayerPrefs();
  },
  buy: async (item) => {
    await profiles.buyItem(profiles.sessions[0]!.profile.id, item);
    applyPlayerPrefs();
  },
  wear: async (kind, item) => {
    await profiles.wearItem(profiles.sessions[0]!.profile.id, kind, item);
    applyPlayerPrefs();
  },
  favorite: (item, on) => profiles.favoriteItem(profiles.sessions[0]!.profile.id, item, on),
  favoriteKeys: () => settings.favoriteKeys,
  sfx,
  close: () => (sfx('back'), popScreen()),
});
// Profil główny pierwszy, nicki oddzielone kropkami.
// Skróty u góry po prawej (autor 2026-12-10): drobno, z ikonkami zamiast opisu.
const shortKey = (code: string | undefined) =>
  code ? ({ NumpadAdd: '+', NumpadSubtract: '−', Minus: '-', Equal: '=' } as Record<string, string>)[code] ?? keyLabel(code) : '';
const avatarOf = (s: { profile: { nick: string }; avatar?: number }): string | undefined => (s.avatar ? `/api/avatar?nick=${encodeURIComponent(s.profile.nick)}&v=${s.avatar}` : undefined);
/** Mały awatar zalogowanego gracza do lobby i „Kto gra?” (0.6.24). */
function whoFace(id: string | null): string {
  const s = id ? profiles.session(id) : null;
  return s ? face({ nick: s.profile.nick, color: playerColor(s.profile.id), avatar: avatarOf(s) }, 'who-face') : '';
}
/** Profil główny do przycisku i okienka z poziomem (0.5.65). */
const mainPlayer = (): PlayerCard | null => {
  const s = profiles.available ? profiles.sessions[0] : undefined;
  return s
    ? { nick: s.profile.nick, color: playerColor(s.profile.id), avatar: avatarOf(s), progress: s.progress, ultcoins: s.ultcoins }
    : null;
};
mainMenu.shortcuts = () => {
  const vol = [shortKey(settings.volumeDownKeys[0]), shortKey(settings.volumeUpKeys[0])].filter(Boolean).join(' ');
  // Kolejność (autor 2026-12-10): wyciszenie, głośność, pełny ekran (skrót zależny od komputera: Mac ⌃⌘F).
  const items: string[] = [];
  if (profiles.available) {
    const who = mainPlayer();
    if (who) items.push(playerChip(who, mainMenu.cardOpen));
    items.push(`<a class="mk-stats" href="/stats" target="_blank" rel="noopener noreferrer" aria-label="${esc(t('camp.stats'))}" title="${esc(t('camp.stats'))}"><svg class="kicon" viewBox="0 0 16 16" stroke="currentColor" stroke-width="2.5" aria-hidden="true"><path d="M3 14V8m5 6V2m5 12V5"/></svg></a>`);
  }
  items.push(`<button data-shortcut="mute" aria-label="${esc(t('menu.mute'))}" aria-pressed="${settings.muted}">F8 ${muteIcon}</button>`);
  if (vol) items.push(`<span>${esc(vol)} ${volumeIcon}</span>`);
  if (fullscreenSupported()) {
    const key = fullscreenKey();
    const label = key === '⌃⌘F' ? `<span class="kmac">${macCtrlGlyph}${macCmdGlyph}F</span>` : esc(key);
    items.push(`<button data-shortcut="fullscreen" aria-label="${esc(t('set.fullscreen'))}" aria-pressed="${isFullscreen()}">${label} ${fullscreenIcon}</button>`);
  }
  return items.join('');
};
mainMenu.card = () => {
  const who = mainPlayer();
  return who ? playerCardHtml(who) : '';
};
// Pozycja MÓJ PROFIL otwiera okienko tym samym kliknięciem, więc zamyka je dopiero następne.
let cardWasOpen = false;
mainMenu.el.addEventListener('click', () => (cardWasOpen = mainMenu.cardOpen), true);
mainMenu.el.addEventListener('click', (e) => {
  // Kliknięcie obok okienka profilu zamyka je.
  if (cardWasOpen && mainMenu.cardOpen && !(e.target as Element).closest('.pc-card, [data-shortcut="player"]')) return mainMenu.toggleCard(false);
  const button = (e.target as Element).closest<HTMLButtonElement>('[data-shortcut]');
  if (!button) return;
  button.blur();
  if (button.dataset.shortcut === 'player') return sfx('confirm'), mainMenu.toggleCard();
  if (button.dataset.shortcut === 'mute') toggleMute();
  if (button.dataset.shortcut === 'fullscreen') void toggleFullscreen();
});
onFullscreenChange(() => {
  mainMenu.el.querySelector('[data-shortcut="fullscreen"]')?.setAttribute('aria-pressed', String(isFullscreen()));
});
mainMenu.players = () =>
  profiles.sessions.map((s) => ({
    nick: s.profile.nick,
    color: playerColor(s.profile.id),
  }));

// --- Poziom gracza i osiągnięcia (0.4.43, plan 0.5 krok 6) -------------------------------------

/** Dymki o nowych osiągnięciach i awansie (nick pusty = gra bez serwera albo jedyny gracz). */
function announceProgress(nick: string, before: Progress | null | undefined, after: Progress): void {
  if (!before) return;
  const d = progressDiff(before, after);
  if (d.level) live.show({ type: 'level', nick, level: d.level });
  // Osiągnięcia za poziom pokazuje już dymek awansu.
  for (const id of d.achievements.filter((a) => !a.startsWith('level'))) live.show({ type: 'achievement', nick, id });
}
profiles.onProgress = (s, before, after) => announceProgress(profiles.sessions.length > 1 ? s.profile.nick : '', before, after);

/** Postęp bez serwera: z lokalnej tabeli wyników i lokalnych przebiegów setlist. */
function localProgress(): Progress {
  const list = Object.entries(scores).flatMap(([key, e]) => e.scores.map((r) => ({ ...r, key })));
  return progressOf(list, localSetRuns());
}
/** Po zapisie lokalnym: nowe osiągnięcia i awans (stan sprzed zapisu liczony leniwie przy pierwszym użyciu). */
function checkLocalProgress(): void {
  if (profiles.available) return;
  const after = localProgress();
  announceProgress('', localProg, after);
  localProg = after;
}

// Kolory graczy: najpierw kolory nut (zielony, czerwony, żółty, niebieski, pomarańczowy), dalej losowe odcienie
// w tej samej jasności i nasyceniu, odległe od już użytych. Kolor zostaje przy profilu do przeładowania strony.
const playerColors = new Map<string, string>();
// Stałe kolory nut (bez palety dla daltonistów, która podmienia LANE_COLORS).
const NOTE_HEX = ['#3ddc5a', '#ff4a4a', '#ffd23f', '#3fa9ff', '#ff9a2e'];
function playerColor(id: string): string {
  const known = playerColors.get(id);
  if (known) return known;
  const used = new Set(playerColors.values());
  let color = NOTE_HEX.find((c) => !used.has(c));
  if (!color) {
    const hues = [...used].map(hexHue);
    let best = 0;
    let bestGap = -1;
    for (let k = 0; k < 24; k++) {
      const h = Math.random() * 360;
      const gap = Math.min(...hues.map((u) => Math.min(Math.abs(h - u), 360 - Math.abs(h - u))));
      if (gap > bestGap) [best, bestGap] = [h, gap];
    }
    color = `hsl(${Math.round(best)} 85% 64%)`;
  }
  playerColors.set(id, color);
  return color;
}
function hexHue(c: string): number {
  const m = c.match(/^hsl\((\d+)/);
  if (m) return Number(m[1]);
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16) / 255);
  const max = Math.max(r, g, b);
  const d = max - Math.min(r, g, b);
  if (!d) return 0;
  const h = max === r ? ((g - b) / d) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return (h * 60 + 360) % 360;
}
const profilesReady = profiles.init().then(applyProfile);
/** Dymki na żywo z serwera (autor 2026-12-10): tylko gdy serwer ma profile. */
const live = new LiveFeed(ui.root, () => settings.liveNotices);
live.onRoom = (e) => (e.type === 'room' ? onRoom(e.room) : void roomScores.set(e.nick, { score: e.score, combo: e.combo }));
const karaoke = new Karaoke(hud.element);
let karaokeChart: Chart | null = null;
void profilesReady.then(() => profiles.available && live.start());
(window as unknown as { ultraHeroLive: LiveFeed }).ultraHeroLive = live;
const credits = new CreditsScreen(ui.root, () => (sfx('back'), popScreen()));
// Biblioteka wczytuje się w tle: gdy dojdą utwory gracza, muzyka w menu może ruszyć.
{
  const songSelectOnChange = library.onChange;
  library.onChange = () => {
    songSelectOnChange?.();
    syncMenuMusic();
  };
}
const howTo = new HowToScreen(
  ui.root,
  () => {
    // Profil pasujący do urządzenia, którym gracz teraz gra (klawiatury nie mają pada od 0.2.15).
    const c = fitDevice(prefs.lastChoice(soloPlayer()), prefs.choicesFor(soloPlayer())).cp;
    return { bindings: c.bindings, gamepadMode: c.gamepadMode, autoUltra: prefs.autoUltra(soloOwner()) };
  },
  () => (sfx('back'), popScreen()),
);
const results = new ResultsScreen(
  ui.root,
  () => {
    sfx('confirm');
    // Setlista: DALEJ = następny utwór od razu albo podsumowanie po ostatnim.
    if (setRun) return nextSetSong();
    if (roomRun) return openRoom();
    if (campRun) return openCampaignAfterSong();
    openSongSelectFromMenu();
  },
  () => {
    sfx('confirm');
    if (roomRun) return openRoom();
    stopSetCountdown();
    restartSong();
    announceRetry();
    enterPlay();
  },
);
/** Sekcje ostatniego wyniku (do „Ćwicz tę sekcję”). */
let resultSections: PracticeSection[] = [];
// Propozycja kalibracji z zakładki ANALIZA (autor 2026-12-17, 0.4.24): kalibracja ocen gracza w bieżącym zestawie.
results.onCalibrate = (ms) => {
  sfx('confirm');
  prefs.setCalibration(soloOwner(), ms);
};
results.onWatch = () => {
  if (lastPlay) void watchPlay(lastPlay);
};
results.onPractice = (i) => {
  const s = resultSections[i];
  if (!s) return sfx('error');
  sfx('confirm');
  const label = sectionLabel(resultSections, i);
  practiceMemory = { key: `${currentEntry.id}|${part.instrument}|${part.difficulty}`, from: s.time, to: s.end };
  startPractice(currentEntry, part, { from: s.time, to: s.end, rate: practiceRate }, label);
};

/** Podgląd w wyborze utworu i na ekranie etapu kampanii: dekoduje audio zaznaczonego utworu i gra fragment. */
let previewEntry: LibraryEntry | null = null;
let previewToken = 0;
const previewOpen = (): boolean => songSelect.isOpen || (campaignScreen.isOpen && campaignScreen.view === 'stage');
async function startPreview(entry: LibraryEntry | null): Promise<void> {
  const token = ++previewToken;
  menuAudio.stopPreview();
  const oldPreview = previewEntry;
  previewEntry = entry;
  if (oldPreview !== entry) releaseIfUnused(oldPreview);
  if (!entry || audioUnsupported(entry) || !previewOpen()) return;
  try {
    const stems = await prepareEntry(audio.ctx, entry);
    // Gracz przewinął dalej, zanim utwór się zdekodował: bez zwolnienia każdy taki zostawał w pamięci do końca sesji.
    if (token !== previewToken || !previewOpen()) return dropPreview(entry);
    const duration = Math.max(...stems.map((st) => st.buffer.duration));
    songSelect.setLength(entry.id, duration);
    const start = entry.previewMs >= 0 ? entry.previewMs / 1000 : entry.origin === 'metronome' ? 0 : duration * 0.35;
    menuAudio.startPreview(stems, start);
  } catch {
    // Bez podglądu: błąd zobaczy gracz dopiero przy próbie gry.
    dropPreview(entry);
  }
}
function dropPreview(entry: LibraryEntry): void {
  if (previewEntry === entry && !previewOpen()) previewEntry = null;
  releaseIfUnused(entry);
}

/** Zapisuje utwory z plików w przeglądarce. */
async function importFiles(files: ScanFile[]): Promise<void> {
  hud.toast(t('lib.searching'), 60000);
  const r = await library.importFiles(files);
  if (r.errors.length) console.warn('Błędy importu:', r.errors);
  const parts = [t('lib.imported', { n: r.added })];
  if (r.duplicates) parts.push(t('lib.duplicates', { n: r.duplicates }));
  if (r.errors.length) parts.push(t('lib.importErrors', { n: r.errors.length }));
  hud.toast(r.added || r.duplicates || r.errors.length ? parts.join(' · ') : t('lib.nothingFound'));
}

/** Utwór, partia i tryb sprzed kalibracji (kalibracja zawsze gra metronom). */
let beforeCalibration: { entry: LibraryEntry; part: Part; mode: Mode; stack: Screen[] } | null = null;

/** Czyja kalibracja jest mierzona (osoba wybrana w ustawieniach; null = przeglądarka). */
let calibOwner: string | null = null;
/** Kalibracja dźwięku (klik, bez patrzenia) albo obrazu (nuty bez dźwięku; autor 2026-12-16). */
let calibKind: 'audio' | 'video' = 'audio';
/** Przesunięcie rysowania toru: kalibracja obrazu z aktywnego zestawu sprzętu gracza toru (s). */
const videoShift = (L?: Lane) => (prefs.videoOffset(calibOwnerOf(L)) / 1000) * player.rate;
function enterCalibration(owner: string | null = calibOwner, kind: 'audio' | 'video' = calibKind): void {
  calibOwner = prefs.owner(owner);
  calibKind = kind;
  // Kalibracja obrazu: ramka z opisem u góry, żeby nie zasłaniała toru (autor 2026-12-16).
  document.body.classList.toggle('calib-video', kind === 'video');
  if (mode !== 'calibrate') beforeCalibration = { entry: currentEntry, part, mode, stack: [...stack] };
  for (const sc of stack) sc.hide();
  stack.length = 0;
  menuAudio.stopPreview();
  mode = 'calibrate';
  syncMenuMusic();
  calibrationTaps = [];
  calibrationResult = null;
  drawCalibration();
  void loadEntry(metronomeOf()).then(() => {
    if (mode !== 'calibrate') return;
    if (calibKind === 'video') {
      for (const st of player.stems) player.setStemVolume(st.name, 0);
      highway.setChart(chart, null);
    } else {
      for (const st of player.stems) player.setStemVolume(st.name, 1);
      highway.setChart({ notes: [], beats: [] }, null);
    }
    player.restart();
    player.play();
  });
}

function strumKeys(): string {
  if (currentDevice() === 'gamepad') {
    const g = controls().bindings.gamepad;
    // Bez przypisań pada w profilu strum to krzyżak (strum gitary), który kalibrator też liczy (0.4.29).
    const codes = [...g.strumUp, ...g.strumDown];
    return (codes.length ? codes : [12, 13]).map(padLabel).join(' / ');
  }
  const b = controls().bindings.keyboard;
  return [...b.strumUp, ...b.strumDown].map(keyLabel).join(' / ');
}

/** Gracz przełączył się między klawiaturą a padem: podpowiedzi przycisków na ekranie się zmieniają. */
function useDevice(d: Device): void {
  if (currentDevice() === d) return;
  setDevice(d);
  top()?.render();
  if (mode === 'calibrate') drawCalibration();
}

function drawCalibration(): void {
  const video = calibKind === 'video';
  const title = `${t(video ? 'calib.videoTitle' : 'calib.title')}<div class="banner-small">${esc(t('cal.bannerSet', { name: prefs.calibSet(calibOwner).name }))}</div>`;
  if (calibrationResult !== null) {
    const current = video ? prefs.videoOffset(calibOwner) : prefs.calibration(calibOwner);
    hud.setBanner(
      `<div class="banner-title">${title}</div><div>${t('calib.result', { ms: calibrationResult, current })}</div>` +
        `<div>${iconize(t('calib.resultHint'))}</div>`,
    );
    return;
  }
  hud.setBanner(
    `<div class="banner-title">${title}</div><div>${t(video ? 'calib.videoInstructions' : 'calib.instructions', { strum: strumKeys() })}</div>` +
      `<div>${calibrationTaps.length} / ${CALIBRATION_TAPS}</div><div class="banner-small">${iconize(t('calib.cancel'))}</div>`,
  );
}

function leaveCalibration(save: boolean): void {
  document.body.classList.remove('calib-video');
  if (save && calibrationResult !== null) {
    if (calibKind === 'video') prefs.setVideoOffset(calibOwner, calibrationResult);
    else prefs.setCalibration(calibOwner, calibrationResult);
    sfx('confirm');
  } else sfx('back');
  const prev = beforeCalibration ?? { entry: metronomeOf(), part, mode: 'menu' as Mode, stack: [mainMenu, settingsScreen] };
  beforeCalibration = null;
  hud.setBanner('');
  // Gra po kalibracji wraca do ekranu, z którego ją uruchomiono (utwór od początku, zatrzymany).
  mode = prev.mode === 'play' ? 'paused' : prev.mode;
  player.pause();
  for (const st of player.stems) player.setStemVolume(st.name, 1);
  setStack(prev.stack.length ? prev.stack : [mainMenu, settingsScreen]);
  void loadEntry(prev.entry, prev.part);
}

/** Pierwszy gest gracza: włącza dźwięk i odsłania menu główne. */
function wake(): void {
  if (mode !== 'start') return;
  // Dobry moment, żeby poprosić o dostęp do zapamiętanego folderu.
  if (library.folderState === 'prompt') void library.restoreAccess();
  void audio.unlock();
  mode = 'menu';
  mainMenu.waiting = false;
  noteAfterStart?.();
  noteAfterStart = null;
  mainMenu.render();
  sfx('confirm');
  syncMenuMusic();
  // Bez profilu nie gramy: od razu ekran wyboru gracza (zapamiętana sesja go pomija).
  void profilesReady.then(() => {
    if (profiles.available && !profiles.profile && !stack.includes(profileScreen)) openProfiles('start');
  });
}

/** Komunikat ze startu aplikacji: dopiero po „naciśnij dowolny klawisz”, bo pierwszy klawisz chowa podpowiedzi. */
let noteAfterStart: (() => void) | null = null;
function startNote(text: string, ms: number): void {
  const show = () => window.setTimeout(() => hud.toast(text, ms), 400);
  if (mainMenu.waiting) noteAfterStart = show;
  else show();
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

const NAV_ACTIONS = new Set<string>(['up', 'down', 'left', 'right', 'confirm', 'back', 'alt', 'del', 'fav', 'add']);

/**
 * Czas wciśnięcia przycisku pada, który już coś zrobił w grze. Ten sam przycisk daje też akcję menu
 * (np. Start = pauza i „zatwierdź”); bez tego pauza otwierałaby się i od razu zamykała.
 */
let padPressUsed = -1;

/**
 * Przytrzymany kierunek na padzie / gitarze powtarza ruch i przyspiesza (autor 2026-12-16: przewijanie listy strumem).
 * Klawiatura ma własne powtarzanie systemu (przyspieszenie w nasłuchu klawiszy).
 */
let navRepeat: { source: string; timer: number } | null = null;
function stopNavRepeat(): void {
  if (navRepeat) window.clearTimeout(navRepeat.timer);
  navRepeat = null;
}
function startNavRepeat(nav: Nav, source: string): void {
  stopNavRepeat();
  const started = performance.now();
  const rep = { source, timer: 0 };
  const tick = () => {
    const sc = top();
    if (navRepeat !== rep || !sc) return stopNavRepeat();
    sc.nav(nav);
    const held = performance.now() - started;
    rep.timer = window.setTimeout(tick, held > 2600 ? 26 : held > 1400 ? 50 : 90);
  };
  rep.timer = window.setTimeout(tick, 360);
  navRepeat = rep;
}

function onAction(e: InputEvent): void {
  if (e.pressed) lastKeyInput = performance.now();
  if (!e.pressed && navRepeat?.source === e.action) stopNavRepeat();
  if (e.pressed && e.source === 'gamepad') {
    const guitar = isGuitarId(input.padId);
    if (guitar !== padIsGuitar() && currentDevice() === 'gamepad') {
      setGuitarPad(guitar);
      top()?.render();
    } else setGuitarPad(guitar);
    useDevice('gamepad');
  }
  // „Naciśnij dowolny klawisz”: przycisk pada tylko budzi menu (autor 2026-12-16, 0.3.38: próg gitary = „zatwierdź”
  // wybierał od razu GRAJ SOLO ze schowanego menu i gra przeskakiwała do wyboru utworu).
  if (mode === 'start') {
    if (e.pressed && e.source === 'gamepad') {
      padPressUsed = e.time;
      wake();
    }
    return;
  }
  // Menu: pad nawiguje stałymi przyciskami (klawiaturę obsługuje osobny nasłuch niżej).
  const sc = top();
  if (sc) {
    if (!e.pressed || e.source !== 'gamepad') return;
    // Start w pauzie wznawia grę (jak Esc na klawiaturze).
    if (e.action === 'pause' && sc === pauseMenu) {
      padPressUsed = e.time;
      sfx('confirm');
      return practice ? resumePractice() : resumePlay();
    }
    // Głosowanie: progi głosują, a z przycisków menu zostaje tylko wyjście.
    if (sc === showScreen && showScreen.voting) {
      const f = FRET_ACTIONS.indexOf(e.action);
      if (f >= 0) showScreen.vote(e.slot, f);
      else if (e.action === 'fav') showScreen.nav('fav');
      return;
    }
    if (!NAV_ACTIONS.has(e.action) || e.time === padPressUsed) return;
    let nav: Nav = e.action as NavAction;
    // Dorzucenie do setlisty: RB, na gitarze pomarańczowy + zielony (autor 0.4.39); poza wyborem utworu nic.
    if (nav === 'confirm' && input.padButtonHeld(4) && (sc === songSelect || (sc === campaignScreen && campaignScreen.canSwap))) nav = 'add';
    if (nav === 'add') {
      if (sc === songSelect) songSelect.quickSetlist();
      else if (sc === campaignScreen) campaignScreen.openSwap();
      return;
    }
    // LB / pomarańczowy próg + góra / dół (strum) = skok o grupę (autor 2026-12-16).
    if ((nav === 'up' || nav === 'down') && input.padButtonHeld(4)) nav = nav === 'up' ? 'pageUp' : 'pageDown';
    // Żółty próg (Y) + strum = zakładki na wynikach i w najlepszych wynikach (autor 2026-12-17, 0.4.29): w dół w prawo.
    else if ((nav === 'up' || nav === 'down') && input.padButtonHeld(3) && (sc === results || sc === highScores || sc === setlistBrowser)) {
      sc.nav(nav === 'up' ? 'left' : 'right');
      return;
    }
    // Sam żółty na tych ekranach czeka na strum (nie usuwa ani nie przełącza niczego).
    if (nav === 'del' && (sc === results || sc === highScores || sc === setlistBrowser)) return;
    sc.nav(nav);
    if (nav === 'up' || nav === 'down' || nav === 'pageUp' || nav === 'pageDown') startNavRepeat(nav, e.action);
    else if ((nav === 'left' || nav === 'right') && sc.repeatAdjust) startNavRepeat(nav, e.action);
    return;
  }
  // Kalibracja: przyciski menu z pada mają pierwszeństwo (autor 2026-12-16: na gitarze zielony to też próg gry,
  // więc zdarzenie progu blokowało „zapisz”; kalibracja i tak liczy tylko strum).
  if (mode === 'calibrate' && e.pressed && e.source === 'gamepad') {
    if (e.action === 'back') return leaveCalibration(false);
    if (calibrationResult !== null && e.action === 'confirm') return leaveCalibration(true);
    if (calibrationResult !== null && e.action === 'alt') return enterCalibration();
    // Strum gitary / krzyżak (autor 2026-12-17, 0.4.29: na gitarze kalibrator nie reagował): kalibrator otwarty
    // z ustawień ma bieżący profil klawiatury bez przypisań pada, a strum gitary to w menu krzyżak góra / dół.
    if (calibrationResult === null && (e.action === 'up' || e.action === 'down')) return calibrationTap(e);
  }
  if (e.source === 'gamepad' && e.pressed && !NAV_ACTIONS.has(e.action)) padPressUsed = e.time;
  if (watching && mode === 'play') {
    if (e.pressed && (e.action === 'left' || e.action === 'right')) seekWatch(e.action === 'left' ? -5 : 5);
    else if (e.pressed && e.action === 'pause') enterPause();
    return;
  }
  if (NAV_ACTIONS.has(e.action)) return;
  const strum = e.pressed && (e.action === 'strumUp' || e.action === 'strumDown');
  const fret = FRET_ACTIONS.indexOf(e.action);
  switch (mode) {
    case 'play': {
      // Gra wieloosobowa: zdarzenie należy do toru gracza ze slotu wejścia.
      const L = mp ? mp.lanes[e.slot] : undefined;
      if (mp && !L) return;
      const j = L?.judge ?? judge;
      if (e.pressed && e.action === 'pause') return enterPause();
      if (L?.meter.failed) return;
      if (e.pressed && e.action === 'ultra') return handleJudgeEvents(runOf(j).activateUltra(), L);
      if (autoplay) return;
      const t = songTimeOf(e) - calibLag(L);
      if (rewinding(songTimeOf(e) + RESUME_EARLY)) return;
      // Diagnostyka F3: co ocena zrobiła z ostatnim uderzeniem (autor 2026-12-11).
      const judged = (what: string, events: JudgeEvent[]) => {
        if (!L) lastJudged = `${what} ${t.toFixed(3)} s, progi ${fretBits(e.held)} → ${events.map((x) => x.kind).join(', ') || 'nic'}`;
        if (!L) logInput(e, t, events.map((x) => x.kind).join(',') || 'nic');
        handleJudgeEvents(events, L);
      };
      // Zdarzenia, których ocena nie dostaje (np. puszczenie progu w gamepad mode), też do historii F3.
      const counted = (L?.controls ?? controls()).gamepadMode ? (fret >= 0 && e.pressed) || strum : strum || fret >= 0;
      if (!L && !counted) logInput(e, t, '—');
      if ((L?.controls ?? controls()).gamepadMode) {
        if (fret >= 0 && e.pressed) {
          noteInput();
          judged('tap', runOf(j).tap(t, fret, e.held));
        } else if (strum) {
          // Strum w gamepad mode gra nuty open.
          judged('strum (open)', runOf(j).openStrum(t));
        }
      } else if (strum) {
        noteInput();
        inputViewer.strum(performance.now());
        judged('strum', runOf(j).strum(t, e.held));
      } else if (fret >= 0) {
        judged('próg', runOf(j).fretChange(t, e.held));
      }
      return;
    }
    case 'calibrate':
      if (e.pressed && e.action === 'pause') return leaveCalibration(false);
      if (calibrationResult !== null) return;
      if (strum) calibrationTap(e);
      return;
  }
}

/** Uderzenie w kalibratorze; to samo wciśnięcie jako strum z profilu i jako krzyżak liczy się raz. */
let lastCalibTap = -1;
function calibrationTap(e: InputEvent): void {
  const t = songTimeOf(e);
  if (t < 0 || Math.abs(t - lastCalibTap) < 0.04) return;
  lastCalibTap = t;
  calibrationTaps.push(t);
  if (calibrationTaps.length >= CALIBRATION_TAPS) {
    calibrationResult = calibrationMs(calibrationTaps, 60 / METRONOME_BPM);
    // Obraz: uderzenia względem nut rysowanych z obecnym przesunięciem; wynik = przesunięcie, przy którym
    // nuta dotyka linii wtedy, gdy gra oczekuje uderzenia (kalibracja dźwięku osoby).
    if (calibrationResult !== null && calibKind === 'video')
      calibrationResult = Math.max(-300, Math.min(300, calibrationResult + prefs.videoOffset(calibOwner) - prefs.calibration(calibOwner)));
    if (calibrationResult === null) calibrationTaps = [];
    else player.pause();
  }
  drawCalibration();
}

/** Klawisze w menu: stałe (strzałki, Enter, Esc, Tab, Del), niezależne od przypisań gry. */
const KEY_NAV: Record<string, Nav> = {
  ArrowUp: 'up',
  ArrowDown: 'down',
  ArrowLeft: 'left',
  ArrowRight: 'right',
  Enter: 'confirm',
  NumpadEnter: 'confirm',
  Escape: 'back',
  Backspace: 'back',
  Tab: 'alt',
  Delete: 'del',
  PageUp: 'pageUp',
  PageDown: 'pageDown',
  Insert: 'add',
};

// Nasłuch w fazie przechwytywania: menu dostaje klawisze przed warstwą wejścia gry.
window.addEventListener(
  'keydown',
  (e) => {
    const openCamera = e.code === 'F7' && e.shiftKey && !e.ctrlKey && !e.altKey && !e.metaKey;
    if (inspection || (openCamera && mode === 'menu' && top() === mainMenu && !input.capturing)) {
      e.preventDefault();
      e.stopImmediatePropagation();
      if (e.repeat) return;
      if (!inspection) {
        inspection = new FreeCamera();
        document.body.append(stageTools);
        stageTools.hidden=false;
        document.body.classList.add('inspecting-stage');
        syncMenuMusic();
        lockCamera();
      } else if (e.code === 'Escape') closeInspection();
      else {controlArtist(e.code);inspection.keys.add(e.code);}
      return;
    }
    if (e.code === 'F3') {
      e.preventDefault();
      if (e.repeat) return;
      if (e.shiftKey) {
        debugOn = !debugOn;
        applyDebug();
      } else {
        settings.showFps = !settings.showFps;
        saveSettings(settings);
      }
      return;
    }
    // Przeglądarka i przycisk menu korzystają z tego samego trybu. Electron obsługuje F11 w procesie głównym.
    if (e.code === 'F11' && !desktopBridge() && fullscreenSupported() && !input.capturing && !e.altKey && !e.ctrlKey && !e.metaKey && !e.shiftKey) {
      e.preventDefault();
      e.stopImmediatePropagation();
      if (!e.repeat) void toggleFullscreen();
      return;
    }
    // F8: wyciszenie wszystkiego, wszędzie (prośba autora 2026-12-09); po przeładowaniu dźwięk wraca.
    if (e.code === 'F8' && !input.capturing) {
      e.preventDefault();
      e.stopImmediatePropagation();
      if (!e.repeat) toggleMute();
      return;
    }
    if (input.capturing) return;
    useDevice('keyboard');
    if (watching && mode === 'play') {
      e.preventDefault();
      e.stopImmediatePropagation();
      if (e.code === 'ArrowLeft' || e.code === 'ArrowRight') seekWatch(e.code === 'ArrowLeft' ? -5 : 5);
      else if (!e.repeat && ['Escape', 'Enter', 'Space', 'Backspace'].includes(e.code)) enterPause();
      return;
    }
    if (mode === 'start') {
      if (e.repeat) return;
      e.preventDefault();
      e.stopImmediatePropagation();
      return wake();
    }
    // Kalibracja: Enter zapisuje, Tab powtarza, Backspace / Esc anuluje (strum i pauza idą do gry).
    if (mode === 'calibrate' && !e.repeat) {
      const stop = () => (e.preventDefault(), e.stopImmediatePropagation());
      if (e.code === 'Backspace' || (e.code === 'Escape' && calibrationResult !== null)) return stop(), leaveCalibration(false);
      if (calibrationResult !== null && (e.code === 'Enter' || e.code === 'NumpadEnter')) return stop(), leaveCalibration(true);
      if (calibrationResult !== null && (e.code === 'Tab' || e.code === 'KeyR')) return stop(), enterCalibration();
    }
    const sc = top();
    // Gra wieloosobowa: Esc zawsze pauzuje (także gdy grają same pady).
    if (!sc && mp && mode === 'play' && e.code === 'Escape' && !e.repeat) {
      e.preventDefault();
      e.stopImmediatePropagation();
      return enterPause();
    }
    // Globalna głośność (autor 2026-12-10): w grze tylko klawisz, którego nie używa żaden gracz. W polach tekstowych
    // nie (nick, hasło, nazwa); wyjątek: puste pole szukania (ma fokus zawsze), tam pierwszy znak i tak nic nie znaczy.
    const vol = volumeStepOf(e.code);
    const field = (e.target as HTMLElement | null)?.closest?.('input, textarea') as HTMLInputElement | null;
    const volumeKey = vol !== 0 && (!field || (field.type === 'search' && field.value === ''));
    if (!sc) {
      if (volumeKey && !(mode === 'play' && gameUsesKey(e.code))) {
        e.preventDefault();
        e.stopImmediatePropagation();
        stepVolume(vol);
      }
      return;
    }
    e.stopImmediatePropagation();
    // Lobby najpierw: klawisz progu dołącza gracza (np. Num + w Klawiaturze 2).
    if (volumeKey && sc !== lobby) {
      e.preventDefault();
      return stepVolume(vol);
    }
    if (sc.key(e)) return;
    if (volumeKey) {
      e.preventDefault();
      return stepVolume(vol);
    }
    const nav = KEY_NAV[e.code];
    if (nav === 'add') {
      e.preventDefault();
      if (sc === songSelect && !e.repeat) songSelect.quickSetlist();
      else if (sc === campaignScreen && !e.repeat) campaignScreen.openSwap();
      return;
    }
    if (nav) {
      e.preventDefault();
      if (!e.repeat) keyHeldSince = performance.now();
      if (!e.repeat || nav === 'up' || nav === 'down' || nav === 'left' || nav === 'right' || nav === 'pageUp' || nav === 'pageDown') {
        // Przytrzymana strzałka na liście przyspiesza (autor 2026-12-16): po 1,2 s dwa kroki, po 2,5 s cztery.
        const held = e.repeat && (nav === 'up' || nav === 'down') ? performance.now() - keyHeldSince : 0;
        const steps = held > 2500 ? 4 : held > 1200 ? 2 : 1;
        for (let k = 0; k < steps; k++) sc.nav(nav);
      }
    }
  },
  true,
);
window.addEventListener('pointerdown', (event) => {
  // Wymiana DOM przez wake() przed click anulowałaby kliknięcie skrótu lub linku.
  if (!(event.target as Element).closest('.menu-keys a, .menu-keys button, .menu-footer a')) wake();
}, true);

/** Chwila pierwszego wciśnięcia przytrzymanej strzałki (przyspieszanie listy). */
let keyHeldSince = 0;

// Mysz w menu: prawy przycisk i boczny „wstecz” cofają (jak Backspace). Menu kontekstowe tylko w polach tekstowych.
const inTextField = (e: Event) => !!(e.target as HTMLElement | null)?.closest?.('input, textarea');
window.addEventListener('contextmenu', (e) => {
  if (!inTextField(e)) e.preventDefault();
});
window.addEventListener('mousedown', (e) => {
  if (e.button === 3) e.preventDefault(); // bez cofania strony w przeglądarce
});
window.addEventListener('mouseup', (e) => {
  if (inspection || (e.button !== 2 && e.button !== 3)) return;
  if (e.button === 3) e.preventDefault();
  if (e.button === 2 && inTextField(e)) return;
  const sc = top();
  if (!sc || mode === 'start') return;
  useDevice('keyboard');
  sc.nav('back');
});

// Skrót testowy (tylko w grze i przy włączonej nakładce debugowej F3): P włącza autoplay.
window.addEventListener('keydown', (e) => {
  if (!debugOn || mode !== 'play' || e.repeat || e.code !== 'KeyP' || top()) return;
  if (controls().bindings.keyboard && GAME_ACTIONS.some((a) => controls().bindings.keyboard[a].includes('KeyP'))) return;
  autoplay = !autoplay;
  if (autoplay) autoplayUsed = true;
  applyAudioAndStatus();
});

/** Wynik ostatniego uderzenia do nakładki F3. */
let lastJudged = '';
/**
 * Historia wejścia w grze do nakładki F3 (autor 2026-12-11: strum na padzie czasem nie łapie). W pauzie stoi,
 * więc po nieudanym uderzeniu wystarczy Start i zrzut ekranu. Δ = czas zdarzenia minus czas klatki utworu.
 */
const inputLog: string[] = [];
function logInput(e: InputEvent, t: number, result: string): void {
  const code = e.code === undefined ? '' : e.source === 'gamepad' ? padLabel(e.code as number) : keyLabel(String(e.code));
  const delta = Math.round((t + calibLag() - songTime) * 1000);
  inputLog.push(`${t.toFixed(3)} Δ${delta} ${e.action}${e.pressed ? '↓' : '↑'} ${e.source === 'gamepad' ? 'pad' : 'kl'} ${code} ${fretBits(e.held)} → ${result}`);
  if (inputLog.length > 8) inputLog.shift();
}
/** Maska progów jako pięć znaków (zielony pierwszy). */
function fretBits(mask: number): string {
  return [0, 1, 2, 3, 4].map((i) => (mask & (1 << i) ? 'X' : '·')).join('');
}
function lastInputLine(): string {
  const ev = input.lastEvent;
  if (!ev) return 'wejście: brak zdarzeń';
  const code = ev.source === 'gamepad' ? padLabel(ev.code as number) : keyLabel(String(ev.code));
  const ago = Math.round(performance.now() - ev.time);
  return `wejście: ${ev.action} ${ev.pressed ? '↓' : '↑'} (${ev.source} ${code}) ${ago} ms temu · progi ${fretBits(input.held)} · opóźnienie pada ${input.padLagMs.toFixed(0)} ms`;
}

debug.extra = () => [
  `${currentEntry.title} (${library.entries.indexOf(currentEntry) + 1}/${library.entries.length}) · ${partLabel(part)}`,
  `utwór ${songTime.toFixed(3)} s / ${player.duration.toFixed(1)} s · ${mode}${autoplay ? ' · AUTOPLAY' : ''}`,
  `prędkość nut ${highway.speed}× (widać ${highway.lookahead.toFixed(2)} s)`,
  `audio ${audio.ctx.sampleRate} Hz, wyjście ${(audio.outputLatency * 1000).toFixed(0)} ms, kalibracja ${calibrationOf()} ms`,
  `pad: ${input.padName() ?? 'brak'}${allGamepads().map((g) => g && guitarOf(g.id)).filter(Boolean).map((m) => ` · ${m!.name} ${m!.key}`).join('')}`,
  `sterowanie: ${controlName(controls(), prefs.choicesFor(soloPlayer()).map((c) => c.cp))} · ${controls().gamepadMode ? 'gamepad mode' : 'strum'}`,
  lastInputLine(),
  `ocena: ${lastJudged || '—'}`,
  `strum pada w grze: ${input.strumCodes().map(padLabel).join(' ') || 'brak'}`,
  ...inputLog,
  ...desktopPads().map((g) => `gitara ${g.index}: B${g.buttons.map((b, i) => (b.pressed ? i : '')).filter((x) => x !== '').join(',')} A${g.axes.map((a) => a.toFixed(2)).join(',')}`),
  ...[...Object.values(desktopRaw()), ...hidRaw()].map((r) => `raport: ${r}`),
  `P autoplay · F3 debug · przeciągnij folder / ZIP / .sng na okno`,
];

// Gra rytmiczna nie może grać w tle: przy ukryciu karty pauzujemy.
document.addEventListener('visibilitychange', () => {
  if (document.hidden && mode === 'play') enterPause();
  if (document.hidden) menuAudio.stopPreview();
  // Po długim czasie w tle przeglądarka / system potrafi wstrzymać dźwięk (autor 2026-12-16: gra „dziwnie się
  // zachowywała” po powrocie): wznawiamy go i odświeżamy muzykę menu.
  if (!document.hidden && mode !== 'start') {
    void audio.ctx.resume().catch(() => undefined);
    syncMenuMusic();
  }
});

/** O tej nowszej wersji gry aplikacja już powiedziała. */
const NEWER_KEY = 'ultrahero.newerSeen';
const isNewer = (a: string, b: string) => a.localeCompare(b, 'en', { numeric: true }) > 0;

// Metronom od razu, biblioteka w tle.
void loadEntry(metronomeOf());
void library
  .init(fetchBuiltInFiles().catch(() => new Map<string, Uint8Array>()))
  .then(() => {
    // Aplikacja na komputer: zapisany serwer gry nie odpowiadał, gramy z tego komputera.
    const down = desktopBridge()?.getServer?.().down;
    if (down) startNote(t('set.server.down', { server: new URL(down.server).host, error: down.error }), 8000);
    // Gra z aplikacji nie pasuje do serwera, więc przyszła z niego; albo pasuje, ale jest już nowsza (raz na wersję).
    const app = desktopBridge()?.getServer?.();
    if (app?.play === 'local' && app.refused) startNote(t(`set.play.refused.${app.refused}` as TKey), 9000);
    else if (app?.own && app.version && app.serverVersion && isNewer(app.serverVersion, app.version) && localStorage.getItem(NEWER_KEY) !== app.serverVersion) {
      localStorage.setItem(NEWER_KEY, app.serverVersion);
      startNote(t('set.play.newer', { version: app.serverVersion }), 7000);
    }
    if (library.folderState === 'prompt') hud.toast(t('lib.folderPrompt'), 6000);
  });

// Przeciąganie paczek (folder, ZIP, .sng) na okno gry: zapisują się w przeglądarce.
window.addEventListener('dragover', (e) => {
  e.preventDefault();
  if (e.dataTransfer) e.dataTransfer.dropEffect = 'copy';
});
window.addEventListener('drop', (e) => {
  e.preventDefault();
  if (!e.dataTransfer) return;
  if (!library.canAdd) return hud.toast(t('lib.addOff'), 5000);
  hud.toast(t('lib.readingFiles'), 60000);
  void readDrop(e.dataTransfer).then((files) => importFiles(memoryFiles(files, Date.now())));
});

mainMenu.reset();
setStack([mainMenu]);
rotateHint.textContent = t('rotate');

pixels.resize();
applyViewport();
applyDebug();
hud.setStats(judge.stats);
hud.setBanner('');
hud.setHint('');
applyAudioAndStatus();

/** Warstwa gładka: tor solo albo tory wszystkich graczy. */
const nothing = new THREE.Scene();
function drawHighways(gl: THREE.WebGLRenderer): void {
  if (coldTracks && gemsReady) {
    for (const h of mp ? mp.lanes.map((L) => L.highway) : [highway]) {
      h.prepare();
      warmUp(gl, h.scene, [h.camera]);
    }
    coldTracks = false;
    // Na torze stoją jeszcze wzory nut: ta jedna klatka zostaje pusta.
    gl.clear();
    // Puste rysowanie przenosi czystą klatkę na całą teksturę: tory kilku graczy przenoszą tylko swoje pasy,
    // więc obok nich zostawałyby na cały utwór resztki tej próby.
    return gl.render(nothing, highway.camera);
  }
  const rt = gl.getRenderTarget();
  if (!mp?.layout || !rt) return gl.render(highway.scene, highway.camera);
  // Każdy tor przycięty do swojego pasa (dół toru jest szerszy niż odstęp między torami).
  const { slots } = mp.layout;
  mp.lanes.forEach((L, i) => {
    const s = slots[i];
    const x = Math.round(s.left * rt.width);
    const y = Math.round((1 - s.bottom) * rt.height);
    rt.scissor.set(x, y, Math.round(s.right * rt.width) - x, Math.round((1 - s.top) * rt.height) - y);
    rt.scissorTest = true;
    gl.setRenderTarget(rt);
    gl.clearDepth();
    gl.render(L.highway.scene, L.highway.camera);
  });
  rt.scissorTest = false;
  gl.setRenderTarget(rt);
}

/**
 * Wspólne Ultra (autor 2026-12-10, tylko kooperacja): współczynnik Ultra każdego gracza zależy od tego, ilu
 * graczy ma Ultra włączone naraz. Wzrost ogłasza napis u góry ekranu.
 */
let teamFactorShown = ULTRA_FACTOR;
/** Przez tyle sekund od startu utworu przy torach widać klawisze graczy (potem tylko w pauzie). */
const KEYS_HINT_SECONDS = 6;
function updateTeamUltra(): void {
  if (!mp || mp.mode !== 'coop') return;
  const active = mp.lanes.filter((L) => L.judge.ultraActive).length;
  const f = teamUltraFactor(active);
  for (const L of mp.lanes) runOf(L.judge).setUltraFactor(f);
  if (f > teamFactorShown && active > 1 && mode === 'play') hud.showSection(t('ultra.team', { n: f }));
  teamFactorShown = f;
}

const start = performance.now();
let last = start;
/** Koniec gry dla „Teraz gra”: tryb wyszedł z gry i pauzy (wyniki, menu). */
let wasPlaying = false;
/** Status w Discordzie (aplikacja, tylko po włączeniu); powtórki i utwór próbny też są grą na scenie, kalibracja nie. */
let discordOn = false;
function discordNow(entry: LibraryEntry | null): void {
  const send = settings.discord && entry && entry.origin !== 'metronome';
  if (!send && !discordOn) return;
  discordOn = !!send;
  desktopBridge()?.setPlaying?.(send ? { title: entry.title, artist: entry.artist, leftMs: Math.max(0, (player.duration - songTime) / player.rate) * 1000 } : null);
}
function trackPlaying(): void {
  const on = mode === 'play' || mode === 'paused';
  if (wasPlaying && !on) {
    // Raport klatek utworu; próbny zapisuje się sam, a kalibracja i podgląd nic nie mówią.
    if (!testSong && currentEntry.origin !== 'metronome') reportFrames('song');
    if (flow.tooHeavy() && settings.quality === 'auto' && settings.tested && settings.tested !== 'low') {
      const level = lower(settings.tested);
      setLevel(level);
      hud.toast(t('quality.lowered', { level: t(`set.quality.${level}`) }), 8000);
    }
    live.announceStop();
    void playTimer.end('quit');
    discordNow(null);
  }
  if (on && !wasPlaying) discordNow(currentEntry);
  wasPlaying = on;
}
window.addEventListener('pagehide', () => {
  live.announceStop(true);
  void playTimer.end('quit', true);
});

/** Kto gra i w jakim trybie (do pomiaru czasu); goście i gra bez serwera nie mają profilu. */
function playStart(): PlayStart {
  const { title, artist } = currentEntry;
  const person = (id: string | null, p: Part) => {
    const s = id ? profiles.session(id) : null;
    return s ? [{ profileId: s.profile.id, token: s.token, instrument: p.instrument, difficulty: p.difficulty }] : [];
  };
  if (mp) {
    const players = mp.lanes.flatMap((L) => person(L.playerId, L.part));
    return { kind: mp.mode, title, artist, campaign: campRun?.camp.id, players: players.filter((x, i) => players.findIndex((y) => y.profileId === x.profileId) === i) };
  }
  const kind = practice || currentEntry.origin === 'metronome' ? 'practice' : campRun ? 'campaign' : setRun ? 'setlist' : 'solo';
  return { kind, title, artist, campaign: kind === 'campaign' ? campRun?.camp.id : undefined, players: person(playerId ?? profiles.sessions[0]?.profile.id ?? null, part) };
}
/** W ćwiczeniach fragment leci w kółko: bez gry przez tyle czasu licznik staje (ktoś odszedł od gitary). */
const PRACTICE_IDLE_MS = 60_000;

// Audio decoding and model preparation run concurrently. Only a rendered frame
// can release the start, and a pause or player replacement cancels it.
const curtain = document.createElement('div');
curtain.className = 'concert-loading';
curtain.hidden = true;
curtain.setAttribute('role','status');
curtain.innerHTML = '<div><strong></strong><progress></progress><span></span></div>';
document.body.append(curtain);
const loadMeter = curtain.querySelector('progress')!;
const phase = curtain.querySelector('span')!;
let waitingForStage: SongPlayer | undefined;
let primed = false;
/** Tory zmieniają się z graczem i wyglądem, więc idą na kartę przed każdym startem (0.5.68). */
let coldTracks = false;
/** Pierwsza klatka gotowej sceny pokazuje napis na kurtynie, dopiero następna wgrywa resztę. */
let stageDrawn = false;
let gemsReady = false;
void loadGems().catch(error=>console.warn('Using sprite fallback',error)).then(()=>{gemsReady=true;});

// `settings.scene`, nie pytanie do aplikacji: to funkcja klatki, a tamto czekało na jej główny proces (0.5.73).
function gameBackground() {
  const owner = mp ? mp.lanes[0]?.owner ?? null : soloOwner();
  return backgroundHere(prefs.prefs(owner)?.background ?? settings.background, settings.scene);
}

/** Jakość `auto` bez wyniku próby: przed tym koncertem trzeba sprawdzić, co udźwignie ten komputer. */
const untested = () => settings.quality === 'auto' && !settings.tested && !!underground?.assetsReady;
let trialShown = false;
const flow = new SongFlow();

function setLevel(level: Level): void {
  settings.tested = level;
  const scene = useLevel(settings, level, settings.scene);
  void desktopBridge()?.setScene?.(scene);
  applyPlayerPrefs();
  saveSettings(settings);
}

/** Rysuje koncert tak szybko, jak się da (też szybciej niż monitor), i wybiera poziom. Trwa poniżej sekundy, na wolnym komputerze parę. */
function tryQuality(): void {
  const stage = underground!, gl = pixels.gl, { renderW, renderH } = pixels.viewport, pixel = new Uint8Array(4);
  const look = { energy: 0.7, ultra: true, ultraLook: ultraStageLook() };
  const run = (ms: number): number => {
    const from = performance.now();
    let frames = 0, spent = 0;
    do {
      const seconds = (performance.now() - start) / 1000;
      stage.update(seconds, { ...look, beat: seconds * 2 }, renderW, renderH, { playing: false, seconds: 0, vocal: 'dance' });
      pixels.render(undefined, drawHighways, () => renderConcert(gl, stage));
      // Bez odczytu karta tylko zbierałaby zlecenia, a czas mierzyłby samą kolejkę.
      gl.getContext().readPixels(0, 0, 1, 1, gl.getContext().RGBA, gl.getContext().UNSIGNED_BYTE, pixel);
      frames++;
      spent = performance.now() - from;
    } while (spent < ms);
    return spent / frames;
  };
  pixels.sceneScale = 1;
  const level = chooseLevel((l) => {
    pixels.smoothing = PRESETS[l].smoothing;
    if (stage.configure(PRESETS[l])) stage.warm(gl, renderW, renderH);
    // Pierwsze klatki są wolniejsze: karta dopiero się rozpędza.
    run(150);
    return run(250);
  });
  setLevel(level);
  // Poziom ustawia też rodzaj nut.
  coldTracks = true;
  hud.toast(t('quality.chosen', { level: t(`set.quality.${level}`) }), 6000);
}

/** Prawie przezroczysta warstwa z próbą napisów HUD-u nad kurtyną; znika tuż przed startem utworu. */
const rehearsal = document.createElement('div');
rehearsal.className = 'rehearsal';
let rehearsed = 0;
let readyAt = 0;
/** Kiedy zaczęło się czekanie na równe klatki tuż przed startem i ile ich już było z rzędu. */
let calmed = 0;
let evenFrames = 0;
/** Numer startu utworu: średnia i minimum licznika klatek są z jednego utworu. */
let songRun = 0;
/** Sprzątanie pamięci na żądanie; jest tylko w aplikacji (`--expose-gc`). */
const collect = (window as unknown as { gc?: () => void }).gc;

/** Zapis zgubionych klatek (0.6.10): w grze same liczby, raport po utworze. */
const frameLog = new FrameLog();
const frameState = { shot: '', ultra: false, stars: '', mult: 1, section: '', vocal: '' };
/** Pamięć zajęta przez grę: nagły spadek to sprzątanie. Dokładna tylko w aplikacji. */
const heapNow = (): number => (performance as unknown as { memory?: { usedJSHeapSize: number } }).memory?.usedJSHeapSize ?? 0;
let cardName: string | undefined;
function card(): string {
  if (cardName === undefined) {
    const gl = pixels.gl.getContext(), ext = gl.getExtension('WEBGL_debug_renderer_info');
    cardName = String(ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER)).slice(0, 120);
  }
  return cardName;
}
/** Po utworze: raport do pamięci przeglądarki i, gdy ktoś jest zalogowany, na serwer. */
function reportFrames(kind: 'song' | 'test'): FrameReport | null {
  const v = pixels.viewport, bg = gameBackground();
  const r = frameLog.finish({
    version: __APP_VERSION__, kind, title: currentEntry.title, artist: currentEntry.artist, app: !!desktopBridge(),
    limit: settings.frameLimit < refresh.hz ? settings.frameLimit : 0, hz: refresh.hz, screen: `${Math.round(v.renderW * v.scale)}×${Math.round(v.renderH * v.scale)}`,
    quality: settings.quality === 'auto' ? `auto/${settings.tested || '-'}` : settings.quality,
    scene: bg === 'underground' ? `${bg} ${settings.crowd}${settings.dancers ? ' dancers' : ''}${settings.backShots ? ' back' : ''} ${settings.stageLights} msaa${settings.smoothing}` : bg, card: card(),
  });
  if (!r) return null;
  saveFrames(r);
  const who = (playerId && profiles.session(playerId)) || profiles.sessions[0];
  if (who) void profiles.sendFrames(who.token, r).catch(() => undefined);
  return r;
}

/** Utwór próbny testu wydajności: gra się sam, a to, co się w nim dzieje, układa `testScript`. */
let testSong: { ultras: number; bubble: boolean } | null = null;
const whammyNow = () => (watching?.play ? (watching.play.whammy ? 0.7 : 0) : testSong ? testScript.whammy(songTime) : input.whammy);
function startTestSong(): void {
  lesson = null;
  underground?.hold();
  primed = false;
  testSong = { ultras: 0, bubble: false };
  songChoice = null;
  campRun = null;
  setStack([]);
  mode = 'play';
  player.pause();
  hud.setBanner('');
  void loadEntry(testEntry(audio.ctx));
}
function endTestSong(done: boolean): void {
  if (!testSong) return;
  const report = done ? reportFrames('test') : null;
  testSong = null;
  autoplay = false;
  resultShown = true;
  player.pause();
  underground?.hold();
  mode = 'menu';
  if (report) benchmarkScreen.finish(report);
  setStack(report ? [mainMenu, settingsScreen, benchmarkScreen] : [mainMenu, settingsScreen]);
  void loadEntry(metronomeOf());
}
/** Przed każdą klatką próby: autoplay, Ultra, dymek i ujęcie według scenariusza. */
function runTestSong(): void {
  if (!testSong || !player.playing) return;
  autoplay = !testScript.misses(songTime);
  autoplayUsed = true;
  underground?.hold(testScript.shot(songTime, settings.backShots));
  const n = testScript.ultra(songTime);
  if (n > testSong.ultras) {
    testSong.ultras = n;
    judge.ultraMeter = 1;
    handleJudgeEvents(judge.activateUltra());
  }
  if (!testSong.bubble && songTime > 12) {
    testSong.bubble = true;
    frameLog.note('bubble', performance.now());
    live.show({ type: 'play', nicks: ['Ultra Hero'], title: 'Test', artist: '', mode: 'solo' });
  }
}

let benchLevel = '';
let benchSeen = 0;
/** Test wydajności: prawdziwy koncert, rysowany tak szybko, jak się da (monitor pokazuje część klatek). */
function runBenchmark(now: number): void {
  const stage = underground ??= new Underground(), b = benchmarkScreen.test!, gl = pixels.gl, { renderW, renderH } = pixels.viewport;
  screenDim.classList.remove('on');
  if (!stage.assetsReady || !gemsReady) {
    benchLevel = '';
    return void pixels.render(undefined, undefined, renderHouse);
  }
  // Zasłonięte okno przeglądarka odświeża raz na sekundę.
  if (benchLevel && now - benchSeen > 400) b.again();
  const { level, shot } = b.step!;
  pixels.sceneScale = 1;
  pixels.smoothing = PRESETS[level].smoothing;
  stage.hold(shot);
  const fresh = stage.configure(PRESETS[level]);
  if (fresh || !benchLevel) stage.warm(gl, renderW, renderH);
  benchLevel = level;
  const ctx = gl.getContext(), pixel = new Uint8Array(4), from = performance.now();
  const look = { energy: 0.7, ultra: true, ultraLook: ultraStageLook() };
  // Zajęta karta trzyma pełne taktowanie, więc wynik mówi, co potrafi, a nie, ile teraz musi.
  for (let at = from; at - from < 12 && b.step?.shot === shot && b.step.level === level;) {
    const seconds = (now - start + at - from) / 1000;
    stage.update(seconds, { ...look, beat: seconds * 2 }, renderW, renderH, { playing: false, seconds: 0, vocal: 'dance' });
    pixels.render(undefined, drawHighways, () => renderConcert(gl, stage));
    ctx.readPixels(0, 0, 1, 1, ctx.RGBA, ctx.UNSIGNED_BYTE, pixel);
    const end = performance.now();
    b.frame(end - at);
    at = end;
  }
  // Czas przerwy liczy się od końca pracy, bo na wolnym komputerze sama klatka trwa długo.
  benchSeen = performance.now();
  benchmarkScreen.progress(now);
}

function playWhenReady() {
  waitingForStage = player;
  coldTracks = true;
  rehearsed = 0;
  calmed = 0;
}

/** Prawy brzeg (ostatniego) toru przy dole ekranu, w pikselach strony; null, gdy toru nie widać. */
function trackEdge(): number | null {
  if (mode !== 'play' && mode !== 'paused' && mode !== 'calibrate') return null;
  const v = pixels.viewport, last = mp?.lanes.at(-1)?.highway ?? highway;
  return (v.offsetX + last.bottomRight() * v.renderW * v.scale) / (window.devicePixelRatio || 1);
}

/** Lewy brzeg toru solo przy dole ekranu, w pikselach strony. */
function trackLeft(): number {
  const v = pixels.viewport;
  return (v.offsetX + highway.bottomLeft() * v.renderW * v.scale) / (window.devicePixelRatio || 1);
}

/** Gotowe napisy, żeby zapis klatek nie tworzył nowych w trakcie utworu. */
const starNames = Array.from({ length: 12 }, (_, i) => `${i >> 1}${i % 2 ? '+' : ''}`);
const indexNames: string[] = [];
const sectionNames = (i: number) => (indexNames[i + 1] ??= String(i));
let lastRefresh = start;
let screenShown = '';
function frame(now: number): void {
  // Inny monitor może mieć inne odświeżanie.
  const at = `${screen.width}×${screen.height} ${window.innerWidth}×${window.innerHeight}`;
  if (at !== screenShown) {
    screenShown = at;
    refresh.reset();
  }
  refresh.tick(now - lastRefresh);
  lastRefresh = now;
  if (limiter.skip(now, now - last, refresh.interval, benchmarkScreen.running ? 0 : settings.frameLimit)) {
    requestAnimationFrame(frame);
    return;
  }
  sceneScale.set(settings.sceneDetail);
  sceneScale.frame(now - last, Limiter.budget(refresh.interval, settings.frameLimit), pixels.gpuTime(), mode === 'play' && player.playing);
  pixels.sceneScale = sceneScale.value;
  if (mode === 'play' && player.playing && settings.quality === 'auto' && !testSong && gameBackground() === 'underground') flow.frame(now - last, settings.frameLimit);
  const frameStart = performance.now(), inSong = mode === 'play' && player.playing;
  if (inSong) frameLog.frame(songRun, now, songTime, now - last, Limiter.budget(refresh.interval, settings.frameLimit), frameStart - now, pixels.lastGpu, heapNow(), sceneScale.value);
  fpsCounter.tick(settings.showFps, now - last, sceneScale.gpu, sceneScale.value, inSong ? songRun : null, frameLog.lost);
  fpsCounter.place(settings.fpsPlace, trackEdge);
  if (waitingForStage) {
    if (mode !== 'play' || waitingForStage !== player) (waitingForStage = undefined), rehearsal.remove();
    else if (gemsReady && !coldTracks && (primed || gameBackground() !== 'underground')) {
      if (gameBackground() === 'underground' && untested()) {
        // Najpierw klatka z napisem na kurtynie, bo próba zatrzymuje obraz.
        if (trialShown) tryQuality();
        trialShown = !trialShown;
      } else if (rehearsed < 8) {
        // Kilka klatek z napisami, żeby ich programy powstały teraz, a nie przy pierwszym refrenie.
        if (!rehearsed++) {
          pixels.prepareSlices();
          const root = ui.root.cloneNode(false) as HTMLElement;
          hud.rehearse(root);
          live.rehearse(root);
          rehearsal.replaceChildren(root);
          document.body.append(rehearsal);
        }
        readyAt = now;
      } else if (!decoding.now || now - readyAt > 2500) {
        // Muzyka z menu mogła się jeszcze dekodować: krótko na nią czekamy, zamiast zgubić klatkę w utworze.
        rehearsal.replaceChildren();
        rehearsal.remove();
        // Resztki po wczytywaniu: bez tego silnik sprząta je w pierwszych sekundach utworu (do 30 ms).
        if (!calmed) {
          collect?.();
          calmed = now;
          evenFrames = 0;
        }
        // Karta kończy jeszcze zlecenia z wgrywania sceny, a kurtyna nie może się podnieść w środku tej pracy (0.6.10).
        evenFrames = now - last <= Limiter.budget(refresh.interval, settings.frameLimit) * 1.3 ? evenFrames + 1 : 0;
        if ((evenFrames >= 12 || now - calmed > 1200) && roomGo()) {
          waitingForStage = undefined;
          songRun++;
          player.play();
        }
      }
    }
  }
  trackPlaying();
  checkGuitar(now);
  const cpuStart = performance.now();
  if (pixels.resize()) applyViewport();
  const dt = (now - last) / 1000;
  last = now;

  if (inspection && (mode !== 'menu' || top() !== mainMenu)) closeInspection();
  if (inspection) {
    input.drain();
    const stage = underground ??= new Underground();
    const { renderW, renderH } = pixels.viewport;
    const view = inspection;
    freeBeat += dt * 2;
    view.update(dt, renderW/renderH);
    // Wolna kamera też widzi scenę tak, jak ujęcia koncertu na tym monitorze.
    view.camera.updateProjectionMatrix();
    const lens = bendLens(view.camera, bendFor(renderW / renderH, settings.curve, view.camera.fov));
    pixels.smoothing = settings.smoothing;
    if (stage.configure(settings)) primed = false;
    stage.update((now-start)/1000, { beat: freeBeat, energy: .7, ultra: false, ultraLook: ultraStageLook() }, renderW, renderH, undefined, view.camera);
    showStageTools(stage);
    pixels.render(undefined, undefined, (gl) => {
      gl.render(stage.scene, view.camera);
      pixels.lens = lens;
    });
    requestAnimationFrame(frame);
    return;
  }
  if (benchmarkScreen.running) {
    for (const e of input.drain()) onAction(e);
    if (benchmarkScreen.running) runBenchmark(now);
    requestAnimationFrame(frame);
    return;
  }
  songTime = player.clock.frame(dt);
  for (const e of input.drain()) onAction(e);
  runTestSong();
  updateTeamUltra();

  const again = rewinding();
  if (resumeAt !== null && !again) resumeAt = null;
  if (!again && mode === 'play' && player.playing && player.duration > 0 && !resultShown && !autoplay && !testSong && !watching && !(practice && now - lastKeyInput > PRACTICE_IDLE_MS))
    playTimer.tick(dt, playStart, (id) => !!mp?.lanes.some((L) => L.playerId === id && L.meter.failed && mp!.memory.fail));
  if (!again && mode === 'play' && player.playing && player.duration > 0) {
    const judgeTime = autoplay ? songTime : songTime - calibLag();
    if (mp) {
      for (const L of mp.lanes) {
        const lt = autoplay ? songTime : songTime - calibLag(L);
        handleJudgeEvents(runOf(L.judge).frame(lt, input.heldOf(L.slot), input.whammyOf(L.slot), autoplay), L);
      }
    }
    else if (watching?.play) handleJudgeEvents(watching.play.advance(songTime));
    else handleJudgeEvents(runOf(judge).frame(judgeTime, input.held, whammyNow(), autoplay));
    const finished = mp ? mp.lanes.every((L) => L.judge.finished) : judge.finished;
    const hasNotes = mp ? mp.lanes.some((L) => L.chart.notes.length > 0) : chart.notes.length > 0;
    if (practice) {
      // Ćwiczenia: bez wyników, po końcu fragmentu od nowa (z rozbiegiem). Tempo rośnie samo (0.4.24)
      // po czystym przejściu: bez pudła i overstrumu, bez autoplay; potem fragment w nowym tempie.
      if (songTime > practice.to + 0.4 && !practiceBusy) {
        const st = judge.stats;
        const clean = !autoplayUsed && st.miss === 0 && st.overstrum === 0 && st.perfect + st.good + st.ok > 0;
        const next = clean ? nextPracticeRate(practice.rate, practice.step) : null;
        if (next != null) {
          practiceBusy = true;
          practiceRate = next;
          startPractice(currentEntry, part, { from: practice.from, to: practice.to, rate: next }, practice.label, t('pr.clean', { rate: Math.round(next * 100) }));
        } else {
          restartSong();
          hud.toast(clean && practice.step > 0 ? t('pr.cleanFull') : practiceText(), 2500);
        }
      }
    } else if (finished && !resultShown && hasNotes) {
      // Wynik dopiero po końcu muzyki (autor: utwór „Alone” kończył się wynikiem w trakcie outro),
      // a przy muzyce krótszej niż ostatnia nuta – 1,5 s po ostatniej nucie.
      resultAt ??= Math.max(songTime + 1.5, player.duration + 0.2);
      if (songTime >= resultAt) showResults();
    }
    // Koniec muzyki: po zagranym utworze wynik od razu (muzyka bywa krótsza niż 1,5 s po ostatniej nucie,
    // wtedy gra zaczynała utwór od nowa bez wyniku); utwór bez nut leci od nowa.
    if (mode === 'play' && !practice && songTime > player.duration + 0.5) {
      if (!resultShown && hasNotes) showResults();
      else restartSong();
    }
  }
  if (mode === 'calibrate' && player.playing && player.duration > 0 && songTime > player.duration) player.restart();

  highway.held = watching?.play ? watching.play.held : input.held;
  highway.whammy = whammyNow();
  highway.calm = settings.calmLights;
  hideGoals();
  inputViewer.update(settings.showInputs && mode === 'play' && !mp, highway.held, highway.whammy, now, trackLeft());
  updateWhammyAudio();
  highway.baseMultiplier = baseMultiplier(judge.stats.combo);
  highway.ultraActive = judge.ultraActive;
  hud.setScore(judge.stats.score);
  if (!again && mode === 'play' && !mp && !practice && !watching) timeline.sample(songTime, judge.stats.score);
  if (!again && campRun && !watching && mode === 'play' && player.playing && songTime > 0 && !resultShown) {
    if (mp) for (const L of mp.lanes) L.crowdSum = (L.crowdSum ?? 0) + L.meter.value * dt;
    else crowdSum += meter.value * dt;
    crowdTime += dt;
  }
  const ghost = mode === 'play' || mode === 'paused' ? ghostNow() : null;
  if (ghost) {
    const gs = ghostScoreAt(ghost.timeline, songTime);
    hud.setGhost(judge.stats.score - gs, ghostName(ghost), ghostLean(judge.stats.score - gs, gs));
  } else if (testSong) hud.setGhost(Math.round(Math.sin(songTime * 2) * 900), 'TEST', Math.sin(songTime * 2));
  else hud.setGhost(null, '', 0);
  roomFrame(now);
  const forced = testSong && testScript.stars(songTime);
  const starCount = forced ? forced.count : starsFor(judge.starScore, baseScore, judge.rules), starTop = forced ? forced.top : rankFor(judge.accuracy()) === 'S';
  hud.setStars(starCount, starTop);
  hud.setProgress(practice ? songTime - practice.from : songTime, practice ? practice.to - practice.from : player.duration);
  hud.setUltra(judge.ultraMeter, judge.ultraMeter >= ULTRA_MIN_TO_ACTIVATE, judge.ultraActive);
  if (!mp) {
    highway.apronOn = false;
    highway.setCrowd(practice || mode === 'calibrate' ? null : meter.value, meter.warning);
    highway.setMultiplier(mode === 'calibrate' ? null : judge.multiplier, judge.stats.combo);
  }
  freeBeat += dt * 2;
  // One shared scene for split screen, chosen by the first player.
  // Kalibracja na lekkim tle menu: scena 3D obciążała komputer i psuła pomiar.
  const backdrop = mode === 'menu' || mode === 'start' || mode === 'calibrate' ? 'house' : gameBackground();
  curtain.hidden = mode !== 'play' || backdrop !== 'underground' || player.playing;
  if (!curtain.hidden) {
    curtain.querySelector('strong')!.textContent = t('concert.loading');
    const stage = underground;
    if (stage && !stage.assetsReady) {
      loadMeter.max = stage.total + 1;
      loadMeter.value = stage.completed;
      phase.textContent = 'The Underground';
    } else {
      loadMeter.removeAttribute('value');
      phase.textContent = t(trialShown ? 'concert.trial' : primed ? 'concert.audio' : 'concert.render');
    }
  }
  pixels.smoothing = settings.smoothing;
  // Scena co drugą klatkę, nuty w każdej (0.6.24): tylko w utworze i tylko, gdy klatek jest co najmniej ok. 160 na sekundę,
  // więc scena ma ich zawsze 80 i więcej. Pomiar w 5120×1440 przy 240 Hz: ok. 170 zgubionych klatek na 42 s → 7–10.
  // Gracz może też sam ustawić najwyższą liczbę klatek koncertu (0.6.25).
  const budget = Limiter.budget(refresh.interval, settings.frameLimit);
  const thrifty = inSong && backdrop === 'underground' && stageDrawn && primed && !waitingForStage;
  const { every, parts: strips } = scenePace(budget, settings.sceneRate);
  // Zaczęty obraz kończy się pas po pasie, a scena stoi, dopóki nie jest gotowy.
  const { slice } = pixels, going = thrifty && slice !== null && slice.part < slice.of - 1;
  if (going) slice.part++;
  keptScene = thrifty && !going && now - sceneAt < every - budget / 2;
  if (!going && !keptScene) {
    sceneAt = now;
    const parts = thrifty ? strips : 1;
    pixels.slice = parts > 1 ? { part: 0, of: parts } : null;
  }
  pixels.keepScene = keptScene;
  if (!keptScene && !going && (backdrop === 'stage' || backdrop === 'underground' || isClub(backdrop))) {
    // W grze scena chodzi w bitach utworu i reaguje na grę; w menu i pauzie na spokojnym 120 BPM.
    const playing = (mode === 'play' || mode === 'results') && player.playing;
    if (mode === 'play') energy += (0.45 - energy) * Math.min(1, dt * 0.04);
    // Pasek publiczności nisko (czerwony): sala stoi (autor 2026-12-17); po przegranej też.
    const low = failedAt !== null || (!practice && (mp ? mp.lanes.every((L) => L.meter.warning || L.meter.failed) : meter.warning));
    const sceneEnergy = failedAt !== null ? 0.02 : playing ? (low ? Math.min(energy, 0.08) : energy) : mode === 'paused' ? 0.15 : 0.55;
    const st = {
      beat: playing ? beatClock.pos(songTime) : freeBeat,
      energy: sceneEnergy,
      ultra: mode === 'play' && (mp ? mp.lanes.some((L) => L.judge.ultraActive) : judge.ultraActive),
      ultraLook: ultraStageLook(),
      calm: settings.calmLights,
    };
    if (backdrop === 'underground') {
      underground ??= new Underground();
      // Inna liczba lamp to inne programy karty, więc scena idzie na nią jeszcze raz.
      if (underground.configure(settings)) primed = false;
      // Pauza: cały zespół czeka (autor 2026-12-23).
      const waiting=mode==='paused' || (mode==='play' && (!playing || (!testSong && !musicStarted(player,songTime))));
      const concert=mode==='play' && playing && !mp && !waiting;
      const vocal=playing && !waiting && underground.hasVocals
        ? testSong ? testScript.vocal(songTime) : vocalNow(songTime) : 'dance';
      frameState.vocal = vocal;
      underground.update((now-start)/1000,st,pixels.viewport.renderW,pixels.viewport.renderH,{
        playing:concert,seconds:songTime,waiting,
        farewell:!practice && failedAt===null && (mode==='results' ||
          (mode==='play' && playing && vocal==='dance' && resultAt!==null && songTime>=resultAt-3.5)),
        vocal,
        song:{band:campRun?campBand:undefined,title:currentEntry.title,artist:currentEntry.artist,left:player.duration-songTime,length:player.duration},
        solo:concert?chart.solos?.find(s=>songTime>=s.time && songTime<s.end):undefined,
      });
    } else if (isClub(backdrop)) {
      // KLUB DYNAMICZNIE (0.3.57): pusta sala w menu, cała sala w grze (także w pauzie i na wynikach).
      const live = mode === 'play' || mode === 'paused' || mode === 'results';
      club.setEmpty(backdrop === 'clubEmpty' || (backdrop === 'clubLive' && !live));
      club.update((now - start) / 1000, Math.min(dt, 0.1), st, pixels.viewport.renderW, pixels.viewport.renderH);
    } else stage.update((now - start) / 1000, Math.min(dt, 0.1), st);
  }
  const inGame = mode === 'play' || mode === 'paused' || mode === 'calibrate';
  hud.setVisible(inGame);
  hud.showVolume(mode === 'paused' && top() === pauseMenu);
  // W pauzie podpowiedź z gry nie zasłania grafiki „PAUZA”.
  document.body.classList.toggle('game-paused', mode === 'paused');
  const sc = top();
  screenDim.classList.toggle('on', !!sc);
  screenDim.classList.toggle('pause', mode === 'paused' && sc === pauseMenu);
  document.body.classList.toggle('hide-cursor', lastKeyInput > lastMouseMove || (mode === 'play' && !sc && now - lastMouseMove > 1500));
  // Automatyczne Ultra (domyślnie, wyłączane w ustawieniach): pełny pasek od razu je włącza.
  if (mode === 'play' && !mp && !watching && prefs.autoUltra(soloOwner()) && judge.ultraMeter >= 1 - 1e-6 && !judge.ultraActive) handleJudgeEvents(runOf(judge).activateUltra());
  // Napis tylko przy pełnym pasku (autor); włączyć Ultra można już od połowy (znacznik na pasku).
  hud.setUltraReady(mode === 'play' && judge.ultraMeter >= 1 - 1e-6 && !judge.ultraActive ? t('ultra.ready') : null);
  if (mp) {
    for (const L of mp.lanes) {
      L.highway.held = input.heldOf(L.slot);
      L.highway.whammy = input.whammyOf(L.slot);
      L.highway.calm = settings.calmLights;
      L.highway.baseMultiplier = baseMultiplier(L.judge.stats.combo);
      L.highway.ultraActive = L.judge.ultraActive;
      L.hud.setScore(L.judge.stats.score);
      L.hud.setStars(starsFor(L.judge.starScore, L.baseScore, L.judge.rules), rankFor(L.judge.accuracy()) === 'S');
      L.hud.setUltra(L.judge.ultraMeter, L.judge.ultraMeter >= ULTRA_MIN_TO_ACTIVATE, L.judge.ultraActive);
      L.hud.setOut(L.meter.failed);
      L.highway.out = L.meter.failed;
      L.highway.apronOn = true;
      L.highway.setCrowd(practice || L.meter.failed ? null : L.meter.value, L.meter.warning);
      L.highway.setMultiplier(L.judge.multiplier, L.judge.stats.combo);
      const full = L.judge.ultraMeter >= 1 - 1e-6 && !L.judge.ultraActive;
      if (mode === 'play' && prefs.autoUltra(L.owner) && full) handleJudgeEvents(runOf(L.judge).activateUltra(), L);
      L.hud.setUltraReady(mode === 'play' && full);
      L.hud.showKeys(mode === 'paused' || (mode === 'play' && songTime < KEYS_HINT_SECONDS));
      if (L.highway !== highway) {
        if (inGame) L.highway.update(songTime + videoShift(L));
        L.highway.tick(Math.min(dt, 0.1), now / 1000);
      }
    }
  }
  laneLayer.visible = !!mp && inGame;
  live.place(inGame ? (mp ? 'multi' : 'solo') : top() === highScores ? 'scores' : 'menu');
  if (inGame) highway.update(songTime + videoShift());
  highway.tick(Math.min(dt, 0.1), now / 1000);
  updateCountdown();
  updateSections();
  if (karaokeChart !== chart) {
    karaokeChart = chart;
    karaoke.setLines(chart.lyrics);
  }
  karaoke.update(songTime, inGame && !mp && settings.karaoke);
  const clubOn = isClub(backdrop);
  // Teledysk utworu na ekranie LED sceny KLUB (autor 0.3.48: tylko przy tej scenie; wyłącza go ustawienie TELEDYSKI).
  const withVideo = clubOn && settings.videoBg && (mode === 'play' || mode === 'paused' || mode === 'results') ? (currentEntry?.pkg ?? null) : null;
  songVideo.setSource(withVideo);
  songVideo.update(songTime, player.playing && mode !== 'paused', player.rate);
  if (clubOn) club.setVideo(songVideo.showing ? songVideo.texture : null, songVideo.aspect);
  // Warstwa pikselowa tylko wtedy, gdy coś na niej jest: przezroczysta na cały ekran też kosztuje kartę.
  const pixelLayer = overlay.visible || backdrop === 'dark' || backdrop === 'black' || backdrop === 'stage';
  pixels.render(
    !pixelLayer ? undefined : (gl) => {
      if (backdrop === 'dark') gl.render(darkScene, stage.camera);
      else if (backdrop === 'black') gl.render(blackScene, stage.camera);
      else if (backdrop === 'stage') gl.render(stage.scene, stage.camera);
      gl.clearDepth();
      overlay.render(gl);
    },
    inGame && !(mode === 'calibrate' && calibKind === 'audio') ? drawHighways : undefined,
    clubOn ? (gl) => gl.render(club.scene, club.camera)
      : backdrop === 'underground' ? (gl) => {
        if (!underground?.assetsReady) return renderHouse(gl);
        renderConcert(gl, underground);
        if (!primed && stageDrawn && gemsReady) {
          underground.warm(gl, pixels.viewport.renderW, pixels.viewport.renderH);
          primed = true;
        }
        stageDrawn = true;
      }
      : backdrop === 'house' ? renderHouse : undefined,
  );
  // Inne ekrany (próba jakości, wolna kamera) rysują scenę zawsze.
  pixels.keepScene = false;
  if (!inSong) pixels.slice = null;
  if (inSong) {
    frameState.shot = backdrop === 'underground' ? underground?.shot ?? '' : backdrop;
    frameState.ultra = judge.ultraActive;
    frameState.stars = starNames[starCount * 2 + +starTop]!;
    frameState.mult = judge.multiplier;
    frameState.section = sectionNames(sectionIdx);
    frameLog.state(frameState, now);
    frameLog.worked(performance.now() - frameStart);
  }
  debug.tick(now, performance.now() - cpuStart);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// Dostęp do stanu z konsoli przy testach.
(window as unknown as { ultraHero: unknown }).ultraHero = {
  /** Scena The Underground i wolna kamera (do testów). */
  get underground() { return underground; },
  get inspection() { return inspection; },
  pixels,
  refresh,
  sceneScale,
  stage,
  club,
  songVideo,
  highway,
  audio,
  input,
  settings,
  library,
  songSelect,
  results,
  /** Setlista do testów (0.4.31): bieżąca lista utworów. */
  get setlist() {
    return setlist;
  },
  openSetlist,
  /** Setlista w grze wieloosobowej do testów (0.4.41): start z ustawieniami lobby, stan, koniec utworu. */
  beginSetRun,
  get setRun() {
    return setRun;
  },
  showMpResults,
  failSong,
  /** Kampania do testów (0.4.53): grany utwór, koniec utworu, ekran kampanii. */
  get activeGhost() {
    return activeGhost;
  },
  get campRun() {
    return campRun;
  },
  showResults,
  campaignScreen,
  campStory,
  shopScreen,
  openStory,
  mainMenu,
  menuAudio,
  /** Podgląd ekranu wyników z danymi z testu. */
  openResults(d: ResultData) {
    results.data = d;
    mode = 'results';
    setStack([results]);
  },
  get menuMusic() {
    return menuMusicEntry?.title ?? null;
  },
  scores,
  get mode() {
    return mode;
  },
  get screen() {
    return top()?.el.className;
  },
  nav: (n: Nav) => top()?.nav(n),
  loadEntry,
  /** Granie utworu z pominięciem menu (testy): `ultraHero.playSong(entry, entry.parts[0])`. */
  playSong,
  get currentEntry() {
    return currentEntry;
  },
  get player() {
    return player;
  },
  get judge() {
    return judge;
  },
  lobby,
  openLobby,
  openHighScores,
  openShow,
  openRooms,
  get room() {
    return roomScreen.room;
  },
  openBand,
  openSchool,
  startLesson,
  openWeak,
  get goals() {
    return goals;
  },
  showScreen,
  openProfiles,
  profiles,
  prefs,
  get mp() {
    return mp;
  },
  get chart() {
    return chart;
  },
  debug,
  /** Raport klatek i test wydajności do pomiarów z konsoli (0.6.10). */
  frameLog,
  benchmarkScreen,
  startTestSong,
  openBench: () => (setStack([mainMenu, settingsScreen]), pushScreen(benchmarkScreen)),
  get testSong() {
    return testSong;
  },
};
