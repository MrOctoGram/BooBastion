import { locales, type I18n } from '../i18n';

/** Bedienleiste: Sprachwechsel, Vollbild und Versionsanzeige. */
export function setupHud(i18n: I18n, version: string): void {
  const langButton = document.getElementById('btn-lang');
  langButton?.addEventListener('click', () => {
    const next = locales[(locales.indexOf(i18n.locale) + 1) % locales.length];
    if (next) i18n.setLocale(next);
  });

  const renderVersion = () => {
    if (langButton) langButton.textContent = i18n.t('hud.language');
    const el = document.getElementById('version');
    if (el) el.textContent = i18n.t('hud.version', { version });
  };
  renderVersion();
  i18n.onChange(() => {
    i18n.apply();
    renderVersion();
  });

  // Vollbild gibt es nicht überall (z. B. iPhone-Safari). Dann bleibt der Knopf versteckt.
  const fsButton = document.getElementById('btn-fullscreen');
  if (fsButton && document.fullscreenEnabled) {
    fsButton.hidden = false;
    fsButton.addEventListener('click', async () => {
      if (document.fullscreenElement) {
        await document.exitFullscreen();
        return;
      }
      await document.documentElement.requestFullscreen();
      // Auf Android lässt sich im Vollbild das Querformat festhalten.
      const orientation = screen.orientation as ScreenOrientation & {
        lock?: (o: string) => Promise<void>;
      };
      await orientation.lock?.('landscape').catch(() => undefined);
    });
  }
}
