import { describe, expect, it } from 'vitest';
import { MAPS, MISSIONS } from '../src/game/content';
import {
  canClose,
  distToAnyRoute,
  distToSegment,
  doorInfos,
  doorSwingArea,
  findRoute,
  possibleSegments,
  roomAt,
  routeLength,
} from '../src/game/navigation';
import { Game } from '../src/game/simulation';
import { DT } from './helpers';

const map = MAPS.herrenhaus!;
const doorIndex = (id: string) => map.doors.findIndex((d) => d.id === id);
const allOpen = () => map.doors.map(() => true);

/** Alle Tür-Stellungen, bei denen noch ein Weg offen ist, mit Weglänge. */
function allLayouts(): { open: boolean[]; length: number }[] {
  const free = map.doors.map((d, i) => (d.fixed ? -1 : i)).filter((i) => i >= 0);
  const out: { open: boolean[]; length: number }[] = [];
  for (let mask = 0; mask < 1 << free.length; mask++) {
    const open = allOpen();
    free.forEach((door, bit) => (open[door] = (mask & (1 << bit)) === 0));
    const route = findRoute(map, open);
    if (route) out.push({ open, length: routeLength(route) });
  }
  return out;
}

describe('Grundriss wie ein echtes Haus', () => {
  it('jede Tür verbindet zwei Räume, nur die Haustür führt nach draußen', () => {
    for (const d of doorInfos(map)) {
      const outside = d.rooms.filter((r) => r === undefined).length;
      if (d.def.id === 'front') {
        expect(outside).toBe(1);
        expect(d.def.fixed).toBe(true);
        expect(d.rooms.some((r) => r?.kind === 'hall')).toBe(true);
      } else {
        expect(outside, d.def.id).toBe(0);
        expect(d.rooms[0]).not.toBe(d.rooms[1]);
      }
    }
  });

  it('jeder Raum ist erreichbar und die Küche liegt neben dem Speisesaal', () => {
    const linked = new Set(doorInfos(map).flatMap((d) => d.rooms.map((r) => r?.id)));
    for (const room of map.rooms) expect(linked.has(room.id), room.id).toBe(true);
    const pair = doorInfos(map).find((d) => {
      const kinds = d.rooms.map((r) => r?.kind).sort();
      return kinds[0] === 'dining' && kinds[1] === 'kitchen';
    });
    expect(pair).toBeDefined();
  });

  it('Räume überlappen nicht, der Spiegel hängt in der Ahnengalerie', () => {
    for (const a of map.rooms)
      for (const b of map.rooms) {
        if (a === b) continue;
        const overlap = a.x < b.x + b.w && b.x < a.x + a.w && a.z < b.z + b.d && b.z < a.z + a.d;
        expect(overlap, `${a.id}/${b.id}`).toBe(false);
      }
    expect(roomAt(map, map.goal.x, map.goal.z)?.kind).toBe('gallery');
  });

  it('es gibt mehrere wirklich verschiedene Wege zum Spiegel', () => {
    const lengths = new Set(allLayouts().map((l) => Math.round(l.length)));
    expect(lengths.size).toBeGreaterThanOrEqual(4);
    const min = Math.min(...lengths);
    const max = Math.max(...lengths);
    // Wer die Türen geschickt stellt, verlängert den Weg deutlich
    expect(max).toBeGreaterThan(min * 1.5);
  });
});

describe('Wege', () => {
  it('der Weg beginnt draußen vor der Haustür und endet am Spiegel', () => {
    const route = findRoute(map, allOpen())!;
    expect(route[0]).toEqual(map.start);
    expect(route[route.length - 1]).toEqual(map.goal);
  });

  it('jedes Wegstück liegt in einem Raum oder geht gerade durch eine offene Tür', () => {
    for (const { open } of allLayouts().slice(0, 120)) {
      const route = findRoute(map, open)!;
      for (let i = 1; i < route.length; i++) {
        const a = route[i - 1]!;
        const b = route[i]!;
        const mid = { x: (a.x + b.x) / 2, z: (a.z + b.z) / 2 };
        const door = map.doors.findIndex((d) => Math.hypot(d.x - mid.x, d.z - mid.z) < 0.05);
        if (door >= 0) {
          expect(open[door] || map.doors[door]!.fixed).toBe(true);
          continue;
        }
        if (i === 1) continue; // vor der Haustür
        const ra = roomAt(map, a.x, a.z);
        expect(ra, JSON.stringify(a)).toBeDefined();
        // beide Enden im selben Raum: Wände werden nie durchquert
        const rb = map.rooms.filter(
          (r) => b.x >= r.x && b.x <= r.x + r.w && b.z >= r.z && b.z <= r.z + r.d,
        );
        expect(rb).toContain(ra);
      }
    }
  });

  it('jeder gelaufene Weg besteht nur aus Stücken, die Möbel und Bauplätze freihalten', () => {
    const segs = possibleSegments(map);
    for (const { open } of allLayouts().slice(0, 120)) {
      const route = findRoute(map, open)!;
      for (let i = 1; i < route.length; i++) {
        const a = route[i - 1]!;
        const b = route[i]!;
        for (let t = 0; t <= 1; t += 0.1) {
          const p = { x: a.x + (b.x - a.x) * t, z: a.z + (b.z - a.z) * t };
          const d = Math.min(...segs.map(([s0, s1]) => distToSegment(p, s0, s1)));
          expect(d).toBeLessThan(1e-6);
        }
      }
    }
  });

  it('der letzte offene Weg lässt sich nicht verschließen', () => {
    const open = allOpen();
    // Galerie hat zwei Türen: eine zu geht, die zweite nicht mehr
    expect(canClose(map, open, doorIndex('library-gallery'))).toBe(true);
    open[doorIndex('library-gallery')] = false;
    expect(canClose(map, open, doorIndex('corridor-gallery'))).toBe(false);
    expect(canClose(map, open, doorIndex('front'))).toBe(false);
  });
});

describe('Türen im Spiel', () => {
  const newGame = () => new Game(MISSIONS['herrenhaus-1']!, { seed: 1 });

  it('Tür schließen verlängert den Weg und meldet die neue Länge', () => {
    const game = newGame();
    const before = game.path.length;
    expect(game.toggleDoor(doorIndex('corridor-library'))).toBe(true);
    const e = game.drainEvents().find((x) => x.kind === 'door');
    expect(e).toMatchObject({ kind: 'door', open: false });
    expect(game.path.length).toBeGreaterThanOrEqual(before);
    if (e?.kind === 'door') expect(e.delta).toBeCloseTo(game.path.length - before);
    // wieder auf: alter Weg
    game.toggleDoor(doorIndex('corridor-library'));
    expect(game.path.length).toBeCloseTo(before);
  });

  it('verweigert das Schließen des letzten Wegs mit Grund', () => {
    const game = newGame();
    game.toggleDoor(doorIndex('library-gallery'));
    game.drainEvents();
    expect(game.toggleDoor(doorIndex('corridor-gallery'))).toBe(false);
    expect(game.drainEvents()).toContainEqual({
      kind: 'doorDenied',
      door: doorIndex('corridor-gallery'),
      reason: 'lastWay',
    });
    expect(game.doorsOpen[doorIndex('corridor-gallery')]).toBe(true);
  });

  it('nachts bleiben die Türen, wie sie sind', () => {
    const game = newGame();
    game.startWave();
    expect(game.toggleDoor(doorIndex('hall-salon'))).toBe(false);
    expect(game.doorBlocked(doorIndex('hall-salon'))).toBe('night');
  });

  it('wer schon im Haus ist, behält seinen Weg, auch wenn danach Türen umgestellt werden', () => {
    const game = newGame();
    game.startWave();
    for (let i = 0; i < 60; i++) game.step(DT);
    const v = game.visitors[0]!;
    const own = v.path;
    // Stunde vorbei (Besucher flieht noch), dann Tür umstellen
    v.courage = 0;
    v.state = 'fleeing';
    game.phase = 'build';
    game.toggleDoor(doorIndex('hall-corridor'));
    expect(game.path).not.toBe(own);
    expect(v.path).toBe(own);
    const x = v.x;
    game.step(DT);
    expect(Math.abs(v.x - x)).toBeLessThan(0.5);
  });

  it('Bauplätze liegen frei: weg von allen Wegen, Türen und Türflügeln', () => {
    for (const [i, s] of map.slots.entries()) {
      expect(distToAnyRoute(map, s), `Platz ${i}`).toBeGreaterThanOrEqual(1.05);
      for (const d of doorInfos(map)) {
        expect(Math.hypot(d.x - s.x, d.z - s.z), `Platz ${i}`).toBeGreaterThanOrEqual(1.2);
        const a = doorSwingArea(d);
        const cx = Math.max(a.x0, Math.min(s.x, a.x1));
        const cz = Math.max(a.z0, Math.min(s.z, a.z1));
        expect(Math.hypot(s.x - cx, s.z - cz), `Platz ${i}`).toBeGreaterThanOrEqual(0.55);
      }
      for (const [j, o] of map.slots.entries())
        if (i !== j) expect(Math.hypot(o.x - s.x, o.z - s.z)).toBeGreaterThanOrEqual(1.5);
    }
  });

  it('jeder Raum hat mindestens zwei Bauplätze', () => {
    for (const room of map.rooms) {
      const n = map.slots.filter((s) => roomAt(map, s.x, s.z) === room).length;
      expect(n, room.id).toBeGreaterThanOrEqual(2);
    }
  });

  it('wer die Besucher an seinem Spuk vorbeiführt, schützt den Spiegel besser', () => {
    // Spuk in Küche und Speisesaal: dort führt der kürzeste Weg nicht entlang
    const slotIn = (room: string) =>
      map.slots.map((s, i) => (roomAt(map, s.x, s.z)?.id === room ? i : -1)).filter((i) => i >= 0);
    const [k1, k2] = slotIn('kitchen');
    const [d1, d2] = slotIn('dining');
    const play = (lure: boolean) => {
      const game = newGame();
      if (lure) {
        // Halle → Speisesaal → Küche → Flur → Galerie
        game.toggleDoor(doorIndex('kitchen-dining'));
        game.toggleDoor(doorIndex('hall-corridor'));
        game.toggleDoor(doorIndex('hall-salon'));
      }
      const plan: [number, string][] = [
        [k1!, 'crockery'],
        [d1!, 'candles'],
        [k2!, 'bells'],
        [d2!, 'chandelier'],
      ];
      while (game.phase !== 'won' && game.phase !== 'lost' && game.time < 1200) {
        if (game.phase === 'build') {
          for (const [slot, id] of plan) if (!game.haunts[slot]) game.build(slot, id);
          game.startWave();
        }
        game.step(DT);
      }
      return game;
    };
    const plain = play(false);
    const lured = play(true);
    expect(lured.path.length).toBeGreaterThan(plain.path.length);
    console.info(
      'Spuk abseits vom Weg:',
      plain.phase,
      plain.houseHealth,
      '· Weg hindurch:',
      lured.phase,
      lured.houseHealth,
    );
    expect(lured.phase).toBe('won');
    expect(lured.houseHealth).toBeGreaterThan(plain.houseHealth + 5);
  });
});
