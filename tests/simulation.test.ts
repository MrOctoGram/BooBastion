import { describe, expect, it } from 'vitest';
import { HAUNTS, MAPS, MISSIONS, OCCASIONS, VISITORS } from '../src/game/content';
import { Game, RULES, type Haunt, type Visitor } from '../src/game/simulation';
import { SCARE_TYPES } from '../src/game/types';
import { DT } from './helpers';

function setup(visitorId: string) {
  const game = new Game(MISSIONS['herrenhaus-1']!);
  game.spawnBurst(visitorId, 1);
  game.step(DT);
  const v = game.visitors[0]!;
  const haunt = (id: string, slot = 0): Haunt => {
    game.shivers = 10_000;
    return game.build(slot, id)!;
  };
  return { game, v, haunt };
}

describe('Spieldaten', () => {
  it('jeder Besucher reagiert auf jede Schreckensart', () => {
    for (const v of VISITORS) {
      for (const t of SCARE_TYPES) expect([2, 1, 0.5, 'lure']).toContain(v.reactions[t]);
    }
  });
  it('jede Schreckensart hat mindestens ein Spukwesen', () => {
    for (const t of SCARE_TYPES) expect(HAUNTS.some((h) => h.type === t)).toBe(true);
  });
  it('Missionen nennen nur bekannte Besucher und Karten', () => {
    for (const m of Object.values(MISSIONS)) {
      expect(MAPS[m.map]).toBeDefined();
      for (const w of m.waves)
        for (const visit of w.visits) {
          expect(OCCASIONS.map((o) => o.id)).toContain(visit.occasion);
          for (const g of visit.members) expect(VISITORS.map((v) => v.id)).toContain(g.visitor);
        }
    }
  });
  it('mindestens ein Besucher pro Mission hat eine Vorliebe (Köder)', () => {
    const game = new Game(MISSIONS['herrenhaus-1']!);
    const types = game.visitorTypesInMission().map((id) => VISITORS.find((v) => v.id === id)!);
    expect(types.some((v) => Object.values(v.reactions).includes('lure'))).toBe(true);
  });
});

describe('Schrecken', () => {
  it('×2 bei Angst, ×½ bei abgebrüht', () => {
    const { game, v, haunt } = setup('agent'); // creepy ×2, loud ×½
    const portrait = haunt('portrait', 0);
    game.scare(v, portrait);
    expect(v.def.courage - v.courage).toBeCloseTo(portrait.def.damage * portrait.power * 2);

    const s2 = setup('agent');
    const bells = s2.haunt('bells', 0);
    s2.game.scare(s2.v, bells);
    expect(s2.v.def.courage - s2.v.courage).toBeCloseTo(bells.def.damage * bells.power * 0.5);
  });

  it('Gewöhnung: derselbe Schrecken wirkt jedes Mal 15 % schwächer, höchstens 45 %', () => {
    const { game, v, haunt } = setup('handyman');
    const h = haunt('portrait');
    const hits: number[] = [];
    for (let i = 0; i < 6; i++) {
      const before = v.courage;
      game.scare(v, h);
      hits.push(before - v.courage);
    }
    const base = h.def.damage * h.power;
    expect(hits[0]).toBeCloseTo(base);
    expect(hits[1]).toBeCloseTo(base * 0.85);
    expect(hits[3]).toBeCloseTo(base * (1 - RULES.habituationMax));
    expect(hits[5]).toBeCloseTo(base * (1 - RULES.habituationMax));
  });

  it('Gewöhnung verschwindet nach 6 Sekunden Pause', () => {
    const { game, v, haunt } = setup('handyman');
    const h = haunt('portrait');
    game.scare(v, h);
    game.time += RULES.habituationReset + 0.1;
    const before = v.courage;
    game.scare(v, h);
    expect(before - v.courage).toBeCloseTo(h.def.damage * h.power);
  });

  it('Schauerkette: zwei verschiedene Arten in 3 s geben ×1,5 und Spukenergie', () => {
    const { game, v, haunt } = setup('handyman');
    const portrait = haunt('portrait', 0);
    const armor = haunt('armor', 1);
    game.scare(v, portrait);
    const before = v.courage;
    game.scare(v, armor);
    expect(before - v.courage).toBeCloseTo(armor.def.damage * armor.power * 2 * 1.5); // Schock ×2, Kette ×1,5
    expect(game.energy).toBeGreaterThan(0);
  });

  it('keine Kette, wenn mehr als 3 s dazwischen liegen', () => {
    const { game, v, haunt } = setup('handyman');
    game.scare(v, haunt('portrait', 0));
    game.time += RULES.chainWindow + 0.1;
    const armor = haunt('armor', 1);
    const before = v.courage;
    game.scare(v, armor);
    expect(before - v.courage).toBeCloseTo(armor.def.damage * armor.power * 2);
  });

  it('Köder: immun, aber beim ersten Kontakt 3 s fasziniert', () => {
    const { game, v, haunt } = setup('kids'); // Schock = Vorliebe
    const chandelier = haunt('chandelier');
    game.scare(v, chandelier);
    expect(v.courage).toBe(v.def.courage);
    expect(v.state).toBe('fascinated');
    const dist = v.dist;
    for (let t = 0; t < 2.5; t += DT) game.step(DT);
    expect(v.dist).toBe(dist);
    for (let t = 0; t < 1; t += DT) game.step(DT);
    expect(v.state).toBe('walking');
    // zweiter Kontakt mit demselben Spukwesen: keine neue Faszination
    game.scare(v, chandelier);
    expect(v.state).toBe('walking');
  });

  it('Flucht bei Mut 0 bringt Schauder', () => {
    const { game, v, haunt } = setup('kids');
    const portrait = haunt('portrait');
    const shivers = game.shivers;
    while (v.state !== 'fleeing') game.scare(v, portrait);
    expect(game.shivers).toBeGreaterThan(shivers);
    expect(v.courage).toBe(0);
  });

  it('Verlangsamung durch Dunkel', () => {
    const { game, v, haunt } = setup('agent');
    game.scare(v, haunt('candles'));
    const d0 = v.dist;
    game.step(1 / 2);
    expect(v.dist - d0).toBeCloseTo(v.def.speed * 0.5 * (1 - 0.35), 1);
  });
});

describe('Spuk passt zum Raum', () => {
  it('jedes Spukwesen passt in mindestens einen Raum, jeder Raum hat mindestens zwei passende', () => {
    const kinds = MAPS.herrenhaus!.rooms.map((r) => r.kind);
    for (const h of HAUNTS) expect(h.rooms.some((r) => kinds.includes(r))).toBe(true);
    for (const k of kinds)
      expect(HAUNTS.filter((h) => h.rooms.includes(k)).length).toBeGreaterThanOrEqual(2);
  });

  it('im passenden Raum stärker, im fremden schwächer', () => {
    const game = new Game(MISSIONS['herrenhaus-1']!);
    game.shivers = 10_000;
    const kitchen = game.map.slots.findIndex((_, i) => game.roomOf(i)?.kind === 'kitchen');
    const salon = game.map.slots.findIndex((_, i) => game.roomOf(i)?.kind === 'salon');
    const home = game.build(kitchen, 'crockery')!;
    const away = game.build(salon, 'crockery')!;
    expect(home.fits).toBe(true);
    expect(away.fits).toBe(false);
    game.spawnBurst('handyman', 2);
    for (let t = 0; t < 0.2; t += DT) game.step(DT);
    const [a, b] = game.visitors;
    // Spukwesen sollen hier nicht von selbst auslösen
    home.readyAt = away.readyAt = 1e9;
    game.scare(a!, home);
    game.scare(b!, away);
    const dmg = (v: typeof a) => v!.def.courage - v!.courage;
    expect(dmg(a)).toBeCloseTo(home.def.damage * 2 * RULES.roomFit);
    expect(dmg(b)).toBeCloseTo(home.def.damage * 2 * RULES.roomMisfit);
  });
});

describe('Zielwahl', () => {
  it('Einzelziel-Spuk nimmt zuerst, wer Angst vor seiner Art hat', () => {
    const game = new Game(MISSIONS['herrenhaus-1']!);
    game.shivers = 1000;
    const slot = 1; // Eingangshalle
    game.build(slot, 'portrait');
    game.spawnBurst('handyman', 1); // Unheimlich ×1
    game.step(DT);
    game.spawnBurst('agent', 1); // Unheimlich ×2
    let firstTarget: Visitor | undefined;
    for (let t = 0; t < 20 && !firstTarget; t += DT) {
      game.step(DT);
      const fire = game.drainEvents().find((e) => e.kind === 'fire');
      if (fire && fire.kind === 'fire' && game.visitors.length === 2) {
        firstTarget = game.visitors.find((v) => v.id === fire.targets[0]);
      }
    }
    expect(firstTarget?.def.id).toBe('agent');
  });
});

describe('Wellen', () => {
  it('Besucher am Herz kosten Hausfrieden', () => {
    const game = new Game(MISSIONS['herrenhaus-1']!);
    game.startWave();
    for (let t = 0; t < 60; t += DT) game.step(DT);
    expect(game.houseHealth).toBe(20 - 4);
  });

  it('nach einer Welle gibt es Bonus und die nächste kann starten', () => {
    const game = new Game(MISSIONS['herrenhaus-1']!);
    game.startWave();
    for (let t = 0; t < 60 && game.phase === 'wave'; t += DT) game.step(DT);
    expect(game.phase).toBe('build');
    expect(game.wave).toBe(1);
    expect(game.shivers).toBe(150 + 25);
    expect(game.startWave()).toBe(true);
  });

  it('Abbauen erstattet 70 %', () => {
    const game = new Game(MISSIONS['herrenhaus-1']!);
    game.build(0, 'bells');
    expect(game.shivers).toBe(110);
    game.sell(0);
    expect(game.shivers).toBe(110 + 28);
    expect(game.haunts[0]).toBeNull();
  });
});

describe('Besuchsgruppen', () => {
  /** Mission mit genau einem Besuch, um Gruppen gezielt zu prüfen */
  function visitGame(occasion: string, members: [string, number][]) {
    const base = MISSIONS['herrenhaus-1']!;
    const game = new Game({
      ...base,
      waves: [
        {
          time: '20:00',
          visits: [
            {
              occasion,
              delay: 0,
              members: members.map(([visitor, count]) => ({ visitor, count })),
            },
          ],
        },
        base.waves[1]!,
      ],
    });
    game.startWave();
    return game;
  }
  const run = (game: Game, seconds: number) => {
    for (let t = 0; t < seconds; t += DT) game.step(DT);
  };

  it('eine Gruppe klopft einmal und kommt dicht hintereinander herein', () => {
    const game = visitGame('viewing', [
      ['agent', 1],
      ['couple', 2],
    ]);
    run(game, 3);
    const events = game.drainEvents();
    expect(events.filter((e) => e.kind === 'knock')).toHaveLength(1);
    expect(game.visitors).toHaveLength(3);
    expect(new Set(game.visitors.map((v) => v.party)).size).toBe(1);
    expect(game.visitors.filter((v) => v.leader).map((v) => v.def.id)).toEqual(['agent']);
  });

  it('Gruppen gehen im Schritt des Langsamsten', () => {
    const game = visitGame('crew', [
      ['kids', 1],
      ['handyman', 1],
    ]);
    run(game, 4);
    const [kid, man] = game.visitors;
    // Kinder wären doppelt so schnell, bleiben aber beim Handwerker
    expect(kid!.dist - man!.dist).toBeLessThan(2.5);
  });

  it('Panik steckt an: flieht ein Kind, verlieren die anderen Mut', () => {
    const game = visitGame('dare', [['kids', 3]]);
    run(game, 2);
    const [first, second, third] = game.visitors;
    first!.courage = 0.1;
    game.scare(first!, { id: 99, def: HAUNTS[0]!, slot: 0, readyAt: 0, fits: true, power: 1 });
    expect(first!.state).toBe('fleeing');
    const share = 1 - 0.35;
    expect(second!.courage).toBeCloseTo(second!.def.courage * share);
    expect(third!.courage).toBeCloseTo(third!.def.courage * share);
    expect(game.drainEvents().filter((e) => e.kind === 'panic')).toHaveLength(2);
  });

  it('Panik kann mitreißen: wer schon wenig Mut hat, flieht mit', () => {
    const game = visitGame('dare', [['kids', 2]]);
    run(game, 2);
    const [first, second] = game.visitors;
    second!.courage = 3;
    first!.courage = 0.1;
    game.scare(first!, { id: 99, def: HAUNTS[0]!, slot: 0, readyAt: 0, fits: true, power: 1 });
    expect(second!.state).toBe('fleeing');
    const flees = game.drainEvents().filter((e) => e.kind === 'flee');
    expect(flees.map((e) => e.kind === 'flee' && e.panic)).toEqual([false, true]);
  });

  it('ohne Maklerin laufen die Kaufinteressenten ratlos und langsamer', () => {
    const game = visitGame('viewing', [
      ['agent', 1],
      ['couple', 1],
    ]);
    run(game, 3);
    const [agent, couple] = game.visitors;
    agent!.courage = 0.1;
    game.scare(agent!, { id: 99, def: HAUNTS[0]!, slot: 0, readyAt: 0, fits: true, power: 1 });
    const before = couple!.dist;
    run(game, 1);
    expect(couple!.dist - before).toBeCloseTo(couple!.def.speed * (1 - 0.45), 1);
  });
});
