import { describe, expect, it } from 'vitest';
import { SOUNDS, soundFor, VoiceLimiter } from '../src/audio/audio';
import { RECIPES } from '../src/audio/synth';
import type { GameEvent } from '../src/game/simulation';
import { SCARE_TYPES } from '../src/game/types';

describe('Ton', () => {
  it('jeder Klang hat ein Rezept und eine Mischpult-Zeile', () => {
    expect(Object.keys(RECIPES).sort()).toEqual(Object.keys(SOUNDS).sort());
  });

  it('jede Schreckensart klingt anders', () => {
    const ids = SCARE_TYPES.map((type) =>
      soundFor({
        kind: 'scare',
        visitor: 1,
        haunt: 1,
        type,
        amount: 1,
        reaction: 1,
        chain: 1,
        habituated: false,
      }),
    );
    expect(new Set(ids).size).toBe(SCARE_TYPES.length);
  });

  it('abgebrühte Treffer bleiben stumm, großer Schreck klingt eigen', () => {
    const scare: GameEvent = {
      kind: 'scare',
      visitor: 1,
      haunt: 1,
      type: 'loud',
      amount: 1,
      reaction: 0.5,
      chain: 1,
      habituated: false,
    };
    expect(soundFor(scare)).toBeNull();
    expect(soundFor({ kind: 'flee', visitor: 1, reward: 1, chain: 1 })).toBe('flee');
    expect(soundFor({ kind: 'flee', visitor: 1, reward: 1, chain: 3 })).toBe('bigScare');
  });

  it('Begrenzer verhindert Klangbrei', () => {
    const l = new VoiceLimiter();
    const r = SOUNDS['scare.loud'];
    expect(l.allow('scare.loud', 0)).toBe(true);
    // zu dicht hintereinander
    expect(l.allow('scare.loud', r.minGap / 2)).toBe(false);
    // höchstens maxVoices gleichzeitig
    let t = 0;
    let allowed = 1;
    for (let i = 0; i < r.maxVoices + 2; i++) {
      t += r.minGap * 1.01;
      if (l.allow('scare.loud', t)) allowed++;
    }
    expect(allowed).toBe(r.maxVoices);
    // nach Ablauf wieder frei
    expect(l.allow('scare.loud', t + r.length + 1)).toBe(true);
  });
});
