import { describe, expect, it } from 'vitest';
import { Feel, FEEL, respond } from '../src/feel/feel';
import type { GameEvent } from '../src/game/simulation';
import { DEFAULTS, SettingsStore } from '../src/settings';

const scare = (reaction: 2 | 1 | 0.5, chain = 1): GameEvent => ({
  kind: 'scare',
  visitor: 1,
  haunt: 1,
  type: 'loud',
  amount: 5,
  reaction,
  chain,
  habituated: false,
});

describe('Game Feel', () => {
  it('starke Ereignisse wackeln stärker als schwache', () => {
    const t = (e: GameEvent) => respond(e)?.trauma ?? 0;
    expect(t(scare(0.5))).toBe(0);
    expect(t(scare(2))).toBeGreaterThan(0);
    expect(t({ kind: 'heart', visitor: 1, visitorType: 'kids', cost: 1 })).toBeGreaterThan(
      t(scare(2)),
    );
    expect(t({ kind: 'lost' })).toBeGreaterThan(
      t({ kind: 'heart', visitor: 1, visitorType: 'kids', cost: 1 }),
    );
  });

  it('Trauma ist auf 1 begrenzt und klingt ab', () => {
    const f = new Feel();
    for (let i = 0; i < 10; i++)
      f.handle([{ kind: 'heart', visitor: 1, visitorType: 'kids', cost: 1 }]);
    expect(f.trauma).toBe(1);
    f.update(1 / FEEL.traumaDecay);
    expect(f.trauma).toBe(0);
  });

  it('Zeitlupe beim großen Schreck, danach wieder normal', () => {
    const f = new Feel();
    f.handle([{ kind: 'flee', visitor: 1, reward: 5, chain: 3 }]);
    expect(f.timeScale).toBeLessThan(1);
    f.update(1);
    expect(f.timeScale).toBe(1);
  });

  it('Zeitlupen folgen nicht zu dicht aufeinander', () => {
    const f = new Feel();
    f.handle([scare(2, 3)]);
    f.update(0.1);
    expect(f.timeScale).toBe(1);
    f.handle([scare(2, 3)]);
    expect(f.timeScale).toBe(1);
    f.update(FEEL.hitstopCooldown);
    f.handle([scare(2, 3)]);
    expect(f.timeScale).toBeLessThan(1);
  });

  it('Wackeln und Vibration lassen sich abschalten', () => {
    const calls: unknown[] = [];
    const f = new Feel((p) => calls.push(p));
    f.shakeEnabled = false;
    f.vibrationEnabled = false;
    f.handle([{ kind: 'lost' }]);
    expect(f.shakeOffset()).toEqual({ x: 0, y: 0 });
    expect(calls).toHaveLength(0);
    f.vibrationEnabled = true;
    f.update(1);
    f.handle([{ kind: 'build', haunt: 1, slot: 0, hauntId: 'bells' }]);
    expect(calls).toHaveLength(1);
  });

  it('Vibration wird gedrosselt', () => {
    const calls: unknown[] = [];
    const f = new Feel((p) => calls.push(p));
    f.handle([scare(2), scare(2), scare(2)]);
    expect(calls).toHaveLength(1);
  });
});

describe('Einstellungen', () => {
  const memory = () => {
    const data = new Map<string, string>();
    return {
      getItem: (k: string) => data.get(k) ?? null,
      setItem: (k: string, v: string) => void data.set(k, v),
    };
  };

  it('Standardwerte ohne Speicher', () => {
    expect(new SettingsStore(null).get()).toEqual(DEFAULTS);
  });

  it('speichert und lädt, ignoriert Kaputtes und Fremdes', () => {
    const m = memory();
    const a = new SettingsStore(m);
    a.set('shake', false);
    expect(new SettingsStore(m).get().shake).toBe(false);
    m.setItem('boobastion.settings.v1', '{"shake":"ja","fremd":1}');
    expect(new SettingsStore(m).get()).toEqual(DEFAULTS);
    m.setItem('boobastion.settings.v1', 'kaputt');
    expect(new SettingsStore(m).get()).toEqual(DEFAULTS);
  });
});
