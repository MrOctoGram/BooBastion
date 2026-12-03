import { describe, expect, it } from 'vitest';
import { MISSIONS } from '../src/game/content';
import { compactLine, formatDuration, RoundStats } from '../src/game/roundStats';
import { Game } from '../src/game/simulation';
import { DT, mixedPlan } from './helpers';

/** Spielt eine Runde und zeichnet dabei auf, mit simulierter Echtzeit. */
function playRecorded(plan: (g: Game) => void, buildPause = 5) {
  const game = new Game(MISSIONS['herrenhaus-1']!);
  let now = 0;
  const stats = new RoundStats(game, { version: 'test', device: 'maus 800x600@1' }, now);
  while (!stats.isFinished && game.time < 1500) {
    if (game.phase === 'build') {
      // Spieler denkt nach, dann baut er und startet die Welle
      now += buildPause * 1000;
      stats.record(game.drainEvents(), now, 1, 'build');
      plan(game);
      game.startWave();
      stats.record(game.drainEvents(), now, 1, 'build');
    }
    const before = game.phase;
    game.step(DT);
    now += DT * 1000;
    stats.record(game.drainEvents(), now, 1, before);
  }
  return { game, stats, report: stats.report(now) };
}

describe('Rundenauswertung', () => {
  it('ohne Spuk: verloren, nie gebaut, Durchbrüche werden pro Welle gezählt', () => {
    const { report } = playRecorded(() => {});
    expect(report.result).toBe('lost');
    expect(report.firstBuildSeconds).toBeNull();
    expect(report.houseHealth).toBe(0);
    const lost = report.waves.reduce((s, w) => s + w.heartLost, 0);
    expect(lost).toBeGreaterThanOrEqual(report.houseMax);
    expect(report.waves.length).toBe(report.wavesStarted);
    expect(Object.keys(report.waves[0]!.breakthroughs).length).toBeGreaterThan(0);
  });

  it('gemischter Spuk: gewonnen, Bauzeit und erster Bau erfasst', () => {
    const { report } = playRecorded(
      mixedPlan(['bells', 'portrait', 'candles', 'armor', 'organ', 'chandelier']),
    );
    expect(report.result).toBe('won');
    expect(report.wavesStarted).toBe(report.waveCount);
    expect(report.firstBuildSeconds).toBe(5);
    expect(report.buildSeconds).toBe(5 * report.waveCount);
    expect(Object.values(report.built).reduce((a, b) => a + b, 0)).toBeGreaterThan(0);
    expect(report.scares).toBeGreaterThan(0);
    expect(report.maxChain).toBeGreaterThanOrEqual(2);
  });

  it('Verkaufen wird gezählt', () => {
    const game = new Game(MISSIONS['herrenhaus-1']!);
    const stats = new RoundStats(game, { version: 't', device: 'd' }, 0);
    game.build(0, 'bells');
    game.sell(0);
    stats.record(game.drainEvents(), 1000, 1, 'build');
    const r = stats.report(1000);
    expect(r.built).toEqual({ bells: 1 });
    expect(r.sold).toBe(1);
    expect(r.result).toBe('aborted');
  });

  it('Code-Zeile enthält die wichtigsten Werte', () => {
    const { report } = playRecorded(() => {});
    const line = compactLine(report);
    expect(line).toContain('lost');
    expect(line).toContain(`W${report.wavesStarted}/${report.waveCount}`);
    expect(line).toContain('durch:W1:');
  });

  it('formatDuration', () => {
    expect(formatDuration(0)).toBe('0:00');
    expect(formatDuration(187)).toBe('3:07');
  });
});
