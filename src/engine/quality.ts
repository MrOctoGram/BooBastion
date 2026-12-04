/**
 * Leistung zur Laufzeit: misst Bildzeiten und senkt bei Bedarf die Auflösung.
 *
 * - `FrameMeter` sammelt Bildzeiten und liefert Bildrate, 95-%-Wert und schlechteste Sekunde.
 * - `QualityGovernor` schaltet stufenweise auf geringere Pixeldichte, wenn das Gerät die
 *   Zielbildrate nicht hält, und nach längerer Zeit mit Luft wieder hoch.
 *
 * Reine Logik ohne Grafik, damit sie getestet werden kann.
 * Grenzen und Begründung: docs/technik/leistungsbudget.md
 */

export const PERF = {
  /** Unter dieser Bildrate wird die Qualität gesenkt */
  downFps: 48,
  /** Über dieser Bildrate wird sie nach `upAfter` Sekunden wieder erhöht */
  upFps: 58,
  /** Sekunden, über die gemittelt wird, bevor gesenkt wird */
  downAfter: 2,
  upAfter: 10,
  /** Pixeldichte je Stufe (begrenzt durch die echte Pixeldichte des Geräts) */
  pixelRatios: [2, 1.5, 1.25, 1],
} as const;

export class FrameMeter {
  private readonly times: number[] = [];
  private readonly seconds: number[] = [];
  private secAcc = 0;
  private secFrames = 0;
  private frames = 0;
  private total = 0;

  /** Eine Bildzeit in Sekunden hinzufügen. */
  add(dt: number): void {
    if (dt <= 0 || dt > 1) return; // Sprünge (Tab im Hintergrund) nicht werten
    this.frames++;
    this.total += dt;
    this.times.push(dt);
    if (this.times.length > 240) this.times.shift();
    this.secAcc += dt;
    this.secFrames++;
    if (this.secAcc >= 1) {
      this.seconds.push(this.secFrames / this.secAcc);
      this.secAcc = 0;
      this.secFrames = 0;
    }
  }

  /** Durchschnittliche Bildrate über alles */
  get avgFps(): number {
    return this.total > 0 ? this.frames / this.total : 0;
  }

  /** Bildrate der schlechtesten vollen Sekunde */
  get worstSecondFps(): number {
    return this.seconds.length ? Math.min(...this.seconds) : this.avgFps;
  }

  /** 95 % der letzten Bilder waren schneller als dieser Wert (Millisekunden) */
  get p95Ms(): number {
    if (!this.times.length) return 0;
    const sorted = [...this.times].sort((a, b) => a - b);
    return sorted[Math.floor(sorted.length * 0.95)]! * 1000;
  }

  /** Bildrate der letzten Bilder */
  get recentFps(): number {
    if (!this.times.length) return 0;
    const n = Math.min(this.times.length, 60);
    let s = 0;
    for (let i = this.times.length - n; i < this.times.length; i++) s += this.times[i]!;
    return n / s;
  }
}

export class QualityGovernor {
  level = 0;
  private window = 0;
  private windowFrames = 0;
  private good = 0;
  /** schlechteste Stufe, die in dieser Runde nötig war */
  worstLevel = 0;

  constructor(private readonly devicePixelRatio: number) {}

  get pixelRatio(): number {
    return Math.min(this.devicePixelRatio, PERF.pixelRatios[this.level]!);
  }

  /** Höchste Stufe, die auf diesem Gerät noch einen Unterschied macht */
  private get maxLevel(): number {
    let max = 0;
    for (let i = 1; i < PERF.pixelRatios.length; i++)
      if (PERF.pixelRatios[i]! < this.devicePixelRatio) max = i;
    return max;
  }

  /**
   * Eine Bildzeit melden (Sekunden). Gibt true zurück, wenn sich die Stufe geändert hat.
   * Nur während des Spiels aufrufen, nicht in Pausen.
   */
  update(dt: number): boolean {
    if (dt <= 0 || dt > 0.5) return false;
    this.window += dt;
    this.windowFrames++;
    const fps = this.windowFrames / this.window;
    if (this.window >= PERF.downAfter) {
      const tooSlow = fps < PERF.downFps;
      const fast = fps > PERF.upFps;
      this.window = 0;
      this.windowFrames = 0;
      if (tooSlow && this.level < this.maxLevel) {
        this.level++;
        this.worstLevel = Math.max(this.worstLevel, this.level);
        this.good = 0;
        return true;
      }
      this.good = fast ? this.good + PERF.downAfter : 0;
      if (this.good >= PERF.upAfter && this.level > 0) {
        this.level--;
        this.good = 0;
        return true;
      }
    }
    return false;
  }
}
