import type { I18n } from '../i18n';
import type { SaveStore } from '../save/save';

/**
 * Spielstand sichern und laden im Pausenmenü: als Text, z. B. für ein neues Handy
 * oder für einen Fehlerbericht.
 */
export function setupSaveUi(i18n: I18n, save: SaveStore): void {
  const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
  const box = $('save-box');
  const text = $<HTMLTextAreaElement>('save-text');
  const status = $('save-status');
  const apply = $('save-apply');

  const render = () => {
    $('save-export').textContent = i18n.t('save.export');
    $('save-import').textContent = i18n.t('save.import');
    apply.textContent = i18n.t('save.apply');
  };
  render();
  i18n.onChange(render);

  $('save-export').addEventListener('click', async () => {
    save.flush();
    const code = save.export();
    box.hidden = false;
    apply.hidden = true;
    text.value = code;
    try {
      await navigator.clipboard.writeText(code);
      status.textContent = i18n.t('save.exported');
    } catch {
      status.textContent = i18n.t('save.exportFailed');
      text.select();
    }
  });

  $('save-import').addEventListener('click', () => {
    box.hidden = false;
    apply.hidden = false;
    text.value = '';
    status.textContent = i18n.t(save.readOnly ? 'save.readOnly' : 'save.pasteHere');
    text.focus();
  });

  apply.addEventListener('click', () => {
    if (save.import(text.value)) {
      status.textContent = i18n.t('save.imported');
      // Sprache, Einstellungen und Einführung frisch aus dem Stand übernehmen
      setTimeout(() => location.reload(), 600);
    } else {
      status.textContent = i18n.t('save.importFailed');
    }
  });
}
