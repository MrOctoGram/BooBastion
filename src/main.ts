import { Clock } from 'three';
import { createI18n } from './i18n';
import { attachCameraControls } from './engine/cameraControls';
import { IsoCamera } from './engine/isoCamera';
import { createRenderer, supportsWebGL, watchSize } from './engine/renderer';
import { createTestScene } from './scenes/testScene';
import { setupHud } from './ui/hud';

const i18n = createI18n();
i18n.apply();
setupHud(i18n, __APP_VERSION__);

const container = document.getElementById('game');
if (!container) throw new Error('#game fehlt in index.html');

if (!supportsWebGL()) {
  const box = document.getElementById('error');
  if (box) {
    box.hidden = false;
    box.querySelector('p')!.textContent = i18n.t('error.webgl');
  }
} else {
  const renderer = createRenderer(container);
  const world = createTestScene(import.meta.env.BASE_URL);
  const iso = new IsoCamera({ view: { width: 11, height: 6.5 } });
  iso.lookAt(world.focus.x, world.focus.y, world.focus.z);

  watchSize(container, (w, h) => {
    renderer.setSize(w, h, false);
    iso.setAspect(w / Math.max(1, h));
  });
  attachCameraControls(renderer.domElement, iso, world.bounds);

  const clock = new Clock();
  renderer.setAnimationLoop(() => {
    const dt = Math.min(clock.getDelta(), 0.1);
    world.update(dt, clock.elapsedTime);
    renderer.render(world.scene, iso.camera);
  });
}
