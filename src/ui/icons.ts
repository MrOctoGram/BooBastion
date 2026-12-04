import type { ScareType } from '../game/types';

/**
 * Symbole als SVG-Pfade (24×24). Dieselben Pfade nutzen HTML (inline SVG) und
 * Three.js (Canvas mit Path2D), damit Farbe UND Form jede Schreckensart kennzeichnen.
 */
export const ICON_PATHS = {
  dark: 'M15.5 2.5a9.5 9.5 0 1 0 6 16.8A8 8 0 0 1 15.5 2.5z',
  loud: 'M3 9h4l5-4v14l-5-4H3zM15 8.5a5 5 0 0 1 0 7l1.4 1.4a7 7 0 0 0 0-9.8zM17.8 5.7a9 9 0 0 1 0 12.6l1.4 1.4a11 11 0 0 0 0-15.4z',
  creepy:
    'M12 5C6.5 5 2.4 9.2 1 12c1.4 2.8 5.5 7 11 7s9.6-4.2 11-7c-1.4-2.8-5.5-7-11-7zm0 11.5a4.5 4.5 0 1 1 0-9 4.5 4.5 0 0 1 0 9zm0-2.3a2.2 2.2 0 1 0 0-4.4 2.2 2.2 0 0 0 0 4.4z',
  shock: 'M13.5 1 4 14h6.5L9 23l10-13.5h-6.6z',
  heart: 'M12 21s-8.5-5.4-8.5-11.2A4.8 4.8 0 0 1 12 7a4.8 4.8 0 0 1 8.5 2.8C20.5 15.6 12 21 12 21z',
  shiver:
    'M12 2C7.6 2 5 5.4 5 9.5V21l2.3-1.8L9.6 21l2.4-1.8 2.4 1.8 2.3-1.8L19 21V9.5C19 5.4 16.4 2 12 2zm-2.5 9a1.5 1.5 0 1 1 0-3 1.5 1.5 0 0 1 0 3zm5 0a1.5 1.5 0 1 1 0-3 1.5 1.5 0 0 1 0 3z',
  energy:
    'M12 2a10 10 0 1 0 10 10h-2.5A7.5 7.5 0 1 1 12 4.5 5 5 0 1 1 7 9.5h2.5A2.5 2.5 0 1 0 12 7z',
  house: 'M12 3 2 11h3v10h5v-6h4v6h5V11h3z',
  pause: 'M6 4h4v16H6zM14 4h4v16h-4z',
  play: 'M7 4v16l13-8z',
  fast: 'M2 5v14l9-7zM12 5v14l9-7z',
  door: 'M5 22V9a7 7 0 0 1 14 0v13h-2V9.2A5 5 0 0 0 7 9.2V22zm4-1V10.5a3 3 0 0 1 6 0V21zm4.2-6.2a.9.9 0 1 0 0 1.8.9.9 0 0 0 0-1.8z',
  lock: 'M7 10V7a5 5 0 0 1 10 0v3h1a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1V11a1 1 0 0 1 1-1zm2 0h6V7a3 3 0 0 0-6 0zm3 4a1.5 1.5 0 0 0-.8 2.8V19h1.6v-2.2A1.5 1.5 0 0 0 12 14z',
  chat: 'M4 3h16a2 2 0 0 1 2 2v11a2 2 0 0 1-2 2h-8l-6 4v-4H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2zm3 5.5a1.5 1.5 0 1 0 0 .01zm5 0a1.5 1.5 0 1 0 0 .01zm5 0a1.5 1.5 0 1 0 0 .01z',
  book: 'M4 3h11a3 3 0 0 1 3 3v15H7a3 3 0 0 1-3-3zm3 15h9v-2H7a1 1 0 0 0 0 2zM8 7v2h7V7zm0 4v2h5v-2z',
} as const;

export type IconName = keyof typeof ICON_PATHS;

/** Farbpaletten der Schreckensarten. Die Form des Symbols unterscheidet sie immer zusätzlich. */
export const PALETTES = {
  normal: { dark: '#9b6cff', loud: '#f0c93c', creepy: '#4fb0ff', shock: '#ff3b4a' },
  // Okabe-Ito-Farben: auch bei Rot-Grün- und Blau-Gelb-Schwäche unterscheidbar
  cvd: { dark: '#cc79a7', loud: '#f0e442', creepy: '#56b4e9', shock: '#d55e00' },
} as const satisfies Record<string, Record<ScareType, string>>;

/** Aktuelle Farben. Wird von `applyPalette` verändert, alle lesen von hier. */
export const SCARE_COLORS: Record<ScareType, string> = { ...PALETTES.normal };

export function applyPalette(name: keyof typeof PALETTES): void {
  Object.assign(SCARE_COLORS, PALETTES[name]);
  const root = document.documentElement.style;
  for (const [type, color] of Object.entries(SCARE_COLORS)) root.setProperty(`--c-${type}`, color);
}

export function iconSvg(name: IconName, color = 'currentColor', size = 18): string {
  return `<svg class="icon" width="${size}" height="${size}" viewBox="0 0 24 24" aria-hidden="true"><path fill="${color}" d="${ICON_PATHS[name]}"/></svg>`;
}

export function drawIcon(
  ctx: CanvasRenderingContext2D,
  name: IconName,
  x: number,
  y: number,
  size: number,
  color: string,
): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(size / 24, size / 24);
  const path = new Path2D(ICON_PATHS[name]);
  ctx.lineWidth = 3;
  ctx.strokeStyle = '#000';
  ctx.lineJoin = 'round';
  ctx.stroke(path);
  ctx.fillStyle = color;
  ctx.fill(path);
  ctx.restore();
}
