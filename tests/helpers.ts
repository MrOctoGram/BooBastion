import { HAUNTS, MISSIONS } from '../src/game/content';
import { Game } from '../src/game/simulation';
import { recommendSlot } from '../src/game/tutorial';

export const DT = 1 / 30;

/** Spielt eine Mission ohne Bildschirm durch. `plan` wird vor jeder Welle aufgerufen. */
export function playMission(plan: (game: Game) => void, maxSeconds = 1200): Game {
  const game = new Game(MISSIONS['herrenhaus-1']!);
  while (game.phase !== 'won' && game.phase !== 'lost' && game.time < maxSeconds) {
    if (game.phase === 'build') {
      plan(game);
      game.startWave();
    }
    game.step(DT);
  }
  return game;
}

/**
 * Einfache, aber sinnvolle Strategie: Abwechselnd verschiedene Schreckensarten bauen,
 * jeweils auf den freien Platz, an dem der Weg am längsten in Reichweite ist.
 */
export function mixedPlan(order: string[]): (game: Game) => void {
  let next = 0;
  return (game) => {
    for (;;) {
      const id = order[next % order.length]!;
      const def = HAUNTS.find((h) => h.id === id)!;
      if (game.shivers < def.cost) return;
      const slot = bestFreeSlot(game, def.range);
      if (slot < 0) return;
      game.build(slot, id);
      next++;
    }
  };
}

export function bestFreeSlot(game: Game, range: number): number {
  let best = -1;
  let bestCoverage = -1;
  game.map.slots.forEach((s, i) => {
    if (game.haunts[i]) return;
    let coverage = 0;
    for (let d = 0; d < game.path.length; d += 0.25) {
      const p = game.path.at(d);
      if ((p.x - s.x) ** 2 + (p.z - s.z) ** 2 <= range * range) coverage++;
    }
    if (coverage > bestCoverage) {
      bestCoverage = coverage;
      best = i;
    }
  });
  return best;
}

/**
 * Wie `mixedPlan`, achtet aber auf die Räume: Ein Spukwesen kommt dorthin, wo es viel vom
 * Laufweg abdeckt *und* zum Raum passt. `max` begrenzt die Zahl der Spukwesen.
 */
export function roomAwarePlan(order: string[], max = Infinity): (game: Game) => void {
  let next = 0;
  return (game) => {
    for (;;) {
      if (game.haunts.filter(Boolean).length >= max) return;
      const id = order[next % order.length]!;
      const def = HAUNTS.find((h) => h.id === id)!;
      if (game.shivers < def.cost) return;
      const slot = recommendSlot(game, id);
      if (game.haunts[slot]) return;
      game.build(slot, id);
      next++;
    }
  };
}

/** Wie `mixedPlan`, aber höchstens `max` Spukwesen (Raum egal). */
export function blindPlan(order: string[], max: number): (game: Game) => void {
  let next = 0;
  return (game) => {
    for (;;) {
      if (game.haunts.filter(Boolean).length >= max) return;
      const id = order[next % order.length]!;
      const def = HAUNTS.find((h) => h.id === id)!;
      if (game.shivers < def.cost) return;
      const slot = bestFreeSlot(game, def.range);
      if (slot < 0) return;
      game.build(slot, id);
      next++;
    }
  };
}
