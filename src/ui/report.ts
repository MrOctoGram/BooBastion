import { compactLine, formatDuration, type RoundReport } from '../game/roundStats';
import type { I18n, MessageKey } from '../i18n';

/**
 * Testbericht am Rundenende: lesbarer Text plus kompakte Code-Zeile.
 * Teilen über das Teilen-Menü des Handys (z. B. WhatsApp), sonst in die Zwischenablage.
 */

const HISTORY_KEY = 'boobastion.playtest.v1';
const HISTORY_MAX = 30;

/** Speichert die Code-Zeile der Runde lokal und gibt die laufende Rundennummer zurück. */
export function rememberRound(report: RoundReport): number {
  try {
    const raw = localStorage.getItem(HISTORY_KEY);
    const data = raw ? (JSON.parse(raw) as { count: number; lines: string[] }) : null;
    const count = (data?.count ?? 0) + 1;
    const lines = [...(data?.lines ?? []), compactLine(report)].slice(-HISTORY_MAX);
    localStorage.setItem(HISTORY_KEY, JSON.stringify({ count, lines }));
    return count;
  } catch {
    return 1;
  }
}

export function reportText(r: RoundReport, i18n: I18n, round: number): string {
  const t = i18n.t.bind(i18n);
  const breaks = new Map<string, number>();
  for (const w of r.waves)
    for (const [k, v] of Object.entries(w.breakthroughs)) breaks.set(k, (breaks.get(k) ?? 0) + v);
  const list = [...breaks].map(([k, v]) => `${v}× ${t(`visitor.${k}` as MessageKey)}`).join(', ');
  return [
    t('report.heading'),
    t('report.result', {
      result:
        r.result === 'won' ? t('report.resultWon', { stars: r.stars }) : t('report.resultLost'),
      wave: r.wavesStarted,
      total: r.waveCount,
      health: r.houseHealth,
      max: r.houseMax,
    }),
    t('report.duration', {
      total: formatDuration(r.realSeconds),
      build: formatDuration(r.buildSeconds),
      round,
    }),
    t('report.breakthroughs', { list: list || t('report.none') }),
    '',
    t('report.questions'),
    t('report.q1'),
    t('report.q2'),
    t('report.q3'),
    t('report.q4'),
    t('report.q5'),
    '',
    t('report.code'),
    compactLine(r),
  ].join('\n');
}

/** Teilt den Text (Handy) oder kopiert ihn. Gibt zurück, was passiert ist. */
export async function shareOrCopy(text: string): Promise<'shared' | 'copied' | 'failed'> {
  const nav = navigator as Navigator & { share?: (d: { text: string }) => Promise<void> };
  const touch = matchMedia('(pointer: coarse)').matches;
  if (touch && nav.share) {
    try {
      await nav.share({ text });
      return 'shared';
    } catch (e) {
      // Abgebrochen: nichts weiter tun. Andere Fehler: auf Kopieren ausweichen.
      if (e instanceof DOMException && e.name === 'AbortError') return 'shared';
    }
  }
  try {
    await navigator.clipboard.writeText(text);
    return 'copied';
  } catch {
    return 'failed';
  }
}

/** Beschreibung des Geräts für den Bericht, ohne persönliche Daten. */
export function deviceLabel(): string {
  const touch = matchMedia('(pointer: coarse)').matches ? 'touch' : 'maus';
  return `${touch} ${window.innerWidth}x${window.innerHeight}@${Math.round(devicePixelRatio * 10) / 10}`;
}
