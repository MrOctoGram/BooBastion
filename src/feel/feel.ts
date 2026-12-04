import type { GameEvent } from '../game/simulation';

/**
 * Game Feel: macht Treffer, Verluste und Erfolge körperlich spürbar.
 *
 * - Wackeln über „Trauma“ (0..1): Ereignisse addieren Trauma, es klingt von selbst ab.
 *   Die Stärke wächst mit Trauma², dadurch wirken kleine Treffer dezent und große wuchtig.
 * - Zeitlupe („Hitstop“): Das Spiel läuft für einen Augenblick langsamer, damit der große
 *   Schreck wirkt.
 * - Vibration am Handy mit kurzen Mustern.
 *
 * Reine Logik ohne Grafik, damit sie getestet werden kann. Stärken stehen in FEEL.
 * Leitlinien: docs/ux/game-feel.md
 */

export interface FeelResponse {
  /** Trauma, das hinzukommt (0..1) */
  trauma?: number;
  /** Zeitlupe: Dauer in echten Sekunden und Tempo währenddessen */
  hitstop?: { seconds: number; scale: number };
  /** Vibrationsmuster in Millisekunden */
  vibrate?: number | number[];
}

/** Stärken pro Ereignis. Hier wird das Spielgefühl abgestimmt. */
export const FEEL = {
  traumaDecay: 1.6, // pro Sekunde
  maxOffset: 0.32, // Weltfelder bei Zoom 1
  hitstopCooldown: 0.6, // Sekunden zwischen zwei Zeitlupen
  vibrateCooldown: 0.07,
  /** großer Schreck: Flucht oder Treffer mit Kette aus mindestens so vielen Arten */
  bigChain: 3,
} as const;

export function respond(e: GameEvent): FeelResponse | null {
  switch (e.kind) {
    case 'scare':
      if (e.chain >= FEEL.bigChain)
        return { trauma: 0.14, hitstop: { seconds: 0.07, scale: 0.25 }, vibrate: 10 };
      if (e.reaction === 2) return { trauma: 0.08, vibrate: 6 };
      return null;
    case 'flee':
      if (e.chain >= FEEL.bigChain)
        return { trauma: 0.35, hitstop: { seconds: 0.2, scale: 0.15 }, vibrate: [18, 30, 24] };
      return { trauma: 0.06, vibrate: 10 };
    case 'heart':
      return { trauma: 0.5, vibrate: 60 };
    case 'build':
      return { trauma: 0.1, vibrate: 12 };
    case 'sell':
      return { vibrate: 8 };
    case 'door':
      return e.open ? { vibrate: 8 } : { trauma: 0.05, vibrate: 14 };
    case 'doorDenied':
      return { vibrate: [12, 40, 12] };
    case 'waveStart':
      return { vibrate: 15 };
    case 'won':
      return { vibrate: [30, 50, 30, 50, 90] };
    case 'lost':
      return { trauma: 0.8, hitstop: { seconds: 0.5, scale: 0.2 }, vibrate: [100, 60, 160] };
    default:
      return null;
  }
}

export class Feel {
  trauma = 0;
  shakeEnabled = true;
  vibrationEnabled = true;
  private hitstopLeft = 0;
  private hitstopScale = 1;
  private sinceHitstop = Infinity;
  private sinceVibrate = Infinity;
  private time = 0;

  constructor(private readonly vibrateFn: ((p: number | number[]) => void) | null = null) {}

  handle(events: GameEvent[]): void {
    for (const e of events) {
      const r = respond(e);
      if (!r) continue;
      if (r.trauma) this.addTrauma(r.trauma);
      if (r.hitstop) this.hitstop(r.hitstop.seconds, r.hitstop.scale);
      if (r.vibrate !== undefined) this.vibrate(r.vibrate);
    }
  }

  addTrauma(amount: number): void {
    this.trauma = Math.min(1, this.trauma + amount);
  }

  hitstop(seconds: number, scale: number): void {
    // Ende und Niederlage dürfen immer, sonst nicht zu oft hintereinander
    if (this.sinceHitstop < FEEL.hitstopCooldown && seconds < 0.4) return;
    this.hitstopLeft = Math.max(this.hitstopLeft, seconds);
    this.hitstopScale = Math.min(this.hitstopScale, scale);
    this.sinceHitstop = 0;
  }

  vibrate(pattern: number | number[]): void {
    if (!this.vibrationEnabled || !this.vibrateFn) return;
    if (this.sinceVibrate < FEEL.vibrateCooldown) return;
    this.sinceVibrate = 0;
    this.vibrateFn(pattern);
  }

  /** Einmal pro Bild mit der echten Zeit seit dem letzten Bild. */
  update(realDt: number): void {
    this.time += realDt;
    this.trauma = Math.max(0, this.trauma - FEEL.traumaDecay * realDt);
    this.sinceHitstop += realDt;
    this.sinceVibrate += realDt;
    if (this.hitstopLeft > 0) {
      this.hitstopLeft = Math.max(0, this.hitstopLeft - realDt);
      if (this.hitstopLeft === 0) this.hitstopScale = 1;
    }
  }

  /** Faktor für die Spielzeit: 1 normal, kleiner während der Zeitlupe. */
  get timeScale(): number {
    return this.hitstopLeft > 0 ? this.hitstopScale : 1;
  }

  /** Kameraversatz in Weltfeldern (Bildschirm-rechts, Bildschirm-oben). */
  shakeOffset(): { x: number; y: number } {
    if (!this.shakeEnabled || this.trauma <= 0) return { x: 0, y: 0 };
    const s = this.trauma * this.trauma * FEEL.maxOffset;
    return { x: s * noise(this.time * 23, 1.7), y: s * noise(this.time * 23, 9.1) };
  }
}

/** Glattes Pseudo-Rauschen im Bereich -1..1 aus überlagerten Sinuswellen. */
function noise(t: number, seed: number): number {
  return (
    (Math.sin(t + seed) * 0.5 +
      Math.sin(t * 1.93 + seed * 2.1) * 0.3 +
      Math.sin(t * 3.71 + seed * 0.7) * 0.2) /
    1
  );
}
