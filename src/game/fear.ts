import type { Visitor } from './simulation';

/**
 * Sichtbare Angst statt Lebensbalken: Wie viel Mut ein Besucher noch hat, zeigt die Figur
 * selbst. Erst gelassen, dann sieht sie sich nervös um, dann zittert sie, am Ende flieht sie.
 * Genaue Zahlen gibt es nur auf Nachfrage (gedrückt halten oder mit der Maus zeigen).
 */

export const FEAR_STAGES = ['calm', 'nervous', 'trembling', 'fleeing'] as const;
export type FearStage = (typeof FEAR_STAGES)[number];

/** Ab diesem Anteil verlorenen Muts beginnt die nächste Stufe */
export const FEAR_THRESHOLDS = { nervous: 0.2, trembling: 0.6 } as const;

/** Puls in Schlägen pro Minute: ruhig 70, kurz vor der Flucht 170, auf der Flucht 190 */
export const PULSE = { calm: 70, max: 170, fleeing: 190 } as const;

/** Angst von 0 (voller Mut) bis 1 (kein Mut mehr). */
export function fearOf(v: Pick<Visitor, 'courage' | 'def'>): number {
  return Math.max(0, Math.min(1, 1 - v.courage / v.def.courage));
}

export function fearStage(v: Pick<Visitor, 'courage' | 'def' | 'state'>): FearStage {
  if (v.state === 'fleeing' || v.state === 'gone') return 'fleeing';
  const f = fearOf(v);
  if (f >= FEAR_THRESHOLDS.trembling) return 'trembling';
  if (f >= FEAR_THRESHOLDS.nervous) return 'nervous';
  return 'calm';
}

export function pulseOf(v: Pick<Visitor, 'courage' | 'def' | 'state'>): number {
  if (v.state === 'fleeing' || v.state === 'gone') return PULSE.fleeing;
  return Math.round(PULSE.calm + (PULSE.max - PULSE.calm) * fearOf(v) ** 0.8);
}
