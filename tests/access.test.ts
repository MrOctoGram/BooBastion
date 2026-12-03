import { describe, expect, it } from 'vitest';
import { SCARE_TYPES } from '../src/game/types';
import { CHOICES, DEFAULTS, SettingsStore } from '../src/settings';
import { ICON_PATHS, PALETTES } from '../src/ui/icons';

/** relative Leuchtdichte nach WCAG */
function luminance(hex: string): number {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const c = parseInt(hex.slice(i, i + 2), 16) / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!;
}

function contrast(a: string, b: string): number {
  const [x, y] = [luminance(a), luminance(b)].sort((p, q) => q - p);
  return (x! + 0.05) / (y! + 0.05);
}

describe('Barrierefreiheit', () => {
  it('jede Schreckensart hat ein eigenes Symbol (Form, nicht nur Farbe)', () => {
    const shapes = SCARE_TYPES.map((t) => ICON_PATHS[t]);
    expect(new Set(shapes).size).toBe(SCARE_TYPES.length);
  });

  it.each(Object.keys(PALETTES))(
    'Palette %s: Farben heben sich vom dunklen Grund ab (WCAG 3:1)',
    (name) => {
      const palette = PALETTES[name as keyof typeof PALETTES];
      for (const t of SCARE_TYPES)
        expect(contrast(palette[t], '#0b090e')).toBeGreaterThanOrEqual(3);
    },
  );

  it('Text hebt sich deutlich vom Grund ab (WCAG AA 4.5:1)', () => {
    expect(contrast('#ece5d8', '#120f15')).toBeGreaterThanOrEqual(4.5);
    expect(contrast('#a69e93', '#120f15')).toBeGreaterThanOrEqual(4.5);
  });

  it('ungültige Auswahlwerte fallen auf den Standard zurück', () => {
    const data = new Map<string, string>([
      [
        'boobastion.settings.v1',
        JSON.stringify({ textSize: 5, palette: 'bunt', motion: 'reduced' }),
      ],
    ]);
    const s = new SettingsStore({ getItem: (k) => data.get(k) ?? null, setItem: () => undefined });
    expect(s.get().textSize).toBe(DEFAULTS.textSize);
    expect(s.get().palette).toBe(DEFAULTS.palette);
    expect(s.get().motion).toBe('reduced');
  });

  it('Standardwerte sind erlaubte Auswahlwerte', () => {
    for (const [k, allowed] of Object.entries(CHOICES))
      expect(allowed as readonly unknown[]).toContain(DEFAULTS[k as keyof typeof DEFAULTS]);
  });
});
