import type { Game, GameEvent, Visitor } from './simulation';

/**
 * Reaktionen der Besuchergruppen: Wer sagt wann was, wer zuckt zusammen, wann rückt eine Gruppe
 * zusammen. Reine Logik ohne Grafik und Ton, damit sie testbar bleibt; Grafik (Zusammenrücken,
 * Hüpfer), Ton (Stimmen) und Sprechblasen lesen nur das Ergebnis.
 *
 * Texte stehen in den Sprachdateien unter `say.<art>.<n>` (für alle) und
 * `say.<art>.<besuchertyp>.<n>` bzw. `say.greet.<anlass>.<n>` (passend zur Figur oder zum Anlass).
 */

export type ReactionKind =
  /** Anklopfen: die Anführerin sagt etwas zum Anlass */
  | 'greet'
  /** heftiger Treffer: Zusammenzucken mit kurzem „Ah!“ */
  | 'yelp'
  /** Treffer, der kaum wirkt: abgebrühter Kommentar */
  | 'shrug'
  /** Köder: verzaubert stehen bleiben */
  | 'awe'
  /** Jemand aus der Gruppe rennt davon, Panik steckt an */
  | 'panic';

export interface VisitorReaction {
  visitor: number;
  party: number;
  kind: ReactionKind;
  /** Sprachschlüssel für die Sprechblase oder null (nur Ton/Bewegung) */
  line: string | null;
  /** Wie stark die Gruppe zusammenrückt (0..1) */
  huddle: number;
  /** Stimme hörbar machen? (Begrenzt, damit es nicht durcheinanderredet) */
  voice: boolean;
}

/** Abstände in Sekunden Spielzeit, damit Blasen und Stimmen nicht überhandnehmen. */
export const REACTION_RULES = {
  /** pro Gruppe höchstens eine Sprechblase in diesem Abstand */
  partyLineGap: 3.5,
  /** insgesamt höchstens eine neue Sprechblase in diesem Abstand */
  lineGap: 1.1,
  /** pro Besucher höchstens eine Stimme in diesem Abstand */
  voiceGap: 1.2,
  /** Wahrscheinlichkeit für eine Sprechblase je Anlass */
  lineChance: { greet: 1, yelp: 0.55, shrug: 0.3, awe: 0.8, panic: 0.75 } as Record<
    ReactionKind,
    number
  >,
  huddle: { greet: 0, yelp: 0.45, shrug: 0, awe: 0, panic: 1 } as Record<ReactionKind, number>,
};

export class Reactor {
  private readonly lastPartyLine = new Map<number, number>();
  private readonly lastVoice = new Map<number, number>();
  private lastLine = -Infinity;
  /** Angeklopft, aber die Anführerin ist noch nicht durch die Tür: Begrüßung wartet */
  private readonly pendingGreet = new Map<number, { occasion: string; at: number }>();

  /**
   * @param hasKey prüft, ob es einen Sprachschlüssel gibt (Texte sind datengetrieben)
   * @param random Zufallsquelle (für Tests austauschbar)
   */
  constructor(
    private readonly hasKey: (key: string) => boolean,
    private readonly random: () => number = Math.random,
  ) {}

  process(events: GameEvent[], game: Game): VisitorReaction[] {
    const out: VisitorReaction[] = [];
    const now = game.time;
    const find = (id: number) => game.visitors.find((v) => v.id === id);
    const queue: GameEvent[] = [];
    for (const e of events)
      if (e.kind === 'knock') this.pendingGreet.set(e.party, { occasion: e.occasion, at: now });
    for (const [party, greet] of this.pendingGreet) {
      const leader = game.visitors.find((x) => x.party === party && x.leader);
      if (!leader) {
        // Gruppe ist schon wieder weg (oder kam nie): nicht ewig warten
        if (now - greet.at > 20) this.pendingGreet.delete(party);
        continue;
      }
      this.pendingGreet.delete(party);
      if (leader.state === 'walking')
        queue.push({ kind: 'knock', party, occasion: greet.occasion });
    }
    for (const e of [...queue, ...events.filter((x) => x.kind !== 'knock')]) {
      let v: Visitor | undefined;
      let kind: ReactionKind | null = null;
      let context = '';
      if (e.kind === 'knock') {
        v = game.visitors.find((x) => x.party === e.party && x.leader);
        kind = 'greet';
        context = e.occasion;
      } else if (e.kind === 'scare') {
        v = find(e.visitor);
        if (!v || v.state === 'fleeing') continue;
        if (e.reaction === 2 && !e.habituated) kind = 'yelp';
        else if (e.reaction === 0.5 || e.habituated) kind = 'shrug';
      } else if (e.kind === 'lure') {
        v = find(e.visitor);
        kind = 'awe';
      } else if (e.kind === 'panic') {
        v = find(e.visitor);
        kind = 'panic';
      }
      if (!v || !kind) continue;
      if (kind !== 'greet') context = v.def.id;

      const party = v.party;
      const lineAllowed =
        now - this.lastLine >= REACTION_RULES.lineGap &&
        now - (this.lastPartyLine.get(party) ?? -Infinity) >= REACTION_RULES.partyLineGap &&
        this.random() < REACTION_RULES.lineChance[kind];
      const line = lineAllowed ? this.pickLine(kind, context) : null;
      if (line) {
        this.lastLine = now;
        this.lastPartyLine.set(party, now);
      }
      const voiceAllowed = now - (this.lastVoice.get(v.id) ?? -Infinity) >= REACTION_RULES.voiceGap;
      // Abgebrühte murren nur, wenn sie auch etwas sagen
      const voice = voiceAllowed && (kind !== 'shrug' || line !== null);
      if (voice) this.lastVoice.set(v.id, now);
      const huddle = party ? REACTION_RULES.huddle[kind] : 0;
      if (!line && !voice && huddle === 0) continue;
      out.push({ visitor: v.id, party, kind, line, huddle, voice });
    }
    return out;
  }

  /** Passende Zeile: eigene Zeilen der Figur/des Anlasses zählen doppelt. */
  pickLine(kind: ReactionKind, context: string): string | null {
    const pool: string[] = [];
    for (let n = 1; n <= 6; n++) {
      const own = `say.${kind}.${context}.${n}`;
      if (this.hasKey(own)) pool.push(own, own);
      const common = `say.${kind}.${n}`;
      if (this.hasKey(common)) pool.push(common);
    }
    if (pool.length === 0) return null;
    return pool[Math.floor(this.random() * pool.length)] ?? null;
  }
}

/** Stimmlage je Besuchertyp (1 = mittlere Erwachsenenstimme). */
export const VOICE_PITCH: Record<string, number> = {
  kids: 1.55,
  agent: 1.25,
  couple: 1.05,
  handyman: 0.78,
  influencer: 1.3,
};
