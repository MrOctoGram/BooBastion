import { hauntById } from './content';
import { RULES, type Game, type GameEvent } from './simulation';

/**
 * Einstieg ohne Textwand: Die erste Nacht bringt das Spiel durch Spielen bei.
 *
 * Zwei Arten von Hilfe:
 * - **Geführter Anfang** (nur beim allerersten Spiel): Platz antippen → Karte wählen →
 *   Welle starten. Ein Hinweis zeigt jeweils genau auf das, was als Nächstes zu tun ist.
 * - **Hinweise im Moment** (je einmal pro Gerät): erscheinen, wenn etwas zum ersten Mal
 *   passiert, z. B. der erste doppelte Schreck oder ein neuer Besuchertyp. Sie halten das
 *   Spiel nicht an und verschwinden von selbst.
 *
 * Reine Logik ohne Grafik. Die Oberfläche fragt `coach()` und `nextTip()` ab.
 * Leitlinien: docs/ux/einstieg.md
 */

export type CoachTarget =
  | { kind: 'slot'; slot: number }
  | { kind: 'card'; haunt: string }
  | { kind: 'element'; id: string }
  | { kind: 'door'; door: number }
  | { kind: 'visitor'; id: number };

export interface CoachHint {
  /** Schlüssel in den Sprachdateien */
  text: string;
  params?: Record<string, string>;
  target: CoachTarget | null;
  /** Bild in public/assets/figuren/ (ohne Endung), z. B. für neue Besucher */
  sprite?: string;
}

/** Was sich das Spiel pro Gerät merkt */
export interface TutorialMemory {
  /** Geführter Anfang abgeschlossen */
  guided: boolean;
  /** Bereits gezeigte Hinweise und bekannte Besuchertypen */
  seen: string[];
}

export const EMPTY_MEMORY: TutorialMemory = { guided: false, seen: [] };

type Step = 'slot' | 'card' | 'start' | 'done';

/** Erster Spuk, den die Führung vorschlägt: wirkt doppelt auf die Besucher der ersten Welle. */
export const FIRST_HAUNT = 'candles';

export class Tutorial {
  private step: Step;
  private readonly seen: Set<string>;
  private readonly queue: CoachHint[] = [];
  readonly recommendedSlot: number;
  private changed = false;

  constructor(
    private readonly game: Game,
    memory: TutorialMemory,
    private readonly enabled = true,
    private readonly sprites: Record<string, string> = {},
  ) {
    this.step = memory.guided || !enabled ? 'done' : 'slot';
    this.seen = new Set(memory.seen);
    const first = game.mission.waves[0]?.visits[0]?.members[0]?.visitor;
    if (first) this.seen.add(`visitor:${first}`); // den ersten Typ stellt die Führung vor
    this.recommendedSlot = recommendSlot(game, FIRST_HAUNT);
  }

  get active(): boolean {
    return this.step !== 'done';
  }

  /** Aktueller Hinweis des geführten Anfangs oder null. */
  coach(): CoachHint | null {
    switch (this.step) {
      case 'slot':
        return { text: 'tut.slot', target: { kind: 'slot', slot: this.recommendedSlot } };
      case 'card':
        return { text: 'tut.card', target: { kind: 'card', haunt: FIRST_HAUNT } };
      case 'start':
        return { text: 'tut.start', target: { kind: 'element', id: 'btn-wave' } };
      default:
        return null;
    }
  }

  /** Bauleiste geöffnet (Platz-Nummer) oder geschlossen (null). */
  onSheet(slot: number | null): void {
    if (this.step === 'slot' && slot !== null && this.game.haunts[slot] === null)
      this.step = 'card';
    else if (this.step === 'card' && slot === null) this.step = 'slot';
  }

  /** Spielereignisse auswerten. Einmal pro Bild aufrufen. */
  onEvents(events: GameEvent[]): void {
    for (const e of events) {
      if (e.kind === 'build' && (this.step === 'card' || this.step === 'slot')) {
        this.step = 'start';
      } else if (e.kind === 'waveStart' && this.step !== 'done') {
        this.step = 'done';
        this.changed = true;
      }
      if (!this.enabled) continue;
      switch (e.kind) {
        case 'scare':
          this.once('tip:badge', { text: 'tut.badge', target: { kind: 'visitor', id: e.visitor } });
          this.once('tip:body', { text: 'tut.body', target: { kind: 'visitor', id: e.visitor } });
          if (e.reaction === 2) this.once('tip:fear', { text: 'tut.fear', target: null });
          if (e.reaction === 0.5) this.once('tip:tough', { text: 'tut.tough', target: null });
          if (e.chain >= 2) this.once('tip:chain', { text: 'tut.chain', target: null });
          if (e.habituated) this.once('tip:habit', { text: 'tut.habit', target: null });
          break;
        case 'panic':
          this.once('tip:panic', { text: 'tut.panic', target: { kind: 'visitor', id: e.visitor } });
          break;
        case 'lure':
          this.once('tip:lure', { text: 'tut.lure', target: { kind: 'visitor', id: e.visitor } });
          break;
        case 'heart':
          this.once('tip:heart', {
            text: 'tut.heart',
            target: { kind: 'element', id: 'stat-house' },
          });
          break;
        case 'waveEnd':
          this.once('tip:doors', { text: 'tut.doors', target: this.doorToShow() });
          this.once('tip:visitors', {
            text: 'tut.visitors',
            target: { kind: 'element', id: 'btn-visitors' },
          });
          this.announceNewVisitors(e.wave + 1);
          break;
      }
    }
  }

  /** Eine Tür auf dem aktuellen Weg, die man schließen kann (für den Türen-Hinweis). */
  private doorToShow(): CoachTarget | null {
    const pts = this.game.path.points;
    const onRoute = (d: { x: number; z: number }) =>
      pts.some((p, i) => {
        const q = pts[i + 1];
        return q !== undefined && Math.hypot((p.x + q.x) / 2 - d.x, (p.z + q.z) / 2 - d.z) < 0.2;
      });
    const door = this.game.map.doors.findIndex(
      (d, i) => onRoute(d) && this.game.doorBlocked(i) === null,
    );
    return door >= 0 ? { kind: 'door', door } : null;
  }

  /** Neue Besuchertypen der kommenden Welle vorstellen, je einmal. */
  private announceNewVisitors(wave: number): void {
    for (const { visitor } of this.game.waveSummary(wave)) {
      this.once(`visitor:${visitor}`, {
        text: 'tut.newVisitor',
        params: { visitor },
        target: null,
        sprite: this.sprites[visitor],
      });
    }
  }

  private once(key: string, hint: CoachHint): void {
    if (this.seen.has(key)) return;
    this.seen.add(key);
    this.changed = true;
    this.queue.push(hint);
  }

  /** Nächster Hinweis aus der Warteschlange. */
  nextTip(): CoachHint | null {
    return this.queue.shift() ?? null;
  }

  /** Gibt den Stand zum Speichern zurück, wenn sich etwas geändert hat. */
  takeMemory(): TutorialMemory | null {
    if (!this.changed) return null;
    this.changed = false;
    return { guided: this.step === 'done', seen: [...this.seen] };
  }
}

/**
 * Freier Platz, an dem dieses Spukwesen am meisten bewirkt: viel vom Laufweg in Reichweite,
 * und am liebsten in einem Raum, zu dem es passt.
 */
export function recommendSlot(game: Game, hauntId: string): number {
  const { range } = hauntById(hauntId);
  let best = 0;
  let bestCoverage = -1;
  game.map.slots.forEach((s, i) => {
    if (game.haunts[i]) return;
    let coverage = 0;
    for (let d = 0; d < game.path.length; d += 0.25) {
      const p = game.path.at(d);
      if ((p.x - s.x) ** 2 + (p.z - s.z) ** 2 <= range * range) coverage++;
    }
    coverage *= game.fits(i, hauntId) ? RULES.roomFit : RULES.roomMisfit;
    if (coverage > bestCoverage) {
      bestCoverage = coverage;
      best = i;
    }
  });
  return best;
}
