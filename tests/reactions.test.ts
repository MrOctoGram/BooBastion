import { describe, expect, it } from 'vitest';
import { dictionaries } from '../src/i18n';
import { Reactor } from '../src/game/reactions';
import { MISSIONS } from '../src/game/content';
import { Game, type GameEvent } from '../src/game/simulation';
import OCCASIONS from '../src/game/data/occasions.json';
import VISITORS from '../src/game/data/visitors.json';

const hasKey = (k: string) => k in dictionaries.de;

function gameWith(types: string[]): Game {
  const game = new Game(MISSIONS['herrenhaus-1']!);
  game.spawnBurst(types[0]!, types.length);
  for (let i = 0; i < 40 && game.visitors.length < types.length; i++) game.step(1 / 30);
  game.visitors.forEach((v, i) => {
    v.party = 7;
    v.leader = i === 0;
  });
  return game;
}

const scare = (visitor: number, reaction: 0.5 | 1 | 2): GameEvent => ({
  kind: 'scare',
  visitor,
  haunt: 1,
  type: 'creepy',
  amount: 5,
  reaction,
  chain: 1,
  habituated: false,
});

describe('Reaktionen der Besucher', () => {
  it('jeder Anlass hat Begrüßungen, jede Reaktion Texte für alle', () => {
    const r = new Reactor(hasKey, () => 0);
    for (const o of OCCASIONS) expect(r.pickLine('greet', o.id), o.id).not.toBeNull();
    for (const kind of ['yelp', 'shrug', 'awe', 'panic'] as const)
      expect(r.pickLine(kind, 'unbekannt'), kind).not.toBeNull();
  });

  it('eigene Zeilen der Figur kommen vor', () => {
    const r = new Reactor(hasKey, () => 0);
    for (const v of VISITORS) expect(r.pickLine('yelp', v.id)).toMatch(/^say\.yelp\./);
    expect(r.pickLine('yelp', 'kids')).toBe('say.yelp.kids.1');
  });

  it('heftiger Schreck: Aufschrei, Gruppe rückt zusammen', () => {
    const game = gameWith(['kids', 'kids']);
    const r = new Reactor(hasKey, () => 0);
    const [out] = r.process([scare(game.visitors[0]!.id, 2)], game);
    expect(out?.kind).toBe('yelp');
    expect(out?.voice).toBe(true);
    expect(out?.huddle).toBeGreaterThan(0);
    expect(out?.line).not.toBeNull();
  });

  it('Sprechblasen und Stimmen sind begrenzt (kein Durcheinanderreden)', () => {
    const game = gameWith(['kids', 'kids', 'kids']);
    const r = new Reactor(hasKey, () => 0);
    const ids = game.visitors.map((v) => v.id);
    const out = r.process(
      ids.flatMap((id) => [scare(id, 2), scare(id, 2)]),
      game,
    );
    // gleiche Gruppe, gleicher Moment: nur eine Blase
    expect(out.filter((x) => x.line).length).toBe(1);
    // je Besucher höchstens eine Stimme
    expect(out.filter((x) => x.voice).length).toBe(ids.length);
  });

  it('abgebrühte Treffer: nur manchmal ein Kommentar, ohne Zusammenrücken', () => {
    const game = gameWith(['handyman']);
    const never = new Reactor(hasKey, () => 0.99);
    expect(never.process([scare(game.visitors[0]!.id, 0.5)], game)).toEqual([]);
    const always = new Reactor(hasKey, () => 0);
    const [out] = always.process([scare(game.visitors[0]!.id, 0.5)], game);
    expect(out?.kind).toBe('shrug');
    expect(out?.huddle).toBe(0);
  });

  it('jede Zeile gibt es auf Deutsch und Englisch', () => {
    const say = Object.keys(dictionaries.de).filter((k) => k.startsWith('say.'));
    expect(say.length).toBeGreaterThan(30);
    for (const k of say) expect(k in dictionaries.en, k).toBe(true);
  });
});
