import type { CoachHint, CoachTarget } from '../game/tutorial';
import type { I18n, MessageKey } from '../i18n';

/**
 * Zeigt die Hinweise der Einführung an:
 * - eine Sprechblase mit Pfeil, die auf das nächste Ziel zeigt (Platz, Karte, Knopf)
 * - kleine Hinweiskarten oben, die nach ein paar Sekunden von selbst verschwinden
 */

type Project = (target: CoachTarget) => { x: number; y: number } | null;

const TIP_SECONDS = 6;
const MARGIN = 10;

export class Coach {
  private readonly bubble = document.getElementById('coach')!;
  private readonly card = document.getElementById('tipcard')!;
  private highlighted: Element | null = null;
  private lastText = '';
  private tipUntil = 0;

  constructor(
    private readonly i18n: I18n,
    private readonly assetBase: string,
  ) {
    this.card.addEventListener('click', () => this.hideTip());
  }

  /** Einmal pro Bild. `hint` ist der aktuelle Hinweis des geführten Anfangs. */
  update(hint: CoachHint | null, project: Project): void {
    const target = hint ? this.resolve(hint.target, project) : null;
    if (!hint || !target) {
      this.bubble.hidden = true;
      this.highlight(null);
      return;
    }
    const text = this.text(hint);
    if (text !== this.lastText) {
      this.bubble.textContent = text;
      this.lastText = text;
    }
    this.bubble.hidden = false;
    this.highlight(target.el);
    this.place(target.rect);
  }

  /** Neuer Hinweis für die Karte oben. Gibt false zurück, wenn gerade einer sichtbar ist. */
  canShowTip(now: number): boolean {
    if (!this.card.hidden && now >= this.tipUntil) this.hideTip();
    return this.card.hidden === true;
  }

  showTip(hint: CoachHint, now: number): void {
    const t = this.i18n.t.bind(this.i18n);
    const body: string[] = [];
    if (hint.sprite)
      body.push(
        `<img src="${this.assetBase}assets/figuren/${hint.sprite}.webp" alt="" width="34" height="46">`,
      );
    let text = `<strong>${this.text(hint)}</strong>`;
    const visitor = hint.params?.visitor;
    if (visitor) text += `<small>${t(`visitor.${visitor}.note` as MessageKey)}</small>`;
    body.push(`<span>${text}</span>`);
    this.card.innerHTML = body.join('');
    this.card.hidden = false;
    this.card.classList.remove('show');
    void this.card.offsetWidth;
    this.card.classList.add('show');
    this.tipUntil = now + TIP_SECONDS * 1000;
  }

  hideTip(): void {
    this.card.hidden = true;
  }

  private text(hint: CoachHint): string {
    const params: Record<string, string> = {};
    for (const [k, v] of Object.entries(hint.params ?? {}))
      params[k] = k === 'visitor' ? this.i18n.t(`visitor.${v}` as MessageKey) : v;
    return this.i18n.t(hint.text as MessageKey, params);
  }

  /** Bildschirmrechteck und ggf. HTML-Element des Ziels. */
  private resolve(
    target: CoachTarget | null,
    project: Project,
  ): { rect: DOMRect; el: Element | null } | null {
    if (!target) return null;
    if (target.kind === 'element' || target.kind === 'card') {
      const el =
        target.kind === 'element'
          ? document.getElementById(target.id)
          : document.querySelector(`#sheet:not([hidden]) .card[data-haunt="${target.haunt}"]`);
      if (!el || (el as HTMLElement).hidden || el.getClientRects().length === 0) return null;
      return { rect: el.getBoundingClientRect(), el };
    }
    const p = project(target);
    return p ? { rect: new DOMRect(p.x - 20, p.y - 20, 40, 40), el: null } : null;
  }

  private highlight(el: Element | null): void {
    if (el === this.highlighted) return;
    this.highlighted?.classList.remove('coach-target');
    el?.classList.add('coach-target');
    this.highlighted = el;
  }

  /** Blase über dem Ziel, bei Platzmangel darunter, immer ganz im Bildschirm. */
  private place(r: DOMRect): void {
    const b = this.bubble.getBoundingClientRect();
    const above = r.top - b.height - 14 >= MARGIN;
    const top = above ? r.top - b.height - 14 : r.bottom + 14;
    const center = r.left + r.width / 2;
    const left = Math.max(
      MARGIN,
      Math.min(window.innerWidth - b.width - MARGIN, center - b.width / 2),
    );
    this.bubble.style.left = `${left}px`;
    this.bubble.style.top = `${Math.max(MARGIN, Math.min(window.innerHeight - b.height - MARGIN, top))}px`;
    this.bubble.classList.toggle('below', !above);
    // Pfeil zeigt auf die Mitte des Ziels, auch wenn die Blase verschoben ist
    this.bubble.style.setProperty(
      '--arrow-x',
      `${Math.max(16, Math.min(b.width - 16, center - left))}px`,
    );
  }
}
