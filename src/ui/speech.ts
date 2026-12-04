import type { ReactionKind } from '../game/reactions';

/**
 * Sprechblasen über den Köpfen der Besucher („Hallo? Ist da jemand?“, „Was war das?!“).
 * Folgen ihrer Figur, verschwinden nach kurzer Zeit. Höchstens drei gleichzeitig, damit das
 * Bild ruhig bleibt; jede Figur hat höchstens eine Blase.
 */

const MAX_BUBBLES = 3;
const LIFETIME = 2.4;

interface Bubble {
  visitor: number;
  el: HTMLDivElement;
  age: number;
}

export class SpeechBubbles {
  private bubbles: Bubble[] = [];

  constructor(private readonly layer: HTMLElement) {}

  say(visitor: number, text: string, kind: ReactionKind): void {
    const existing = this.bubbles.findIndex((b) => b.visitor === visitor);
    if (existing >= 0) this.remove(existing);
    while (this.bubbles.length >= MAX_BUBBLES) this.remove(0);
    const el = document.createElement('div');
    el.className = `say say-${kind}`;
    el.textContent = text;
    // Unsichtbar, bis die erste Position gesetzt ist
    el.style.visibility = 'hidden';
    this.layer.appendChild(el);
    this.bubbles.push({ visitor, el, age: 0 });
  }

  /** Einmal pro Bild: Blasen an ihre Figuren heften und alte entfernen. */
  update(dt: number, position: (visitor: number) => { x: number; y: number } | null): void {
    for (let i = this.bubbles.length - 1; i >= 0; i--) {
      const b = this.bubbles[i]!;
      b.age += dt;
      const pos = position(b.visitor);
      if (!pos || b.age > LIFETIME) {
        this.remove(i);
        continue;
      }
      b.el.style.visibility = '';
      b.el.style.transform = `translate(${Math.round(pos.x)}px, ${Math.round(pos.y)}px)`;
      if (b.age > LIFETIME - 0.3) b.el.classList.add('leaving');
    }
  }

  clear(): void {
    while (this.bubbles.length) this.remove(0);
  }

  private remove(index: number): void {
    const [b] = this.bubbles.splice(index, 1);
    b?.el.remove();
  }
}
