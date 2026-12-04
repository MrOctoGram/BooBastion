import type { DoorDef, MapDef, RoomDef, Vec2 } from './types';

/**
 * Wege durchs Haus. Die Besucher nehmen immer den kürzesten Weg durch offene Türen
 * vom Eingang zum Spiegel der Gräfin. Die Spielerin gestaltet diesen Weg, indem sie
 * Türen öffnet und schließt; ein Weg muss dabei immer offen bleiben.
 *
 * So läuft man durch einen Raum: von der Tür gerade hinein bis zur „Laufbahn“ des
 * Raums (Mittellinie entlang der langen Seite, in quadratischen Räumen nur die Mitte),
 * auf ihr entlang und gerade hinaus zur nächsten Tür. Dadurch gibt es pro Raum nur
 * wenige mögliche Wegstücke, und Möbel und Bauplätze können ihnen ausweichen.
 *
 * Reine Logik ohne Grafik.
 */

/** Breite einer Türöffnung in Feldern */
export const DOOR_WIDTH = 1.2;
/** So weit vor und hinter der Tür steht man, bevor man durchgeht */
const DOOR_STEP = 0.6;

export interface DoorInfo {
  index: number;
  def: DoorDef;
  x: number;
  z: number;
  /** Die Wand läuft entlang x (Tür führt nach Norden/Süden), sonst entlang z */
  alongX: boolean;
  /** Räume auf beiden Seiten: [Norden bzw. Westen, Süden bzw. Osten]; undefined = draußen */
  rooms: [RoomDef | undefined, RoomDef | undefined];
  /** Standpunkte vor und hinter der Tür, gleiche Reihenfolge wie `rooms` */
  sides: [Vec2, Vec2];
}

/** Raum, in dem ein Punkt liegt. */
export function roomAt(map: MapDef, x: number, z: number): RoomDef | undefined {
  return map.rooms.find((r) => x >= r.x && x <= r.x + r.w && z >= r.z && z <= r.z + r.d);
}

const cache = new WeakMap<MapDef, DoorInfo[]>();

/** Alle Türen einer Karte mit Lage, Räumen und Standpunkten. */
export function doorInfos(map: MapDef): DoorInfo[] {
  const hit = cache.get(map);
  if (hit) return hit;
  const out = map.doors.map((def, index): DoorInfo => {
    const wall = map.walls.find((w) => onWall(w.from, w.to, def));
    if (!wall) throw new Error(`Tür ${def.id} liegt auf keiner Wand`);
    const alongX = wall.from[1] === wall.to[1];
    const sides: [Vec2, Vec2] = alongX
      ? [
          { x: def.x, z: def.z - DOOR_STEP },
          { x: def.x, z: def.z + DOOR_STEP },
        ]
      : [
          { x: def.x - DOOR_STEP, z: def.z },
          { x: def.x + DOOR_STEP, z: def.z },
        ];
    return {
      index,
      def,
      x: def.x,
      z: def.z,
      alongX,
      rooms: [roomAt(map, sides[0].x, sides[0].z), roomAt(map, sides[1].x, sides[1].z)],
      sides,
    };
  });
  cache.set(map, out);
  return out;
}

function onWall(from: [number, number], to: [number, number], p: Vec2): boolean {
  const [x0, z0] = from;
  const [x1, z1] = to;
  if (z0 === z1) return p.z === z0 && p.x > Math.min(x0, x1) + 0.4 && p.x < Math.max(x0, x1) - 0.4;
  if (x0 === x1) return p.x === x0 && p.z > Math.min(z0, z1) + 0.4 && p.z < Math.max(z0, z1) - 0.4;
  return false;
}

/** Türen auf einer Wand als Abstand vom Startpunkt der Wand (für Wandstücke und Tapete). */
export function doorOffsets(map: MapDef, from: [number, number], to: [number, number]): number[] {
  return map.doors
    .filter((d) => onWall(from, to, d))
    .map((d) => Math.hypot(d.x - from[0], d.z - from[1]))
    .sort((a, b) => a - b);
}

/** Laufbahn eines Raums: Mittellinie entlang der längeren Seite. */
export function aisleOf(r: RoomDef): [Vec2, Vec2] {
  const cx = r.x + r.w / 2;
  const cz = r.z + r.d / 2;
  if (r.w >= r.d) {
    const h = (r.w - r.d) / 2;
    return [
      { x: cx - h, z: cz },
      { x: cx + h, z: cz },
    ];
  }
  const h = (r.d - r.w) / 2;
  return [
    { x: cx, z: cz - h },
    { x: cx, z: cz + h },
  ];
}

function projectOnto(p: Vec2, [a, b]: [Vec2, Vec2]): Vec2 {
  const dx = b.x - a.x;
  const dz = b.z - a.z;
  const len2 = dx * dx + dz * dz;
  const t = len2 > 0 ? Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.z - a.z) * dz) / len2)) : 0;
  return { x: a.x + dx * t, z: a.z + dz * t };
}

const dist = (a: Vec2, b: Vec2) => Math.hypot(b.x - a.x, b.z - a.z);

/** Punkte eines Wegs innerhalb eines Raums (draußen: gerade Linie). */
function walkInRoom(room: RoomDef | undefined, p: Vec2, q: Vec2): Vec2[] {
  if (!room) return [p, q];
  const aisle = aisleOf(room);
  return [p, projectOnto(p, aisle), projectOnto(q, aisle), q];
}

function lengthOf(points: Vec2[]): number {
  let l = 0;
  for (let i = 1; i < points.length; i++) l += dist(points[i - 1]!, points[i]!);
  return l;
}

interface Node {
  point: Vec2;
  room: RoomDef | undefined;
  /** Tür und Seite, sonst Start/Ziel */
  door?: number;
  side?: 0 | 1;
}

function nodesOf(map: MapDef): Node[] {
  const nodes: Node[] = [
    { point: map.start, room: roomAt(map, map.start.x, map.start.z) },
    { point: map.goal, room: roomAt(map, map.goal.x, map.goal.z) },
  ];
  for (const d of doorInfos(map))
    for (const side of [0, 1] as const)
      nodes.push({ point: d.sides[side], room: d.rooms[side], door: d.index, side });
  return nodes;
}

/**
 * Kürzester Weg vom Eingang zum Spiegel durch die offenen Türen (`open[i]` gehört zu
 * `map.doors[i]`). Liefert die Wegpunkte oder null, wenn alles versperrt ist.
 */
export function findRoute(map: MapDef, open: readonly boolean[]): Vec2[] | null {
  const nodes = nodesOf(map);
  const n = nodes.length;
  const best = new Array<number>(n).fill(Infinity);
  const prev = new Array<number>(n).fill(-1);
  const done = new Array<boolean>(n).fill(false);
  best[0] = 0;
  for (;;) {
    let u = -1;
    for (let i = 0; i < n; i++) if (!done[i] && (u < 0 || best[i]! < best[u]!)) u = i;
    if (u < 0 || best[u] === Infinity) break;
    if (u === 1) break;
    done[u] = true;
    const a = nodes[u]!;
    for (let v = 0; v < n; v++) {
      if (done[v] || v === u) continue;
      const b = nodes[v]!;
      let cost = Infinity;
      if (a.door !== undefined && a.door === b.door) {
        if (open[a.door] || map.doors[a.door]!.fixed) cost = dist(a.point, b.point);
      } else if (a.room === b.room) {
        cost = lengthOf(walkInRoom(a.room, a.point, b.point));
      }
      if (best[u]! + cost < best[v]!) {
        best[v] = best[u]! + cost;
        prev[v] = u;
      }
    }
  }
  if (best[1] === Infinity) return null;
  const chain: number[] = [];
  for (let v = 1; v >= 0; v = prev[v]!) chain.unshift(v);
  const points: Vec2[] = [nodes[0]!.point];
  for (let i = 1; i < chain.length; i++) {
    const a = nodes[chain[i - 1]!]!;
    const b = nodes[chain[i]!]!;
    const hop =
      a.door !== undefined && a.door === b.door
        ? [a.point, b.point]
        : walkInRoom(a.room, a.point, b.point);
    for (const p of hop.slice(1)) {
      const last = points[points.length - 1]!;
      if (dist(last, p) > 0.01) points.push(p);
    }
  }
  return points;
}

/**
 * Fläche, über die ein geöffneter Türflügel an der Wand liegt (Scharnier im Westen bzw.
 * Norden der Öffnung, Flügel schwingt zur Kameraseite). Dort darf nichts stehen.
 */
export function doorSwingArea(d: DoorInfo): { x0: number; z0: number; x1: number; z1: number } {
  const hinge = DOOR_WIDTH / 2;
  return d.alongX
    ? { x0: d.x - hinge - DOOR_WIDTH - 0.05, x1: d.x - hinge, z0: d.z, z1: d.z + 0.4 }
    : { x0: d.x, x1: d.x + 0.4, z0: d.z - hinge - DOOR_WIDTH - 0.05, z1: d.z - hinge };
}

/** Länge eines Wegs in Feldern. */
export const routeLength = lengthOf;

/** Kann diese Tür geschlossen werden, ohne den letzten Weg zum Spiegel zu versperren? */
export function canClose(map: MapDef, open: readonly boolean[], door: number): boolean {
  if (map.doors[door]?.fixed) return false;
  const next = [...open];
  next[door] = false;
  return findRoute(map, next) !== null;
}

const segmentCache = new WeakMap<MapDef, [Vec2, Vec2][]>();

/**
 * Alle Wegstücke, die irgendein Weg nutzen könnte, egal welche Türen offen sind.
 * Möbel und Bauplätze halten von ihnen Abstand.
 */
export function possibleSegments(map: MapDef): [Vec2, Vec2][] {
  const hit = segmentCache.get(map);
  if (hit) return hit;
  const nodes = nodesOf(map);
  const segs: [Vec2, Vec2][] = [];
  const add = (pts: Vec2[]) => {
    for (let i = 1; i < pts.length; i++)
      if (dist(pts[i - 1]!, pts[i]!) > 0.01) segs.push([pts[i - 1]!, pts[i]!]);
  };
  for (let i = 0; i < nodes.length; i++)
    for (let j = i + 1; j < nodes.length; j++) {
      const a = nodes[i]!;
      const b = nodes[j]!;
      if (a.door !== undefined && a.door === b.door) add([a.point, b.point]);
      else if (a.room === b.room) add(walkInRoom(a.room, a.point, b.point));
    }
  segmentCache.set(map, segs);
  return segs;
}

export function distToSegment(p: Vec2, a: Vec2, b: Vec2): number {
  const q = projectOnto(p, [a, b]);
  return Math.hypot(p.x - q.x, p.z - q.z);
}

/** Abstand eines Punkts zum nächsten möglichen Wegstück. */
export function distToAnyRoute(map: MapDef, p: Vec2): number {
  let best = Infinity;
  for (const [a, b] of possibleSegments(map)) best = Math.min(best, distToSegment(p, a, b));
  return best;
}
