import { fearStage, pulseOf } from '../game/fear';
import type { Visitor } from '../game/simulation';
import type { I18n, MessageKey } from '../i18n';

/**
 * Genaue Werte eines Besuchers, nur auf Nachfrage: mit der Maus auf die Figur zeigen oder
 * auf dem Handy lange drücken. Im Spiel selbst zeigt die Figur ihre Angst ohne Zahlen.
 */
export const HOLD_MS = 400;

export class VisitorInfo {
  private readonly el: HTMLElement;
  private shownFor: string = '';

  constructor(private readonly i18n: I18n) {
    this.el = document.getElementById('visitor-info')!;
  }

  show(v: Visitor, pos: { x: number; y: number }): void {
    const t = this.i18n.t.bind(this.i18n);
    const stage = v.state === 'fascinated' ? 'fascinated' : fearStage(v);
    const courage = Math.max(0, Math.ceil(v.courage));
    const key = `${v.id}|${courage}|${stage}|${pulseOf(v)}|${this.i18n.locale}`;
    if (key !== this.shownFor) {
      this.shownFor = key;
      this.el.innerHTML = `<strong>${t(`visitor.${v.def.id}` as MessageKey)}</strong>
        <span class="vi-stage">${t(`fear.${stage}` as MessageKey)}</span>
        <span>${t('fear.courage', { now: courage, max: v.def.courage })} · ${t('fear.pulse', { bpm: pulseOf(v) })}</span>`;
    }
    this.el.style.left = `${pos.x}px`;
    this.el.style.top = `${pos.y}px`;
    this.el.classList.add('show');
  }

  hide(): void {
    this.el.classList.remove('show');
    this.shownFor = '';
  }
}
