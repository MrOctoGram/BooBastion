import type { Game, GameEvent, Phase } from './simulation';

/**
 * Rundenauswertung für den Testkreis.
 *
 * Sammelt während einer Runde ein paar Zahlen, die zeigen, wo Spieler hängen bleiben:
 * Wie lange dauert die Runde, wie lange grübeln sie in der Bauphase, wann bauen sie das
 * erste Mal, in welcher Welle verlieren sie und welche Besucher brechen durch.
 * Nichts davon verlässt das Gerät von selbst. Tester kopieren den Bericht und schicken
 * ihn mit dem Feedbackbogen (docs/playtest/feedbackbogen.md).
 */

export interface WaveStats {
  /** Hausfrieden, den diese Welle gekostet hat */
  heartLost: number;
  /** Besucher, die das Herz erreicht haben, nach Typ */
  breakthroughs: Record<string, number>;
  /** Sekunden Spielzeit, die die Welle gedauert hat */
  seconds: number;
  /** Länge des Wegs zum Spiegel (Felder), wie die Türen zu Beginn der Welle standen */
  route: number;
}

export interface RoundReport {
  version: string;
  mission: string;
  result: 'won' | 'lost' | 'aborted';
  stars: number;
  /** Wellen, die angefangen wurden */
  wavesStarted: number;
  waveCount: number;
  houseHealth: number;
  houseMax: number;
  /** echte Sekunden von Rundenstart bis Ende */
  realSeconds: number;
  /** echte Sekunden in Bauphasen (Nachdenken, Planen) */
  buildSeconds: number;
  /** echte Sekunden bis zum ersten aufgestellten Spuk, null = nie gebaut */
  firstBuildSeconds: number | null;
  /** Anteil der Wellenzeit mit Tempo ×2 (0..1) */
  fastShare: number;
  built: Record<string, number>;
  sold: number;
  scares: number;
  fled: number;
  lures: number;
  /** Treffer mit Schauerkette (2+ Arten) */
  chainHits: number;
  maxChain: number;
  /** Türen umgestellt bzw. verweigert (letzter Weg, nachts) */
  doorChanges: number;
  doorDenied: number;
  waves: WaveStats[];
  /** Gerät: Touch oder Maus, Bildschirmgröße */
  device: string;
  /** Leistung während der Wellen, falls gemessen */
  perf?: RoundPerf;
}

export interface RoundPerf {
  fpsAvg: number;
  /** Bildrate der schlechtesten Sekunde */
  fpsLow: number;
  /** Millisekunden bis zum ersten Bild */
  loadMs: number;
  /** schlechteste Qualitätsstufe, auf die das Spiel heruntergehen musste (0 = volle Qualität) */
  quality: number;
}

export class RoundStats {
  private readonly startReal: number;
  private lastReal: number;
  private buildSeconds = 0;
  private firstBuild: number | null = null;
  private waveRealSeconds = 0;
  private fastSeconds = 0;
  private built: Record<string, number> = {};
  private sold = 0;
  private scares = 0;
  private fled = 0;
  private lures = 0;
  private chainHits = 0;
  private maxChain = 0;
  private doorChanges = 0;
  private doorDenied = 0;
  private waves: WaveStats[] = [];
  private waveStartTime = 0;
  private wavesStarted = 0;
  private finished: RoundReport['result'] | null = null;
  private endReal: number | null = null;

  constructor(
    private readonly game: Game,
    private readonly meta: { version: string; device: string },
    now: number,
  ) {
    this.startReal = now;
    this.lastReal = now;
  }

  /**
   * Einmal pro Bild aufrufen: mit den Ereignissen seit dem letzten Bild,
   * der aktuellen Echtzeit in Millisekunden und dem Tempo.
   * `phaseBefore` ist die Phase vor diesen Ereignissen (für die Zeitzuordnung).
   * Pausenzeit zählt weder als Bau- noch als Wellenzeit.
   */
  record(
    events: GameEvent[],
    now: number,
    speed: number,
    phaseBefore: Phase,
    paused = false,
  ): void {
    if (this.finished) return;
    const dt = paused ? 0 : Math.max(0, (now - this.lastReal) / 1000);
    this.lastReal = now;
    if (phaseBefore === 'build') this.buildSeconds += dt;
    if (phaseBefore === 'wave') {
      this.waveRealSeconds += dt;
      if (speed > 1) this.fastSeconds += dt;
    }

    for (const e of events) {
      switch (e.kind) {
        case 'build':
          this.built[e.hauntId] = (this.built[e.hauntId] ?? 0) + 1;
          if (this.firstBuild === null) this.firstBuild = (now - this.startReal) / 1000;
          break;
        case 'sell':
          this.sold++;
          break;
        case 'scare':
          this.scares++;
          if (e.chain >= 2) this.chainHits++;
          this.maxChain = Math.max(this.maxChain, e.chain);
          break;
        case 'lure':
          this.lures++;
          break;
        case 'flee':
          this.fled++;
          break;
        case 'door':
          this.doorChanges++;
          break;
        case 'doorDenied':
          this.doorDenied++;
          break;
        case 'waveStart':
          this.wavesStarted = Math.max(this.wavesStarted, e.wave + 1);
          this.waveStartTime = this.game.time;
          this.currentWave().route = Math.round(this.game.path.length);
          break;
        case 'heart': {
          const w = this.currentWave();
          w.heartLost += e.cost;
          w.breakthroughs[e.visitorType] = (w.breakthroughs[e.visitorType] ?? 0) + 1;
          break;
        }
        case 'waveEnd':
          this.currentWave().seconds = round1(this.game.time - this.waveStartTime);
          break;
        case 'won':
        case 'lost':
          this.currentWave().seconds = round1(this.game.time - this.waveStartTime);
          this.finish(e.kind, now);
          break;
      }
    }
  }

  private currentWave(): WaveStats {
    const index = Math.max(0, this.wavesStarted - 1);
    while (this.waves.length <= index)
      this.waves.push({ heartLost: 0, breakthroughs: {}, seconds: 0, route: 0 });
    return this.waves[index]!;
  }

  /** Runde abschließen, z. B. weil neu gestartet wird. */
  finish(result: RoundReport['result'], now: number): void {
    if (this.finished) return;
    this.finished = result;
    this.endReal = now;
  }

  get isFinished(): boolean {
    return this.finished !== null;
  }

  report(now: number, perf?: RoundPerf): RoundReport {
    const g = this.game;
    const end = this.endReal ?? now;
    return {
      version: this.meta.version,
      mission: g.mission.id,
      result: this.finished ?? 'aborted',
      stars: g.stars(),
      wavesStarted: this.wavesStarted,
      waveCount: g.waveCount,
      houseHealth: g.houseHealth,
      houseMax: g.mission.houseHealth,
      realSeconds: Math.round((end - this.startReal) / 1000),
      buildSeconds: Math.round(this.buildSeconds),
      firstBuildSeconds: this.firstBuild === null ? null : Math.round(this.firstBuild),
      fastShare: this.waveRealSeconds > 0 ? round2(this.fastSeconds / this.waveRealSeconds) : 0,
      built: { ...this.built },
      sold: this.sold,
      scares: this.scares,
      fled: this.fled,
      lures: this.lures,
      chainHits: this.chainHits,
      maxChain: this.maxChain,
      doorChanges: this.doorChanges,
      doorDenied: this.doorDenied,
      waves: this.waves.map((w) => ({ ...w, breakthroughs: { ...w.breakthroughs } })),
      device: this.meta.device,
      perf,
    };
  }
}

const round1 = (n: number) => Math.round(n * 10) / 10;
const round2 = (n: number) => Math.round(n * 100) / 100;

/** Minuten:Sekunden, z. B. 3:07 */
export function formatDuration(seconds: number): string {
  const s = Math.max(0, Math.round(seconds));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

/**
 * Kompakte, maschinenlesbare Zeile für den Bericht. Kurz genug für WhatsApp,
 * eindeutig genug, um mehrere Berichte später in einer Tabelle auszuwerten.
 */
export function compactLine(r: RoundReport): string {
  const built = Object.entries(r.built)
    .map(([k, v]) => `${k}${v}`)
    .join('+');
  const breaks = r.waves
    .map((w, i) => {
      const b = Object.entries(w.breakthroughs)
        .map(([k, v]) => `${k}${v}`)
        .join('+');
      return b ? `W${i + 1}:${b}` : '';
    })
    .filter(Boolean)
    .join(' ');
  return [
    `v${r.version}`,
    r.mission,
    r.result,
    `W${r.wavesStarted}/${r.waveCount}`,
    `HP${r.houseHealth}/${r.houseMax}`,
    `t${formatDuration(r.realSeconds)}`,
    `bau${formatDuration(r.buildSeconds)}`,
    `erst${r.firstBuildSeconds ?? '-'}s`,
    `x2:${Math.round(r.fastShare * 100)}%`,
    `kette${r.maxChain}/${r.chainHits}`,
    `verk${r.sold}`,
    `tür${r.doorChanges}/${r.doorDenied}`,
    `weg:${r.waves.map((w) => w.route).join('-') || '-'}`,
    built ? `spuk:${built}` : 'spuk:-',
    breaks ? `durch:${breaks}` : 'durch:-',
    r.perf
      ? `fps${r.perf.fpsAvg}/${r.perf.fpsLow} q${r.perf.quality} lade${(r.perf.loadMs / 1000).toFixed(1)}s`
      : 'fps-',
    r.device,
  ].join(' | ');
}
