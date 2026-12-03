import { Vector3 } from 'three';
import { describe, expect, it } from 'vitest';
import { fitFrustum, IsoCamera, isoDirection } from '../src/engine/isoCamera';

describe('fitFrustum', () => {
  it.each([
    ['Handy quer', 19.5 / 9],
    ['Tablet', 4 / 3],
    ['Monitor', 16 / 9],
    ['Hochformat', 9 / 19.5],
  ])('zeigt den ganzen Bereich: %s', (_name, aspect) => {
    const f = fitFrustum(aspect, 11, 6.5);
    expect(f.right - f.left).toBeGreaterThanOrEqual(11 - 1e-9);
    expect(f.top - f.bottom).toBeGreaterThanOrEqual(6.5 - 1e-9);
    expect((f.right - f.left) / (f.top - f.bottom)).toBeCloseTo(aspect);
  });

  it('übersteht ungültige Seitenverhältnisse', () => {
    const f = fitFrustum(0, 10, 10);
    expect(Number.isFinite(f.left)).toBe(true);
  });
});

describe('IsoCamera', () => {
  it('schaut im 30°-Winkel schräg von oben auf eine Ecke', () => {
    const dir = isoDirection(30, 45);
    expect(dir.length()).toBeCloseTo(1);
    expect(Math.asin(dir.y) * (180 / Math.PI)).toBeCloseTo(30);
    expect(dir.x).toBeCloseTo(dir.z);
  });

  it('bildet das Blickziel auf die Bildschirmmitte ab', () => {
    const iso = new IsoCamera();
    iso.setAspect(16 / 9);
    iso.lookAt(4, 0, 3);
    const p = new Vector3(4, 0, 3).project(iso.camera);
    expect(p.x).toBeCloseTo(0);
    expect(p.y).toBeCloseTo(0);
  });

  it('2:1-Isometrie: eine Bodenkachel ist doppelt so breit wie hoch', () => {
    const iso = new IsoCamera();
    iso.setAspect(1);
    const corners = [
      new Vector3(0, 0, 0),
      new Vector3(1, 0, 0),
      new Vector3(1, 0, 1),
      new Vector3(0, 0, 1),
    ].map((v) => v.project(iso.camera));
    const xs = corners.map((c) => c.x);
    const ys = corners.map((c) => c.y);
    const w = Math.max(...xs) - Math.min(...xs);
    const h = Math.max(...ys) - Math.min(...ys);
    expect(w / h).toBeCloseTo(2, 5);
  });

  it('begrenzt den Zoom', () => {
    const iso = new IsoCamera({ minZoom: 0.5, maxZoom: 2 });
    iso.setZoom(10);
    expect(iso.zoom).toBe(2);
    iso.setZoom(0.01);
    expect(iso.zoom).toBe(0.5);
  });

  it('Verschieben hält den Boden unter dem Finger', () => {
    const iso = new IsoCamera();
    const heightPx = 800;
    iso.setAspect(1);
    iso.lookAt(0, 0, 0);
    const ground = new Vector3(0, 0, 0);
    // Finger zieht 100 px nach rechts und 50 px nach unten
    iso.panByPixels(100, 50, heightPx);
    const p = ground.clone().project(iso.camera);
    // NDC -> Pixel (y nach unten)
    expect((p.x * heightPx) / 2).toBeCloseTo(100, 3);
    expect((-p.y * heightPx) / 2).toBeCloseTo(50, 3);
  });
});
