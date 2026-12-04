import type { Settings } from '../settings';
import { applyPalette } from './icons';

/**
 * Barrierefreiheit: setzt Textgröße, Bewegung und Farben auf der Seite um.
 * Leitlinien: docs/ux/barrierefreiheit.md
 */

const systemReduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Soll Bewegung reduziert werden? „System“ folgt der Einstellung des Geräts. */
export function reducedMotion(s: Settings): boolean {
  return s.motion === 'reduced' || (s.motion === 'auto' && systemReduced());
}

export function applyAccess(s: Settings): void {
  const root = document.documentElement;
  root.style.setProperty('--text-scale', String(s.textSize));
  root.dataset.motion = reducedMotion(s) ? 'reduced' : 'full';
  applyPalette(s.palette);
}
