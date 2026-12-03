import { sanitizeSettings, type Settings } from '../settings';
import { EMPTY_MEMORY, type TutorialMemory } from '../game/tutorial';

/**
 * Speicherstand: alles, was das Spiel sich auf einem Gerät merkt, an einer Stelle.
 *
 * - **Versioniert:** Jeder Stand trägt eine Versionsnummer. Ändert sich der Aufbau, kommt
 *   eine Migration hinzu, die alte Stände in den neuen Aufbau überführt. So überleben
 *   Spielstände der Tester jedes Update.
 * - **Robust:** Jeder Abschnitt wird beim Laden geprüft. Kaputte oder fremde Werte fallen
 *   auf den Standard zurück, statt das Spiel abstürzen zu lassen.
 * - **Sicherung:** Vor jedem Schreiben wird der letzte gute Stand als Sicherung behalten.
 *   Ist der Hauptstand kaputt, lädt das Spiel die Sicherung.
 * - **Vorwärts sicher:** Ein Stand aus einer neueren Spielversion wird gelesen, so gut es
 *   geht, aber nie überschrieben.
 *
 * Leitlinien: docs/technik/speicherstand.md
 */

export const SAVE_VERSION = 1;
export const SAVE_KEY = 'boobastion.save';
export const BACKUP_KEY = 'boobastion.save.bak';
export const CORRUPT_KEY = 'boobastion.save.kaputt';

export interface MissionProgress {
  plays: number;
  wins: number;
  /** beste Sternzahl (0–3) */
  stars: number;
  /** bester verbliebener Hausfrieden */
  bestHealth: number;
}

export interface SaveData {
  version: number;
  /** wann dieser Stand zuerst angelegt wurde (ISO-Datum) */
  created: string;
  locale: string | null;
  settings: Partial<Settings>;
  tutorial: TutorialMemory;
  progress: { missions: Record<string, MissionProgress> };
  playtest: { count: number; lines: string[] };
}

export function emptySave(now = new Date()): SaveData {
  return {
    version: SAVE_VERSION,
    created: now.toISOString(),
    locale: null,
    settings: {},
    tutorial: { ...EMPTY_MEMORY, seen: [] },
    progress: { missions: {} },
    playtest: { count: 0, lines: [] },
  };
}

export type KeyValue = Pick<Storage, 'getItem' | 'setItem'>;

// ---------- Migrationen ----------

/**
 * Migration von Version N auf N+1. Index 0 überführt „Version 0“: die einzelnen
 * Speicherschlüssel der Versionen bis 0.3, bevor es einen gemeinsamen Speicherstand gab.
 * Neue Migrationen nur anhängen, nie bestehende ändern.
 */
type Migration = (data: Record<string, unknown>, kv: KeyValue | null) => Record<string, unknown>;

export const MIGRATIONS: Migration[] = [
  // 0 → 1: alte Einzelschlüssel einsammeln
  (_data, kv) => {
    const read = (key: string): unknown => {
      try {
        const raw = kv?.getItem(key);
        return raw ? (key === 'boobastion.locale' ? raw : JSON.parse(raw)) : undefined;
      } catch {
        return undefined;
      }
    };
    return {
      version: 1,
      created: new Date().toISOString(),
      locale: read('boobastion.locale') ?? null,
      settings: read('boobastion.settings.v1') ?? {},
      tutorial: read('boobastion.tutorial.v1') ?? {},
      progress: { missions: {} },
      playtest: read('boobastion.playtest.v1') ?? {},
    };
  },
];

/** Bringt rohe Daten beliebiger bekannter Version auf den aktuellen Aufbau und prüft sie. */
export function migrate(raw: unknown, kv: KeyValue | null = null): SaveData {
  let data: Record<string, unknown> =
    raw && typeof raw === 'object' ? { ...(raw as Record<string, unknown>) } : {};
  let version = typeof data.version === 'number' ? data.version : 0;
  while (version < SAVE_VERSION) {
    data = MIGRATIONS[version]!(data, kv);
    version++;
    data.version = version;
  }
  return sanitize(data);
}

// ---------- Prüfen ----------

const isObj = (v: unknown): v is Record<string, unknown> =>
  !!v && typeof v === 'object' && !Array.isArray(v);
const int = (v: unknown, min: number, max: number, fallback = 0) =>
  typeof v === 'number' && Number.isFinite(v)
    ? Math.max(min, Math.min(max, Math.round(v)))
    : fallback;

export function sanitize(data: Record<string, unknown>): SaveData {
  const base = emptySave();
  const tut = isObj(data.tutorial) ? data.tutorial : {};
  const pt = isObj(data.playtest) ? data.playtest : {};
  const missions: Record<string, MissionProgress> = {};
  const rawMissions =
    isObj(data.progress) && isObj(data.progress.missions) ? data.progress.missions : {};
  for (const [id, m] of Object.entries(rawMissions)) {
    if (!isObj(m) || !/^[\w-]{1,64}$/.test(id)) continue;
    missions[id] = {
      plays: int(m.plays, 0, 1e6),
      wins: int(m.wins, 0, 1e6),
      stars: int(m.stars, 0, 3),
      bestHealth: int(m.bestHealth, 0, 1e6),
    };
  }
  return {
    version: typeof data.version === 'number' ? Math.max(data.version, SAVE_VERSION) : SAVE_VERSION,
    created: typeof data.created === 'string' ? data.created.slice(0, 40) : base.created,
    locale: typeof data.locale === 'string' ? data.locale.slice(0, 8) : null,
    settings: sanitizeSettings(data.settings),
    tutorial: {
      guided: tut.guided === true,
      seen: Array.isArray(tut.seen)
        ? tut.seen.filter((s): s is string => typeof s === 'string').slice(0, 500)
        : [],
    },
    progress: { missions },
    playtest: {
      count: int(pt.count, 0, 1e6),
      lines: Array.isArray(pt.lines)
        ? pt.lines.filter((s): s is string => typeof s === 'string').slice(-30)
        : [],
    },
  };
}

// ---------- Laden und Speichern ----------

export class SaveStore {
  private data: SaveData;
  /** Stand stammt aus einer neueren Spielversion: nicht überschreiben */
  readonly readOnly: boolean;
  private timer: ReturnType<typeof setTimeout> | null = null;

  constructor(
    private readonly kv: KeyValue | null,
    private readonly delayMs = 300,
  ) {
    const { data, version } = this.load();
    this.data = data;
    this.readOnly = version > SAVE_VERSION;
    // Erster Start mit gemeinsamem Speicherstand: Migration sofort sichern
    if (version < SAVE_VERSION) this.flush();
  }

  private parse(key: string): { ok: boolean; value: unknown } {
    try {
      const raw = this.kv?.getItem(key);
      if (raw == null) return { ok: true, value: null };
      return { ok: true, value: JSON.parse(raw) };
    } catch {
      return { ok: false, value: null };
    }
  }

  private load(): { data: SaveData; version: number } {
    let main = this.parse(SAVE_KEY);
    if (!main.ok || (main.value !== null && !isObj(main.value))) {
      // Hauptstand kaputt: zur Fehlersuche aufheben, Sicherung versuchen
      try {
        const raw = this.kv?.getItem(SAVE_KEY);
        if (raw) this.kv?.setItem(CORRUPT_KEY, raw);
      } catch {
        // egal
      }
      main = this.parse(BACKUP_KEY);
      if (!main.ok || !isObj(main.value)) main = { ok: true, value: null };
    }
    const value = main.value as Record<string, unknown> | null;
    const version = value && typeof value.version === 'number' ? value.version : 0;
    return { data: migrate(value ?? {}, this.kv), version };
  }

  get(): Readonly<SaveData> {
    return this.data;
  }

  /** Ändert den Stand und speichert kurz danach (mehrere Änderungen werden gebündelt). */
  update(change: (d: SaveData) => void): void {
    change(this.data);
    if (this.timer) return;
    this.timer = setTimeout(() => this.flush(), this.delayMs);
  }

  /** Sofort speichern, z. B. bevor die Seite geschlossen wird. */
  flush(): void {
    if (this.timer) clearTimeout(this.timer);
    this.timer = null;
    if (this.readOnly || !this.kv) return;
    try {
      const previous = this.kv.getItem(SAVE_KEY);
      if (previous) this.kv.setItem(BACKUP_KEY, previous);
      this.kv.setItem(SAVE_KEY, JSON.stringify(this.data));
    } catch {
      // Speicher voll oder gesperrt: Stand gilt dann nur für diese Sitzung
    }
  }

  /** Stand als Text zum Sichern oder für Fehlerberichte. */
  export(): string {
    const bytes = new TextEncoder().encode(JSON.stringify(this.data));
    return btoa(String.fromCharCode(...bytes));
  }

  /** Text aus `export()` wieder einlesen. Gibt false zurück, wenn er nicht lesbar ist. */
  import(code: string): boolean {
    try {
      const bytes = Uint8Array.from(atob(code.trim()), (c) => c.charCodeAt(0));
      const parsed: unknown = JSON.parse(new TextDecoder().decode(bytes));
      if (!isObj(parsed)) return false;
      this.data = migrate(parsed, null);
      this.flush();
      return true;
    } catch {
      return false;
    }
  }

  /** Ergebnis einer Mission eintragen. */
  recordMission(id: string, won: boolean, stars: number, health: number): MissionProgress {
    let result!: MissionProgress;
    this.update((d) => {
      const m = d.progress.missions[id] ?? { plays: 0, wins: 0, stars: 0, bestHealth: 0 };
      m.plays++;
      if (won) {
        m.wins++;
        m.stars = Math.max(m.stars, stars);
        m.bestHealth = Math.max(m.bestHealth, health);
      }
      d.progress.missions[id] = m;
      result = { ...m };
    });
    return result;
  }
}

/** Speicherstand des Browsers öffnen und um dauerhaften Speicher bitten. */
export function openSave(): SaveStore {
  const store = new SaveStore(browserStorage());
  // Bitte an den Browser, den Speicher nicht automatisch zu leeren (v. a. Safari)
  void navigator.storage?.persist?.().catch(() => false);
  addEventListener('pagehide', () => store.flush());
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) store.flush();
  });
  return store;
}

function browserStorage(): KeyValue | null {
  try {
    localStorage.getItem(SAVE_KEY);
    return localStorage;
  } catch {
    // privater Modus o. Ä.: Spielstand gilt nur für diese Sitzung
    return null;
  }
}
