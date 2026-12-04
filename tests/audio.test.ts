import { describe, expect, it } from 'vitest';
import { SOUNDS, soundFor, VoiceLimiter } from '../src/audio/audio';
import { RECIPES } from '../src/audio/synth';
import type { GameEvent } from '../src/game/simulation';
import { SCARE_TYPES, type ScareType } from '../src/game/types';
import { AmbiencePlan, ROOM_LAYERS, strikesFor } from '../src/audio/ambience';
import { silentWav } from '../src/audio/session';
import { HAUNTS } from '../src/game/content';

describe('Ton', () => {
  it('jeder Klang hat ein Rezept und eine Mischpult-Zeile', () => {
    expect(Object.keys(RECIPES).sort()).toEqual(Object.keys(SOUNDS).sort());
  });

  it('jedes Spukwesen hat einen eigenen Klang beim Auslösen', () => {
    const fire = (hauntId: string, type: ScareType): GameEvent => ({
      kind: 'fire',
      haunt: 1,
      hauntId,
      type,
      slot: 0,
      targets: [1],
    });
    const ids = HAUNTS.map((h) => soundFor(fire(h.id, h.type)));
    expect(new Set(ids).size).toBe(HAUNTS.length);
    for (const id of ids) expect(id).toMatch(/^haunt\./);
    // unbekanntes Spukwesen: Klang seiner Schreckensart, jede Art klingt anders
    const fallback = SCARE_TYPES.map((t) => soundFor(fire('neu', t)));
    expect(new Set(fallback).size).toBe(SCARE_TYPES.length);
  });

  it('einzelne Treffer sind stumm (ein Klang pro Auslösung), großer Schreck klingt eigen', () => {
    const scare: GameEvent = {
      kind: 'scare',
      visitor: 1,
      haunt: 1,
      type: 'loud',
      amount: 1,
      reaction: 2,
      chain: 1,
      habituated: false,
    };
    expect(soundFor(scare)).toBeNull();
    expect(soundFor({ kind: 'flee', visitor: 1, reward: 1, chain: 1 })).toBe('flee');
    expect(soundFor({ kind: 'flee', visitor: 1, reward: 1, chain: 3 })).toBe('bigScare');
  });

  it('Standuhr schlägt die volle Stunde', () => {
    expect(strikesFor('20:00')).toBe(8);
    expect(strikesFor('00:00')).toBe(12);
    expect(strikesFor('01:00')).toBe(1);
    expect(strikesFor('19:30')).toBe(1);
  });

  it('jeder Raumtyp des Herrenhauses hat Raumgeräusche, Nacht verändert die Stimmung', () => {
    for (const kind of ['hall', 'salon', 'library', 'kitchen', 'gallery'])
      expect(ROOM_LAYERS[kind]?.length, kind).toBeGreaterThan(0);
    let seed = 1;
    const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    const plan = new AmbiencePlan([{ kind: 'hall', x: 0, z: 0 }], rand);
    const heard = (from: number, to: number) => {
      const ids = new Set<string>();
      for (let t = from; t < to; t += 0.1) for (const c of plan.due(t)) ids.add(c.id);
      return ids;
    };
    plan.night = 0;
    const early = heard(0, 300);
    plan.night = 1;
    const late = heard(300, 600);
    expect(early.has('amb.tick')).toBe(true);
    expect(early.has('amb.owl')).toBe(true);
    expect(early.has('amb.thunder')).toBe(false);
    expect(late.has('amb.thunder')).toBe(true);
    expect(late.has('amb.owl')).toBe(false);
  });

  it('stille WAV-Datei für ältere iPhones ist gültig und still', () => {
    const wav = silentWav(8000, 0.1);
    expect(String.fromCharCode(...wav.slice(0, 4))).toBe('RIFF');
    expect(wav.length).toBe(44 + 800);
    expect(wav.slice(44).every((b) => b === 128)).toBe(true);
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
