import { hauntById, MAPS, occasionById, visitorById } from './content';
import { canClose, findRoute } from './navigation';
import { Path } from './path';
import { roomAt } from './rooms';
import {
  SCARE_TYPES,
  type HauntDef,
  type MapDef,
  type MissionDef,
  type OccasionDef,
  type Reaction,
  type RoomDef,
  type ScareType,
  type VisitDef,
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
  /** Panik steckt nur Gruppenmitglieder in diesem Umkreis (Felder) an */
  panicRadius: 4,
  /** Spukwesen im passenden Raum wirken stärker, in einem fremden Raum schwächer */
  roomFit: 1.25,
  roomMisfit: 0.65,
} as const;

export type Phase = 'build' | 'wave' | 'won' | 'lost';
export type VisitorState = 'walking' | 'fascinated' | 'fleeing' | 'gone';

export interface Visitor {
  id: number;
  def: VisitorDef;
  /** Eigener Weg: so wie die Türen standen, als der Besucher hereinkam */
  path: Path;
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
  /** Besuchsgruppe (0 = allein, z. B. im Leistungstest) */
  party: number;
  /** führt die Gruppe an (erstes Mitglied) */
  leader: boolean;
}

/** Eine Besuchsgruppe im Haus: läuft zusammen, Panik steckt an. */
export interface Party {
  id: number;
  occasion: OccasionDef;
  /** Wann die Anführerin geflohen ist, sonst null */
  leaderlessSince: number | null;
}

export interface Haunt {
  id: number;
  def: HauntDef;
  slot: number;
  readyAt: number;
  /** steht in einem passenden Raum (siehe `HauntDef.rooms`) */
  fits: boolean;
  /** Wirkungsfaktor durch den Raum: RULES.roomFit oder RULES.roomMisfit */
  power: number;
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
  | {
      kind: 'fire';
      haunt: number;
      hauntId: string;
      type: ScareType;
      slot: number;
      targets: number[];
    }
  | { kind: 'door'; door: number; open: boolean; length: number; delta: number }
  | { kind: 'doorDenied'; door: number; reason: DoorDenied }
  | { kind: 'build'; haunt: number; slot: number; hauntId: string; fits: boolean }
  | { kind: 'sell'; slot: number; hauntId: string; value: number }
  | { kind: 'flee'; visitor: number; reward: number; chain: number; panic?: boolean }
  | { kind: 'panic'; visitor: number; party: number; amount: number }
  | { kind: 'knock'; party: number; occasion: string }
  | { kind: 'heart'; visitor: number; visitorType: string; cost: number }
  | { kind: 'waveStart'; wave: number }
  | { kind: 'waveEnd'; wave: number; bonus: number }
  | { kind: 'won' }
  | { kind: 'lost' };

/**
 * Warum eine Tür nicht umgestellt werden kann:
 * `lastWay` = letzter offener Weg zum Spiegel, `night` = Besucher sind im Haus,
 * `fixed` = die Haustür, `over` = Nacht vorbei.
 */
export type DoorDenied = 'lastWay' | 'night' | 'fixed' | 'over';

interface PendingSpawn {
  at: number;
  visitor: string;
  party: number;
  leader: boolean;
  /** seitlicher Platz in der Gruppe */
  slot: number;
}

/** Die komplette Spielrunde einer Mission. Läuft in festen Zeitschritten über `step(dt)`. */
export class Game {
  readonly mission: MissionDef;
  readonly map: MapDef;
  /** Aktueller Weg vom Eingang zum Spiegel, folgt den offenen Türen */
  path: Path;
  /** Offen-Zustand jeder Tür, gleiche Reihenfolge wie `map.doors` */
  readonly doorsOpen: boolean[];
  phase: Phase = 'build';
  /** Index der nächsten bzw. laufenden Welle (0-basiert) */
  wave = 0;
  time = 0;
  shivers: number;
  energy = 0;
  houseHealth: number;
  visitors: Visitor[] = [];
  parties = new Map<number, Party>();
  haunts: (Haunt | null)[];
  private nextId = 1;
  private pending: PendingSpawn[] = [];
  private events: GameEvent[] = [];
  /** Endlos-Modus für den Leistungstest: Besucher kommen immer wieder */
  endless = false;
  /** Zufallszahl dieser Nacht: bestimmt, wie die Räume eingerichtet sind (src/game/rooms.ts) */
  readonly seed: number;

  constructor(mission: MissionDef, options: { seed?: number } = {}) {
    this.mission = mission;
    this.seed = options.seed ?? Math.floor(Math.random() * 2 ** 31);
    const map = MAPS[mission.map];
    if (!map) throw new Error(`Unbekannte Karte: ${mission.map}`);
    this.map = map;
    this.doorsOpen = map.doors.map((d) => !d.closed || !!d.fixed);
    const route = findRoute(map, this.doorsOpen);
    if (!route) throw new Error(`Karte ${map.id}: kein Weg zum Spiegel`);
    this.path = new Path(route);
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
    const fits = this.fits(slot, hauntId);
    const haunt: Haunt = {
      id: this.nextId++,
      def,
      slot,
      readyAt: this.time,
      fits,
      power: fits ? RULES.roomFit : RULES.roomMisfit,
    };
    this.haunts[slot] = haunt;
    this.events.push({ kind: 'build', haunt: haunt.id, slot, hauntId, fits });
    return haunt;
  }

  /** Raum, in dem ein Bauplatz liegt. */
  roomOf(slot: number): RoomDef | undefined {
    const s = this.map.slots[slot];
    return s ? roomAt(this.map, s.x, s.z) : undefined;
  }

  /** Passt dieses Spukwesen in den Raum des Bauplatzes? */
  fits(slot: number, hauntId: string): boolean {
    const room = this.roomOf(slot);
    return room !== undefined && hauntById(hauntId).rooms.includes(room.kind);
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

  /** Warum diese Tür gerade nicht umgestellt werden kann, oder null, wenn es geht. */
  doorBlocked(door: number): DoorDenied | null {
    const def = this.map.doors[door];
    if (!def || def.fixed) return 'fixed';
    if (this.phase === 'won' || this.phase === 'lost') return 'over';
    if (this.phase !== 'build') return 'night';
    if (this.doorsOpen[door] && !canClose(this.map, this.doorsOpen, door)) return 'lastWay';
    return null;
  }

  /**
   * Tür öffnen oder schließen. Geht nur vor dem Klopfen bzw. zwischen den Stunden,
   * und nie so, dass kein Weg mehr zum Spiegel führt. Liefert true, wenn umgestellt.
   */
  toggleDoor(door: number): boolean {
    const denied = this.doorBlocked(door);
    if (denied) {
      this.events.push({ kind: 'doorDenied', door, reason: denied });
      return false;
    }
    const before = this.path.length;
    this.doorsOpen[door] = !this.doorsOpen[door];
    this.path = new Path(findRoute(this.map, this.doorsOpen)!);
    this.events.push({
      kind: 'door',
      door,
      open: this.doorsOpen[door]!,
      length: this.path.length,
      delta: this.path.length - before,
    });
    return true;
  }

  startWave(): boolean {
    if (this.phase !== 'build') return false;
    const hour = this.mission.waves[this.wave];
    if (!hour) return false;
    this.phase = 'wave';
    this.pending = [];
    for (const visit of hour.visits) this.pending.push(...this.scheduleVisit(visit, this.time));
    this.pending.sort((a, b) => a.at - b.at);
    this.events.push({ kind: 'waveStart', wave: this.wave });
    return true;
  }

  /** Nur für den Leistungstest: `count` Besucher auf einmal ins Haus schicken. */
  spawnBurst(visitorId: string, count: number): void {
    for (let i = 0; i < count; i++) {
      this.pending.push({
        at: this.time + i * 0.15,
        visitor: visitorId,
        party: 0,
        leader: false,
        slot: i,
      });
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
    for (const p of due) this.spawn(visitorById(p.visitor), p);
  }

  /** Plant einen Besuch: eine Gruppe kommt dicht hintereinander durch die Tür. */
  private scheduleVisit(visit: VisitDef, now: number): PendingSpawn[] {
    const occasion = occasionById(visit.occasion);
    const party: Party = { id: this.nextId++, occasion, leaderlessSince: null };
    this.parties.set(party.id, party);
    const out: PendingSpawn[] = [];
    let i = 0;
    for (const m of visit.members) {
      for (let c = 0; c < m.count; c++, i++) {
        out.push({
          at: now + visit.delay + i * occasion.spacing,
          visitor: m.visitor,
          party: party.id,
          leader: i === 0,
          slot: i,
        });
      }
    }
    if (out[0]) out[0].at = Math.max(now, out[0].at);
    return out;
  }

  private spawn(def: VisitorDef, p: PendingSpawn): void {
    const id = this.nextId++;
    const path = this.path;
    const start = path.at(0);
    if (p.leader) {
      const party = this.parties.get(p.party);
      if (party) this.events.push({ kind: 'knock', party: party.id, occasion: party.occasion.id });
    }
    // Gruppen gehen versetzt nebeneinander: links, rechts, Mitte …
    const lane = p.party ? [0, -0.28, 0.28, -0.14, 0.14, 0][p.slot % 6]! : 0;
    this.visitors.push({
      id,
      def,
      path,
      courage: def.courage,
      dist: 0,
      state: 'walking',
      party: p.party,
      leader: p.leader,
      offset: p.party ? lane : (((id * 7919) % 100) / 100 - 0.5) * 0.7,
      fascinatedUntil: 0,
      slowUntil: 0,
      slowFactor: 1,
      lureSeen: new Set(),
      lastHitByType: {},
      habituation: {},
      ...start,
    });
  }

  /** Tempo der Gruppe: Wer zusammen kommt, geht im Schritt des Langsamsten. */
  private groupSpeed(): Map<number, number> {
    const out = new Map<number, number>();
    for (const v of this.visitors) {
      if (!v.party || v.state === 'fleeing' || v.state === 'gone') continue;
      out.set(v.party, Math.min(out.get(v.party) ?? Infinity, v.def.speed));
    }
    return out;
  }

  private moveVisitors(dt: number): void {
    const groupSpeed = this.groupSpeed();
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
        const party = v.party ? this.parties.get(v.party) : undefined;
        // Ohne Anführerin laufen die anderen ratlos und langsamer weiter
        const lost =
          party?.leaderlessSince != null && party.occasion.leaderlessSlow
            ? 1 - party.occasion.leaderlessSlow
            : 1;
        const base = Math.min(v.def.speed, groupSpeed.get(v.party) ?? v.def.speed);
        v.dist += base * slow * lost * dt;
        if (v.dist >= v.path.length) {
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
      const p = v.path.at(v.dist);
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
      this.events.push({
        kind: 'fire',
        haunt: h.id,
        hauntId: h.def.id,
        type: h.def.type,
        slot: h.slot,
        targets: targets.map((t) => t.id),
      });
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

    const amount = h.def.damage * h.power * reaction * (1 - habituation) * chainMult;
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

    if (v.courage <= 0 && v.state !== 'fleeing') this.flee(v, chain, false);
  }

  /** Jemand rennt davon. Panik steckt die eigene Gruppe an, das kann weitere mitreißen. */
  private flee(v: Visitor, chain: number, panic: boolean): void {
    v.courage = 0;
    v.state = 'fleeing';
    const reward = v.def.reward + (chain >= 2 ? chain : 0);
    this.shivers += reward;
    this.events.push({ kind: 'flee', visitor: v.id, reward, chain, panic });
    const party = v.party ? this.parties.get(v.party) : undefined;
    if (!party) return;
    if (v.leader && party.leaderlessSince === null) party.leaderlessSince = this.time;
    if (party.occasion.panic <= 0) return;
    for (const other of this.visitors) {
      if (other.party !== v.party || other === v) continue;
      if (other.state !== 'walking' && other.state !== 'fascinated') continue;
      // nur wer in der Nähe ist, sieht die Flucht
      if ((other.x - v.x) ** 2 + (other.z - v.z) ** 2 > RULES.panicRadius ** 2) continue;
      const amount = other.def.courage * party.occasion.panic;
      other.courage -= amount;
      this.events.push({ kind: 'panic', visitor: other.id, party: party.id, amount });
      if (other.courage <= 0) this.flee(other, 0, true);
    }
  }

  private cleanup(): void {
    if (this.visitors.some((v) => v.state === 'gone')) {
      this.visitors = this.visitors.filter((v) => v.state !== 'gone');
    }
    if (this.parties.size > 0 && this.pending.length === 0 && this.visitors.length === 0) {
      this.parties.clear();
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
    for (const hour of this.mission.waves)
      for (const visit of hour.visits) for (const m of visit.members) ids.add(m.visitor);
    return [...ids];
  }

  /** Zusammenfassung einer Stunde: Besuchertyp und Anzahl. */
  waveSummary(index: number): { visitor: string; count: number }[] {
    const counts = new Map<string, number>();
    for (const visit of this.mission.waves[index]?.visits ?? [])
      for (const m of visit.members) counts.set(m.visitor, (counts.get(m.visitor) ?? 0) + m.count);
    return [...counts].map(([visitor, count]) => ({ visitor, count }));
  }

  /** Die Besuche einer Stunde mit Anlass, für Gästebuch und Ankündigung. */
  visitsOf(index: number): VisitDef[] {
    return this.mission.waves[index]?.visits ?? [];
  }

  /** Uhrzeit einer Stunde; nach der letzten kommt das Morgengrauen. */
  clock(index: number): string {
    return this.mission.waves[index]?.time ?? this.mission.dawn;
  }

  /** Wie kräftig das Herz des Hauses noch schlägt (0..1). */
  get heartStrength(): number {
    return Math.max(0, Math.min(1, this.houseHealth / this.mission.houseHealth));
  }
}
