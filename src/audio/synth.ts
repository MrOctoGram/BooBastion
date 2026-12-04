/**
 * Platzhalter-Klänge, vollständig im Browser erzeugt (Web Audio).
 *
 * Kein einziger Klang ist eine Aufnahme: Alles entsteht aus Oszillatoren, Rauschen und
 * Filtern. Dadurch gibt es keine Lizenzfragen, keinen Download und die Richtung lässt sich
 * per Zahl verändern. Später können echte Aufnahmen (CC0) einzelne Rezepte ersetzen,
 * siehe docs/sound/sound-richtung.md.
 *
 * Jedes Rezept bekommt einen Zielknoten und eine Startzeit und plant seine Töne selbst.
 */

export type SoundId =
  | 'ui.tap'
  | 'ui.open'
  | 'ui.close'
  | 'ui.deny'
  | 'build'
  | 'sell'
  | 'scare.dark'
  | 'scare.loud'
  | 'scare.creepy'
  | 'scare.shock'
  | 'lure'
  | 'flee'
  | 'bigScare'
  | 'heart'
  | 'waveStart'
  | 'waveEnd'
  | 'won'
  | 'lost';

export interface SynthContext {
  ctx: BaseAudioContext;
  out: AudioNode;
  t: number;
  /** Tonhöhen-Variation, z. B. 0.97..1.03 */
  pitch: number;
  /** Lautstärke 0..1 für dieses Abspielen */
  gain: number;
  noise: AudioBuffer;
}

/** Weißes Rauschen, einmal erzeugt und wiederverwendet. */
export function makeNoise(ctx: BaseAudioContext, seconds = 2): AudioBuffer {
  const buf = ctx.createBuffer(1, Math.floor(ctx.sampleRate * seconds), ctx.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  return buf;
}

/** Hüllkurve: schnell an, exponentiell aus. */
function env(s: SynthContext, peak: number, attack: number, decay: number, at = s.t): GainNode {
  const g = s.ctx.createGain();
  g.gain.setValueAtTime(0.0001, at);
  g.gain.exponentialRampToValueAtTime(Math.max(0.0002, peak * s.gain), at + attack);
  g.gain.exponentialRampToValueAtTime(0.0001, at + attack + decay);
  g.connect(s.out);
  return g;
}

function osc(
  s: SynthContext,
  type: OscillatorType,
  freq: number,
  dest: AudioNode,
  start: number,
  stop: number,
): OscillatorNode {
  const o = s.ctx.createOscillator();
  o.type = type;
  o.frequency.setValueAtTime(freq * s.pitch, start);
  o.connect(dest);
  o.start(start);
  o.stop(stop + 0.05);
  return o;
}

function noiseSrc(s: SynthContext, dest: AudioNode, start: number, stop: number) {
  const n = s.ctx.createBufferSource();
  n.buffer = s.noise;
  n.loop = true;
  n.connect(dest);
  n.start(start, Math.random());
  n.stop(stop + 0.05);
  return n;
}

function filter(s: SynthContext, type: BiquadFilterType, freq: number, q: number, dest: AudioNode) {
  const f = s.ctx.createBiquadFilter();
  f.type = type;
  f.frequency.value = freq;
  f.Q.value = q;
  f.connect(dest);
  return f;
}

/** Glocke aus unharmonischen Teiltönen (wie echtes Metall). */
function bell(s: SynthContext, base: number, length: number, peak: number, at = s.t) {
  const partials = [1, 2.76, 5.4, 8.93];
  partials.forEach((p, i) => {
    const g = env(s, peak / (i + 1.5), 0.003, length / (1 + i * 0.6), at);
    osc(s, 'sine', base * p, g, at, at + length);
  });
}

export const RECIPES: Record<SoundId, (s: SynthContext) => void> = {
  'ui.tap': (s) => {
    const g = env(s, 0.25, 0.002, 0.06);
    osc(s, 'triangle', 520, g, s.t, s.t + 0.08);
  },
  'ui.open': (s) => {
    const g = env(s, 0.55, 0.04, 0.22);
    const f = filter(s, 'bandpass', 600, 1.2, g);
    f.frequency.exponentialRampToValueAtTime(2400, s.t + 0.25);
    noiseSrc(s, f, s.t, s.t + 0.3);
  },
  'ui.close': (s) => {
    const g = env(s, 0.5, 0.02, 0.2);
    const f = filter(s, 'bandpass', 2000, 1.2, g);
    f.frequency.exponentialRampToValueAtTime(500, s.t + 0.22);
    noiseSrc(s, f, s.t, s.t + 0.25);
  },
  'ui.deny': (s) => {
    const g = env(s, 0.22, 0.005, 0.18);
    const o = osc(s, 'square', 140, filter(s, 'lowpass', 700, 1, g), s.t, s.t + 0.2);
    o.frequency.setValueAtTime(110 * s.pitch, s.t + 0.08);
  },
  build: (s) => {
    // dumpfer Aufprall plus geisterhafter Schimmer
    const g = env(s, 0.7, 0.003, 0.25);
    const o = osc(s, 'sine', 140, g, s.t, s.t + 0.3);
    o.frequency.exponentialRampToValueAtTime(48 * s.pitch, s.t + 0.25);
    bell(s, 880, 0.9, 0.12, s.t + 0.03);
  },
  sell: (s) => {
    const g = env(s, 0.2, 0.01, 0.35);
    const o = osc(s, 'sine', 900, g, s.t, s.t + 0.4);
    o.frequency.exponentialRampToValueAtTime(220 * s.pitch, s.t + 0.35);
  },
  'scare.dark': (s) => {
    // Kerzen erlöschen: tiefes Fauchen, das abfällt
    const g = env(s, 0.35, 0.03, 0.5);
    const f = filter(s, 'lowpass', 1400, 2, g);
    f.frequency.exponentialRampToValueAtTime(180, s.t + 0.5);
    noiseSrc(s, f, s.t, s.t + 0.6);
    const g2 = env(s, 0.25, 0.05, 0.5);
    const o = osc(s, 'sine', 90, g2, s.t, s.t + 0.6);
    o.frequency.exponentialRampToValueAtTime(45 * s.pitch, s.t + 0.5);
  },
  'scare.loud': (s) => {
    // scheppernde Klingeln / Orgelstoß
    bell(s, 620, 0.7, 0.35);
    bell(s, 655, 0.6, 0.2, s.t + 0.06);
  },
  'scare.creepy': (s) => {
    // Flüstern: gefiltertes Rauschen mit Zittern und gleitender Tonhöhe
    const g = env(s, 1, 0.08, 0.7);
    const trem = s.ctx.createGain();
    trem.connect(g);
    const lfo = osc(s, 'sine', 11, s.ctx.createGain(), s.t, s.t + 0.9);
    const depth = s.ctx.createGain();
    depth.gain.value = 0.5;
    lfo.disconnect();
    lfo.connect(depth).connect(trem.gain);
    const f = filter(s, 'bandpass', 1800, 6, trem);
    f.frequency.exponentialRampToValueAtTime(900, s.t + 0.8);
    noiseSrc(s, f, s.t, s.t + 0.9);
    const g2 = env(s, 0.08, 0.1, 0.6);
    const o = osc(s, 'sine', 1240, g2, s.t, s.t + 0.8);
    o.frequency.exponentialRampToValueAtTime(980 * s.pitch, s.t + 0.7);
  },
  'scare.shock': (s) => {
    // Knall plus Absacken
    const g = env(s, 0.6, 0.001, 0.12);
    noiseSrc(s, filter(s, 'highpass', 900, 0.7, g), s.t, s.t + 0.15);
    const g2 = env(s, 0.6, 0.002, 0.4);
    const o = osc(s, 'sawtooth', 220, filter(s, 'lowpass', 900, 1, g2), s.t, s.t + 0.45);
    o.frequency.exponentialRampToValueAtTime(40 * s.pitch, s.t + 0.4);
  },
  lure: (s) => {
    // Spieluhr: zwei helle Töne
    bell(s, 1568, 0.6, 0.12);
    bell(s, 2093, 0.6, 0.1, s.t + 0.12);
  },
  flee: (s) => {
    // erschrockenes Luftholen: Rauschen mit steigendem Formant
    const g = env(s, 1.3, 0.01, 0.25);
    const f = filter(s, 'bandpass', 700, 4, g);
    f.frequency.exponentialRampToValueAtTime(2600, s.t + 0.2);
    noiseSrc(s, f, s.t, s.t + 0.3);
  },
  bigScare: (s) => {
    // Orchesterschlag: Cluster aus verstimmten Sägezähnen plus Paukenschlag
    const g = env(s, 0.2, 0.004, 1.2);
    const lp = filter(s, 'lowpass', 2600, 0.8, g);
    lp.frequency.exponentialRampToValueAtTime(300, s.t + 1.1);
    for (const f of [110, 116.5, 164.8, 233]) osc(s, 'sawtooth', f, lp, s.t, s.t + 1.3);
    const g2 = env(s, 0.7, 0.002, 0.6);
    const o = osc(s, 'sine', 90, g2, s.t, s.t + 0.6);
    o.frequency.exponentialRampToValueAtTime(35 * s.pitch, s.t + 0.5);
  },
  heart: (s) => {
    // Der Spiegel der Gräfin bekommt einen Riss: dumpfer Schlag, scharfes Knacken, Glasklirren
    const g = env(s, 0.7, 0.004, 0.25);
    const o = osc(s, 'sine', 80, g, s.t, s.t + 0.3);
    o.frequency.exponentialRampToValueAtTime(40, s.t + 0.25);
    const crack = env(s, 0.5, 0.001, 0.09);
    noiseSrc(s, filter(s, 'highpass', 2500, 1.5, crack), s.t, s.t + 0.12);
    [2637, 3520, 3136, 4186].forEach((f, i) => {
      const at = s.t + 0.03 + i * 0.045;
      const gi = env(s, 0.07, 0.002, 0.35, at);
      osc(s, 'sine', f, gi, at, at + 0.4);
    });
    // leiser, unheimlicher Nachhall
    const g3 = env(s, 0.08, 0.05, 0.9);
    const lp = filter(s, 'lowpass', 900, 1, g3);
    osc(s, 'sawtooth', 185, lp, s.t, s.t + 1);
    osc(s, 'sawtooth', 196, lp, s.t, s.t + 1);
  },
  waveStart: (s) => {
    // ferne Turmglocke
    bell(s, 196, 2.6, 0.35);
  },
  waveEnd: (s) => {
    // leiser, unaufgelöster Akkord
    for (const [i, f] of [220, 261.6, 349.2].entries()) {
      const g = env(s, 0.09, 0.15, 1.4, s.t + i * 0.08);
      osc(s, 'triangle', f, g, s.t + i * 0.08, s.t + 1.8);
    }
  },
  won: (s) => {
    [261.6, 329.6, 392, 523.3, 659.3].forEach((f, i) => bell(s, f, 1.6, 0.16, s.t + i * 0.13));
  },
  lost: (s) => {
    [392, 370, 311, 233, 185].forEach((f, i) => {
      const g = env(s, 0.14, 0.03, 0.9, s.t + i * 0.22);
      osc(s, 'sawtooth', f, filter(s, 'lowpass', 900, 1, g), s.t + i * 0.22, s.t + i * 0.22 + 1);
    });
  },
};
