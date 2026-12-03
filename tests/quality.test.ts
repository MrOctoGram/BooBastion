import { describe, expect, it } from 'vitest';
import { FrameMeter, PERF, QualityGovernor } from '../src/engine/quality';

const run = (g: QualityGovernor, fps: number, seconds: number) => {
  let changed = 0;
  for (let t = 0; t < seconds; t += 1 / fps) if (g.update(1 / fps)) changed++;
  return changed;
};

describe('Leistung zur Laufzeit', () => {
  it('Bildrate, schlechteste Sekunde und 95-%-Wert', () => {
    const m = new FrameMeter();
    for (let i = 0; i < 120; i++) m.add(1 / 60);
    for (let i = 0; i < 32; i++) m.add(1 / 30);
    expect(Math.round(m.worstSecondFps)).toBe(30);
    expect(m.avgFps).toBeGreaterThan(45);
    expect(m.p95Ms).toBeCloseTo(33.3, 0);
    m.add(5); // Sprung aus dem Hintergrund wird ignoriert
    expect(m.avgFps).toBeGreaterThan(45);
  });

  it('flüssiges Gerät bleibt auf voller Qualität', () => {
    const g = new QualityGovernor(3);
    run(g, 60, 30);
    expect(g.level).toBe(0);
    expect(g.pixelRatio).toBe(2);
  });

  it('langsames Gerät senkt stufenweise bis zur Untergrenze', () => {
    const g = new QualityGovernor(3);
    run(g, 30, 30);
    expect(g.level).toBe(PERF.pixelRatios.length - 1);
    expect(g.pixelRatio).toBe(1);
    expect(g.worstLevel).toBe(g.level);
  });

  it('erholt sich erst nach längerer Zeit mit Luft (keine Flackerei)', () => {
    const g = new QualityGovernor(2);
    run(g, 30, PERF.downAfter + 0.1);
    expect(g.level).toBe(1);
    run(g, 60, PERF.upAfter / 2);
    expect(g.level).toBe(1);
    run(g, 60, PERF.upAfter + PERF.downAfter);
    expect(g.level).toBe(0);
  });

  it('bei Pixeldichte 1 gibt es nichts zu senken', () => {
    const g = new QualityGovernor(1);
    expect(run(g, 20, 20)).toBe(0);
    expect(g.pixelRatio).toBe(1);
  });
});
