import { describe, expect, it } from 'vitest';
import { visitorById } from '../src/game/content';
import { fearOf, fearStage, PULSE, pulseOf } from '../src/game/fear';

const kid = (courage: number, state: 'walking' | 'fleeing' | 'fascinated' = 'walking') => ({
  def: visitorById('kids'),
  courage,
  state,
});

describe('Sichtbare Angst', () => {
  it('Stufen folgen dem verlorenen Mut', () => {
    const full = visitorById('kids').courage;
    expect(fearStage(kid(full))).toBe('calm');
    expect(fearStage(kid(full * 0.85))).toBe('calm');
    expect(fearStage(kid(full * 0.7))).toBe('nervous');
    expect(fearStage(kid(full * 0.3))).toBe('trembling');
    expect(fearStage(kid(0, 'fleeing'))).toBe('fleeing');
    // Faszinierte zeigen trotzdem, wie viel Angst sie haben
    expect(fearStage(kid(full * 0.3, 'fascinated'))).toBe('trembling');
  });

  it('der Puls steigt mit der Angst', () => {
    const full = visitorById('kids').courage;
    expect(pulseOf(kid(full))).toBe(PULSE.calm);
    expect(pulseOf(kid(full * 0.5))).toBeGreaterThan(PULSE.calm);
    expect(pulseOf(kid(0.01))).toBeLessThanOrEqual(PULSE.max);
    expect(pulseOf(kid(0, 'fleeing'))).toBe(PULSE.fleeing);
    expect(fearOf(kid(full * 2))).toBe(0);
  });
});
