import { hauntById, MAPS, visitorById } from './content';
import { Path } from './path';
import {
  SCARE_TYPES,
  type HauntDef,
  type MapDef,
  type MissionDef,
  type Reaction,
  type ScareType,
  type SpawnGroup,
  type VisitorDef,
} from './types';

/** Regeln aus dem Gesamtkonzept, Abschnitt 4. */
export const RULES = {
  /** Zeitfenster für Schauerketten in Sekunden */
  chainWindow: 3,
  /** Bonus nach Anzahl verschiedener Arten im Fenster (Index = Anzahl) */
  chainMultiplier: [1, 1, 1.5, 2, 3],
  /** Spukenergie pro Kettenstufe über 1 */
  chainEnergy: 4,
  maxEnergy: 100,
  /** Gewöhnung: jeder weitere Treffer derselben Art wirkt 15 % schwächer, höchstens 45 % */
  habituationStep: 0.15,
  habituationMax: 0.45,
  habituationReset: 6,
  /** Köder: so lange bleibt ein Besucher fasziniert stehen */
  lureDuration: 3,
  /** Fliehende rennen schneller zurück */
  fleeSpeedFactor: 2.2,
  /** Erstattung beim Abbauen */
  refund: 0.7,
} as const;

export type Phase = 'build' | 'wave' | 'won' | 'lost';
export type VisitorState = 'walking' | 'fascinated' | 'fleeing' | 'gone';

export interface Visitor {
  id: number;
  def: VisitorDef;
  courage: number;
  dist: number;
  state: VisitorState;
  /** seitlicher Versatz, damit Gruppen nicht exakt übereinander laufen */
  offset: number;
  fascinatedUntil: number;
  slowUntil: number;
  slowFactor: number;
  lureSeen: Set<number>;
  lastHitByType: Partial<Record<ScareType, number>>;
  habituation: Partial<Record<ScareType, number>>;
  x: number;
  z: number;
  dx: number;
  dz: number;
}

export interface Haunt {
  id: number;
  def: HauntDef;
  slot: number;
  readyAt: number;
}

export type GameEvent =
  | {
      kind: 'scare';
      visitor: number;
      haunt: number;
      type: ScareType;
      amount: number;
      reaction: Reaction;
      chain: number;
      habituated: boolean;
    }
  | { kind: 'lure'; visitor: number; haunt: number; type: ScareType }
  | { kind: 'fire'; haunt: number; targets: number[] }
  | { kind: 'build'; haunt: number; slot: number; hauntId: string }
  | { kind: 'sell'; slot: number; hauntId: string; value: number }
  | { kind: 'flee'; visitor: number; reward: number; chain: number }
  | { kind: 'heart'; visitor: number; visitorType: string; cost: number }
  | { kind: 'waveStart'; wave: number }
  | { kind: 'waveEnd'; wave: number; bonus: number }
  | { kind: 'won' }
  | { kind: 'lost' };

interface PendingSpawn {
  at: number;
  visitor: string;
}

/** Die komplette Spielrunde einer Mission. Läuft in festen Zeitschritten über `step(dt)`. */
export class Game {
  readonly mission: MissionDef;
  readonly map: MapDef;
  readonly path: Path;
  phase: Phase = 'build';
  /** Index der nächsten bzw. laufenden Welle (0-basiert) */
  wave = 0;
  time = 0;
  shivers: number;
  energy = 0;
  houseHealth: number;
  visitors: Visitor[] = [];
  haunts: (Haunt | null)[];
  private nextId = 1;
  private pending: PendingSpawn[] = [];
  private events: GameEvent[] = [];
  /** Endlos-Modus für den Leistungstest: Besucher kommen immer wieder */
  endless = false;

  constructor(mission: MissionDef) {
    this.mission = mission;
    const map = MAPS[mission.map];
    if (!map) throw new Error(`Unbekannte Karte: ${mission.map}`);
    this.map = map;
    this.path = new Path(map.path);
    this.shivers = mission.startShivers;
    this.houseHealth = mission.houseHealth;
    this.haunts = map.slots.map(() => null);
  }

  get waveCount(): number {
    return this.mission.waves.length;
  }

  /** Holt alle Ereignisse seit dem letzten Aufruf (für Grafik und Ton). */
  drainEvents(): GameEvent[] {
    const out = this.events;
    this.events = [];
    return out;
  }

  canBuild(slot: number, hauntId: string): boolean {
    if (this.phase === 'won' || this.phase === 'lost') return false;
    return this.haunts[slot] === null && this.shivers >= hauntById(hauntId).cost;
  }

  build(slot: number, hauntId: string): Haunt | null {
    if (!this.canBuild(slot, hauntId)) return null;
    const def = hauntById(hauntId);
    this.shivers -= def.cost;
    const haunt: Haunt = { id: this.nextId++, def, slot, readyAt: this.time };
    this.haunts[slot] = haunt;
    this.events.push({ kind: 'build', haunt: haunt.id, slot, hauntId });
    return haunt;
  }

  sellValue(slot: number): number {
    const h = this.haunts[slot];
    return h ? Math.floor(h.def.cost * RULES.refund) : 0;
  }

  sell(slot: number): void {
    const value = this.sellValue(slot);
    const h = this.haunts[slot];
    if (!h) return;
    this.shivers += value;
    this.haunts[slot] = null;
    this.events.push({ kind: 'sell', slot, hauntId: h.def.id, value });
  }

  startWave(): boolean {
    if (this.phase !== 'build') return false;
    const groups = this.mission.waves[this.wave];
    if (!groups) return false;
    this.phase = 'wave';
    this.pending = scheduleWave(groups, this.time);
    this.events.push({ kind: 'waveStart', wave: this.wave });
    return true;
  }

  /** Nur für den Leistungstest: `count` Besucher auf einmal ins Haus schicken. */
  spawnBurst(visitorId: string, count: number): void {
    for (let i = 0; i < count; i++) {
      this.pending.push({ at: this.time + i * 0.15, visitor: visitorId });
    }
    this.phase = 'wave';
  }

  step(dt: number): void {
    if (this.phase === 'won' || this.phase === 'lost') return;
    this.time += dt;
    this.spawnDue();
    this.moveVisitors(dt);
    this.fireHaunts();
    this.cleanup();
    this.checkWaveEnd();
  }

  private spawnDue(): void {
    if (this.pending.length === 0) return;
    const due = this.pending.filter((p) => p.at <= this.time);
    if (due.length === 0) return;
    this.pending = this.pending.filter((p) => p.at > this.time);
    for (const p of due) this.spawn(visitorById(p.visitor));
  }

  private spawn(def: VisitorDef): void {
    const id = this.nextId++;
    const start = this.path.at(0);
    this.visitors.push({
      id,
      def,
      courage: def.courage,
      dist: 0,
      state: 'walking',
      offset: (((id * 7919) % 100) / 100 - 0.5) * 0.7,
      fascinatedUntil: 0,
      slowUntil: 0,
      slowFactor: 1,
      lureSeen: new Set(),
      lastHitByType: {},
      habituation: {},
      ...start,
    });
  }

  private moveVisitors(dt: number): void {
    for (const v of this.visitors) {
      if (v.state === 'gone') continue;
      if (v.state === 'fascinated') {
        if (this.time >= v.fascinatedUntil) v.state = 'walking';
        else continue;
      }
      if (v.state === 'fleeing') {
        v.dist -= v.def.speed * RULES.fleeSpeedFactor * dt;
        if (v.dist <= 0) v.state = 'gone';
      } else {
        const slow = this.time < v.slowUntil ? v.slowFactor : 1;
        v.dist += v.def.speed * slow * dt;
        if (v.dist >= this.path.length) {
          v.state = 'gone';
          this.houseHealth = Math.max(0, this.houseHealth - v.def.heartCost);
          this.events.push({
            kind: 'heart',
            visitor: v.id,
            visitorType: v.def.id,
            cost: v.def.heartCost,
          });
        }
      }
      const p = this.path.at(v.dist);
      // seitlicher Versatz senkrecht zur Laufrichtung
      v.x = p.x - p.dz * v.offset;
      v.z = p.z + p.dx * v.offset;
      const dir = v.state === 'fleeing' ? -1 : 1;
      v.dx = p.dx * dir;
      v.dz = p.dz * dir;
    }
  }

  private inRange(h: Haunt): Visitor[] {
    const slot = this.map.slots[h.slot]!;
    const r2 = h.def.range * h.def.range;
    return this.visitors.filter(
      (v) =>
        (v.state === 'walking' || v.state === 'fascinated') &&
        (v.x - slot.x) ** 2 + (v.z - slot.z) ** 2 <= r2,
    );
  }

  /** Zielwahl: zuerst wer Angst vor dieser Art hat, dann Köder-Erstkontakt, dann der Rest. */
  private priority(v: Visitor, h: Haunt): number {
    const r = v.def.reactions[h.def.type];
    if (r === 'lure') return v.lureSeen.has(h.id) ? -1 : 2.5;
    return r === 2 ? 3 : r === 1 ? 2 : 1;
  }

  private fireHaunts(): void {
    for (const h of this.haunts) {
      if (!h || this.time < h.readyAt) continue;
      const candidates = this.inRange(h).filter((v) => this.priority(v, h) >= 0);
      if (candidates.length === 0) continue;
      let targets: Visitor[];
      if (h.def.area) {
        targets = candidates;
      } else {
        candidates.sort((a, b) => this.priority(b, h) - this.priority(a, h) || b.dist - a.dist);
        targets = [candidates[0]!];
      }
      h.readyAt = this.time + h.def.cooldown;
      this.events.push({ kind: 'fire', haunt: h.id, targets: targets.map((t) => t.id) });
      for (const v of targets) this.scare(v, h);
    }
  }

  /** Ein Schrecken trifft einen Besucher. Öffentlich für Tests. */
  scare(v: Visitor, h: Haunt): void {
    const type = h.def.type;
    const reaction = v.def.reactions[type];
    if (reaction === 'lure') {
      if (!v.lureSeen.has(h.id)) {
        v.lureSeen.add(h.id);
        v.state = 'fascinated';
        v.fascinatedUntil = this.time + RULES.lureDuration;
        this.events.push({ kind: 'lure', visitor: v.id, haunt: h.id, type });
      }
      return;
    }

    // Gewöhnung an dieselbe Art
    const last = v.lastHitByType[type];
    let stacks = v.habituation[type] ?? 0;
    if (last === undefined || this.time - last > RULES.habituationReset) stacks = 0;
    const habituation = Math.min(RULES.habituationMax, stacks * RULES.habituationStep);
    v.habituation[type] = stacks + 1;
    v.lastHitByType[type] = this.time;

    // Schauerkette: verschiedene Arten innerhalb des Zeitfensters
    const chain = SCARE_TYPES.filter((t) => {
      const at = v.lastHitByType[t];
      return at !== undefined && this.time - at <= RULES.chainWindow;
    }).length;
    const chainMult = RULES.chainMultiplier[chain] ?? 1;
    const isNewChainStep = chain >= 2 && stacks === 0;
    if (isNewChainStep) {
      this.energy = Math.min(RULES.maxEnergy, this.energy + RULES.chainEnergy * (chain - 1));
    }

    const amount = h.def.damage * reaction * (1 - habituation) * chainMult;
    v.courage -= amount;
    if (h.def.slow && h.def.slowDuration) {
      v.slowFactor = 1 - h.def.slow;
      v.slowUntil = this.time + h.def.slowDuration;
    }
    this.events.push({
      kind: 'scare',
      visitor: v.id,
      haunt: h.id,
      type,
      amount,
      reaction,
      chain,
      habituated: habituation > 0,
    });

    if (v.courage <= 0 && v.state !== 'fleeing') {
      v.courage = 0;
      v.state = 'fleeing';
      const reward = v.def.reward + (chain >= 2 ? chain : 0);
      this.shivers += reward;
      this.events.push({ kind: 'flee', visitor: v.id, reward, chain });
    }
  }

  private cleanup(): void {
    if (this.visitors.some((v) => v.state === 'gone')) {
      this.visitors = this.visitors.filter((v) => v.state !== 'gone');
    }
    if (this.houseHealth <= 0) {
      this.phase = 'lost';
      this.events.push({ kind: 'lost' });
    }
  }

  private checkWaveEnd(): void {
    if (this.phase !== 'wave' || this.pending.length > 0) return;
    if (this.visitors.some((v) => v.state !== 'fleeing')) return;
    if (this.endless) {
      this.spawnBurst('kids', 20);
      return;
    }
    const finished = this.wave;
    this.wave++;
    if (this.wave >= this.waveCount) {
      this.phase = 'won';
      this.events.push({ kind: 'won' });
      return;
    }
    this.phase = 'build';
    const bonus = this.mission.waveBonus;
    this.shivers += bonus;
    this.events.push({ kind: 'waveEnd', wave: finished, bonus });
  }

  /** Sterne nach dem Sieg: 3 bei fast vollem Hausfrieden. */
  stars(): number {
    if (this.phase !== 'won') return 0;
    const share = this.houseHealth / this.mission.houseHealth;
    return share >= 0.9 ? 3 : share >= 0.5 ? 2 : 1;
  }

  visitorTypesInMission(): string[] {
    const ids = new Set<string>();
    for (const wave of this.mission.waves) for (const g of wave) ids.add(g.visitor);
    return [...ids];
  }

  /** Zusammenfassung einer Welle: Besuchertyp und Anzahl. */
  waveSummary(index: number): { visitor: string; count: number }[] {
    const counts = new Map<string, number>();
    for (const g of this.mission.waves[index] ?? []) {
      counts.set(g.visitor, (counts.get(g.visitor) ?? 0) + g.count);
    }
    return [...counts].map(([visitor, count]) => ({ visitor, count }));
  }
}

function scheduleWave(groups: SpawnGroup[], now: number): PendingSpawn[] {
  const out: PendingSpawn[] = [];
  for (const g of groups) {
    for (let i = 0; i < g.count; i++) {
      out.push({ at: now + g.delay + i * g.interval, visitor: g.visitor });
    }
  }
  return out.sort((a, b) => a.at - b.at);
}
