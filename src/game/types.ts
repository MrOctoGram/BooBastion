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
  /** Raumtypen, zu denen das Spukwesen passt: dort wirkt es stärker, anderswo schwächer */
  rooms: string[];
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
  /** Raumtyp aus src/game/data/rooms.json (Küche, Bibliothek …): Einrichtung, Tapete, Licht, passender Spuk */
  kind: string;
}

export interface WallDef {
  from: [number, number];
  to: [number, number];
  /** 'outer' = hohe Außenwand hinten, 'inner' = halbhohe Innenwand, 'cut' = aufgeschnittene Vorderwand */
  kind: 'outer' | 'inner' | 'cut';
}

/**
 * Eine Tür in einer Wand. Die Lücke in der Wand ergibt sich aus der Lage der Tür.
 * Die Gräfin kann jede Tür öffnen und schließen (außer `fixed`), solange ein Weg offen bleibt.
 */
export interface DoorDef {
  id: string;
  /** Mitte der Tür, liegt genau auf einer Wand */
  x: number;
  z: number;
  /** Zu Beginn der Nacht geschlossen */
  closed?: boolean;
  /** Haustür: immer offen, nicht umstellbar */
  fixed?: boolean;
}

export interface FixtureDef {
  room: string;
  /** Möbel-Id aus src/game/data/rooms.json */
  item: string;
  x: number;
  z: number;
  yaw: number;
}

export interface MapDef {
  id: string;
  rooms: RoomDef[];
  walls: WallDef[];
  doors: DoorDef[];
  /** Hier stehen die Besucher vor der Haustür */
  start: Vec2;
  /** Der Spiegel der Gräfin: wer ihn erreicht, lässt ihn springen */
  goal: Vec2;
  /** Feste Einrichtung, die jede Nacht gleich steht (z. B. die Treppe in der Halle) */
  fixtures?: FixtureDef[];
  slots: Vec2[];
  focus: Vec2;
}

/**
 * Anlass eines Besuchs (Mutprobe, Hausbesichtigung …). Legt fest, wie sich die Gruppe verhält.
 * Texte: `occasion.<id>` und `occasion.<id>.note` in den Sprachdateien.
 */
export interface OccasionDef {
  id: string;
  /** Panik steckt an: Flieht ein Mitglied, verlieren die anderen diesen Anteil ihres vollen Muts */
  panic: number;
  /** Abstand in Sekunden, mit dem die Mitglieder hintereinander durch die Tür kommen */
  spacing: number;
  /** Flieht das erste Mitglied (die Anführerin), laufen die anderen so viel langsamer (0..1) */
  leaderlessSlow?: number;
}

/** Wer in einer Besuchsgruppe mitkommt, in Laufreihenfolge. Das erste Mitglied führt. */
export interface PartyMember {
  visitor: string;
  count: number;
}

/** Ein Besuch: eine glaubwürdige Gruppe mit Anlass, die zusammen ins Haus kommt. */
export interface VisitDef {
  occasion: string;
  members: PartyMember[];
  /** Sekunden nach Beginn der Stunde, bis die Gruppe klopft */
  delay: number;
}

/** Eine Stunde der Nacht (im Code noch „Welle“): ein oder mehrere Besuche. */
export interface NightHour {
  /** Uhrzeit, nur zur Anzeige, z. B. "21:00" */
  time: string;
  visits: VisitDef[];
}

export interface MissionDef {
  id: string;
  map: string;
  startShivers: number;
  /** Hausfrieden: so viel Störung verträgt das Herz des Hauses */
  houseHealth: number;
  /** Bonus-Schauder nach jeder überstandenen Stunde */
  waveBonus: number;
  /** Uhrzeit des Morgengrauens (Sieg), nur zur Anzeige */
  dawn: string;
  waves: NightHour[];
}
