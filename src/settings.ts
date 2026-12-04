/**
 * Einstellungen des Spielers. Werden lokal gespeichert und gelten sofort.
 * Neue Einstellung: in `Settings` und `DEFAULTS` ergänzen. Fehlende Werte in alten
 * Speicherständen werden automatisch mit dem Standard aufgefüllt.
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

const KEY = 'boobastion.settings.v1';

type Listener = (s: Settings) => void;

export class SettingsStore {
  private value: Settings;
  private listeners = new Set<Listener>();

  constructor(private readonly storage: Pick<Storage, 'getItem' | 'setItem'> | null) {
    this.value = { ...DEFAULTS, ...this.read() };
  }

  private read(): Partial<Settings> {
    try {
      const raw = this.storage?.getItem(KEY);
      if (!raw) return {};
      const parsed = JSON.parse(raw) as Record<string, unknown>;
      // Nur bekannte Schlüssel mit passendem Typ übernehmen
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
    } catch {
      return {};
    }
  }

  get(): Readonly<Settings> {
    return this.value;
  }

  set<K extends keyof Settings>(key: K, v: Settings[K]): void {
    if (this.value[key] === v) return;
    this.value = { ...this.value, [key]: v };
    try {
      this.storage?.setItem(KEY, JSON.stringify(this.value));
    } catch {
      // Speicher voll oder gesperrt: gilt dann nur für diese Sitzung
    }
    for (const l of this.listeners) l(this.value);
  }

  onChange(l: Listener): () => void {
    this.listeners.add(l);
    return () => this.listeners.delete(l);
  }
}

export function createSettings(): SettingsStore {
  try {
    return new SettingsStore(localStorage);
  } catch {
    // Speicher gesperrt (privater Modus o. Ä.)
    return new SettingsStore(null);
  }
}
