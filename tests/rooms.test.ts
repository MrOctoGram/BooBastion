import { describe, expect, it } from 'vitest';
import { MAPS } from '../src/game/content';
import {
  distToPath,
  footprint,
  furnish,
  isClear,
  PATH_CLEARANCE,
  ROOM_KINDS,
  roomAt,
  wallRuns,
} from '../src/game/rooms';

const map = MAPS.herrenhaus!;

describe('Individuelle Räume', () => {
  it('jeder Raum der Karte hat einen bekannten Raumtyp', () => {
    for (const room of map.rooms) expect(ROOM_KINDS.map((k) => k.id)).toContain(room.kind);
  });

  it('jeder Bauplatz liegt in genau einem Raum', () => {
    for (const s of map.slots) expect(roomAt(map, s.x, s.z)).toBeDefined();
  });

  it('gleiche Nacht-Zahl ergibt dasselbe Haus, andere Zahlen ein anderes', () => {
    expect(furnish(map, 42)).toEqual(furnish(map, 42));
    const looks = new Set<string>();
    for (let seed = 1; seed <= 20; seed++)
      looks.add(
        JSON.stringify(
          furnish(map, seed).map((l) => [l.wallpaper, l.furniture.map((f) => f.item)]),
        ),
      );
    expect(looks.size).toBeGreaterThan(15);
  });

  it('Möbel stehen nie auf dem Laufweg, auf Bauplätzen oder übereinander', () => {
    for (let seed = 1; seed <= 200; seed++) {
      for (const look of furnish(map, seed)) {
        const rects = look.furniture.map(footprint);
        for (const r of rects) {
          expect(isClear(map, r)).toBe(true);
          expect(
            distToPath(map, { x: (r.x0 + r.x1) / 2, z: (r.z0 + r.z1) / 2 }),
          ).toBeGreaterThanOrEqual(PATH_CLEARANCE);
          // bleibt im eigenen Raum
          expect(r.x0).toBeGreaterThanOrEqual(look.room.x);
          expect(r.x1).toBeLessThanOrEqual(look.room.x + look.room.w);
          expect(r.z0).toBeGreaterThanOrEqual(look.room.z);
          expect(r.z1).toBeLessThanOrEqual(look.room.z + look.room.d);
        }
        for (let i = 0; i < rects.length; i++)
          for (let j = i + 1; j < rects.length; j++) {
            const a = rects[i]!;
            const b = rects[j]!;
            const overlap = a.x0 < b.x1 && b.x0 < a.x1 && a.z0 < b.z1 && b.z0 < a.z1;
            expect(overlap).toBe(false);
          }
      }
    }
  });

  it('jeder Raum bekommt Möbel und Tapete an der Rückwand', () => {
    for (const look of furnish(map, 7)) {
      expect(look.furniture.length).toBeGreaterThan(0);
      expect(wallRuns(map, look.room).length).toBeGreaterThan(0);
    }
  });

  it('Tapete spart Türöffnungen aus', () => {
    // Wand zwischen Bibliothek und Salon hat bei z = 5 eine Tür
    const salon = map.rooms.find((r) => r.id === 'salon')!;
    const west = wallRuns(map, salon).filter((w) => w.edge === 'west');
    expect(west).toHaveLength(2);
    expect(west.some((w) => w.from < 5 && w.to > 5)).toBe(false);
  });
});
