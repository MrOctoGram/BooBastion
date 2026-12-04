import { MathUtils, PerspectiveCamera, Vector3, type Camera } from 'three';

/**
 * Gemeinsame Schnittstelle aller Blickwinkel auf das Haus.
 *
 * Heute gibt es die isometrische Spielansicht ({@link IsoCamera}). Für das fertige Spiel ist
 * zusätzlich ein First-Person-Modus geplant: Man sieht das Haus mit den Augen eines Besuchers
 * und erlebt den Grusel selbst (Gesamtkonzept, Abschnitt 8). Grafik, Bildschirmzahlen und
 * Einführung arbeiten deshalb nur mit dieser Schnittstelle, nicht mit einer bestimmten Kamera.
 */
export interface ViewCamera {
  readonly camera: Camera;
  /** Seitenverhältnis des Bildes (Breite / Höhe) */
  setAspect(aspect: number): void;
  /** Einmal pro Bild, z. B. um einer Figur weich zu folgen */
  update(dt: number): void;
  /** true: In dieser Ansicht kann man Bauplätze antippen und Spuk aufstellen */
  readonly interactive: boolean;
}

/** Wo ein Besucher gerade steht und wohin er schaut */
export interface Viewpoint {
  x: number;
  z: number;
  dx: number;
  dz: number;
  /** Augenhöhe in Feldern */
  eye: number;
}

/**
 * Vorbereitung für den First-Person-Modus: Blick aus den Augen eines Besuchers.
 * Noch nicht im Spiel erreichbar; zum Ausprobieren beim Entwickeln `?blick=besucher` an die
 * Adresse hängen. Fehlt der Besucher (geflohen), bleibt die Kamera stehen.
 */
export class VisitorCamera implements ViewCamera {
  readonly camera = new PerspectiveCamera(70, 1, 0.05, 80);
  readonly interactive = false;
  private readonly pos = new Vector3();
  private readonly look = new Vector3();
  private placed = false;

  constructor(private readonly follow: () => Viewpoint | null) {}

  setAspect(aspect: number): void {
    this.camera.aspect = aspect > 0 && Number.isFinite(aspect) ? aspect : 1;
    this.camera.updateProjectionMatrix();
  }

  update(dt: number): void {
    const v = this.follow();
    if (!v) return;
    const len = Math.hypot(v.dx, v.dz) || 1;
    const targetPos = new Vector3(v.x, v.eye, v.z);
    const targetLook = new Vector3(v.x + (v.dx / len) * 3, v.eye - 0.15, v.z + (v.dz / len) * 3);
    // Weich nachziehen, damit Kurven im Laufweg nicht ruckeln
    const k = this.placed ? 1 - Math.exp(-dt * 6) : 1;
    this.pos.lerp(targetPos, k);
    this.look.lerp(targetLook, this.placed ? 1 - Math.exp(-dt * 4) : 1);
    this.placed = true;
    // leichtes Wippen beim Gehen
    const bob = Math.sin(performance.now() / 160) * 0.025;
    this.camera.position.set(this.pos.x, this.pos.y + bob, this.pos.z);
    this.camera.lookAt(this.look);
    this.camera.fov = MathUtils.clamp(this.camera.fov, 50, 90);
    this.camera.updateMatrixWorld();
  }
}
