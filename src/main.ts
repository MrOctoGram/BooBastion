import { MISSIONS } from './game/content';
import { Game } from './game/simulation';
import { createI18n, dictionaries, type MessageKey } from './i18n';
import { attachCameraControls } from './engine/cameraControls';
import { IsoCamera } from './engine/isoCamera';
import { VisitorCamera, type ViewCamera } from './engine/viewCamera';
import { createRenderer, supportsWebGL, watchSize } from './engine/renderer';
import { ManorView } from './render/manorView';
import { GameUi } from './ui/gameUi';
import { setupHud } from './ui/hud';
import { Tooltips } from './ui/tooltip';
import { HOLD_MS, VisitorInfo } from './ui/visitorInfo';
import { SettingsStore } from './settings';
import { openSave } from './save/save';
import { setupSaveUi } from './ui/saveUi';
import { Feel } from './feel/feel';
import { AudioEngine } from './audio/audio';
import { Reactor } from './game/reactions';
import { SpeechBubbles } from './ui/speech';
import { VISITORS } from './game/content';
import { EMPTY_MEMORY, Tutorial, type CoachTarget, type TutorialMemory } from './game/tutorial';
import { Coach } from './ui/coach';
import { FrameMeter, QualityGovernor } from './engine/quality';
import { applyAccess, reducedMotion } from './ui/access';
import { Vector3 } from 'three';
import { registerServiceWorker } from './pwa';
import { RoundStats } from './game/roundStats';
import { deviceLabel, rememberRound, reportText } from './ui/report';

/** Spiellogik läuft in festen Schritten, unabhängig von der Bildrate. */
const STEP = 1 / 30;

// Speicherstand zuerst: Sprache, Einstellungen, Einführung und Fortschritt kommen von dort
const save = openSave();
const i18n = createI18n(save.get().locale);
i18n.apply();
i18n.onChange((locale) => save.update((d) => void (d.locale = locale)));
const settings = new SettingsStore(save.get().settings, (s) =>
  save.update((d) => void (d.settings = { ...s })),
);
applyAccess(settings.get());

const loadTutorial = (): TutorialMemory => save.get().tutorial;
const saveTutorial = (m: TutorialMemory) =>
  save.update((d) => void (d.tutorial = { guided: m.guided, seen: [...m.seen] }));
let tutorialReset: () => void = () => undefined;
setupHud(i18n, settings, __APP_VERSION__, () => tutorialReset());
setupSaveUi(i18n, save);
new Tooltips(i18n);
registerServiceWorker();

const params = new URLSearchParams(location.search);
const stressCount = Number(params.get('stress') ?? 0);
const showFps = params.has('fps') || params.has('perf') || stressCount > 0;

/** Bildzeiten der laufenden Runde (für den Testbericht) */
let roundMeter = new FrameMeter();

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
  // ?haus=123 zeigt immer dieselbe Einrichtung (zum Vergleichen und für Fehlerberichte)
  const seed = params.has('haus') ? Number(params.get('haus')) : undefined;
  const game = new Game(MISSIONS['herrenhaus-1']!, { seed });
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
  let markShadows = () => undefined as void;
  let palette = settings.get().palette;
  const applySettings = () => {
    const s = settings.get();
    if (s.palette !== palette) {
      // Farben stecken in Texturen und Materialien: Grafik mit neuer Palette neu aufbauen
      palette = s.palette;
      applyAccess(s);
      view = new ManorView(game, import.meta.env.BASE_URL);
      markShadows();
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
    Object.assign(window, {
      __boo: {
        game: () => game,
        setSpeed: (s: number) => (speed = s),
        // Bildschirmposition eines Weltpunkts (z. B. einer Tür, für Bildschirmtests)
        screenAt: (x: number, y: number, z: number) =>
          view.project(x, y, z, activeView().camera, size.w, size.h),
        // Bildschirmposition eines Besuchers (für Bildschirmtests mit Zeigen/Halten)
        screenOf: (id: number) => {
          const v = game.visitors.find((x) => x.id === id);
          return v
            ? view.project(v.x, v.def.height * 0.5, v.z, activeView().camera, size.w, size.h)
            : null;
        },
      },
    });
  }
  let lastReport = '';

  const iso = new IsoCamera({ view: { width: 24, height: 13 }, minZoom: 0.8, maxZoom: 3 });
  iso.lookAt(game.map.focus.x, 0, game.map.focus.z);
  // Vorbereitung First-Person-Modus: ?blick=besucher folgt dem ersten Besucher im Haus
  let followed: number | null = null;
  const visitorCam = new VisitorCamera(() => {
    let v = game.visitors.find((x) => x.id === followed && x.state !== 'fleeing');
    if (!v) {
      v = game.visitors.find((x) => x.state === 'walking');
      followed = v?.id ?? null;
      view.setHiddenVisitor(followed);
    }
    return v ? { x: v.x, z: v.z, dx: v.dx, dz: v.dz, eye: v.def.height * 0.92 } : null;
  });
  const wantsVisitorView = params.get('blick') === 'besucher';
  /** Aktiver Blickwinkel. Alles Zeichnen und Umrechnen läuft über diese Schnittstelle. */
  const activeView = (): ViewCamera => (wantsVisitorView && followed !== null ? visitorCam : iso);
  let size = { w: 1, h: 1 };
  watchSize(container, (w, h) => {
    size = { w, h };
    renderer.setSize(w, h, false);
    iso.setAspect(w / Math.max(1, h));
    visitorCam.setAspect(w / Math.max(1, h));
  });

  // Ton kennt Räume, Richtung im Bild und Uhrzeit: Raumgeräusche kommen aus ihrer Ecke
  audio.setWorld({
    panAt: (x, z) => {
      const p = view.project(x, 0, z, activeView().camera, size.w, size.h);
      return Math.max(-1, Math.min(1, (p.x / Math.max(1, size.w)) * 2 - 1));
    },
    rooms: game.map.rooms.map((r) => ({ kind: r.kind, x: r.x + r.w / 2, z: r.z + r.d / 2 })),
    slot: (i) => game.map.slots[i] ?? null,
    door: (i) => game.map.doors[i] ?? null,
    visitor: (id) => game.visitors.find((v) => v.id === id) ?? null,
    clock: (wave) => game.clock(wave),
    night: () => Math.min(1, (game.wave + (game.phase === 'wave' ? 0.5 : 0)) / game.waveCount),
  });
  // Reaktionen der Besuchergruppen: Sprechblasen, Stimmen, Zusammenrücken
  let reactor = new Reactor((key) => key in dictionaries.de);
  const speech = new SpeechBubbles(document.getElementById('speech')!);

  const ui = new GameUi(game, i18n, {
    onRestart: () => {
      game = newGame();
      stats = newStats(game);
      roundMeter = new FrameMeter();
      tutorial = newTutorial(game);
      reactor = new Reactor((key) => key in dictionaries.de);
      speech.clear();
      coach.hideTip();
      lastReport = '';
      view = new ManorView(game, import.meta.env.BASE_URL);
      markShadows();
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
    { minX: 0, maxX: 19, minZ: 1, maxZ: 16 },
    (cx, cy) => {
      const rect = renderer.domElement.getBoundingClientRect();
      const ndcX = ((cx - rect.left) / rect.width) * 2 - 1;
      const ndcY = -((cy - rect.top) / rect.height) * 2 + 1;
      const cam = activeView();
      // Nach langem Drücken auf einen Besucher kein Tippen auslösen
      if (holdShown) {
        holdShown = false;
        return;
      }
      if (!cam.interactive) return;
      const hit = view.pick(ndcX, ndcY, cam.camera);
      if (hit && 'door' in hit) ui.handleTapOnDoor(hit.door);
      else ui.handleTapOnSlot(hit ? hit.slot : null);
    },
  );

  // Genaue Werte eines Besuchers: Maus zeigt darauf, auf dem Handy lange drücken
  const visitorInfo = new VisitorInfo(i18n);
  let inspected: number | null = null;
  let holdShown = false;
  let holdTimer = 0;
  let holdStart = { x: 0, y: 0 };
  const visitorAt = (cx: number, cy: number) => {
    const rect = renderer.domElement.getBoundingClientRect();
    const ndcX = ((cx - rect.left) / rect.width) * 2 - 1;
    const ndcY = -((cy - rect.top) / rect.height) * 2 + 1;
    return view.pickVisitor(ndcX, ndcY, activeView().camera);
  };
  const canvas = renderer.domElement;
  canvas.addEventListener('pointermove', (e) => {
    if (e.pointerType === 'mouse') {
      inspected = e.buttons === 0 ? visitorAt(e.clientX, e.clientY) : null;
    } else if (Math.hypot(e.clientX - holdStart.x, e.clientY - holdStart.y) > 10) {
      clearTimeout(holdTimer);
    }
  });
  canvas.addEventListener('pointerleave', () => (inspected = null));
  canvas.addEventListener('pointerdown', (e) => {
    holdShown = false;
    if (e.pointerType === 'mouse') return;
    holdStart = { x: e.clientX, y: e.clientY };
    clearTimeout(holdTimer);
    holdTimer = window.setTimeout(() => {
      inspected = visitorAt(holdStart.x, holdStart.y);
      holdShown = inspected !== null;
    }, HOLD_MS);
  });
  const endHold = (e: PointerEvent) => {
    if (e.pointerType === 'mouse') return;
    clearTimeout(holdTimer);
    inspected = null;
  };
  canvas.addEventListener('pointerup', endHold);
  canvas.addEventListener('pointercancel', endHold);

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
    if (t.kind !== 'slot' && t.kind !== 'visitor' && t.kind !== 'door') return null;
    const a = view.anchorOf(t);
    return a ? view.project(a.x, a.y, a.z, activeView().camera, size.w, size.h) : null;
  };

  const fpsEl = document.getElementById('fps')!;
  fpsEl.hidden = !showFps;
  let fpsTime = 0;

  // Leistung: Bildzeiten messen, bei Bedarf Auflösung senken (docs/technik/leistungsbudget.md)
  const liveMeter = new FrameMeter();
  roundMeter = new FrameMeter();
  const governor = new QualityGovernor(window.devicePixelRatio);
  renderer.setPixelRatio(governor.pixelRatio);
  // Schatten nur neu zeichnen, wenn sich etwas Festes ändert (Bauen, Abbauen)
  renderer.shadowMap.autoUpdate = false;
  let shadowDirtyUntil = performance.now() + 1000;
  markShadows = () => void (shadowDirtyUntil = performance.now() + 600);
  let loadMs = 0;
  let lastRender = 0;

  let last = performance.now();
  let acc = 0;
  renderer.setAnimationLoop(() => {
    const now = performance.now();
    const realDt = (now - last) / 1000;
    const dt = Math.min(realDt, 0.1);
    last = now;
    if (loadMs === 0) loadMs = now;
    if (!paused && !document.hidden) {
      liveMeter.add(realDt);
      if (game.phase === 'wave') roundMeter.add(realDt);
      if (governor.update(realDt)) {
        renderer.setPixelRatio(governor.pixelRatio);
        renderer.setSize(size.w, size.h, false);
      }
    }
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
        const report = stats.report(now, {
          fpsAvg: Math.round(roundMeter.avgFps),
          fpsLow: Math.round(roundMeter.worstSecondFps),
          loadMs: Math.round(loadMs),
          quality: governor.worstLevel,
        });
        lastReport = reportText(report, i18n, rememberRound(report, save));
        const best = save.recordMission(
          game.mission.id,
          game.phase === 'won',
          game.stars(),
          game.houseHealth,
        );
        ui.showBest(best.stars, best.wins);
      }
    }
    view.handleEvents(events);
    if (events.some((e) => e.kind === 'build' || e.kind === 'sell')) shadowDirtyUntil = now + 600;
    if (stressCount === 0) {
      feel.handle(events);
      audio.handle(events);
      const reactions = reactor.process(events, game);
      view.react(reactions);
      audio.voices(reactions, (id) => game.visitors.find((v) => v.id === id)?.def.id ?? null);
      for (const r of reactions) {
        if (r.line) speech.say(r.visitor, i18n.t(r.line as MessageKey), r.kind);
      }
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
    audio.update();
    speech.update(paused ? 0 : dt, (id) => {
      const v = game.visitors.find((x) => x.id === id);
      if (!v || v.state === 'gone' || id === view.hiddenVisitorId) return null;
      const p = view.project(v.x, v.def.height + 0.35, v.z, activeView().camera, size.w, size.h);
      const rect = renderer.domElement.getBoundingClientRect();
      return { x: p.x + rect.left, y: p.y + rect.top };
    });
    ui.handleEvents(events, (id) => {
      const v = game.visitors.find((x) => x.id === id);
      return v
        ? view.project(v.x, v.def.height + 0.5, v.z, activeView().camera, size.w, size.h)
        : null;
    });
    view.update(paused ? 0 : dt * speed * gameSpeed * feel.timeScale);
    const iv = inspected === null ? undefined : game.visitors.find((x) => x.id === inspected);
    if (iv && iv.state !== 'gone') {
      const pos = view.project(
        iv.x,
        iv.def.height + 0.75,
        iv.z,
        activeView().camera,
        size.w,
        size.h,
      );
      const rect = renderer.domElement.getBoundingClientRect();
      visitorInfo.show(iv, { x: pos.x + rect.left, y: pos.y + rect.top });
    } else {
      visitorInfo.hide();
    }
    ui.update();
    if (wantsVisitorView) visitorCam.update(dt);
    // Bildschirmwackeln: Kamera kurz versetzen, nach dem Zeichnen zurück
    const shake = feel.shakeOffset();
    const cam = activeView().camera;
    const zoom = 'zoom' in cam ? (cam.zoom as number) : 1;
    const shaking = shake.x !== 0 || shake.y !== 0;
    if (shaking) {
      camRight.setFromMatrixColumn(cam.matrixWorld, 0).multiplyScalar(shake.x / zoom);
      camUp.setFromMatrixColumn(cam.matrixWorld, 1).multiplyScalar(shake.y / zoom);
      cam.position.add(camRight).add(camUp);
      cam.updateMatrixWorld();
    }
    // In der Pause genügen 10 Bilder pro Sekunde: spart Akku
    if (!paused || shaking || now - lastRender > 100) {
      renderer.shadowMap.needsUpdate = now < shadowDirtyUntil;
      renderer.render(view.scene, cam);
      lastRender = now;
    }
    if (shaking) {
      cam.position.sub(camRight).sub(camUp);
      cam.updateMatrixWorld();
    }

    if (showFps) {
      fpsTime += dt;
      if (fpsTime >= 0.5) {
        const info = renderer.info.render;
        fpsEl.textContent = [
          `${Math.round(liveMeter.recentFps)} fps`,
          `p95 ${liveMeter.p95Ms.toFixed(1)} ms`,
          `${info.calls} DC`,
          `${Math.round(info.triangles / 1000)}k △`,
          `Q${governor.level} (${governor.pixelRatio}×)`,
          `${game.visitors.length} B`,
          `Start ${(loadMs / 1000).toFixed(1)} s`,
        ].join(' · ');
        fpsTime = 0;
      }
    }
  });
}
