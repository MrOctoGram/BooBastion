import { dictionaries, locales, type I18n } from '../i18n';
import type { Settings, SettingsStore } from '../settings';

/** Einstellungen im Pausenmenü: Sprache, Vollbild und Versionsanzeige. */
export function setupHud(
  i18n: I18n,
  settings: SettingsStore,
  version: string,
  onResetTips: () => void,
): void {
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

  const toggles: [keyof Settings, string][] = [
    ['shake', 'set-shake'],
    ['vibration', 'set-vibration'],
    ['tips', 'set-tips'],
  ];
  const reset = document.getElementById('set-resetTips')!;
  reset.addEventListener('click', onResetTips);
  for (const [key, id] of toggles) {
    document.getElementById(id)!.addEventListener('click', () => {
      settings.set(key, !settings.get()[key]);
    });
  }
  const sliders: (keyof Settings)[] = ['volMaster', 'volSfx', 'volAmbience'];
  for (const key of sliders) {
    const input = document.getElementById(`set-${key}`) as HTMLInputElement;
    input.addEventListener('input', () => settings.set(key, Number(input.value) / 100));
  }
  // Vibration gibt es z. B. auf dem iPhone nicht: dann Zeile ausblenden
  document.getElementById('row-vibration')!.hidden = !('vibrate' in navigator);

  const fsButton = document.getElementById('btn-fullscreen')!;
  const setToggle = (el: HTMLElement, on: boolean) => {
    el.setAttribute('aria-checked', String(on));
    el.textContent = i18n.t(on ? 'settings.on' : 'settings.off');
  };
  const render = () => {
    for (const key of sliders) {
      const input = document.getElementById(`set-${key}`) as HTMLInputElement;
      const pct = Math.round((settings.get()[key] as number) * 100);
      input.value = String(pct);
      input.style.setProperty('--fill', `${pct}%`);
      input.setAttribute('aria-valuetext', `${pct} %`);
    }
    for (const [key, id] of toggles) setToggle(document.getElementById(id)!, !!settings.get()[key]);
    langGroup.querySelectorAll<HTMLButtonElement>('button').forEach((b) => {
      b.setAttribute('aria-pressed', String(b.dataset.locale === i18n.locale));
    });
    langGroup.setAttribute('aria-label', i18n.t('settings.language'));
    setToggle(fsButton, !!document.fullscreenElement);
    reset.textContent = i18n.t('settings.resetTips');
    const el = document.getElementById('version');
    if (el) el.textContent = i18n.t('hud.version', { version });
  };
  render();
  settings.onChange(render);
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
