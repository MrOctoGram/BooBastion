/**
 * Ton auf dem iPhone (Safari und Home-Bildschirm-App) zuverlässig an – und nur, solange gespielt wird.
 *
 * Drei iOS-Eigenheiten:
 * 1. Web Audio startet nur in einer echten Nutzergeste. `pointerdown` zählt auf iOS nicht
 *    zuverlässig, `touchend` und `click` schon. Deshalb hören wir auf mehrere Gesten und spielen
 *    in der Geste einen stummen Puffer ab (klassisches Entsperren).
 * 2. Der Stummschalter am iPhone schaltet Web Audio ab. Ab iOS 17 lässt sich das mit
 *    `navigator.audioSession.type = 'playback'` lösen. Ältere Geräte brauchen einen Trick: ein
 *    unhörbares HTML-Audio-Element, das die Sitzung auf „Wiedergabe“ stellt.
 * 3. Beim Wechsel in den Hintergrund wird der Ton „unterbrochen“ und muss danach in einer
 *    Geste wieder aufgenommen werden.
 *
 * Wichtig (Toms Vorgabe): Nach dem Verlassen der App darf nichts mehr klingen. Beim Verstecken
 * wird alles sofort stumm geschaltet und angehalten: Sitzung zurück auf „auto“,
 * HTML-Element pausiert und geleert, keine Mediensteuerung auf dem Sperrbildschirm.
 */

interface AudioSessionLike {
  type: string;
}

export const GESTURE_EVENTS = ['touchend', 'click', 'pointerup', 'keydown'] as const;

function audioSession(): AudioSessionLike | null {
  const s = (navigator as unknown as { audioSession?: AudioSessionLike }).audioSession;
  return s && typeof s === 'object' ? s : null;
}

/** Winzige, stille WAV-Datei (0,5 s) für den Trick auf älteren iPhones. */
export function silentWav(sampleRate = 8000, seconds = 0.5): Uint8Array {
  const samples = Math.floor(sampleRate * seconds);
  const buf = new ArrayBuffer(44 + samples);
  const d = new DataView(buf);
  const text = (at: number, s: string) => {
    for (let i = 0; i < s.length; i++) d.setUint8(at + i, s.charCodeAt(i));
  };
  text(0, 'RIFF');
  d.setUint32(4, 36 + samples, true);
  text(8, 'WAVE');
  text(12, 'fmt ');
  d.setUint32(16, 16, true);
  d.setUint16(20, 1, true); // PCM
  d.setUint16(22, 1, true); // mono
  d.setUint32(24, sampleRate, true);
  d.setUint32(28, sampleRate, true); // Bytes pro Sekunde (8 Bit mono)
  d.setUint16(32, 1, true);
  d.setUint16(34, 8, true);
  text(36, 'data');
  d.setUint32(40, samples, true);
  // 8-Bit-PCM: 128 ist Stille
  for (let i = 0; i < samples; i++) d.setUint8(44 + i, 128);
  return new Uint8Array(buf);
}

export interface SessionHooks {
  /** In einer Nutzergeste: Kontext anlegen bzw. fortsetzen */
  onGesture(): void;
  /** App wird sichtbar (ohne Geste): fortsetzen versuchen */
  onShow(): void;
  /** App wird versteckt oder geschlossen: sofort stumm und anhalten */
  onHide(): void;
}

export class PlaybackSession {
  private element: HTMLAudioElement | null = null;
  private elementUrl: string | null = null;
  private active = false;

  constructor(private readonly hooks: SessionHooks) {
    const gesture = () => {
      if (document.hidden) return;
      this.activate();
      this.hooks.onGesture();
    };
    for (const name of GESTURE_EVENTS) window.addEventListener(name, gesture, true);
    const hide = () => this.hide();
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) hide();
      else this.show();
    });
    window.addEventListener('pagehide', hide);
    // „freeze“ kommt, wenn der Browser die Seite im Hintergrund einfriert
    document.addEventListener('freeze', hide);
    window.addEventListener('pageshow', () => {
      if (!document.hidden) this.show();
    });
  }

  /** Wiedergabe-Sitzung einschalten: ignoriert den Stummschalter, nur solange sichtbar. */
  private activate(): void {
    if (this.active) {
      // Das Element kann nach einer Unterbrechung pausiert sein
      if (this.element?.paused) void this.element.play().catch(() => undefined);
      return;
    }
    this.active = true;
    const session = audioSession();
    if (session) {
      try {
        session.type = 'playback';
      } catch {
        // ältere Umsetzung: einfach weiter
      }
      return;
    }
    if (!/iP(hone|ad|od)|Macintosh/.test(navigator.userAgent) || !('ontouchend' in document))
      return;
    // Älteres iPhone: stilles Element in der Geste starten
    if (!this.element) {
      const bytes = silentWav();
      this.elementUrl = URL.createObjectURL(
        new Blob([bytes.buffer as ArrayBuffer], { type: 'audio/wav' }),
      );
      const el = document.createElement('audio');
      el.setAttribute('playsinline', '');
      el.setAttribute('x-webkit-airplay', 'deny');
      el.loop = true;
      el.preload = 'auto';
      this.element = el;
    }
    if (this.elementUrl) this.element.src = this.elementUrl;
    void this.element.play().catch(() => undefined);
  }

  private show(): void {
    this.hooks.onShow();
  }

  private hide(): void {
    this.hooks.onHide();
    if (!this.active) return;
    this.active = false;
    const session = audioSession();
    if (session) {
      try {
        session.type = 'auto';
      } catch {
        // egal
      }
    }
    if (this.element) {
      this.element.pause();
      // Quelle entfernen: so verschwindet auch die Mediensteuerung vom Sperrbildschirm
      this.element.removeAttribute('src');
      this.element.load();
    }
    if ('mediaSession' in navigator) {
      try {
        navigator.mediaSession.metadata = null;
        navigator.mediaSession.playbackState = 'none';
      } catch {
        // nicht überall vorhanden
      }
    }
  }
}
