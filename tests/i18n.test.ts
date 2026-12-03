import { describe, expect, it } from 'vitest';
import { detectLocale, dictionaries, format, I18n, locales } from '../src/i18n';

describe('Sprachdateien', () => {
  const reference = Object.keys(dictionaries.de).sort();

  it.each(locales)('%s hat genau dieselben Schlüssel wie Deutsch', (locale) => {
    expect(Object.keys(dictionaries[locale]).sort()).toEqual(reference);
  });

  it.each(locales)('%s hat keine leeren Texte', (locale) => {
    for (const [key, text] of Object.entries(dictionaries[locale])) {
      expect(text.trim(), `${locale}: ${key}`).not.toBe('');
    }
  });

  it.each(locales)('%s nutzt dieselben Platzhalter wie Deutsch', (locale) => {
    const placeholders = (s: string) => (s.match(/\{\w+\}/g) ?? []).sort();
    for (const [key, text] of Object.entries(dictionaries.de)) {
      const other = dictionaries[locale][key as keyof typeof dictionaries.de];
      expect(placeholders(other), `${locale}: ${key}`).toEqual(placeholders(text));
    }
  });
});

describe('format', () => {
  it('setzt Werte ein und lässt Unbekanntes stehen', () => {
    expect(format('{count} Besucher', { count: 3 })).toBe('3 Besucher');
    expect(format('{a} {b}', { a: 1 })).toBe('1 {b}');
  });
});

describe('detectLocale', () => {
  it('URL-Parameter gewinnt', () => {
    expect(detectLocale({ search: '?lang=en', stored: 'de', languages: ['de-DE'] })).toBe('en');
  });
  it('dann gespeicherte Wahl', () => {
    expect(detectLocale({ stored: 'de', languages: ['en-US'] })).toBe('de');
  });
  it('dann Browsersprache, mit Regionskürzel', () => {
    expect(detectLocale({ languages: ['fr-FR', 'de-AT'] })).toBe('de');
  });
  it('sonst Englisch', () => {
    expect(detectLocale({ search: '?lang=xx', languages: ['ja'] })).toBe('en');
  });
});

describe('I18n', () => {
  it('übersetzt und meldet Sprachwechsel', () => {
    const i18n = new I18n('de');
    const seen: string[] = [];
    i18n.onChange((l) => seen.push(l));
    expect(i18n.t('house.manor')).toBe('Herrenhaus');
    i18n.setLocale('en');
    expect(i18n.t('house.manor')).toBe('Manor');
    expect(i18n.t('visitor.count', { count: 2 })).toBe('2 visitors');
    expect(seen).toEqual(['en']);
  });
});
