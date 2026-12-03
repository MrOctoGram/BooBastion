import type { IsoCamera } from './isoCamera';

/**
 * Steuerung für Maus und Touch:
 * ein Finger / linke Maustaste ziehen = verschieben, Mausrad / zwei Finger = zoomen.
 * Bewusst klein gehalten; Tippen auf Objekte kommt später über einen eigenen Raycaster.
 */
export function attachCameraControls(
  element: HTMLElement,
  iso: IsoCamera,
  bounds?: { minX: number; maxX: number; minZ: number; maxZ: number },
): () => void {
  const pointers = new Map<number, { x: number; y: number }>();
  let pinchStart = 0;
  let zoomStart = 1;

  const clampTarget = () => {
    if (!bounds) return;
    const t = iso.target;
    t.x = Math.min(bounds.maxX, Math.max(bounds.minX, t.x));
    t.z = Math.min(bounds.maxZ, Math.max(bounds.minZ, t.z));
    iso.lookAt(t.x, t.y, t.z);
  };

  const pinchDistance = () => {
    const [a, b] = [...pointers.values()];
    return a && b ? Math.hypot(a.x - b.x, a.y - b.y) : 0;
  };

  const onDown = (e: PointerEvent) => {
    element.setPointerCapture(e.pointerId);
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pointers.size === 2) {
      pinchStart = pinchDistance();
      zoomStart = iso.zoom;
    }
  };

  const onMove = (e: PointerEvent) => {
    const prev = pointers.get(e.pointerId);
    if (!prev) return;
    const next = { x: e.clientX, y: e.clientY };
    pointers.set(e.pointerId, next);
    if (pointers.size === 1) {
      iso.panByPixels(next.x - prev.x, next.y - prev.y, element.clientHeight);
      clampTarget();
    } else if (pointers.size === 2 && pinchStart > 0) {
      iso.setZoom(zoomStart * (pinchDistance() / pinchStart));
    }
  };

  const onUp = (e: PointerEvent) => {
    pointers.delete(e.pointerId);
    if (pointers.size < 2) pinchStart = 0;
  };

  const onWheel = (e: WheelEvent) => {
    e.preventDefault();
    iso.setZoom(iso.zoom * Math.exp(-e.deltaY * 0.0015));
  };

  element.addEventListener('pointerdown', onDown);
  element.addEventListener('pointermove', onMove);
  element.addEventListener('pointerup', onUp);
  element.addEventListener('pointercancel', onUp);
  element.addEventListener('wheel', onWheel, { passive: false });

  return () => {
    element.removeEventListener('pointerdown', onDown);
    element.removeEventListener('pointermove', onMove);
    element.removeEventListener('pointerup', onUp);
    element.removeEventListener('pointercancel', onUp);
    element.removeEventListener('wheel', onWheel);
  };
}
