import { MISSIONS } from './game/content';
import { Game } from './game/simulation';
import { createI18n } from './i18n';
import { attachCameraControls } from './engine/cameraControls';
import { IsoCamera } from './engine/isoCamera';
import { createRenderer, supportsWebGL, watchSize } from './engine/renderer';
import { ManorView } from './render/manorView';
import { GameUi } from './ui/gameUi';
import { setupHud } from './ui/hud';
import { Tooltips } from './ui/tooltip';
import { createSettings } from './settings';
import { Feel } from './feel/feel';
import { AudioEngine } from './audio/audio';
import { VISITORS } from './game/content';
import { EMPTY_MEMORY, Tutorial, type CoachTarget, type TutorialMemory } from './game/tutorial';
import { Coach } from './ui/coach';
import { applyAccess, reducedMotion } from './ui/access';
import { Vector3 } from 'three';
import { registerServiceWorker } from './pwa';
import { RoundStats } from './game/roundStats';
import { deviceLabel, rememberRound, reportText } from './ui/report';

/** Spiellogik läuft in festen Schritten, unabhängig von der Bildrate. */
const STEP = 1 / 30;

const i18n = createI18n();
i18n.apply();
const settings = createSettings();
applyAccess(settings.get());

// Einführung: was dieses Gerät schon gesehen hat
const TUTORIAL_KEY = 'boobastion.tutorial.v1';
function loadTutorial(): TutorialMemory {
  try {
    const raw = localStorage.getItem(TUTORIAL_KEY);
    return raw ? { ...EMPTY_MEMORY, ...(JSON.parse(raw) as TutorialMemory) } : EMPTY_MEMORY;
  } catch {
    return EMPTY_MEMORY;
  }
}
function saveTutorial(m: TutorialMemory): void {
  try {
    localStorage.setItem(TUTORIAL_KEY, JSON.stringify(m));
  } catch {
    // Speicher gesperrt: Einführung kommt dann beim nächsten Mal wieder
  }
}
let tutorialReset: () => void = () => undefined;
setupHud(i18n, settings, __APP_VERSION__, () => tutorialReset());
new Tooltips(i18n);
registerServiceWorker();

const params = new URLSearchParams(location.search);
const stressCount = Number(params.get('stress') ?? 0);
const showFps = params.has('fps') || stressCount > 0;

const container = document.getElementById('game');
if (!container) throw new Error('#game fehlt in index.html');

if (!supportsWebGL()) {
  const box = document.getElementById('error')!;
  box.hidden = false;
  box.querySelector('p')!.textContent = i18n.t('error.webgl');
} else {
  start(container);
}

function newGame(): Game {
  const game = new Game(MISSIONS['herrenhaus-1']!);
  if (stressCount > 0) {
    // Leistungstest: viele Besucher, Haus kann nicht verlieren
    game.endless = true;
    game.houseHealth = 1e9;
    game.spawnBurst('kids', stressCount);
  }
  return game;
}

function start(container: HTMLElement): void {
  const renderer = createRenderer(container);
  let game = newGame();
  let view = new ManorView(game, import.meta.env.BASE_URL);
  let speed = 1;
  let paused = false;
  const feel = new Feel('vibrate' in navigator ? (p) => navigator.vibrate(p) : null);
  const audio = new AudioEngine();
  let palette = settings.get().palette;
  const applySettings = () => {
    const s = settings.get();
    if (s.palette !== palette) {
      // Farben stecken in Texturen und Materialien: Grafik mit neuer Palette neu aufbauen
      palette = s.palette;
      applyAccess(s);
      view = new ManorView(game, import.meta.env.BASE_URL);
    }
    applyAccess(s);
    feel.shakeEnabled = s.shake && !reducedMotion(s);
    feel.vibrationEnabled = s.vibration;
    audio.setVolumes({ master: s.volMaster, sfx: s.volSfx, ambience: s.volAmbience });
  };
  applySettings();
  settings.onChange(applySettings);
  matchMedia('(prefers-reduced-motion: reduce)').addEventListener('change', applySettings);
  const sprites = Object.fromEntries(VISITORS.map((v) => [v.id, v.sprite]));
  const newTutorial = (g: Game) => new Tutorial(g, loadTutorial(), settings.get().tips, sprites);
  let tutorial = newTutorial(game);
  const coach = new Coach(i18n, import.meta.env.BASE_URL);
  const camRight = new Vector3();
  const camUp = new Vector3();
  const newStats = (g: Game) =>
    new RoundStats(g, { version: __APP_VERSION__, device: deviceLabel() }, performance.now());
  let stats = newStats(game);
  if (import.meta.env.DEV) {
    // Nur beim Entwickeln: Zugriff für automatische Bildschirmtests
    Object.assign(window, { __boo: { game: () => game, setSpeed: (s: number) => (speed = s) } });
  }
  let lastReport = '';

  const iso = new IsoCamera({ view: { width: 22, height: 12 }, minZoom: 0.8, maxZoom: 3 });
  iso.lookAt(game.map.focus.x, 0, game.map.focus.z);
  let size = { w: 1, h: 1 };
  watchSize(container, (w, h) => {
    size = { w, h };
    renderer.setSize(w, h, false);
    iso.setAspect(w / Math.max(1, h));
  });

  const ui = new GameUi(game, i18n, {
    onRestart: () => {
      game = newGame();
      stats = newStats(game);
      tutorial = newTutorial(game);
      coach.hideTip();
      lastReport = '';
      view = new ManorView(game, import.meta.env.BASE_URL);
      ui.setGame(game);
    },
    getReportText: () => lastReport,
    onSpeedChange: (s) => (speed = s),
    onPauseChange: (p) => {
      paused = p;
      audio.setPaused(p);
    },
    sound: (id) => audio.play(id),
    onSelectSlot: (slot, range) => {
      view.setSelectedSlot(slot, range);
      tutorial.onSheet(slot);
    },
  });

  attachCameraControls(
    renderer.domElement,
    iso,
    { minX: 0, maxX: 16, minZ: 2, maxZ: 15 },
    (cx, cy) => {
      const rect = renderer.domElement.getBoundingClientRect();
      const ndcX = ((cx - rect.left) / rect.width) * 2 - 1;
      const ndcY = -((cy - rect.top) / rect.height) * 2 + 1;
      ui.handleTapOnSlot(view.pickSlot(ndcX, ndcY, iso.camera));
    },
  );

  tutorialReset = () => {
    saveTutorial(EMPTY_MEMORY);
    ui.onRestartRequested();
  };

  if (stressCount > 0) {
    document.getElementById('hint')!.textContent = i18n.t('stress.title', { count: stressCount });
  } else {
    // Kein Erklärtext vorab: Titel einblenden und loslegen. Die Einführung führt durch den Anfang.
    ui.showMissionBanner();
  }

  const projectTarget = (t: CoachTarget) => {
    if (t.kind !== 'slot' && t.kind !== 'visitor') return null;
    const a = view.anchorOf(t);
    return a ? view.project(a.x, a.y, a.z, iso.camera, size.w, size.h) : null;
  };

  const fpsEl = document.getElementById('fps')!;
  fpsEl.hidden = !showFps;
  let frames = 0;
  let fpsTime = 0;

  let last = performance.now();
  let acc = 0;
  renderer.setAnimationLoop(() => {
    const now = performance.now();
    const dt = Math.min((now - last) / 1000, 0.1);
    last = now;
    feel.update(paused ? 0 : dt);
    const gameSpeed = settings.get().gameSpeed;
    if (!paused) acc += dt * speed * gameSpeed * feel.timeScale;
    const phaseBefore = game.phase;
    while (acc >= STEP) {
      game.step(STEP);
      acc -= STEP;
    }
    const events = game.drainEvents();
    if (stressCount === 0 && !stats.isFinished) {
      stats.record(events, now, speed, phaseBefore, paused);
      if (stats.isFinished) {
        const report = stats.report(now);
        lastReport = reportText(report, i18n, rememberRound(report));
      }
    }
    view.handleEvents(events);
    if (stressCount === 0) {
      feel.handle(events);
      audio.handle(events);
      tutorial.onEvents(events);
      const memory = tutorial.takeMemory();
      if (memory) saveTutorial(memory);
      const hint = ui.modalOpen ? null : tutorial.coach();
      coach.update(hint, projectTarget);
      view.setCoachSlot(hint?.target?.kind === 'slot' && !ui.sheetOpen ? hint.target.slot : null);
      ui.setHintAllowed(!tutorial.active);
      if (!ui.modalOpen && coach.canShowTip(now)) {
        const tip = tutorial.nextTip();
        if (tip) {
          coach.showTip(tip, now);
          if (tip.text === 'tut.newVisitor' || tip.text === 'tut.visitors') ui.markVisitorNews();
        }
      }
      audio.setTension(game.phase === 'wave' ? Math.min(1, 0.3 + game.wave / game.waveCount) : 0);
    }
    ui.handleEvents(events, (id) => {
      const v = game.visitors.find((x) => x.id === id);
      return v ? view.project(v.x, v.def.height + 0.5, v.z, iso.camera, size.w, size.h) : null;
    });
    view.update(paused ? 0 : dt * speed * gameSpeed * feel.timeScale);
    ui.update();
    // Bildschirmwackeln: Kamera kurz versetzen, nach dem Zeichnen zurück
    const shake = feel.shakeOffset();
    const cam = iso.camera;
    const shaking = shake.x !== 0 || shake.y !== 0;
    if (shaking) {
      camRight.setFromMatrixColumn(cam.matrixWorld, 0).multiplyScalar(shake.x / cam.zoom);
      camUp.setFromMatrixColumn(cam.matrixWorld, 1).multiplyScalar(shake.y / cam.zoom);
      cam.position.add(camRight).add(camUp);
      cam.updateMatrixWorld();
    }
    renderer.render(view.scene, cam);
    if (shaking) {
      cam.position.sub(camRight).sub(camUp);
      cam.updateMatrixWorld();
    }

    if (showFps) {
      frames++;
      fpsTime += dt;
      if (fpsTime >= 0.5) {
        fpsEl.textContent = `${Math.round(frames / fpsTime)} fps · ${game.visitors.length}`;
        frames = 0;
        fpsTime = 0;
      }
    }
  });
}
