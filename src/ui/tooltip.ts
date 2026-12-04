import type { I18n, MessageKey } from '../i18n';

/**
 * Tooltips für Maus, Touch und Tastatur gleichermaßen.
 *
 * - Maus: nach kurzem Verweilen (350 ms)
 * - Touch: langes Drücken (400 ms), verschwindet beim Loslassen
 * - Tastatur: sobald das Element den Fokus hat
 *
 * Elemente bekommen `data-tip="schlüssel"` (Text aus den Sprachdateien) oder
 * `data-tip-text="fertiger Text"` (z. B. für berechnete Werte).
 */

const HOVER_DELAY = 350;
const PRESS_DELAY = 400;

export class Tooltips {
  private readonly el: HTMLElement;
  private timer = 0;
  private current: HTMLElement | null = null;
  /** true, wenn das letzte Drücken ein Tooltip gezeigt hat: dann den Klick schlucken */
  private swallowClick = false;

  constructor(private readonly i18n: I18n) {
    this.el = document.getElementById('tip')!;
    document.addEventListener('pointerover', (e) => {
      if (e.pointerType !== 'mouse') return;
      const target = this.findTarget(e.target);
      if (target && target !== this.current) this.schedule(target, HOVER_DELAY);
    });
    document.addEventListener('pointerout', (e) => {
      if (e.pointerType !== 'mouse') return;
      const target = this.findTarget(e.target);
      if (target && !target.contains(e.relatedTarget as Node | null)) this.hide();
    });
    document.addEventListener('pointerdown', (e) => {
      this.swallowClick = false;
      this.hide();
      if (e.pointerType === 'mouse') return;
      const target = this.findTarget(e.target);
      if (target) this.schedule(target, PRESS_DELAY);
    });
    const release = (e: PointerEvent) => {
      if (e.pointerType === 'mouse') return;
      clearTimeout(this.timer);
      if (this.current) {
        this.swallowClick = true;
        this.hide();
      }
    };
    document.addEventListener('pointerup', release);
    document.addEventListener('pointercancel', release);
    // Nach langem Drücken soll der Knopf nicht zusätzlich auslösen
    document.addEventListener(
      'click',
      (e) => {
        if (this.swallowClick) {
          this.swallowClick = false;
          e.stopPropagation();
          e.preventDefault();
        }
      },
      true,
    );
    document.addEventListener('focusin', (e) => {
      const target = this.findTarget(e.target);
      if (target?.matches(':focus-visible')) this.show(target);
    });
    document.addEventListener('focusout', () => this.hide());
    document.addEventListener('contextmenu', (e) => {
      if (this.findTarget(e.target)) e.preventDefault();
    });
  }

  private findTarget(node: EventTarget | null): HTMLElement | null {
    return node instanceof Element
      ? node.closest<HTMLElement>('[data-tip], [data-tip-text]')
      : null;
  }

  private schedule(target: HTMLElement, delay: number): void {
    clearTimeout(this.timer);
    this.timer = window.setTimeout(() => this.show(target), delay);
  }

  show(target: HTMLElement): void {
    const text =
      target.dataset.tipText ??
      (target.dataset.tip ? this.i18n.t(target.dataset.tip as MessageKey) : '');
    if (!text) return;
    this.current = target;
    this.el.textContent = text;
    this.el.classList.add('show');
    // Unter dem Element, oberhalb wenn unten kein Platz ist; immer im Bildschirm
    const r = target.getBoundingClientRect();
    const tip = this.el.getBoundingClientRect();
    const margin = 8;
    let top = r.bottom + margin;
    if (top + tip.height > window.innerHeight - margin) top = r.top - tip.height - margin;
    let left = r.left + r.width / 2 - tip.width / 2;
    left = Math.max(margin, Math.min(window.innerWidth - tip.width - margin, left));
    this.el.style.left = `${left}px`;
    this.el.style.top = `${Math.max(margin, top)}px`;
  }

  hide(): void {
    clearTimeout(this.timer);
    this.current = null;
    this.el.classList.remove('show');
  }
}
