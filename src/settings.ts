/**
 * Einstellungen des Spielers. Gelten sofort und landen im Speicherstand (src/save/save.ts).
 * Neue Einstellung: in `Settings` und `DEFAULTS` ergänzen (bei Auswahl auch in `CHOICES`).
 * Fehlende Werte in alten Speicherständen werden automatisch mit dem Standard aufgefüllt.
 */

export interface Settings {
  /** Bildschirmwackeln bei Treffern und Verlusten */
  shake: boolean;
  /** Vibration am Handy (wo das Gerät es kann) */
  vibration: boolean;
  /** Hinweise der Einführung zeigen */
  tips: boolean;
  /** Lautstärken 0..1 */
  volMaster: number;
  volSfx: number;
  volAmbience: number;
  /** Faktor für alle Schriftgrößen */
  textSize: number;
  /** Farbpalette der Schreckensarten */
  palette: 'normal' | 'cvd';
  /** Spieltempo-Faktor (Barrierefreiheit: ruhiger spielen) */
  gameSpeed: number;
  /** Bewegung: wie im Betriebssystem, reduziert oder voll */
  motion: 'auto' | 'reduced' | 'full';
}

/** Erlaubte Werte für Auswahl-Einstellungen. Alles andere fällt auf den Standard zurück. */
export const CHOICES = {
  textSize: [0.9, 1, 1.15, 1.3],
  palette: ['normal', 'cvd'],
  gameSpeed: [0.7, 1],
  motion: ['auto', 'reduced', 'full'],
} as const satisfies Partial<Record<keyof Settings, readonly unknown[]>>;

export const DEFAULTS: Settings = {
  shake: true,
  vibration: true,
  tips: true,
  volMaster: 0.8,
  volSfx: 1,
  volAmbience: 0.6,
  textSize: 1,
  palette: 'normal',
  gameSpeed: 1,
  motion: 'auto',
};

/** Prüft gespeicherte Einstellungen: nur bekannte Schlüssel mit passendem Typ und erlaubtem Wert. */
export function sanitizeSettings(raw: unknown): Partial<Settings> {
  if (!raw || typeof raw !== 'object') return {};
  const parsed = raw as Record<string, unknown>;
  const out: Partial<Settings> = {};
  for (const k of Object.keys(DEFAULTS) as (keyof Settings)[]) {
    const v = parsed[k];
    if (typeof v !== typeof DEFAULTS[k]) continue;
    const allowed = (CHOICES as Partial<Record<keyof Settings, readonly unknown[]>>)[k];
    if (allowed && !allowed.includes(v)) continue;
    if (typeof v === 'number' && !(v >= 0 && v <= 2)) continue;
    (out as Record<string, unknown>)[k] = v;
  }
  return out;
}

type Listener = (s: Settings) => void;

/** Einstellungen zur Laufzeit. Gespeichert wird über `onSave` im Speicherstand. */
export class SettingsStore {
  private value: Settings;
  private listeners = new Set<Listener>();

  constructor(
    initial: unknown = {},
    private readonly onSave: (s: Settings) => void = () => undefined,
  ) {
    this.value = { ...DEFAULTS, ...sanitizeSettings(initial) };
  }

  get(): Readonly<Settings> {
    return this.value;
  }

  set<K extends keyof Settings>(key: K, v: Settings[K]): void {
    if (this.value[key] === v) return;
    this.value = { ...this.value, [key]: v };
    this.onSave(this.value);
    for (const l of this.listeners) l(this.value);
  }

  onChange(l: Listener): () => void {
    this.listeners.add(l);
    return () => this.listeners.delete(l);
  }
}
