import { describe, expect, it } from 'vitest';
import { I18n } from '../src/i18n';
import {
  emptyAnswers,
  feedbackMessage,
  hasAnswers,
  mailUrl,
  ratingQuestions,
  textQuestions,
  whatsappUrl,
} from '../src/ui/feedbackText';

describe('Feedback-Formular', () => {
  const i18n = new I18n('de');

  it('Rundenende enthält die festen Fragen 1 bis 5', () => {
    expect(textQuestions('end').map((q) => q.label)).toEqual([
      'report.q1',
      'report.q2',
      'report.q3',
      'report.q4',
    ]);
    expect(ratingQuestions('end').some((q) => q.id === 'again')).toBe(true);
    expect(ratingQuestions('live').some((q) => q.id === 'again')).toBe(false);
  });

  it('baut einen lesbaren Text mit Sternen, Freitext und Spielstand', () => {
    const a = emptyAnswers();
    expect(hasAnswers(a)).toBe(false);
    a.name = ' Anna ';
    a.ratings.fun = 4;
    a.texts.q3 = 'Die Kerzen waren schwer zu finden.';
    expect(hasAnswers(a)).toBe(true);
    const text = feedbackMessage('end', a, 'Ergebnis: gewonnen', i18n);
    expect(text).toContain('Von: Anna');
    expect(text).toContain('★★★★☆ (4/5)');
    expect(text).toContain('Wie klar ist, was du tun sollst?: –');
    expect(text).toContain(
      '3. Was hat genervt oder war unklar?\nDie Kerzen waren schwer zu finden.',
    );
    expect(text).not.toContain('1. Was war das Ziel');
    expect(text.endsWith('Ergebnis: gewonnen')).toBe(true);
  });

  it('öffnet WhatsApp und Mail ohne Empfänger', () => {
    const url = whatsappUrl('Hallo & tschüss\n★');
    expect(url.startsWith('https://wa.me/?text=')).toBe(true);
    expect(decodeURIComponent(url.split('text=')[1]!)).toBe('Hallo & tschüss\n★');
    expect(mailUrl('Betreff', 'Text')).toBe('mailto:?subject=Betreff&body=Text');
  });

  it('Englisch hat alle Texte', () => {
    const en = new I18n('en');
    const a = emptyAnswers();
    a.ratings.creepy = 5;
    expect(feedbackMessage('live', a, '', en)).toContain('How creepy is the mood?: ★★★★★ (5/5)');
  });
});
