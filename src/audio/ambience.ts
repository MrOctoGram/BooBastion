import type { SoundId } from './synth';

/**
 * Atmosphäre des Hauses: Dauerklang (Wind, Regen, Brummton) plus Geräusche aus den einzelnen
 * Räumen, die aus der Richtung des Raums kommen (Standuhr in der Halle, Kaminfeuer im Salon,
 * Wasserhahn in der Küche, Seiten in der Bibliothek, Schritte und Spieluhr in der Galerie).
 * Im Lauf der Nacht ändert sich die Stimmung: anfangs ruft der Kauz, später zieht Gewitter auf.
 *
 * Die Planung ist reine Logik (`AmbiencePlan`), damit sie ohne Browser testbar ist.
 */

export interface RoomSpot {
  kind: string;
  x: number;
  z: number;
}

export interface AmbientCue {
  id: SoundId;
  /** Raum, aus dem es klingt (null = von überall, z. B. Donner) */
  room: RoomSpot | null;
  gain: number;
  pitch: number;
}

interface RoomLayer {
  sound: SoundId;
  /** Abstand in Sekunden: min + Zufall * spread */
  min: number;
  spread: number;
  gain: number;
  /** nur in diesem Teil der Nacht (0 = Abend, 1 = Morgengrauen) */
  from?: number;
  to?: number;
}

/** Welcher Raumtyp wie klingt. Neue Raumtypen bekommen hier ihre Geräusche. */
export const ROOM_LAYERS: Record<string, RoomLayer[]> = {
  hall: [{ sound: 'amb.tick', min: 1, spread: 0, gain: 0.35 }],
  salon: [{ sound: 'amb.crackle', min: 0.7, spread: 1.4, gain: 0.5 }],
  kitchen: [{ sound: 'amb.drip', min: 1.8, spread: 2.8, gain: 0.45 }],
  library: [{ sound: 'amb.pages', min: 14, spread: 16, gain: 0.5 }],
  corridor: [{ sound: 'amb.steps', min: 30, spread: 30, gain: 0.35 }],
  dining: [{ sound: 'amb.crackle', min: 1.2, spread: 2, gain: 0.3 }],
  gallery: [
    { sound: 'amb.steps', min: 22, spread: 25, gain: 0.45 },
    { sound: 'amb.musicbox', min: 40, spread: 40, gain: 0.4, from: 0.35 },
  ],
};

/** Geräusche der Nacht, die von draußen kommen. */
export const NIGHT_LAYERS: RoomLayer[] = [
  { sound: 'amb.owl', min: 25, spread: 30, gain: 0.5, to: 0.55 },
  { sound: 'amb.thunder', min: 30, spread: 35, gain: 0.8, from: 0.4 },
];

interface Timer {
  layer: RoomLayer;
  room: RoomSpot | null;
  next: number;
  /** Standuhr: Tick und Tack wechseln */
  flip: boolean;
}

export class AmbiencePlan {
  private timers: Timer[] = [];
  /** Fortschritt der Nacht 0..1 */
  night = 0;

  constructor(
    rooms: RoomSpot[],
    private readonly random: () => number = Math.random,
  ) {
    const seen = new Set<string>();
    for (const room of rooms) {
      // Gleiche Raumtypen klingen nur einmal (sonst tickt es doppelt)
      if (seen.has(room.kind)) continue;
      seen.add(room.kind);
      for (const layer of ROOM_LAYERS[room.kind] ?? []) this.add(layer, room);
    }
    for (const layer of NIGHT_LAYERS) this.add(layer, null);
  }

  private add(layer: RoomLayer, room: RoomSpot | null): void {
    // erste Abspielung gestaffelt, damit nicht alles gleichzeitig beginnt
    this.timers.push({ layer, room, next: layer.min * this.random() + 1, flip: false });
  }

  /** Was in diesem Zeitpunkt (Sekunden seit Start) erklingen soll. */
  due(now: number): AmbientCue[] {
    const cues: AmbientCue[] = [];
    for (const t of this.timers) {
      if (now < t.next) continue;
      const l = t.layer;
      t.next = now + l.min + this.random() * l.spread;
      const inTime = this.night >= (l.from ?? 0) && this.night <= (l.to ?? 1);
      if (!inTime) continue;
      t.flip = !t.flip;
      // Donner wird gegen Morgen häufiger und lauter
      const late = l.sound === 'amb.thunder' ? 0.5 + this.night * 0.5 : 1;
      cues.push({
        id: l.sound,
        room: t.room,
        gain: l.gain * late,
        pitch: l.sound === 'amb.tick' ? (t.flip ? 1 : 0.8) : 0.97 + this.random() * 0.06,
      });
    }
    return cues;
  }
}

/** Wie oft schlägt die Standuhr zu dieser Uhrzeit? „20:00“ → 8, „00:00“ → 12, „19:30“ → 1. */
export function strikesFor(time: string): number {
  const m = /^(\d{1,2}):(\d{2})/.exec(time);
  if (!m) return 1;
  const hours = Number(m[1]);
  const minutes = Number(m[2]);
  if (minutes !== 0) return 1;
  const h12 = hours % 12;
  return h12 === 0 ? 12 : h12;
}
