import type { SoundId } from '../audio/synth';
import type { I18n } from '../i18n';
import {
  emptyAnswers,
  feedbackMessage,
  hasAnswers,
  mailUrl,
  ratingQuestions,
  textQuestions,
  whatsappUrl,
  type FeedbackAnswers,
  type FeedbackMode,
} from './feedbackText';
import { iconSvg } from './icons';
import { shareOrCopy } from './report';

/**
 * Feedback-Formular als Dialog: ein paar Bewertungen (1 bis 5), Freitext, dann
 * WhatsApp oder Mail mit dem fertigen Text öffnen. Der Tester wählt den Empfänger selbst.
 * Entwürfe bleiben erhalten, wenn man den Dialog schließt und wieder öffnet.
 */

const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
const TEXT_MAX = 1200;

const esc = (s: string) =>
  s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);

export interface FeedbackUiCallbacks {
  sound(id: SoundId): void;
  /** Dialog geht auf oder zu (Spiel pausieren bzw. weiterlaufen lassen) */
  onOpenChange(open: boolean): void;
}

export class FeedbackUi {
  private mode: FeedbackMode = 'live';
  private context = '';
  private drafts: Record<FeedbackMode, FeedbackAnswers> = {
    live: emptyAnswers(),
    end: emptyAnswers(),
  };
  /** Wohin der Fokus nach dem Schließen zurückgeht */
  private returnFocus: HTMLElement | null = null;

  constructor(
    private readonly i18n: I18n,
    private readonly cb: FeedbackUiCallbacks,
  ) {
    $('feedback-close').addEventListener('click', () => this.close());
    $('feedback-whatsapp').addEventListener('click', () => this.send('whatsapp'));
    $('feedback-mail').addEventListener('click', () => this.send('mail'));
    $('feedback-copy').addEventListener('click', () => void this.send('copy'));
    $('feedback').addEventListener('click', (e) => {
      if (e.target === $('feedback')) this.close();
    });
    const form = $('feedback-form');
    form.addEventListener('submit', (e) => e.preventDefault());
    form.addEventListener('click', (e) => {
      const btn = e.target instanceof Element ? e.target.closest<HTMLElement>('[data-rate]') : null;
      if (!btn) return;
      const id = btn.dataset.rate!;
      const value = Number(btn.dataset.value);
      const r = this.answers.ratings;
      // Nochmal auf denselben Wert tippen nimmt die Bewertung zurück
      r[id] = r[id] === value ? 0 : value;
      this.renderRating(id);
      this.clearStatus();
    });
    form.addEventListener('input', (e) => {
      const el = e.target as HTMLInputElement | HTMLTextAreaElement;
      if (el.dataset.text) this.answers.texts[el.dataset.text] = el.value;
      else if (el.id === 'feedback-name') this.answers.name = el.value;
      this.clearStatus();
    });
    i18n.onChange(() => {
      if (this.isOpen) this.render();
    });
  }

  get isOpen(): boolean {
    return !$('feedback').hidden;
  }

  private get answers(): FeedbackAnswers {
    return this.drafts[this.mode];
  }

  /** `context`: Spielstand oder Testbericht, wird an die Nachricht gehängt */
  open(mode: FeedbackMode, context: string): void {
    this.mode = mode;
    this.context = context;
    // Name gilt für beide Bögen
    const name = this.drafts.live.name || this.drafts.end.name;
    this.drafts.live.name = this.drafts.end.name = name;
    this.returnFocus =
      document.activeElement instanceof HTMLElement ? document.activeElement : null;
    this.render();
    $('feedback').hidden = false;
    this.cb.sound('ui.open');
    this.cb.onOpenChange(true);
    $('feedback-form').querySelector<HTMLElement>('[data-rate]')?.focus({ preventScroll: true });
  }

  close(): void {
    if (!this.isOpen) return;
    $('feedback').hidden = true;
    this.cb.sound('ui.close');
    this.cb.onOpenChange(false);
    this.returnFocus?.focus({ preventScroll: true });
  }

  /** Neue Nacht: Bogen vom Rundenende leeren (der Name bleibt) */
  resetEnd(): void {
    this.drafts.end = { ...emptyAnswers(), name: this.drafts.end.name };
  }

  private render(): void {
    const t = this.i18n.t.bind(this.i18n);
    const end = this.mode === 'end';
    $('feedback-title').textContent = t(end ? 'feedback.titleEnd' : 'feedback.titleLive');
    $('feedback-intro').textContent = t(end ? 'feedback.introEnd' : 'feedback.introLive');
    const a = this.answers;
    const ratings = ratingQuestions(this.mode)
      .map(
        (q) => `<fieldset class="fb-rate">
          <legend>${esc(t(q.label))}</legend>
          <div class="fb-stars" data-group="${q.id}">${[1, 2, 3, 4, 5]
            .map(
              (v) =>
                `<button type="button" class="fb-star" data-rate="${q.id}" data-value="${v}" aria-label="${v} / 5">★</button>`,
            )
            .join('')}</div>
          <div class="fb-ends"><span>${esc(t(q.low))}</span><span>${esc(t(q.high))}</span></div>
        </fieldset>`,
      )
      .join('');
    const texts = textQuestions(this.mode)
      .map(
        (q) => `<label class="fb-text">
          <span>${esc(t(q.label))}</span>
          <textarea data-text="${q.id}" rows="${end ? 2 : 4}" maxlength="${TEXT_MAX}">${esc(a.texts[q.id] ?? '')}</textarea>
        </label>`,
      )
      .join('');
    $('feedback-form').innerHTML = `${ratings}${texts}
      <label class="fb-text fb-name">
        <span>${esc(t('feedback.name'))}</span>
        <input id="feedback-name" type="text" maxlength="40" autocomplete="given-name" value="${esc(a.name)}" />
      </label>`;
    for (const q of ratingQuestions(this.mode)) this.renderRating(q.id);
    $('feedback-whatsapp').innerHTML =
      `${iconSvg('chat', 'currentColor', 20)} ${esc(t('feedback.whatsapp'))}`;
    $('feedback-mail').textContent = t('feedback.mail');
    const canShare = matchMedia('(pointer: coarse)').matches && 'share' in navigator;
    $('feedback-copy').textContent = t(canShare ? 'feedback.share' : 'feedback.copy');
    $('feedback-close').setAttribute('aria-label', t('build.close'));
    this.clearStatus();
  }

  private renderRating(id: string): void {
    const value = this.answers.ratings[id] ?? 0;
    $('feedback-form')
      .querySelectorAll<HTMLElement>(`[data-rate="${id}"]`)
      .forEach((b) => {
        const v = Number(b.dataset.value);
        b.classList.toggle('on', v <= value);
        b.setAttribute('aria-pressed', String(v === value));
      });
  }

  private clearStatus(): void {
    $('feedback-status').textContent = '';
    $<HTMLTextAreaElement>('feedback-fallback').hidden = true;
  }

  private message(): string {
    return feedbackMessage(this.mode, this.answers, this.context, this.i18n);
  }

  private async send(via: 'whatsapp' | 'mail' | 'copy'): Promise<void> {
    const t = this.i18n.t.bind(this.i18n);
    const status = $('feedback-status');
    if (!hasAnswers(this.answers)) {
      this.cb.sound('ui.deny');
      status.textContent = t('feedback.empty');
      return;
    }
    const text = this.message();
    if (via === 'whatsapp') {
      window.open(whatsappUrl(text), '_blank', 'noopener');
      status.textContent = t('feedback.sentWhatsapp');
    } else if (via === 'mail') {
      window.location.href = mailUrl(t('feedback.mailSubject'), text);
      status.textContent = t('feedback.sentMail');
    } else {
      const result = await shareOrCopy(text);
      if (result === 'copied') status.textContent = t('report.copied');
      if (result === 'failed') {
        status.textContent = t('report.copyFailed');
        const area = $<HTMLTextAreaElement>('feedback-fallback');
        area.value = text;
        area.hidden = false;
        area.select();
      }
    }
  }
}
