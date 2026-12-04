import { MathUtils, OrthographicCamera, Vector3 } from 'three';
import type { ViewCamera } from './viewCamera';

/**
 * Isometrische Kamera.
 *
 * Orthografisch (keine Fluchtpunkte), Blick schräg von oben auf eine Hausecke.
 * Standard-Neigung 30° ergibt die klassische 2:1-Spiele-Isometrie
 * (eine Bodenkachel ist doppelt so breit wie hoch). Echte Isometrie wäre 35,26°.
 *
 * Die Kamera garantiert, dass ein gewünschter Bereich (`view`) immer komplett sichtbar ist,
 * egal ob Handy im Querformat, Tablet oder breiter PC-Monitor.
 */

export interface IsoCameraOptions {
  /** Neigung über dem Boden in Grad. */
  elevationDeg?: number;
  /** Drehung um die senkrechte Achse in Grad (45 = Blick auf eine Ecke). */
  azimuthDeg?: number;
  /** Bereich in Welteinheiten (Breite, Höhe auf dem Bildschirm), der bei Zoom 1 sichtbar sein soll. */
  view?: { width: number; height: number };
  minZoom?: number;
  maxZoom?: number;
}

export interface Frustum {
  left: number;
  right: number;
  top: number;
  bottom: number;
}

/** Rechnet den sichtbaren Ausschnitt so, dass `view` bei jedem Seitenverhältnis ganz hineinpasst. */
export function fitFrustum(aspect: number, viewWidth: number, viewHeight: number): Frustum {
  const safeAspect = aspect > 0 && Number.isFinite(aspect) ? aspect : 1;
  const halfH = Math.max(viewHeight / 2, viewWidth / 2 / safeAspect);
  const halfW = halfH * safeAspect;
  return { left: -halfW, right: halfW, top: halfH, bottom: -halfH };
}

/** Richtung vom Ziel zur Kamera (Einheitsvektor). */
export function isoDirection(elevationDeg: number, azimuthDeg: number): Vector3 {
  const el = MathUtils.degToRad(elevationDeg);
  const az = MathUtils.degToRad(azimuthDeg);
  return new Vector3(Math.cos(el) * Math.sin(az), Math.sin(el), Math.cos(el) * Math.cos(az));
}

export class IsoCamera implements ViewCamera {
  readonly interactive = true;
  readonly camera: OrthographicCamera;
  readonly target = new Vector3();
  readonly elevationDeg: number;
  readonly azimuthDeg: number;
  readonly view: { width: number; height: number };
  readonly minZoom: number;
  readonly maxZoom: number;
  private aspect = 1;
  private readonly distance = 60;

  constructor(opts: IsoCameraOptions = {}) {
    this.elevationDeg = opts.elevationDeg ?? 30;
    this.azimuthDeg = opts.azimuthDeg ?? 45;
    this.view = opts.view ?? { width: 16, height: 9 };
    this.minZoom = opts.minZoom ?? 0.6;
    this.maxZoom = opts.maxZoom ?? 3;
    this.camera = new OrthographicCamera(-1, 1, 1, -1, 0.1, 200);
    this.place();
  }

  get zoom(): number {
    return this.camera.zoom;
  }

  setAspect(aspect: number): void {
    this.aspect = aspect;
    const f = fitFrustum(aspect, this.view.width, this.view.height);
    Object.assign(this.camera, f);
    this.camera.updateProjectionMatrix();
  }

  setZoom(zoom: number): void {
    this.camera.zoom = MathUtils.clamp(zoom, this.minZoom, this.maxZoom);
    this.camera.updateProjectionMatrix();
  }

  lookAt(x: number, y: number, z: number): void {
    this.target.set(x, y, z);
    this.place();
  }

  /** Welteinheiten pro Bildschirmpixel bei aktuellem Zoom. */
  unitsPerPixel(viewportHeightPx: number): number {
    const f = fitFrustum(this.aspect, this.view.width, this.view.height);
    return (f.top - f.bottom) / this.camera.zoom / Math.max(1, viewportHeightPx);
  }

  /**
   * Verschiebt das Blickziel um eine Bildschirmstrecke (Pixel), so dass der Boden
   * "unter dem Finger" bleibt.
   */
  panByPixels(dxPx: number, dyPx: number, viewportHeightPx: number): void {
    const upp = this.unitsPerPixel(viewportHeightPx);
    const az = MathUtils.degToRad(this.azimuthDeg);
    const el = MathUtils.degToRad(this.elevationDeg);
    // Rechts auf dem Bildschirm = waagerecht quer zur Blickrichtung.
    const right = new Vector3(Math.cos(az), 0, -Math.sin(az));
    // Hoch auf dem Bildschirm = auf dem Boden von der Kamera weg, verkürzt durch die Neigung.
    const away = new Vector3(-Math.sin(az), 0, -Math.cos(az));
    this.target.addScaledVector(right, -dxPx * upp);
    this.target.addScaledVector(away, (dyPx * upp) / Math.sin(el));
    this.place();
  }

  /** Die Iso-Kamera bewegt sich nur durch Ziehen und Zoomen, nicht von selbst. */
  update(): void {}

  private place(): void {
    const dir = isoDirection(this.elevationDeg, this.azimuthDeg);
    this.camera.position.copy(this.target).addScaledVector(dir, this.distance);
    this.camera.lookAt(this.target);
    this.camera.updateMatrixWorld();
  }
}
