import { describe, expect, it } from 'vitest';
import { CRACKS, crackCount, mirrorSvg } from '../src/ui/mirror';
import { VisitorCamera } from '../src/engine/viewCamera';
import { IsoCamera } from '../src/engine/isoCamera';

describe('Spiegel der Gräfin', () => {
  it('heil ohne Risse, zersprungen mit allen, dazwischen wachsend', () => {
    expect(crackCount(0)).toBe(0);
    expect(crackCount(0.05)).toBeGreaterThanOrEqual(1);
    expect(crackCount(1)).toBe(CRACKS.length);
    let last = 0;
    for (let d = 0; d <= 1; d += 0.05) {
      expect(crackCount(d)).toBeGreaterThanOrEqual(last);
      last = crackCount(d);
    }
  });
  it('hat genug Risse, damit jeder Treffer sichtbar ist', () => {
    // Mission 1: 20 Hausfrieden, Besucher kosten 1 bis 3
    expect(CRACKS.length).toBeGreaterThanOrEqual(20);
  });
  it('erzeugt gültiges SVG', () => {
    expect(mirrorSvg(0.5)).toContain('<svg');
  });
});

describe('Blickwinkel', () => {
  it('Iso-Ansicht erlaubt Bauen, Besucherblick nicht', () => {
    expect(new IsoCamera().interactive).toBe(true);
    expect(new VisitorCamera(() => null).interactive).toBe(false);
  });
  it('Besucherblick steht auf Augenhöhe und schaut in Laufrichtung', () => {
    const cam = new VisitorCamera(() => ({ x: 5, z: 5, dx: 1, dz: 0, eye: 1.5 }));
    cam.update(1 / 30);
    expect(cam.camera.position.x).toBeCloseTo(5);
    expect(cam.camera.position.y).toBeCloseTo(1.5, 1);
    const dir = cam.camera.getWorldDirection(cam.camera.position.clone());
    expect(dir.x).toBeGreaterThan(0.9);
  });
});
