import type { I18n, MessageKey } from '../i18n';

/**
 * Feedback-Formular: Fragen und der fertige Nachrichtentext.
 * Ohne DOM, damit es sich testen lässt. Oberfläche: feedbackUi.ts, Leitfaden: docs/playtest/feedbackbogen.md
 *
 * Absichtlich KEINE Kontaktdaten im Code (Repo und Seite sind öffentlich):
 * WhatsApp öffnet sich nur mit dem fertigen Text, der Tester wählt den Chat zu Tom selbst.
 */

/** `live`: Knopf während des Spiels, `end`: am Ende der Nacht (mit Testbericht) */
export type FeedbackMode = 'live' | 'end';

export interface RatingQuestion {
  id: string;
  label: MessageKey;
  /** Beschriftung der Enden: 1 und 5 */
  low: MessageKey;
  high: MessageKey;
}

export interface TextQuestion {
  id: string;
  label: MessageKey;
}

const RATE_FUN: RatingQuestion = {
  id: 'fun',
  label: 'feedback.rateFun',
  low: 'feedback.lowFun',
  high: 'feedback.highFun',
};
const RATE_CLEAR: RatingQuestion = {
  id: 'clear',
  label: 'feedback.rateClear',
  low: 'feedback.lowClear',
  high: 'feedback.highClear',
};
const RATE_CREEPY: RatingQuestion = {
  id: 'creepy',
  label: 'feedback.rateCreepy',
  low: 'feedback.lowCreepy',
  high: 'feedback.highCreepy',
};
const RATE_LOOK: RatingQuestion = {
  id: 'look',
  label: 'feedback.rateLook',
  low: 'feedback.lowLook',
  high: 'feedback.highLook',
};
/** Feste Frage 5 aus dem Feedbackbogen */
const RATE_AGAIN: RatingQuestion = {
  id: 'again',
  label: 'feedback.rateAgain',
  low: 'feedback.lowAgain',
  high: 'feedback.highAgain',
};

export function ratingQuestions(mode: FeedbackMode): RatingQuestion[] {
  const base = [RATE_FUN, RATE_CLEAR, RATE_CREEPY, RATE_LOOK];
  return mode === 'end' ? [...base, RATE_AGAIN] : base;
}

/** Am Ende die festen Fragen 1 bis 4 (vergleichbar über Versionen), während des Spiels eine offene. */
export function textQuestions(mode: FeedbackMode): TextQuestion[] {
  return mode === 'end'
    ? [
        { id: 'q1', label: 'report.q1' },
        { id: 'q2', label: 'report.q2' },
        { id: 'q3', label: 'report.q3' },
        { id: 'q4', label: 'report.q4' },
      ]
    : [{ id: 'now', label: 'feedback.textNow' }];
}

export interface FeedbackAnswers {
  name: string;
  /** 1..5, 0 = nicht beantwortet */
  ratings: Record<string, number>;
  texts: Record<string, string>;
}

export function emptyAnswers(): FeedbackAnswers {
  return { name: '', ratings: {}, texts: {} };
}

export function stars(value: number): string {
  return '★'.repeat(value) + '☆'.repeat(5 - value);
}

/** Frage ohne vorangestellte Nummer („1. Was …“ → „Was …“) */
function bare(label: string): string {
  return label.replace(/^\d+\.\s*/, '');
}

/**
 * Fertiger Text für WhatsApp oder Mail. `context`: Spielstand bzw. Testbericht,
 * wird unten angehängt, damit Tom weiß, wann und wo das Feedback entstand.
 */
export function feedbackMessage(
  mode: FeedbackMode,
  a: FeedbackAnswers,
  context: string,
  i18n: I18n,
): string {
  const t = i18n.t.bind(i18n);
  const lines = [t(mode === 'end' ? 'feedback.headingEnd' : 'feedback.headingLive')];
  const name = a.name.trim();
  if (name) lines.push(t('feedback.from', { name }));
  lines.push('');
  for (const q of ratingQuestions(mode)) {
    const v = a.ratings[q.id] ?? 0;
    lines.push(`${bare(t(q.label))}: ${v > 0 ? `${stars(v)} (${v}/5)` : '–'}`);
  }
  for (const q of textQuestions(mode)) {
    const text = (a.texts[q.id] ?? '').trim();
    if (!text) continue;
    lines.push('', `${t(q.label)}`, text);
  }
  if (context.trim()) lines.push('', '———', context.trim());
  return lines.join('\n');
}

/** Hat der Tester überhaupt etwas ausgefüllt? */
export function hasAnswers(a: FeedbackAnswers): boolean {
  return (
    Object.values(a.ratings).some((v) => v > 0) ||
    Object.values(a.texts).some((v) => v.trim() !== '')
  );
}

/** WhatsApp mit fertigem Text, ohne Empfänger: Der Tester wählt den Chat selbst. */
export function whatsappUrl(text: string): string {
  return `https://wa.me/?text=${encodeURIComponent(text)}`;
}

/** Mailprogramm mit Betreff und Text, ohne Empfänger. */
export function mailUrl(subject: string, text: string): string {
  return `mailto:?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(text)}`;
}
