import type { GameEvent } from '../game/simulation';
import { AmbiencePlan, strikesFor, type RoomSpot } from './ambience';
import { PlaybackSession } from './session';
import { makeNoise, RECIPES, type SoundId } from './synth';
import { VOICE_PITCH, type VisitorReaction } from '../game/reactions';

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
  'haunt.bells': rule('sfx', 0.55, 2, 0.2, 0.8, 0.05),
  'haunt.organ': rule('sfx', 0.7, 1, 0.6, 1.8, 0.01),
  'haunt.candles': rule('sfx', 0.6, 2, 0.25, 0.7, 0.05),
  'haunt.portrait': rule('sfx', 0.6, 2, 0.3, 1.1, 0.04),
  'haunt.chandelier': rule('sfx', 0.75, 1, 0.5, 1, 0.03),
  'haunt.armor': rule('sfx', 0.7, 2, 0.4, 1.1, 0.04),
  'haunt.crockery': rule('sfx', 0.6, 2, 0.4, 1.1, 0.05),
  'voice.yelp': rule('sfx', 0.45, 3, 0.12, 0.4, 0.05),
  'voice.awe': rule('sfx', 0.4, 2, 0.3, 0.8, 0.03),
  'voice.murmur': rule('sfx', 0.35, 2, 0.4, 0.9, 0.05),
  'amb.tick': rule('ambience', 0.5, 2, 0.2, 0.1, 0),
  'amb.crackle': rule('ambience', 0.5, 2, 0.2, 0.9, 0),
  'amb.drip': rule('ambience', 0.5, 2, 0.3, 0.1, 0),
  'amb.pages': rule('ambience', 0.5, 1, 1, 0.5, 0),
  'amb.steps': rule('ambience', 0.6, 1, 2, 2.3, 0),
  'amb.musicbox': rule('ambience', 0.5, 1, 4, 3, 0),
  'amb.owl': rule('ambience', 0.6, 1, 4, 1.6, 0),
  'amb.thunder': rule('ambience', 0.9, 1, 4, 3.5, 0),
  'amb.strike': rule('ambience', 0.9, 1, 0.6, 2.2, 0),
  'door.open': rule('sfx', 0.7, 1, 0.1, 0.7, 0.06),
  'door.close': rule('sfx', 0.8, 1, 0.1, 0.5, 0.05),
  'door.locked': rule('sfx', 0.8, 1, 0.15, 0.4, 0.04),
};

/** Klang eines Spukwesens beim Auslösen; ohne eigenen Klang der seiner Schreckensart. */
export function hauntSound(hauntId: string, type: string): SoundId {
  const own = `haunt.${hauntId}`;
  return (own in RECIPES ? own : `scare.${type}`) as SoundId;
}

/** Welcher Klang gehört zu welchem Spielereignis? */
export function soundFor(e: GameEvent): SoundId | null {
  switch (e.kind) {
    case 'fire':
      // Ein Klang je Auslösung (nicht je getroffenem Besucher): eigener Klang des Spukwesens
      return hauntSound(e.hauntId, e.type);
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
    case 'door':
      return e.open ? 'door.open' : 'door.close';
    case 'doorDenied':
      return 'door.locked';
    case 'waveEnd':
      return 'waveEnd';
    case 'won':
      return 'won';
    case 'lost':
      return 'lost';
    default:
      // Stundenbeginn: die Standuhr schlägt (siehe AudioEngine.handle)
      return null;
  }
}

/** Was der Ton über das Spiel wissen muss: Richtung im Bild, Räume, Uhrzeit, Stimmen. */
export interface AudioWorld {
  /** Links/rechts im Bild: -1..1 */
  panAt(x: number, z: number): number;
  rooms: RoomSpot[];
  slot(index: number): { x: number; z: number } | null;
  door(index: number): { x: number; z: number } | null;
  visitor(id: number): { x: number; z: number } | null;
  clock(wave: number): string;
  /** Fortschritt der Nacht 0..1 */
  night(): number;
}

export interface PlayOptions {
  gain?: number;
  /** Stimmlage bzw. feste Tonhöhe (1 = normal), zusätzlich zur Streuung */
  pitch?: number;
  /** links/rechts -1..1 */
  pan?: number;
  /** Verzögerung in Sekunden */
  delay?: number;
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

const VOICE_SOUND: Record<VisitorReaction['kind'], SoundId> = {
  greet: 'voice.murmur',
  yelp: 'voice.yelp',
  shrug: 'voice.murmur',
  awe: 'voice.awe',
  panic: 'voice.yelp',
};

export class AudioEngine {
  private ctx: AudioContext | null = null;
  private master!: GainNode;
  /** Stummschalter fürs Verstecken: sofort 0, unabhängig vom Lautstärkeregler */
  private gate!: GainNode;
  private buses!: Record<Bus, GainNode>;
  private duck!: GainNode;
  private noise!: AudioBuffer;
  private ambienceFilter: BiquadFilterNode | null = null;
  private rainGain: GainNode | null = null;
  private limiter = new VoiceLimiter();
  private volumes: Volumes = { master: 0.8, sfx: 1, ambience: 0.6 };
  private paused = false;
  private world: AudioWorld | null = null;
  private plan: AmbiencePlan | null = null;
  private nextCreak = 4;

  constructor() {
    new PlaybackSession({
      onGesture: () => this.start(),
      onShow: () => {
        if (!this.ctx) return;
        void this.ctx.resume().catch(() => undefined);
        this.openGate();
      },
      onHide: () => {
        if (!this.ctx) return;
        // sofort stumm, dann anhalten: nach dem Schließen klingt nichts nach
        this.gate.gain.cancelScheduledValues(0);
        this.gate.gain.setValueAtTime(0, this.ctx.currentTime);
        void this.ctx.suspend().catch(() => undefined);
      },
    });
  }

  /** Verbindung zum Spiel (Räume, Richtung, Uhrzeit). Bei neuer Runde erneut aufrufen. */
  setWorld(world: AudioWorld): void {
    this.world = world;
    this.plan = new AmbiencePlan(world.rooms);
  }

  private openGate(): void {
    if (!this.ctx || document.hidden) return;
    const t = this.ctx.currentTime;
    this.gate.gain.cancelScheduledValues(t);
    this.gate.gain.setValueAtTime(this.gate.gain.value, t);
    this.gate.gain.linearRampToValueAtTime(1, t + 0.15);
  }

  private start(): void {
    if (this.ctx) {
      // „interrupted“ (iOS nach Anruf/Hintergrund) und „suspended“ in der Geste fortsetzen
      if (this.ctx.state !== 'running' && !document.hidden) {
        void this.ctx.resume().catch(() => undefined);
        this.unlockPulse();
      }
      this.openGate();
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
    this.gate = ctx.createGain();
    this.gate.gain.value = 1;
    limiter.connect(this.gate).connect(ctx.destination);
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
    this.unlockPulse();
    void ctx.resume().catch(() => undefined);
  }

  /** iOS: ein stummer Puffer in der Geste schaltet den Ton endgültig frei. */
  private unlockPulse(): void {
    const ctx = this.ctx;
    if (!ctx) return;
    const src = ctx.createBufferSource();
    src.buffer = ctx.createBuffer(1, 1, 22050);
    src.connect(ctx.destination);
    src.start(0);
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

  play(id: SoundId, opts: PlayOptions | number = {}): void {
    const o = typeof opts === 'number' ? { gain: opts } : opts;
    const ctx = this.ctx;
    if (!ctx || ctx.state !== 'running' || document.hidden) return;
    const r = SOUNDS[id];
    if (this.paused && r.bus === 'sfx') return;
    const now = ctx.currentTime;
    if (!this.limiter.allow(id, now)) return;
    let out: AudioNode = this.buses[r.bus];
    const pan = Math.max(-1, Math.min(1, o.pan ?? 0));
    if (pan !== 0 && typeof ctx.createStereoPanner === 'function') {
      const p = ctx.createStereoPanner();
      p.pan.value = pan;
      p.connect(out);
      out = p;
      // Panner nach dem Klang wieder lösen
      window.setTimeout(() => p.disconnect(), (r.length + (o.delay ?? 0) + 1) * 1000);
    }
    RECIPES[id]({
      ctx,
      out,
      t: now + 0.005 + (o.delay ?? 0),
      pitch: (o.pitch ?? 1) * (1 + (Math.random() * 2 - 1) * r.spread),
      gain: r.volume * (o.gain ?? 1),
      noise: this.noise,
    });
  }

  private panAt(p: { x: number; z: number } | null): number {
    return p && this.world ? this.world.panAt(p.x, p.z) * 0.7 : 0;
  }

  handle(events: GameEvent[]): void {
    for (const e of events) {
      if (e.kind === 'waveStart') {
        this.strikeClock(e.wave);
        continue;
      }
      const id = soundFor(e);
      if (!id) continue;
      let pan = 0;
      if (e.kind === 'fire' || e.kind === 'build' || e.kind === 'sell')
        pan = this.panAt(this.world?.slot(e.slot) ?? null);
      else if (e.kind === 'door' || e.kind === 'doorDenied')
        pan = this.panAt(this.world?.door(e.door) ?? null);
      else if (e.kind === 'lure' || e.kind === 'flee')
        pan = this.panAt(this.world?.visitor(e.visitor) ?? null);
      this.play(id, { pan });
    }
  }

  /** Stimmen der Besucher: kurzes „Ah!“, „Ooh“ oder gedämpftes Reden. */
  voices(reactions: VisitorReaction[], typeOf: (visitor: number) => string | null): void {
    for (const r of reactions) {
      if (!r.voice) continue;
      const type = typeOf(r.visitor);
      if (!type) continue;
      // Paare: abwechselnd tiefere und höhere Stimme
      const pair = type === 'couple' ? (r.visitor % 2 ? 1.2 : 0.85) : 1;
      this.play(VOICE_SOUND[r.kind], {
        pitch: (VOICE_PITCH[type] ?? 1) * pair,
        pan: this.panAt(this.world?.visitor(r.visitor) ?? null),
        gain: r.kind === 'greet' || r.kind === 'shrug' ? 0.8 : 1,
      });
    }
  }

  /** Die Standuhr in der Halle schlägt die volle Stunde. */
  private strikeClock(wave: number): void {
    const time = this.world?.clock(wave) ?? '00:00';
    const hall = this.world?.rooms.find((r) => r.kind === 'hall') ?? null;
    const count = strikesFor(time);
    for (let i = 0; i < count; i++)
      this.play('amb.strike', { delay: i * 0.85, pan: this.panAt(hall), gain: 1 - i * 0.03 });
  }

  /** Einmal pro Bild: Raumgeräusche und Knarren planen. Läuft nur, solange Ton an ist. */
  update(): void {
    const ctx = this.ctx;
    if (!ctx || ctx.state !== 'running' || document.hidden || !this.plan) return;
    const now = ctx.currentTime;
    const night = this.world?.night() ?? 0;
    this.plan.night = night;
    this.rainGain?.gain.setTargetAtTime(0.03 + night * 0.09, now, 3);
    if (this.paused) return;
    for (const cue of this.plan.due(now)) {
      this.play(cue.id, { gain: cue.gain, pitch: cue.pitch, pan: this.panAt(cue.room) });
    }
    if (now >= this.nextCreak) {
      this.nextCreak = now + 6 + Math.random() * 9;
      this.creak();
    }
  }

  /** Atmosphäre: Wind aus gefiltertem Rauschen, Regen, tiefer Brummton. */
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

    // Regen an den Fenstern: helles Rauschen, wird im Lauf der Nacht stärker.
    // Geht am Tiefpass vorbei direkt auf den Kanal, sonst wäre er nur ein Brummen.
    const rain = ctx.createBufferSource();
    rain.buffer = this.noise;
    rain.loop = true;
    rain.playbackRate.value = 0.93;
    const rainHp = ctx.createBiquadFilter();
    rainHp.type = 'highpass';
    rainHp.frequency.value = 1800;
    const rainLp = ctx.createBiquadFilter();
    rainLp.type = 'lowpass';
    rainLp.frequency.value = 7000;
    this.rainGain = ctx.createGain();
    this.rainGain.gain.value = 0.03;
    rain.connect(rainHp).connect(rainLp).connect(this.rainGain).connect(out);
    rain.start();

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
    this.nextCreak = ctx.currentTime + 4;
  }

  /** Holz knarrt an zufälliger Stelle im Haus. */
  private creak(): void {
    const ctx = this.ctx;
    if (!ctx || !this.ambienceFilter) return;
    const t = ctx.currentTime;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.05, t + 0.15);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.9);
    g.connect(this.ambienceFilter);
    const o = ctx.createOscillator();
    o.type = 'sawtooth';
    const f0 = 90 + Math.random() * 60;
    o.frequency.setValueAtTime(f0, t);
    o.frequency.linearRampToValueAtTime(f0 * (0.7 + Math.random() * 0.5), t + 0.9);
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = 600 + Math.random() * 600;
    bp.Q.value = 8;
    o.connect(bp).connect(g);
    o.start(t);
    o.stop(t + 1);
  }
}
