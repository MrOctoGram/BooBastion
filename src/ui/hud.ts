import { dictionaries, locales, type I18n } from '../i18n';

/** Einstellungen im Pausenmenü: Sprache, Vollbild und Versionsanzeige. */
export function setupHud(i18n: I18n, version: string): void {
  const langGroup = document.getElementById('set-lang')!;
  langGroup.innerHTML = locales
    .map(
      (l) =>
        `<button type="button" class="btn" data-locale="${l}" lang="${l}">${dictionaries[l]['lang.name']}</button>`,
    )
    .join('');
  langGroup.querySelectorAll<HTMLButtonElement>('button').forEach((b) =>
    b.addEventListener('click', () => {
      const l = locales.find((x) => x === b.dataset.locale);
      if (l) i18n.setLocale(l);
    }),
  );

  const fsButton = document.getElementById('btn-fullscreen')!;
  const render = () => {
    langGroup.querySelectorAll<HTMLButtonElement>('button').forEach((b) => {
      b.setAttribute('aria-pressed', String(b.dataset.locale === i18n.locale));
    });
    langGroup.setAttribute('aria-label', i18n.t('settings.language'));
    const on = !!document.fullscreenElement;
    fsButton.setAttribute('aria-checked', String(on));
    fsButton.textContent = i18n.t(on ? 'settings.on' : 'settings.off');
    const el = document.getElementById('version');
    if (el) el.textContent = i18n.t('hud.version', { version });
  };
  render();
  i18n.onChange(() => {
    i18n.apply();
    render();
  });

  // Vollbild gibt es nicht überall (z. B. iPhone-Safari). Dann bleibt die Zeile versteckt.
  if (document.fullscreenEnabled) {
    document.getElementById('row-fullscreen')!.hidden = false;
    document.addEventListener('fullscreenchange', render);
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
