/**
 * Spiellogik-Typen. Alles in src/game/ ist reines TypeScript ohne Grafik,
 * damit es automatisch getestet und ohne Bildschirm simuliert werden kann.
 */

/** Die vier Schreckensarten der Graubox. Ekel und Erscheinung folgen später. */
export const SCARE_TYPES = ['dark', 'loud', 'creepy', 'shock'] as const;
export type ScareType = (typeof SCARE_TYPES)[number];

/** Reaktion eines Besuchertyps auf eine Schreckensart: Faktor oder Vorliebe (Köder). */
export type Reaction = 2 | 1 | 0.5 | 'lure';

export interface VisitorDef {
  id: string;
  courage: number;
  /** Felder pro Sekunde */
  speed: number;
  /** Hausfrieden, den der Besucher am Herz kostet */
  heartCost: number;
  /** Schauder, den er bei der Flucht fallen lässt */
  reward: number;
  reactions: Record<ScareType, Reaction>;
  /** Bildname in public/assets/figuren/ (ohne Endung) */
  sprite: string;
  /** Größe der Figur in Feldern */
  height: number;
}

export interface HauntDef {
  id: string;
  type: ScareType;
  cost: number;
  damage: number;
  /** Sekunden zwischen zwei Schrecken */
  cooldown: number;
  /** Reichweite in Feldern */
  range: number;
  /** true: trifft alle in Reichweite, sonst ein Ziel */
  area: boolean;
  /** Verlangsamung 0..1 für `slowDuration` Sekunden */
  slow?: number;
  slowDuration?: number;
}

export interface Vec2 {
  x: number;
  z: number;
}

export interface RoomDef {
  id: string;
  /** Rechteck: x/z obere linke Ecke, w/d Breite und Tiefe */
  x: number;
  z: number;
  w: number;
  d: number;
  floor: string;
}

export interface WallDef {
  from: [number, number];
  to: [number, number];
  /** 'outer' = hohe Außenwand hinten, 'inner' = halbhohe Innenwand, 'cut' = aufgeschnittene Vorderwand */
  kind: 'outer' | 'inner' | 'cut';
  /** Türöffnungen: Mittelpunkt als Abstand vom Startpunkt, Breite 1 */
  doors?: number[];
}

export interface MapDef {
  id: string;
  rooms: RoomDef[];
  walls: WallDef[];
  /** Laufweg vom Eingang zum Herz */
  path: Vec2[];
  slots: Vec2[];
  focus: Vec2;
}

export interface SpawnGroup {
  visitor: string;
  count: number;
  /** Sekunden zwischen zwei Besuchern der Gruppe */
  interval: number;
  /** Sekunden nach Wellenstart, bis die Gruppe beginnt */
  delay: number;
}

export interface MissionDef {
  id: string;
  map: string;
  startShivers: number;
  houseHealth: number;
  /** Bonus-Schauder nach jeder überstandenen Welle */
  waveBonus: number;
  waves: SpawnGroup[][];
}
