import { describe, expect, it } from 'vitest';
import { blindPlan, mixedPlan, playMission, roomAwarePlan } from './helpers';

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

  it('wer auf die Räume achtet, kommt mit wenig Spuk deutlich besser durch', () => {
    const order = ['candles', 'portrait', 'bells', 'chandelier', 'armor', 'crockery', 'organ'];
    const blind = playMission(blindPlan(order, 3));
    const smart = playMission(roomAwarePlan(order, 3));
    console.info('3 Spukwesen: Raum egal', blind.houseHealth, '· passend', smart.houseHealth);
    expect(smart.phase).toBe('won');
    expect(smart.houseHealth).toBeGreaterThan(blind.houseHealth + 5);
  });

  it('auch nur passend gestellt reicht eine einzige Schreckensart nicht', () => {
    const game = playMission(roomAwarePlan(['bells']));
    expect(game.stars()).toBeLessThan(3);
  });
});
