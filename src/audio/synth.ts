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
  | 'lost'
  // Spukwesen beim Auslösen (eigener Klang je Spukwesen, Name = Spukwesen-ID)
  | 'haunt.bells'
  | 'haunt.organ'
  | 'haunt.candles'
  | 'haunt.portrait'
  | 'haunt.chandelier'
  | 'haunt.armor'
  | 'haunt.crockery'
  // Stimmen der Besucher (Tonhöhe je Besucher über `pitch`)
  | 'voice.yelp'
  | 'voice.awe'
  | 'voice.murmur'
  // Atmosphäre einzelner Räume und der Nacht
  | 'amb.tick'
  | 'amb.crackle'
  | 'amb.drip'
  | 'amb.pages'
  | 'amb.steps'
  | 'amb.musicbox'
  | 'amb.owl'
  | 'amb.thunder'
  | 'amb.strike'
  // Türen der Gräfin: aufknarren, zufallen, am verriegelten Schloss rütteln
  | 'door.open'
  | 'door.close'
  | 'door.locked';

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

/** Stimme aus Sägezahn und Formantfiltern (Vokal), Tonhöhe folgt `pitch`. */
function voice(
  s: SynthContext,
  at: number,
  length: number,
  peak: number,
  f0: number[],
  formants: [number, number][],
  breath = 0.3,
) {
  const g = env(s, peak, Math.min(0.04, length * 0.2), length, at);
  // höhere Stimmen haben auch etwas höhere Formanten (Kinder klingen heller)
  const fScale = Math.sqrt(s.pitch);
  const mix = s.ctx.createGain();
  mix.gain.value = 1;
  const lp = filter(s, 'lowpass', 3200, 0.7, g);
  for (const [freq, q] of formants) {
    const bp = s.ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = freq * fScale;
    bp.Q.value = q;
    mix.connect(bp).connect(lp);
  }
  const o = s.ctx.createOscillator();
  o.type = 'sawtooth';
  const step = length / Math.max(1, f0.length - 1);
  f0.forEach((f, i) => {
    if (i === 0) o.frequency.setValueAtTime(f * s.pitch, at);
    else o.frequency.linearRampToValueAtTime(f * s.pitch, at + i * step);
  });
  // leichtes Vibrato wirkt menschlicher
  const vib = s.ctx.createOscillator();
  vib.frequency.value = 5.5;
  const vibDepth = s.ctx.createGain();
  vibDepth.gain.value = 4 * s.pitch;
  vib.connect(vibDepth).connect(o.frequency);
  o.connect(mix);
  o.start(at);
  o.stop(at + length + 0.1);
  vib.start(at);
  vib.stop(at + length + 0.1);
  if (breath > 0) {
    const bg = env(s, peak * breath, 0.01, length * 0.8, at);
    noiseSrc(s, filter(s, 'bandpass', 1600 * fScale, 1.2, bg), at, at + length);
  }
}

/** Kurzer, trockener Schlag (Schritt, Buch, Holz). */
function thump(s: SynthContext, at: number, freq: number, peak: number, length = 0.12) {
  const g = env(s, peak, 0.002, length, at);
  const o = osc(s, 'sine', freq, g, at, at + length + 0.05);
  o.frequency.exponentialRampToValueAtTime(freq * 0.5, at + length);
  const n = env(s, peak * 0.4, 0.001, length * 0.4, at);
  noiseSrc(s, filter(s, 'lowpass', 900, 0.7, n), at, at + length * 0.5);
}

/** Porzellan: kurzes, helles Klirren mit unharmonischen Teiltönen. */
function clink(s: SynthContext, at: number, base: number, peak: number) {
  [1, 2.32, 4.25, 6.63].forEach((p, i) => {
    const g = env(s, peak / (i + 1), 0.001, 0.12 / (1 + i * 0.3), at);
    osc(s, 'sine', base * p, g, at, at + 0.2);
  });
  const n = env(s, peak * 0.5, 0.001, 0.03, at);
  noiseSrc(s, filter(s, 'highpass', 4000, 0.8, n), at, at + 0.05);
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
  // ---------- Spukwesen ----------
  'haunt.bells': (s) => {
    // Dienstbotenglocken an der Wand: mehrere kleine Glocken, unruhig hintereinander
    [0, 0.07, 0.15, 0.21, 0.3].forEach((d, i) =>
      bell(s, [1320, 1480, 1245, 1395, 1310][i]!, 0.5, 0.16, s.t + d),
    );
  },
  'haunt.organ': (s) => {
    // Orgel: verminderter Akkord, schwillt an und hallt nach
    const g = env(s, 0.16, 0.18, 1.5);
    const lp = filter(s, 'lowpass', 1800, 0.8, g);
    for (const f of [65.4, 130.8, 155.6, 185, 220]) {
      osc(s, 'sawtooth', f, lp, s.t, s.t + 1.8);
      osc(s, 'square', f * 2.003, lp, s.t, s.t + 1.8);
    }
  },
  'haunt.candles': (s) => {
    // Alle Flammen werden gleichzeitig ausgeblasen: Hauch, Fauchen, Zischen
    const g = env(s, 0.5, 0.06, 0.55);
    const f = filter(s, 'bandpass', 900, 0.9, g);
    f.frequency.exponentialRampToValueAtTime(250, s.t + 0.55);
    noiseSrc(s, f, s.t, s.t + 0.7);
    const hiss = env(s, 0.12, 0.01, 0.25, s.t + 0.25);
    noiseSrc(s, filter(s, 'highpass', 5000, 1, hiss), s.t + 0.25, s.t + 0.55);
  },
  'haunt.portrait': (s) => {
    // Die Augen im Porträt folgen dir: Holzrahmen knarzt, dann Flüstern
    const g = env(s, 0.12, 0.05, 0.45);
    const o = osc(s, 'sawtooth', 110, filter(s, 'bandpass', 900, 9, g), s.t, s.t + 0.5);
    o.frequency.linearRampToValueAtTime(80 * s.pitch, s.t + 0.45);
    RECIPES['scare.creepy']({ ...s, t: s.t + 0.25, gain: s.gain * 0.8 });
  },
  'haunt.chandelier': (s) => {
    // Kronleuchter: Kette rasselt, Kristall klirrt, schwerer Aufschlag
    for (let i = 0; i < 7; i++)
      clink(s, s.t + i * 0.04 + Math.random() * 0.02, 1900 + i * 230, 0.08);
    thump(s, s.t + 0.38, 70, 0.75, 0.35);
    const n = env(s, 0.3, 0.002, 0.5, s.t + 0.38);
    noiseSrc(s, filter(s, 'highpass', 2600, 0.7, n), s.t + 0.38, s.t + 0.9);
    for (let i = 0; i < 6; i++)
      clink(s, s.t + 0.42 + i * 0.05 + Math.random() * 0.03, 2400 + Math.random() * 1800, 0.06);
  },
  'haunt.armor': (s) => {
    // Ritterrüstung: zwei schwere, metallische Schritte und ein Scheppern
    [0, 0.32].forEach((d) => {
      thump(s, s.t + d, 95, 0.6, 0.18);
      bell(s, 410 + d * 60, 0.35, 0.09, s.t + d + 0.005);
    });
    bell(s, 560, 0.6, 0.14, s.t + 0.6);
    bell(s, 612, 0.5, 0.1, s.t + 0.63);
  },
  'haunt.crockery': (s) => {
    // Fliegendes Geschirr: Teller klappern, fliegen und zerspringen
    for (let i = 0; i < 6; i++)
      clink(s, s.t + i * 0.06 + Math.random() * 0.03, 1500 + Math.random() * 500, 0.07);
    const w = env(s, 0.2, 0.15, 0.2, s.t + 0.25);
    const wf = filter(s, 'bandpass', 600, 2, w);
    wf.frequency.exponentialRampToValueAtTime(1800, s.t + 0.55);
    noiseSrc(s, wf, s.t + 0.25, s.t + 0.6);
    const crash = env(s, 0.35, 0.001, 0.35, s.t + 0.6);
    noiseSrc(s, filter(s, 'highpass', 2200, 0.8, crash), s.t + 0.6, s.t + 1);
    for (let i = 0; i < 8; i++)
      clink(s, s.t + 0.6 + Math.random() * 0.25, 2200 + Math.random() * 2600, 0.07);
  },

  // ---------- Stimmen ----------
  'voice.yelp': (s) => {
    // kurzes, erschrockenes „Ah!“ – ein Zusammenzucken, kein Schrei
    voice(
      s,
      s.t,
      0.32,
      1.5,
      [250, 420, 330],
      [
        [800, 6],
        [1250, 7],
        [2600, 8],
      ],
      0.16,
    );
  },
  'voice.awe': (s) => {
    // verzaubertes „Ooh …“
    voice(
      s,
      s.t,
      0.75,
      1.2,
      [230, 250, 205],
      [
        [420, 7],
        [800, 8],
      ],
      0.06,
    );
  },
  'voice.murmur': (s) => {
    // gedämpftes Reden, wie durch eine Wand: ein paar Silben ohne Worte
    const vowels: [number, number][][] = [
      [
        [700, 6],
        [1200, 7],
      ],
      [
        [400, 7],
        [2000, 8],
      ],
      [
        [500, 6],
        [900, 7],
      ],
    ];
    const count = 3 + Math.floor(Math.random() * 3);
    let at = s.t;
    for (let i = 0; i < count; i++) {
      const len = 0.09 + Math.random() * 0.1;
      const f = 150 + Math.random() * 40;
      voice(s, at, len, 0.7, [f, f * (0.9 + Math.random() * 0.2)], vowels[i % 3]!, 0.25);
      at += len + 0.03 + Math.random() * 0.05;
    }
  },

  // ---------- Atmosphäre ----------
  'amb.tick': (s) => {
    // Standuhr: Tick (hell) und Tack (tiefer) wechseln über `pitch`
    const g = env(s, 0.5, 0.001, 0.025);
    noiseSrc(s, filter(s, 'bandpass', 2400 * s.pitch, 6, g), s.t, s.t + 0.04);
    const g2 = env(s, 0.2, 0.001, 0.05);
    osc(s, 'sine', 1100 * s.pitch, g2, s.t, s.t + 0.06);
  },
  'amb.crackle': (s) => {
    // Kaminfeuer: ein paar Knackser und leises Fauchen
    const count = 2 + Math.floor(Math.random() * 4);
    for (let i = 0; i < count; i++) {
      const at = s.t + Math.random() * 0.6;
      const g = env(s, 0.25 + Math.random() * 0.4, 0.001, 0.008 + Math.random() * 0.02, at);
      noiseSrc(s, filter(s, 'highpass', 1500 + Math.random() * 2500, 0.8, g), at, at + 0.04);
    }
    const r = env(s, 0.12, 0.2, 0.6);
    noiseSrc(s, filter(s, 'lowpass', 300, 0.7, r), s.t, s.t + 0.9);
  },
  'amb.drip': (s) => {
    // Tropfender Wasserhahn: kurzer „Plopp“ mit steigender Tonhöhe
    const g = env(s, 0.3, 0.001, 0.07);
    const o = osc(s, 'sine', 700, g, s.t, s.t + 0.09);
    o.frequency.exponentialRampToValueAtTime(1700 * s.pitch, s.t + 0.05);
  },
  'amb.pages': (s) => {
    // Seiten blättern sich von selbst um
    [0, 0.22].forEach((d) => {
      const g = env(s, 0.25, 0.04, 0.14, s.t + d);
      const f = filter(s, 'bandpass', 2600, 1.5, g);
      f.frequency.exponentialRampToValueAtTime(4200, s.t + d + 0.15);
      noiseSrc(s, f, s.t + d, s.t + d + 0.2);
    });
  },
  'amb.steps': (s) => {
    // Schritte im Obergeschoss, wo niemand ist
    for (let i = 0; i < 4; i++) thump(s, s.t + i * 0.55 + Math.random() * 0.05, 85, 0.35);
  },
  'amb.musicbox': (s) => {
    // ein paar Töne einer verstimmten Spieluhr, die langsam ausläuft
    [1318, 1174, 1046, 988, 880].forEach((f, i) =>
      bell(s, f * (1 - i * 0.004), 0.8, 0.09, s.t + i * (0.32 + i * 0.07)),
    );
  },
  'amb.owl': (s) => {
    // Waldkauz in der Ferne: „Huu … hu-huuu“
    [
      [0, 0.45],
      [0.75, 0.15],
      [0.95, 0.6],
    ].forEach(([d, len]) => {
      const g = env(s, 0.18, 0.06, len!, s.t + d!);
      const o = osc(
        s,
        'sine',
        410,
        filter(s, 'lowpass', 1200, 0.7, g),
        s.t + d!,
        s.t + d! + len! + 0.1,
      );
      o.frequency.linearRampToValueAtTime(370 * s.pitch, s.t + d! + len!);
    });
  },
  'amb.thunder': (s) => {
    // fernes Donnergrollen
    const g = env(s, 1.6, 0.4, 3);
    const f = filter(s, 'lowpass', 220, 0.8, g);
    f.frequency.exponentialRampToValueAtTime(70, s.t + 3);
    noiseSrc(s, f, s.t, s.t + 3.5);
    const crack = env(s, 0.18, 0.05, 0.6, s.t + 0.05);
    noiseSrc(s, filter(s, 'bandpass', 500, 0.8, crack), s.t + 0.05, s.t + 0.7);
  },
  'amb.strike': (s) => {
    // Schlag der Standuhr in der Halle
    bell(s, 233, 2.2, 0.3);
    bell(s, 466.5, 1.2, 0.08);
  },
  'door.open': (s) => {
    // altes Scharnier: knarrendes Quietschen, das in der Tonhöhe wandert
    const g = env(s, 0.18, 0.06, 0.55);
    const bp = filter(s, 'bandpass', 900, 9, g);
    const o = osc(s, 'sawtooth', 210, bp, s.t, s.t + 0.65);
    o.frequency.linearRampToValueAtTime(260 * s.pitch, s.t + 0.25);
    o.frequency.linearRampToValueAtTime(190 * s.pitch, s.t + 0.6);
    // Knarzen: das Holz ruckelt in schnellen Stößen
    const am = s.ctx.createOscillator();
    am.frequency.value = 26;
    const depth = s.ctx.createGain();
    depth.gain.value = 0.5;
    am.connect(depth).connect(bp.frequency);
    am.start(s.t);
    am.stop(s.t + 0.7);
  },
  'door.close': (s) => {
    // kurzes Knarren, dann fällt die Tür ins Schloss
    const g = env(s, 0.12, 0.03, 0.2);
    const o = osc(s, 'sawtooth', 240, filter(s, 'bandpass', 1100, 8, g), s.t, s.t + 0.25);
    o.frequency.linearRampToValueAtTime(170 * s.pitch, s.t + 0.22);
    thump(s, s.t + 0.24, 120, 0.6, 0.18);
    clink(s, s.t + 0.26, 1400, 0.08);
  },
  'door.locked': (s) => {
    // Klinke runter, Tür klemmt: zweimal rütteln, Riegel klappert
    for (let i = 0; i < 3; i++) {
      thump(s, s.t + i * 0.11, 170 + i * 12, 0.35, 0.07);
      clink(s, s.t + i * 0.11 + 0.01, 900 + i * 60, 0.06);
    }
  },
};
