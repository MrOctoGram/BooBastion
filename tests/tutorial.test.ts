import { describe, expect, it } from 'vitest';
import { MISSIONS } from '../src/game/content';
import { Game } from '../src/game/simulation';
import { EMPTY_MEMORY, FIRST_HAUNT, Tutorial } from '../src/game/tutorial';
import { DT, mixedPlan } from './helpers';

const newGame = () => new Game(MISSIONS['herrenhaus-1']!);

describe('Einführung', () => {
  it('führt Schritt für Schritt: Platz → Karte → Welle starten', () => {
    const game = newGame();
    const tut = new Tutorial(game, EMPTY_MEMORY);
    const slot = tut.recommendedSlot;
    expect(tut.coach()?.target).toEqual({ kind: 'slot', slot });

    tut.onSheet(slot);
    expect(tut.coach()?.target).toEqual({ kind: 'card', haunt: FIRST_HAUNT });

    // Bauleiste ohne Bauen geschlossen: zurück zum Platz
    tut.onSheet(null);
    expect(tut.coach()?.target?.kind).toBe('slot');

    tut.onSheet(slot);
    game.build(slot, FIRST_HAUNT);
    tut.onSheet(null);
    tut.onEvents(game.drainEvents());
    expect(tut.coach()?.target).toEqual({ kind: 'element', id: 'btn-wave' });

    game.startWave();
    tut.onEvents(game.drainEvents());
    expect(tut.coach()).toBeNull();
    expect(tut.takeMemory()?.guided).toBe(true);
  });

  it('der empfohlene Platz deckt den Weg gut ab und die erste Karte ist bezahlbar', () => {
    const game = newGame();
    const tut = new Tutorial(game, EMPTY_MEMORY);
    expect(game.canBuild(tut.recommendedSlot, FIRST_HAUNT)).toBe(true);
  });

  it('wer schon gespielt hat, wird nicht mehr geführt', () => {
    const tut = new Tutorial(newGame(), { guided: true, seen: [] });
    expect(tut.active).toBe(false);
    expect(tut.coach()).toBeNull();
  });

  it('Hinweise im Moment erscheinen je nur einmal, neue Besucher werden vorgestellt', () => {
    const game = newGame();
    const tut = new Tutorial(game, EMPTY_MEMORY);
    const plan = mixedPlan(['candles', 'portrait', 'bells', 'armor']);
    const tips: string[] = [];
    while (game.phase !== 'won' && game.phase !== 'lost' && game.time < 1500) {
      if (game.phase === 'build') {
        plan(game);
        game.startWave();
      }
      game.step(DT);
      tut.onEvents(game.drainEvents());
      for (let t = tut.nextTip(); t; t = tut.nextTip())
        tips.push(t.text + (t.params?.visitor ? `:${t.params.visitor}` : ''));
    }
    expect(new Set(tips).size).toBe(tips.length);
    expect(tips).toContain('tut.fear');
    expect(tips).toContain('tut.chain');
    expect(tips).toContain('tut.newVisitor:agent');
    expect(tips).toContain('tut.newVisitor:handyman');
    // den ersten Typ stellt die Führung selbst vor
    expect(tips).not.toContain('tut.newVisitor:kids');

    // Zweite Runde mit gespeichertem Stand: keine Wiederholungen
    const memory = tut.takeMemory()!;
    const again = new Tutorial(newGame(), memory);
    expect(again.active).toBe(false);
    again.onEvents([{ kind: 'waveEnd', wave: 0, bonus: 0 }]);
    expect(again.nextTip()).toBeNull();
  });

  it('Hinweise lassen sich abschalten', () => {
    const tut = new Tutorial(newGame(), EMPTY_MEMORY, false);
    expect(tut.active).toBe(false);
    tut.onEvents([{ kind: 'heart', visitor: 1, visitorType: 'kids', cost: 1 }]);
    expect(tut.nextTip()).toBeNull();
  });
});
