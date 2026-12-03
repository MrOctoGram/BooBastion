import de from './locales/de.json';
import en from './locales/en.json';

/**
 * Mehrsprachigkeit.
 *
 * Alle Texte stehen in `locales/<sprache>.json`. Deutsch ist die Referenz:
 * Jeder Schlüssel aus de.json muss in jeder anderen Sprache vorkommen (ein Test prüft das).
 * Neue Sprache: JSON-Datei anlegen und unten in `dictionaries` eintragen.
 */

export type Dictionary = Record<keyof typeof de, string>;
export type MessageKey = keyof typeof de;

export const dictionaries = { de, en } satisfies Record<string, Dictionary>;
export type Locale = keyof typeof dictionaries;
export const locales = Object.keys(dictionaries) as Locale[];
export const fallbackLocale: Locale = 'de';

const STORAGE_KEY = 'boobastion.locale';

export function isLocale(value: unknown): value is Locale {
  return typeof value === 'string' && value in dictionaries;
}

/** Ersetzt Platzhalter wie `{count}` durch Werte. */
export function format(template: string, params?: Record<string, string | number>): string {
  if (!params) return template;
  return template.replace(/\{(\w+)\}/g, (match, name: string) =>
    name in params ? String(params[name]) : match,
  );
}

/** Wählt die Sprache: URL-Parameter ?lang=, dann gespeicherte Wahl, dann Browsersprache. */
export function detectLocale(opts: {
  search?: string;
  stored?: string | null;
  languages?: readonly string[];
}): Locale {
  const fromUrl = new URLSearchParams(opts.search ?? '').get('lang');
  if (isLocale(fromUrl)) return fromUrl;
  if (isLocale(opts.stored)) return opts.stored;
  for (const lang of opts.languages ?? []) {
    const short = lang.toLowerCase().split('-')[0];
    if (isLocale(short)) return short;
  }
  return 'en';
}

type Listener = (locale: Locale) => void;

export class I18n {
  private current: Locale;
  private listeners = new Set<Listener>();

  constructor(locale: Locale = fallbackLocale) {
    this.current = locale;
  }

  get locale(): Locale {
    return this.current;
  }

  t(key: MessageKey, params?: Record<string, string | number>): string {
    const text = dictionaries[this.current][key] ?? dictionaries[fallbackLocale][key] ?? key;
    return format(text, params);
  }

  setLocale(locale: Locale): void {
    if (locale === this.current) return;
    this.current = locale;
    try {
      localStorage.setItem(STORAGE_KEY, locale);
    } catch {
      // Privater Modus o. Ä.: Sprache gilt dann nur für diese Sitzung.
    }
    for (const listener of this.listeners) listener(locale);
  }

  onChange(listener: Listener): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  /** Übersetzt alle Elemente mit `data-i18n="schlüssel"` (Text) bzw. `data-i18n-aria-label`. */
  apply(root: ParentNode = document): void {
    root.querySelectorAll<HTMLElement>('[data-i18n]').forEach((el) => {
      el.textContent = this.t(el.dataset.i18n as MessageKey);
    });
    root.querySelectorAll<HTMLElement>('[data-i18n-aria-label]').forEach((el) => {
      el.setAttribute('aria-label', this.t(el.dataset.i18nAriaLabel as MessageKey));
    });
    if (root === document) {
      document.documentElement.lang = this.current;
      document.title = this.t('meta.title');
    }
  }
}

export function createI18n(): I18n {
  let stored: string | null = null;
  try {
    stored = localStorage.getItem(STORAGE_KEY);
  } catch {
    // Speicher gesperrt: dann eben Browsersprache.
  }
  return new I18n(
    detectLocale({ search: location.search, stored, languages: navigator.languages }),
  );
}
