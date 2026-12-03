import type { Vec2 } from './types';

/** Laufweg als Linienzug mit vorberechneten Längen. */
export class Path {
  readonly points: Vec2[];
  readonly cumulative: number[];
  readonly length: number;

  constructor(points: Vec2[]) {
    if (points.length < 2) throw new Error('Ein Weg braucht mindestens zwei Punkte');
    this.points = points;
    this.cumulative = [0];
    for (let i = 1; i < points.length; i++) {
      const a = points[i - 1]!;
      const b = points[i]!;
      this.cumulative.push(this.cumulative[i - 1]! + Math.hypot(b.x - a.x, b.z - a.z));
    }
    this.length = this.cumulative[this.cumulative.length - 1]!;
  }

  /** Punkt und Laufrichtung nach `dist` Feldern. */
  at(dist: number): { x: number; z: number; dx: number; dz: number } {
    const d = Math.min(Math.max(dist, 0), this.length);
    let i = 1;
    while (i < this.cumulative.length - 1 && this.cumulative[i]! < d) i++;
    const a = this.points[i - 1]!;
    const b = this.points[i]!;
    const segLen = this.cumulative[i]! - this.cumulative[i - 1]!;
    const t = segLen > 0 ? (d - this.cumulative[i - 1]!) / segLen : 0;
    return {
      x: a.x + (b.x - a.x) * t,
      z: a.z + (b.z - a.z) * t,
      dx: segLen > 0 ? (b.x - a.x) / segLen : 0,
      dz: segLen > 0 ? (b.z - a.z) / segLen : 0,
    };
  }
}
