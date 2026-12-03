import type { GameEvent } from '../game/simulation';
import { makeNoise, RECIPES, type SoundId } from './synth';

/**
 * Tonsystem: Kanäle (Effekte, Bedienung, Atmosphäre), Lautstärken, Begrenzung gleichzeitiger
 * Klänge und die Zuordnung Spielereignis → Klang. Leitlinien: docs/sound/sound-richtung.md
 */

export type Bus = 'sfx' | 'ui' | 'ambience';

interface SoundRule {
  bus: Bus;
  volume: number;
  /** höchstens so viele gleichzeitig */
  maxVoices: number;
  /** Mindestabstand in Sekunden zwischen zwei Abspielungen */
  minGap: number;
  /** ungefähre Länge für die Stimmenzählung */
  length: number;
  /** Tonhöhen-Streuung (0.04 = ±4 %) */
  spread: number;
}

const rule = (
  bus: Bus,
  volume: number,
  maxVoices = 3,
  minGap = 0.04,
  length = 0.5,
  spread = 0.04,
) => ({
  bus,
  volume,
  maxVoices,
  minGap,
  length,
  spread,
});

/** Mischpult: hier wird die Lautstärke einzelner Klänge abgestimmt. */
export const SOUNDS: Record<SoundId, SoundRule> = {
  'ui.tap': rule('ui', 0.6, 2, 0.03, 0.1, 0.03),
  'ui.open': rule('ui', 0.6, 1, 0.08, 0.3, 0.02),
  'ui.close': rule('ui', 0.6, 1, 0.08, 0.3, 0.02),
  'ui.deny': rule('ui', 0.7, 1, 0.12, 0.2, 0),
  build: rule('sfx', 0.9, 2, 0.05, 0.9),
  sell: rule('sfx', 0.8, 1, 0.05, 0.4),
  'scare.dark': rule('sfx', 0.55, 2, 0.12, 0.6),
  'scare.loud': rule('sfx', 0.5, 3, 0.09, 0.7, 0.06),
  'scare.creepy': rule('sfx', 0.6, 2, 0.15, 0.9),
  'scare.shock': rule('sfx', 0.55, 2, 0.1, 0.45),
  lure: rule('sfx', 0.7, 1, 0.3, 0.7, 0.02),
  flee: rule('sfx', 0.6, 3, 0.08, 0.3, 0.12),
  bigScare: rule('sfx', 1, 1, 0.5, 1.3, 0.02),
  heart: rule('sfx', 1, 1, 0.3, 1),
  waveStart: rule('sfx', 0.9, 1, 1, 2.6, 0),
  waveEnd: rule('sfx', 0.9, 1, 1, 1.8, 0),
  won: rule('sfx', 1, 1, 1, 2.2, 0),
  lost: rule('sfx', 1, 1, 1, 2, 0),
};

/** Welcher Klang gehört zu welchem Spielereignis? */
export function soundFor(e: GameEvent): SoundId | null {
  switch (e.kind) {
    case 'scare':
      // abgebrühte Treffer bleiben stumm, das hält den Klangteppich sauber
      return e.reaction === 0.5 ? null : `scare.${e.type}`;
    case 'lure':
      return 'lure';
    case 'flee':
      return e.chain >= 3 ? 'bigScare' : 'flee';
    case 'heart':
      return 'heart';
    case 'build':
      return 'build';
    case 'sell':
      return 'sell';
    case 'waveStart':
      return 'waveStart';
    case 'waveEnd':
      return 'waveEnd';
    case 'won':
      return 'won';
    case 'lost':
      return 'lost';
    default:
      return null;
  }
}

/** Verhindert Klangbrei: begrenzt gleichzeitige Stimmen und Abstand pro Klang. Reine Logik. */
export class VoiceLimiter {
  private readonly playing = new Map<SoundId, number[]>();
  private readonly last = new Map<SoundId, number>();

  allow(id: SoundId, now: number): boolean {
    const r = SOUNDS[id];
    const lastAt = this.last.get(id);
    if (lastAt !== undefined && now - lastAt < r.minGap) return false;
    const ends = (this.playing.get(id) ?? []).filter((t) => t > now);
    if (ends.length >= r.maxVoices) {
      this.playing.set(id, ends);
      return false;
    }
    ends.push(now + r.length);
    this.playing.set(id, ends);
    this.last.set(id, now);
    return true;
  }
}

export interface Volumes {
  master: number;
  sfx: number;
  ambience: number;
}

export class AudioEngine {
  private ctx: AudioContext | null = null;
  private master!: GainNode;
  private buses!: Record<Bus, GainNode>;
  private duck!: GainNode;
  private noise!: AudioBuffer;
  private ambienceFilter: BiquadFilterNode | null = null;
  private readonly limiter = new VoiceLimiter();
  private volumes: Volumes = { master: 0.8, sfx: 1, ambience: 0.6 };
  private paused = false;

  constructor() {
    // Browser erlauben Ton erst nach einer Berührung oder Taste
    const unlock = () => {
      this.start();
      if (this.ctx?.state === 'running') {
        window.removeEventListener('pointerdown', unlock, true);
        window.removeEventListener('keydown', unlock, true);
      }
    };
    window.addEventListener('pointerdown', unlock, true);
    window.addEventListener('keydown', unlock, true);
    document.addEventListener('visibilitychange', () => {
      if (!this.ctx) return;
      if (document.hidden) void this.ctx.suspend();
      else void this.ctx.resume();
    });
  }

  private start(): void {
    if (this.ctx) {
      if (this.ctx.state === 'suspended' && !document.hidden) void this.ctx.resume();
      return;
    }
    const Ctor =
      window.AudioContext ??
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctor) return;
    const ctx = new Ctor({ latencyHint: 'interactive' });
    this.ctx = ctx;
    this.noise = makeNoise(ctx);
    // Sanfter Begrenzer am Ende: viele gleichzeitige Treffer übersteuern nicht
    const limiter = ctx.createDynamicsCompressor();
    limiter.threshold.value = -10;
    limiter.knee.value = 8;
    limiter.ratio.value = 6;
    limiter.connect(ctx.destination);
    this.master = ctx.createGain();
    this.master.connect(limiter);
    this.duck = ctx.createGain();
    this.duck.connect(this.master);
    this.buses = {
      sfx: ctx.createGain(),
      ui: ctx.createGain(),
      ambience: ctx.createGain(),
    };
    this.buses.sfx.connect(this.duck);
    this.buses.ui.connect(this.master);
    this.buses.ambience.connect(this.master);
    this.applyVolumes();
    this.startAmbience();
    void ctx.resume();
  }

  setVolumes(v: Volumes): void {
    this.volumes = { ...v };
    this.applyVolumes();
  }

  private applyVolumes(): void {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    // Lautstärke wird quadratisch empfunden: Regler 50 % ≈ halb so laut
    const curve = (x: number) => x * x;
    this.master.gain.setTargetAtTime(curve(this.volumes.master), t, 0.05);
    this.buses.sfx.gain.setTargetAtTime(curve(this.volumes.sfx), t, 0.05);
    this.buses.ui.gain.setTargetAtTime(curve(this.volumes.sfx) * 0.7, t, 0.05);
    this.buses.ambience.gain.setTargetAtTime(curve(this.volumes.ambience), t, 0.05);
  }

  /** Pause: Effekte verstummen, Atmosphäre wird leiser und dumpfer. */
  setPaused(paused: boolean): void {
    this.paused = paused;
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    this.duck.gain.setTargetAtTime(paused ? 0 : 1, t, 0.08);
    this.ambienceFilter?.frequency.setTargetAtTime(paused ? 260 : 700, t, 0.3);
  }

  /** Spannung 0..1 (z. B. während einer Welle): Atmosphäre wird heller und drängender. */
  setTension(tension: number): void {
    if (!this.ctx || !this.ambienceFilter || this.paused) return;
    this.ambienceFilter.frequency.setTargetAtTime(500 + tension * 900, this.ctx.currentTime, 1.5);
  }

  play(id: SoundId, gain = 1): void {
    const ctx = this.ctx;
    if (!ctx || ctx.state !== 'running') return;
    if (this.paused && SOUNDS[id].bus === 'sfx') return;
    const now = ctx.currentTime;
    if (!this.limiter.allow(id, now)) return;
    const r = SOUNDS[id];
    RECIPES[id]({
      ctx,
      out: this.buses[r.bus],
      t: now + 0.005,
      pitch: 1 + (Math.random() * 2 - 1) * r.spread,
      gain: r.volume * gain,
      noise: this.noise,
    });
  }

  handle(events: GameEvent[]): void {
    for (const e of events) {
      const id = soundFor(e);
      if (id) this.play(id);
    }
  }

  /** Atmosphäre: Wind aus gefiltertem Rauschen, tiefer Brummton, gelegentliches Knarren. */
  private startAmbience(): void {
    const ctx = this.ctx!;
    const out = this.buses.ambience;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 700;
    filter.Q.value = 0.7;
    filter.connect(out);
    this.ambienceFilter = filter;

    // Wind: Rauschen durch Bandpass, dessen Frequenz langsam schwankt
    const wind = ctx.createBufferSource();
    wind.buffer = this.noise;
    wind.loop = true;
    const band = ctx.createBiquadFilter();
    band.type = 'bandpass';
    band.frequency.value = 400;
    band.Q.value = 1.4;
    const windGain = ctx.createGain();
    windGain.gain.value = 0.22;
    wind.connect(band).connect(windGain).connect(filter);
    const lfo = ctx.createOscillator();
    lfo.frequency.value = 0.07;
    const lfoDepth = ctx.createGain();
    lfoDepth.gain.value = 220;
    lfo.connect(lfoDepth).connect(band.frequency);
    const lfo2 = ctx.createOscillator();
    lfo2.frequency.value = 0.13;
    const lfo2Depth = ctx.createGain();
    lfo2Depth.gain.value = 0.1;
    lfo2.connect(lfo2Depth).connect(windGain.gain);
    wind.start();
    lfo.start();
    lfo2.start();

    // Brummton: zwei leicht verstimmte tiefe Töne
    const drone = ctx.createGain();
    drone.gain.value = 0.07;
    drone.connect(filter);
    for (const f of [55, 55.4, 82.6]) {
      const o = ctx.createOscillator();
      o.type = 'sine';
      o.frequency.value = f;
      o.connect(drone);
      o.start();
    }

    // Knarren alle paar Sekunden an zufälliger Stelle
    const creak = () => {
      if (!this.ctx) return;
      if (this.ctx.state === 'running' && !this.paused) {
        const t = this.ctx.currentTime;
        const g = this.ctx.createGain();
        g.gain.setValueAtTime(0.0001, t);
        g.gain.exponentialRampToValueAtTime(0.05, t + 0.15);
        g.gain.exponentialRampToValueAtTime(0.0001, t + 0.9);
        g.connect(filter);
        const o = this.ctx.createOscillator();
        o.type = 'sawtooth';
        const f0 = 90 + Math.random() * 60;
        o.frequency.setValueAtTime(f0, t);
        o.frequency.linearRampToValueAtTime(f0 * (0.7 + Math.random() * 0.5), t + 0.9);
        const bp = this.ctx.createBiquadFilter();
        bp.type = 'bandpass';
        bp.frequency.value = 600 + Math.random() * 600;
        bp.Q.value = 8;
        o.connect(bp).connect(g);
        o.start(t);
        o.stop(t + 1);
      }
      window.setTimeout(creak, 6000 + Math.random() * 9000);
    };
    window.setTimeout(creak, 4000);
  }
}
