import { describe, expect, it, vi } from 'vitest';
import {
  BACKUP_KEY,
  CORRUPT_KEY,
  emptySave,
  migrate,
  MIGRATIONS,
  SAVE_KEY,
  SAVE_VERSION,
  SaveStore,
} from '../src/save/save';

function memory(initial: Record<string, string> = {}) {
  const data = new Map(Object.entries(initial));
  return {
    data,
    getItem: (k: string) => data.get(k) ?? null,
    setItem: (k: string, v: string) => void data.set(k, v),
  };
}

describe('Speicherstand', () => {
  it('es gibt für jede Version eine Migration', () => {
    expect(MIGRATIONS).toHaveLength(SAVE_VERSION);
  });

  it('neues Gerät: leerer Stand', () => {
    const s = new SaveStore(memory(), 0);
    expect(s.get().tutorial.guided).toBe(false);
    expect(s.get().progress.missions).toEqual({});
  });

  it('übernimmt die alten Einzelschlüssel aus Version 0.3 (Tester verlieren nichts)', () => {
    const kv = memory({
      'boobastion.locale': 'en',
      'boobastion.settings.v1': JSON.stringify({ shake: false, volMaster: 0.4 }),
      'boobastion.tutorial.v1': JSON.stringify({ guided: true, seen: ['tip:fear'] }),
      'boobastion.playtest.v1': JSON.stringify({ count: 3, lines: ['a', 'b'] }),
    });
    const s = new SaveStore(kv, 0);
    expect(s.get()).toMatchObject({
      version: SAVE_VERSION,
      locale: 'en',
      settings: { shake: false, volMaster: 0.4 },
      tutorial: { guided: true, seen: ['tip:fear'] },
      playtest: { count: 3, lines: ['a', 'b'] },
    });
    // sofort im neuen Format gesichert
    expect(JSON.parse(kv.data.get(SAVE_KEY)!).version).toBe(SAVE_VERSION);
  });

  it('kaputte Werte fallen auf Standard zurück, ohne den Rest zu verlieren', () => {
    const d = migrate({
      version: 1,
      locale: 42,
      settings: { textSize: 99, shake: false },
      tutorial: { guided: 'ja', seen: ['ok', 5] },
      progress: { missions: { 'herrenhaus-1': { plays: 2, wins: 1, stars: 7 }, '<script>': {} } },
      playtest: 'quatsch',
    });
    expect(d.locale).toBeNull();
    expect(d.settings).toEqual({ shake: false });
    expect(d.tutorial).toEqual({ guided: false, seen: ['ok'] });
    expect(d.progress.missions).toEqual({
      'herrenhaus-1': { plays: 2, wins: 1, stars: 3, bestHealth: 0 },
    });
    expect(d.playtest).toEqual({ count: 0, lines: [] });
  });

  it('kaputter Hauptstand: Sicherung wird geladen, Kaputtes aufgehoben', () => {
    const good = { ...emptySave(), locale: 'de' };
    const kv = memory({ [SAVE_KEY]: '{kaputt', [BACKUP_KEY]: JSON.stringify(good) });
    const s = new SaveStore(kv, 0);
    expect(s.get().locale).toBe('de');
    expect(kv.data.get(CORRUPT_KEY)).toBe('{kaputt');
  });

  it('vor jedem Schreiben bleibt der letzte Stand als Sicherung', () => {
    const kv = memory();
    const s = new SaveStore(kv, 0);
    s.update((d) => void (d.locale = 'de'));
    s.flush();
    s.update((d) => void (d.locale = 'en'));
    s.flush();
    expect(JSON.parse(kv.data.get(SAVE_KEY)!).locale).toBe('en');
    expect(JSON.parse(kv.data.get(BACKUP_KEY)!).locale).toBe('de');
  });

  it('mehrere Änderungen werden gebündelt gespeichert', () => {
    vi.useFakeTimers();
    const kv = memory({ [SAVE_KEY]: JSON.stringify(emptySave()) });
    const spy = vi.spyOn(kv, 'setItem');
    const s = new SaveStore(kv, 300);
    for (let i = 0; i < 10; i++) s.update((d) => void d.playtest.count++);
    expect(spy).not.toHaveBeenCalled();
    vi.advanceTimersByTime(300);
    expect(spy).toHaveBeenCalledTimes(2); // Sicherung + Hauptstand
    vi.useRealTimers();
  });

  it('Stand aus einer neueren Version wird gelesen, aber nie überschrieben', () => {
    const future = { ...emptySave(), version: SAVE_VERSION + 1, locale: 'en', neuesFeld: 1 };
    const raw = JSON.stringify(future);
    const kv = memory({ [SAVE_KEY]: raw });
    const s = new SaveStore(kv, 0);
    expect(s.readOnly).toBe(true);
    expect(s.get().locale).toBe('en');
    s.update((d) => void (d.locale = 'de'));
    s.flush();
    expect(kv.data.get(SAVE_KEY)).toBe(raw);
  });

  it('Sichern und Laden als Text, auch mit Umlauten', () => {
    const a = new SaveStore(memory(), 0);
    a.update((d) => void (d.playtest.lines = ['Größe ÄÖÜ ★']));
    const code = a.export();
    const b = new SaveStore(memory(), 0);
    expect(b.import(code)).toBe(true);
    expect(b.get().playtest.lines).toEqual(['Größe ÄÖÜ ★']);
    expect(b.import('kein code')).toBe(false);
  });

  it('Missionsergebnis: Bestwerte bleiben, Spiele werden gezählt', () => {
    const s = new SaveStore(memory(), 0);
    s.recordMission('herrenhaus-1', true, 2, 14);
    s.recordMission('herrenhaus-1', false, 0, 0);
    const m = s.recordMission('herrenhaus-1', true, 1, 9);
    expect(m).toEqual({ plays: 3, wins: 2, stars: 2, bestHealth: 14 });
  });

  it('ohne Speicher (privater Modus) läuft alles, nur ohne Sichern', () => {
    const s = new SaveStore(null, 0);
    s.update((d) => void (d.locale = 'de'));
    expect(() => s.flush()).not.toThrow();
    expect(s.get().locale).toBe('de');
  });
});
