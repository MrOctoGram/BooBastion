import { describe, expect, it } from 'vitest';
import { mixedPlan, playMission } from './helpers';

describe('Balancing Herrenhaus Mission 1', () => {
  it('ohne Spuk geht das Haus verloren', () => {
    const game = playMission(() => undefined);
    expect(game.phase).toBe('lost');
  });

  it('nur eine Schreckensart reicht nicht für alle Sterne', () => {
    const game = playMission(mixedPlan(['bells']));
    expect(game.stars()).toBeLessThan(3);
  });

  it('gemischter Spuk gewinnt', () => {
    const game = playMission(mixedPlan(['candles', 'portrait', 'bells', 'chandelier', 'armor']));
    console.info('gemischt:', game.phase, 'Hausfrieden', game.houseHealth, 'Welle', game.wave);
    expect(game.phase).toBe('won');
  });
});
