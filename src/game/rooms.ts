import roomData from './data/rooms.json';
import { distToAnyRoute, doorInfos, doorOffsets, doorSwingArea, DOOR_WIDTH } from './navigation';
import type { MapDef, RoomDef, Vec2 } from './types';

export { roomAt } from './navigation';

/**
 * Individuelle Räume: Jeder Raum hat einen festen Typ (Küche, Bibliothek …) mit eigener
 * Einrichtung, Tapete und Lichtfarbe. Pro Nacht wird zufällig variiert, welche Möbel wo
 * stehen, welche Tapete klebt und wie verfallen der Raum ist.
 *
 * Reine Logik ohne Grafik: liefert nur, *was* wo steht. Gezeichnet wird in src/render/.
 * Möbel haben keine Spielwirkung und stehen nie auf einem möglichen Weg (egal welche Türen
 * offen sind), vor einer Tür oder auf einem Bauplatz.
 */

export type FloorPattern = 'planks' | 'parquet' | 'checker' | 'tiles';
export type WallMotif = 'damask' | 'stripes' | 'diamonds' | 'tiles';

export interface Wallpaper {
  base: string;
  ink: string;
  motif: WallMotif;
}

export interface FurnitureDef {
  id: string;
  /** Breite (quer zur Blickrichtung), Tiefe und Höhe in Feldern */
  w: number;
  d: number;
  h: number;
  /** steht mit dem Rücken an einer Wand */
  wall: boolean;
}

export interface RoomKindDef {
  id: string;
  floorPattern: FloorPattern;
  floors: string[];
  wallpapers: Wallpaper[];
  /** Lichtfarbe des Raums */
  light: string;
  furniture: { item: string; min: number; max: number }[];
  /** Bilderrahmen an hohen Wänden: [min, max] */
  frames: [number, number];
}

export const FURNITURE = roomData.furniture as FurnitureDef[];
export const ROOM_KINDS = roomData.kinds as RoomKindDef[];

export const roomKindById = (id: string): RoomKindDef => {
  const k = ROOM_KINDS.find((r) => r.id === id);
  if (!k) throw new Error(`Unbekannter Raumtyp: ${id}`);
  return k;
};

const furnitureById = (id: string): FurnitureDef => {
  const f = FURNITURE.find((r) => r.id === id);
  if (!f) throw new Error(`Unbekanntes Möbel: ${id}`);
  return f;
};

/** Kleiner, reproduzierbarer Zufall (mulberry32): gleiche Nacht-Nummer, gleiches Haus. */
export function rng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export interface Placement {
  item: string;
  /** Mitte der Grundfläche */
  x: number;
  z: number;
  /** Drehung um die Hochachse; 0 = Vorderseite zeigt nach +z */
  yaw: number;
  /** eigener Zufallswert für Farbvarianten */
  seed: number;
}

/** Ein Stück Wand an der Rück- oder linken Seite eines Raums, auf das Tapete kommt. */
export interface WallRun {
  /** north: Wand bei z = room.z (läuft entlang x), west: Wand bei x = room.x (läuft entlang z) */
  edge: 'north' | 'west';
  from: number;
  to: number;
  height: number;
  /** hohe Außenwand: dort hängen Bilder */
  outer: boolean;
}

export interface WallFrame {
  edge: 'north' | 'west';
  /** Mitte entlang der Wand */
  at: number;
  y: number;
  w: number;
  h: number;
  seed: number;
}

export interface RoomLook {
  room: RoomDef;
  kind: RoomKindDef;
  wallpaper: Wallpaper;
  floor: string;
  /** 0 = gepflegt, 1 = stark verfallen (Flecken, Risse, Spinnweben, flackerndes Licht) */
  decay: number;
  furniture: Placement[];
  walls: WallRun[];
  frames: WallFrame[];
  /** Ecken mit Spinnweben: north-west, north-east, south-west */
  cobwebs: ('nw' | 'ne' | 'sw')[];
}

const WALL_HEIGHT = { outer: 2.6, inner: 1.1, cut: 0.35 } as const;
/** Abstand der Möbel zur Laufweg-Mitte: Teppich (0,45) plus seitlicher Versatz der Gruppen */
export const PATH_CLEARANCE = 0.8;
/** Abstand der Möbel zur Mitte eines Bauplatzes */
export const SLOT_CLEARANCE = 0.75;

/** Abstand zum nächsten möglichen Laufweg (alle Türen bedacht). */
export function distToPath(map: MapDef, p: Vec2): number {
  return distToAnyRoute(map, p);
}

/** Vor einer Tür bleibt so viel Platz frei, dass der Türflügel aufschwingen kann */
const DOOR_CLEARANCE = 1.0;

interface Rect {
  x0: number;
  z0: number;
  x1: number;
  z1: number;
}

export function footprint(p: Placement): Rect {
  const f = furnitureById(p.item);
  const turned = Math.abs(Math.sin(p.yaw)) > 0.5;
  const hw = (turned ? f.d : f.w) / 2;
  const hd = (turned ? f.w : f.d) / 2;
  return { x0: p.x - hw, z0: p.z - hd, x1: p.x + hw, z1: p.z + hd };
}

/** Liegt die Grundfläche frei von Laufweg und Bauplätzen? */
export function isClear(map: MapDef, r: Rect): boolean {
  for (let i = 0; i <= 2; i++)
    for (let j = 0; j <= 2; j++) {
      const p = { x: r.x0 + ((r.x1 - r.x0) * i) / 2, z: r.z0 + ((r.z1 - r.z0) * j) / 2 };
      if (distToPath(map, p) < PATH_CLEARANCE) return false;
    }
  for (const s of map.slots) {
    const cx = Math.max(r.x0, Math.min(s.x, r.x1));
    const cz = Math.max(r.z0, Math.min(s.z, r.z1));
    if (Math.hypot(s.x - cx, s.z - cz) < SLOT_CLEARANCE) return false;
  }
  for (const d of map.doors) {
    const cx = Math.max(r.x0, Math.min(d.x, r.x1));
    const cz = Math.max(r.z0, Math.min(d.z, r.z1));
    if (Math.hypot(d.x - cx, d.z - cz) < DOOR_CLEARANCE) return false;
  }
  for (const d of doorInfos(map)) {
    if (!d.def.fixed && overlaps(doorSwingArea(d), r, 0.05)) return false;
  }
  return true;
}

const overlaps = (a: Rect, b: Rect, pad = 0.08) =>
  a.x0 < b.x1 + pad && b.x0 < a.x1 + pad && a.z0 < b.z1 + pad && b.z0 < a.z1 + pad;

/**
 * Wandstücke an der Rück- (north) und linken Seite (west) eines Raums, ohne Türöffnungen.
 * Nur diese Seiten sieht die isometrische Kamera von innen.
 */
export function wallRuns(map: MapDef, room: RoomDef): WallRun[] {
  const runs: WallRun[] = [];
  const edges = [
    { edge: 'north' as const, fixed: room.z, lo: room.x, hi: room.x + room.w, horizontal: true },
    { edge: 'west' as const, fixed: room.x, lo: room.z, hi: room.z + room.d, horizontal: false },
  ];
  for (const e of edges) {
    for (const wall of map.walls) {
      if (wall.kind === 'cut') continue;
      const [x0, z0] = wall.from;
      const [x1, z1] = wall.to;
      const horizontal = z0 === z1;
      if (horizontal !== e.horizontal) continue;
      if ((horizontal ? z0 : x0) !== e.fixed) continue;
      const a = horizontal ? Math.min(x0, x1) : Math.min(z0, z1);
      const b = horizontal ? Math.max(x0, x1) : Math.max(z0, z1);
      const lo = Math.max(a, e.lo);
      const hi = Math.min(b, e.hi);
      if (hi - lo < 0.05) continue;
      const start = horizontal ? x0 : z0;
      const dir = (horizontal ? x1 : z1) >= start ? 1 : -1;
      const doors = doorOffsets(map, wall.from, wall.to)
        .map((d) => start + dir * d)
        .sort((p, q) => p - q);
      let cur = lo;
      for (const d of doors) {
        const g0 = d - DOOR_WIDTH / 2;
        const g1 = d + DOOR_WIDTH / 2;
        if (g1 <= cur || g0 >= hi) continue;
        if (g0 - cur > 0.05)
          runs.push({
            edge: e.edge,
            from: cur,
            to: g0,
            height: WALL_HEIGHT[wall.kind],
            outer: wall.kind === 'outer',
          });
        cur = Math.max(cur, g1);
      }
      if (hi - cur > 0.05)
        runs.push({
          edge: e.edge,
          from: cur,
          to: hi,
          height: WALL_HEIGHT[wall.kind],
          outer: wall.kind === 'outer',
        });
    }
  }
  return runs;
}

const pick = <T>(r: () => number, list: readonly T[]): T => list[Math.floor(r() * list.length)]!;

/** Wandseite → Drehung, Lage an der Wand */
function wallSpot(room: RoomDef, f: FurnitureDef, side: number, t: number) {
  const inset = 0.1 + f.d / 2;
  const along = (len: number, w: number) => w / 2 + 0.15 + t * Math.max(0, len - w - 0.3);
  switch (side) {
    case 0: // Rückwand (north), schaut nach +z
      return { x: room.x + along(room.w, f.w), z: room.z + inset, yaw: 0 };
    case 1: // linke Wand (west), schaut nach +x
      return { x: room.x + inset, z: room.z + along(room.d, f.w), yaw: Math.PI / 2 };
    case 2: // Vorderwand (south), schaut nach −z
      return { x: room.x + along(room.w, f.w), z: room.z + room.d - inset, yaw: Math.PI };
    default: // rechte Wand (east), schaut nach −x
      return { x: room.x + room.w - inset, z: room.z + along(room.d, f.w), yaw: -Math.PI / 2 };
  }
}

/**
 * Richtet alle Räume einer Karte für eine Nacht ein. Gleicher `seed` → gleiches Haus.
 */
export function furnish(map: MapDef, seed: number): RoomLook[] {
  return map.rooms.map((room, index) => {
    const r = rng(seed * 31 + index * 7919 + 1);
    const kind = roomKindById(room.kind);
    const wallpaper = pick(r, kind.wallpapers);
    const floor = pick(r, kind.floors);
    // Meist leicht verwahrlost, manchmal richtig verfallen
    const decay = Math.min(1, r() ** 1.6 * 1.1);
    const furniture: Placement[] = [];
    const taken: Rect[] = [];
    // Feste Einrichtung zuerst (Treppe …), dann zufällige Möbel drumherum
    for (const fx of map.fixtures ?? []) {
      if (fx.room !== room.id) continue;
      const p: Placement = {
        item: fx.item,
        x: fx.x,
        z: fx.z,
        yaw: fx.yaw,
        seed: Math.floor(r() * 1e9),
      };
      furniture.push(p);
      taken.push(footprint(p));
    }
    for (const entry of kind.furniture) {
      const f = furnitureById(entry.item);
      const count = entry.min + Math.floor(r() * (entry.max - entry.min + 1));
      for (let n = 0; n < count; n++) {
        for (let attempt = 0; attempt < 40; attempt++) {
          let spot: { x: number; z: number; yaw: number };
          if (f.wall) {
            // Hohe Möbel nur an Rück- und linker Wand: vorne würden sie die Sicht verdecken
            const side = f.h > 1.3 ? Math.floor(r() * 2) : Math.floor(r() * 4);
            spot = wallSpot(room, f, side, r());
          } else {
            const m = Math.max(f.w, f.d) / 2 + 0.2;
            spot = {
              x: room.x + m + r() * (room.w - 2 * m),
              z: room.z + m + r() * (room.d - 2 * m),
              yaw: Math.floor(r() * 4) * (Math.PI / 2),
            };
          }
          const p: Placement = { item: f.id, ...spot, seed: Math.floor(r() * 1e9) };
          const rect = footprint(p);
          if (!isClear(map, rect) || taken.some((t) => overlaps(t, rect))) continue;
          furniture.push(p);
          taken.push(rect);
          break;
        }
      }
    }

    const walls = wallRuns(map, room);
    const frames: WallFrame[] = [];
    const [fMin, fMax] = kind.frames;
    const frameCount = fMin + Math.floor(r() * (fMax - fMin + 1));
    const high = walls.filter((w) => w.outer);
    for (let n = 0; n < frameCount && high.length > 0; n++) {
      for (let attempt = 0; attempt < 20; attempt++) {
        const run = pick(r, high);
        const w = 0.45 + r() * 0.45;
        const h = w * (1.1 + r() * 0.35);
        if (run.to - run.from < w + 0.3) continue;
        const at = run.from + w / 2 + 0.15 + r() * (run.to - run.from - w - 0.3);
        const clash = frames.some(
          (o) => o.edge === run.edge && Math.abs(o.at - at) < (o.w + w) / 2 + 0.15,
        );
        if (clash) continue;
        frames.push({
          edge: run.edge,
          at,
          y: 1.55 + r() * 0.35,
          w,
          h,
          seed: Math.floor(r() * 1e9),
        });
        break;
      }
    }

    const corners = (['nw', 'ne', 'sw'] as const).filter(() => r() < decay * 0.9);
    return { room, kind, wallpaper, floor, decay, furniture, walls, frames, cobwebs: corners };
  });
}
